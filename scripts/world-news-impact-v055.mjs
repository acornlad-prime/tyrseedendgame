#!/usr/bin/env node
/** Narrow synchronous CPU/save delta; not browser latency, FPS, or a campaign benchmark.
 * Requires the final catalog. Recommended external bound:
 *   timeout 240s node scripts/world-news-impact-v055.mjs
 * Uses git archive, never creates a branch. Existing v054 performance is not rerun.
 */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';

const option=k=>process.argv.find(x=>x.startsWith(`--${k}=`))?.slice(k.length+3);
const root=process.cwd(),output=option('output')||'docs/qa/v055-news-inputs/impact.json';
const requestedBaseline=option('baseline')||'518f80b';
const baselineCommit=execFileSync('git',['rev-parse','--verify',requestedBaseline+'^{commit}'],{encoding:'utf8'}).trim();
const sha=b=>createHash('sha256').update(b).digest('hex'),json=v=>JSON.stringify(v),plain=v=>JSON.parse(json(v));
const sorted=v=>Array.isArray(v)?v.map(sorted):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sorted(v[k])])):v;
const withoutNews=s=>{const v=plain(s);delete v.worldNews;return v;};
const owners=s=>sha(json(sorted(withoutNews(s))));
const stats=x=>{const s=[...x].sort((a,b)=>a-b);return {count:s.length,minMs:s[0]??null,p50Ms:s[Math.ceil(s.length*.5)-1]??null,p95Ms:s[Math.ceil(s.length*.95)-1]??null,maxMs:s.at(-1)??null};};
const sources=r=>Object.fromEntries(fs.readdirSync(path.join(r,'src')).filter(f=>f.endsWith('.js')).sort().map(f=>[`src/${f}`,sha(fs.readFileSync(path.join(r,'src',f)))]));
const candidateSources=sources(root);
const baselineRoot=fs.mkdtempSync(path.join(os.tmpdir(),'lh-v055-baseline-'));
const archive=execFileSync('git',['archive','--format=tar',baselineCommit,'src','package.json'],{maxBuffer:64*1024*1024});
execFileSync('tar',['-xf','-','-C',baselineRoot],{input:archive});
const baselineSources=sources(baselineRoot);
const engineAt=r=>import(pathToFileURL(path.join(r,'src/engine.js')).href);
const baseline=await engineAt(baselineRoot),candidate=await engineAt(root);
const {WORLD_NEWS_ARTICLES}=await import(pathToFileURL(path.join(root,'src/world-news-catalog.js')).href);
const {createWorldNews}=await import(pathToFileURL(path.join(root,'src/world-news.js')).href);
const {WORLD_NEWS_INDEX}=await import(pathToFileURL(path.join(root,'src/world-news-index.js')).href);
const indexById=new Map(WORLD_NEWS_INDEX.map(a=>[a.id,a]));
assert.equal(WORLD_NEWS_ARTICLES.length,400,'Final 400-article source required; prototype timing is not final evidence');
const inputPath='tests/fixtures/planetary-mind-v045/earned-supported-half-billion-v1.json.gz.b64';
const inputBytes=fs.readFileSync(inputPath),decoded=gunzipSync(Buffer.from(inputBytes.toString().replace(/\s+/g,''),'base64'));
const inputEnvelope=JSON.parse(decoded),original=inputEnvelope.state||inputEnvelope;
assert(!original.ending,'Use the existing supported nonterminal earned fixture for this scoped comparison');
const report={kind:'v055-world-news-scoped-impact',version:1,passed:false,scope:'Same-input paired synchronous getView, view JSON serialization and save JSON serialization; 10 cold and 10 warm reads per arm, plus at most 100 native quartersteps per arm. Separate explicitly authored 100-article and 400-article-cap history stresses. Not browser latency, FPS, sustained throughput, or a full campaign run.',node:process.version,platform:process.platform,baseline:{commit:baselineCommit,requestedRef:requestedBaseline,materialization:'git archive into temporary directory; no branch or baseline edits',sourceFiles:baselineSources,sourceFingerprint:sha(json(baselineSources))},candidate:{sourceFiles:candidateSources,sourceFingerprint:sha(json(candidateSources))},input:{path:inputPath,fileSha256:sha(inputBytes),decodedSha256:sha(decoded),stateSha256:sha(json(original)),elapsed:original.elapsed,provenance:'Existing immutable earned-supported-half-billion-v1 fixture; no resource or population grants, no campaign reconstruction'},sampling:{coldDefinition:'First getView on a newly strict-restored state; restoration is outside the timer. This is state-cache-cold, not a fresh process or OS-cache-cold claim.',warmDefinition:'One untimed getView on a dedicated strict-restored state, then 10 timed repeated reads. Same state within each arm; no native ticks.',order:'Alternate baseline/candidate and candidate/baseline within each paired iteration.',samplesPerModePerArm:10,measuredPhases:['getView','JSON.stringify(view)','JSON.stringify(state)'],nativeBudgetMs:Number(option('native-budget-ms')||60000),outerTimeout:'Run under an external timeout; recommended 240 seconds.'},cases:[],preservedPriorV054:{path:'docs/qa/hidden-bodies-v054-release.json',fileSha256:sha(fs.readFileSync('docs/qa/hidden-bodies-v054-release.json')),remeasured:false,description:'Existing accepted v054 metrics are unchanged. This scoped v055 delta neither replaces them nor claims their browser/throughput measurements were repeated.'}};
function checkpoint(){fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');}
function restore(arm,raw,label){
  const s=arm.restoreGame(plain(raw));
  assert.deepEqual(withoutNews(s),withoutNews(raw),label+': strict import changed physical/canonical owners');
  if(arm===candidate&&raw.worldNews)assert.deepEqual(s.worldNews,raw.worldNews,label+': authored news owner was not exactly restored');
  return s;
}
function sample(arm,s){
  let start=performance.now();const view=arm.getView(s),getViewMs=performance.now()-start;
  start=performance.now();const viewText=json(view),viewSerializeMs=performance.now()-start;
  start=performance.now();const saveText=json(s),saveSerializeMs=performance.now()-start;
  return {getViewMs,viewSerializeMs,saveSerializeMs,totalMs:getViewMs+viewSerializeMs+saveSerializeMs,viewBytes:Buffer.byteLength(viewText),saveBytes:Buffer.byteLength(saveText)};
}
const ordinary=WORLD_NEWS_ARTICLES.filter(a=>a.id.startsWith('W')).slice(0,100);
assert.equal(ordinary.length,100);assert(ordinary.every(a=>a.trigger==='world'));
function authoredHistory(articles){
 const state=plain(original),historyStart=Math.max(0,state.elapsed-1200);
 state.worldNews={...createWorldNews(state),startedAt:historyStart,serial:articles.length,publications:articles.map((a,i)=>{
  const meta=indexById.get(a.id),at=historyStart+i,theaterId=meta.theaterIds[0]||'na_us',reporterTheaterId=meta.publisherTheaterIds?.[0]||theaterId;
  // Explicitly authored historical display stamps, not native observations or
  // earned witness proof. They exist only in this news-owner stress input.
  const evidence=meta.trigger==='world'?null:{trigger:meta.trigger,id:`authored-archive-stress:${a.id}`,at,theaterId,witness:reporterTheaterId,reporterTheaterId,capability:meta.capability||null,eventKind:meta.eventKinds?.[0]||null};
  return {id:i+1,articleId:a.id,publishedAt:at,headline:a.headline,body:a.body,place:a.place,category:a.category,sourceLabel:evidence?'Authored archive stress — not earned':'World desk',evidence,read:i%2===0};
 })};
 assert.equal(owners(state),owners(original));return state;
}
const history=authoredHistory(ordinary),historyCap=authoredHistory(WORLD_NEWS_ARTICLES);
for(const definition of [{id:'earned-input-empty-news',raw:original,provenance:'Original earned input, no authored history. Candidate adds only its empty default news owner at strict import.'},{id:'authored-history-100-full-catalog-texts',raw:history,provenance:'Authored history stress only: 100 full actual ordinary catalog texts attached exclusively to worldNews on the identical earned physical state. These publications were not earned and are not a same-campaign history claim.'},{id:'authored-history-400-full-catalog-cap',raw:historyCap,provenance:'Explicitly authored maximum-archive stress only: all 400 full catalog texts and synthetic archived news-only evidence stamps. These are NOT real publications, actual human observations or earned event proof. No physical owner or native historical event is authored; only worldNews differs from the same earned input.'}]){
  const raw=definition.raw,result={id:definition.id,provenance:definition.provenance,inputStateSha256:sha(json(raw)),physicalCanonicalOwnerSha256:owners(raw),authoredOwners:raw.worldNews?['worldNews']:[],articleCount:raw.worldNews?.publications.length||0,samples:{baseline:{cold:[],warm:[]},candidate:{cold:[],warm:[]}}};
  report.cases.push(result);checkpoint();
  console.log('v055 scoped impact:',definition.id,'cold paired reads');
  for(let i=0;i<10;i++)for(const name of i%2?['candidate','baseline']:['baseline','candidate']){
    const arm=name==='baseline'?baseline:candidate,s=restore(arm,raw,`${definition.id}/${name}/cold-${i}`),before=json(s);
    result.samples[name].cold.push({iteration:i,order:i%2?['candidate','baseline']:['baseline','candidate'],...sample(arm,s)});
    assert.equal(json(s),before,'Cold projection or serialization mutated authority');
  }
  console.log('v055 scoped impact:',definition.id,'warm paired reads');
  const warmStates={baseline:restore(baseline,raw,'baseline warm'),candidate:restore(candidate,raw,'candidate warm')};
  const warmBefore=Object.fromEntries(Object.entries(warmStates).map(([name,s])=>[name,json(s)]));
  baseline.getView(warmStates.baseline);candidate.getView(warmStates.candidate);
  for(let i=0;i<10;i++)for(const name of i%2?['candidate','baseline']:['baseline','candidate'])result.samples[name].warm.push({iteration:i,order:i%2?['candidate','baseline']:['baseline','candidate'],...sample(name==='baseline'?baseline:candidate,warmStates[name])});
  for(const name of ['baseline','candidate'])assert.equal(json(warmStates[name]),warmBefore[name],'Warm projection or serialization mutated authority');
  assert.deepEqual(withoutNews(warmStates.baseline),withoutNews(warmStates.candidate));
  result.authorityUnchanged=true;result.physicalCanonicalOwnersEqualBetweenArms=true;
  result.restoredNewsOwnerCounts={baseline:warmStates.baseline.worldNews?.publications.length??null,candidate:warmStates.candidate.worldNews?.publications.length??null};
  result.summary=Object.fromEntries(['baseline','candidate'].map(name=>[name,Object.fromEntries(['cold','warm'].map(mode=>[mode,Object.fromEntries(['getViewMs','viewSerializeMs','saveSerializeMs','totalMs'].map(phase=>[phase,stats(result.samples[name][mode].map(s=>s[phase]))]))]))]));
  result.pairedDeltas=Object.fromEntries(['cold','warm'].map(mode=>[mode,Object.fromEntries(['getViewMs','viewSerializeMs','saveSerializeMs','totalMs'].map(phase=>{const deltas=result.samples.candidate[mode].map((s,i)=>s[phase]-result.samples.baseline[mode][i][phase]);return [phase,{candidateMinusBaselineMs:stats(deltas),candidateP50OverBaselineP50:result.summary.candidate[mode][phase].p50Ms/result.summary.baseline[mode][phase].p50Ms}];}))]));
  checkpoint();
}
console.log('v055 scoped impact: bounded paired native quartersteps');
const states={baseline:restore(baseline,original,'native baseline'),candidate:restore(candidate,original,'native candidate')};
const native={requestedQuartersteps:100,quarterstepSeconds:.25,elapsedBefore:original.elapsed,samples:{baseline:[],candidate:[]},status:'running',commands:[],budgetMs:report.sampling.nativeBudgetMs};report.native=native;checkpoint();
for(const name of ['baseline','candidate'])if(states[name].paused){const r=(name==='baseline'?baseline:candidate).act(states[name],'pause');assert(r.ok);native.commands.push({arm:name,action:'pause'});}
const nativeStart=performance.now();
for(let i=0;i<100;i++){
  const blocked=['baseline','candidate'].find(name=>states[name].paused||states[name].event||states[name].lifeStory?.pending||states[name].ending);
  if(blocked){native.status='stopped-at-native-decision';native.blocker={arm:blocked,event:states[blocked].event?.id||null,lifeStoryPending:states[blocked].lifeStory?.pending||null,ending:states[blocked].ending?.kind||null,paused:states[blocked].paused};break;}
  if(performance.now()-nativeStart>native.budgetMs){native.status='stopped-at-predeclared-budget';break;}
  for(const name of i%2?['candidate','baseline']:['baseline','candidate']){const at=states[name].elapsed,start=performance.now();(name==='baseline'?baseline:candidate).step(states[name],.25);native.samples[name].push(performance.now()-start);assert.equal(states[name].elapsed,at+.25,`${name} did not complete exactly one native quarterstep`);}
}
if(native.samples.baseline.length===100)native.status='completed-100-quartersteps';
assert.equal(native.samples.baseline.length,native.samples.candidate.length);
assert.deepEqual(withoutNews(states.baseline),withoutNews(states.candidate),'Native material/canonical owner divergence; news must not alter gameplay');
native.completedQuartersteps=native.samples.baseline.length;native.nativeSeconds=native.completedQuartersteps*.25;native.elapsedAfter=states.candidate.elapsed;native.wallMs=performance.now()-nativeStart;native.summary={baseline:stats(native.samples.baseline),candidate:stats(native.samples.candidate)};native.physicalCanonicalOwnersEqualBetweenArms=true;native.finalPhysicalCanonicalOwnerSha256=owners(states.candidate);native.newsPublicationCounts={baseline:states.baseline.worldNews?.publications.length??null,candidate:states.candidate.worldNews?.publications.length??null};
assert.deepEqual(sources(root),candidateSources,'Candidate source changed during measurement');assert.deepEqual(sources(baselineRoot),baselineSources,'Baseline archive changed during measurement');
report.sourceUnchanged=true;report.passed=true;report.nativeCompletionClaim=native.status;report.scriptSha256=sha(fs.readFileSync(import.meta.filename));checkpoint();
console.log(JSON.stringify({passed:true,output,nativeStatus:native.status,nativeSeconds:native.nativeSeconds,cases:report.cases.map(c=>({id:c.id,coldTotalP50Ms:{baseline:c.summary.baseline.cold.totalMs.p50Ms,candidate:c.summary.candidate.cold.totalMs.p50Ms},warmTotalP50Ms:{baseline:c.summary.baseline.warm.totalMs.p50Ms,candidate:c.summary.candidate.warm.totalMs.p50Ms}}))},null,2));
