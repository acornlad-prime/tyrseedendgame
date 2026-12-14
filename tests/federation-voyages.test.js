import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, getView, restoreGame } from '../src/engine.js';
import { fleetAction, fleetQuote, fleetVessels, fleetTick, loseVessel } from '../src/fleet.js';
import { reconcileLots } from '../src/fleet-state.js';
import { federationVoyagesAction, federationVoyagesTick, federationPortConsent, federationVoyagesView, restoreFederationVoyages, federationFleetAmbition, federationVoyageQuote } from '../src/federation-voyages.js';
import { anatomy,site,run,near } from './helpers/governance-fixture.js';
const api={fleetAction,fleetQuote,fleetVessels,fleetPortConsent:federationPortConsent};
function fixture() {
  const s=createGame();s.campaign.act=4;s.flags={encounter:true,echo:true,pactOffered:true};s.campaign.city.status='aided';s.actors.directorate.defeated=true;
  s.discoveries=['rooting','language','defense','delegation','mobility','closed_ecologies','ark_design','void_adaptation','stellar_navigation'];
  for(const id of ['hollow','quarry','reservoir']){Object.assign(site(s,id),{owned:true,discovered:true,biomass:6000,reserve:80});anatomy(s,id,{heart:1,collector:3,cortex:1,...(id==='hollow'?{}:{mobile_nursery:1,conduit:3})});}
  site(s,'ridge').discovered=true;
  const d={id:'daughter-1',name:'Aster',siteId:'reservoir',status:'independent',holdings:['reservoir'],mandate:'expand',loyalty:80,contributed:0,project:null,decisions:0,discoveries:[...s.discoveries,'ecology','coordination','propagation'],grievance:0,secession:0,earned:0,spent:0,lost:0,history:[]};s.campaign.daughters.push(d);
  const p=act(s,'fleet-build',{role:'carrier',siteId:'quarry',reserve:80});assert.equal(p.ok,true,p.message);
  const q=fleetAction(s,'fleet-build',{actorId:d.id,role:'ark',siteId:'reservoir',reserve:80},api);assert.equal(q.ok,true,q.message);
  // The independently tested fleet core has already paid both hulls. This
  // fixture completes their ordinary local work without advancing unrelated AI.
  s.elapsed+=420;const rates=Object.fromEntries(s.fleet.jobs.map(j=>[j.id,{rate:1}]));fleetTick(s,{siteRates:{quarry:{service:1},reservoir:{service:1}},fleetRates:rates},420,api);
  const pv=fleetVessels(s).find(v=>v.id===p.vesselId),dv=fleetVessels(s).find(v=>v.id===q.vesselId);assert.ok(pv.body.built&&dv.body.built);
  for(const [id,actor]of [[pv.id,'player'],[dv.id,d.id]]){const r=fleetAction(s,'fleet-load',{actorId:actor,vesselId:id,amount:900,reserve:80},api);assert.equal(r.ok,true,r.message);}
  act(s,'fleet-select',{vesselId:'vessel-1'});getView(s);return {s,d,pv,dv};
}
function proposal(s,pv,dv) {const result=act(s,'federation-voyage-propose',{daughterId:'daughter-1',playerVesselId:pv.id,daughterVesselId:dv.id,targetId:'ridge'});assert.equal(result.ok,true,result.message);return s.federation.voyages.find(r=>r.id===result.proposalId);}
const roundtrip=s=>assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);

test('joint expedition pays two separate passages, founds her body, and physically delivers the promised gift',()=>{
  const {s,d,pv,dv}=fixture(),r=proposal(s,pv,dv),playerOpening=pv.body.biomass,daughterOpening=dv.body.biomass;
  const result=act(s,'federation-voyage-accept',{id:r.id});assert.equal(result.ok,true,result.message);near(pv.body.biomass,playerOpening-100);near(dv.body.biomass,daughterOpening-180);assert.equal(r.paid.delivered,0);assert.equal(site(s,'ridge').owned,false);roundtrip(s);
  const selected=s.fleet.selectedVesselId;run(s,91);assert.equal(r.status,'completed',r.reason);assert.equal(r.paid.foundation,200);assert.equal(r.paid.delivered,80);assert.ok(d.holdings.includes('ridge'));assert.equal(getView(s).governance.sites.find(x=>x.id==='ridge').controllerId,d.id);assert.equal(pv.ownerId,'player');assert.equal(pv.controllerId,'player');assert.equal(dv.ownerId,d.id);assert.equal(dv.controllerId,d.id);assert.equal(s.fleet.selectedVesselId,selected);roundtrip(s);
});

test('joint terms refuse unsafe daughter contribution and never borrow the inspected vessel',()=>{
  const {s,d,pv,dv}=fixture();dv.body.biomass=300;reconcileLots(dv);const before=JSON.stringify(s);const result=act(s,'federation-voyage-propose',{daughterId:d.id,playerVesselId:pv.id,daughterVesselId:dv.id,targetId:'ridge'});assert.equal(result.ok,false);assert.match(result.message,/Load|retains/);assert.equal(JSON.stringify(s),before);
  dv.body.biomass=900;reconcileLots(dv);const r=proposal(s,pv,dv);d.grievance=50;assert.equal(act(s,'federation-voyage-accept',{id:r.id}).ok,false);assert.equal(pv.body.voyage,null);assert.equal(dv.body.voyage,null);
});

test('withdrawal uses each actual travelled route and leaves both titles unchanged',()=>{
  const {s,d,pv,dv}=fixture(),r=proposal(s,pv,dv);assert.equal(act(s,'federation-voyage-accept',{id:r.id}).ok,true);run(s,10);const before=[pv.body.voyage.progress,dv.body.voyage.progress];assert.equal(act(s,'federation-voyage-withdraw',{id:r.id}).ok,true);assert.equal(pv.body.voyage.to,'quarry');assert.equal(dv.body.voyage.to,'reservoir');near(pv.body.voyage.duration,before[0]);near(dv.body.voyage.duration,before[1]);run(s,11);assert.equal(r.status,'cancelled');assert.equal(site(s,'ridge').owned,false);assert.equal(r.paid.delivered,0);assert.equal(dv.controllerId,d.id);roundtrip(s);
});

test('scoped fleet donation cannot authorize remote loading, extra unloads, or a different vessel',()=>{
  const {s,pv,dv}=fixture(),r=proposal(s,pv,dv);assert.equal(act(s,'federation-voyage-accept',{id:r.id}).ok,true);run(s,91);assert.equal(r.status,'completed',r.reason);
  assert.equal(federationPortConsent(s,'player','ridge','load',80,pv.id),false);assert.equal(federationPortConsent(s,'player','ridge','unload',1,pv.id),false);assert.equal(federationPortConsent(s,'player','ridge','unload',80,dv.id),false);
  const view=federationVoyagesView(s,api);assert.equal(view.records[0].paid.delivered,80);const raw=structuredClone(s.federation.voyages);raw[0].paid.delivered=160;assert.throws(()=>restoreFederationVoyages(raw,s,s.federation.serial));
});


test('an independent expansion-minded daughter commissions her own replacement ark with her own paid capital',()=>{
  const {s,d,dv}=fixture();loseVessel(s,dv,{});const source=site(s,'reservoir'),opening=source.biomass,selected=s.fleet.selectedVesselId;
  const result=federationFleetAmbition(s,d,getView(s),api);assert.match(result,/paid for my own/);near(source.biomass,opening-2200);
  const job=s.fleet.jobs.find(j=>j.actorId===d.id);assert.ok(job);const replacement=fleetVessels(s,d.id).find(v=>v.id===job.vesselId);assert.equal(replacement.ownerId,d.id);assert.equal(replacement.controllerId,d.id);assert.equal(replacement.body.built,false);assert.equal(s.fleet.selectedVesselId,selected);assert.ok(source.biomass>=source.reserve+500);
  assert.equal(federationFleetAmbition(s,d,getView(s),api),'');assert.equal(s.fleet.jobs.filter(j=>j.actorId===d.id).length,1);roundtrip(s);
});

test('a claimed landing during travel causes physical withdrawal before any appropriation',()=>{
  const {s,d,pv,dv}=fixture(),r=proposal(s,pv,dv);assert.equal(act(s,'federation-voyage-accept',{id:r.id}).ok,true);run(s,7);
  site(s,'ridge').owner='renewal';run(s,.25);assert.equal(r.status,'returning');assert.equal(site(s,'ridge').owned,false);assert.equal(r.paid.foundation,0);assert.equal(r.paid.delivered,0);assert.equal(pv.body.voyage.to,'quarry');assert.equal(dv.body.voyage.to,'reservoir');assert.equal(dv.ownerId,d.id);
});

test('the shared planner quote names both vessels, real passage costs, provisions, contributions and protected reserves',()=>{
  const {s,d,pv,dv}=fixture(),terms={daughterId:d.id,playerVesselId:pv.id,daughterVesselId:dv.id,targetId:'ridge'},before=JSON.stringify(s),q=federationVoyageQuote(s,terms,api);
  assert.equal(q.reason,'');assert.equal(q.shares.length,2);assert.equal(q.shares[0].sourceId,'quarry');assert.equal(q.shares[1].sourceId,'reservoir');
  for(const [i,contribution]of [80,200].entries()){const c=q.shares[i];near(c.amount,c.passage+c.duration*c.upkeep+contribution);near(c.required,c.amount+80);near(c.shortfall,0);assert.equal(c.contribution,contribution);}
  near(q.shares[0].passage,100);near(q.shares[1].passage,180);assert.equal(JSON.stringify(s),before);const option=federationVoyagesView(s,api).options.find(x=>x.playerVesselId===pv.id&&x.daughterVesselId===dv.id&&x.targetId==='ridge');assert.deepEqual(option.quote,q);
});
