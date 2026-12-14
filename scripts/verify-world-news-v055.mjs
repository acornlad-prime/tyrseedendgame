#!/usr/bin/env node
/** Final-byte evidence verification for the bounded world-news UI contract.
 * Authored UI snapshots are explicitly not earned campaign/ending evidence. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {resolve,relative,isAbsolute,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {fingerprintFiles,BUNDLED_ENTRYPOINTS} from './build.mjs';
import {restoreGame} from '../src/engine.js';
import {newsPublicationCurrent,newsRegionViable} from '../src/world-news.js';
import {WORLD_NEWS_INDEX} from '../src/world-news-index.js';

export const NEWS_REPORT_KIND='v055-world-news-browser';
export const NEWS_INPUT_PATH='docs/qa/v055-news-inputs/manifest.json';
export const NEWS_REPORT_PATH='docs/qa/world-news-v055/result.json';
export const NEWS_RESUME_PLAN_PATH='docs/qa/world-news-v055-resume.json';
export const NEWS_CASE_AMENDMENT_PATH='docs/qa/world-news-v055-published-case-amendment.json';
export const NEWS_RECIPE_FILES=Object.freeze([
 'scripts/world-news-browser-v055.mjs','scripts/verify-world-news-v055.mjs',
 'scripts/later-mobile-browser-v053.mjs','scripts/verify-planetary-mind-browser.mjs',
 'scripts/world-news-inputs-v055.mjs','scripts/build.mjs','scripts/serve.mjs','package-lock.json','.github/workflows/checkpoint.yml',
]);
export const NEWS_CHECKS=Object.freeze([
 'live-import-and-unseen-archive','ticker-opens-exact-article','journal-read-state-and-reload',
 'wall-clock-rotation-1x','wall-clock-rotation-10x','hover-pauses','focus-pauses','manual-pause',
 'keyboard-reader-focus-return','important-unseen-autojournal','stale-region-archive-preserved',
 'reduced-motion-default','no-duplicate-publications','active-news-pause-no-auto-resume','observed-reactive-article',
]);
export const sha256=value=>createHash('sha256').update(value).digest('hex');
export const normalText=value=>String(value).normalize('NFC').replace(/\s+/gu,' ').trim();
export function inside(root,path){
 assert.equal(typeof path,'string');assert(path&&!isAbsolute(path)&&!path.includes('\\'),'Require a relative repository/artifact path');
 const target=resolve(root,path),rel=relative(resolve(root),target);assert(rel&&!rel.startsWith('..')&&!isAbsolute(rel),'Path must stay inside its declared root');return target;
}
/** These owners must never be rewritten to create news test conditions. */
export const NEWS_PHYSICAL_OWNERS=Object.freeze(['elapsed','paused','biomass','totalGathered','stats','sites','forces','actors','campaign','hiddenBodies','lifeAccount','planetaryTheaters','planetaryWar','planetaryMetabolism','planetaryNeuralSupport','planetaryNeuralHarvest','planetarySubstrate','planetaryAwakening','ending']);
export const newsOwners=state=>Object.fromEntries(NEWS_PHYSICAL_OWNERS.map(key=>[key,state[key]??null]));

export async function loadWorldNewsInputs({root=process.cwd(),manifestPath=NEWS_INPUT_PATH}={}){
 const bytes=await readFile(inside(root,manifestPath)),manifest=JSON.parse(bytes);
 assert.equal(manifest.kind,'v055-world-news-inputs');assert.equal(manifest.version,1);assert.equal(manifest.catalogArticles,400,'Final catalog inputs only');
 assert.match(manifest.generatorSha256,/^[a-f0-9]{64}$/);assert.equal(manifest.generatorSha256,sha256(await readFile(inside(root,'scripts/world-news-inputs-v055.mjs'))),'Input generator bytes');
 assert(manifest.sourceFiles&&typeof manifest.sourceFiles==='object');assert.equal(manifest.sourceFingerprint,sha256(JSON.stringify(manifest.sourceFiles)));
 for(const path of ['src/engine.js','src/app.js','src/world-news.js','src/world-news-ui.js','src/world-news-index.js','src/world-news-catalog.js'])assert(manifest.sourceFiles[path],'Pin required source '+path);
 for(const[path,hash]of Object.entries(manifest.sourceFiles))assert.equal(sha256(await readFile(inside(root,path))),hash,'Input construction source '+path);

 assert.equal(typeof manifest.provenance?.kind,'string');assert(manifest.provenance?.description?.length>10,'Explain native versus explicitly authored UI provenance');
 assert.deepEqual(manifest.fixtures.map(f=>f.id).sort(),['important','live','reactive','stale']);
 const fixtures={},identity={manifestPath,manifestSha256:sha256(bytes),provenance:manifest.provenance,fixtures:[]};
 for(const fixture of manifest.fixtures){
  assert.match(fixture.sha256,/^[a-f0-9]{64}$/);assert(fixture.provenance?.kind&&fixture.provenance?.description,'Each fixture needs an honest origin');
  const inputBytes=await readFile(inside(root,fixture.path));assert.equal(sha256(inputBytes),fixture.sha256,fixture.id+' input bytes');
  assert(['json','gzip-base64',undefined].includes(fixture.encoding),'Unsupported input encoding');
  const compressed=fixture.encoding==='gzip-base64'||(!fixture.encoding&&fixture.path.endsWith('.gz.b64'));
  const raw=JSON.parse(compressed?gunzipSync(Buffer.from(inputBytes.toString().trim(),'base64')):inputBytes);
  if(fixture.stateSha256)assert.equal(sha256(JSON.stringify(raw)),fixture.stateSha256,fixture.id+' decoded canonical JSON');
  const state=restoreGame(structuredClone(raw));assert.equal(state.paused,true,'Supply paused inputs; only the explicitly bounded real-UI pause check may advance native time');
  assert.deepEqual(newsOwners(state),newsOwners(raw),fixture.id+' restore must preserve physical/canonical owners');
  assert.deepEqual(state.worldNews,raw.worldNews,fixture.id+' restore must preserve the journal exactly');
  assert.equal(state.event,null,fixture.id+' resolve an actual encounter before UI acceptance');
  const ps=state.worldNews.publications,ids=ps.map(p=>p.articleId);assert.equal(new Set(ids).size,ids.length);
  const current=ps.filter(p=>newsPublicationCurrent(state,p));
  if(fixture.id==='live'){assert.equal(state.ending,null);assert(current.length>=2,'Live fixture needs two current headlines');assert(ps.filter(p=>!p.read).length>=2);}
  if(fixture.id==='important'){
   assert.equal(state.ending,null);assert(fixture.importantArticleIds?.length,'Name a substantial unread article; do not invent reactive evidence');
   for(const id of fixture.importantArticleIds){const p=ps.find(p=>p.articleId===id);assert(p&&!p.read);assert(p.body.split(/\s+/u).length>=100||p.evidence,'Important article must be substantial or evidence-backed');}
  }
  if(fixture.id==='reactive'){
   assert.equal(state.ending,null);assert(fixture.reactiveArticleIds?.length,'Name an actually observed reaction, not an authored outcome');
   for(const id of fixture.reactiveArticleIds){const p=ps.find(p=>p.articleId===id);assert(p&&!p.read&&p.evidence&&id.startsWith('R')&&newsPublicationCurrent(state,p),'Require current unread evidence-backed reaction '+id);}
  }
  if(fixture.id==='stale'){
   assert(fixture.staleArticleIds?.length,'Name the historical articles that are now ineligible');
   for(const id of fixture.staleArticleIds){const p=ps.find(p=>p.articleId===id),article=WORLD_NEWS_INDEX.find(a=>a.id===id);assert(p&&!newsPublicationCurrent(state,p),id+' must be archive-only');assert(article?.trigger==='world'&&article.theaterIds.some(tid=>!newsRegionViable(state,tid,{ordinary:true})),id+' must fail actual region continuity, not merely an age timer');}
  }
  const expectation={...fixture,currentArticleIds:current.map(p=>p.articleId),publicationCount:ps.length,elapsed:state.elapsed,ending:state.ending?.kind??null,worldNewsSha256:sha256(JSON.stringify(state.worldNews)),physicalOwnersSha256:sha256(JSON.stringify(newsOwners(state)))};
  fixtures[fixture.id]={...expectation,state,raw};identity.fixtures.push(expectation);
 }
 return {fixtures,identity};
}

export async function createWorldNewsIdentity({root=process.cwd()}={}){
 const read=path=>readFile(inside(root,path)),manifestBytes=await read('dist/build-manifest.json'),manifest=JSON.parse(manifestBytes);
 const source=await fingerprintFiles(resolve(root,'src'));assert.equal(manifest.sourceSha256,source.sha256,'Build must match final source');
 assert.deepEqual(manifest.inputs,source.files.map(file=>({...file,path:'src/'+file.path})));assert.deepEqual(manifest.entrypoints,BUNDLED_ENTRYPOINTS);
 assert.equal(manifest.assetPath,'assets/'+manifest.assetSha256.slice(0,16));
 const assets=await fingerprintFiles(inside(root,'dist/'+manifest.assetPath));assert.equal(assets.sha256,manifest.assetSha256);assert.deepEqual(assets.files,manifest.outputs);
 const pkg=await read('package.json'),index=await read('dist/index.html'),sourceIndex=await read('index.html');assert.equal(manifest.release,JSON.parse(pkg).version);
 assert.equal(index.toString(),sourceIndex.toString().replaceAll('./src/','./'+manifest.assetPath+'/').replace('</head>',`  <meta name="game-release" content="${manifest.release}" />\n</head>`));
 assert.equal(sha256(await read('dist/favicon.svg')),sha256(await read('favicon.svg')));assert.equal((await read('dist/.nojekyll')).length,0);
 const recipeFiles={};for(const path of NEWS_RECIPE_FILES)recipeFiles[path]=sha256(await read(path));
 return {release:manifest.release,sourceSha256:source.sha256,assetSha256:manifest.assetSha256,manifestSha256:sha256(manifestBytes),indexSha256:sha256(index),sourceIndexSha256:sha256(sourceIndex),packageSha256:sha256(pkg),recipeFiles};
}

// This exception is only the CSS-case assertion repair from actual run 40550473344.
// No changed runtime, input, build output or third recipe file is eligible.
const CASE_PRIOR_ROOT='docs/qa/world-news-v055-prior-40550473344';
const CASE_PRIOR_FILE_SHA='657897126ed28bd7769232b10c6893eff56cc7106cb44809f966f3b870a2ede6';
const CASE_PRIOR_OBJECT_SHA='471e3b562c4d513d2a89b5ee57e135ab5950e699aa5101ca1acaa4b7438b894e';
const CASE_BROWSER='scripts/world-news-browser-v055.mjs',CASE_VERIFIER='scripts/verify-world-news-v055.mjs';
const CASE_OLD_BROWSER_SHA='11802f55326181a6270ad981846e0ad6c00d5540024686f1b695f5e6ec730f1a';
const CASE_NEW_BROWSER_SHA='68b996049271c005e08b9bcd78b09f4254babde91cd536d37ddf0e81b188c7a8';
const CASE_OLD_VERIFIER_SHA='df2a30a4bb64340d63bfb0d6ee5aef22a937457c3b7af98a92b40d69daadbfb4';
const CASE_BEFORE='assert.match(await reader().innerText(),/Published/);',CASE_AFTER='assert.match(await reader().innerText(),/Published/i);';
export function loadWorldNewsPublishedCaseAmendment({root=process.cwd()}={}){
 const bytes=path=>readFileSync(inside(root,path)),amendment=JSON.parse(bytes(NEWS_CASE_AMENDMENT_PATH));
 assert.equal(sha256(bytes(CASE_PRIOR_ROOT+'/result.json')),CASE_PRIOR_FILE_SHA,'Original failed report bytes remain pinned');
 const oldBrowser=bytes(CASE_PRIOR_ROOT+'/original-browser-recipe.mjs');assert.equal(sha256(oldBrowser),CASE_OLD_BROWSER_SHA);assert.equal(sha256(bytes(CASE_PRIOR_ROOT+'/original-verifier-recipe.mjs')),CASE_OLD_VERIFIER_SHA);
 assert.equal(oldBrowser.toString().split(CASE_BEFORE).length,2,'Exactly one approved assertion site');assert.equal(bytes(CASE_BROWSER).toString(),oldBrowser.toString().replace(CASE_BEFORE,CASE_AFTER),'The entire browser delta must be the one case-insensitive assertion');
 assert.equal(sha256(bytes(CASE_VERIFIER)),amendment.currentRecipeFiles?.[CASE_VERIFIER],'Reviewed amendment pins the final verifier bytes');
 return amendment;
}
export function assertWorldNewsPublishedCaseAmendment(prior,{identity,inputs,amendment}={}){
 assert.equal(sha256(JSON.stringify(prior)),CASE_PRIOR_OBJECT_SHA,'Only the exact actual failed run is eligible');assert.equal(prior.execution.runId,'40550473344');assert.equal(prior.execution.sourceCommit,'05b03a218eb72c9b156c7fcb4cb4becec0b21228');assert.match(prior.failure,/regular expression \/Published\//);
 const {recipeFiles:oldFiles,...oldBuild}=prior.build,{recipeFiles:newFiles,...newBuild}=identity;assert.deepEqual(newBuild,oldBuild,'Runtime/build/source must remain byte-identical');assert.deepEqual(inputs,prior.inputs,'Every input and provenance byte remains unchanged');
 assert.deepEqual(Object.keys(newFiles).sort(),Object.keys(oldFiles).sort());const changed=Object.keys(newFiles).filter(path=>newFiles[path]!==oldFiles[path]).sort();assert.deepEqual(changed,[CASE_VERIFIER,CASE_BROWSER].sort(),'No third recipe file may change');
 assert.equal(oldFiles[CASE_BROWSER],CASE_OLD_BROWSER_SHA);assert.equal(oldFiles[CASE_VERIFIER],CASE_OLD_VERIFIER_SHA);assert.equal(newFiles[CASE_BROWSER],CASE_NEW_BROWSER_SHA,'Only the exact approved one-line browser patch');
 assert.equal(amendment.kind,'v055-published-case-only-amendment');assert.equal(amendment.version,1);assert.equal(amendment.priorRunId,'40550473344');assert.equal(amendment.priorReport,CASE_PRIOR_ROOT+'/result.json');assert.equal(amendment.priorReportSha256,CASE_PRIOR_FILE_SHA);assert.equal(amendment.priorReportObjectSha256,CASE_PRIOR_OBJECT_SHA);
 assert.deepEqual(amendment.change,{path:CASE_BROWSER,before:CASE_BEFORE,after:CASE_AFTER});assert.deepEqual(amendment.allowedChangedRecipeFiles,[CASE_VERIFIER,CASE_BROWSER].sort());assert.deepEqual(amendment.priorRecipeFiles,oldFiles);assert.deepEqual(amendment.currentRecipeFiles,newFiles);assert.deepEqual(amendment.runtimeBuildIdentity,oldBuild);assert.equal(amendment.inputsManifestSha256,inputs.manifestSha256);
 assert.equal(prior.checks.length,13);assert.deepEqual(amendment.carriedChecks,prior.checks.map(c=>c.name));assert.deepEqual(amendment.executedChecks,['stale-region-archive-preserved','reduced-motion-default']);assert.deepEqual(NEWS_CHECKS.filter(name=>!amendment.carriedChecks.includes(name)),amendment.executedChecks);
 return true;
}

export function validateWorldNewsResumePlan(plan){
 assert.equal(plan?.kind,'v055-world-news-failed-resume');assert.equal(plan.version,1);inside('/repository',plan.priorReport);assert.match(plan.priorReportSha256,/^[a-f0-9]{64}$/);inside('/repository',plan.output);assert(plan.output.startsWith('browser-results/'),'Existing workflow must upload resume output');if(plan.recipeAmendment){assert.equal(plan.recipeAmendment.path,NEWS_CASE_AMENDMENT_PATH);assert.match(plan.recipeAmendment.sha256,/^[a-f0-9]{64}$/);assert.equal(plan.priorReportSha256,CASE_PRIOR_FILE_SHA);}return plan;
}

export function assertNewsExecution(execution){
 assert.equal(execution?.provider,'github-actions');assert.match(execution.sourceCommit,/^[a-f0-9]{40}$/);assert.match(String(execution.runId),/^[1-9][0-9]*$/);assert.match(String(execution.runAttempt),/^[1-9][0-9]*$/);
 assert.equal(execution.runUrl,`https://github.com/acornlad-prime/tyrseedendgame/actions/runs/${execution.runId}`);
}
export function validateWorldNewsCarry(prior,{identity,inputs,recipeAmendment}={}){
 assert.equal(prior.kind,NEWS_REPORT_KIND);assert.equal(prior.version,1);assert.equal(prior.passed,false,'Completed reports use the verifier, not a browser resume');assert(prior.failure,'Resume only an explicitly failed/incomplete run');assert.equal(prior.browserChecksRun,true);assert.equal(prior.ciExecution,true);assert.deepEqual(prior.errors,[],'Do not carry checks across an unexplained runtime error');
 if(!isDeepStrictEqual(prior.build,identity))assertWorldNewsPublishedCaseAmendment(prior,{identity,inputs,amendment:recipeAmendment||loadWorldNewsPublishedCaseAmendment()});assert.deepEqual(prior.inputs,inputs,'Resume requires identical inputs and provenance');assertNewsExecution(prior.execution);
 assert.equal(new Set(prior.checks.map(c=>c.name)).size,prior.checks.length);for(const c of prior.checks){assert(NEWS_CHECKS.includes(c.name));assert.equal(c.passed,true);assert.equal(c.horizontalOverflow,false);assertNewsExecution(c.execution);assert.deepEqual([...new Set(c.artifacts.map(a=>a.kind))].sort(),['html','save','screenshot']);for(const a of c.artifacts){inside('/artifacts',a.path);assert.match(a.sha256,/^[a-f0-9]{64}$/);}}
 return prior.checks.map(c=>c.name);
}

export function assertWorldNewsReport(report,{identity,inputs}={}){
 assert.equal(report.kind,NEWS_REPORT_KIND);assert.equal(report.version,1);assert.equal(report.build?.release,'0.55.0');assert.equal(report.passed,true);assert.equal(report.browserChecksRun,true);assert.equal(report.campaignAcceptance,false);assert.equal(report.ciExecution,true);
 assert.equal(report.timerScope,'Real wall-clock presentation while native simulation is paused; selected 1x/10x are not active-speed performance measurements.');
 assert.deepEqual(report.errors,[]);assert.equal(report.failure,undefined);assert.deepEqual(report.build,identity,'Current source/build/recipe bytes must match measured evidence');assert.deepEqual(report.inputs,inputs,'Input and provenance identity must match');
 assertNewsExecution(report.execution);
 assert.equal(report.browser.engine,'chromium');assert(report.browser.version);assert(report.durationMs>0&&report.durationMs<=150000,'Bounded news UI scope, not broad campaign acceptance');
 assert.equal(report.checks.length,NEWS_CHECKS.length);assert.deepEqual(report.checks.map(c=>c.name).sort(),[...NEWS_CHECKS].sort());
 const checks=Object.fromEntries(report.checks.map(c=>[c.name,c]));
 const carried=report.checks.filter(c=>c.carried).map(c=>c.name).sort(),executed=report.checks.filter(c=>!c.carried).map(c=>c.name).sort();
 if(carried.length){assert.equal(report.resume?.kind,'failed-unreached-only');assert.deepEqual([...report.resume.carriedChecks].sort(),carried);assert.deepEqual([...report.resume.executedChecks].sort(),executed);assert.match(report.resume.priorReportSha256,/^[a-f0-9]{64}$/);assertNewsExecution(report.resume.priorExecution);}else assert.equal(report.resume,undefined);
 for(const c of report.checks){assertNewsExecution(c.execution);if(!c.carried)assert.deepEqual(c.execution,report.execution,'New checks retain their actual execution provenance');}

 for(const c of report.checks){assert.equal(c.passed,true,c.name);assert.equal(c.horizontalOverflow,false,c.name);assert(c.artifacts?.length>=3,c.name+' screenshot, HTML and saved state required');assert.deepEqual([...new Set(c.artifacts.map(a=>a.kind))].sort(),['html','save','screenshot']);for(const a of c.artifacts){inside('/declared-artifacts',a.path);assert.match(a.sha256,/^[a-f0-9]{64}$/);}}
 assert.equal(checks['live-import-and-unseen-archive'].allUnreadPreserved,true);
 const article=checks['ticker-opens-exact-article'];assert.match(article.expectedBodySha256,/^[a-f0-9]{64}$/);assert.equal(article.renderedBodySha256,article.expectedBodySha256);assert.equal(article.onlySelectedRead,true);
 assert.equal(checks['journal-read-state-and-reload'].reloadExact,true);
 for(const speed of [1,10]){const c=checks['wall-clock-rotation-'+speed+'x'];assert.equal(c.selectedSpeed,speed);assert.equal(c.paused,true);assert.equal(c.nativeElapsedAfter,c.nativeElapsedBefore);assert(c.beforeBoundaryMs>=10000&&c.beforeBoundaryMs<12000);assert.equal(c.earlyRotation,false);assert(c.rotationMs>=12000&&c.rotationMs<=15000);assert.notEqual(c.headlineBefore,c.headlineAfter);}
 for(const name of ['hover-pauses','focus-pauses','manual-pause']){assert(checks[name].dwellMs>=12500);assert.equal(checks[name].changed,false);}
 assert.equal(checks['keyboard-reader-focus-return'].escapeCloses,true);assert.equal(checks['keyboard-reader-focus-return'].focusRestored,true);assert.equal(checks['keyboard-reader-focus-return'].enterOpens,true);assert.equal(checks['keyboard-reader-focus-return'].spaceOpens,true);
 const important=checks['important-unseen-autojournal'];assert.equal(important.openedFrom,'chronicle');assert.equal(important.initiallyUnread,true);assert.equal(important.presentWithoutTickerClick,true);assert.equal(important.bodyExact,true);assert.equal(important.chronicleFocusRestored,true);
 const stale=checks['stale-region-archive-preserved'];assert.equal(stale.currentEligible,false);assert.equal(stale.regionContinuityBroken,true);assert.equal(stale.archivePresent,true);assert.equal(stale.bodyExact,true);assert.equal(stale.physicalOwnersUnchanged,true);assert.equal(stale.historyUnchangedExceptRead,true);
 const reduced=checks['reduced-motion-default'];assert.equal(reduced.initiallyPaused,true);assert(reduced.dwellMs>=12500);assert.equal(reduced.changed,false);assert.equal(reduced.reducedAnimations,true);
 assert.equal(checks['no-duplicate-publications'].uniqueArticleIds,true);assert.equal(checks['no-duplicate-publications'].uniquePublicationIds,true);assert.equal(checks['no-duplicate-publications'].noNewPublications,true);
 const active=checks['active-news-pause-no-auto-resume'];assert.equal(active.startedUnpaused,true);assert.equal(active.actualNativeAdvance,true);assert.equal(active.pausedOnOpen,true);assert.equal(active.elapsedAfterOpen,active.elapsedAfterReaderDwell);assert.equal(active.elapsedAfterOpen,active.elapsedAfterCloseDwell);assert(active.readerDwellMs>=1000&&active.closedDwellMs>=1000);assert.equal(active.waitProjectExercised,false);assert.equal(active.waitProjectCoverage,'Source callback contract only; no eligible paid-project input supplied.');
 const reaction=checks['observed-reactive-article'];assert(reaction.articleId?.startsWith('R'));assert.equal(reaction.evidenceBacked,true);assert.equal(reaction.currentEligible,true);assert.equal(reaction.initiallyUnread,true);assert.equal(reaction.bodyExact,true);assert(['ticker','journal'].includes(reaction.openedFrom));assert.equal(reaction.physicalOwnersUnchanged,true);
 return {passed:true,checks:NEWS_CHECKS.length,release:report.build.release,sourceCommit:report.execution.sourceCommit,sourceSha256:report.build.sourceSha256,runUrl:report.execution.runUrl,scope:report.scope};
}

/** Derive critical claims again from captured saves, not report booleans alone. */
export function assertWorldNewsSavedStates(report,fixtures,saved){
 const by=Object.fromEntries(report.checks.map(c=>[c.name,c]));
 for(const c of report.checks){if(c.name==='active-news-pause-no-auto-resume')continue;const f=c.name==='important-unseen-autojournal'?fixtures.important:c.name==='stale-region-archive-preserved'?fixtures.stale:c.name==='observed-reactive-article'?fixtures.reactive:fixtures.live;assert.deepEqual(newsOwners(saved[c.name]),newsOwners(f.state),c.name+' saved canonical owners');}
 assert.deepEqual(saved['live-import-and-unseen-archive'].worldNews,fixtures.live.state.worldNews,'Journal opening preserves every unread flag');
 const article=by['ticker-opens-exact-article'],expected=fixtures.live.state.worldNews.publications.find(p=>p.articleId===article.articleId);assert(expected,'Measured article belongs to the pinned live input');assert.equal(article.publicationId,expected.id);assert.equal(article.expectedBodySha256,sha256(normalText(expected.body)));
 const liveRead=structuredClone(fixtures.live.state.worldNews);liveRead.publications.find(p=>p.id===expected.id).read=true;
 assert.deepEqual(saved['ticker-opens-exact-article'].worldNews,liveRead,'Only clicked article becomes read');assert.deepEqual(saved['journal-read-state-and-reload'].worldNews,liveRead,'Reload preserves exact journal');
 for(const speed of [1,10])assert.equal(saved['wall-clock-rotation-'+speed+'x'].speed,speed,'Actual saved speed matches the timer label');
 const ids=saved['no-duplicate-publications'].worldNews.publications;assert.equal(new Set(ids.map(p=>p.id)).size,ids.length);assert.equal(new Set(ids.map(p=>p.articleId)).size,ids.length);assert.deepEqual(ids.map(p=>p.articleId),fixtures.live.state.worldNews.publications.map(p=>p.articleId),'No publication inserted by UI');
 for(const [check,fixture,field]of [['important-unseen-autojournal',fixtures.important,'importantArticleIds'],['stale-region-archive-preserved',fixtures.stale,'staleArticleIds'],['observed-reactive-article',fixtures.reactive,'reactiveArticleIds']]){
  assert(fixture[field].includes(by[check].articleId));const expected=structuredClone(fixture.state.worldNews);expected.publications.find(p=>p.articleId===by[check].articleId).read=true;assert.deepEqual(saved[check].worldNews,expected,check+' preserved full article and publication history');
 }
 const active=saved['active-news-pause-no-auto-resume'],proof=by['active-news-pause-no-auto-resume'];assert.equal(active.paused,true);assert.equal(active.elapsed,proof.elapsedAfterCloseDwell);assert(proof.elapsedBeforeOpen>fixtures.live.state.elapsed&&proof.elapsedBeforeOpen<=proof.elapsedAfterOpen);assert(active.elapsed>fixtures.live.state.elapsed&&active.elapsed<=fixtures.live.state.elapsed+8,'Only bounded actual 1x native advancement before opening');assert.equal(active.ending,null);
 const news=structuredClone(active.worldNews);for(const p of news.publications)p.read=fixtures.live.state.worldNews.publications.find(q=>q.id===p.id)?.read;assert.deepEqual(news.publications,fixtures.live.state.worldNews.publications,'Short active pause check may only change news read flags');
 return true;
}

export async function verifyWorldNews({root=process.cwd(),evidencePath=NEWS_REPORT_PATH}={}){
 const report=JSON.parse(await readFile(inside(root,evidencePath))),{identity:inputs,fixtures}=await loadWorldNewsInputs({root,manifestPath:report.inputs?.manifestPath});
 const identity=await createWorldNewsIdentity({root}),result=assertWorldNewsReport(report,{identity,inputs});
 const artifactRoot=dirname(inside(root,evidencePath));let preservedPlan=null;
 if(report.resume?.plan){const planBytes=await readFile(inside(artifactRoot,report.resume.plan.artifact));assert.equal(sha256(planBytes),report.resume.plan.sha256);const plan=preservedPlan=validateWorldNewsResumePlan(JSON.parse(planBytes));assert.equal(plan.priorReportSha256,report.resume.priorReportSha256);assert.equal(report.resume.plan.repositoryPath,NEWS_RESUME_PLAN_PATH);}

 if(report.resume){const priorBytes=await readFile(inside(artifactRoot,report.resume.priorReport)),prior=JSON.parse(priorBytes);assert.equal(sha256(priorBytes),report.resume.priorReportSha256);let recipeAmendment;if(!isDeepStrictEqual(prior.build,identity)){assert(preservedPlan?.recipeAmendment,'The preserved resume plan must explicitly cite the reviewed amendment');assert.equal(preservedPlan.recipeAmendment.sha256,sha256(await readFile(inside(root,NEWS_CASE_AMENDMENT_PATH))));recipeAmendment=loadWorldNewsPublishedCaseAmendment({root});}const names=validateWorldNewsCarry(prior,{identity,inputs,recipeAmendment});assert.deepEqual([...names].sort(),[...report.resume.carriedChecks].sort());assert.deepEqual(prior.execution,report.resume.priorExecution);for(const c of report.checks.filter(c=>c.carried))assert.deepEqual(c,{...prior.checks.find(p=>p.name===c.name),carried:true},'Original passed check and execution provenance are immutable');}

 const saved={};
 for(const c of report.checks)for(const artifact of c.artifacts){
  const bytes=await readFile(inside(artifactRoot,artifact.path));assert.equal(sha256(bytes),artifact.sha256,c.name+' '+artifact.kind+' artifact bytes');
  if(artifact.kind==='save')saved[c.name]=JSON.parse(bytes);
  if(artifact.kind==='screenshot')assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a','Screenshot must contain PNG bytes');
  if(artifact.kind==='html')assert.match(bytes.toString(),/world-news-(ticker|reader)/,'Capture the actual news UI');
 }
 assertWorldNewsSavedStates(report,fixtures,saved);
 return result;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(await verifyWorldNews({evidencePath:process.argv.find(s=>s.startsWith('--evidence='))?.slice(11)||NEWS_REPORT_PATH})));
