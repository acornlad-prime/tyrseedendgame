import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame} from '../src/engine.js';
import {restoreMicrobialOrigin} from '../src/microbial-origin.js';
import {addGroup,groupTotals,forceReservationReason,reserveForceGroups,releaseForceGroups,forcesAction,forcesTick,forcesView,operationPreview,restoreForces,validateForceReservationLinks} from '../src/forces.js';
import {hungerMarineAction,hungerMarineTick,hungerMarineWork,hungerMarineBiomassDemand,hungerMarineView,hungerMarineLandingQuote,marineLandingReason,marineOperationSupported,restoreHungerMarine} from '../src/hunger-marine.js';
import {hungerMarinePanel} from '../src/hunger-marine-ui.js';

// Authored finite shore/army fixture. Every tested packet pays its native price,
// builds its marine anatomy, and crosses with real .25s preparation/travel ticks.
// This is focused contract coverage, not an earned full-campaign pacing claim.
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
function setup(count=2){
 const s=createGame();s.microbialOrigin=restoreMicrobialOrigin(undefined,s,true);s.campaign.act=3;s.campaign.policies.authority='rule';s.discoveries.push('sovereignty');s.event=null;s.selectedSite='city';
 const t=s.sites.find(t=>t.id==='city'),target=s.sites.find(t=>t.id==='coast');Object.assign(t,{owned:true,discovered:true,ruined:false,health:1,administration:'rule',biomass:10000});t.organs.senses=1;t.organCosts.senses=[20];t.biomass-=20;s.stats.spent+=20;target.discovered=true;
 const api={frontierSpaceReason:()=>'',forceReservationReason,reserveForceGroups,releaseForceGroups,militaryStrategy:()=>null,motherHasSupport:()=>false,institutionsEffects:()=>({defense:3}),attention:()=>100,usedAttention:()=>0};api.operationPreview=(s,p)=>operationPreview(s,p,api);api.command=(s,a,p)=>forcesAction(s,a,p,api);
 const x={s,t,target,api};for(const kind of ['osmotic-skin','swimming-nursery','surface-raft']){assert.ok(hungerMarineAction(s,'life-hunger-marine-build',{siteId:t.id,kind},api).ok);for(let i=0;i<800&&s.hungerMarine.structures.at(-1).status!=='active';i++)tick(x);assert.equal(s.hungerMarine.structures.at(-1).status,'active');}
 x.groups=[];for(let i=0;i<count;i++){const g=addGroup(s,{formId:'hive_interceptor',siteId:t.id,capital:[86],biomass:10});t.biomass-=96;s.stats.spent+=86;x.groups.push(g);const r=hungerMarineAction(s,'life-hunger-marine-passage',{sourceId:t.id,targetId:target.id,groupId:g.id},api);assert.ok(r.ok,r.message);}s.creatures=groupTotals(s);
 for(let i=0;i<8000&&s.hungerMarine.passages.some(j=>j.status!=='delivered');i++)tick(x);
 assert.ok(s.hungerMarine.passages.every(j=>j.status==='delivered'));x.packets=s.hungerMarine.passages;x.payload={id:x.packets[0].id,passageIds:x.packets.map(j=>j.id)};return x;
}
function tick(x,seconds=.25){for(let i=0;i<seconds/.25;i++){const {s,t,api}=x;s.elapsed+=.25;const upkeep=hungerMarineBiomassDemand(s,t);t.biomass-=upkeep*.25;s.stats.spent+=upkeep*.25;const f={operationAttentionAvailable:100,siteRates:{[t.id]:{hungerMarineUpkeep:upkeep,service:1,maintenanceFactor:1}},hungerMarineRates:Object.fromEntries(hungerMarineWork(s).map(j=>[j.id,{rate:1}]))};forcesTick(s,f,.25,api);hungerMarineTick(s,f,.25,api);}}
function round(x){const {s,api}=x;assert.deepEqual(restoreForces(structuredClone(s.forces),s,false,api),s.forces);assert.deepEqual(restoreHungerMarine(structuredClone(s.hungerMarine),s),s.hungerMarine);validateForceReservationLinks(s);assert.deepEqual(restoreGame(structuredClone(s)).hungerMarine,s.hungerMarine);}
function launch(x,p=x.payload){const r=hungerMarineAction(x.s,'life-hunger-marine-assault',p,x.api);assert.ok(r.ok,r.message);return x.s.forces.operations.find(o=>o.id===r.operationId);}

test('two real arrived packets become one operation with summed support and exact restore',()=>{
 const x=setup(),{s,t,target,packets,groups,api}=x;round(x);const before=structuredClone(s),q=hungerMarineLandingQuote(s,x.payload,api);assert.ok(q.ok,q.reason);assert.deepEqual(s,before);assert.equal(q.preview.support,220);near(q.preview.attack,8);near(q.preview.opposition,5.2);
 const bank=t.biomass,targetBank=target.biomass,spent=s.stats.spent,o=launch(x);assert.equal(s.forces.operations.length,1);assert.deepEqual(o.groupIds,groups.map(g=>g.id));assert.equal(o.support,220);assert.equal(o.initialSupport,220);assert.equal(s.forces.reservations.length,0);near(t.biomass,bank);near(target.biomass,targetBank);near(s.stats.spent,spent);assert.ok(packets.every(j=>j.cargo===0&&j.operationId===o.id&&j.status==='assault'));assert.ok(marineOperationSupported(s,o));
 const active=forcesView(s,api).operations.find(j=>j.id===o.id);near(active.strength,q.preview.attack);near(active.opposition,q.preview.opposition);near(active.supplyRate,q.preview.supplyRate);round(x);tick(x,3);assert.ok(o.progress>0);assert.ok(o.support<220);assert.ok(marineOperationSupported(s,o));round(x);
});

test('explicit combined UI lists real bodies and native current odds without silently combining individual clicks',()=>{
 const x=setup(),v=hungerMarineView(x.s,x.api),offer=v.landingOffers[0];assert.equal(offer.groups.length,2);assert.deepEqual(offer.passageIds,x.payload.passageIds);assert.equal(offer.cargo,220);const html=hungerMarinePanel(x.s,{hungerMarine:v});assert.match(html,/Commit these groups together/);assert.match(html,/locally observed opposition 5.2/);assert.match(html,/casualties|Casualties/);
 const one=launch(x,{id:x.packets[0].id});assert.equal(one.initialSupport,110);assert.equal(one.groupIds.length,1);assert.equal(x.packets[1].status,'delivered');assert.equal(x.packets[1].cargo,110);assert.equal(x.s.forces.reservations.length,1);round(x);
});

test('duplicate, reused, mismatched, non-arrived and dead packet commitments reject without debits',()=>{
 const x=setup();for(const mutate of [p=>p.passageIds.push(p.passageIds[0]),p=>p.id=p.passageIds[1],p=>p.passageIds[1]='missing']){const p=structuredClone(x.payload);mutate(p);const before=structuredClone(x.s);assert.equal(hungerMarineAction(x.s,'life-hunger-marine-assault',p,x.api).ok,false);assert.deepEqual(x.s,before);}
 for(const change of [x=>x.packets[1].targetId='archipelago',x=>x.packets[1].status='travelling',x=>x.groups[1].capital=[],x=>x.groups[1].operationId='o999',x=>x.s.forces.reservations[1].sourceId='hollow',x=>x.s.campaign.policies.authority='consent']){const y=structuredClone(x.s),z={...x,s:y,packets:y.hungerMarine.passages,groups:y.forces.groups.filter(g=>x.groups.some(a=>a.id===g.id))};change(z);const before=structuredClone(y);assert.equal(hungerMarineAction(y,'life-hunger-marine-assault',x.payload,x.api).ok,false);assert.deepEqual(y,before);}
 launch(x);const before=structuredClone(x.s);assert.equal(hungerMarineAction(x.s,'life-hunger-marine-assault',x.payload,x.api).ok,false);assert.deepEqual(x.s,before);
});

test('all active bindings remain necessary and forged coordinated current-save receipts reject',()=>{
 const x=setup(),o=launch(x);for(const change of [s=>s.hungerMarine.passages[1].operationId=null,s=>s.hungerMarine.passages[1].targetId='city',s=>s.hungerMarine.passages[1].groupId=s.hungerMarine.passages[0].groupId,s=>s.hungerMarine.passages[1].cargo=110,s=>s.forces.operations[0].initialSupport=110,s=>s.forces.operations[0].groupIds.pop()]){const s=structuredClone(x.s);change(s);assert.throws(()=>restoreGame(s));}
 x.groups[1].location={kind:'site',siteId:'city'};assert.equal(marineOperationSupported(x.s,o),false);tick(x);assert.equal(o.status,'withdrawn');assert.ok(x.groups.every(g=>g.operationId===null));assert.equal(o.support,0);
});

test('remote preview with no living local observer is labeled estimated, not hidden guard intelligence',()=>{
 const x=setup();for(const g of x.groups)g.location={kind:'site',siteId:'city'};const q=operationPreview(x.s,{kind:'secure',sourceId:'city',siteId:'coast',groupIds:x.groups.map(g=>g.id),support:220},x.api);assert.equal(q.oppositionIsEstimate,true);near(q.opposition,2.2);assert.notEqual(q.opposition,5.2);
});

test('a real partial casualty preserves paid receipt history and surviving coordinated support',()=>{
 const x=setup();x.groups[0].readiness=.51;const o=launch(x);let casualty=false;
 for(let i=0;i<1600&&o.status==='fighting';i++){tick(x);if(o.groupIds.length===1){casualty=true;assert.equal(x.packets.length,2);assert.ok(marineOperationSupported(x.s,o));round(x);tick(x);assert.ok(['fighting','withdrawn','won'].includes(o.status));break;}}
 assert.ok(casualty,'The already battle-worn but dispatchable body should suffer an actual native casualty against the fixed 5.2 opposition.');
 // Reconstruct the transient, same-tick zero-capital body immediately before
 // cleanGroups. It is a casualty receipt, not a free living support formation.
 const gone=x.groups.find(g=>!x.s.forces.groups.some(a=>a.id===g.id));assert.equal(gone.capital.length,0);x.s.forces.groups.push(gone);o.groupIds.push(gone.id);assert.equal(marineOperationSupported(x.s,o),true);x.s.forces.groups=x.s.forces.groups.filter(g=>g!==gone);o.groupIds=o.groupIds.filter(id=>id!==gone.id);
 round(x);
});

test('terminal landing receipts remain valid when surviving bodies take a later ordinary assignment',()=>{
 const x=setup(3),o=launch(x);for(let i=0;i<1600&&o.status==='fighting';i++)tick(x);assert.equal(o.status,'won',o.reason);round(x);
 const r=forcesAction(x.s,'operation',{kind:'defend',sourceId:'coast',siteId:'coast',groupIds:[o.groupIds[0]],support:20},x.api);assert.ok(r.ok,r.message);assert.notEqual(x.s.forces.groups.find(g=>g.id===o.groupIds[0]).operationId,o.id);round(x);
});

test('a disembarked packet can join a reserved packet without releasing unrelated commitments',()=>{
 const x=setup();assert.ok(hungerMarineAction(x.s,'life-hunger-marine-disembark',{id:x.packets[1].id},x.api).ok);assert.equal(x.s.forces.reservations.length,1);round(x);const o=launch(x);assert.equal(o.support,220);assert.equal(x.s.forces.reservations.length,0);assert.ok(marineOperationSupported(x.s,o));round(x);
});

test('locally observed landing warns when victory cannot yet supply regional occupation',()=>{
 const x=setup(),q=hungerMarineLandingQuote(x.s,x.payload,x.api),o=q.preview.occupation;
 assert.ok(o);assert.ok(o.requiredCapital>o.selectedReadyCapital);assert.ok(o.requiredForceCapital>o.selectedReadyCapital);assert.equal(o.understrength,true);near(o.selectedReadyCapital,172);
 const html=hungerMarinePanel(x.s,{hungerMarine:hungerMarineView(x.s,x.api)});assert.match(html,/Winning this battle will not by itself supply the occupation/);assert.match(html,/before battle losses/);
 for(const g of x.groups)g.location={kind:'site',siteId:'city'};
 const remote=operationPreview(x.s,{kind:'secure',sourceId:'city',siteId:'coast',groupIds:x.groups.map(g=>g.id),support:220},x.api);assert.equal(remote.occupation,null);
});
