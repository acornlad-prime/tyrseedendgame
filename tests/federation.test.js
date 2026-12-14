import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, getView, restoreGame } from '../src/engine.js';
import { createAccessAgreement } from '../src/governance.js';
import { federationAction, federationTick, federationFreight, federationRoute, federationEffects, restoreFederation, federationWork, federationWorkReason } from '../src/federation.js';
import { configurationsView } from '../src/configurations.js';
import { federationPanel } from '../src/federation-ui.js';
import { anatomy, site, run, near } from './helpers/governance-fixture.js';

function fixture() {
  const s=createGame();s.campaign.act=4;s.flags={encounter:true,echo:true,pactOffered:true};s.campaign.city.status='aided';s.actors.directorate.defeated=true;
  s.discoveries=['rooting','language','defense','delegation'];
  for(const id of ['hollow','marsh']){Object.assign(site(s,id),{owned:true,discovered:true,biomass:1000,reserve:80});anatomy(s,id,{heart:1,nursery:1,collector:2,cortex:1});}
  const d={id:'daughter-1',name:'Aster',siteId:'marsh',status:'independent',holdings:['marsh'],mandate:'expand',loyalty:80,contributed:0,project:null,decisions:0,discoveries:['rooting','language','defense','ecology','coordination','propagation'],grievance:0,secession:0,earned:0,spent:0,lost:0,history:[]};
  s.campaign.daughters.push(d);getView(s);return {s,d};
}
const propose=(s,kind,extra={})=>{const r=act(s,'federation-propose',{kind,daughterId:'daughter-1',sourceId:'hollow',siteId:'marsh',...extra});assert.equal(r.ok,true,r.message);return s.federation.records.find(x=>x.id===r.proposalId);};
const accept=(s,r)=>{const result=act(s,'federation-accept',{id:r.id});assert.equal(result.ok,true,result.message);};
const copy=s=>structuredClone(s);

test('aid escrows its donor share locally, uses shared capacity, and delivers only actual transported material',()=>{
  const {s,d}=fixture(),r=propose(s,'aid'),before=site(s,'hollow').biomass,recipient=site(s,'marsh').biomass;
  accept(s,r);near(site(s,'hollow').biomass,before-80);near(site(s,'marsh').biomass,recipient);assert.deepEqual(r.contributions[0].path,['hollow','marsh']);
  const blocked=new Map([['hollow:marsh',0]]);assert.deepEqual(federationFreight(s,blocked,()=>.8,{hollow:{maintenanceFactor:1},marsh:{maintenanceFactor:1}}),[]);
  run(s,10);assert.equal(r.status,'funding');assert.ok(r.contributions[0].stock[0]>0);assert.equal(d.id,'daughter-1');
  assert.deepEqual(restoreGame(copy(s)),s);
  run(s,130);assert.equal(r.status,'completed');near(r.contributions[0].delivered,80);assert.equal(d.status,'independent');assert.deepEqual(d.holdings,['marsh']);
  assert.deepEqual(restoreGame(copy(s)),s);
});

test('daughter refusal protects reserve and commands; duplicate acceptance cannot double-charge',()=>{
  const {s,d}=fixture();site(s,'marsh').biomass=130;const r=propose(s,'aid',{direction:'in'}),a=site(s,'marsh').biomass;
  assert.equal(act(s,'federation-accept',{id:r.id}).ok,false);near(site(s,'marsh').biomass,a);assert.match(act(s,'federation-accept',{id:r.id}).message,/survival/);
  site(s,'marsh').biomass=300;accept(s,r);const paid=copy(s);assert.equal(act(s,'federation-accept',{id:r.id}).ok,false);assert.deepEqual(s,paid);
  assert.equal(act(s,'federation-propose',{actorId:d.id,kind:'security'}).ok,false);
  d.grievance=50;run(s,.25);assert.equal(r.status,'returning');run(s,.25);assert.equal(r.status,'cancelled');assert.ok(r.contributions[0].refunded>0);
});

test('funded cancellation returns material hop by hop and never refunds a remote packet directly',()=>{
  const {s}=fixture();Object.assign(site(s,'reservoir'),{owned:true,discovered:true,biomass:1000,reserve:80});anatomy(s,'reservoir',{heart:1,collector:2});
  const r=propose(s,'aid',{sourceId:'reservoir'});accept(s,r);run(s,15);const away=r.contributions[0].stock.at(-1);assert.ok(away>0);
  const before=site(s,'reservoir').biomass;assert.equal(act(s,'federation-cancel',{id:r.id}).ok,true);near(site(s,'reservoir').biomass,before);
  run(s,.25);assert.ok(r.contributions[0].stock.at(-1)>0,'remote material stays remote until returned');assert.ok(r.contributions[0].refunded<80);
  run(s,30);assert.equal(r.status,'cancelled');near(r.contributions[0].refunded,80);assert.deepEqual(restoreGame(copy(s)),s);
});

test('shared security grows two paid owner-retained wardens at their actual nurseries',()=>{
  const {s,d}=fixture(),r=propose(s,'security');accept(s,r);assert.equal(s.forces.groups.length,0);run(s,47);
  assert.equal(r.status,'completed');assert.equal(r.groupIds.length,2);const groups=r.groupIds.map(id=>s.forces.groups.find(g=>g.id===id));
  assert.deepEqual(groups.map(g=>g.actorId),['player',d.id]);assert.deepEqual(groups.map(g=>g.location.siteId),['hollow','marsh']);assert.ok(groups.every(g=>g.capital[0]===70));assert.equal(r.capital,160);
  assert.deepEqual(restoreGame(copy(s)),s);
});

test('joint expansion ships a real share then creates paid daughter anatomy without central ownership',()=>{
  const {s,d}=fixture();site(s,'reservoir').discovered=true;const r=propose(s,'expedition',{targetId:'reservoir'});accept(s,r);
  run(s,10);assert.equal(site(s,'reservoir').owned,false);assert.equal(r.progress,0);run(s,230);
  assert.equal(r.status,'completed');assert.ok(d.holdings.includes('reservoir'));assert.equal(site(s,'reservoir').organCosts.heart[0],100);assert.equal(site(s,'reservoir').organCosts.feeder[0],18);assert.equal(site(s,'reservoir').organCosts.collector[0],28);
  assert.equal(getView(s).governance.sites.find(x=>x.id==='reservoir').controllerId,d.id);assert.deepEqual(restoreGame(copy(s)),s);
});

test('hybrid grid needs independent civic and daughter consent, paid shares, local work, and upkeep',()=>{
  const {s,d}=fixture();const m=site(s,'marsh');m.owner='cities';m.population=100000;m.industry=.5;s.campaign.factions.cities.relation=40;s.campaign.factions.cities.biomass=400;
  let result=act(s,'federation-propose',{kind:'hybrid',daughterId:d.id,sourceId:'hollow',siteId:'marsh'});assert.equal(result.ok,false);assert.match(result.message,/civic/i);
  createAccessAgreement(s,'cities');d.grievance=45;result=act(s,'federation-propose',{kind:'hybrid',daughterId:d.id,sourceId:'hollow',siteId:'marsh'});assert.equal(result.ok,false);d.grievance=0;
  const r=propose(s,'hybrid'),civicBefore=s.campaign.factions.cities.biomass;accept(s,r);near(s.campaign.factions.cities.biomass,civicBefore-80);run(s,225);
  assert.equal(r.status,'active');assert.equal(r.capital,240);assert.equal(m.owner,'cities');assert.equal(d.holdings[0],'marsh');assert.equal(federationEffects(s,m).supply,6);assert.ok(r.uptime>0);
  run(s,125);
  const hooks={regionalDevelopmentView:()=>({reciprocalProjects:[{id:'regional-other',qualified:true,siteId:'coast',path:['coast'],partnerId:'cities',kind:'civic_catchments',paid:{player:80,institution:80},serviceSeconds:120}]})};
  const supplied={siteRates:{marsh:{service:1},coast:{service:1}}};
  assert.equal(configurationsView(s,hooks,supplied).partnership.qualified,true,'maintained three-party work contributes its actual capital and independent region');
  d.grievance=50;assert.equal(configurationsView(s,hooks,supplied).partnership.qualified,false,'daughter withdrawal removes hybrid evidence');d.grievance=0;
  s.campaign.factions.cities.treaty=false;assert.equal(configurationsView(s,hooks,supplied).partnership.qualified,false,'civic consent remains independently required');
  run(s,.25);assert.equal(federationEffects(s,m).supply,0);assert.equal(m.owner,'cities');assert.equal(d.status,'independent');
});

test('recurring plans are owned by independent daughters and change as reserves and threats change',()=>{
  const {s,d}=fixture();const f={siteRates:{hollow:{maintenanceFactor:1},marsh:{maintenanceFactor:1}}};
  site(s,'marsh').biomass=100;for(let i=0;i<3;i++)federationTick(s,f,30);assert.equal(s.federation.plans[d.id].goal,'aid');assert.equal(s.federation.records[0].status,'offered');
  act(s,'federation-decline',{id:s.federation.records[0].id});site(s,'marsh').biomass=1000;site(s,'reservoir').discovered=true;for(let i=0;i<3;i++)federationTick(s,f,30);
  assert.equal(s.federation.plans[d.id].goal,'expedition');assert.equal(s.federation.records.at(-1).kind,'expedition');assert.equal(d.status,'independent');
});

test('save validation rejects forged shares, routes and unpaid completed assets; legacy adds empty state',()=>{
  const {s}=fixture(),r=propose(s,'security');accept(s,r);const broken=copy(s.federation);broken.records[0].contributions[0].amount=0;assert.throws(()=>restoreFederation(broken,s));
  const forged=copy(s.federation);forged.records[0].capital=100000;assert.throws(()=>restoreFederation(forged,s));assert.deepEqual(restoreFederation(undefined,s,true).records,[]);
  const ui=federationPanel(s,getView(s));assert.match(ui,/Return unused contributions/);assert.match(ui,/data-federation-payload/);assert.match(ui,/ships and decisions/);
});


test('a paid reciprocal route has local footprints and exports only bounded actual surplus',()=>{
  const {s,d}=fixture(),r=propose(s,'trade');accept(s,r);assert.ok(getView(s).anatomy.reservations.some(x=>x.id===r.id));run(s,92);assert.equal(r.status,'active');assert.equal(federationEffects(s,'hollow').transport,2);
  site(s,'hollow').biomass=100;site(s,'marsh').biomass=1000;d.project=null;run(s,70);
  const aid=s.federation.records.find(x=>x.parentId===r.id);assert.ok(aid);assert.equal(aid.direction,'in');assert.equal(aid.contributions[0].amount,20);assert.equal(aid.status,'completed');near(aid.contributions[0].delivered,20);assert.ok(site(s,'marsh').biomass>=80);assert.equal(d.status,'independent');assert.deepEqual(restoreGame(copy(s)),s);
});

test('a shared build waits for her earlier paid work and uses her own remaining attention',()=>{
  const {s,d}=fixture(),r=propose(s,'security');d.project={kind:'build',target:'collector',siteId:'marsh',cost:35,duration:100,progress:0};assert.match(act(s,'federation-accept',{id:r.id}).message,/already-paid/);assert.equal(r.status,'offered');
  const gift=propose(s,'aid');accept(s,gift);assert.equal(gift.status,'funding','receiving aid does not confiscate her time or stop existing repairs');
  d.project=null;accept(s,r);run(s,.25);const job=federationWork(s).find(j=>j.actorId===d.id);assert.ok(job);assert.equal(job.attention,0);assert.equal(job.ownerAttention,1);
  site(s,'marsh').organs.cortex=0;d.project={kind:'build',target:'collector',siteId:'marsh',cost:35,duration:100,progress:0};assert.match(federationWorkReason(s,job),/own attention/);
});

test('aid can reach an injured recipient, while a donor protects all of her other bodies',()=>{
  const {s,d}=fixture();site(s,'marsh').health=.5;const aid=propose(s,'aid');accept(s,aid);assert.equal(aid.status,'funding');
  site(s,'marsh').health=1;Object.assign(site(s,'reservoir'),{owned:true,discovered:true,biomass:40,reserve:80});anatomy(s,'reservoir',{heart:1,collector:2});d.holdings.push('reservoir');
  const give=propose(s,'aid',{direction:'in'});const before=site(s,'marsh').biomass,result=act(s,'federation-accept',{id:give.id});assert.equal(result.ok,false);assert.match(result.message,/another of her own bodies/);near(site(s,'marsh').biomass,before);
});
