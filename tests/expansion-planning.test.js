import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,getView,act} from '../src/engine.js';
import {createWaterServiceAgreement,createAccessAgreement} from '../src/governance.js';
import {anatomy} from './helpers/mobility-fixture.js';
const at=(s,id)=>s.sites.find(x=>x.id===id);
const plan=(s,key)=>getView(s).planning.plans.find(p=>p.key===key);
test('Saint Orison planner honors scoped water access without granting the wider Cities treaty',()=>{
 const s=createGame();s.discoveries.push('rooting','language','symbiosis');at(s,'hollow').biomass=1000;anatomy(s,'hollow',{cortex:1});
 Object.assign(at(s,'quarry'),{discovered:true,owned:true,biomass:100});at(s,'city').discovered=true;createWaterServiceAgreement(s,'hollow');
 const p=plan(s,'colonize:city');assert.equal(p.blocked,'');assert(p.requirements.find(r=>r.id==='treaty').met);assert.match(p.requirements.find(r=>r.id==='treaty').label,/Scoped water/);assert.equal(p.cost,80);assert.equal(act(s,'colonize',{siteId:'city'}).ok,true);
 s.campaign.act=3;at(s,'coast').discovered=true;assert.equal(plan(s,'colonize:coast').requirements.find(r=>r.id==='treaty').met,false);
});

import {fleetQuote,fleetAction,fleetVessels,fleetTick} from '../src/fleet.js';
import {mobileBody,near,run} from './helpers/mobility-fixture.js';
import {transactionMarkup,planningPanel} from '../src/planning-ui.js';
import {federationPlanKey} from '../src/planning-expansion.js';
const preparedFleet=mobileBody();
function ground(){
 const s=createGame();s.campaign.act=4;s.flags={encounter:true,echo:true,pactOffered:true};s.campaign.city.status='aided';s.actors.directorate.defeated=true;s.discoveries=['rooting','language','defense','delegation'];
 for(const id of ['hollow','marsh']){Object.assign(at(s,id),{owned:true,discovered:true,biomass:1000,reserve:80});anatomy(s,id,{heart:1,nursery:1,collector:2,cortex:1});}
 const d={id:'daughter-1',name:'Aster',siteId:'marsh',status:'independent',holdings:['marsh'],mandate:'expand',loyalty:80,contributed:0,project:null,decisions:0,discoveries:['rooting','language','defense','ecology','coordination','propagation'],grievance:0,secession:0,earned:0,spent:0,lost:0,history:[]};s.campaign.daughters.push(d);getView(s);return {s,d};
}
test('fleet construction lists actual role dependencies and quotes the exact local debit',()=>{
 const s=structuredClone(preparedFleet),before=structuredClone(s),v=getView(s),p=v.planning.plans.find(p=>p.key==='fleet-build:carrier');assert.deepEqual(s,before);assert.equal(p.blocked,'');assert.equal(p.cost,1000);assert.equal(p.attention,2);assert.equal(p.energy,v.fleet.roles.find(r=>r.role==='carrier').energy);assert(p.dependencies.includes('build:mobile_nursery'));assert.equal(p.navigation.section,'fleet-construction');
 const stock=at(s,'orbital').biomass,result=act(s,'fleet-build',{role:'carrier',siteId:'orbital'});assert.equal(result.ok,true,result.message);near(stock-at(s,'orbital').biomass,p.cost);assert.equal(s.fleet.jobs.at(-1).duration,p.duration);
 const missing=structuredClone(preparedFleet);missing.discoveries=[];const blocked=plan(missing,'fleet-build:brood');assert(blocked.requirements.filter(r=>r.category==='Knowledge'&&!r.met).length>1);assert(blocked.dependencies.includes('research:seedcraft'));
 assert.doesNotThrow(()=>fleetQuote(missing,'fleet-build',{siteId:'absent'}));
});
test('instant physical transfers quote exact amounts without inventing work or biomass expense',()=>{
 const s=structuredClone(preparedFleet),id=s.fleet.selectedVesselId,p=plan(s,`fleet-load:${id}`),source=at(s,'orbital').biomass,carried=s.late.ark.biomass;assert.equal(p.cost,0);assert.equal(p.duration,0);assert.equal(p.transferAmount,200);assert.equal(fleetQuote(s,'fleet-load',{vesselId:id,amount:200}).duration,0);
 assert.equal(act(s,'fleet-load',{vesselId:id,amount:200,reserve:0}).ok,true);near(source-at(s,'orbital').biomass,p.transferAmount);near(s.late.ark.biomass-carried,p.transferAmount);assert.match(transactionMarkup(p),/Biomass moved, not spent/);
 const returnPlan=plan(s,`fleet-unload:${id}`);assert.equal(returnPlan.sourceId,id);assert.equal(returnPlan.destinationId,'orbital');assert.equal(returnPlan.transferAmount,200);assert.equal(plan(s,`fleet-load-bulk:${id}`).transferAmount,getView(s).late.ark.loadAvailable);
});
test('regional investment quotes actual civic and player banks, the full corridor and work requirements',()=>{
 const s=createGame();s.campaign.act=4;s.campaign.city.status='aided';s.discoveries.push('symbiosis','continental');for(const site of s.sites)if(site.act!==5)site.discovered=true;Object.assign(at(s,'granary'),{owned:true,biomass:2000});anatomy(s,'granary',{heart:1,cortex:1,collector:1});for(const [id,b]of Object.entries(s.campaign.factions)){b.relation=60;b.biomass=2000;createAccessAgreement(s,id);}s.selectedSite='granary';
 const p=plan(s,'regional-development:granary_canals'),a=at(s,'granary').biomass,b=s.campaign.factions.cities.biomass;assert.equal(p.blocked,'');assert.equal(p.cost,180);assert.equal(p.shares[1].amount,120);assert.match(p.shares[1].sourceName,/treasury/);assert(p.requirements.some(r=>r.id==='corridor'));assert.equal(p.navigation.section,'regional-development');assert.equal(act(s,'regional-development-start',{id:'granary_canals',siteId:'granary'}).ok,true);near(a-at(s,'granary').biomass,p.shares[0].amount);near(b-s.campaign.factions.cities.biomass,p.shares[1].amount);
 s.selectedSite='metropolis';const corridor=plan(s,'regional-development:living_corridor');assert(corridor.dependencies.includes('research:continental'));
});
test('incoming federation aid names the daughter source and your actual destination, with separate proposal and acceptance',()=>{
 const {s,d}=ground(),v=getView(s),o=v.federation.options.find(o=>o.kind==='aid'&&o.direction==='in'),p=v.planning.plans.find(p=>p.key===federationPlanKey(o));assert.equal(p.sourceId,'marsh');assert.equal(p.sourceOwnerName,d.name);assert.equal(p.destinationId,'hollow');assert.equal(p.destinationOwnerName,'You');assert.equal(p.cost,0);assert.equal(p.proposalCost,0);assert.equal(p.shares[0].amount,80);assert.equal(p.shares[0].reserve,80);assert.equal(p.shares[0].ownerName,d.name);
 const stock=at(s,'marsh').biomass;let result=act(s,'federation-propose',{kind:'aid',daughterId:d.id,sourceId:'hollow',siteId:'marsh',direction:'in'});assert.equal(result.ok,true,result.message);near(at(s,'marsh').biomass,stock);const acceptedPlan=plan(s,`federation:${result.proposalId}`);assert.equal(acceptedPlan.cost,0);assert.equal(acceptedPlan.duration,p.duration);assert.equal(act(s,'federation-accept',{id:result.proposalId}).ok,true);near(stock-at(s,'marsh').biomass,acceptedPlan.shares[0].amount);assert.match(transactionMarkup(acceptedPlan),/Aster/);assert.match(transactionMarkup(acceptedPlan),/80 kg stays protected/);
});
test('shared security exposes each owner’s actual knowledge and nursery without pretending daughter research is yours',()=>{
 const {s,d}=ground(),v=getView(s),o=v.federation.options.find(o=>o.kind==='security'),p=v.planning.plans.find(p=>p.key===federationPlanKey(o));assert.equal(p.cost,80);assert.equal(p.energy,2);assert.equal(p.attention,1);assert(p.dependencies.includes('research:defense'));assert(p.dependencies.includes('build:nursery'));assert.equal(p.requirements.find(r=>r.id===`knowledge:${d.id}:defense`).navigation.key,null);
 d.discoveries=d.discoveries.filter(x=>x!=='defense');assert.equal(plan(s,p.key).requirements.find(r=>r.id===`knowledge:${d.id}:defense`).met,false);assert.match(planningPanel(s,getView(s),p.key),/data-section="federation-options"/);
});

test('co-located manifest quotes and brood deployment share action validation without moving stock during inspection',()=>{
 const s=structuredClone(preparedFleet),first=s.fleet.selectedVesselId;assert.equal(act(s,'fleet-build',{role:'brood',siteId:'orbital'}).ok,true);run(s,360);const brood=s.fleet.vessels.find(v=>v.role==='brood');assert.equal(act(s,'fleet-load',{vesselId:first,amount:800,reserve:0}).ok,true);
 const before=structuredClone(s),p=plan(s,`fleet-transfer:${first}:${brood.id}:biomass`);assert.deepEqual(s,before);assert.equal(p.transferAmount,200);assert.equal(p.cost,0);assert.equal(p.duration,0);assert.equal(p.destinationId,brood.id);const opening=s.late.ark.biomass;assert.equal(act(s,'fleet-transfer',{vesselId:first,targetVesselId:brood.id,kind:'biomass',amount:200,reserve:500}).ok,true);near(opening-s.late.ark.biomass,p.transferAmount);near(brood.body.biomass,200);
 assert.equal(act(s,'fleet-select',{vesselId:brood.id}).ok,true);assert.equal(act(s,'fleet-load',{vesselId:brood.id,amount:400,reserve:0}).ok,true);assert.equal(act(s,'land-permission',{siteId:'orbital',purpose:'infrastructure'}).ok,true);const quote=plan(s,`fleet-brood-deploy:${brood.id}`),stock=brood.body.biomass,count=at(s,'orbital').organs.mobile_nursery;assert.equal(quote.cost,240);assert.equal(quote.duration,0);assert.equal(quote.blocked,'');assert.equal(act(s,'fleet-brood-deploy',{vesselId:brood.id}).ok,true);near(stock-brood.body.biomass,quote.cost);assert.equal(at(s,'orbital').organs.mobile_nursery,count+1);
});

import {federationPortConsent} from '../src/federation-voyages.js';
const voyageApi={fleetAction,fleetQuote,fleetVessels,fleetPortConsent:federationPortConsent};
function jointPrepared() {
  const s=createGame();s.campaign.act=4;s.flags={encounter:true,echo:true,pactOffered:true};s.campaign.city.status='aided';s.actors.directorate.defeated=true;
  s.discoveries=['rooting','language','defense','delegation','mobility','closed_ecologies','ark_design','void_adaptation','stellar_navigation'];
  for(const id of ['hollow','quarry','reservoir']){Object.assign(at(s,id),{owned:true,discovered:true,biomass:6000,reserve:80});anatomy(s,id,{heart:1,collector:3,cortex:1,...(id==='hollow'?{}:{mobile_nursery:1,conduit:3})});}
  at(s,'ridge').discovered=true;
  const d={id:'daughter-1',name:'Aster',siteId:'reservoir',status:'independent',holdings:['reservoir'],mandate:'expand',loyalty:80,contributed:0,project:null,decisions:0,discoveries:[...s.discoveries,'ecology','coordination','propagation'],grievance:0,secession:0,earned:0,spent:0,lost:0,history:[]};s.campaign.daughters.push(d);
  const p=act(s,'fleet-build',{role:'carrier',siteId:'quarry',reserve:80});assert.equal(p.ok,true,p.message);
  const q=fleetAction(s,'fleet-build',{actorId:d.id,role:'ark',siteId:'reservoir',reserve:80},voyageApi);assert.equal(q.ok,true,q.message);
  // The independently tested fleet core has already paid both hulls. This
  // fixture completes their ordinary local work without advancing unrelated AI.
  s.elapsed+=420;const rates=Object.fromEntries(s.fleet.jobs.map(j=>[j.id,{rate:1}]));fleetTick(s,{siteRates:{quarry:{service:1},reservoir:{service:1}},fleetRates:rates},420,voyageApi);
  const pv=fleetVessels(s).find(v=>v.id===p.vesselId),dv=fleetVessels(s).find(v=>v.id===q.vesselId);assert.ok(pv.body.built&&dv.body.built);
  for(const [id,actor]of [[pv.id,'player'],[dv.id,d.id]]){const r=fleetAction(s,'fleet-load',{actorId:actor,vesselId:id,amount:900,reserve:80},voyageApi);assert.equal(r.ok,true,r.message);}
  act(s,'fleet-select',{vesselId:'vessel-1'});getView(s);return {s,d,pv,dv};
}

test('joint expedition quotes come from the shared passage helper and name both real owner-held budgets',()=>{
 const {s,d,pv,dv}=jointPrepared(),before=structuredClone(s),v=getView(s),o=v.federation.voyages.options.find(o=>o.targetId==='ridge'),p=v.planning.plans.find(p=>p.key.startsWith('federation-voyage:'));assert.deepEqual(s,before);assert(o.quote,'requires the shared federation voyage quote contract');assert(p);assert.equal(p.shares.length,2);assert.equal(p.cost,100);assert.equal(p.duration,90);assert.equal(p.shares[0].vesselId,pv.id);assert.equal(p.shares[1].vesselId,dv.id);assert.equal(p.shares[1].ownerName,d.name);assert.equal(p.shares[0].required,o.quote.playerNeed);assert.equal(p.shares[1].required,o.quote.daughterNeed);
 const result=act(s,'federation-voyage-propose',{daughterId:d.id,playerVesselId:pv.id,daughterVesselId:dv.id,targetId:'ridge'});assert.equal(result.ok,true,result.message);const offered=plan(s,`federation-voyage:${result.proposalId}`),a=pv.body.biomass,b=dv.body.biomass;assert.equal(act(s,'federation-voyage-accept',{id:result.proposalId}).ok,true);near(a-pv.body.biomass,offered.shares[0].passage);near(b-dv.body.biomass,offered.shares[1].passage);assert.equal(offered.proposalCost,0);assert.match(transactionMarkup(offered),/landing\/gift/);
});
