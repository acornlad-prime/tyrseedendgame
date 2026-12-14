/** Focused authored-prose gate. No campaign replay; every non-prose AST field is exact. */
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
export const BASELINE_V073='5d12876404dcb6bdd69333d8ef05b1f2663cd2cc';
export const QA_V073='docs/qa/prose-release-v073';
export const hash=b=>createHash('sha256').update(b).digest('hex');
const parserSource=process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'];
assert(parserSource,'Node bundled Acorn must be available');
const box={exports:{},module:{}};runInNewContext(parserSource,box);const parse=s=>JSON.parse(JSON.stringify(box.exports.parse(s,{ecmaVersion:'latest',sourceType:'module'})));
export const parserSha256=hash(parserSource);
const textKeys=new Set('title body label description outcome eyebrow summary geography name question scar signal optionalDetail revisitCondition triggerIntent response witness remember leave text detail opening closing'.split(' '));
const semanticKeys=new Set('id action actionSemantic semantic kind type status owner path thread threadId campaignId siteId actorId characterId eventId choiceId consequence lifecycle category source target role policy stance'.split(' '));
const placeholders=s=>[...s.matchAll(/\{[A-Za-z][A-Za-z0-9_:-]*\}/g)].map(m=>m[0]).sort();
const markup=s=>[...s.matchAll(/<[^>]*>/g)].map(m=>m[0]);
function proseCall(call,node){
 const name=call.callee.name||call.callee.property?.name,index=call.arguments.indexOf(node);
 return name==='contactVoice'&&[2,3].includes(index)||name==='S'&&[4,8,10,11].includes(index)||name==='push';
}
function eligible(node,ancestors){
 if(ancestors.some(p=>p.type==='Property'&&['effects','when','requires','nativeBinding','cost','payment'].includes(p.key.name??p.key.value)))return false;
 if(node.type==='TemplateElement'){
  const template=ancestors.at(-1), owner=ancestors.at(-2);
  if(['BinaryExpression','MemberExpression','SwitchCase'].includes(owner?.type))return false;
  if(owner?.type==='CallExpression'&&!proseCall(owner,template))return false;
  if(owner?.type==='Property'&&semanticKeys.has(owner.key.name??owner.key.value))return false;
  return template?.type==='TemplateLiteral'&&template.quasis.some(q=>/\s/.test(q.value.cooked)&&/[A-Za-z]{3}/.test(q.value.cooked));
 }
 const parent=ancestors.at(-1);if(!parent)return false;
 if(parent.type==='Property'){
  if(parent.key===node)return false;
  const key=parent.key.name??parent.key.value;
  if(semanticKeys.has(key))return false;
  if(textKeys.has(key))return true;
 }
 if(ancestors.some(p=>['ImportDeclaration','ExportNamedDeclaration'].includes(p.type)&&p.source===node))return false;
 if(['BinaryExpression','MemberExpression','SwitchCase'].includes(parent.type))return false;
 if(parent.type==='CallExpression'&&!proseCall(parent,node))return false;
 // Non-property prose in narrative functions/helper constructors must be recognizably prose.
 return /\s/.test(node.value)&&/[A-Za-z]{3}/.test(node.value);
}
export function assertProseOnly(before,after,{file='sample.js'}={}){
 const a=parse(before),b=parse(after),changes=[];
 function walk(x,y,path,ancestors=[]){
  assert.equal(typeof y,typeof x,`${file}:${path} type`);
  if(x===null||typeof x!=='object'){assert.deepEqual(y,x,`${file}:${path} non-prose runtime change`);return;}
  assert.deepEqual(Object.keys(y).filter(k=>!['start','end','raw'].includes(k)),Object.keys(x).filter(k=>!['start','end','raw'].includes(k)),`${file}:${path} structure`);
  const literal=x.type==='Literal'&&typeof x.value==='string';const template=x.type==='TemplateElement';
  const old=literal?x.value:template?x.value.cooked:null,newText=literal?y.value:template?y.value.cooked:null;
  if((literal||template)&&old!==newText){
   assert(eligible(x,ancestors),`${file}:${path} is not an authored prose slot: ${old}`);
   assert.equal(typeof newText,'string');assert.deepEqual(placeholders(newText),placeholders(old),`${file}:${path} placeholders`);
   assert.deepEqual(markup(newText),markup(old),`${file}:${path} HTML markup`);
   changes.push({path,before:old,after:newText});
  }
  for(const k of Object.keys(x)){
   if(['start','end','raw'].includes(k))continue;
   if((literal||template)&&k==='value'&&old!==newText)continue;
   walk(x[k],y[k],path+'.'+k,x.type?[...ancestors,x]:ancestors);
  }
 }
 walk(a,b,'$');return changes;
}
export async function proveProseDeltaV073({root=process.cwd()}={}){
 const read=p=>readFile(resolve(root,p));const baselineRaw=await read(QA_V073+'/baseline.json');assert.equal(hash(baselineRaw),'7f62a6be8bae6219887c5934b058259fe1a75029553d96756fc07d28b23ccc6a','Pinned baseline inventory');const baseline=JSON.parse(baselineRaw);assert.equal(baseline.commit,BASELINE_V073);
 const paths=[];async function scan(dir){for(const e of await readdir(resolve(root,dir),{withFileTypes:true}))e.isDirectory()?await scan(dir+'/'+e.name):paths.push(dir+'/'+e.name);}await scan('src');
 assert.deepEqual(paths.sort(),Object.keys(baseline.files).sort(),'No added/deleted runtime files');const changed=[];
 for(const p of paths){const raw=await read(p);if(hash(raw)===baseline.files[p])continue;
  const old=await read(QA_V073+'/baseline/'+p.slice(4));assert.equal(hash(old),baseline.files[p],p+' baseline bytes');
  const changes=assertProseOnly(old.toString(),raw.toString(),{file:p});assert(changes.length>0,p+' changed without authored prose');changed.push({path:p,beforeSha256:hash(old),afterSha256:hash(raw),changes});
 }
 for(const [p,digest]of Object.entries(baseline.workflows))assert.equal(hash(await read(p)),digest,p+' must remain byte-identical');
 return {baselineCommit:BASELINE_V073,parserSha256,changed,unchangedRuntimeFiles:paths.length-changed.length,workflows:baseline.workflows};
}
export async function proseIdentityV073({root=process.cwd()}={}){
 const read=p=>readFile(resolve(root,p));const {fingerprintFiles}=await import('./build.mjs');const source=await fingerprintFiles(resolve(root,'src')),raw=await read('dist/build-manifest.json'),build=JSON.parse(raw);
 assert.equal(build.release,'0.73.0');assert.equal(build.sourceSha256,source.sha256);assert.equal((await fingerprintFiles(resolve(root,'dist',build.assetPath))).sha256,build.assetSha256);
 const recipe={};for(const p of ['scripts/prose-browser-v073.mjs','scripts/verify-prose-release-v073.mjs','scripts/later-mobile-browser-v053.mjs','scripts/planetary-invasion-browser-smoke.mjs','scripts/verify-planetary-mind-browser.mjs','scripts/build.mjs','package.json','package-lock.json','.github/workflows/pages.yml','.github/workflows/checkpoint.yml',QA_V073+'/baseline.json'])recipe[p]=hash(await read(p));
 return {sourceSha256:source.sha256,assetSha256:build.assetSha256,manifestSha256:hash(raw),indexSha256:hash(await read('dist/index.html')),recipe};
}
export async function verifyProseReleaseV073({root=process.cwd(),reportPath=QA_V073+'/browser/result.json'}={}){
 const proof=await proveProseDeltaV073({root}),identity=await proseIdentityV073({root}),report=JSON.parse(await readFile(resolve(root,reportPath)));
 assert.equal(report.kind,'prose-render-acceptance-v073');assert.equal(report.passed,true);assert.deepEqual(report.errors,[]);assert.deepEqual(report.identity,identity);assert.deepEqual(report.proof,proof);assert.equal(report.campaignAcceptance,false);assert.equal(report.nativeSeconds,0);
 assert.deepEqual(report.checks.map(c=>c.id),['early-character','late-character','early-world','late-world','life-character','ending'].flatMap(id=>[id+'-1440',id+'-390']));
 assert(['cloud-local','github-actions'].includes(report.execution.environment));
 if(report.execution.environment==='github-actions'){assert.match(report.execution.commit,/^[a-f0-9]{40}$/);assert.match(String(report.execution.runId),/^\d+$/);assert.equal(report.execution.runUrl,'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/'+report.execution.runId);}else{assert.equal(report.execution.runId,null);assert.equal(report.execution.runUrl,null);assert.equal(report.execution.executablePath,'/usr/bin/chromium');}
 const dir=resolve(root,reportPath,'..');for(const c of report.checks){assert.equal(c.passed,true);assert.equal(c.authoredReadOnly,true);assert.equal(c.elapsedBefore,c.elapsedAfter);for(const suffix of ['input.json','authored-sample.json','rendered.txt','top.png','choices.png'])assert(c.artifacts.some(f=>f.path===c.id+'-'+suffix),'Required evidence '+c.id+' '+suffix);for(const f of c.artifacts){assert(!f.path.includes('..')&&!f.path.startsWith('/'));const raw=await readFile(join(dir,f.path));assert.equal(hash(raw),f.sha256);if(f.path.endsWith('.png'))assert.equal(raw.subarray(0,8).toString('hex'),'89504e470d0a1a0a');}}
 return {passed:true,release:'0.73.0',runUrl:report.execution.runUrl||'cloud-local (not CI)',kind:report.kind,checks:report.checks.length,changedStrings:proof.changed.reduce((n,f)=>n+f.changes.length,0),execution:report.execution};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)console.log(JSON.stringify(await verifyProseReleaseV073(),null,2));
