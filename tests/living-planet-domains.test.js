import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { EARTH_DOMAINS } from '../src/earth-setting.js';
import { addGroup } from '../src/forces.js';
import { createHungerBiosphere } from '../src/hunger-biosphere.js';
import { createHungerDomains, hungerDomainsAction, hungerDomainsTick, hungerDomainsBiomassDemand, hungerDomainsView, restoreHungerDomains } from '../src/hunger-domains.js';
import { createLivingPlanet, livingPlanetTick, livingPlanetAction, livingPlanetPreflight, livingPlanetApply, livingPlanetView, restoreLivingPlanet } from '../src/living-planet.js';
import { livingPlanetDomainEffects, livingPlanetDomainRecoverySupport } from '../src/living-planet-domain-effects.js';
import { hungerDomainsPanel } from '../src/hunger-domains-ui.js';
const at = (s, id) => s.sites.find(t => t.id === id), near = (a, b) => assert.ok(Math.abs(a-b) < Math.max(1e-5, Math.abs(b)*1e-10), `${a} != ${b}`);
const api = { frontierSpaceReason: () => '', hungerMarineAccess: () => ({ passage: true }) };
function setup(mode = 'harvest') {
  const s = createGame(); s.campaign.act = 4; s.discoveries.push('planetary_metabolism', 'language'); s.event = null; s.selectedSite = 'foundry';
  const t = at(s, 'foundry'); Object.assign(t, { owned: true, discovered: true, ruined: false, health: 1, biomass: 100000, administration: mode === 'steward' ? 'access' : 'rule' });
  s.hungerBiosphere = createHungerBiosphere(s); s.hungerDomains = createHungerDomains(s); s.livingPlanet = createLivingPlanet(s);
  if (mode === 'steward') {
    s.campaign.factions.combine.treaty = true;
    s.governance.agreements.push({ id: 'fixture-access', kind: 'access', status: 'active', participants: ['player','combine'], siteIds: [t.id] });
    s.hungerServices = { jobs: [{ siteId: t.id, status: 'active', serviceSeconds: 120, processed: 50, released: 0 }] };
  }
  const g = addGroup(s, { formId: mode === 'steward' ? 'envoy' : 'warden', siteId: t.id, capital: Array(mode === 'steward' ? 1 : 80).fill(40), biomass: 1000 });
  const result = hungerDomainsAction(s, 'life-hunger-domain-start', { domainId: 'europe', mode, siteId: t.id, groupIds: [g.id], confirm: true }, api); assert.equal(result.ok, true, result.message);
  return s;
}
function step(s, seconds = 1, supplied = true) {
  s.elapsed += seconds;
  const siteRates = Object.fromEntries(s.sites.map(t => { const upkeep = supplied ? hungerDomainsBiomassDemand(s,t) : 0; t.biomass -= upkeep*seconds; return [t.id, { hungerDomainsUpkeep: upkeep, maintenanceFactor: supplied ? 1 : 0, service: supplied ? 1 : 0 }]; }));
  const f = { siteRates, hungerDomainsRates: Object.fromEntries(s.hungerDomains.jobs.map(j => [j.id, { rate: supplied ? 1 : 0 }])) };
  hungerDomainsTick(s,f,seconds,api); livingPlanetTick(s,f,seconds); return f;
}
function reach(s, status) { for (let i=0; i<3000 && s.hungerDomains.jobs[0].status!==status; i++) step(s); assert.equal(s.hungerDomains.jobs[0].status,status,s.hungerDomains.jobs[0].reason); }
function restore(s) { assert.deepEqual(restoreHungerDomains(structuredClone(s.hungerDomains),s),s.hungerDomains); assert.deepEqual(restoreLivingPlanet(structuredClone(s.livingPlanet),s),s.livingPlanet); }

test('degraded domain food webs change actual native field work and finite cargo without changing yield accounting', () => {
  const healthy = setup(); reach(healthy,'working'); const poor = structuredClone(healthy);
  for (const key of Object.keys(poor.livingPlanet.domains.europe.pools)) poor.livingPlanet.domains.europe.pools[key] = .1;
  const before = healthy.hungerDomains.domains.europe.stock;
  step(healthy,20); step(poor,20);
  const a=healthy.hungerDomains.jobs[0],b=poor.hungerDomains.jobs[0];
  assert.ok(b.affectedArea < a.affectedArea*.5); assert.ok(b.cargo < a.cargo); assert.ok(b.suppliesSpent < a.suppliesSpent);
  near(before-healthy.hungerDomains.domains.europe.stock,a.materialConsumed); near(before-poor.hungerDomains.domains.europe.stock,b.materialConsumed);
  for (const j of [a,b]) near(j.materialConsumed+j.initialFuel,j.frontCapital-j.seed+j.cargo+j.materialWaste+j.remoteFuel+j.fuelSpent);
  restore(healthy); restore(poor);
});

test('an explicit protective policy slows already paid work, preserves finite source and can round-trip', () => {
  const ordinary=setup(); reach(ordinary,'working'); const protectedState=structuredClone(ordinary),bank=at(protectedState,'foundry').biomass;
  const p={siteId:'foundry',domainId:'europe',policy:'reserve'};
  const q=livingPlanetPreflight(protectedState,'life-planet-domain-policy',p).quote;
  assert.equal(livingPlanetApply(protectedState,q).ok,true); assert.equal(at(protectedState,'foundry').biomass,bank);
  assert.equal(livingPlanetApply(protectedState,q).ok,false);
  step(ordinary,20); step(protectedState,20);
  assert.ok(protectedState.hungerDomains.jobs[0].affectedArea < ordinary.hungerDomains.jobs[0].affectedArea*.6);
  near(livingPlanetDomainEffects(protectedState,'europe').protectedStock,protectedState.hungerDomains.domains.europe.initialStock*.4);
  assert.equal(protectedState.livingPlanet.history.at(-1).kind,'domain-policy:europe'); restore(protectedState);
  const wrong=structuredClone(protectedState); wrong.selectedSite='forest'; at(wrong,'forest').owned=true; at(wrong,'forest').discovered=true; at(wrong,'forest').health=1;
  assert.equal(livingPlanetAction(wrong,'life-planet-domain-policy',{siteId:'forest',domainId:'europe',policy:'strip'}).ok,false);
});

test('prepared depleted-source boundary blocks additional extraction while keeping a paid physical return possible', () => {
  const s=setup(); reach(s,'working');
  assert.equal(livingPlanetAction(s,'life-planet-domain-policy',{siteId:'foundry',domainId:'europe',policy:'reserve'}).ok,true);
  // Prepared near-exhaustion boundary, not a claim of an earned continental campaign.
  const r=s.hungerDomains.domains.europe; r.stock=r.initialStock*.4;
  const before={stock:r.stock,consumed:s.hungerDomains.jobs[0].materialConsumed,area:s.hungerDomains.jobs[0].affectedArea};
  step(s,20); const j=s.hungerDomains.jobs[0];
  assert.equal(r.stock,before.stock); assert.equal(j.materialConsumed,before.consumed); assert.equal(j.affectedArea,before.area); assert.match(j.reason,/protected/);
  assert.equal(hungerDomainsAction(s,'life-hunger-domain-return',{id:j.id},api).ok,true); step(s,10); assert.ok(j.returnProgress>0);
});

test('marine pressure changes real future throughput and ecological recovery cannot refill native stock or erase scars', () => {
  const s=createGame(); s.campaign.act=4; s.event=null;
  for(const id of ['europe','ocean']) {
    const d=EARTH_DOMAINS.find(d=>d.id===id),r=s.hungerDomains.domains[id];r.surveyedAt=0;r.stock-=r.initialStock*.2;r.consumedArea=d.areaKm2*.2;
  }
  const domains=structuredClone(s.hungerDomains);s.elapsed=60;livingPlanetTick(s,{},60);
  assert.ok(livingPlanetDomainEffects(s,'ocean').harvestMultiplier<livingPlanetDomainEffects(s,'europe').harvestMultiplier);
  s.elapsed+=600;livingPlanetTick(s,{},600);
  assert.deepEqual(s.hungerDomains,domains);assert.ok(s.livingPlanet.domains.ocean.pools.producers<=.8);assert.ok(livingPlanetDomainEffects(s,'ocean').irreversibleLoss>=.2);
});

test('only currently paid stewardship accelerates surviving function in proportion to actual maintained area', () => {
  const paid=setup('steward');reach(paid,'completed');step(paid);
  for(const k of Object.keys(paid.livingPlanet.domains.europe.pools))paid.livingPlanet.domains.europe.pools[k]=.2;
  const unpaid=structuredClone(paid),initialStock=paid.hungerDomains.domains.europe.stock;
  const f=step(paid,60);step(unpaid,60,false);
  const j=paid.hungerDomains.jobs[0],d=EARTH_DOMAINS.find(d=>d.id==='europe');
  near(livingPlanetDomainRecoverySupport(paid,'europe',f),j.affectedArea/d.areaKm2);
  assert.ok(paid.livingPlanet.domains.europe.pools.producers>unpaid.livingPlanet.domains.europe.pools.producers);
  assert.ok(paid.livingPlanet.domains.europe.pools.producers-unpaid.livingPlanet.domains.europe.pools.producers<1e-7);
  assert.equal(paid.hungerDomains.domains.europe.stock,initialStock); assert.equal(paid.livingPlanet.domains.europe.regenerated,0);
  const snapshot=structuredClone(paid.livingPlanet);livingPlanetTick(paid,f,60);assert.deepEqual(paid.livingPlanet,snapshot);
  assert.equal(livingPlanetDomainRecoverySupport(unpaid,'europe',f),0);paid.elapsed++;assert.equal(livingPlanetDomainRecoverySupport(paid,'europe',f),0);
  paid.elapsed--;restore(paid);restore(unpaid);
});

test('prospective migration and strict domain memory do not invent payment or recovery receipts', () => {
  const s=setup();reach(s,'working');step(s,20);const existing=structuredClone(s.hungerDomains),fresh=createLivingPlanet(s);
  assert.equal(fresh.domains.europe.harvested,0);assert.equal(fresh.domains.europe.pending.serviceSeconds,0);assert.deepEqual(s.hungerDomains,existing);
  const old=structuredClone(s.livingPlanet);old.domains.europe.pending.maintenancePaid=1;assert.throws(()=>restoreLivingPlanet(old,s));
  const forged=structuredClone(s.livingPlanet);forged.domains.europe.regenerated=1;assert.throws(()=>restoreLivingPlanet(forged,s));
});

test('read-only domain view exposes native forecast and policy controls without leaking them under partial reports', () => {
  const s=setup();reach(s,'working');const before=structuredClone(s);
  const view={hungerDomains:hungerDomainsView(s,api),livingPlanet:livingPlanetView(s,api)};
  const html=hungerDomainsPanel(s,view);assert.match(html,/Current destructive field throughput/);assert.match(html,/Protected native material/);assert.match(html,/data-action="life-planet-domain-policy"/);assert.doesNotMatch(html,/NaN|undefined/);assert.deepEqual(s,before);
  view.presentation={partial:true,selectedDetail:'current'};
  assert.doesNotMatch(hungerDomainsPanel(s,view),/Current destructive field throughput|data-action="life-planet-domain-policy"/);
});
