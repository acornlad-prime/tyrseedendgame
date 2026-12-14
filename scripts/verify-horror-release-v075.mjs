/** Exact-byte release gate for v0.75. Authored UI evidence is not earned play. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,relative,isAbsolute,dirname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fingerprintFiles,BUNDLED_ENTRYPOINTS} from './build.mjs';
export const HORROR_QA_V075='docs/qa/horror-release-v075';
export const HORROR_KIND_V075='horror-render-acceptance-v075';
export const HORROR_CASES_V075=['creature-current','creature-history','news-a','news-b','arc-continued','arc-disrupted'];
export const HORROR_CHECKS_V075=HORROR_CASES_V075.flatMap(id=>[id+'-1440',id+'-390']);
export const HORROR_RECIPE_V075=[
 'scripts/horror-browser-v075.mjs','scripts/verify-horror-release-v075.mjs',
 'scripts/later-mobile-browser-v053.mjs','scripts/planetary-invasion-browser-smoke.mjs','scripts/verify-planetary-mind-browser.mjs',
 'scripts/planetary-browser-routing.mjs','scripts/verify-planetary-invasion-browser.mjs',
 'scripts/horror-news-catalog-v075.mjs','scripts/verify-live-game-v075.py','scripts/build.mjs','package.json','package-lock.json',
 '.github/workflows/pages.yml','.github/workflows/checkpoint.yml',
];
export const hash=b=>createHash('sha256').update(b).digest('hex');
export const normalText=s=>String(s).normalize('NFC').replace(/\s+/gu,' ').trim();
export function inside(root,path){
 assert(typeof path==='string'&&path&&!isAbsolute(path)&&!path.includes('\\'),'Require a relative artifact path');
 const target=resolve(root,path),rel=relative(resolve(root),target);assert(rel&&!rel.startsWith('..')&&!isAbsolute(rel),'Artifact must stay inside declared root');return target;
}
export async function proveHorrorContentV075({root=process.cwd()}={}){
 execFileSync(process.execPath,['scripts/horror-news-catalog-v075.mjs'],{cwd:root,stdio:'pipe',timeout:10000});
 const {HORROR_NEWS_ARCS,HORROR_NEWS_ARC_ARTICLES}=await import(pathToFileURL(resolve(root,'src/horror-news-arcs-content.js')));
 const canonical=JSON.parse(await readFile(inside(root,'content/news/horror-arcs-v075.json')));
 assert.deepEqual(canonical.arcs,HORROR_NEWS_ARCS,'Canonical investigation definitions');assert.deepEqual(canonical.articles,HORROR_NEWS_ARC_ARTICLES,'Canonical investigation prose');
 assert.equal(HORROR_NEWS_ARCS.length,24);assert.equal(HORROR_NEWS_ARC_ARTICLES.length,96);
 const {CREATURE_HORROR_PASSAGES}=await import(pathToFileURL(resolve(root,'src/creature-horror-content.js')));
 assert.equal(CREATURE_HORROR_PASSAGES.length,60);assert.equal(new Set(CREATURE_HORROR_PASSAGES.map(p=>p.body)).size,60);
 return {standaloneReports:240,investigationChains:24,investigationReports:96,creaturePassages:60};
}
export async function horrorIdentityV075({root=process.cwd()}={}){
 const catalog=await proveHorrorContentV075({root});
 const read=p=>readFile(inside(root,p)),source=await fingerprintFiles(resolve(root,'src')),content=await fingerprintFiles(resolve(root,'content'));
 const raw=await read('dist/build-manifest.json'),build=JSON.parse(raw),pkg=JSON.parse(await read('package.json'));
 assert.equal(pkg.version,'0.75.0');assert.equal(build.release,pkg.version);assert.equal(build.sourceSha256,source.sha256,'Build must match final source');
 assert.deepEqual(build.inputs,source.files.map(f=>({...f,path:'src/'+f.path})));assert.deepEqual(build.entrypoints,BUNDLED_ENTRYPOINTS);
 assert.equal(build.assetPath,'assets/'+build.assetSha256.slice(0,16));const assets=await fingerprintFiles(inside(root,'dist/'+build.assetPath));
 assert.equal(assets.sha256,build.assetSha256);assert.deepEqual(assets.files,build.outputs);
 const index=await read('dist/index.html'),sourceIndex=await read('index.html');
 assert.equal(index.toString(),sourceIndex.toString().replaceAll('./src/','./'+build.assetPath+'/').replace('</head>',`  <meta name="game-release" content="${build.release}" />\n</head>`));
 assert.equal(hash(await read('dist/favicon.svg')),hash(await read('favicon.svg')));assert.equal((await read('dist/.nojekyll')).length,0);
 const recipe={};for(const p of HORROR_RECIPE_V075)recipe[p]=hash(await read(p));
 return {release:pkg.version,catalog,sourceSha256:source.sha256,contentSha256:content.sha256,assetSha256:build.assetSha256,manifestSha256:hash(raw),indexSha256:hash(index),recipe};
}
export function assertHorrorExecutionV075(e){
 assert.match(e?.commit||'',/^[a-f0-9]{40}$/);assert(e.nodeVersion&&e.playwrightVersion&&e.browserVersion);
 assert(['cloud-local','github-actions'].includes(e.environment));
 if(e.environment==='github-actions'){
  assert.match(String(e.runId),/^[1-9][0-9]*$/);assert.match(String(e.runAttempt),/^[1-9][0-9]*$/);
  assert.equal(e.runUrl,'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/'+e.runId);assert.equal(e.branch,'refs/heads/development/connected-pacing-v043');
 }else{
  assert.equal(e.runId,null);assert.equal(e.runUrl,null);assert.equal(e.executablePath,'/usr/bin/chromium');
  for(const k of ['launcherSha256','browserBinarySha256'])assert.match(e[k],/^[a-f0-9]{64}$/);
 }
}
export function assertHorrorReportV075(report,identity){
 assert.equal(report.kind,HORROR_KIND_V075);assert.equal(report.passed,true);assert.deepEqual(report.identity,identity,'Exact source, content, build and recipe identity');
 assert.equal(report.campaignAcceptance,false);assert.equal(report.nativeSeconds,0);assert.equal(report.authoredInputs,true);assert.deepEqual(report.errors,[]);
 assert(report.durationMs>0&&report.durationMs<=180000,'Bounded renderer acceptance, not a campaign');assertHorrorExecutionV075(report.execution);
 assert.deepEqual(report.checks.map(c=>c.id),HORROR_CHECKS_V075);assert.equal(report.checks.length,12);
 for(const c of report.checks){
  assert.equal(c.passed,true,c.id);assert.equal(c.authoredReadOnly,true);assert.equal(c.horizontalOverflow,false);assert.equal(c.elapsedBefore,c.elapsedAfter);assert.equal(c.physicalOwnersUnchanged,true);assert.equal(c.exactText,true);
  assertHorrorExecutionV075(c.execution);if(!c.carried)assert.deepEqual(c.execution,report.execution);
  const required=['input.json','expected.json','rendered.txt','rendered.html','top.png','detail.png','after.json'];
  for(const name of required)assert(c.artifacts.some(a=>a.path===c.id+'-'+name),c.id+' missing '+name);
  if(c.id.startsWith('creature')){assert.equal(c.detailsToggle,true);assert.equal(c.sourceLimitsVisible,true);assert.equal(c.projectionStable,true);assert(c.recordIds.length>0&&c.recordIds.length<=3);}
  else {assert.equal(c.openerFocused,true);assert(c.artifacts.some(a=>a.path===c.id+'-base-save.json'));assert.equal(c.archiveSearch,true);assert.equal(c.closeReopen,true);assert.equal(c.focusReturn,true);assert.equal(c.readSaveRoundtrip,true);assert.equal(c.exactSourceDates,true);assert.equal(c.unreadFilter,true);if(c.id.startsWith('arc')){assert.equal(c.relatedReports,true);assert.equal(c.threadFilter,true);assert.equal(c.articlesRead,3);}}
 }
 const carried=report.checks.filter(c=>c.carried).map(c=>c.id);if(carried.length){assert.equal(report.resume?.policy,'Exact-identity failed/unreached only');assert.deepEqual(report.resume.completedIds,carried);assert.match(report.resume.sha256,/^[a-f0-9]{64}$/);}
 return true;
}
export async function verifyHorrorArtifactsV075(report,dir){
 const paths=new Set();for(const c of report.checks.filter(c=>c.passed))for(const f of c.artifacts){
  assert(!paths.has(f.path),'Duplicate evidence artifact');paths.add(f.path);assert.match(f.sha256,/^[a-f0-9]{64}$/);
  const raw=await readFile(inside(dir,f.path));assert.equal(hash(raw),f.sha256,'Artifact hash '+f.path);
  if(f.path.endsWith('.png'))assert.equal(raw.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 }
}
export const HORROR_RESUME_V075=HORROR_QA_V075+'/resume.json';
export const HORROR_PRIOR_V075=HORROR_QA_V075+'/prior-ci-42415031408/result.json';
const PRIOR_SHA_V075='829ee70799c3475e8fa802b437610a350e4ba93a2f8efdfb34c0288c78ff0f62';
export function assertHorrorCarryV075(prior,identity,plan){
 assert.equal(prior.kind,HORROR_KIND_V075);assert.equal(prior.passed,false);assert.equal(prior.execution.commit,'ff9426138d51c84666fdce261d1e7a7533c7046a');assert.equal(prior.execution.runId,'42415031408');
 assert.equal(prior.errors.length,1);assert(prior.errors[0].includes('news-a: missing exact rendered source: Published 0h 1m'));
 assert.deepEqual(prior.checks.map(c=>[c.id,c.passed]),[...HORROR_CHECKS_V075.slice(0,4).map(id=>[id,true]),['news-a-1440',false]]);
 const {recipe:oldRecipe,...oldIdentity}=prior.identity,{recipe:newRecipe,...newIdentity}=identity;assert.deepEqual(newIdentity,oldIdentity,'No runtime, content, asset or build changes are eligible');
 assert.deepEqual(Object.keys(newRecipe).sort(),Object.keys(oldRecipe).sort());assert.deepEqual(Object.keys(newRecipe).filter(p=>newRecipe[p]!==oldRecipe[p]).sort(),['scripts/horror-browser-v075.mjs','scripts/verify-horror-release-v075.mjs']);
 assert.equal(plan.kind,'v075-news-harness-only-resume');assert.equal(plan.priorReport,HORROR_PRIOR_V075);assert.equal(plan.priorReportSha256,PRIOR_SHA_V075);assert.deepEqual(plan.priorIdentity,prior.identity);assert.deepEqual(plan.currentIdentity,identity);
 assert.deepEqual(plan.carriedChecks,HORROR_CHECKS_V075.slice(0,4));assert.deepEqual(plan.executedChecks,HORROR_CHECKS_V075.slice(4));return true;
}
export async function loadHorrorResumeV075(identity,{root=process.cwd(),explicitPath}={}){
 let raw;try{raw=await readFile(inside(root,HORROR_RESUME_V075));}catch(e){if(e.code==='ENOENT')throw Error('The reviewed v0.75 resume plan is required; never replay the completed creature cases.');throw e;}
 const plan=JSON.parse(raw);assert(!explicitPath||explicitPath===HORROR_PRIOR_V075,'Resume override cannot bypass the reviewed fixed report');
 const bytes=await readFile(inside(root,HORROR_PRIOR_V075));assert.equal(hash(bytes),PRIOR_SHA_V075);const prior=JSON.parse(bytes);assertHorrorCarryV075(prior,identity,plan);
 for(const [file,recipe] of [['original-browser.mjs','scripts/horror-browser-v075.mjs'],['original-verifier.mjs','scripts/verify-horror-release-v075.mjs']])assert.equal(hash(await readFile(inside(root,HORROR_QA_V075+'/prior-ci-42415031408/'+file))),prior.identity.recipe[recipe]);
 await verifyHorrorArtifactsV075(prior,dirname(inside(root,HORROR_PRIOR_V075)));
 const secondPath=HORROR_QA_V075+'/prior-ci-42415780557/result.json',secondBytes=await readFile(inside(root,secondPath));
 assert.equal(hash(secondBytes),'27efe8368a0ab68a677ea403251bfb2cca849c096c91ddba1365e3d6486dedbf');assert.equal(plan.secondAttemptReport,secondPath);assert.equal(plan.secondAttemptReportSha256,hash(secondBytes));
 const second=JSON.parse(secondBytes);assert.equal(second.passed,false);assert.equal(second.execution.commit,'b238e83a3b2cccbdb5564e64c62a6bd8a538b91d');assert.equal(second.execution.runId,'42415780557');assert.deepEqual(second.checks.map(c=>[c.id,c.passed]),prior.checks.map(c=>[c.id,c.passed]));
 assert.deepEqual(second.checks.slice(0,4),prior.checks.slice(0,4).map(c=>({...c,carried:true})),'No new completed case may be discarded');
 const {recipe:secondRecipe,...secondIdentity}=second.identity,{recipe:currentRecipe,...currentIdentity}=identity;assert.deepEqual(secondIdentity,currentIdentity,'Second attempt has the same runtime/content/build');assert.deepEqual(plan.secondAttemptIdentity,second.identity);
 for(const [file,recipe] of [['original-browser.mjs','scripts/horror-browser-v075.mjs'],['original-verifier.mjs','scripts/verify-horror-release-v075.mjs']])assert.equal(hash(await readFile(inside(root,HORROR_QA_V075+'/prior-ci-42415780557/'+file))),secondRecipe[recipe]);
 await verifyHorrorArtifactsV075(second,dirname(inside(root,secondPath)));
 return {path:HORROR_PRIOR_V075,amendment:plan.kind,planSha256:hash(raw),prior};
}
export async function verifyHorrorReleaseV075({root=process.cwd(),reportPath=HORROR_QA_V075+'/browser/result.json'}={}){
 const identity=await horrorIdentityV075({root}),report=JSON.parse(await readFile(inside(root,reportPath)));
 assertHorrorReportV075(report,identity);await verifyHorrorArtifactsV075(report,dirname(inside(root,reportPath)));
 if(report.checks.some(c=>c.carried)){
  const carry=await loadHorrorResumeV075(identity,{root,explicitPath:report.resume.path});assert(carry,'Carried evidence requires the reviewed amendment');
  assert.equal(report.resume.amendment,carry.amendment);assert.equal(report.resume.planSha256,carry.planSha256);assert.equal(report.resume.sha256,PRIOR_SHA_V075);
  for(const c of report.checks.filter(c=>c.carried))assert.deepEqual(c,{...carry.prior.checks.find(old=>old.id===c.id),carried:true},'Completed creature evidence remains exact');
 }
 const {horrorSamplesV075,assertHorrorRenderedV075}=await import('./horror-browser-v075.mjs');const samples=horrorSamplesV075();
 for(const c of report.checks){const sample=samples.find(s=>c.id===s.id+'-'+c.width);assert(sample,c.id+' current sample');
  const dir=dirname(inside(root,reportPath)),read=async name=>JSON.parse(await readFile(inside(dir,c.id+'-'+name)));
  assert.deepEqual(await read('input.json'),sample.input,'Exact authored input');assert.deepEqual(await read('expected.json'),sample.expected,'Exact current expected source text');
  assertHorrorRenderedV075(sample,await readFile(inside(dir,c.id+'-rendered.txt'),'utf8'));
  const after=await read('after.json');if(sample.kind==='creature')assert.deepEqual(after,sample.input,'Renderer cannot change anatomy');
  else{const {restoreGame,createGame}=await import('../src/engine.js');const base=createGame();base.paused=true;base.openingGuidance.dismissed=true;assert.deepEqual(await read('base-save.json'),base,'Only disposable background guidance may be dismissed');assert.deepEqual(restoreGame(after).worldNews,after.worldNews);const before=structuredClone(sample.input);for(const p of before.worldNews.publications)p.read=true;assert.deepEqual(after,before,'Only published report read state may change');}
 }
 return {passed:true,release:'0.75.0',kind:report.kind,checks:report.checks.length,execution:report.execution,sourceSha256:identity.sourceSha256,assetSha256:identity.assetSha256};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)console.log(JSON.stringify(await verifyHorrorReleaseV075(),null,2));
