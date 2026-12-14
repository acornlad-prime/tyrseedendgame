/** Text-only v0.74 release proof. Every non-prose AST field and asset remains exact. */
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {gunzipSync} from 'node:zlib';
export const BASELINE_V074='01e25a43848cff5fd23c08deccbd65b3d83e8a51';
export const QA_V074='docs/qa/prose-release-v074';
export const hash=b=>createHash('sha256').update(b).digest('hex');
const parserSource=process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'];assert(parserSource,'Use the pinned Node runtime with bundled Acorn');
const box={exports:{},module:{}};runInNewContext(parserSource,box);
const parse=(s,json=false)=>JSON.parse(JSON.stringify(box.exports.parse(json?'('+s+'\n)':s,{ecmaVersion:'latest',sourceType:'module'})));
export const parserSha256=hash(parserSource);
const proseKeys=new Set('title headline body label description outcome eyebrow summary geography name question scar signal optionalDetail response witness remember leave text detail opening closing scene reaction consequence outcomeIntent dilemma identity demand motive success failure boundary remit promise commitment evidence known alternate priority purpose knowledge desc observe scout negotiate stakes clues message warning defer aftermath geology position concession first working shortage held defaulted recovery compatible dependent alternative staging hold council counteroffer breach ratified sourceRepair past trouble handover interest military-threat devouring death custody conversion displacement release ecological project later fallback funded setback callback delay publishedTestimony restrictedTestimony backupTestimony dependentTestimony dependence request dispute backup exclusive notice completion monitoring redevelopment restrictedBackupTestimony hazard memory use contact daughter food goal preparation fulfilled interrupted rights seal taste wait camouflage unfold ignore broadcast private announce repair retain reserve flow center circulate keep city harvest visit gap smooth no_comment beginning shade edge remain conceal surface listen tell margin exposure senses circulation origin consumed incorporated released'.split(' '));
const forbiddenKeys=new Set('id action actionSemantic semantic kind type status owner path thread threadId campaignId siteId actorId characterId eventId choiceId lifecycle category source target role policy stance'.split(' '));
const forbiddenTrees=new Set('effects when requires nativeBinding cost payment triggerIntent requiredProof extraProof revisitCondition design_hooks prerequisites suppress_if human_knowledge expiry'.split(' '));
const placeholders=s=>[...s.matchAll(/\{[A-Za-z][A-Za-z0-9_:-]*\}/g)].map(m=>m[0]).sort();
const reviewedSignedParaphrases=JSON.parse(readFileSync(new URL('../docs/qa/prose-release-v074/signed-paraphrases.json',import.meta.url)));
const numericTokens=s=>(s.match(/[+-]?\d+(?:,\d{3})*(?:\.\d+)?%?/g)||[]).map(t=>t.startsWith('+')?t.slice(1):t).sort();
const markup=s=>[...s.matchAll(/<[^>]*>/g)].map(m=>m[0]);
const readable=s=>typeof s==='string'&&/\s/.test(s)&&/[A-Za-z]{3}/.test(s);
function helperFields(ast){
 const m=new Map();function scan(n){if(!n||typeof n!=='object')return;let name,fn;if(n.type==='VariableDeclarator'&&['ArrowFunctionExpression','FunctionExpression'].includes(n.init?.type)){name=n.id.name;fn=n.init;}if(n.type==='FunctionDeclaration'){name=n.id?.name;fn=n;}if(name)m.set(name,fn.params.map(p=>p.name??p.left?.name));for(const v of Object.values(n)){if(Array.isArray(v))v.forEach(scan);else if(v?.type)scan(v);}}scan(ast);
 function alias(n){if(!n||typeof n!=='object')return;if(n.type==='VariableDeclarator'&&n.init?.type==='Identifier'&&m.has(n.init.name))m.set(n.id.name,m.get(n.init.name));for(const v of Object.values(n)){if(Array.isArray(v))v.forEach(alias);else if(v?.type)alias(v);}}alias(ast);return m;
}
function eligible(node,ancestors,helpers){
 if(ancestors.some(p=>p.type==='Property'&&forbiddenTrees.has(p.key.name??p.key.value)))return false;
 const literal=node.type==='Literal', owner=literal?ancestors.at(-1):ancestors.at(-2), container=literal?node:ancestors.at(-1);
 if(owner?.type==='BinaryExpression'){
  if(owner.operator!=='+')return false;
  let i=ancestors.length-(literal?1:2);while(i>=0&&ancestors[i].type==='BinaryExpression'&&ancestors[i].operator==='+')i--;
  const enclosing=ancestors[i];return enclosing?.type==='Property'&&proseKeys.has(enclosing.key.name??enclosing.key.value)&&readable(literal?node.value:container.quasis.map(q=>q.value.cooked).join(' '));
 }
 if(['MemberExpression','SwitchCase'].includes(owner?.type))return false;
 if(owner?.type==='Property'){
  if(owner.key===container)return false;const key=owner.key.name??owner.key.value;
  if(forbiddenKeys.has(key))return false;
  if(proseKeys.has(key))return readable(literal?node.value:container.quasis.map(q=>q.value.cooked).join(' '));
  return false; // Unknown property strings require an explicit reviewed authoring schema.
 }
 if(owner?.type==='CallExpression'){
  const name=owner.callee.name??owner.callee.property?.name,index=owner.arguments.indexOf(container),field=helpers.get(name)?.[index];
  if(proseKeys.has(field))return true;
  return name==='contactVoice'&&[2,3].includes(index)||name==='push'&&readable(literal?node.value:container.quasis.map(q=>q.value.cooked).join(' '));
 }
 if(ancestors.some(p=>['ImportDeclaration','ExportNamedDeclaration'].includes(p.type)&&p.source===container))return false;
 // Direct narrative returns and prose arrays have no helper schema. Exact AST shape,
 // control flow, expression source and all identifier-like strings remain enforced.
 return readable(literal?node.value:container?.quasis?.map(q=>q.value.cooked).join(' '));
}
export function assertProseOnly(before,after,{file='sample.js'}={}){
 const a=parse(before,file.endsWith('.json')),b=parse(after,file.endsWith('.json')),helpers=helperFields(a),changes=[];
 function walk(x,y,path,ancestors=[]){
  assert.equal(typeof y,typeof x,`${file}:${path} type`);
  if(x===null||typeof x!=='object'){assert.deepEqual(y,x,`${file}:${path} non-prose runtime change`);return;}
  assert.deepEqual(Object.keys(y).filter(k=>!['start','end','raw'].includes(k)),Object.keys(x).filter(k=>!['start','end','raw'].includes(k)),`${file}:${path} structure`);
  const literal=x.type==='Literal'&&typeof x.value==='string',template=x.type==='TemplateElement';
  const old=literal?x.value:template?x.value.cooked:null,next=literal?y.value:template?y.value.cooked:null;
  if((literal||template)&&old!==next){
   assert(eligible(x,ancestors,helpers),`${file}:${path} not an authored prose slot: ${old}`);
   assert.equal(typeof next,'string');if(JSON.stringify(numericTokens(next))!==JSON.stringify(numericTokens(old)))assert(reviewedSignedParaphrases.some(r=>r.file===file&&r.before===old&&r.after===next),`${file}:${path} unreviewed signed numeric prose tokens`);assert.deepEqual(placeholders(next),placeholders(old),`${file}:${path} placeholders`);assert.deepEqual(markup(next),markup(old),`${file}:${path} markup`);
   changes.push({path,before:old,after:next});
  }
  for(const k of Object.keys(x)){if(['start','end','raw'].includes(k))continue;if((literal||template)&&k==='value'&&old!==next)continue;walk(x[k],y[k],path+'.'+k,x.type?[...ancestors,x]:ancestors);}
 }walk(a,b,'$');return changes;
}
export async function proveProseDeltaV074({root=process.cwd()}={}){
 const read=p=>readFile(resolve(root,p)),raw=await read(QA_V074+'/baseline.json.gz');
 assert.equal(hash(raw),'3a4291db1f6322e686cc2d642551683a3afb433fd01dcffa94c78608ac1a8a15','Pinned complete v0.73 source');const baseline=JSON.parse(gunzipSync(raw));assert.equal(baseline.commit,BASELINE_V074);
 const paths=[];async function scan(dir){for(const e of await readdir(resolve(root,dir),{withFileTypes:true}))e.isDirectory()?await scan(dir+'/'+e.name):paths.push(dir+'/'+e.name);}await scan('src');await scan('content');
 assert.deepEqual(paths.sort(),[...Object.keys(baseline.files),...Object.keys(baseline.otherFiles)].sort(),'No source/authoring files added or deleted');
 const changed=[];for(const p of paths){const current=await read(p),oldHash=baseline.files[p]??baseline.otherFiles[p];if(hash(current)===oldHash)continue;assert(Object.hasOwn(baseline.sources,p),p+' non-prose asset changed');const old=baseline.sources[p];assert.equal(hash(old),oldHash);const changes=assertProseOnly(old,current.toString(),{file:p});assert(changes.length,p+' no authored changes');changed.push({path:p,beforeSha256:oldHash,afterSha256:hash(current),changes});}
 for(const [p,digest]of Object.entries(baseline.workflows))assert.equal(hash(await read(p)),digest,p+' unchanged workflow');
 return {baselineCommit:BASELINE_V074,parserSha256,changed,unchangedFiles:paths.length-changed.length,workflows:baseline.workflows};
}
export async function proseIdentityV074({root=process.cwd()}={}){
 const read=p=>readFile(resolve(root,p));const {fingerprintFiles}=await import('./build.mjs');const source=await fingerprintFiles(resolve(root,'src')),raw=await read('dist/build-manifest.json'),build=JSON.parse(raw);
 assert.equal(build.release,'0.74.0');assert.equal(build.sourceSha256,source.sha256);assert.equal((await fingerprintFiles(resolve(root,'dist',build.assetPath))).sha256,build.assetSha256);
 const recipe={};for(const p of ['scripts/prose-browser-v074.mjs','scripts/verify-prose-release-v074.mjs','scripts/later-mobile-browser-v053.mjs','scripts/planetary-invasion-browser-smoke.mjs','scripts/verify-planetary-mind-browser.mjs','scripts/build.mjs','package.json','package-lock.json','.github/workflows/pages.yml','.github/workflows/checkpoint.yml',QA_V074+'/baseline.json.gz',QA_V074+'/signed-paraphrases.json'])recipe[p]=hash(await read(p));
 return {sourceSha256:source.sha256,assetSha256:build.assetSha256,manifestSha256:hash(raw),indexSha256:hash(await read('dist/index.html')),recipe};
}
export async function verifyProseReleaseV074({root=process.cwd(),reportPath=QA_V074+'/browser/result.json'}={}){
 const proof=await proveProseDeltaV074({root}),identity=await proseIdentityV074({root}),report=JSON.parse(await readFile(resolve(root,reportPath)));
 assert.equal(report.kind,'prose-render-acceptance-v074');assert.equal(report.passed,true);assert.deepEqual(report.errors,[]);assert.deepEqual(report.identity,identity);assert.deepEqual(report.proof,proof);assert.equal(report.campaignAcceptance,false);assert.equal(report.nativeSeconds,0);
 const {proseSamplesV074}=await import('./prose-browser-v074.mjs');assert.deepEqual(report.checks.map(c=>c.id),proseSamplesV074().flatMap(s=>[s.id+'-1440',s.id+'-390']));
 assert(['cloud-local','github-actions'].includes(report.execution.environment));if(report.execution.environment==='github-actions'){assert.match(report.execution.commit,/^[a-f0-9]{40}$/);assert.match(String(report.execution.runId),/^\d+$/);assert.equal(report.execution.runUrl,'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/'+report.execution.runId);}else{assert.equal(report.execution.runId,null);assert.equal(report.execution.runUrl,null);assert.equal(report.execution.executablePath,'/usr/bin/chromium');}
 const dir=resolve(root,reportPath,'..');for(const c of report.checks){assert.equal(c.passed,true);assert.equal(c.authoredReadOnly,true);assert.equal(c.elapsedBefore,c.elapsedAfter);for(const suffix of ['input.json','authored-sample.json','rendered.txt','top.png','choices.png'])assert(c.artifacts.some(f=>f.path===c.id+'-'+suffix));for(const f of c.artifacts){assert(!f.path.includes('..')&&!f.path.startsWith('/'));const raw=await readFile(join(dir,f.path));assert.equal(hash(raw),f.sha256);if(f.path.endsWith('.png'))assert.equal(raw.subarray(0,8).toString('hex'),'89504e470d0a1a0a');}}
 return {passed:true,release:'0.74.0',runUrl:report.execution.runUrl||'cloud-local (not CI)',kind:report.kind,checks:report.checks.length,changedSegmentsIncludingMirrors:proof.changed.reduce((n,f)=>n+f.changes.length,0),execution:report.execution};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)console.log(JSON.stringify(await verifyProseReleaseV074(),null,2));
