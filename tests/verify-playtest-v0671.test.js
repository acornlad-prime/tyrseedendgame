import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, writeFile, mkdir, rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createGame, restoreGame} from '../src/engine.js';
import {assertPlaytestReport, verifyPlaytestArtifacts, verifyPlaytestExecution, assertPlaytestReviewLock, assertPlaytestRuntimeDelta, assertPlaytestRetainedArtifacts, loadPlaytestResume, playtestInputs, playtestHash, PLAYTEST_SOURCE, PLAYTEST_BASE} from '../scripts/verify-playtest-v0671.mjs';
import {retainedPlaytestEvidence} from '../scripts/playtest-browser-v0671.mjs';

function fixture() {
  const build = {sourceSha256:PLAYTEST_SOURCE, runtimeBaseCommit:PLAYTEST_BASE};
  const manifest = {requiredChecks:{planning:['read-only-route','reload']}};
  const report = {kind:'playtest-v0671-browser', version:1, passed:true, ciExecution:true,
    browserChecksRun:true, campaignAcceptance:false, build, errors:[], browser:'145.0.0',
    execution:{sourceCommit:'1'.repeat(40),runId:'123',runUrl:'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/123'},
    sessions:[{name:'planning', errors:[], checks:[{id:'read-only-route',executed:true},{id:'reload',executed:true}],
      screens:[{id:'planning',png:'screen.png',data:'screen.json',horizontalOverflow:false}],inputPath:'input.json',terminalPath:'terminal.json'}],
    artifacts:['screen.png','screen.json','input.json','terminal.json'].map(path=>({path,sha256:'a'.repeat(64)}))};
  return {report, context:{build,manifest}};
}
test('current bounded browser report accepts its complete exact check set',()=>{
  const {report,context}=fixture(); assert.equal(assertPlaytestReport(report,context),true);
});
for (const [name,change] of [
  ['preflight-only evidence',r=>{r.browserChecksRun=false;}],
  ['local evidence presented as CI',r=>{r.ciExecution=false;}],
  ['invented campaign coverage',r=>{r.campaignAcceptance=true;}],
  ['wrong build',r=>{r.build={sourceSha256:'0'.repeat(64)};}],
  ['wrong run URL',r=>{r.execution.runUrl='https://example.com';}],
  ['missing expected check',r=>{r.sessions[0].checks.pop();}],
  ['failed check',r=>{r.sessions[0].checks[0].executed=false;}],
  ['retained old check',r=>{r.sessions[0].checks[0].retainedFrom='123';}],
  ['missing screenshot',r=>{r.sessions[0].screens=[];}],
  ['DOM data passed as screenshot',r=>{r.sessions[0].screens[0].png='screen.json';}],
  ['overflowing screenshot',r=>{r.sessions[0].screens[0].horizontalOverflow=true;}],
  ['missing saved state',r=>{r.artifacts=r.artifacts.filter(a=>a.path!=='terminal.json');}],
  ['duplicate artifact',r=>{r.artifacts.push(r.artifacts[0]);}],
  ['page error',r=>{r.sessions[0].errors.push('unhandled exception');}],
]) test(`release verifier rejects ${name}`,()=>{
  const {report,context}=fixture(); change(report); assert.throws(()=>assertPlaytestReport(report,context));
});
test('acceptance binds report identity to actual CI while review lock retains original acceptance',()=>{
  const {report,context:{build}}=fixture();
  const env={GITHUB_ACTIONS:'true',GITHUB_SHA:report.execution.sourceCommit,GITHUB_RUN_ID:'123'};
  verifyPlaytestExecution(report,env);
  assert.throws(()=>verifyPlaytestExecution(report,{...env,GITHUB_RUN_ID:'124'}));
  assert.throws(()=>verifyPlaytestExecution(report,{...env,GITHUB_SHA:'2'.repeat(40)}));
  const review={passed:true,screenshotsReviewed:true,runId:'123',runUrl:report.execution.runUrl,screenshots:['screen.png'],screenshotSources:[{screenshot:'screen.png',runId:'123',sourceCommit:report.execution.sourceCommit}]};
  const raw=JSON.stringify(report),reviewRaw=JSON.stringify(review),lock={resultSha256:playtestHash(raw),sourceSha256:build.sourceSha256,reviewSha256:playtestHash(reviewRaw),sourceCommit:report.execution.sourceCommit,runId:'123'};
  assertPlaytestReviewLock({report,build,raw,lock,reviewRaw});
  for(const key of ['resultSha256','sourceSha256','reviewSha256','sourceCommit','runId'])assert.throws(()=>assertPlaytestReviewLock({report,build,raw,lock:{...lock,[key]:'wrong'},reviewRaw}),key);
  assert.throws(()=>assertPlaytestReviewLock({report,build,raw,lock,reviewRaw:JSON.stringify({...review,screenshots:[]})}));
});
async function artifactFixture(){
  const root=await mkdtemp(join(tmpdir(),'lh-v0671-verifier-')),dir=join(root,'evidence');await mkdir(dir);
  const state=restoreGame(createGame());state.paused=true;
  const payload=JSON.stringify(state),data=JSON.stringify({horizontalOverflow:false});
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6f1cAAAAASUVORK5CYII=','base64');
  await writeFile(join(root,'source.json'),payload);
  const manifest={entries:[{id:'planning',path:'source.json',sha256:playtestHash(payload)}]};
  const {report}=fixture();report.artifacts=[];
  for(const [path,bytes] of [['input.json',payload],['terminal.json',payload],['screen.json',data],['screen.png',png]]){await writeFile(join(dir,path),bytes);report.artifacts.push({path,sha256:playtestHash(bytes)});}
  return {root,dir,report,manifest,path:join(dir,'result.json'),state};
}
test('artifact verification checks real hashes, PNG bytes, immutable inputs and native saved state',async()=>{
  const f=await artifactFixture();
  try{await verifyPlaytestArtifacts(f);
    const image=f.report.artifacts.find(a=>a.path==='screen.png'),original=image.sha256;
    image.sha256='0'.repeat(64);await assert.rejects(()=>verifyPlaytestArtifacts(f));image.sha256=original;
    const fake='{"not":"an image"}';await writeFile(join(f.dir,'fake.txt'),fake);f.report.artifacts.push({path:'fake.txt',sha256:playtestHash(fake)});f.report.sessions[0].screens[0].png='fake.txt';await assert.rejects(()=>verifyPlaytestArtifacts(f));f.report.sessions[0].screens[0].png='screen.png';
    const changed=structuredClone(f.state);changed.elapsed+=.25;const changedBytes=JSON.stringify(changed);await writeFile(join(f.dir,'input.json'),changedBytes);f.report.artifacts.find(a=>a.path==='input.json').sha256=playtestHash(changedBytes);await assert.rejects(()=>verifyPlaytestArtifacts(f));
  }finally{await rm(f.root,{recursive:true,force:true});}
});
test('retention permits only the reviewed app repaint delta',()=>{
  const before={sourceSha256:'old',inputs:[{path:'src/app.js',sha256:'a'},{path:'src/engine.js',sha256:'engine'}]};
  const current={sha256:'new',files:[{path:'app.js',sha256:'b'},{path:'engine.js',sha256:'engine'}]};
  const metadata={priorSourceSha256:'old',currentSourceSha256:'new',runtimeReview:{passed:true},permittedRuntimeDelta:[{path:'src/app.js',beforeSha256:'a',afterSha256:'b',reason:'reviewed'}]};
  assertPlaytestRuntimeDelta(before,current,metadata);
  assert.throws(()=>assertPlaytestRuntimeDelta(before,{...current,files:[current.files[0],{path:'engine.js',sha256:'changed'}]},metadata));
  assert.throws(()=>assertPlaytestRuntimeDelta(before,current,{...metadata,runtimeReview:{passed:false}}));
});
test('actual failed-run retention preserves 12 checks without relabelling the four failed cases',async()=>{
  const resume=await loadPlaytestResume(),{manifest}=await playtestInputs();
  const sessions=resume.report.sessions.map(old=>{
    if(old.name==='local-planning')return retainedPlaytestEvidence(old,resume.metadata,{wholeSession:true});
    const kept=retainedPlaytestEvidence(old,resume.metadata);
    return {name:old.name,errors:[],inputPath:`${old.name}-input.json`,terminalPath:`${old.name}-terminal.json`,checks:[...kept.checks,...resume.metadata.executeChecks[old.name].map(id=>({id,executed:true}))],screens:[...kept.screens,{id:`${old.name}-new`,png:`${old.name}-new.png`,data:`${old.name}-new.json`,horizontalOverflow:false}]};
  });
  const paths=new Set(sessions.flatMap(session=>[session.inputPath,session.terminalPath,...session.screens.flatMap(screen=>[screen.png,screen.data])]));
  const {report,context:{build}}=fixture();Object.assign(report,{sessions,resume:resume.metadata,artifacts:[...paths].map(path=>({path,sha256:'a'.repeat(64)}))});
  assertPlaytestReport(report,{build,manifest,resume});
  const removed=report.sessions[0].screens.pop();assert.throws(()=>assertPlaytestReport(report,{build,manifest,resume}));report.sessions[0].screens.push(removed);
  report.sessions[0].checks[0].retainedFrom=123;assert.throws(()=>assertPlaytestReport(report,{build,manifest,resume}));
  assert.throws(()=>retainedPlaytestEvidence(resume.report.sessions[1],{...resume.metadata,preserveChecks:{...resume.metadata.preserveChecks,'returning-hunt':['saved-late-wait-reload-and-cancel']}}));
});
test('retained files keep original hashes including the failed result and cannot be omitted',()=>{
  const resume={report:{artifacts:[{path:'screen.png',sha256:'original'}]},metadata:{priorResultSha256:'original-result'}};
  const report={artifacts:[{path:'retained/screen.png',sha256:'original'},{path:'retained/result.json',sha256:'original-result'}]};
  assertPlaytestRetainedArtifacts(report,resume);
  report.artifacts[0].sha256='rewritten';assert.throws(()=>assertPlaytestRetainedArtifacts(report,resume));report.artifacts[0].sha256='original';
  report.artifacts[1].sha256='relabeled-result';assert.throws(()=>assertPlaytestRetainedArtifacts(report,resume));report.artifacts[1].sha256='original-result';
  report.artifacts.pop();assert.throws(()=>assertPlaytestRetainedArtifacts(report,resume));
});
