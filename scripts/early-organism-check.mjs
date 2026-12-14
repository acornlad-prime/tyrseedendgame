#!/usr/bin/env node
/** Bounded fresh opening acceptance, public actions and native quarter seconds only. */
import assert from 'node:assert/strict';
import {createGame,act,step,getView,restoreGame} from '../src/engine.js';
import {microbialOriginView} from '../src/microbial-origin.js';
import {localHabitatView,restoreLocalHabitat} from '../src/local-habitat.js';
import {assertReactiveLedgers,sourceManifest,sha256} from './reactive-opening-playthrough.mjs';
import {writeFileSync,readFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
const args=Object.fromEntries(process.argv.slice(2).map(a=>a.replace(/^--/,'').split('=')));
if(Object.hasOwn(args,'hunt')){await import('./early-organism-hunt-check.mjs');process.exit(process.exitCode||0);}
for(const k of Object.keys(args))assert.ok(['output','seconds','wall'].includes(k),`Unknown option ${k}`);
const output=resolve(args.output||`artifacts/early-organism/${Date.now()}`),budget=Number(args.seconds||1200),wall=Number(args.wall||90);
assert.ok(budget>0&&budget<=1800&&wall>0&&wall<=180);assert.ok(!existsSync(output),'Use a new immutable output directory');mkdirSync(output,{recursive:true});
const started=performance.now(),cpu=process.cpuUsage(),sources=sourceManifest(),fingerprint=sha256(JSON.stringify(sources)),runnerHash=sha256(readFileSync(new URL(import.meta.url)));
let rng=38038;Math.random=()=>{rng=(1664525*rng+1013904223)>>>0;return rng/4294967296;};
const s=createGame('hollow'),commands=[],checkpoints=[],failures=[];let lastAction=0,longestIdle=0,lastStage='',lastPlan=-1,terminal=false;
const site=()=>s.sites.find(t=>t.id===s.microbialOrigin.siteId);
const write=(p,v)=>writeFileSync(`${output}/${p}`,JSON.stringify(v,null,2));
const command=(action,p={},record=true)=>{const r=act(s,action,p);if(r.ok){commands.push({at:s.elapsed,action,p,message:r.message});if(record){longestIdle=Math.max(longestIdle,s.elapsed-lastAction);lastAction=s.elapsed;}}return r;};
const checkpoint=id=>{if(checkpoints.some(c=>c.id===id))return;const raw=JSON.parse(JSON.stringify(s));assert.deepEqual(restoreGame(raw),raw,`${id}: exact restore`);const bytes=JSON.stringify(raw);writeFileSync(`${output}/${id}.json`,bytes);checkpoints.push({id,path:`${id}.json`,kind:'earned',assistance:[],nativeSeconds:s.elapsed,sha256:sha256(bytes),sourceFingerprint:fingerprint,exactRestore:true});console.log(`${id}: ${s.elapsed}s, ${site().biomass.toFixed(4)} kg reserve`);};
try{
 while(s.elapsed<budget){
  assert.ok(performance.now()-started<wall*1000,'Compute-time budget reached');
  const m=microbialOriginView(s),c=m.cellular;
  if(lastStage!==m.stage){lastStage=m.stage;checkpoint(m.stage);}
  if(s.event){checkpoint('decision-boundary');if(s.event.id==='encounter'){const r=command('choice',{id:'withdraw'});assert.ok(r.ok,r.message);}else throw Error(`Unhandled decision ${s.event.id}; stopped without advancing it.`);}
  if(s.lifeStory?.pending){const r=command('life-story-defer',{},false);assert.ok(r.ok,r.message);}
  if(s.elapsed>=lastPlan+1){lastPlan=s.elapsed;
   if(m.stage!=='emerged'){
    if(m.stage!=='frozen'&&!m.surveyed&&m.allocation!=='sense')command('life-microbe-sense');
    if(m.surveyed&&m.allocation==='sense')command('life-microbe-allocation',{id:'reserve'});
    if(c&&m.stage!=='frozen'){
     const move=c.patches.find(x=>x.id==='surface');if(c.patch!=='surface'&&move&&!move.reason)command('life-microbe-move',{id:'surface'});
     const digest=c.encounters.find(x=>x.id==='digest');if(c.encounter==='available'&&digest&&!digest.reason)command('life-microbe-encounter',{id:'digest'});
    }
    if(m.stage==='habitat'){const allocation=c.differentiatedMassKg<.001?'growth':'reserve';if(m.allocation!==allocation)command('life-microbe-allocation',{id:allocation});}
    if(!m.job){const option=m.options.find(x=>x.id===(m.stage==='cell'?'colony-station':m.options[0]?.id));if(option&&!option.reason)command('life-microbe-start',{id:option.id});}
   }else{
    if(!site().organs.feeder){if(m.access!=='rich')command('life-microbe-access',{id:'rich'});const o=getView(s,{includePlanning:false}).organs.find(x=>x.id==='feeder');if(o&&!o.disabledReason&&!s.projects.some(p=>p.defId==='feeder'||p.target==='feeder'||p.name===o.name))command('build',{id:'feeder'});}
    else{
     checkpoint('first-feeder');const v=localHabitatView(s),node=v.nodes.find(n=>n.id==='meltwater');
     if(!node.known){const a=node.actions.find(a=>a.kind==='survey');if(a&&!a.reason)command(a.action,{kind:a.kind,id:a.id});}
     else if(!node.connected){const a=node.actions.find(a=>a.kind==='connect');if(a&&!a.reason)command(a.action,{kind:a.kind,id:a.id});}
     else{checkpoint('first-connected-source');if(v.metabolism.id!=='mixed'){const a=v.actions.find(a=>a.kind==='metabolism'&&a.id==='mixed');if(a&&!a.reason)command(a.action,{kind:a.kind,id:a.id});}else if(!v.job){checkpoint('connected-mixed-body');terminal=true;break;}}
    }
   }
  }
  if(s.paused){const r=command('pause',{},false);assert.ok(r.ok,r.message);}
  const before=s.elapsed;step(s,.25);assert.ok(s.elapsed>before,'Native simulation stalled');assertReactiveLedgers(s);
  if(s.localHabitat?.started)assert.deepEqual(restoreLocalHabitat(s.localHabitat,s),s.localHabitat,'Local ledger roundtrip');
 }
 assert.ok(terminal,'Native-time budget reached before connected mixed body');
}catch(e){failures.push(e.message);}
try{checkpoint('final');assert.equal(sha256(JSON.stringify(sourceManifest())),fingerprint,'Runtime changed during run; checkpoint is diagnostic, not final-runtime eligible');}catch(e){failures.push(e.message);}
const usage=process.cpuUsage(cpu),summary={kind:'earned',assistance:[],terminal,expectedTerminal:{stage:'emerged',feeder:1,connected:'meltwater',metabolism:'mixed'},nativeSeconds:s.elapsed,computeSeconds:(performance.now()-started)/1000,cpuSeconds:(usage.user+usage.system)/1e6,longestChosenActionIdleSeconds:Math.max(longestIdle,s.elapsed-lastAction),successfulCommandCount:commands.length,sourceFingerprint:fingerprint,failures,checkpoints,commands,final:{stage:s.microbialOrigin.stage,reserveKg:site().biomass,feedstockKg:site().feedstock,localHabitat:s.localHabitat,firstContactPhase:s.firstContact?.phase}};
write('summary.json',summary);write('provenance.json',{kind:'earned',assistance:[],seed:38038,randomAlgorithm:'LCG1664525/1013904223 uint32',nativeStepSeconds:.25,runnerSha256:runnerHash,sourceFingerprint:fingerprint,sourceFiles:sources,scope:'Fresh opening to first connected feeding route and paid mixed metabolism. Not a full campaign, not a browser run, not a first-hunt completion.',finalRuntimeEligible:failures.length===0});write('catalog.json',{version:1,scenario:'early-organism-connected-mixed',expectedTerminal:summary.expectedTerminal,checkpoints,coverageGaps:['No browser validation','No completed strategic first hunt','One policy only; not a balance comparison'],failures});
console.log(JSON.stringify({...summary,commands:undefined,checkpoints:undefined,final:undefined},null,2));if(failures.length)process.exitCode=1;
