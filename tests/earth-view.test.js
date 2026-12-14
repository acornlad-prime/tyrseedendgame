import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, getView, restoreGame, act, ORGANS, DISCOVERIES } from '../src/engine.js';
import { step } from './helpers/story-driver.js';
import { createAccessAgreement } from '../src/governance.js';
import { earthView } from '../src/earth-view.js';
import { earthMapOverlay, earthDetailPanel } from '../src/earth-ui.js';
import { delegatedRegion, site, anatomy } from './helpers/governance-fixture.js';
function observedPort() { const state = createGame(); state.campaign.act = 5; for (const id of ['orbital', 'lunar_refuge', 'cinderbelt']) site(state, id).discovered = true; return state; }

test('Earth aggregates 24 actual terrestrial regions without simulation or save mutation', () => {
  const state = createGame(), view = getView(state), before = structuredClone(state), earth = earthView(state, view);
  assert.equal(earth.kind, 'earth-aggregate'); assert.equal(earth.totals.regions, 24);
  assert.equal(earth.regions.some(r => r.id === 'lunar_refuge'), false); assert.equal(earth.regions.some(r => r.id === 'orbital'), true);
  assert.equal(Object.hasOwn(earth, 'id'), false); earthDetailPanel(earth); earthMapOverlay(earth);
  assert.deepEqual(state, before); assert.deepEqual(restoreGame(structuredClone(state)), state); assert.equal(state.sites.some(r => r.id === 'earth'), false);
});
test('unobserved territory discloses no hidden name, population, reserve or anatomy', () => {
  const state = createGame(), secret = site(state, 'metropolis'); Object.assign(secret, { name: 'SECRET CITY NAME', population: 987654321, biomass: 987654321 }); secret.organs.feeder = 999;
  const earth = earthView(state); assert.deepEqual(earth.regions.find(r => r.id === secret.id), { id: secret.id, known: false, scale: 'world', name: 'Unobserved region' });
  assert.ok(earth.totals.unknown > 0); assert.ok(earth.totals.observedPopulation < 987654321); assert.doesNotMatch(JSON.stringify(earth) + earthDetailPanel(earth), /SECRET CITY NAME|987654321/); assert.equal(earth.gateway, null);
});
test('entrusted and independent property remains separate from commanded assets', () => {
  const { state, mind } = delegatedRegion();
  for (const status of ['entrusted', 'independent']) { mind.status = status; const earth = earthView(state), marsh = earth.regions.find(r => r.id === 'marsh');
    assert.equal(marsh.commanded, false); assert.equal(marsh.mindId, mind.id); assert.equal(marsh.mindStatus, status); assert.equal(earth.totals.autonomousMinds, 1);
    assert.equal(earth.totals.autonomousBiomass, site(state, 'marsh').biomass); assert.equal(earth.totals.commandedBiomass, site(state).biomass);
    assert.equal(earth.totals.autonomousOrgans, Object.values(site(state, 'marsh').organs).reduce((a,b) => a+b, 0)); }
});
test('civic bank estimates are never folded into player reserves', () => {
  const state = createGame(), city = site(state, 'coast'); Object.assign(city, { owned: true, discovered: true, biomass: 50 });
  const earth = earthView(state, { institutions: { factions: [{ id: 'cities', name: 'Free Cities', reserve: 500, reserveEstimate: true, projects: [] }] } });
  const region = earth.regions.find(r => r.id === city.id); assert.equal(region.commanded, true); assert.equal(region.civicId, 'cities'); assert.match(region.civicAuthority, /retains authority/);
  assert.equal(earth.institutions.find(i => i.id === 'cities').reserveEstimate, true); assert.equal(earth.totals.commandedBiomass, site(state).biomass + 50); assert.match(earthDetailPanel(earth), /Estimated institutional reserve: 500/);
});
test('occupied cities retain original civic asset owner', () => {
  const state = createGame(), city = site(state, 'coast'); Object.assign(city, { owned: true, discovered: true, owner: 'player' }); state.forces.occupations.push({ siteId: city.id, previousOwner: 'cities', actorId: 'player' });
  const region = earthView(state).regions.find(r => r.id === city.id); assert.equal(region.civicId, 'cities'); assert.match(region.civicAuthority, /Occupied by you/);
});
test('only observed actual orbital neighbors appear, with actual return topology', () => {
  const state = observedPort(); site(state, 'pelagos').discovered = true; const earth = earthView(state);
  assert.deepEqual(earth.gateway.connections.map(r => r.toId), ['lunar_refuge', 'cinderbelt']); assert.ok(earth.gateway.connections.every(r => r.fromId === 'orbital' && r.returning));
  site(state, 'cinderbelt').neighbors = site(state, 'cinderbelt').neighbors.filter(id => id !== 'orbital'); assert.equal(earthView(state).gateway.connections.find(r => r.toId === 'cinderbelt').returning, false);
  site(state, 'lunar_refuge').discovered = false; assert.deepEqual(earthView(state).gateway.connections.map(r => r.toId), ['cinderbelt']);
});
test('outbound and returning ark progress displays without changing travel', () => {
  const state = observedPort(); for (const [from,to] of [['orbital','lunar_refuge'],['lunar_refuge','orbital']]) {
    Object.assign(state.late.ark, { built: true, location: from, voyage: { from, to, duration: 120, progress: 30 } }); const before = structuredClone(state);
    const earth = earthView(state, { late: { destinations: [{ id: 'orbital', disabledReason: 'The port requires consent.' }] } }); assert.equal(earth.gateway.passage.progress, .25); assert.equal(earth.gateway.returnReason, 'The port requires consent.');
    assert.match(earthMapOverlay(earth), /25 percent complete/); assert.deepEqual(state, before); }
});
test('controls inspect real regions and keep aggregate selection in UI state', () => {
  const state = observedPort(); site(state, 'orbital').name = 'Port <script>unsafe</script>'; const earth = earthView(state), panel = earthDetailPanel(earth), overlay = earthMapOverlay(earth, { selected: true });
  assert.match(panel, /data-ui="stellar"/); assert.match(panel, /data-tab="map" data-inspect-site="orbital"/); assert.match(panel, /data-ui="world"/);
  assert.match(overlay, /data-ui="inspect-earth" role="button" tabindex="0"/); assert.match(overlay, /aria-pressed="true"/); assert.match(overlay, /data-from="orbital"/);
  assert.doesNotMatch(panel + overlay, /data-site="earth"|data-action=|<script>/); assert.match(panel, /Port &lt;script&gt;unsafe/);
});
test('live regional changes update Earth while offworld capital stays excluded', () => {
  const state = observedPort(), hollow = site(state), before = earthView(state); hollow.biomass += 19; hollow.organs.feeder += 2; hollow.structures.push({ id: 'crown_array', cost: 1100 });
  Object.assign(site(state, 'pelagos'), { discovered: true, owned: true, biomass: 999999 }); const after = earthView(state);
  assert.equal(after.totals.commandedBiomass, before.totals.commandedBiomass + 19); assert.equal(after.totals.commandedOrgans, before.totals.commandedOrgans + 2);
  assert.equal(after.regions.find(r => r.id === 'hollow').structureCount, 1); assert.match(earthDetailPanel(after), /1 structures/);
});
test('real getView preserves funded infrastructure and institution information', () => {
  const state = createGame(); Object.assign(state.campaign, { act: 4, path: 'partnership' }); state.campaign.city.status = 'aided'; state.actors.directorate.defeated = true;
  state.flags = { encounter: true, echo: true, pactOffered: true }; state.discoveries = DISCOVERIES.map(p => p.id);
  for (const region of state.sites) if ((region.act || 1) < 5) region.discovered = true;
  for (const [id,faction] of Object.entries(state.campaign.factions)) { createAccessAgreement(state, id); faction.relation = 60; faction.cooldown = 10000; }
  site(state).biomass = 50000; anatomy(state, 'hollow', { cortex: 6, solar: 2 });
  const command = (action,payload) => { const result = act(state,action,payload); assert.equal(result.ok,true,result.message); };
  const run = seconds => { for (let elapsed = 0; elapsed < seconds; elapsed += .25) { if (state.event) command('choice',{ id: state.event.choices[0].id }); step(state,.25); } };
  for (let i = 0; i < 4; i++) command('build',{id:'conduit',siteId:'hollow'}); run(ORGANS.find(o => o.id === 'conduit').duration);
  const reserve = site(state).biomass; command('megaproject',{id:'crown_array',siteId:'hollow'}); assert.equal(site(state).biomass,reserve-1100); run(260);
  assert.deepEqual(site(state).structures,[{id:'crown_array',cost:1100}]); const view = getView(state), before = structuredClone(state), earth = earthView(state,view);
  assert.equal(earth.regions.find(r => r.id === 'hollow').structureCount,1); const cities = earth.institutions.find(i => i.id === 'cities');
  assert.equal(typeof cities.reserve,'number'); assert.equal(cities.reserve,state.campaign.factions.cities.biomass); assert.equal(cities.reserveEstimate,false); assert.ok(cities.projects.length > 0);
  for (const project of cities.projects) { const actual = state.institutions.projects.find(p => p.id === project.id); assert.ok(actual.paid.institution > 0); assert.equal(project.siteId,actual.siteId); assert.ok(project.rights.length > 0); }
  assert.match(earthDetailPanel(earth),/1 structures/); assert.deepEqual(state,before);
});
