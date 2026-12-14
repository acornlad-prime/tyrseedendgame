import test from 'node:test';
import assert from 'node:assert/strict';
import {NEWS_CHECKS,NEWS_REPORT_KIND,NEWS_RECIPE_FILES,assertWorldNewsReport,inside,normalText} from '../scripts/verify-world-news-v055.mjs';

// Synthetic verifier-unit data only. No screenshots exist and no browser/CI
// execution is claimed by this fixture. Full verification also reads every byte.
const h='a'.repeat(64);
function fixture(){
 const identity={release:'0.55.0',sourceSha256:h,assetSha256:h,manifestSha256:h,indexSha256:h,sourceIndexSha256:h,packageSha256:h,recipeFiles:Object.fromEntries(NEWS_RECIPE_FILES.map(p=>[p,h]))};
 const inputs={manifestPath:'docs/qa/v055-news-inputs/manifest.json',manifestSha256:h,provenance:{kind:'unit-fixture',description:'Synthetic verifier-unit shape, not executed browser evidence'},fixtures:[]};
 const checks=NEWS_CHECKS.map(name=>({name,passed:true,horizontalOverflow:false,artifacts:['screenshot','html','save'].map(kind=>({kind,path:name+'.'+({screenshot:'png',html:'html',save:'json'}[kind]),sha256:h}))}));
 const by=Object.fromEntries(checks.map(c=>[c.name,c]));
 Object.assign(by['live-import-and-unseen-archive'],{allUnreadPreserved:true});
 Object.assign(by['ticker-opens-exact-article'],{expectedBodySha256:h,renderedBodySha256:h,onlySelectedRead:true});
 Object.assign(by['journal-read-state-and-reload'],{reloadExact:true});
 for(const speed of [1,10])Object.assign(by['wall-clock-rotation-'+speed+'x'],{selectedSpeed:speed,paused:true,nativeElapsedBefore:80,nativeElapsedAfter:80,beforeBoundaryMs:10550,earlyRotation:false,rotationMs:12250,headlineBefore:'3',headlineAfter:'2'});
 for(const name of ['hover-pauses','focus-pauses','manual-pause'])Object.assign(by[name],{dwellMs:12610,changed:false});
 Object.assign(by['keyboard-reader-focus-return'],{escapeCloses:true,focusRestored:true,enterOpens:true,spaceOpens:true});
 Object.assign(by['important-unseen-autojournal'],{initiallyUnread:true,presentWithoutTickerClick:true,openedFrom:'chronicle',bodyExact:true,chronicleFocusRestored:true});
 Object.assign(by['stale-region-archive-preserved'],{currentEligible:false,regionContinuityBroken:true,archivePresent:true,bodyExact:true,physicalOwnersUnchanged:true,historyUnchangedExceptRead:true});
 Object.assign(by['reduced-motion-default'],{initiallyPaused:true,dwellMs:12610,changed:false,reducedAnimations:true});
 Object.assign(by['no-duplicate-publications'],{uniqueArticleIds:true,uniquePublicationIds:true,noNewPublications:true});
 Object.assign(by['active-news-pause-no-auto-resume'],{startedUnpaused:true,actualNativeAdvance:true,pausedOnOpen:true,elapsedBeforeOpen:80.25,elapsedAfterOpen:80.5,elapsedAfterReaderDwell:80.5,elapsedAfterCloseDwell:80.5,readerDwellMs:1100,closedDwellMs:1100,waitProjectExercised:false,waitProjectCoverage:'Source callback contract only; no eligible paid-project input supplied.'});
 Object.assign(by['observed-reactive-article'],{articleId:'R001',evidenceBacked:true,currentEligible:true,initiallyUnread:true,bodyExact:true,openedFrom:'ticker',physicalOwnersUnchanged:true});
 const report={kind:NEWS_REPORT_KIND,version:1,passed:true,browserChecksRun:true,campaignAcceptance:false,ciExecution:true,timerScope:'Real wall-clock presentation while native simulation is paused; selected 1x/10x are not active-speed performance measurements.',errors:[],build:structuredClone(identity),inputs:structuredClone(inputs),execution:{provider:'github-actions',sourceCommit:'b'.repeat(40),runId:'123',runAttempt:'1',runUrl:'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/123'},browser:{engine:'chromium',version:'unit-only'},durationMs:110000,checks,scope:'Unit shape only'};
 for(const c of checks)c.execution=structuredClone(report.execution);
 return {report,identity,inputs,by};
}
const reject=mutate=>{const f=fixture();mutate(f);assert.throws(()=>assertWorldNewsReport(f.report,{identity:f.identity,inputs:f.inputs}));};

test('complete synthetic verifier shape passes the pure contract, not artifact verification',()=>{const f=fixture();const r=assertWorldNewsReport(f.report,{identity:f.identity,inputs:f.inputs});assert.equal(r.passed,true);assert.equal(r.checks,15);});
test('rejects unexecuted, failed or local-browser evidence',()=>{for(const key of ['passed','browserChecksRun','ciExecution'])reject(f=>f.report[key]=false);reject(f=>f.report.execution.provider='cloud-local');reject(f=>f.report.failure='previous failure');reject(f=>f.report.campaignAcceptance=true);});
test('rejects changed source, built assets, build manifest and recipe bytes',()=>{for(const key of ['sourceSha256','assetSha256','manifestSha256','indexSha256'])reject(f=>f.report.build[key]='c'.repeat(64));reject(f=>f.report.build.recipeFiles[NEWS_RECIPE_FILES[0]]='c'.repeat(64));reject(f=>f.report.build.release='0.54.0');});
test('rejects stale input identity or invented execution linkage',()=>{reject(f=>f.report.inputs.manifestSha256='c'.repeat(64));reject(f=>f.report.execution.sourceCommit='unknown');reject(f=>f.report.execution.runId=null);reject(f=>f.report.execution.runUrl='https://example.com/123');});
test('requires every distinct check, with actual artifact references',()=>{reject(f=>f.report.checks.pop());reject(f=>f.report.checks[1]=structuredClone(f.report.checks[0]));reject(f=>f.report.checks[0].artifacts.pop());reject(f=>f.report.checks[0].artifacts[0].sha256='TODO');reject(f=>f.report.checks[0].artifacts[0].path='../other.png');});
test('rejects premature or delayed headline rotation and native-clock advancement',()=>{for(const speed of [1,10]){const name='wall-clock-rotation-'+speed+'x';reject(f=>f.by[name].rotationMs=11999);reject(f=>f.by[name].rotationMs=15001);reject(f=>f.by[name].beforeBoundaryMs=12001);reject(f=>f.by[name].earlyRotation=true);reject(f=>f.by[name].headlineAfter=f.by[name].headlineBefore);reject(f=>f.by[name].nativeElapsedAfter++);reject(f=>f.by[name].paused=false);}});
test('does not relabel paused timer windows as active simulation performance',()=>{reject(f=>f.report.timerScope='Passed active 10x performance');reject(f=>f.report.durationMs=150001);});
test('rejects empty pause claims or a rotating reduced-motion ticker',()=>{for(const key of ['hover-pauses','focus-pauses','manual-pause']){reject(f=>f.by[key].dwellMs=12000);reject(f=>f.by[key].changed=true);}reject(f=>f.by['reduced-motion-default'].changed=true);reject(f=>f.by['reduced-motion-default'].initiallyPaused=false);reject(f=>f.by['reduced-motion-default'].reducedAnimations=false);});
test('requires exact article text, selected-only read state and persistence',()=>{reject(f=>f.by['ticker-opens-exact-article'].renderedBodySha256='d'.repeat(64));reject(f=>f.by['ticker-opens-exact-article'].onlySelectedRead=false);reject(f=>f.by['journal-read-state-and-reload'].reloadExact=false);});
test('requires unseen substantial articles, preserved stale history and physical owners',()=>{for(const key of ['initiallyUnread','presentWithoutTickerClick','bodyExact'])reject(f=>f.by['important-unseen-autojournal'][key]=false);for(const key of ['archivePresent','bodyExact','physicalOwnersUnchanged','historyUnchangedExceptRead'])reject(f=>f.by['stale-region-archive-preserved'][key]=false);reject(f=>f.by['stale-region-archive-preserved'].currentEligible=true);});
test('requires keyboard operability, focus return, no duplicates and no overflow',()=>{for(const key of ['escapeCloses','focusRestored','enterOpens','spaceOpens'])reject(f=>f.by['keyboard-reader-focus-return'][key]=false);for(const key of ['uniqueArticleIds','uniquePublicationIds','noNewPublications'])reject(f=>f.by['no-duplicate-publications'][key]=false);reject(f=>f.report.checks[0].horizontalOverflow=true);});
test('artifact/input paths cannot escape their declared root',()=>{for(const path of ['/etc/passwd','../sibling','a/../../sibling','a\\b',''])assert.throws(()=>inside('/tmp/world-news-test',path));assert.equal(inside('/tmp/world-news-test','safe/file.json'),'/tmp/world-news-test/safe/file.json');});
test('body comparison normalizes whitespace and Unicode, not content or case',()=>{assert.equal(normalText('cafe\u0301\n\n text'),'café text');assert.notEqual(normalText('A story'),normalText('a story'));});

// Saved-state contracts use synthetic owners and journal rows, not campaign data.
const {assertWorldNewsSavedStates,sha256}=await import('../scripts/verify-world-news-v055.mjs');
function savedFixture(){
 const {report,by}=fixture();
 const row=(id,articleId,body)=>({id,articleId,headline:'Test '+articleId,body,place:'Unit fixture',category:'Unit',publishedAt:10,read:false,evidence:null});
 const news={version:1,publications:[row(1,'W001','Exact complete body.'),row(2,'W002','Another complete body.')]};
 const state={elapsed:80,paused:true,ending:null,worldNews:news};
 const fixtures={live:{state:structuredClone(state)},important:{state:structuredClone(state),importantArticleIds:['W001']},stale:{state:{...structuredClone(state),elapsed:9000,ending:{kind:'unit-terminal'}},staleArticleIds:['W001']}};
 fixtures.reactive={state:structuredClone(state),reactiveArticleIds:['R001']};fixtures.reactive.state.worldNews.publications[0].articleId='R001';fixtures.reactive.state.worldNews.publications[0].evidence={trigger:'unit-observation'};
 const saved={};for(const name of NEWS_CHECKS){const source=name==='important-unseen-autojournal'?fixtures.important:name==='stale-region-archive-preserved'?fixtures.stale:name==='observed-reactive-article'?fixtures.reactive:fixtures.live;saved[name]=structuredClone(source.state);}
 Object.assign(by['ticker-opens-exact-article'],{articleId:'W002',publicationId:2,expectedBodySha256:sha256(normalText(news.publications[1].body)),renderedBodySha256:sha256(normalText(news.publications[1].body))});
 for(const name of ['ticker-opens-exact-article','journal-read-state-and-reload'])saved[name].worldNews.publications[1].read=true;
 for(const speed of [1,10])saved['wall-clock-rotation-'+speed+'x'].speed=speed;
 for(const name of ['important-unseen-autojournal','stale-region-archive-preserved']){by[name].articleId='W001';saved[name].worldNews.publications[0].read=true;}
 saved['active-news-pause-no-auto-resume'].elapsed=80.5;saved['observed-reactive-article'].worldNews.publications[0].read=true;
 return {report,fixtures,saved,by};
}
test('captured saves independently establish journal, exact text, owners and speed claims',()=>{const f=savedFixture();assert.equal(assertWorldNewsSavedStates(f.report,f.fixtures,f.saved),true);});
test('captured saves reject extra read flags, body changes and canonical-owner edits',()=>{for(const mutate of [f=>f.saved['ticker-opens-exact-article'].worldNews.publications[0].read=true,f=>f.saved['journal-read-state-and-reload'].worldNews.publications[1].body='Altered',f=>f.saved['stale-region-archive-preserved'].biomass=100,f=>f.saved['important-unseen-autojournal'].worldNews.publications[0].publishedAt=11]){const f=savedFixture();mutate(f);assert.throws(()=>assertWorldNewsSavedStates(f.report,f.fixtures,f.saved));}});
test('captured saves reject mislabeled speed, fabricated article and duplicate publication',()=>{for(const mutate of [f=>f.saved['wall-clock-rotation-10x'].speed=1,f=>f.by['ticker-opens-exact-article'].articleId='W999',f=>f.saved['no-duplicate-publications'].worldNews.publications.push(structuredClone(f.saved['no-duplicate-publications'].worldNews.publications[0]))]){const f=savedFixture();mutate(f);assert.throws(()=>assertWorldNewsSavedStates(f.report,f.fixtures,f.saved));}});

const {validateWorldNewsCarry}=await import('../scripts/verify-world-news-v055.mjs');
test('failed/unreached resume accepts only exact-identity passed checks with original execution',()=>{const f=fixture();f.report.passed=false;f.report.failure='Transient screenshot interruption';f.report.checks=f.report.checks.slice(0,2);assert.deepEqual(validateWorldNewsCarry(f.report,{identity:f.identity,inputs:f.inputs}),NEWS_CHECKS.slice(0,2));});
test('resume rejects completed reports, changed runtime/recipe/inputs, errors and incomplete checks',()=>{
 for(const mutate of [f=>f.report.passed=true,f=>f.report.build.sourceSha256='c'.repeat(64),f=>f.report.build.recipeFiles[NEWS_RECIPE_FILES[0]]='c'.repeat(64),f=>f.report.inputs.manifestSha256='c'.repeat(64),f=>f.report.errors.push('Runtime error'),f=>f.report.checks[0].passed=false,f=>f.report.checks[0].execution.sourceCommit='unknown']){
  const f=fixture();f.report.passed=false;f.report.failure='Stopped';f.report.checks=f.report.checks.slice(0,2);mutate(f);assert.throws(()=>validateWorldNewsCarry(f.report,{identity:f.identity,inputs:f.inputs}));
 }
});
test('active reader pause cannot be claimed if elapsed continues or project coverage is invented',()=>{reject(f=>f.by['active-news-pause-no-auto-resume'].elapsedAfterReaderDwell++);reject(f=>f.by['active-news-pause-no-auto-resume'].elapsedAfterCloseDwell++);reject(f=>f.by['active-news-pause-no-auto-resume'].waitProjectExercised=true);});
test('news-open callback explicitly clears project waiting as well as pausing native realtime (source contract, not project browser evidence)',async()=>{
 const {readFile}=await import('node:fs/promises');const source=await readFile(new URL('../src/app.js',import.meta.url),'utf8');const callback=source.match(/mountWorldNews\(\{getState:[\s\S]*?pause:\(\)=>\{([\s\S]*?)\},blocked:/)?.[1];assert(callback,'Locate the actual mounted news callback');
 for(const pattern of [/stopNext\(\)/,/discardNativeWork\(\)/,/waitingFor=null/,/state\.paused=true/,/realtimeClock\.reset\(\)/,/saveGame\(\)/])assert.match(callback,pattern);
});

test('carried checks retain original execution while new checks identify the real resume run',()=>{
 const f=fixture(),original=structuredClone(f.report.execution);f.report.execution={...original,runId:'456',runUrl:'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/456'};
 for(const[cidx,c]of f.report.checks.entries()){if(cidx<2)c.carried=true;else c.execution=structuredClone(f.report.execution);}
 f.report.resume={kind:'failed-unreached-only',priorReport:'prior-result.json',priorReportSha256:h,priorExecution:original,carriedChecks:NEWS_CHECKS.slice(0,2),executedChecks:NEWS_CHECKS.slice(2)};
 assert.equal(assertWorldNewsReport(f.report,{identity:f.identity,inputs:f.inputs}).passed,true);
 f.report.resume.carriedChecks.pop();assert.throws(()=>assertWorldNewsReport(f.report,{identity:f.identity,inputs:f.inputs}));
});

const {validateWorldNewsResumePlan}=await import('../scripts/verify-world-news-v055.mjs');
test('committed resume plan uses the existing artifact root and exact prior report hash',()=>{const p={kind:'v055-world-news-failed-resume',version:1,priorReport:'docs/qa/world-news-v055-failed/result.json',priorReportSha256:h,output:'browser-results/world-news-v055-resume'};assert.equal(validateWorldNewsResumePlan(p),p);for(const change of [{output:'unuploaded-results/news'},{priorReport:'../other/result.json'},{priorReportSha256:'unknown'},{version:2}])assert.throws(()=>validateWorldNewsResumePlan({...p,...change}));});

test('new active-10x ticker selections need a full 12.5-wall-second freshness horizon; paused selections do not (pure unit, not active browser performance)',async()=>{
 const {createGame}=await import('../src/engine.js');const {worldNewsTick}=await import('../src/world-news.js');const {newsTickerCandidates}=await import('../src/world-news-ui.js');
 const state=createGame();state.elapsed=10;worldNewsTick(state);const p=state.worldNews.publications[0];assert(p);
 state.speed=10;state.paused=false;state.elapsed=185;assert.deepEqual(newsTickerCandidates(state,[p]),[p]);
 state.elapsed=185.25;assert.deepEqual(newsTickerCandidates(state,[p]),[]);
 state.paused=true;assert.deepEqual(newsTickerCandidates(state,[p]),[p]);
 state.elapsed=310;assert.deepEqual(newsTickerCandidates(state,[p]),[p]);state.elapsed=310.25;assert.deepEqual(newsTickerCandidates(state,[p]),[]);
});
test('observed reaction evidence cannot be replaced by an unrelated ordinary story or missing source',()=>{reject(f=>f.by['observed-reactive-article'].articleId='W001');reject(f=>f.by['observed-reactive-article'].evidenceBacked=false);reject(f=>f.by['observed-reactive-article'].currentEligible=false);});

// One reviewed harness correction for one actual failed CI run; not a generic
// recipe waiver. Original report and source snapshots are immutable evidence.
const {assertWorldNewsPublishedCaseAmendment,loadWorldNewsPublishedCaseAmendment,createWorldNewsIdentity,loadWorldNewsInputs}=await import('../scripts/verify-world-news-v055.mjs');
async function actualCaseAmendment(){
 const {readFile}=await import('node:fs/promises');const prior=JSON.parse(await readFile(new URL('../docs/qa/world-news-v055-prior-40550473344/result.json',import.meta.url),'utf8'));
 const identity=await createWorldNewsIdentity(),{identity:inputs}=await loadWorldNewsInputs();return {prior,identity,inputs,amendment:loadWorldNewsPublishedCaseAmendment()};
}
test('exact CSS-case amendment carries the actual 13 checks and leaves only stale/reduced-motion',async()=>{
 const f=await actualCaseAmendment();assert.equal(assertWorldNewsPublishedCaseAmendment(f.prior,f),true);assert.deepEqual(validateWorldNewsCarry(f.prior,{...f,recipeAmendment:f.amendment}),f.prior.checks.map(c=>c.name));assert.equal(f.prior.checks.length,13);assert.deepEqual(f.amendment.executedChecks,['stale-region-archive-preserved','reduced-motion-default']);
});
test('CSS-case amendment cannot authorize runtime, inputs, other recipe changes or edited prior checks',async()=>{
 const original=await actualCaseAmendment();for(const mutate of [
  f=>f.identity.sourceSha256='c'.repeat(64),f=>f.identity.assetSha256='c'.repeat(64),f=>f.identity.manifestSha256='c'.repeat(64),f=>f.inputs.manifestSha256='c'.repeat(64),
  f=>f.identity.recipeFiles['.github/workflows/checkpoint.yml']='c'.repeat(64),f=>f.identity.recipeFiles['scripts/world-news-browser-v055.mjs']='c'.repeat(64),f=>f.identity.recipeFiles['scripts/verify-world-news-v055.mjs']='c'.repeat(64),
  f=>f.prior.checks[0].execution.runId='40550473345',f=>f.prior.checks.pop(),f=>f.amendment.executedChecks.push('wall-clock-rotation-10x'),f=>f.amendment.priorReportSha256='c'.repeat(64),f=>f.amendment.currentRecipeFiles['scripts/verify-world-news-v055.mjs']='c'.repeat(64),
 ]){const f=structuredClone(original);mutate(f);assert.throws(()=>assertWorldNewsPublishedCaseAmendment(f.prior,f));}
});
test('an amended resume plan must explicitly cite this fixed amendment and actual prior report',()=>{
 const p={kind:'v055-world-news-failed-resume',version:1,priorReport:'docs/qa/world-news-v055-prior-40550473344/result.json',priorReportSha256:'657897126ed28bd7769232b10c6893eff56cc7106cb44809f966f3b870a2ede6',output:'browser-results/world-news-v055-resume-40550473344',recipeAmendment:{path:'docs/qa/world-news-v055-published-case-amendment.json',sha256:h}};
 assert.equal(validateWorldNewsResumePlan(p),p);assert.throws(()=>validateWorldNewsResumePlan({...p,priorReportSha256:h}));assert.throws(()=>validateWorldNewsResumePlan({...p,recipeAmendment:{...p.recipeAmendment,path:'other-amendment.json'}}));
});
