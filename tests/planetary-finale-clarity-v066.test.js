import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlanetaryAwakeningHunt,planetaryAwakeningHuntAction as act,planetaryAwakeningHuntQuote as quote,planetaryAwakeningHuntTick as tick,planetaryAwakeningHuntProof as proof,restorePlanetaryAwakeningHunt as restore} from '../src/planetary-awakening-hunt.js';
import {planetaryHuntProgress,planetaryHuntAccount,planetaryHuntReviews,planetaryIntegrationStatus,planetaryIntegrationTrend,planetaryAwakeningPanel} from '../src/planetary-awakening-ui.js';
import {planetaryHuntEncounterPanel} from '../src/planetary-organization-ui.js';
import {PLANETARY_THEATERS} from '../src/planetary-theater-content.js';

// Authored owner-boundary input, not an earned campaign. Six already-mature
// ridge components isolate presentation of the unchanged native hunt phases.
// Actual launch, work, fuel, loss, recall and return use the hunt owner APIs.
function scenario(){
 const ids=PLANETARY_THEATERS.slice(0,6).map(t=>t.id);
 const s={elapsed:1000,planetaryMetabolism:{nodes:Object.fromEntries(ids.map(id=>[id,{operatingFactor:1,fuelKg:1e12}]))},planetaryAwakening:{hunt:createPlanetaryAwakeningHunt(),stages:[{id:'predation',mode:'active',components:ids.map(theaterId=>({theaterId,targetKg:8e12,livingKg:8e12,workKg:16e12,startedAt:0,operatingFactor:1,status:'mature'}))}],pools:Object.fromEntries(ids.map(id=>[id,{fuelKg:1e12,fuelSpentKg:0,workKg:0,workFuelKg:0,lostKg:0,retiredWorkKg:0}]))}};
 s.planetaryAwakening.hunt.observed=true;s.planetaryAwakening.hunt.observedAt=s.elapsed;
 let support=1;
 const api={planetaryAwakeningHuntOrganFactor:()=>1,planetaryCognitionAttention:()=>({externalFactors:Object.fromEntries(ids.map(id=>[`awakening:hunt:${id}`,support]))}),takePlanetaryConstructionCapacity:(state,id,amount)=>{const node=state.planetaryMetabolism.nodes[id],paid=Math.min(amount,node.fuelKg/.008);node.fuelKg-=paid*.008;return {amountKg:paid};}};
 const step=(seconds=1)=>{for(let left=seconds;left>0;){const dt=Math.min(.25,left);s.elapsed+=dt;tick(s,dt,api);left-=dt;}};
 return {s,api,step,setSupport:x=>support=x,hunt:()=>proof(s),start:()=>act(s,'planetary-awakening-hunt',{tactic:'fragment',confirm:true},api)};
}
function immutableRender(h,render){const before=structuredClone(h),html=render(h);assert.deepEqual(h,before);assert.doesNotMatch(html,/undefined|NaN|55\.00000000000001/);return html;}
function conserved(f){const h=f.s.planetaryAwakening.hunt;assert(proof(f.s).conserved);assert.deepEqual(restore(h,f.s),h);}

test('native hunt renders outbound, paused contact, paid probing, capture and return separately',()=>{
 const f=scenario();assert(f.start().ok);f.step(266);
 let h=f.hunt(),html=immutableRender(h,planetaryHuntAccount);
 assert.match(html,/Phase: Outbound travel/);assert.match(html,/266 \/ 600 physically supported travel seconds/);assert.match(html,/Arrival pauses at a contact decision/);assert.doesNotMatch(planetaryHuntEncounterPanel(h),/>At the finite object<|Survey first/);
 conserved(f);f.step(334);h=f.hunt();assert.equal(h.active.status,'staging');assert.equal(f.s.paused,true);
 html=immutableRender(h,planetaryHuntProgress);assert.match(html,/At contact: choose the next action/);assert.match(html,/Waiting alone does not begin capture/);assert.doesNotMatch(html,/<progress/);
 assert(act(f.s,'planetary-awakening-survey',{},f.api).ok);f.setSupport(.5);f.step(60);h=f.hunt();
 html=immutableRender(h,planetaryHuntProgress);assert.match(html,/30 \/ 60 supplied probing seconds/);assert.match(html,/not a fixed arrival time/);assert.match(planetaryHuntEncounterPanel(h),/Paid probing is underway/);assert.doesNotMatch(planetaryHuntEncounterPanel(h),/Water-bearing fracture/);
 f.step(60);h=f.hunt();assert.equal(h.active.status,'staging');assert.equal(h.active.encounter.revealed,true);assert.match(planetaryHuntEncounterPanel(h),/Water-bearing fracture/);assert.match(planetaryHuntProgress(h),/probe is complete; capture still needs your choice/);conserved(f);
 assert(act(f.s,'planetary-awakening-hunt-commit',{focus:'balanced'},f.api).ok);f.setSupport(.6);f.step(100);h=f.hunt();
 html=immutableRender(h,planetaryHuntProgress);assert.match(html,/100 \/ 720 elapsed encounter seconds/);assert.match(html,/60 \/ 360 effective guidance seconds/);assert.match(html,/16.7% earned guidance quality/);assert.match(html,/At most 620 seconds remain/);assert.deepEqual(h.cargo,{mineralKg:0,waterKg:0,carbonKg:0});
 f.step(500);h=f.hunt();assert.equal(h.active.status,'returning');conserved(f);
 html=immutableRender(h,planetaryHuntAccount);assert.match(html,/Phase: Returning to Earth/);assert.match(html,/Cargo still in transit:<\/strong> 3.3 Mt mineral/);assert.match(html,/Returned cargo:<\/strong> 0 kg mineral/);assert.match(html,/tissue lost 12 Mt/);assert.match(html,/100%/);assert.doesNotMatch(planetaryHuntEncounterPanel(h),/>At the finite object<|Survey first/);
 assert.match(html,/<details class="awakening-hunt-illustration">/);
 assert(html.indexOf('Phase: Returning')<html.indexOf('data-game-art=')||!html.includes('data-game-art='));
 f.step(600);h=f.hunt();assert.equal(h.active,null);assert(h.completed);conserved(f);
 html=immutableRender(h,planetaryHuntAccount);assert.match(html,/Phase: Hunt returned/);assert.match(html,/returned survivors 36 Mt/);assert.match(html,/Returned cargo:<\/strong> 3.3 Mt mineral · 1.65 Mt water · 550 kt carbon/);assert.doesNotMatch(html,/Cargo still in transit/);assert.match(html,/separate integration requirement/);
});

test('recall preserves return progress and never implies a successful captured return',()=>{
 const f=scenario();assert(f.start().ok);f.step(20);assert(act(f.s,'planetary-awakening-recall',{},f.api).ok);f.step(300);
 const before=f.hunt().progress.physicalProgressSeconds;assert(act(f.s,'planetary-awakening-recall',{},f.api).ok);assert.equal(f.hunt().progress.physicalProgressSeconds,before);
 f.step(300);const h=f.hunt(),html=immutableRender(h,planetaryHuntAccount);conserved(f);
 assert.equal(h.completed,false);assert.match(html,/Returned without a completed capture/);assert.match(html,/fresh paid launch review/);assert.doesNotMatch(html,/Phase: Hunt returned/);assert.deepEqual(h.cargo,{mineralKg:0,waterKg:0,carbonKg:0});
});

test('launch and probe reviews expose native prices and consistent units without changing quote values',()=>{
 const f=scenario(),q=quote(f.s,'planetary-awakening-hunt',{tactic:'fragment'},f.api),before=structuredClone(q);
 assert(q.ok);assert.equal(q.captureFraction,.55);assert.match(q.description,/up to 55%/);assert.doesNotMatch(q.description,/55\.000/);
 let html=planetaryHuntReviews({hunt:f.hunt(),huntActions:[{label:q.name,action:'planetary-awakening-hunt',payload:{tactic:'fragment',confirm:true},quote:q}]});
 assert.deepEqual(q,before);assert.match(html,/48 Mt existing mature anatomy \+ 14.4 Mt carried fuel/);assert.match(html,/4,000,000,000 equivalents = 8,000,000,000 attention units/);assert.match(html,/0–55%/);assert.match(html,/25–50%/);assert.match(html,/1,200 physically supported seconds/);assert.match(html,/up to 720 seconds/);assert.match(html,/Each source&#39;s actual loan|Each source's actual loan/);assert.doesNotMatch(html,/data-action=/);
 assert(f.start().ok);f.step(600);const probe=quote(f.s,'planetary-awakening-survey',{},f.api);
 html=planetaryHuntReviews({hunt:f.hunt(),huntActions:[{action:'planetary-awakening-hunt',label:'Launch again',quote:{ok:false}},{action:'planetary-awakening-survey',label:'Probe the contacted surface',payload:{},quote:probe}]});
 assert.match(html,/288 kt shared probing work; at least 60 supplied seconds/);assert.match(html,/work fuel and carried maintenance remain payable/);assert.doesNotMatch(html,/Launch again/);
});

test('integration explains active-hunt zero before detailed signed pressure and distinguishes readiness from ending',()=>{
 const v={hunt:{active:{status:'returning'}},integration:{enabled:true,activeSeconds:0,requiredSeconds:180,lastFactor:0,mode:'sequential'}};
 assert.match(immutableRender(v,planetaryIntegrationStatus),/Waiting for deployed hunt to return/);
 const detail=planetaryIntegrationTrend(v);assert(detail.indexOf('Waiting for deployed hunt')<detail.indexOf('Held at zero coherence'));assert.match(detail,/Recorded coherence pressure during deployment/);assert.match(detail,/negative/);
 const returned={hunt:{completed:true},integration:{enabled:true,activeSeconds:127.5,requiredSeconds:180,lastFactor:.924,mode:'sequential'}};
 assert.match(planetaryIntegrationStatus(returned),/Hunt complete; integration in progress/);assert.match(planetaryIntegrationStatus(returned),/127.5 \/ 180/);
 assert.match(planetaryIntegrationStatus({...returned,ready:true,integration:{...returned.integration,activeSeconds:180}}),/Readiness is not the ending/);
});

test('whole panel supplies stable navigation anchors and repeats ridge draft reset beside current sources',()=>{
 const v={visible:true,offers:[{id:'predation',name:'Capture ridges',description:'Paid continental ridges',sourceIds:[],sourceNotes:[],action:'planetary-awakening-commit',payload:{stageId:'predation',confirm:true},quote:{ok:false,reason:'Prepare local structure first.'}}],sources:[],stages:[],hunt:{observed:false},integration:{enabled:false}};
 const html=immutableRender(v,planetaryAwakeningPanel);
 for(const id of ['planetary-awakening','awakening-stage-predation','planetary-awakening-hunt','planetary-awakening-integration'])assert(html.includes(`id="${id}"`));
 assert.match(html,/Uncommitted source choices reset after reload/);assert.match(html,/Review every source and local payment/);assert.match(html,/2B equivalents = 4B attention/);assert.match(html,/8B equivalents = 16B attention/);
});
