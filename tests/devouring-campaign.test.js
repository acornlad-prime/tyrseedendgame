import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {createGame,restoreGame,act,step,getView,quoteSwarmRaid,quoteSwarmRaidProcessing} from '../src/engine.js';
import {devouringCampaignView,devouringCampaignProof,devouringCampaignSelected,devouringCampaignObjective,devouringCampaignEndingText} from '../src/devouring-campaign.js';
import {planetaryProgressionView,planetaryProgressionObjective} from '../src/planetary-progression.js';
import {configurationsView} from '../src/configurations.js';
import {swarmRaidView} from '../src/swarm-raids.js';
import {CREATURES} from '../src/content.js';
import {auditDomainScaling} from '../scripts/audit-domain-scaling.mjs';
import {hungerPlanetaryOutcome} from '../src/hunger-outcomes.js';

// Immutable authored native warfare boundary. It is not an earned campaign.
const fixture=()=>{
 const original=JSON.parse(gunzipSync(Buffer.from(readFileSync(new URL('./fixtures/swarm-warfare-v1/before.json.gz.b64',import.meta.url),'utf8').trim(),'base64')));
 assert.equal(createHash('sha256').update(JSON.stringify(original.state)).digest('hex'),original.stateSha256);
 const s=restoreGame(structuredClone(original.state));assert.deepEqual(restoreGame(structuredClone(s)),s);
 return {s,payload:original.payload};
};
const fresh=()=>createGame('hollow',{initializeMicrobial:false});

test('A29: progression is a pure projection; a case exposes handoff without choosing a strategy',()=>{
 const s=fresh();const original=JSON.stringify(s),v=devouringCampaignView(s);
 assert.equal(v.visible,false);assert.equal(v.selected,false);assert.equal(v.stage,'organism');assert.equal(JSON.stringify(s),original);
 s.communityHunting={cases:[{id:'authored-visibility-boundary',status:'processed'}]};
 const shown=devouringCampaignView(s);assert.equal(shown.visible,true);assert.equal(shown.selected,false);assert.equal(s.hungerSovereignty.strategy,null);
 assert(shown.actions.every(a=>a.action&&a.payload&&typeof a.disabledReason==='string'));
 assert(shown.actions.filter(a=>['build','creature','research','colonize'].includes(a.action)).every(a=>a.disabledReason),'Missing native quote adapters fail closed');
});

test('A26/A29: paid conversion follows native devour proofs rather than a million living identities',()=>{
 const s=fresh();s.hungerSovereignty.strategy='conversion';s.campaign.act=4;
 const before=JSON.stringify(s),p=planetaryProgressionView(s),objective=planetaryProgressionObjective(s);
 assert.equal(p.selectedProgramme,'devouring');assert.equal(p.planetaryQualified,false);assert.equal(p.programmes.devouring.qualified,false);
 assert.equal(objective.title,'Prepare a real settlement raid');assert(!/one million.*identit/i.test(objective.description));
 assert.match(devouringCampaignEndingText(s),/not a whole-Earth harvest/);assert.equal(JSON.stringify(s),before);
 // A bogus stage flag and a high total of documented deaths confer no native proof.
 s.flags.planetaryHarvest=true;s.lifeAccount.receipts.push({outcome:'consumed',people:9000000000});
 const q=devouringCampaignProof(s);assert.equal(q.planetaryQualified,false);assert.equal(q.qualified,false);assert.equal(q.stage,'organism');
});

test('A27/A35: active living identity and migration commitments retain distinct alternatives',()=>{
 const s=fresh();s.hungerSovereignty.strategy='conversion';
 s.hungerUnification.tissues.push({count:1,status:'suspended'});assert.equal(devouringCampaignSelected(s),false);assert.equal(planetaryProgressionView(s).selectedProgramme,'conversion');
 s.hungerUnification.tissues=[];s.domainUnification.jobs.push({status:'working'});assert.equal(devouringCampaignSelected(s),false);
 s.domainUnification.jobs=[];s.hungerSovereignty.strategy='migratory';s.settlements.cohorts.push({count:1});assert.equal(devouringCampaignSelected(s),false);assert.equal(planetaryProgressionView(s).selectedProgramme,'migration');
 for(const strategy of ['cultivation','parasitism',null]){s.hungerSovereignty.strategy=strategy;assert.equal(devouringCampaignSelected(s),false);}
});

test('A12: each actually paid early Warden escorts one person; field organs still require transport',()=>{
 const {s,payload}=fixture(),g=s.forces.groups.find(g=>g.formId==='warden'),p={...payload,groupIds:[g.id],count:1};
 assert(CREATURES.find(c=>c.id==='warden').requires.includes('nursery'));
 assert.equal(CREATURES.find(c=>c.id==='warden').act||1,1);
 let q=quoteSwarmRaid(s,p);assert.equal(q.ok,true,q.reason);assert.equal(q.capacity,g.capital.length);
 assert.equal(quoteSwarmRaid(s,{...p,count:q.capacity+1}).ok,false);
 const field=quoteSwarmRaid(s,{...p,processingMode:'field'});assert.equal(field.ok,false);assert.match(field.reason,/Warden.*field processor/);
 assert.equal(swarmRaidView(s).sources.find(x=>x.id===p.sourceId).groups.find(x=>x.id===g.id).capacity,q.capacity);
 g.readiness=.2;assert.match(quoteSwarmRaid(s,p).reason,/readiness/);g.readiness=1;
});

test('A12/A14: exact native raid offers preserve targets, have no instant food or annexation, and return real custody',()=>{
 const {s,payload}=fixture(),target=s.sites.find(t=>t.id===payload.siteId),population=target.population,owner=target.owner;
 const p={...payload,groupIds:[s.forces.groups.find(g=>g.formId==='warden').id],count:1};
 const v=getView(s,{includePlanning:false}).devouringCampaign;
 assert(v);const offered=v.actions.find(a=>a.action==='swarm-raid-start');assert(offered);assert.equal(offered.payload.siteId,payload.siteId);assert.equal(offered.payload.count,1);
 assert.equal(quoteSwarmRaid(s,offered.payload).ok,!offered.disabledReason);
 assert.equal(act(s,'swarm-raid-start',p).ok,true);assert.equal(target.population,population);assert.equal(s.swarmRaids.totals.yielded,0);
 assert.deepEqual(restoreGame(structuredClone(s)),s);
 s.paused=false;const start=s.elapsed;let captureSaved=false;
 while(s.elapsed-start<240&&!s.ending&&!s.event){step(s,.25);const r=s.swarmRaids.records.at(-1);if(r.captured&&!captureSaved){assert.deepEqual(restoreGame(structuredClone(s)),s);captureSaved=true;}if(r.status==='held')break;}
 const r=s.swarmRaids.records.at(-1);assert.equal(r.status,'held',r.reason);assert.equal(r.remaining,1);assert.equal(target.population,population-1);assert.equal(target.owner,owner);assert.equal(target.owned,false);
 assert.equal(s.swarmRaids.totals.yielded,0);assert.equal(r.processed,0);assert(r.arrivedAt>r.capturedAt);assert.deepEqual(restoreGame(structuredClone(s)),s);
 const q=quoteSwarmRaidProcessing(s,{raidId:r.id});assert.equal(q.ok,true,q.reason);assert.equal(act(s,'swarm-raid-process',{raidId:r.id}).ok,true);
 assert.equal(r.remaining,1);const began=s.elapsed;while(s.elapsed-began<30&&r.status==='processing'&&!s.event)step(s,.25);
 // This authored warfare checkpoint is power-starved after the troops return.
 // Exact native work must stop rather than credit food under an enabled quote.
 assert.equal(r.processed,0);assert.equal(r.remaining,1);assert.equal(r.yielded,0);assert.equal(target.population,population-1);
 assert.match(s.swarmRaids.jobs.at(-1).reason,/energy/);
 assert.equal(s.lifeAccount.receipts.filter(e=>e.sourceSystem==='swarm-raids'&&e.outcome==='consumed').reduce((n,e)=>n+e.people,0),0);
 assert.deepEqual(restoreGame(structuredClone(s)),s);
});

test('A14-A17: military, finite-ground and freight offers retain distinct native action contracts',()=>{
 const {s}=fixture(),v=getView(s,{includePlanning:false}).devouringCampaign;
 const raid=v.actions.find(a=>a.action==='swarm-raid-start'),secure=v.actions.find(a=>a.action==='operation'&&a.payload.kind==='secure'),front=v.actions.find(a=>a.action==='feeding-front-start');
 assert(raid&&secure&&front);assert.equal(raid.payload.processingMode,'center');assert.equal(secure.payload.kind,'secure');assert.match(secure.detail,/garrison/);assert.match(front.detail,/actual freight/);
 assert.equal(front.payload.organId,'conduit');assert.equal(front.payload.confirm,true);assert.match(v.distinction,/different outcomes/);
 const before=JSON.stringify(s);devouringCampaignView(s);assert.equal(JSON.stringify(s),before);
});

test('A26/A28: continental stage rechecks current supply; a depleted old front cannot retain scale',()=>{
 const s=fresh();s.hungerSovereignty.strategy='conversion';
 // Authored proof-boundary, not earned geography or a campaign checkpoint.
 const base=devouringCampaignProof(s);assert.equal(base.planetaryQualified,false);
 // Even an effective/historical front flag cannot qualify without local ground proof and current supply.
 s.hungerDomains.jobs.push({id:'authored-front',mode:'harvest',status:'returned',siteId:'hollow',domainId:'antarctica',ownerAtStart:null,affectedArea:.1,frontCapital:180,effective:true,maintainedSeconds:999,upkeep:.03,residentsLost:0});
 let q=devouringCampaignProof(s);assert.equal(q.fronts.length,0);assert.equal(q.planetaryQualified,false);
 q=devouringCampaignProof(s,{}, {siteRates:{hollow:{maintenanceFactor:1,service:1,hungerDomainsUpkeep:.03}}});assert.equal(q.fronts.length,0,'Effective flags without material and area receipts are not a native front');assert.equal(q.continental,false);
 s.sites.find(t=>t.id==='hollow').health=0;assert.equal(devouringCampaignProof(s,{}, {siteRates:{hollow:{maintenanceFactor:1,service:1,hungerDomainsUpkeep:1}}}).fronts.length,0);
});

test('A35: selecting other governments does not invent devouring qualification or a planetary inheritance',()=>{
 for(const strategy of ['cultivation','parasitism','migratory']){const s=fresh();s.hungerSovereignty.strategy=strategy;const before=JSON.stringify(s),c=configurationsView(s);assert.equal(c.host.qualified,false);assert.equal(c.host.planetaryQualified,false);assert.equal(c.host.scopeLabel,'Smaller-scale continuation');assert.equal(JSON.stringify(s),before);}
});


test('A26-A29: a paid occupied-gateway continental segment is real scale, but not a whole-Earth ending',()=>{
 // Explicit authored initial occupation and finite bank. No civic consent is
 // invented and no opening/occupation battle is represented as earned.
 const result=auditDomainScaling({mode:'convert',domainId:'europe',occupiedGateway:true,includeState:true,wallBudgetMs:20000});
 assert.equal(result.results.length,1);assert.equal(result.results[0].blocker,'');assert(result.results[0].coverage.legacyHarvestFraction>=.8);
 assert.equal(result.prepared.garrisonBodies,2);assert.equal(result.prepared.recruitedBodies,1);assert(result.prepared.maximumFormCount<=12);
 assert.equal(result.prepared.bodyLossKg,0);assert.equal(result.material.maximumStockErrorKg,0);assert(result.material.relativeError<1e-12);assert.equal(result.saveChecks,result.totalJobs);
 const s=result.state,view=getView(s,{includePlanning:false}),proof=devouringCampaignProof(s,{},view),outcome=hungerPlanetaryOutcome(s,{},view);
 assert(proof.fronts.length>0);assert.equal(proof.stage,'continental');assert.equal(proof.planetaryQualified,false);assert.equal(outcome.harvest,false);assert.equal(outcome.nativeLossFraction,0);
 assert.match(devouringCampaignEndingText(s,{},view),/not a whole-Earth harvest/);
 // Real planetary destruction and an actual viable departure are independent.
 const before={spent:s.stats.spent,banks:s.sites.map(t=>t.biomass),projects:structuredClone(s.projects)},ending=act(s,'finale',{id:'separate'});assert.equal(ending.ok,false);assert.match(ending.message,/beyond Earth/);assert.deepEqual({spent:s.stats.spent,banks:s.sites.map(t=>t.biomass),projects:s.projects},before);assert.equal(s.ending,null);
});


test('A26/A29: compacted historical consumption stays counted without inventing native receipt proof',()=>{
 const s=fresh();s.hungerSovereignty.strategy='conversion';s.lifeAccount.resolvedArchive={version:1,buckets:[{communityId:'city',bodySiteId:'hollow',people:9,eventCount:3,firstAt:1,lastAt:3}]};
 const before=JSON.stringify(s),p=devouringCampaignProof(s);assert.equal(p.consumed,9);assert.equal(p.custody,0);assert.equal(p.destroyed,0);assert.equal(p.planetaryQualified,false);assert.equal(p.stage,'organism');assert.equal(JSON.stringify(s),before);
});
