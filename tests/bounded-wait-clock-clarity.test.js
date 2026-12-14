import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,act,advanceRealtime,canAdvanceRealtime} from '../src/engine.js';
import {clockControls,createBoundedClockIntent} from '../src/clock-controls.js';
import {createRealtimeClock} from '../src/realtime-clock.js';
import {advanceUntilPanel,bindAdvanceUntil} from '../src/advance-until-ui.js';
import {advanceUntilAction,advanceUntilView} from '../src/advance-until.js';
import {waitableProjects,findWaitTarget,selectedWaitOutcome} from '../src/project-wait.js';
import {addGroup,reserveForceGroups,releaseForceGroups,forceReservationReason} from '../src/forces.js';
import {hungerMarineAction,hungerMarineTick,hungerMarineWork,hungerMarineBiomassDemand} from '../src/hunger-marine.js';

// Authored initial roots make the native echo due. No campaign/earned-route
// claim: the interruption, choice and all tested clock steps are native.
function decisionBoundary(){
 const s=createGame('hollow',{scenarioId:'sheltered-branches'});
 s.flags={encounter:true,pactOffered:true};
 for(const id of ['hollow','marsh','quarry'])Object.assign(s.sites.find(t=>t.id===id),{owned:true,discovered:true,biomass:100});
 assert(act(s,'speed',{value:10}).ok);return s;
}
test('live clock controls distinguish both bounded modes from their stored paused flag',()=>{
 const s={paused:true};
 assert.deepEqual(clockControls(s,{waitingFor:{action:'advance-until-step'}}),{status:'ADVANCING TO CHOSEN CONDITION',label:'Pause bounded advance',paused:false});
 assert.equal(clockControls(s,{waitingFor:{id:'project:p1'}}).label,'Stop waiting');
 assert.equal(clockControls(s,{waitingFor:{id:'project:p1'}}).status,'ADVANCING SELECTED WORK');
 assert.equal(clockControls(s,{nextAdvance:{}}).label,'Stop advancing');
 assert.equal(clockControls(s).label,'Resume');
 assert.equal(clockControls(s,{waitingFor:{},blocked:true}).status,'TIME SUSPENDED');
});
test('actual 10x native decision reproduction resumes without guard and stays paused with bounded intent',()=>{
 for(const mode of ['condition','project']){
  const s=decisionBoundary(),intent=createBoundedClockIntent();intent.hold(s);
  let result;
  if(mode==='condition'){
   assert(act(s,'advance-until-start',{kind:'threat',maxSeconds:4}).ok);
   result=act(s,'advance-until-step');assert.equal(result.summary.status,'decision');
  }else{
   assert(act(s,'build',{id:'feeder'}).ok);s.paused=true;
   result=act(s,'wait-project',{id:waitableProjects(s)[0].ref,seconds:.25});
  }
  assert.equal(result.interrupted,true);assert.equal(s.elapsed,.25);assert.equal(s.event.id,'echo');assert.equal(s.paused,true);
  const unguarded=structuredClone(s);assert(act(unguarded,'choice',{id:'listen'}).ok);assert.equal(unguarded.paused,false);
  assert.equal(advanceRealtime(unguarded,.025),.025);assert.equal(unguarded.elapsed,.5,'original ordinary clock restarts at 10x');
  const choice=act(s,'choice',{id:'listen'});assert(choice.ok);intent.afterCommand(s,'choice',choice);
  const expected=structuredClone(unguarded); // Compare at the decision boundary, without inventing native work.
  assert.equal(s.paused,true);assert.equal(s.event,null);assert.equal(s.elapsed,.25);assert.equal(s.speed,10);assert.equal(advanceRealtime(s,100),0);assert.equal(s.elapsed,.25);
  const clock=createRealtimeClock();clock.observe(0,{active:canAdvanceRealtime(s),speed:s.speed,identity:s});clock.observe(10000,{active:canAdvanceRealtime(s),speed:s.speed,identity:s});assert.equal(clock.available().seconds,0);
  const resume=act(s,'pause');intent.afterCommand(s,'pause',resume);assert.equal(s.paused,false);assert.equal(advanceRealtime(s,.025),.025);assert.equal(s.elapsed,.5);
  assert.deepEqual(s,expected,'explicit Resume retains exact native outcome and accounting');
 }
});
test('pause intent belongs only to its life and releases only on an explicit successful Resume',()=>{
 const a={paused:true},b={paused:false},intent=createBoundedClockIntent();intent.hold(a);
 intent.afterCommand(b,'choice',{ok:true});assert.equal(b.paused,false);
 a.paused=false;intent.afterCommand(a,'choice',{ok:true});assert.equal(a.paused,true);
 a.paused=false;intent.afterCommand(a,'pause',{ok:true});intent.afterCommand(a,'speed',{ok:true});assert.equal(a.paused,false);
});
test('current condition and previous result have separate named scopes, limits, thresholds and stop reasons',()=>{
 const s=decisionBoundary();s.advanceUntil={version:1,active:{kind:'reserve',ref:'site:ridge',name:'Relay reserve',threshold:1600,direction:'at-least',startedAt:100,maxSeconds:600},last:{condition:{kind:'reserve',ref:'site:hollow',name:'Core reserve',threshold:320,direction:'at-least'},status:'budget',message:'The chosen time limit was reached.',startedAt:10,endedAt:50,deltas:{reserveKg:12}}};s.elapsed=125;
 const v=advanceUntilView(s),paused=advanceUntilPanel(v),running=advanceUntilPanel(v,{running:true});
 assert.match(paused,/Saved condition · paused/);assert.match(paused,/25 \/ 600 game seconds/);assert.match(paused,/575 seconds left/);assert.match(paused,/Resume this saved condition/);assert.doesNotMatch(paused,/data-advance-until-pause/);
 assert.match(running,/Currently advancing/);assert.match(running,/Pause this advance/);assert.doesNotMatch(running,/data-advance-until-resume/);
 assert.match(running,/Previous wait result · Time limit reached · Core reserve/);assert.match(running,/Previous condition:/);assert.match(running,/Why it stopped:/);assert.match(running,/past interval, not the condition above/);assert.doesNotMatch(running,/advance-until-summary" open/);
});
test('active pause button dispatches only pause, not cancellation or a new wait',()=>{
 let click,paused=0,stopped=0;const root={addEventListener:(_name,fn)=>{click=fn;}};
 bindAdvanceUntil(root,{onPause:()=>paused++,onStop:()=>stopped++});
 click({target:{closest:()=>({disabled:false,hasAttribute:k=>k==='data-advance-until-pause'})}});
 assert.equal(paused,1);assert.equal(stopped,0);
});

// Authored supply/anatomy isolates the paid marine owners. No travel, paid
// preparation completion, or destination ownership is supplied by the fixture.
function marineBoundary(){
 const s=createGame('hollow',{scenarioId:'sheltered-branches'}),source=s.sites.find(t=>t.id==='coast');s.selectedSite='coast';s.campaign.act=4;
 Object.assign(source,{owned:true,discovered:true,owner:null,health:1,biomass:20000,ruined:false});Object.assign(source.organs,{senses:1,nursery:1,cortex:1,feeder:1});
 const api={frontierSpaceReason:()=>'',reserveForceGroups,releaseForceGroups,forceReservationReason};
 const quarter=()=>{
  const f={hungerMarineRates:Object.fromEntries(hungerMarineWork(s).map(j=>[j.id,{rate:1}])),siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{maintenanceFactor:1,service:1,hungerMarineUpkeep:hungerMarineBiomassDemand(s,t)}]))};
  for(const t of s.sites){const cost=f.siteRates[t.id].hungerMarineUpkeep*.25;t.biomass-=cost;s.stats.spent+=cost;}
  s.elapsed+=.25;hungerMarineTick(s,f,.25,api);
 };
 for(const kind of ['osmotic-skin','swimming-nursery']){assert(hungerMarineAction(s,'life-hunger-marine-build',{kind},api).ok);const j=s.hungerMarine.structures.at(-1);for(let i=0;i<600&&j.status==='building';i++)quarter();quarter();assert.equal(j.status,'active');}
 const g=addGroup(s,{siteId:'coast',formId:'scout',capital:[40],biomass:0});assert(hungerMarineAction(s,'life-hunger-marine-passage',{targetId:'archipelago',groupId:g.id},api).ok);
 const passage=s.hungerMarine.passages.at(-1);for(let i=0;i<179;i++)quarter();assert.equal(passage.progress,44.75);
 return {s,g,passage,quarter};
}
test('paid marine preparation is named as preparation and completion preserves remaining travel/cargo',()=>{
 const {s,g,passage,quarter}=marineBoundary(),ref='hunger:'+passage.id,target=findWaitTarget(s,ref),cargo=passage.cargo;
 assert.match(target.name,/Prepare sea passage/);assert.equal(passage.status,'preparing');
 quarter();const outcome=selectedWaitOutcome(s,target);
 assert.equal(outcome.completed,true);assert.match(outcome.message,new RegExp(`preparation finished.*still travelling.*${passage.travelDuration} game seconds.*Transport`));
 assert.equal(passage.status,'travelling');assert.equal(passage.deliveredAt,null);assert.equal(g.location.progress,0);assert.equal(passage.cargo,cargo);assert.equal(s.sites.find(t=>t.id===passage.targetId).owned,false);assert.equal(findWaitTarget(s,ref),undefined);
});
test('bounded marine preparation uses its retained outcome rather than falsely claiming arrival',()=>{
 const {s,g,passage,quarter}=marineBoundary(),api={stepQuarter:quarter,observedThreats:()=>[]};
 assert(advanceUntilAction(s,'advance-until-start',{kind:'completion',ref:'work:hunger:'+passage.id,maxSeconds:2},api).ok);
 const result=advanceUntilAction(s,'advance-until-step',{},api);
 assert.equal(result.summary.status,'condition');assert.match(result.summary.condition.name,/Prepare sea passage/);assert.match(result.message,/still travelling/);assert.equal(passage.deliveredAt,null);assert.equal(g.location.progress,0);assert.equal(s.paused,true);
});
test('app wires active clock intent, all wait pause controls and retained modal pause state',()=>{
 const source=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 assert.match(source,/boundedClockIntent\.afterCommand\(state,action,result\)/);
 assert.match(source,/if\(waitingFor&&action==='pause'\)/);
 assert.match(source,/previousPaused=state\.paused\|\|!!waitingFor\|\|!!nextAdvance/);
 assert.match(source,/running:waitingFor\?\.action==='advance-until-step'/);
 assert.match(source,/const clockControl=liveClockControls\(\)/);
 assert.match(source,/data-section=\\?"marine-transport/);
});

test('browser helper authored input imports exactly and reaches only the expected native echo',async()=>{
 const {authoredWaitDecisionInput,runBlindWaitV064,verifyMarinePreparationWait}=await import('../scripts/helpers/blind-wait-v064.mjs');
 assert.equal(typeof runBlindWaitV064,'function');assert.equal(typeof verifyMarinePreparationWait,'function');
 const s=authoredWaitDecisionInput();assert.equal(s.elapsed,0);assert.equal(s.paused,true);assert.equal(s.speed,10);
 assert(act(s,'advance-until-start',{kind:'threat',maxSeconds:4}).ok);const result=act(s,'advance-until-step');assert.equal(result.summary.status,'decision');assert.equal(s.elapsed,.25);assert.equal(s.event.id,'echo');
});
