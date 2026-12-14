#!/usr/bin/env node
/** Earned cellular opening: public commands, quarter-second ticks, zero grants. */
import {createGame,act,step,getView,restoreGame} from '../src/engine.js';
import {microbialOriginView} from '../src/microbial-origin.js';
import {mkdirSync,writeFileSync,appendFileSync,readFileSync,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
const args=Object.fromEntries(process.argv.slice(2).map(x=>x.replace(/^--/,'').split('=')));
const policies={explore:{patch:'shelter',metabolism:'aerobic',geometry:'film',encounter:'incorporate',route:'marine'},surface:{patch:'surface',metabolism:'aerobic',geometry:'film',encounter:'incorporate',route:'station'},brine:{patch:'brine',metabolism:'ferment',geometry:'cluster',encounter:'incorporate',route:'marine'},digest:{patch:'surface',metabolism:'aerobic',geometry:'branch',encounter:'digest',route:'station'},leave:{patch:'shelter',metabolism:'ferment',geometry:'film',encounter:'leave',route:'thaw'}};
const policy=args.policy||'surface',plan=policies[policy],limit=Number(args.seconds||1200),wallLimit=Number(args.wall||110);
if(!plan||!(limit>0&&limit<=1800)||!(wallLimit>0&&wallLimit<=240)||Object.keys(args).some(k=>!['policy','seconds','wall','output','resume','stop'].includes(k)))throw Error('Choose surface/brine/digest/leave/explore, native seconds <=1800, wall <=240; assistance is prohibited.');
const dir=resolve(args.output||`artifacts/cellular-opening/v3-${policy}-${Date.now()}`);if(existsSync(dir))throw Error('Output must be a new immutable directory.');mkdirSync(dir,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const sources=readdirSync('src').filter(x=>x.endsWith('.js')).sort().map(x=>({path:`src/${x}`,sha256:hash(readFileSync(`src/${x}`))}));
const provenance={kind:'earned',assistance:[],policy,plan,nativeStepSeconds:.25,resourceRates:'Native. No feed pulses, grants, state edits, or speed changes.',startedAt:new Date().toISOString(),gitCommit:execFileSync('git',['rev-parse','HEAD']).toString().trim(),runnerSha256:hash(readFileSync(new URL(import.meta.url))),sourceFiles:sources,parent:args.resume?{path:args.resume,sha256:hash(readFileSync(args.resume)),classification:'verify parent provenance separately'}:null};
writeFileSync(`${dir}/provenance.json`,JSON.stringify(provenance,null,2));
let s=args.resume?restoreGame(JSON.parse(readFileSync(args.resume))):createGame('hollow'),start=performance.now(),cpuStart=process.cpuUsage(),lastStage='',lastChoiceAt=s.elapsed,lastDecision=-1,finished=false,explored=false,lastShift=-1;
const checkpoints=[],issues=[],milestones={},decisions=[],idleWindows=[],opportunities=[];let maxConservationError=0;
const site=()=>s.sites.find(x=>x.id===s.microbialOrigin.siteId);
const snapshot=()=>({elapsed:s.elapsed,stage:s.microbialOrigin.stage,foodKg:site().biomass,feedstockKg:site().feedstock,totalGatheredKg:s.totalGathered,exposure:s.exposure,organs:site().organs,event:s.event?.id,cellular:s.microbialOrigin.cellular,projects:s.projects.map(x=>({id:x.id,name:x.name,progress:x.progress}))});
function log(kind,data={}){appendFileSync(`${dir}/journal.jsonl`,JSON.stringify({kind,...snapshot(),...data})+'\n');}
function checkpoint(name){const bytes=JSON.stringify(s),row={name,nativeElapsed:s.elapsed,sha256:hash(bytes),kind:'earned',assistance:[]};writeFileSync(`${dir}/${name}.json`,bytes);checkpoints.push(row);writeFileSync(`${dir}/checkpoints.json`,JSON.stringify(checkpoints,null,2));return row;}
function command(action,p={},meaningful=true){const result=act(s,action,p);log('action',{action,p,result});if(result.ok&&meaningful){idleWindows.push({from:lastChoiceAt,to:s.elapsed,seconds:s.elapsed-lastChoiceAt});lastChoiceAt=s.elapsed;decisions.push({at:s.elapsed,action,p});}return result;}
function conservation(){const m=s.microbialOrigin,c=m.cellular;return site().feedstock-(c?.feedstockDebtKg||0)+site().biomass+m.investedLivingMassKg+(c?.structuralMassKg||0)+(c?.wasteKg||0)+m.jobs.filter(j=>j.status==='building').reduce((n,j)=>n+j.cost,0);}
const initialMass=conservation();
function finish(reason){if(finished)return;finished=true;checkpoint('final');const cpu=process.cpuUsage(cpuStart);idleWindows.push({from:lastChoiceAt,to:s.elapsed,seconds:s.elapsed-lastChoiceAt});const summary={policy,reason,nativeSeconds:s.elapsed,wallSeconds:(performance.now()-start)/1000,cpuSeconds:(cpu.user+cpu.system)/1e6,milestones,meaningfulDecisionCount:decisions.length,decisions,idleWindows:idleWindows.filter(x=>x.seconds>=10),longestIdleSeconds:Math.max(0,...idleWindows.map(x=>x.seconds)),availableAlternatives:opportunities,maxConservationErrorKg:maxConservationError,issues,final:snapshot(),checkpoints};writeFileSync(`${dir}/summary.json`,JSON.stringify(summary,null,2));console.log(JSON.stringify({output:dir,...summary,final:undefined,checkpoints:undefined,decisions:undefined,idleWindows:undefined}));}
process.on('SIGTERM',()=>{finish('external timeout');process.exit(124);});process.on('SIGINT',()=>{finish('interrupted');process.exit(130);});
try{while(s.elapsed<limit){
 if((performance.now()-start)/1000>wallLimit){finish('wall budget');break;}
 const m=microbialOriginView(s);
 if(m.stage!==lastStage){lastStage=m.stage;milestones[m.stage]=s.elapsed;checkpoint(m.stage);log('stage');console.log(`${policy}: ${m.stage} at ${s.elapsed}s`);if(m.stage==='emerged'&&args.stop==='body'){finish('compact body reached');break;}}
 if(s.event){if(s.event.id==='encounter'){checkpoint('first-contact');command('choice',{id:'attack'});milestones.firstEncounter=s.elapsed;checkpoint('first-consumption');}else{issues.push({at:s.elapsed,event:s.event.id});finish('unhandled event');break;}}
 if(s.lifeStory.pending)command('life-story-defer',{},false);
 if(s.paused)command('pause',{},false);
 if(s.elapsed>=lastDecision+1){lastDecision=s.elapsed;
  if(s.elapsed-lastChoiceAt>=30&&(!opportunities.length||s.elapsed-opportunities.at(-1).at>=15)){const c=m.cellular;opportunities.push({at:s.elapsed,sinceLastDecision:s.elapsed-lastChoiceAt,stage:m.stage,job:m.job?.name,available:{patches:c?.patches?.filter(x=>!x.reason&&x.id!==c.patch).map(x=>x.id)||[],metabolisms:c?.metabolisms?.filter(x=>!x.reason&&x.id!==c.metabolism).map(x=>x.id)||[],geometries:c?.geometries?.filter(x=>!x.reason&&x.id!==c.geometry).map(x=>x.id)||[],encounters:c?.encounters?.filter(x=>!x.reason).map(x=>x.id)||[],allocations:m.allocations?.filter(x=>x.id!==m.allocation&&!(x.id==='sense'&&m.surveyed)&&!(x.id==='growth'&&m.stage==='emerged')).map(x=>x.id)||[],access:m.access==='rich'?'sheltered':'rich'}});}
  if(m.stage!=='emerged'){
   const c=m.cellular;
   if(policy==='explore'&&c){const visited=s.microbialOrigin.cellular.encounters||{};const target=visited.shelter==='available'?'shelter':visited.brine==='available'?'brine':['habitat','tissue'].includes(m.stage)?'surface':'brine';Object.assign(plan,{patch:target,metabolism:target==='brine'?'ferment':target==='surface'?'photo':'aerobic',geometry:target==='shelter'?'film':'cluster'});}
   if(m.stage==='habitat'&&c){const allocation=c.differentiatedMassKg<.001?'growth':'reserve';if(m.allocation!==allocation)command('life-microbe-allocation',{id:allocation});}
   if(m.stage!=='frozen'&&!m.surveyed&&m.allocation!=='sense')command('life-microbe-sense');
   if(m.surveyed&&m.allocation==='sense')command('life-microbe-allocation',{id:'reserve'});
   if(c&&m.stage!=='frozen'){
    if(c.shift!==lastShift){lastShift=c.shift;log('environment-shift');}
    const patch=c.patches?.find(x=>x.id===plan.patch);if(c.patch!==plan.patch&&patch&&!patch.reason)command('life-microbe-move',{id:plan.patch});
    const metabolism=c.metabolisms?.find(x=>x.id===plan.metabolism);if(c.metabolism!==plan.metabolism&&metabolism&&!metabolism.reason)command('life-microbe-metabolism',{id:plan.metabolism});
    // Surface policies respond to drying, preserving a meaningful mid-opening decision.
    const shape=c.shift>=2&&plan.patch==='surface'?'cluster':plan.geometry;
    const geometry=c.geometries?.find(x=>x.id===shape);if(c.geometry!==shape&&geometry&&!geometry.reason)command('life-microbe-geometry',{id:shape});
    const encounter=c.encounters?.find(x=>x.id===plan.encounter);if(c.encounter==='available'&&encounter&&!encounter.reason)command('life-microbe-encounter',{id:plan.encounter});
   }
   if(!m.job){const target=m.options.find(x=>x.id===(m.stage==='cell'?`colony-${plan.route}`:m.options[0]?.id));if(target&&!target.reason)command('life-microbe-start',{id:target.id});}
  }else{
   if(['surface','digest'].includes(policy)&&m.access!=='rich'&&!site().organs.feeder)command('life-microbe-access',{id:'rich'});
   const v=getView(s,{includePlanning:false});
   for(const id of ['feeder','senses','cortex'])if(site().organs[id]&&!milestones[id]){milestones[id]=s.elapsed;checkpoint(`first-${id}`);}
   for(const id of ['feeder','senses','cortex']){const o=v.organs.find(x=>x.id===id);if(!site().organs[id]&&!s.projects.some(p=>p.target===id||p.defId===id||p.name===o?.name)&&o&&!o.disabledReason){command('build',{id});break;}}
   if(site().organs.cortex&&!s.forces.groups.some(g=>g.formId==='scout')&&!s.projects.some(p=>p.name==='Farwalker')){const scout=v.creatures.find(x=>x.id==='scout');if(scout&&!scout.disabledReason)command('creature',{id:'scout'});}
   if(site().organs.senses&&!explored){const target=Object.entries(v.siteActions).find(([id,a])=>!s.sites.find(x=>x.id===id).owned&&!a.explore.disabledReason);if(target&&command('explore',{siteId:target[0]}).ok){explored=true;milestones.exploration=s.elapsed;}}
   if(['feeder','senses','cortex'].every(id=>site().organs[id])&&milestones.firstEncounter){finish('first organs and encounter reached');break;}
  }
 }
 const before=s.elapsed;step(s,.25);
 if(s.microbialOrigin.stage!=='emerged'){maxConservationError=Math.max(maxConservationError,Math.abs(conservation()-initialMass));if(maxConservationError>1e-7)throw Error('Cellular material conservation failed.');}
 if(s.elapsed===before&&!s.event&&!s.lifeStory.pending){finish('simulation stalled');break;}
}if(!finished)finish('native budget');}catch(e){issues.push({message:e.message,stack:e.stack});finish('exception');process.exitCode=1;}
