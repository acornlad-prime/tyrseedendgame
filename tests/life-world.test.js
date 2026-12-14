import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { createAccessAgreement } from '../src/governance.js';
import { createLifeWorld, initializeLifeWorld, lifeWorldAction, lifeWorldTick, lifeWorldEffects, lifeWorldView, lifeWorldWork, restoreLifeWorld } from '../src/life-world.js';
import { LIFE_AMBITIONS, LIFE_DISCOVERIES, LIFE_CAPABILITIES, LIFE_ORIGINS } from '../src/life-world-content.js';
import { lifeWorldPanel } from '../src/life-world-ui.js';
const at = (s, id = s.selectedSite) => s.sites.find(x => x.id === id);
const api = { note() {}, projectReason(s, cost, site) { return site.biomass < cost ? 'Insufficient local material.' : ''; } };
function fresh(id = 'hollow') { const s = createGame(id); s.lifeWorld = createLifeWorld(s); assert.equal(initializeLifeWorld(s).ok, true); return s; }
function equip(s, id = s.selectedSite, amount = 4000) { const site = at(s,id); site.owned = true; site.discovered = true; site.biomass = amount; site.organs.cortex = 1; site.organs.senses = 1; site.organs.deepcortex = 1; site.health = 1; return site; }
function command(s, action, p = {}) { const r = lifeWorldAction(s, action, p, api); assert.equal(r.ok, true, `${action} ${p.id || ''}: ${r.message}`); return r; }
function advance(s, seconds, rate = 1) { for (let t = 0; t < seconds; t++) { s.elapsed++; const lifeWorldRates = Object.fromEntries(lifeWorldWork(s).map(j => [j.id,{rate,reason:rate ? '' : 'Waiting for attention'}])); lifeWorldTick(s,{lifeWorldRates},1,api); } }
function research(s,id,siteId=s.selectedSite) { command(s,'life-world-research',{id,siteId}); advance(s,LIFE_DISCOVERIES.find(d => d.id === id).duration); assert.ok(s.lifeWorld.discoveries.some(d => d.id === id)); }
function known(s,id) { const d = LIFE_DISCOVERIES.find(x => x.id === id); const site = equip(s); s.campaign.act = 5; s.discoveries = [...new Set([...s.discoveries, ...(d.requires || [])])]; research(s,id,site.id); }
function mature() { const s = fresh(); s.campaign.act = 5; equip(s); equip(s,'marsh'); at(s,'marsh').organs.heart = 1; for (const site of s.sites) if (site.owner) site.discovered = true; return s; }
function native(s) { return restoreLifeWorld(structuredClone(s.lifeWorld),s,false); }

test('content inventory has two bounded three-stage ambitions per human faction and nine real discoveries', () => {
  assert.equal(LIFE_AMBITIONS.length,8); for (const id of ['directorate','cities','combine','renewal']) assert.equal(LIFE_AMBITIONS.filter(d => d.actorId === id).length,2);
  for (const d of LIFE_AMBITIONS) { assert.equal(d.stages.length,3); for (const stage of d.stages) { assert.ok(stage.cost > 0 && stage.duration > 0); assert.ok(Object.keys(stage.effect).length > 0); } }
  assert.equal(LIFE_DISCOVERIES.length,9); for (const category of ['REMEMBER','STUDY','INVENT']) assert.equal(LIFE_DISCOVERIES.filter(d => d.category === category).length,3);
  assert.equal(new Set(LIFE_DISCOVERIES.map(d => d.capability)).size,9);
  assert.match(LIFE_ORIGINS.marsh.habitat,/Marine/); assert.match(LIFE_ORIGINS.quarry.habitat,/Industrial/); assert.match(LIFE_ORIGINS.reservoir.habitat,/Inhabited/);
});

test('three new-life profiles alter actual local power without moving existing reserves, bodies, or people', () => {
  const marsh=fresh('marsh'),quarry=fresh('quarry'),rural=fresh('reservoir');
  assert.equal(at(marsh).biomass,18); assert.equal(at(quarry).biomass,36); assert.equal(at(rural).biomass,9);
  assert.equal(lifeWorldEffects(marsh,'marsh').supply,1.25); marsh.elapsed=45; assert.equal(lifeWorldEffects(marsh,'marsh').supply,-1.25);
  assert.equal(lifeWorldEffects(quarry,'quarry').supply,1); quarry.elapsed=120; assert.equal(lifeWorldEffects(quarry,'quarry').supply,0);
  assert.equal(lifeWorldEffects(rural,'reservoir').supply,-.75); assert.equal(at(rural,'city').population,18000);
  assert.equal(lifeWorldEffects(marsh,'hollow').supply,0);
  for (const s of [marsh,quarry,rural]) { assert.equal(s.sites.filter(x=>x.owned).length,1); assert.equal(initializeLifeWorld(s).ok,false); }
});

test('legacy migration does not impose new birth conditions or invent achievements', () => {
  const s=fresh('reservoir'); s.elapsed=900; const m=restoreLifeWorld(undefined,s,true); s.lifeWorld=m;
  assert.equal(m.origin.initialized,false); assert.equal(lifeWorldEffects(s,'reservoir').supply,0); assert.equal(m.discoveries.length,0); assert.equal(m.assets.length,0);
  assert.throws(()=>restoreLifeWorld(undefined,s,false),/malformed/);
});

test('coastal opening is paid once and stable lung removes the tide only after completion', () => {
  const s=fresh('marsh'), site=at(s); site.biomass=50;
  command(s,'life-world-origin',{id:'origin_sealed'}); assert.equal(site.biomass,22); assert.equal(s.stats.spent,28); assert.equal(lifeWorldEffects(s,site).supply,1.25);
  assert.equal(lifeWorldAction(s,'life-world-origin',{id:'origin_tidal'},api).ok,false);
  advance(s,28); s.elapsed=50; assert.equal(lifeWorldEffects(s,site).supply,1.5); assert.equal(s.lifeWorld.assets.length,1); assert.deepEqual(native(s),s.lifeWorld);
});

test('industrial salvage conserves actual feedstock and cannot repeat after its finite paid choice', () => {
  const s=fresh('quarry'), site=at(s), stock=site.feedstock, material=site.biomass;
  command(s,'life-world-origin',{id:'origin_salvage'}); advance(s,35);
  assert.equal(site.feedstock,stock-120); assert.equal(site.biomass,material-12+120); assert.equal(s.stats.gathered,120); assert.equal(s.totalGathered,120);
  assert.equal(lifeWorldAction(s,'life-world-origin',{id:'origin_salvage'},api).ok,false); assert.deepEqual(native(s),s.lifeWorld);
});

test('rural pressure choices have distinct paid political and ecological consequences', () => {
  const returned=fresh('reservoir'), diverted=fresh('reservoir'); at(returned).biomass=50;at(diverted).biomass=50;
  command(returned,'life-world-origin',{id:'origin_return'}); command(diverted,'life-world-origin',{id:'origin_divert'}); advance(returned,28);advance(diverted,28);
  assert.equal(lifeWorldEffects(returned,at(returned)).supply,-.75); assert.equal(lifeWorldEffects(returned,at(returned)).regen,.55);
  assert.equal(lifeWorldEffects(diverted,at(diverted)).supply,1.75); assert.equal(returned.campaign.factions.cities.relation,7); assert.equal(diverted.campaign.factions.cities.relation,-8);
});

test('cancelled work returns only its unspent share to its exact source and releases an unbuilt origin choice', () => {
  const s=fresh('marsh'); at(s).biomass=100;command(s,'life-world-origin',{id:'origin_tidal'}); advance(s,11); const j=s.lifeWorld.jobs[0];
  command(s,'life-world-cancel',{id:j.id}); assert.equal(j.refund,9); assert.equal(at(s).biomass,91); assert.equal(s.lifeWorld.origin.choice,null);assert.equal(s.stats.lost,9);
  command(s,'life-world-origin',{id:'origin_sealed'});advance(s,28);assert.deepEqual(native(s),s.lifeWorld);
});

test('factions pay all three stages from existing banks without a player action', () => {
  const s=mature(), bank=s.campaign.factions.directorate; for(const f of Object.values(s.campaign.factions)) f.biomass=10000;
  const start=bank.biomass; advance(s,1600);
  for (const d of LIFE_AMBITIONS) { const p=s.lifeWorld.ambitions[d.id];assert.equal(p.stage,3,d.id);assert.equal(p.receipts.length,3);assert.ok(p.receipts.every(r=>r.playerPaid===0));assert.equal(p.status,'active'); }
  const p=s.lifeWorld.ambitions.continuity_refuges, other=s.lifeWorld.ambitions.distributed_sky;
  assert.ok(bank.biomass<start-910);assert.ok(bank.spent>=p.receipts.concat(other.receipts).reduce((n,r)=>n+r.institutionPaid,0));
  assert.equal(lifeWorldEffects(s,'plateau').defense,4); assert.deepEqual(native(s),s.lifeWorld);
});

test('unfunded institutions cannot fabricate stages or use the player bank', () => {
  const s=mature();for (const f of Object.values(s.campaign.factions)) f.biomass=0; const before=at(s).biomass;advance(s,500);
  for(const p of Object.values(s.lifeWorld.ambitions)) assert.equal(p.receipts.length,0);assert.equal(at(s).biomass,before);
});

test('ownership loss removes civic benefits rather than transferring assets or refunding paid capital', () => {
  const s=mature();for(const f of Object.values(s.campaign.factions))f.biomass=10000;advance(s,1600);
  const bank=s.campaign.factions.directorate,p=s.lifeWorld.ambitions.continuity_refuges,reserve=bank.biomass;at(s,'plateau').owner=null;
  assert.equal(lifeWorldEffects(s,'plateau').defense,0);advance(s,1);assert.equal(p.status,'lost');assert.equal(bank.lost,400);assert.ok(bank.biomass<=reserve);assert.deepEqual(native(s),s.lifeWorld);
});

test('research is paid locally, pauses without forecast allocation, and unlocks a separately paid capability', () => {
  const s=fresh();equip(s);const before=at(s).biomass;command(s,'life-world-research',{id:'osmotic_memory'});assert.equal(at(s).biomass,before-75);
  advance(s,80,0);assert.equal(s.lifeWorld.jobs[0].progress,0);assert.equal(s.lifeWorld.discoveries.length,0);advance(s,65);assert.equal(s.lifeWorld.discoveries.length,1);assert.equal(s.lifeWorld.assets.length,0);
  assert.equal(lifeWorldAction(s,'life-world-capability',{id:'osmotic_lung'},api).ok,false,'lung needs actual water');equip(s,'marsh');command(s,'life-world-capability',{id:'osmotic_lung',siteId:'marsh'});advance(s,55);
  assert.equal(lifeWorldEffects(s,'marsh').supply,3);assert.deepEqual(native(s),s.lifeWorld);
});

test('research sources and invention cognition belong to commanded anatomy', () => {
  const s=mature(); at(s,'marsh').organs.senses=0; assert.equal(lifeWorldAction(s,'life-world-research',{id:'tidal_ecology'},api).ok,false);
  at(s,'marsh').organs.senses=1;research(s,'tidal_ecology');
  at(s,'marsh').owned=false;assert.equal(lifeWorldAction(s,'life-world-research',{id:'reciprocal_senses'},api).ok,false,'one root cannot invent distributed senses');
});

test('paid repairs change real health and never add an organ or free reserve', () => {
  const s=mature();s.discoveries.push('rooting');research(s,'scar_memory');const site=at(s);site.health=.4;const before=site.biomass;command(s,'life-world-capability',{id:'scar_weave'});advance(s,50);
  assert.equal(site.health,.75);assert.equal(site.biomass,before-45);assert.equal(s.lifeWorld.assets.length,0);
});

test('native habitat and heat exchange consume local upkeep and suspend instead of using daughter or civic banks', () => {
  const s=mature();research(s,'tidal_ecology');command(s,'life-world-capability',{id:'native_habitat',siteId:'marsh'});advance(s,75);assert.equal(lifeWorldEffects(s,'marsh').regen,.65);
  s.campaign.policies.feed='consume';assert.equal(lifeWorldEffects(s,'marsh').regen,0);advance(s,1);assert.equal(s.lifeWorld.assets[0].status,'suspended');
  s.campaign.policies.feed='mixed';at(s,'marsh').biomass=0;advance(s,1);assert.equal(lifeWorldEffects(s,'marsh').regen,0);at(s,'marsh').biomass=1;advance(s,1);assert.equal(lifeWorldEffects(s,'marsh').regen,.65);assert.ok(at(s,'marsh').biomass<1);
});

test('mediation transfers only its specified share to the named treasury and cannot be spammed', () => {
  const s=mature();s.discoveries.push('language');const city=equip(s,'city');s.selectedSite='city';research(s,'civic_memory');const bank=s.campaign.factions.cities;bank.biomass=0;const before=city.biomass,relationBefore=bank.relation;
  command(s,'life-world-capability',{id:'public_mediation',actorId:'cities'});advance(s,60);assert.equal(city.biomass,before-50);assert.equal(bank.earned,30);assert.ok(bank.biomass<=30&&bank.biomass>29);assert.equal(bank.relation,relationBefore+8);assert.equal(lifeWorldAction(s,'life-world-capability',{id:'public_mediation',actorId:'cities'},api).ok,false);
});

test('paid observatory belongs to its council and stops contributing when access ends', () => {
  const s=mature();research(s,'reciprocal_senses');const city=equip(s,'city');s.campaign.factions.cities.treaty=true;createAccessAgreement(s,'cities',api);
  command(s,'life-world-capability',{id:'shared_observatory',siteId:'city'});advance(s,110);const asset=s.lifeWorld.assets.find(a=>a.kind==='shared_observatory');assert.equal(asset.ownerId,'cities');assert.equal(lifeWorldEffects(s,city).defense,4);
  for(const a of s.governance.agreements)if(a.kind==='access'&&a.participants.includes('cities'))a.status='withdrawn';assert.equal(lifeWorldEffects(s,city).defense,0);
});

test('escrow funds a matched next stage once from exact local and institutional owners', () => {
  const s=mature();s.discoveries.push('language');for(const f of Object.values(s.campaign.factions))f.biomass=0;research(s,'living_escrow');const site=equip(s,'metropolis');const bank=s.campaign.factions.cities;bank.biomass=1000;bank.treaty=true;createAccessAgreement(s,'cities',api);
  const before=site.biomass;command(s,'life-world-sponsor',{id:'mutual_utilities',siteId:site.id});const p=s.lifeWorld.ambitions.mutual_utilities;
  assert.equal(site.biomass,before-35);assert.equal(bank.biomass,965);assert.equal(p.receipts[0].playerPaid,35);assert.equal(lifeWorldAction(s,'life-world-sponsor',{id:p.id,siteId:site.id},api).ok,false);
  advance(s,65);assert.equal(p.stage,1);assert.equal(at(s,'metropolis').owner,'cities');assert.deepEqual(native(s),s.lifeWorld);
});

test('later birthplace callback returns to actual origin and spends material there', () => {
  const s=fresh('reservoir');s.campaign.act=3;equip(s);equip(s,'hollow');const before=at(s,'reservoir').biomass;command(s,'life-world-callback',{id:'origin_commons',siteId:'reservoir'});advance(s,80);
  assert.ok(at(s,'reservoir').biomass<=before-80);assert.equal(s.lifeWorld.origin.callback,'origin_commons');assert.match(lifeWorldView(s,api).origin.memory,/farmers/);assert.equal(lifeWorldAction(s,'life-world-callback',{id:'origin_engine',siteId:'hollow'},api).ok,false);
});

test('the late young intelligence makes the player Mother and can materially refuse its inherited purpose', () => {
  const s=mature();s.discoveries.push('lineage_memory');research(s,'seed_covenant');const ocean=equip(s,'pelagos');command(s,'life-world-contact',{siteId:'pelagos'});assert.equal(s.lifeWorld.young.status,'offered');
  const before=ocean.biomass;command(s,'life-world-young',{id:'young_guide',siteId:'pelagos'});advance(s,120);assert.equal(s.lifeWorld.young.status,'guided');assert.ok(ocean.biomass<=before-160);assert.equal(lifeWorldEffects(s,ocean).supply,5);
  advance(s,180);assert.equal(s.lifeWorld.young.status,'questioning');assert.equal(lifeWorldEffects(s,ocean).supply,0);assert.equal(s.lifeWorld.young.questioned,true);
  research(s,'open_inheritance');command(s,'life-world-young',{id:'young_revise',siteId:'pelagos'});advance(s,60);assert.equal(s.lifeWorld.young.status,'independent');assert.equal(lifeWorldEffects(s,ocean).supply,0);assert.equal(lifeWorldEffects(s,ocean).defense,2);assert.equal(s.lifeWorld.assets.find(a=>a.kind==='young_revise').ownerId,'young');assert.deepEqual(native(s),s.lifeWorld);
});

test('native restoration rejects forged payments, discoveries, assets, ownership and nonfinite work', () => {
  const s=fresh();equip(s);research(s,'osmotic_memory');const clean=structuredClone(s.lifeWorld);
  for(const tamper of [m=>m.jobs[0].cost=0,m=>m.jobs[0].progress=NaN,m=>m.jobs[0].attention=0,m=>m.discoveries[0].cost=0,m=>m.discoveries[0].category='INVENT',m=>m.origin.id='quarry',m=>m.serial=0,m=>m.ambitions.mutual_utilities.stage=3,m=>m.extraBank=500]) {const raw=structuredClone(clean);tamper(raw);assert.throws(()=>restoreLifeWorld(raw,s),/malformed/);}
});

test('UI exposes prices, disabled reasons, independent ownership and escaped generic action payloads', () => {
  const s=mature();s.name='<script>alert(1)</script>';const view={lifeWorld:lifeWorldView(s,api)};const html=lifeWorldPanel(s,view);
  assert.match(html,/data-action="life-world-research"/);assert.match(html,/data-life-payload="\{&quot;id&quot;/);assert.match(html,/Eight ambitions/);assert.match(html,/Discoveries within reach/);assert.doesNotMatch(html,/Someone else’s Mother/);assert.match(html,/disabled title=/);assert.ok(!html.includes('<script>'));
});

test('losing the exact field source pauses paid study and preserves its committed capital', () => {
  const s=mature();command(s,'life-world-research',{id:'tidal_ecology'});advance(s,10);const job=s.lifeWorld.jobs.find(j=>j.target==='tidal_ecology'), progress=job.progress, paid=s.stats.spent;
  assert.equal(job.sourceSiteId,'marsh');at(s,'marsh').organs.senses=0;advance(s,100);assert.equal(job.progress,progress);assert.equal(s.stats.spent,paid);assert.match(job.reason,/exact recorded source/);
  at(s,'marsh').organs.senses=1;advance(s,65);assert.equal(job.status,'complete');at(s,'marsh').owned=false;assert.equal(s.lifeWorld.discoveries.length,1,'completed knowledge remains earned');
});

test('prepaid engine upkeep is credited once and partial support suspends only the affected installations', () => {
  const s=mature();research(s,'tidal_ecology');command(s,'life-world-capability',{id:'native_habitat',siteId:'marsh'});advance(s,75);const a=s.lifeWorld.assets[0], site=at(s,'marsh');
  let before=site.biomass, spent=s.stats.spent, receipt=a.upkeepPaid;site.biomass-=.015;s.stats.spent+=.015;s.elapsed++;
  lifeWorldTick(s,{siteRates:{marsh:{lifeWorldUpkeep:.015,maintenanceFactor:1}}},1,api);assert.equal(site.biomass,before-.015);assert.equal(s.stats.spent,spent+.015);assert.ok(Math.abs(a.upkeepPaid-receipt-.015)<1e-9);assert.equal(a.status,'active');
  before=site.biomass;receipt=a.upkeepPaid;site.biomass-=.005;s.stats.spent+=.005;s.elapsed++;
  lifeWorldTick(s,{siteRates:{marsh:{lifeWorldUpkeep:.005,maintenanceFactor:1}}},1,api);assert.equal(site.biomass,before-.005);assert.ok(Math.abs(a.upkeepPaid-receipt-.005)<1e-9);assert.equal(a.status,'suspended');assert.equal(lifeWorldEffects(s,site).regen,0);
});

test('industrial study opens a genuinely maintained five-energy capability at a situated industrial source', () => {
  const s=mature();const factory=equip(s,'quarry');research(s,'factory_rhythm');const before=factory.biomass;
  command(s,'life-world-capability',{id:'heat_exchange',siteId:'quarry'});advance(s,90);assert.ok(factory.biomass<=before-130);assert.equal(lifeWorldEffects(s,'quarry').supply,5);
  factory.biomass=0;advance(s,1);assert.equal(lifeWorldEffects(s,'quarry').supply,0);factory.biomass=1;advance(s,1);assert.equal(lifeWorldEffects(s,'quarry').supply,5);assert.ok(factory.biomass<1);
});

test('young sanctuary can be chosen directly and records independent ownership without an obedience phase', () => {
  const s=mature();s.discoveries.push('lineage_memory');research(s,'seed_covenant');research(s,'open_inheritance');equip(s,'pelagos');command(s,'life-world-contact',{siteId:'pelagos'});
  command(s,'life-world-young',{id:'young_sanctuary',siteId:'pelagos'});advance(s,140);assert.equal(s.lifeWorld.young.status,'independent');assert.equal(s.lifeWorld.young.questioned,false);assert.equal(lifeWorldEffects(s,'pelagos').regen,.65);assert.equal(s.lifeWorld.assets.find(a=>a.kind==='young_sanctuary').ownerId,'young');assert.deepEqual(native(s),s.lifeWorld);
});

test('revised young nursery retains all 220 paid capital until actual loss and records that loss only once', () => {
  const s=mature();s.discoveries.push('lineage_memory');research(s,'seed_covenant');equip(s,'pelagos');command(s,'life-world-contact',{siteId:'pelagos'});
  command(s,'life-world-young',{id:'young_guide',siteId:'pelagos'});advance(s,300);research(s,'open_inheritance');command(s,'life-world-young',{id:'young_revise',siteId:'pelagos'});advance(s,60);
  const old=s.lifeWorld.assets.find(a=>a.kind==='young_guide'),revised=s.lifeWorld.assets.find(a=>a.kind==='young_revise');assert.equal(old.status,'retired');assert.equal(revised.status,'active');const lost=s.stats.lost;
  at(s,'pelagos').owned=false;advance(s,1);assert.equal(old.status,'destroyed');assert.equal(revised.status,'destroyed');assert.equal(s.stats.lost,lost+220);advance(s,5);assert.equal(s.stats.lost,lost+220);assert.deepEqual(native(s),s.lifeWorld);
});

test('feeding during paid salvage pauses the exact commitment rather than minting material or overdrawing ground', () => {
  const s=fresh('quarry'), site=at(s);site.feedstock=120;command(s,'life-world-origin',{id:'origin_salvage'});advance(s,10);
  const job=s.lifeWorld.jobs[0], paidProgress=job.progress, paidCost=s.stats.spent;
  // Actual ordinary feeding consumes some of the same finite local ground.
  site.feedstock-=20;site.biomass+=20;s.stats.gathered+=20;s.totalGathered+=20;const remainingMaterial=site.biomass;
  advance(s,50);assert.equal(site.feedstock,100);assert.equal(site.biomass,remainingMaterial);assert.equal(s.stats.gathered,20);assert.equal(s.totalGathered,20);assert.equal(s.stats.spent,paidCost);
  assert.equal(job.progress,paidProgress);assert.equal(job.status,'building');assert.match(job.reason,/120 actual local feedstock/);assert.equal(s.lifeWorld.origin.choice,'origin_salvage');assert.deepEqual(native(s),s.lifeWorld);
  command(s,'life-world-cancel',{id:job.id});assert.equal(job.status,'cancelled');assert.equal(site.feedstock,100);assert.equal(s.stats.gathered,20);assert.ok(Math.abs(job.refund-12*(1-10/35))<1e-9);assert.deepEqual(native(s),s.lifeWorld);
});
