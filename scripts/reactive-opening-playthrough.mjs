#!/usr/bin/env node
/** Bounded earned v4 evidence. Public commands only; no grants or state edits. */
import assert from 'node:assert/strict';
import {assertHistoricalSchema33Migration} from './helpers/reactive-checkpoint-compatibility.mjs';
import {createGame,act,step,getView,restoreGame} from '../src/engine.js';
import {microbialOriginView,microbialAdultEffects,microbialOriginRates} from '../src/microbial-origin.js';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync,appendFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
export const sha256=b=>createHash('sha256').update(b).digest('hex');
export const sourceManifest=()=>readdirSync('src',{recursive:true}).filter(p=>p.endsWith('.js')).sort().map(p=>({path:`src/${p}`,sha256:sha256(readFileSync(`src/${p}`))}));
export function verifyArchivedV3(){
 const catalog=JSON.parse(readFileSync('tests/fixtures/cellular-opening/catalog.json'));
 return catalog.checkpoints.filter(c=>c.id.includes('v3')).map(c=>{
  const bytes=readFileSync(c.path),proof=readFileSync(c.provenancePath),raw=JSON.parse(bytes);
  assert.equal(sha256(bytes),c.sha256);assert.equal(sha256(proof),c.provenanceSha256);
  assert.equal(JSON.parse(proof).kind,'earned');assert.deepEqual(JSON.parse(proof).assistance,[]);
  const state=assertHistoricalSchema33Migration(raw,{label:`${c.id}: microbial v3 remains unmodified`});
  return {id:c.id,path:c.path,sha256:c.sha256,exactRestore:raw.version===state.version,fromSaveVersion:raw.version,toSaveVersion:state.version,exactMigratedRoundtrip:true};
 });
}
export function assertReactiveLedgers(s){
 const m=s.microbialOrigin,c=m.cellular,h=c?.habitat;if(!h||m.stage==='emerged')return;
 const close=(a,b,label)=>assert.ok(Math.abs(a-b)<=Math.max(Math.abs(a),Math.abs(b),1e-30)*1e-8,`${label}: ${a} != ${b}`);
 const patches=Object.values(h.patches),sum=(f)=>patches.reduce((n,p)=>n+f(p),0);
 close(h.neighborSourceKg+h.tissueConsumedKg,sum(p=>p.preyKg+p.competitorKg+p.predatorKg)+h.digestedKg+h.incorporatedKg+h.ecologicalWasteKg,'Neighbor material');
 close(sum(p=>p.wasteKg)+h.exportedWasteKg,h.metabolicWasteKg+h.otherWasteKg+h.ecologicalWasteKg+h.incorporatedKg,'Waste and flow');
 close(m.gatheredKg,h.directSourceKg+h.digestedKg,'Actual player food');
 const held=s.sites.find(x=>x.id===m.siteId).biomass+m.investedLivingMassKg+c.structuralMassKg+c.wasteKg+m.jobs.filter(j=>j.status==='building').reduce((n,j)=>n+j.cost,0);
 close(held,12e-12+m.gatheredKg-h.tissueConsumedKg,'Player tissue, reserve and waste');
 for(const p of patches)for(const k of ['preyKg','competitorKg','predatorKg','wasteKg','oxygen','trace','threat'])assert.ok(Number.isFinite(p[k])&&p[k]>=0,`Nonnegative ${k}`);
 assert.ok(m.automaticGrowthKg>=0&&m.investedLivingMassKg>=0,'Predator damage never produces negative tissue');
}
export function createSession({output,seconds=1200,wall=100,seed=36036,policy='early',resume}={}){
 assert.ok(seconds>0&&seconds<=1800);assert.ok(wall>0&&wall<=240);
 const directory=output?resolve(output):null;if(directory){assert.ok(!existsSync(directory),'Use a new immutable output directory');mkdirSync(directory,{recursive:true});}
 let rng=seed>>>0;const originalRandom=Math.random;Math.random=()=>{rng=(1664525*rng+1013904223)>>>0;return rng/4294967296;};
 const sourceFiles=sourceManifest(),runnerSha256=sha256(readFileSync(new URL(import.meta.url))),archivedV3=verifyArchivedV3();
 const provenance={kind:'earned',assistance:[],policy,seed,randomAlgorithm:'LCG 1664525/1013904223 uint32',nativeStepSeconds:.25,gitCommit:execFileSync('git',['rev-parse','HEAD']).toString().trim(),runnerSha256,sourceFiles,sourceFingerprint:sha256(JSON.stringify(sourceFiles)),archivedV3,parent:resume?{path:resume,sha256:sha256(readFileSync(resume)),classification:'Unverified parent: not eligible for earned catalog until separately verified'}:null};
 const write=(name,data)=>{if(directory)writeFileSync(`${directory}/${name}`,typeof data==='string'?data:JSON.stringify(data,null,2));};write('provenance.json',provenance);
 let s=resume?restoreGame(JSON.parse(readFileSync(resume))):createGame('hollow');
 const started=performance.now(),cpu=process.cpuUsage(),nativeStart=s.elapsed,decisions=[],checkpoints=[],samples=[],idle=[],failures=[];let lastDecision=s.elapsed,lastSample=-Infinity,done=false;
 const site=()=>s.sites.find(x=>x.id===s.microbialOrigin.siteId);
 const snapshot=()=>({elapsed:s.elapsed,stage:s.microbialOrigin.stage,reserveKg:site().biomass,feedstockKg:site().feedstock,microbial:structuredClone(s.microbialOrigin),adultEffects:microbialAdultEffects(s,site().id),organs:structuredClone(site().organs),event:s.event?.id||null});
 const journal=(kind,data)=>{if(directory)appendFileSync(`${directory}/journal.jsonl`,JSON.stringify({kind,elapsed:s.elapsed,...data})+'\n');};
 const checkpoint=name=>{assert.ok(!checkpoints.some(c=>c.name===name),`Duplicate checkpoint ${name}`);const bytes=JSON.stringify(s),restored=restoreGame(JSON.parse(bytes));assert.deepEqual(restored,s,`${name}: exact save roundtrip`);const entry={name,path:`${name}.json`,sha256:sha256(bytes),nativeSeconds:s.elapsed,kind:resume?'unverified-derived':'earned',assistance:[],exactRestore:true,sourceFingerprint:provenance.sourceFingerprint};write(`${name}.json`,bytes);checkpoints.push(entry);write('checkpoints.json',checkpoints);return entry;};
 const command=(action,p={},meaningful=true)=>{const result=act(s,action,p);journal('command',{action,p,result});if(result.ok&&meaningful){idle.push({from:lastDecision,to:s.elapsed,seconds:s.elapsed-lastDecision});lastDecision=s.elapsed;decisions.push({at:s.elapsed,action,p});}return result;};
 const tick=()=>{assert.ok(s.elapsed-nativeStart<seconds,'Native observation budget reached');assert.ok(performance.now()-started<wall*1000,'Wall observation budget reached');if(s.lifeStory.pending)command('life-story-defer',{},false);if(s.paused)command('pause',{},false);assert.ok(!s.event,`Unhandled event ${s.event?.id}`);const before=s.elapsed;step(s,.25);assert.ok(s.elapsed>before,'Simulation stalled');assertReactiveLedgers(s);if(s.elapsed-lastSample>=5){lastSample=s.elapsed;const row=snapshot();samples.push(row);journal('sample',row);}};
 const finish=(reason,error)=>{if(done)return;done=true;if(error)failures.push({message:error.message,stack:error.stack});try{checkpoint('final');assert.equal(sha256(JSON.stringify(sourceManifest())),provenance.sourceFingerprint,'Source changed during run: evidence is not final-runtime eligible');verifyArchivedV3();}catch(e){failures.push({message:e.message});}Math.random=originalRandom;idle.push({from:lastDecision,to:s.elapsed,seconds:s.elapsed-lastDecision});const use=process.cpuUsage(cpu);const summary={policy,reason,kind:resume?'unverified-derived':'earned',assistance:[],nativeSeconds:s.elapsed-nativeStart,wallSeconds:(performance.now()-started)/1000,cpuSeconds:(use.user+use.system)/1e6,meaningfulDecisionCount:decisions.length,longestIdleSeconds:Math.max(0,...idle.map(x=>x.seconds)),idleWindows:idle.filter(x=>x.seconds>=10),decisions,checkpoints,failures,final:snapshot(),sourceFingerprint:provenance.sourceFingerprint};write('summary.json',summary);return summary;};
 return {get state(){return s;},site,snapshot,checkpoint,command,tick,finish,view:()=>microbialOriginView(s),samples,decisions,checkpoints,provenance};
}
export const POLICIES={early:{patch:'surface',metabolism:'aerobic',geometry:'film',encounter:'digest'},specialist:{patch:'surface',metabolism:'aerobic',geometry:'film',encounter:'digest'},recovery:{patch:'shelter',metabolism:'aerobic',geometry:'cluster',encounter:'leave'},adaptive:{patch:'shelter',metabolism:'aerobic',geometry:'cluster',encounter:'leave'},ferment:{patch:'shelter',metabolism:'aerobic',geometry:'cluster',encounter:'leave'},branch:{patch:'surface',metabolism:'aerobic',geometry:'branch',encounter:'leave'},hazard:{patch:'surface',metabolism:'aerobic',geometry:'film',encounter:'leave'},compact:{patch:'surface',metabolism:'aerobic',geometry:'cluster',encounter:'leave'},digest:{patch:'shelter',metabolism:'aerobic',geometry:'film',encounter:'digest'},incorporate:{patch:'shelter',metabolism:'aerobic',geometry:'film',encounter:'incorporate'},leave:{patch:'shelter',metabolism:'aerobic',geometry:'film',encounter:'leave'}};
export function runPolicy(options={}){
 const policy=options.policy||'early',plan={...POLICIES[policy]};assert.ok(POLICIES[policy],`Unknown policy ${policy}`);const h=createSession({...options,policy});let lastStage='',lastDecision=-1,explored=false,phase=0;const mark=(name)=>{if(!h.checkpoints.some(c=>c.name===name))h.checkpoint(name);};
 try{while(true){const s=h.state,m=h.view(),c=m.cellular;
  if(lastStage!==m.stage){lastStage=m.stage;h.checkpoint(m.stage);console.log(`${policy}: ${m.stage} at ${s.elapsed}s`);if(m.stage==='emerged'&&options.stop==='body')return h.finish('compact body reached');}
  if(s.event){if(s.event.id==='encounter'){h.checkpoint('first-contact');h.command('choice',{id:'attack'});h.checkpoint('first-consumption');}else throw Error(`Unhandled event ${s.event.id}`);}
  if(s.elapsed>=lastDecision+1){lastDecision=s.elapsed;
   if(m.stage!=='emerged'){
    if(m.stage!=='frozen'&&!m.surveyed&&m.allocation!=='sense')h.command('life-microbe-sense');
    if(m.surveyed&&m.allocation==='sense')h.command('life-microbe-allocation',{id:'reserve'});
    if(c&&m.stage!=='frozen'){
     const raw=s.microbialOrigin,hb=raw.cellular.habitat,local=hb?.patches[c.patch];
     if(m.physiology?.job?.progress>0&&m.physiology.job.progress<20)mark('mid-remodel');
     if(policy==='specialist'&&m.stage==='tissue'&&m.physiology?.plan==='balanced'&&!m.physiology.job){const option=m.physiology.choices.find(x=>x.id==='digestive');if(option&&!option.reason)h.command('life-microbe-specialize',{id:'digestive'});}
     if(policy==='branch'&&m.stage==='colony'&&m.physiology?.plan==='balanced'&&!m.physiology.job){const option=m.physiology.choices.find(x=>x.id==='transport');if(option&&!option.reason)h.command('life-microbe-specialize',{id:'transport'});}
     if(policy==='compact'&&m.stage==='colony'&&m.physiology?.plan==='balanced'&&!m.physiology.job){const option=m.physiology.choices.find(x=>x.id==='protective');if(option&&!option.reason)h.command('life-microbe-specialize',{id:'protective'});}
     if(policy==='recovery'&&m.stage==='habitat'){
      if(phase===0&&h.site().biomass<1e-8&&microbialOriginRates(s).upkeepSupport<.99){mark('reserve-exhausted');h.command('life-microbe-allocation',{id:'rest'});phase=1;}
      if(phase===1&&h.site().biomass>=.0001){mark('rest-funded-escape');plan.patch='surface';phase=2;h.command('life-microbe-allocation',{id:'reserve'});}
     }
     if(['ferment','adaptive'].includes(policy)&&['habitat','tissue'].includes(m.stage)&&local){
      if(phase===0&&local.oxygen<.4){mark('oxygen-depleted');plan.metabolism='ferment';phase=1;}
      if(phase===1&&c.wastePressure>.2){mark('fermentation-waste');plan.patch='surface';phase=2;}
      if(phase===2&&c.patch==='surface'&&c.wastePressure<.2){mark('flow-recovery');phase=3;if(policy==='adaptive'){plan.metabolism='aerobic';plan.geometry='film';}}
     }
     if(policy==='hazard'&&m.stage==='tissue'&&hb){
      if(phase===0&&local.threat>.25){mark('predator-warning');phase=1;}
      if(phase===1&&hb.tissueConsumedKg>0){mark('predator-loss');plan.geometry='cluster';plan.patch='shelter';phase=2;}
      if(phase===2&&c.patch==='shelter'&&c.geometry==='cluster'){mark('hazard-retreat');phase=3;}
     }

     for(const [kind,key,list,target]of [['move','patch','patches',plan.patch],['metabolism','metabolism','metabolisms',plan.metabolism],['geometry','geometry','geometries',plan.geometry]]){const option=c[list]?.find(x=>x.id===target);if(c[key]!==target&&option&&!option.reason)h.command(`life-microbe-${kind}`,{id:target});}
     const encounter=c.encounters?.find(x=>x.id===plan.encounter);if(c.encounter==='available'&&encounter&&!encounter.reason){mark(`before-${c.patch}-encounter`);h.command('life-microbe-encounter',{id:plan.encounter});mark(`after-${c.patch}-encounter`);}
    }
    if(m.stage==='habitat'&&!(policy==='recovery'&&phase===1)){const pending=policy==='adaptive'&&phase===3&&(s.microbialOrigin.cellular.metabolism!=='aerobic'||s.microbialOrigin.cellular.geometry!=='film');const allocation=pending?'rest':c.differentiatedMassKg<.001?'growth':'reserve';if(m.allocation!==allocation)h.command('life-microbe-allocation',{id:allocation});}
    if(options.stop==='colony-ecology'&&m.stage==='colony'&&s.elapsed-h.checkpoints.find(c=>c.name==='colony').nativeSeconds>=60)return h.finish('same-age colony ecology observed');
    const hold=(options.stop==='colony-ecology'&&m.stage==='colony')||m.stage==='tissue'&&((policy==='specialist'&&(m.physiology?.plan==='balanced'||m.physiology?.job||m.physiology?.processedKg<1.5))||(['hazard','ferment','adaptive'].includes(policy)&&phase<3));
    if(!m.job&&!hold){const target=m.options.find(x=>x.id===(m.stage==='cell'?'colony-station':m.options[0]?.id));if(target&&!target.reason)h.command('life-microbe-start',{id:target.id});}
   }else{
    if(m.access!=='rich'&&!h.site().organs.feeder)h.command('life-microbe-access',{id:'rich'});
    const v=getView(s,{includePlanning:false});for(const id of ['feeder','senses','cortex']){if(h.site().organs[id]&&!h.checkpoints.some(c=>c.name===`first-${id}`))h.checkpoint(`first-${id}`);const o=v.organs.find(x=>x.id===id);if(!h.site().organs[id]&&!s.projects.some(p=>p.target===id||p.defId===id||p.name===o?.name)&&o&&!o.disabledReason){h.command('build',{id});break;}}
    if(options.stop==='feeder'&&h.site().organs.feeder)return h.finish('first feeder reached');
    if(h.site().organs.cortex&&!s.forces.groups.some(g=>g.formId==='scout')&&!s.projects.some(p=>p.name==='Farwalker')){const scout=v.creatures.find(x=>x.id==='scout');if(scout&&!scout.disabledReason)h.command('creature',{id:'scout'});}
    if(h.site().organs.senses&&!explored){const target=Object.entries(v.siteActions).find(([id,a])=>!s.sites.find(x=>x.id===id).owned&&!a.explore.disabledReason);if(target&&h.command('explore',{siteId:target[0]}).ok)explored=true;}
    if(h.site().organs.cortex&&h.checkpoints.some(c=>c.name==='first-contact'))return h.finish('first organs and human encounter reached');
   }
  }
  h.tick();
 }}catch(e){return h.finish('blocked',e);}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){const args=Object.fromEntries(process.argv.slice(2).map(x=>x.replace(/^--/,'').split('=')));for(const k of Object.keys(args))assert.ok(['policy','seconds','wall','seed','output','resume','stop'].includes(k),`Unknown argument ${k}`);for(const k of ['seconds','wall','seed'])if(args[k])args[k]=Number(args[k]);args.output||=`artifacts/reactive-opening/${args.policy||'early'}-${Date.now()}`;const summary=runPolicy(args);console.log(JSON.stringify({...summary,final:undefined,decisions:undefined,checkpoints:undefined,idleWindows:undefined}));if(summary.failures.length)process.exitCode=1;}
