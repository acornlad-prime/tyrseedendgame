import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {horrorSamplesV076,assertHorrorRenderedV076,HORROR_CHECKS_V076,HORROR_KIND_V076,HORROR_RECIPE_V076,HORROR_PROVENANCE_V076,PRESERVED_V075,PRESERVED_V075_EVIDENCE,hash,inside,assertHorrorReportV076,assertHorrorCarryV076,verifyHorrorArtifactsV076,loadHorrorResumeV076} from '../scripts/verify-horror-release-v076.mjs';
import {fingerprintFiles} from '../scripts/build.mjs';
import {earthText} from '../src/earth-setting.js';
import {restoreGame,createGame} from '../src/engine.js';
import {newsRegionViable,newsPublicationCurrent} from '../src/world-news.js';
import {PLANETARY_NAMED_SITE_THEATERS} from '../src/planetary-theater-content.js';
import {HORROR_V076_NEWS_INDEX} from '../src/world-news-horror-v076-index.js';
const clock=t=>`${Math.floor(t/3600)}h ${Math.floor(t%3600/60)}m`;
const stringsFor=s=>s.expected.flatMap(r=>s.kind==='creature'?[earthText(r.title),earthText(r.body),earthText(r.evidence),r.current?'Current body account':`Recorded at ${Math.floor(r.time)}s`]:[r.headline,r.body,'Published '+clock(r.publishedAt),'source record dated '+clock(r.evidenceAt),'Later events may have changed this account.']);
test('sixteen authored cases cover current/history, all four new batches and both three-installment resolutions',()=>{
 const samples=horrorSamplesV076();assert.equal(samples.length,8);assert.deepEqual(samples.flatMap(s=>[s.id+'-1440',s.id+'-390']),HORROR_CHECKS_V076);
 assert.equal(samples[0].expected[0].current,true);assert.equal(samples[1].expected[0].historical,true);
 assert.deepEqual(samples.slice(2,6).map(s=>s.expected[0].articleId),['N076001','N076121','N076241','N076361']);for(const s of samples.slice(2,6)){const p=s.input.worldNews.publications[0],index=HORROR_V076_NEWS_INDEX.find(a=>a.id===p.articleId);if(index.eventTheaterIds?.length)assert(index.eventTheaterIds.includes(p.evidence.theaterId));}
 for(const s of samples){assert.deepEqual(s.provenance,{...HORROR_PROVENANCE_V076,projection:s.id,...(s.id.startsWith('arc')?{sourceContext:'Unmodified initial-game terrestrial city and matching theater; native region viability. Event receipts and publications are authored, not earned.'}:{})});if(s.kind==='news')assert.deepEqual(restoreGame(s.input),s.input);else for(const r of s.expected){assert.equal(r.passageIds.length,3);assert.equal(r.passageIds.filter(id=>id.startsWith('creature-v076-')).length,2);}}
 for(const [s,branch,ids] of [[samples[6],'continued',['H076001','H076002','H076003']],[samples[7],'disrupted',['H076001','H076002','H076004']]]){assert.deepEqual(s.expected.map(r=>r.articleId),ids);assert.equal(s.expected[2].arc.branch,branch);assert.equal(s.expected[0].arc.id,'horror-v076-bath-house');assert(s.expected[0].evidenceAt<s.expected[1].evidenceAt&&s.expected[1].evidenceAt<s.expected[2].evidenceAt);assert.equal(new Set(s.input.worldNews.publications.map(p=>p.evidence.id)).size,3);const city=s.input.sites.find(site=>site.id==='city');assert.deepEqual(city,createGame().sites.find(site=>site.id==='city'));assert(city.terrestrial&&city.population>0&&!city.ruined);assert.equal(newsRegionViable(s.input,PLANETARY_NAMED_SITE_THEATERS.city),true);for(const p of s.input.worldNews.publications){assert.equal(p.evidence.eventSiteId,city.id);assert.equal(p.evidence.theaterId,PLANETARY_NAMED_SITE_THEATERS.city);}assert.equal(newsPublicationCurrent(s.input,s.input.worldNews.publications.at(-1)),true);}
});
test('exact prose, source dates, current/history labels and source-limit caveats are required',()=>{
 for(const s of horrorSamplesV076()){
  const strings=stringsFor(s);assert.doesNotThrow(()=>assertHorrorRenderedV076(s,strings.join('\n')));
  for(const text of new Set(strings)){const stripped=strings.filter(x=>x!==text).join('\n');assert.throws(()=>assertHorrorRenderedV076(s,stripped),text.slice(0,80));}
  assert.throws(()=>assertHorrorRenderedV076(s,strings.join('\n')+' {unresolved}'));
 }
});
function passing(){
 const execution={environment:'cloud-local',commit:'a'.repeat(40),runId:null,runUrl:null,executablePath:'/usr/bin/chromium',launcherSha256:'b'.repeat(64),browserBinarySha256:'c'.repeat(64),nodeVersion:'v22.16.0',playwrightVersion:'1.59.1',browserVersion:'123'};
 const identity={release:'0.76.0',sourceSha256:'d'.repeat(64),recipe:{'scripts/horror-browser-v076.mjs':'a'.repeat(64),'scripts/verify-horror-release-v076.mjs':'b'.repeat(64),'tests/horror-release-v076.test.js':'c'.repeat(64),'scripts/build.mjs':'d'.repeat(64)}};
 const checks=horrorSamplesV076().flatMap(sample=>[1440,390].map(width=>{
  const id=sample.id+'-'+width,suffixes=['input.json','expected.json','provenance.json','rendered.txt','rendered.html','top.png','detail.png','after.json'];
  if(sample.kind==='news'){suffixes.push('base-save.json');for(const r of sample.expected)for(const ext of ['rendered.txt','rendered.html','top.png','detail.png'])suffixes.push('article-'+r.articleId+'-'+ext);}
  return {id,width,passed:true,authoredReadOnly:true,horizontalOverflow:false,elapsedBefore:sample.input.elapsed,elapsedAfter:sample.input.elapsed,physicalOwnersUnchanged:true,exactText:true,execution,artifacts:suffixes.map(suffix=>({path:id+'-'+suffix,sha256:'e'.repeat(64)})),...(sample.kind==='creature'?{detailsToggle:true,sourceLimitsVisible:true,projectionStable:true,recordIds:sample.expected.map(r=>r.id),passageIds:sample.expected.map(r=>r.passageIds),sourceDates:sample.expected.map(r=>r.time)}:{openerFocused:true,articleFocus:true,restoredArchiveReadState:true,archiveSearch:true,closeReopen:true,focusReturn:true,readSaveRoundtrip:true,exactSourceDates:true,unreadFilter:true,visitedArticleIds:sample.expected.map(r=>r.articleId),articlesRead:sample.expected.length,...(id.startsWith('arc')?{relatedReports:true,threadFilter:true,relatedNavigation:sample.expected.slice(1).map(r=>r.articleId)}:{})})};
 }));
 return {identity,report:{kind:HORROR_KIND_V076,passed:true,identity,campaignAcceptance:false,nativeSeconds:0,authoredInputs:true,provenance:HORROR_PROVENANCE_V076,errors:[],durationMs:1000,execution,checks}};
}
test('report gate rejects stale identity, missing captures, false coverage and earned/native claims',()=>{
 const {identity,report}=passing();assert.doesNotThrow(()=>assertHorrorReportV076(report,identity));
 for(const alter of [r=>r.kind='horror-render-acceptance-v075',r=>r.identity.sourceSha256='changed',r=>r.checks.pop(),r=>r.nativeSeconds=1,r=>r.campaignAcceptance=true,r=>r.provenance.earned=true,r=>r.checks[0].horizontalOverflow=true,r=>r.checks[0].artifacts.pop(),r=>r.execution.runId='invented',r=>r.checks[4].readSaveRoundtrip=false,r=>r.checks[4].restoredArchiveReadState=false,r=>r.checks[12].relatedReports=false,r=>r.checks[12].relatedNavigation.pop(),r=>r.checks[12].visitedArticleIds.pop(),r=>r.checks[12].artifacts=r.checks[12].artifacts.filter(a=>!a.path.endsWith('article-H076002-detail.png')),r=>r.checks[0].passageIds[0].pop(),r=>r.checks[0].sourceDates[0]++,r=>r.checks[0].elapsedAfter++,r=>r.checks[0].width=800,r=>r.durationMs=180001]){const r=structuredClone(report);alter(r);assert.throws(()=>assertHorrorReportV076(r,identity));}
});
test('artifact validation requires exact bytes, PNG signatures and safe unique paths',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'horror-v076-'));
 try{const body=Buffer.from('89504e470d0a1a0a','hex');await writeFile(join(dir,'proof.png'),body);const report={checks:[{passed:true,artifacts:[{path:'proof.png',sha256:hash(body)}]}]};await verifyHorrorArtifactsV076(report,dir);await writeFile(join(dir,'proof.png'),'changed');await assert.rejects(verifyHorrorArtifactsV076(report,dir));
  for(const p of ['../outside','/absolute','nested\\path','.'])assert.throws(()=>inside(dir,p));report.checks[0].artifacts.push(report.checks[0].artifacts[0]);await writeFile(join(dir,'proof.png'),body);await assert.rejects(verifyHorrorArtifactsV076(report,dir),/Duplicate/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('preserved routes add v0.76 ahead of old releases without modifying prior routing or workflows',async()=>{
 for(const p of ['scripts/later-mobile-browser-v053.mjs','scripts/planetary-invasion-browser-smoke.mjs','scripts/verify-planetary-mind-browser.mjs']){const s=await readFile(p,'utf8');assert(s.indexOf("version==='0.76.0'")<s.indexOf("version==='0.75.0'"));assert(s.includes(p.includes('verify-')?'verifyHorrorReleaseV076':'runHorrorBrowserV076'));assert(HORROR_RECIPE_V076.includes(p));const old=spawnSync('git',['show','6f33c0c8ce09a78eb66f55e95ec917f6a8fe2978:'+p],{encoding:'utf8'});assert.equal(old.status,0);assert.equal(s.split('\n').filter(line=>!line.includes("version==='0.76.0'")).join('\n'),old.stdout);}
 for(const [p,sha] of Object.entries(PRESERVED_V075))assert.equal(hash(await readFile(p)),sha,p);assert.equal((await fingerprintFiles('docs/qa/horror-release-v075')).sha256,PRESERVED_V075_EVIDENCE);
 const s=await readFile('scripts/horror-browser-v076.mjs','utf8');assert.doesNotMatch(s,/\bact\s*\(|\btick\s*\(|runCampaign|\.click\([^\n]*data-action/);assert.match(s,/--preflight-only/);assert.match(s,/Exact-identity failed\/unreached only/);assert.match(s,/assert.deepEqual\(await horrorIdentityV076\(\),identity/);assert(s.includes("'article-'+p.articleId+'-detail.png'"));assert(s.includes(".news-related [data-news-open="));
});
test('CSS uppercase labels preserve exact dates/status without weakening title/body checks',()=>{
 for(const sample of horrorSamplesV076()){
  const strings=stringsFor(sample),labels=strings.map(s=>/^(Published |source record dated |Current body account|Recorded at )/.test(s)?s.toUpperCase():s),text=labels.join('\n');assert.doesNotThrow(()=>assertHorrorRenderedV076(sample,text));
  const r=sample.expected[0];assert.throws(()=>assertHorrorRenderedV076(sample,text.replace(sample.kind==='creature'?earthText(r.title):r.headline,'Changed title')));
  if(sample.kind==='news')assert.throws(()=>assertHorrorRenderedV076(sample,text.replaceAll('PUBLISHED '+clock(r.publishedAt).toUpperCase(),'PUBLISHED 9H 9M')));
 }
});
test('exact-identity resumes carry every completed case and reject stale or already completed acceptance',()=>{
 const {identity,report}=passing(),prior={...report,passed:false,checks:report.checks.slice(0,5)};prior.checks[4]={...prior.checks[4],passed:false};assertHorrorCarryV076(prior,identity);
 for(const edit of [r=>r.kind='horror-render-acceptance-v075',r=>r.passed=true,r=>r.identity.sourceSha256='changed',r=>r.checks[0].exactText=false,r=>r.checks.reverse(),r=>r.provenance.earned=true]){const p=structuredClone(prior);edit(p);assert.throws(()=>assertHorrorCarryV076(p,identity));}
});
test('reviewed harness-only resume cannot carry changed runtime, inputs, builds or lose passed cases',()=>{
 const {identity:previous,report}=passing(),prior={...report,passed:false,checks:report.checks.slice(0,5)};prior.checks[4]={...prior.checks[4],passed:false};const identity=structuredClone(previous);identity.recipe['scripts/horror-browser-v076.mjs']='f'.repeat(64);
 const plan={kind:'v076-reviewed-harness-only-resume',reviewedImpact:'No completed case is affected; execute only failed and unreached cases',reason:'A separately reviewed failed-case diagnostic correction leaves all completed case observations unchanged.',priorIdentity:previous,currentIdentity:identity,changedFiles:['scripts/horror-browser-v076.mjs'],carriedChecks:HORROR_CHECKS_V076.slice(0,4),executedChecks:HORROR_CHECKS_V076.slice(4)};
 assertHorrorCarryV076(prior,identity,plan);
 for(const edit of [x=>x.sourceSha256='changed',x=>x.inputs={changed:true},x=>x.assetSha256='changed',x=>x.recipe['scripts/build.mjs']='changed']){const x=structuredClone(identity);edit(x);assert.throws(()=>assertHorrorCarryV076(prior,x,plan));}
 const wrong=structuredClone(plan);wrong.carriedChecks.pop();assert.throws(()=>assertHorrorCarryV076(prior,identity,wrong));
});
test('initial v0.76 acceptance has no inherited v0.75 resume requirement',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'horror-v076-initial-'));try{assert.equal(await loadHorrorResumeV076({}, {root:dir}),null);}finally{await rm(dir,{recursive:true,force:true});}
});
test('news disposable base dismisses onboarding and retains real opener focus and full restore assertions',async()=>{
 const {nextOpeningLesson}=await import('../src/opening-guidance.js');const base=createGame(),before=structuredClone(base);assert(nextOpeningLesson(base));base.openingGuidance.dismissed=true;assert.equal(nextOpeningLesson(restoreGame(base)),null);before.openingGuidance.dismissed=true;assert.deepEqual(base,before);
 const source=await readFile('scripts/horror-browser-v076.mjs','utf8');for(const text of ["if(sample.kind==='news'){base.openingGuidance.dismissed=true;","assert.equal(c.openerFocused,true","News close must return focus to its actual opener","Escape returns focus","restoreGame(JSON.parse(localStorage.getItem('horror-v076-authored-save')))","assert.deepEqual(after,expected)"])assert(source.includes(text),text);
});
test('direct verifier has one-way imports and reports ordinary errors instead of unsettled top-level await',async()=>{
 const source=await readFile('scripts/verify-horror-release-v076.mjs','utf8');assert.doesNotMatch(source,/import\s*(?:\([^)]*horror-browser-v076|[^;]*from\s*['"][^'"]*horror-browser-v076)/);
 // An absent root fails deliberately before reading a build. This checks direct
 // CLI error handling without creating or freezing a development build.
 const dir=await mkdtemp(join(tmpdir(),'horror-v076-cli-'));try{const result=spawnSync(process.execPath,[resolve('scripts/verify-horror-release-v076.mjs')],{cwd:dir,encoding:'utf8',timeout:15000});assert.equal(result.error,undefined);assert.equal(result.status,1);assert.doesNotMatch(result.stderr,/unsettled top-level await/i);assert.match(result.stderr,/MODULE_NOT_FOUND|Cannot find module/);}finally{await rm(dir,{recursive:true,force:true});}
});
