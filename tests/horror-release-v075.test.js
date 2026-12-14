import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {horrorSamplesV075,assertHorrorRenderedV075} from '../scripts/horror-browser-v075.mjs';
import {HORROR_CHECKS_V075,HORROR_KIND_V075,HORROR_RECIPE_V075,hash,inside,assertHorrorReportV075,verifyHorrorArtifactsV075} from '../scripts/verify-horror-release-v075.mjs';
import {earthText} from '../src/earth-setting.js';
import {restoreGame} from '../src/engine.js';
const clock=t=>`${Math.floor(t/3600)}h ${Math.floor(t%3600/60)}m`;
test('bounded authored inputs cover current/history, both catalog halves and both exact documentary resolutions',()=>{
 const samples=horrorSamplesV075();assert.deepEqual(samples.flatMap(s=>[s.id+'-1440',s.id+'-390']),HORROR_CHECKS_V075);
 assert.equal(samples[0].expected[0].current,true);assert.equal(samples[1].expected[0].historical,true);
 for(const s of samples.filter(s=>s.kind==='news'))assert.deepEqual(restoreGame(s.input),s.input);
 for(const [s,branch] of [[samples[4],'continued'],[samples[5],'disrupted']]){assert.equal(s.expected.length,3);assert.equal(s.expected[2].arc.branch,branch);assert(s.expected[0].evidenceAt<s.expected[1].evidenceAt&&s.expected[1].evidenceAt<s.expected[2].evidenceAt);}
});
test('exact renderer checks preserve transformed creature prose, article bodies and dated source disclosure',()=>{
 for(const s of horrorSamplesV075()){
  const strings=s.expected.flatMap(r=>s.kind==='creature'?[earthText(r.title),earthText(r.body),earthText(r.evidence)]:[r.headline,r.body,'Published '+clock(r.publishedAt),'source record dated '+clock(r.evidenceAt)]);
  assert.doesNotThrow(()=>assertHorrorRenderedV075(s,strings.join('\n')));
  for(let i=0;i<strings.length;i++)assert.throws(()=>assertHorrorRenderedV075(s,strings.filter((_,j)=>j!==i).join('\n')));
  assert.throws(()=>assertHorrorRenderedV075(s,strings.join('\n')+' {unresolved}'));
 }
});
function passing(){
 const execution={environment:'cloud-local',commit:'a'.repeat(40),runId:null,runUrl:null,executablePath:'/usr/bin/chromium',launcherSha256:'b'.repeat(64),browserBinarySha256:'c'.repeat(64),nodeVersion:'v22.16.0',playwrightVersion:'1.59.1',browserVersion:'123'};
 const identity={sourceSha256:'d'.repeat(64)},checks=HORROR_CHECKS_V075.map(id=>({id,passed:true,authoredReadOnly:true,horizontalOverflow:false,elapsedBefore:100,elapsedAfter:100,physicalOwnersUnchanged:true,exactText:true,execution,artifacts:['input.json','expected.json','rendered.txt','rendered.html','top.png','detail.png','after.json'].map(suffix=>({path:id+'-'+suffix,sha256:'e'.repeat(64)})),...(id.startsWith('creature')?{detailsToggle:true,sourceLimitsVisible:true,projectionStable:true,recordIds:['record']}:{openerFocused:true,archiveSearch:true,closeReopen:true,focusReturn:true,readSaveRoundtrip:true,exactSourceDates:true,unreadFilter:true,...(id.startsWith('arc')?{relatedReports:true,threadFilter:true,articlesRead:3}:{})})}));
 for(const c of checks.filter(c=>!c.id.startsWith('creature')))c.artifacts.push({path:c.id+'-base-save.json',sha256:'e'.repeat(64)});
 return {identity,report:{kind:HORROR_KIND_V075,passed:true,identity,campaignAcceptance:false,nativeSeconds:0,authoredInputs:true,errors:[],durationMs:1000,execution,checks}};
}
test('report gate rejects stale source, partial coverage, malformed provenance, absent artifacts and fake progression',()=>{
 const {identity,report}=passing();assert.doesNotThrow(()=>assertHorrorReportV075(report,identity));
 for(const alter of [r=>r.identity.sourceSha256='changed',r=>r.checks.pop(),r=>r.nativeSeconds=1,r=>r.campaignAcceptance=true,r=>r.checks[0].horizontalOverflow=true,r=>r.checks[0].artifacts.pop(),r=>r.execution.runId='invented',r=>r.checks[4].readSaveRoundtrip=false,r=>r.checks[8].relatedReports=false,r=>r.checks[0].elapsedAfter++,r=>r.durationMs=180001]){const r=structuredClone(report);alter(r);assert.throws(()=>assertHorrorReportV075(r,identity));}
});
test('artifact verifier checks exact bytes, PNG signatures and safe unique paths',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'horror-v075-'));
 try{const body=Buffer.from('89504e470d0a1a0a','hex');await writeFile(join(dir,'proof.png'),body);const report={checks:[{passed:true,artifacts:[{path:'proof.png',sha256:hash(body)}]}]};await verifyHorrorArtifactsV075(report,dir);await writeFile(join(dir,'proof.png'),'changed');await assert.rejects(verifyHorrorArtifactsV075(report,dir));
  assert.throws(()=>inside(dir,'../outside'));assert.throws(()=>inside(dir,'/absolute'));assert.throws(()=>inside(dir,'nested\\path'));report.checks[0].artifacts.push(report.checks[0].artifacts[0]);await writeFile(join(dir,'proof.png'),body);await assert.rejects(verifyHorrorArtifactsV075(report,dir),/Duplicate/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('all preserved entrypoints route v0.75 before old releases, with recipe/workflows identity and no broad campaign invocation',async()=>{
 for(const p of ['scripts/later-mobile-browser-v053.mjs','scripts/planetary-invasion-browser-smoke.mjs','scripts/verify-planetary-mind-browser.mjs']){const s=await readFile(p,'utf8');assert(s.indexOf("version==='0.75.0'")<s.indexOf("version==='0.74.0'"));assert(s.includes(p.includes('verify-')?'verifyHorrorReleaseV075':'runHorrorBrowserV075'));assert(HORROR_RECIPE_V075.includes(p));}
 for(const p of ['.github/workflows/pages.yml','.github/workflows/checkpoint.yml'])assert(HORROR_RECIPE_V075.includes(p));
 const s=await readFile('scripts/horror-browser-v075.mjs','utf8');assert.doesNotMatch(s,/\bact\s*\(|\btick\s*\(|runCampaign|\.click\([^\n]*data-action/);assert.match(s,/--preflight-only/);assert.match(s,/Exact-identity failed\/unreached only/);assert.match(s,/assert.deepEqual\(await horrorIdentityV075\(\),identity/);
});
test('CSS uppercase date labels preserve exact source times without weakening headline/body checks',()=>{
 const sample=horrorSamplesV075().find(s=>s.id==='news-a'),r=sample.expected[0],text=[r.headline,r.body,'PUBLISHED '+clock(r.publishedAt).toUpperCase(),'source record dated '+clock(r.evidenceAt)].join('\n');
 assert.doesNotThrow(()=>assertHorrorRenderedV075(sample,text));assert.throws(()=>assertHorrorRenderedV075(sample,text.replace('PUBLISHED '+clock(r.publishedAt).toUpperCase(),'PUBLISHED 9H 9M')));assert.throws(()=>assertHorrorRenderedV075(sample,text.replace(r.headline,r.headline.toUpperCase())));
});
test('reviewed date-only resume retains four creature cases and fails closed for runtime, recipe or prior-result changes',async()=>{
 const {assertHorrorCarryV075,HORROR_PRIOR_V075,HORROR_RESUME_V075}=await import('../scripts/verify-horror-release-v075.mjs');
 const prior=JSON.parse(await readFile(HORROR_PRIOR_V075)),plan=JSON.parse(await readFile(HORROR_RESUME_V075)),identity=plan.currentIdentity;
 assertHorrorCarryV075(prior,identity,plan);
 for(const edit of [x=>x.sourceSha256='changed',x=>x.recipe['scripts/build.mjs']='changed',x=>x.recipe['scripts/horror-browser-v075.mjs']=prior.identity.recipe['scripts/horror-browser-v075.mjs']]){const x=structuredClone(identity);edit(x);assert.throws(()=>assertHorrorCarryV075(prior,x,plan));}
 const bad=structuredClone(prior);bad.checks[4].passed=true;assert.throws(()=>assertHorrorCarryV075(bad,identity,plan));
});
test('missing reviewed resume plan cannot silently fresh-replay the completed creature cases',async()=>{
 const {loadHorrorResumeV075}=await import('../scripts/verify-horror-release-v075.mjs');const dir=await mkdtemp(join(tmpdir(),'horror-missing-plan-'));try{await assert.rejects(loadHorrorResumeV075({}, {root:dir}),/resume plan is required/);}finally{await rm(dir,{recursive:true,force:true});}
});
test('news-only disposable base disables competing onboarding and keeps the actual opener-focus assertions',async()=>{
 const {createGame}=await import('../src/engine.js'),{nextOpeningLesson}=await import('../src/opening-guidance.js');const base=createGame(),before=structuredClone(base);assert(nextOpeningLesson(base));base.openingGuidance.dismissed=true;assert.equal(nextOpeningLesson(restoreGame(base)),null);before.openingGuidance.dismissed=true;assert.deepEqual(base,before);
 const source=await readFile('scripts/horror-browser-v075.mjs','utf8');assert(source.includes("if(sample.kind==='news'){base.openingGuidance.dismissed=true;"));assert(source.includes("assert.equal(c.openerFocused,true"));assert(source.includes("News close must return focus to its actual opener"));
});
