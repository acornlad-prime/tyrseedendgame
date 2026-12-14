// Prepared owner-integration scenario, not an earned playthrough. Public engine
// actions make every commitment. Military and cohort owners use supplied
// allocations; support anatomy uses ordinary full-engine steps. No victory,
// cut, capture or cohort flag is assigned.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame,act,step,ORGANS} from '../src/engine.js';
import {paidGroup} from './helpers/force-fixtures.js';
import {forcesTick,forcesAttention} from '../src/forces.js';
import {livingConflictTick,livingConflictOperationReason,livingConflictResolveOperation,livingConflictConnectionReason} from '../src/living-conflict.js';
import {hungerIncorporationTick,hungerIncorporationCommunityResistance,hungerIncorporationCommunityExitQuote,hungerIncorporationCommunityExit} from '../src/hunger-incorporation.js';
import {recordLifeAccountOutcome} from '../src/life-account.js';
import {humanAgendaObserver} from '../src/human-agendas.js';
import {predatoryCampaignTick,predatoryCampaignStage} from '../src/predatory-campaign.js';
const at=(s,id)=>s.sites.find(t=>t.id===id),copy=structuredClone;
const call=(s,a,p={})=>{const result=act(s,a,p);assert(result?.ok,`${a}: ${result?.message||result?.reason}`);return result;};
function resumeConstruction(s){
 if(s.event){const choice={echo:'listen',identity_name:'wait'}[s.event.id];assert(choice,`Unexpected campaign moment: ${s.event.id}`);call(s,'choice',{id:choice});}
 if(s.lifeStory.pending)call(s,'life-story-defer');
 if(s.livingEarthStory.pending)call(s,'living-earth-story-defer');
 if(s.paused)call(s,'pause');
}
function prepared(){
 const s=createGame('hollow',{initializeMicrobial:false});s.campaign.act=2;s.discoveries.push('rooting','defense','sovereignty');s.event=null;s.paused=false;s.flags.encounter=true;s.lifeStory.pending=null;
 for(const id of ['hollow','quarry','ridge']){const t=at(s,id);Object.assign(t,{owned:true,discovered:true,biomass:5000,reserve:40});for(const [id,n]of Object.entries({cortex:2,senses:1,collector:4})){t.organs[id]=n;t.organCosts[id]=Array.from({length:n},(_,i)=>Math.ceil(ORGANS.find(o=>o.id===id).cost*1.25**i));}}
 const target=at(s,'marsh');Object.assign(target,{owned:false,discovered:true,owner:'cities',population:100,industry:8});
 Object.assign(at(s,'reservoir'),{discovered:true,owner:'cities',population:100,industry:8});
 Object.assign(s.hungerSovereignty,{strategy:'conversion',government:'unified',strategyOrigin:'legacy',governmentOrigin:'legacy'});
 const group=paidGroup(s,'warden','hollow',{biomass:200,count:8});return {s,group};
}
const nativeApi={attention:()=>30,usedAttention:forcesAttention,livingConflictOperationReason,livingConflictResolveOperation,livingConflictConnectionReason,livingConflictObjectiveReason:()=>'',recordLifeAccountOutcome,humanAgendaObserver,nativeCommunityResistance:hungerIncorporationCommunityResistance};
nativeApi.nativeCommunityExitQuote=(s,p)=>hungerIncorporationCommunityExitQuote(s,p,nativeApi);
nativeApi.nativeCommunityExit=(s,p)=>hungerIncorporationCommunityExit(s,p,nativeApi);
function runMilitaryUntil(s,predicate,limit=240){
 for(let i=0;i<limit&&!predicate();i++){s.elapsed++;const f={operationAttentionAvailable:30,siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{maintenanceFactor:1,service:1}]))};forcesTick(s,f,1,nativeApi);livingConflictTick(s,f,1,nativeApi);predatoryCampaignTick(s,f,1,nativeApi);}
 assert(predicate(),'The supplied native operation did not reach its bounded expected result.');
}

test('public staged conquest retains real people, pays incorporation, applies native resistance and restores exact source proofs',()=>{
 const {s,group}=prepared(),home=at(s,'hollow'),target=at(s,'marsh');
 const opening=home.biomass,population=target.population,industry=target.industry;
 call(s,'life-predatory-begin',{sourceId:home.id,siteId:target.id,connectionId:'reservoir',groupIds:[group.id],support:500,withdrawAt:.5});
 const c=s.predatoryCampaign.campaigns[0],isolation=s.livingConflict.objectives.find(o=>o.id===c.isolationId);
 assert.equal(home.biomass,opening-500);assert.equal(target.owner,'cities');assert.equal(target.owned,false);assert.equal(s.forces.occupations.length,0);
 assert.deepEqual(restoreGame(copy(s)).predatoryCampaign,s.predatoryCampaign);
 runMilitaryUntil(s,()=>isolation.status==='completed');
 assert.equal(s.forces.operations.find(o=>isolation.operationIds.includes(o.id)).status,'won');assert.equal(s.livingConflict.cuts.find(c=>c.objectiveId===isolation.id).status,'severed');assert.equal(target.owner,'cities');assert.equal(target.population,population);assert.equal(target.industry,industry);
 // The same surviving group physically returns to the original held reserve.
 call(s,'life-predatory-regroup',{id:c.id,groupId:group.id});assert.equal(group.location.kind,'travel');
 runMilitaryUntil(s,()=>group.location.kind==='site'&&group.location.siteId===home.id,90);
 const assaultReserve=home.biomass;call(s,'life-predatory-assault',{id:c.id,sourceId:home.id,groupIds:[group.id],support:500,withdrawAt:.5});assert.equal(home.biomass,assaultReserve-500);
 runMilitaryUntil(s,()=>s.forces.operations.find(o=>o.id===c.assaultId).status==='won');
 const operation=s.forces.operations.find(o=>o.id===c.assaultId),occupation=s.forces.occupations.find(o=>o.siteId===target.id);
 assert.equal(operation.civicCapture.previousOwner,'cities');assert.equal(operation.civicCapture.at,occupation.establishedAt);assert.equal(target.owned,true);assert.equal(target.owner,null);assert.equal(target.population,population);assert.equal(target.industry,industry);assert.equal(predatoryCampaignStage(s,c),'decision');
 // Withdraw the surviving large squad: its maintenance would use all the new
 // site's energy. The real occupation remains exposed while support grows.
 call(s,'group-move',{id:group.id,siteId:home.id});
 // The captured site has no free organs or stock. Gather finite actual local
 // material through the ordinary action, then really grow its paid support.
 for(let i=0;i<70;i++)call(s,'feed',{siteId:target.id});
 call(s,'build',{siteId:target.id,id:'collector'});call(s,'build',{siteId:target.id,id:'cortex'});
 for(let i=0;i<180 && !target.organs.cortex;i++) {resumeConstruction(s);step(s,1);}
 assert.equal(target.organs.cortex,1,'The paid local cognition must actually finish.');
 resumeConstruction(s);
 const bank=target.biomass,spent=s.stats.spent;
 call(s,'life-predatory-incorporate',{id:c.id,count:10,confirm:true});assert.equal(target.biomass,bank-100);assert.equal(s.stats.spent,spent+100);assert.equal(target.population,population);
 const job=s.hungerIncorporation.jobs.at(-1);assert.deepEqual(job.civicOrigin,{civicId:'cities',occupationAt:occupation.establishedAt,operationId:operation.id});
 // Complete the already paid 90-second chamber build. There is no existing
 // cohort upkeep in this allocation and no new biomass/population is minted.
 s.elapsed+=90;hungerIncorporationTick(s,{hungerRates:{[job.id]:{rate:1}},siteRates:{[target.id]:{maintenanceFactor:1,service:1}}},90,nativeApi);
 const cohort=s.hungerIncorporation.batches[0];assert(cohort);assert.equal(cohort.count,10);assert.equal(cohort.civicId,'cities');assert.equal(cohort.coercive,true);assert.equal(target.population,population);assert.equal(s.lifeAccount.receipts.at(-1).outcome,'converted-living');assert.equal(s.lifeAccount.receipts.at(-1).people,10);
 const resistance=occupation.resistance;predatoryCampaignTick(s,{},90,nativeApi);assert.equal(cohort.resistance.amount,5);assert.equal(occupation.resistance,resistance+5);assert.equal(s.predatoryCampaign.communities[0].history.find(e=>e.kind==='resistance').referenceId,`${cohort.id}:resistance`);
 const once=occupation.resistance;predatoryCampaignTick(s,{},90,nativeApi);assert.equal(occupation.resistance,once);assert.equal(s.lifeAccount.receipts.filter(r=>r.outcome==='converted-living').length,1);
 const loaded=restoreGame(copy(s));
 assert.deepEqual(loaded,s,'The complete save restores without changing the played state.');
 for(const key of ['predatoryCampaign','hungerIncorporation','lifeAccount','forces','livingConflict','humanAgendas'])assert.deepEqual(loaded[key],s[key],`${key} retains exact real native evidence`);
 assert.equal(at(loaded,target.id).population,population);assert.equal(at(loaded,target.id).biomass,target.biomass);assert.equal(loaded.stats.spent,s.stats.spent);
 const forged=copy(s);forged.hungerIncorporation.jobs.at(-1).civicOrigin.operationId='o99999';assert.throws(()=>restoreGame(forged));
});
