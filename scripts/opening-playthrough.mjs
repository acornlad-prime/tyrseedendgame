#!/usr/bin/env node
// Earned, bounded acceptance: public actions and native 0.25-second steps only.
import {createGame,act,step,getView,restoreGame} from '../src/engine.js';
import {microbialOriginView} from '../src/microbial-origin.js';
import {mkdirSync,writeFileSync,appendFileSync,readFileSync,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
const options=Object.fromEntries(process.argv.slice(2).map(x=>x.replace(/^--/,'').split('=')));
const noPulses=Object.hasOwn(options,'no-pulses');
const policy=options.policy||'quiet',limit=Number(options.seconds||1200),wallLimit=Number(options.wall||110);
if(!['quiet','rich'].includes(policy)||!(limit>0&&limit<=1200)||!(wallLimit>0&&wallLimit<=115))throw Error('Use quiet/rich and bounded budgets.');
const dir=resolve(options.output||`artifacts/opening/${policy}-${Date.now()}`);if(existsSync(dir))throw Error('Choose a new output directory; earned artifacts are immutable.');mkdirSync(dir,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const sourceFiles=readdirSync('src').filter(x=>x.endsWith('.js')).sort().map(x=>({path:`src/${x}`,sha256:hash(readFileSync(`src/${x}`))}));
const provenance={kind:'earned',assistance:[],origin:'hollow (Collins Glacier core)',policy,manualFoodPulses:!noPulses,nativeStepSeconds:.25,speed:1,resourceRates:'native, no grants or state mutations',startedAt:new Date().toISOString(),gitCommit:execFileSync('git',['rev-parse','HEAD']).toString().trim(),runnerSha256:hash(readFileSync(new URL(import.meta.url))),sourceFiles,parentCheckpoint:options.resume?{path:options.resume,sha256:hash(readFileSync(options.resume)),kind:'earned'}:null};
writeFileSync(`${dir}/provenance.json`,JSON.stringify(provenance,null,2));
let s=options.resume?restoreGame(JSON.parse(readFileSync(options.resume))):createGame('hollow'),start=performance.now(),lastStage='',lastDecision=-1,lastPeriodic=0,finished=false,exploreStarted=false,storyExamined=false;
const checkpoints=[],issues=[],milestones={};
if(options.resume){for(const row of s.microbialOrigin.history.filter(x=>x.kind==='stage'))milestones[row.stage]=row.at;if(s.encounterConsumption)milestones.visitorAttack=s.encounterConsumption.at;}
const site=()=>s.sites.find(x=>x.id==='hollow');
const snapshot=()=>({elapsed:s.elapsed,stage:s.microbialOrigin.stage,foodKg:site().biomass,feedstockKg:site().feedstock,totalGatheredKg:s.totalGathered,exposure:s.exposure,trust:s.trust,organs:site().organs,projects:s.projects.map(p=>({id:p.id,name:p.name,progress:p.progress})),event:s.event?.id,storyPending:s.lifeStory.pending});
function log(kind,data={}){const row={kind,...snapshot(),...data};appendFileSync(`${dir}/journal.jsonl`,JSON.stringify(row)+'\n');if(kind!=='progress')console.log(JSON.stringify(row));}
function checkpoint(name){if(name==='partial')name=`partial-${s.elapsed}`;const bytes=JSON.stringify(s);writeFileSync(`${dir}/${name}.json`,bytes);const row={name,nativeElapsed:s.elapsed,sha256:hash(bytes),kind:'earned',assistance:[],sourceManifestSha256:hash(JSON.stringify(sourceFiles))};checkpoints.push(row);writeFileSync(`${dir}/checkpoints.json`,JSON.stringify(checkpoints,null,2));return row;}
function command(action,p={}){const before={foodKg:site().biomass,exposure:s.exposure,trust:s.trust};const result=act(s,action,p);log('action',{action,p,result,before});return result;}
function finish(reason){if(finished)return;finished=true;checkpoint('final');const summary={policy,reason,nativeSeconds:s.elapsed,wallSeconds:(performance.now()-start)/1000,milestones,issues,final:snapshot(),checkpoints};writeFileSync(`${dir}/summary.json`,JSON.stringify(summary,null,2));console.log('SUMMARY '+JSON.stringify(summary));}
process.on('SIGTERM',()=>{finish('external timeout');process.exit(124);});
process.on('SIGINT',()=>{finish('interrupted');process.exit(130);});
try{
 while(s.elapsed<limit){
  if((performance.now()-start)/1000>wallLimit){finish('wall budget');break;}
  if(s.microbialOrigin.stage!==lastStage){lastStage=s.microbialOrigin.stage;milestones[lastStage]??=s.elapsed;log('stage');checkpoint(lastStage);}
  if(s.event){log('event',{decision:s.event});if(s.event.id==='encounter'){checkpoint('firstcontact');command('choice',{id:'attack'});milestones.visitorAttack=s.elapsed;checkpoint('firstfeeding');log('visitor-account',{account:s.encounterConsumption,lifeAccount:s.lifeAccount});}else{issues.push({at:s.elapsed,kind:'unhandled-event',event:s.event});finish('decision requires explicit scenario policy');break;}}
  if(s.lifeStory.pending){const v=getView(s,{includePlanning:false});log('story-decision',{decision:v.lifeStory.pending});command('life-story-defer');}
  if(s.paused){if(!command('pause').ok){issues.push({at:s.elapsed,kind:'cannot-resume'});finish('blocked pause');break;}}
  if(s.elapsed>=lastDecision+2){lastDecision=s.elapsed;
   const m=microbialOriginView(s);
   if(m.stage!=='emerged'){
    if(m.stage!=='frozen'&&!m.surveyed&&m.allocation!=='sense')command('life-microbe-sense');
    if(m.surveyed&&m.allocation==='sense')command('life-microbe-allocation',{id:'reserve'});
    if(m.surveyed&&policy==='rich'&&m.access!=='rich')command('life-microbe-access',{id:'rich'});
    if(!m.job){const target=m.options.find(o=>o.id===(m.stage==='cell'?'colony-thaw':m.options[0]?.id));if(target&&!target.reason)command('life-microbe-start',{id:target.id});}
    if(!noPulses&&m.stage!=='frozen'&&s.elapsed>=s.microbialOrigin.nextSipAt)command('life-microbe-feed');
   }else{
    const v=getView(s,{includePlanning:false});
    for(const id of ['feeder','senses','cortex'])if(site().organs[id]&&!milestones[id]){milestones[id]=s.elapsed;checkpoint(`first-${id}`);log('organ-complete',{organ:id});}
    for(const id of ['feeder','senses','cortex'])if(!site().organs[id]&&!s.projects.some(p=>p.target===id||p.defId===id||p.name===v.organs.find(o=>o.id===id)?.name)){const o=v.organs.find(o=>o.id===id);if(!o.disabledReason){command('build',{id});break;}}
    if(!noPulses&&!site().organs.feeder&&s.elapsed>=s.microbialOrigin.nextSipAt)command('life-microbe-feed');
    if(!storyExamined&&v.lifeStory.attention?.length){storyExamined=true;log('story-opportunities',{attention:v.lifeStory.attention});const row=v.lifeStory.attention.find(x=>x.available);if(row){command('life-story-read',{id:row.id});const reader=getView(s,{includePlanning:false}).lifeStory.reader;log('story-reading',{reader});command('life-story-defer',{id:row.id});}}
    if(site().organs.cortex&&!exploreStarted&&!s.forces.groups.some(g=>g.formId==='scout')&&!s.projects.some(p=>p.name==='Farwalker')){const c=v.creatures.find(c=>c.id==='scout');if(c&&!c.disabledReason)command('creature',{id:'scout'});}
    if(site().organs.senses&&!exploreStarted){const target=Object.entries(v.siteActions).find(([id,a])=>!s.sites.find(x=>x.id===id).owned&&!a.explore.disabledReason);if(target){const result=command('explore',{siteId:target[0]});if(result.ok){exploreStarted=true;milestones.explorationStarted=s.elapsed;}}}
    if(['feeder','senses','cortex'].every(id=>site().organs[id])&&milestones.visitorAttack&&exploreStarted&&!s.projects.length){milestones.openingComplete=s.elapsed;checkpoint('opening-complete');finish('opening milestones reached');break;}
   }
  }
  if(s.elapsed>=lastPeriodic+30){lastPeriodic=s.elapsed;checkpoint('partial');log('progress');}
  const before=s.elapsed;step(s,.25);if(s.elapsed===before&&!s.event&&!s.lifeStory.pending){issues.push({at:s.elapsed,kind:'simulation-stalled',paused:s.paused});finish('simulation stalled');break;}
 }
 if(!finished)finish('native budget');
}catch(e){issues.push({kind:'exception',message:e.message,stack:e.stack});finish('exception');process.exitCode=1;}
