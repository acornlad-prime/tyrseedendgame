import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {campaignGeography,occupiedInfrastructure,observedHumanPriorities,observedOrganTarget,campaignStrategyView} from '../src/campaign-strategy.js';
import {earthSiteForState} from '../src/earth-setting.js';
const at=(s,id)=>s.sites.find(t=>t.id===id);
const setup=()=>{const s=createGame();s.event=null;s.campaign.act=4;return s;};
test('maritime, industrial, ecological and exposed gateways create distinct native work demands',()=>{
 const s=setup(),sea=campaignGeography(s,'coast','south_america'),industry=campaignGeography(s,'foundry','europe'),forest=campaignGeography(s,'forest','africa'),ice=campaignGeography(s,'hollow','antarctica');
 assert.equal(sea.id,'maritime');assert.equal(industry.id,'industrial');assert.equal(forest.id,'ecological');assert.equal(ice.id,'exposed');
 assert.ok(sea.phaseFactors.returning<industry.phaseFactors.returning);assert.ok(ice.upkeepFactor>forest.upkeepFactor);
 assert.ok(campaignGeography(s,'forest','africa','convert').phaseFactors.working>forest.phaseFactors.working);
 assert.ok(campaignGeography(s,'hollow','antarctica','convert').phaseFactors.working<ice.phaseFactors.working);
});
test('occupied staffed port benefit disappears with real residents without creating any resource',()=>{
 const s=setup(),t=at(s,'coast');Object.assign(t,{owned:true,administration:'rule',health:1,industry:12,population:earthSiteForState(s,'coast').population});
 const before=structuredClone(s),full=campaignGeography(s,t.id,'south_america');assert.equal(full.staff.efficiency,1);assert.equal(full.phaseFactors.returning,1);assert.deepEqual(s,before);
 t.population/=2;assert.equal(occupiedInfrastructure(s,t.id).efficiency,.5);
 t.population=0;assert.equal(occupiedInfrastructure(s,t.id).efficiency,0);assert.equal(campaignGeography(s,t.id).phaseFactors.returning,.7);
 t.population=100;t.industry=0;assert.equal(occupiedInfrastructure(s,t.id).efficiency,0);
});
test('human geography priorities use observed routes and cannot inspect hidden organs or downstream stock',()=>{
 const s=setup(),e={siteId:'coast',capabilities:['conduit','feeder'],connections:[{toId:'uplands'}],targets:[{organId:'shell'},{organId:'feeder'}]};
 assert.equal(observedHumanPriorities(s,'directorate',e,{harmful:true})[0],'interdict');
 assert.equal(observedHumanPriorities(s,'directorate',e,{harmful:true,captives:true})[0],'rescue');
 assert.equal(observedOrganTarget(e).organId,'feeder');
 const before=observedHumanPriorities(s,'directorate',e,{harmful:true});at(s,'coast').organs.cortex=99;at(s,'coast').biomass=1e10;assert.deepEqual(observedHumanPriorities(s,'directorate',e,{harmful:true}),before);
 assert.deepEqual(observedHumanPriorities(s,'directorate',e,{harmful:false}),['protection','alternative']);
});
test('finale priority is local to actor report, and never creates a plan, army or treasury',()=>{
 const s=setup(),e={siteId:'forest',capabilities:['feeder'],connections:[],targets:[{organId:'feeder'}]};
 s.predatoryFinale={current:{status:'committed',siteId:'forest'}};const before=structuredClone(s);
 assert.equal(observedHumanPriorities(s,'cities',e,{harmful:true})[0],'strike');
 assert.equal(observedHumanPriorities(s,'cities',{...e,siteId:'granary'},{harmful:true})[0],'evacuation');assert.deepEqual(s,before);
});
test('strategy comparison makes each existing owner explicit and is pure',()=>{
 const s=setup(),before=structuredClone(s),v=campaignStrategyView(s,'foundry','europe');assert.deepEqual(v.approaches.map(a=>a.id),['raid','occupation','feeding']);assert.deepEqual(s,before);
});

test('raiding or evacuation reduces real civic output, one remaining worker cannot run the whole industry',async()=>{
 const {dominionIndustry}=await import('../src/dominion.js');
 const s=setup(),t=at(s,'foundry'),initial=earthSiteForState(s,t.id).population;
 Object.assign(t,{owned:true,administration:'rule',health:1,population:initial});
 const api={regionalDevelopmentEffects:()=>({industryMultiplier:1}),institutionsEffects:()=>({industryMultiplier:1})};
 const full=dominionIndustry(s,t,api).total;assert.ok(full>0);
 t.population=initial/2;assert.equal(dominionIndustry(s,t,api).total,full/2);
 t.population=1;assert.ok(dominionIndustry(s,t,api).total<full/1000);
 t.population=0;assert.equal(dominionIndustry(s,t,api).total,0);
});

test('mobile digestion and fixed center are competitive at different cohort sizes, not a free field upgrade',async()=>{
 const {swarmRaidEconomics}=await import('../src/swarm-raids.js');
 const smallField=swarmRaidEconomics(10,'field',80),smallCenter=swarmRaidEconomics(10,'center',80),largeField=swarmRaidEconomics(100,'field',120),largeCenter=swarmRaidEconomics(100,'center',80);
 assert.equal(smallField.grossYield,250);assert.equal(smallField.processingCost,8);assert.equal(smallField.refundableKit,180);assert.equal(smallField.committedBeforeLaunch,260);assert.equal(smallCenter.processingCost,60);
 assert.ok(smallField.marginBeforeTravelAndLosses>smallCenter.marginBeforeTravelAndLosses);assert.ok(largeCenter.marginBeforeTravelAndLosses>largeField.marginBeforeTravelAndLosses);assert.equal(largeField.minimumFieldSupply,120);
});

test('human interdiction chooses a witnessed supply bridge, not alphabetical or hidden downstream anatomy',async()=>{
 const {observedConnectionTarget}=await import('../src/campaign-strategy.js');const s=setup();s.elapsed=100;
 const e={actorId:'cities',siteId:'coast',lastSeenAt:100,connections:[{toId:'aaa'},{toId:'zzz'}],capabilities:['conduit']};
 s.livingConflict.observations=[e,{actorId:'cities',siteId:'aaa',lastSeenAt:100,connections:[],capabilities:[]},{actorId:'cities',siteId:'zzz',lastSeenAt:100,connections:[{toId:'deep'}],capabilities:['conduit','feeder']},{actorId:'directorate',siteId:'aaa',lastSeenAt:100,connections:[{toId:'secret'}],capabilities:['conduit']}];
 assert.equal(observedConnectionTarget(s,e).toId,'zzz');
 s.livingConflict.observations[2].lastSeenAt=-1000;assert.equal(observedConnectionTarget(s,e).toId,'aaa','expired downstream topology is not current intelligence');
});
