import { guardEarned } from './earned-progress.js';
import { accessReason } from '../../src/campaign.js';
import { step, resolveSupplementalStory } from './story-driver.js';
import assert from 'node:assert/strict';
import { createGame, act, getView, restoreGame, ORGANS, DISCOVERIES, CREATURES, SITES } from '../../src/engine.js';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function command(state, action, payload = {}) {
  const result = act(state, action, payload);
  assert.equal(result.ok, true, `${action} ${JSON.stringify(payload)}: ${result.message}`);
  return result;
}

function run(state, seconds) {
  for (let elapsed = 0; elapsed < seconds - 1e-8; elapsed += 0.25) {
    step(state, Math.min(0.25, seconds - elapsed));
  }
  return state;
}

function assertFiniteTree(value, path = 'state') {
  if (typeof value === 'number') assert.ok(Number.isFinite(value), `${path} must be finite`);
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) assertFiniteTree(child, `${path}.${key}`);
  }
}

function site(state, id = 'hollow') {
  return state.sites.find(entry => entry.id === id);
}

// Unit fixtures install a matching capital ledger. End-to-end campaigns never
// use this helper; their anatomy and investment history come from build actions.
function fixtureAnatomy(state, siteId, updates) {
  const location = site(state, siteId);
  for (const [id, count] of Object.entries(updates)) {
    const definition = ORGANS.find(entry => entry.id === id);
    location.organs[id] = count;
    location.organCosts[id] = Array.from({ length: count }, (_, index) => Math.ceil(definition.cost * 1.25 ** index));
  }
  for (const id of Object.keys(state.organs)) {
    state.organs[id] = state.sites.filter(entry => entry.owned).reduce((sum, entry) => sum + entry.organs[id], 0);
  }
}

function prepareFirstFeeder() {
  const state = createGame();
  command(state, 'feed');
  command(state, 'feed');
  command(state, 'build', { id: 'feeder', siteId: 'hollow' });
  return state;
}

function near(actual, expected, label, tolerance = 1e-8) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${label}: expected ${expected}, received ${actual}`);
}

function resourceInvariants(state) {
  assertFiniteTree(state);
  for (const entry of state.sites) {
    assert.ok(entry.biomass >= -1e-8, `${entry.id} biomass cannot be negative`);
    assert.ok(entry.feedstock >= -1e-8, `${entry.id} feedstock cannot be negative`);
    for (const [id, count] of Object.entries(entry.organs)) {
      assert.ok(Number.isInteger(count) && count >= 0, `${entry.id}/${id} count is invalid`);
      assert.equal(entry.organCosts[id].length, count, `${entry.id}/${id} capital records must match installed anatomy`);
      for (const paid of entry.organCosts[id]) assert.ok(Number.isFinite(paid) && paid > 0, 'capital costs must be finite and positive');
    }
  }
  const centrallyControlled = entry => entry.owned && !state.campaign.daughters.some(mind => ['entrusted', 'independent'].includes(mind.status) && mind.holdings.includes(entry.id));
  near(state.biomass, state.sites.filter(centrallyControlled).reduce((sum, entry) => sum + entry.biomass, 0), 'available biomass reconciles with stores under central authority');
  for (const project of state.projects) {
    assert.ok(project.progress >= 0 && project.progress <= project.duration);
    assert.ok(project.cost >= 0);
  }
  if (state.forces) {
    for (const form of CREATURES) {
      const bodies = state.forces.groups.filter(group => group.actorId === 'player' && group.formId === form.id).reduce((sum, group) => sum + group.capital.length, 0);
      assert.equal(state.creatures[form.id], bodies, `${form.id} aggregate derives from actual paid groups`);
    }
  }
}

const freeGroup = (state, group) => group.actorId === 'player' && !group.operationId && !state.projects.some(project => project.groupId === group.id) && !state.forces.reservations.some(r => r.groupIds.includes(group.id)) && !(state.hungerMarine?.passages || []).some(p => p.status === 'landed' && p.cargo > 0 && p.groupId === group.id && group.location.siteId === p.targetId && !site(state, p.targetId).owned) && group.location.kind === 'site' && group.readiness >= .35;
function discoveredPath(state, fromId, targetId) {
  const queue = [[fromId]], seen = new Set([fromId]);
  while (queue.length) {
    const path = queue.shift(), from = site(state, path.at(-1));
    if (from.id === targetId) return path;
    for (const id of from.neighbors) {
      const destination = site(state, id);
      if (seen.has(id) || !destination.discovered || destination.act === 5 || destination.owner === 'sibling' || state.campaign.daughters.some(d => ['entrusted', 'independent'].includes(d.status) && d.holdings.includes(id))) continue;
      seen.add(id); queue.push([...path, id]);
    }
  }
  return null;
}
function moveOnPath(state, group, path, attempt) {
  if (path.length < 2) return true;
  if (group.biomass < 30 && site(state, group.location.siteId).owned) attempt('group-supply', { groupId: group.id, amount: 60 });
  attempt('group-move', { groupId: group.id, siteId: path[1] });
  return false;
}
function positionGroup(state, formId, targetId, attempt) {
  const options = (state.forces?.groups || []).filter(group => group.formId === formId && freeGroup(state, group))
    .map(group => ({ group, path: discoveredPath(state, group.location.siteId, targetId) })).filter(option => option.path).sort((a, b) => a.path.length - b.path.length);
  return options.length ? moveOnPath(state, options[0].group, options[0].path, attempt) : false;
}
function exploreToward(state, targetId, attempt) {
  const target = site(state, targetId);
  if (target.discovered) return true;
  if (state.projects.some(project => project.kind === 'explore' && project.target === targetId)) return false;
  const scouts = (state.forces?.groups || []).filter(group => group.formId === 'scout' && freeGroup(state, group));
  if (scouts.some(group => target.neighbors.includes(group.location.siteId))) return attempt('explore', { siteId: targetId });
  const options = scouts.flatMap(group => target.neighbors.filter(id => site(state, id).discovered)
    .map(id => ({ group, path: discoveredPath(state, group.location.siteId, id) }))).filter(option => option.path).sort((a, b) => a.path.length - b.path.length);
  if (options.length) moveOnPath(state, options[0].group, options[0].path, attempt);
  return false;
}

// The historical regional harness keeps its explicit pre-microscopic opening.
// v0.23 earned acceptance always supplies a genuinely completed microscopic
// opening. Continuations change their state only through public actions/time.
function playCampaign(resolution, { stopAtResolution = false, opening, onTick, onMilestone } = {}) {
  const state = opening ? restoreGame(clone(opening.state || opening)) : createGame('hollow', { initializeMicrobial: false });
  command(state, 'stance', { id: 'conceal' });
  const milestones = [...(opening?.milestones || [])];
  const attempt = (action, payload = {}) => {
    const result = act(state, action, payload);
    if (result.ok && action !== 'feed') milestones.push({ time: state.elapsed, action, ...payload });
    return result.ok;
  };
  const buildTo = (id, amount, siteId = 'hollow') => {
    const location = site(state, siteId);
    if (!location.owned) return;
    const pending = state.projects.filter(project => project.kind === 'build' && project.target === id && project.siteId === siteId).length;
    if (location.organs[id] + pending < amount) attempt('build', { id, siteId });
  };
  const creatureTo = (id, amount) => {
    const pending = state.projects.filter(project => project.kind === 'creature' && project.target === id).length;
    const bodies = (state.forces?.groups || []).filter(group => group.actorId === 'player' && group.formId === id).reduce((sum, group) => sum + group.capital.length, 0);
    if (bodies + pending < amount) attempt('creature', { id, siteId: 'hollow' });
  };
  for (let tick = 0; tick < 16000 && !state.ending && !state.campaign.path; tick += 1) {
    guardEarned(state, 'regional', { actions: milestones.slice(-8) });
    resolveSupplementalStory(state);
    if(state.event?.id==='city_crisis'&&(!state.campaign.path||!state.discoveries.includes('canopy')))command(state,'choice',{id:'wait'});
    if (state.event) {
      const choices = state.event.choices;
      const preferred = choices.find(choice => /observe|accept|speak|defend|stand|remember|protect|continue/i.test(`${choice.id} ${choice.label}`)) || choices[0];
      command(state, 'choice', { id: preferred.id });
    }
    if (tick % 4 === 0 && !state.ending) {
      onTick?.(state, { attempt, buildTo, creatureTo });
      for (const location of state.sites.filter(entry => entry.owned)) attempt('feed', { siteId: location.id });
      if (!state.projects.some(project => project.kind === 'resolve')) {
        buildTo('feeder', 1);
        buildTo('collector', 1);
        buildTo('senses', 1);
        buildTo('cortex', 1);
        for (const id of ['rooting', 'language', 'defense', resolution === 'partnership' ? 'symbiosis' : resolution === 'dominion' ? 'sovereignty' : 'mobility']) attempt('research', { id });
        buildTo('nursery', 1);
        creatureTo('scout', 1);
        buildTo('collector', 3);
        buildTo('feeder', 2);
        buildTo('cortex', 2);
        buildTo('shell', resolution === 'dominion' ? 2 : 1);
        const destinations = resolution === 'exodus' ? ['marsh', 'quarry', 'ridge'] : resolution === 'partnership' ? ['marsh', 'quarry', 'city'] : ['marsh', 'quarry'];
        for (const siteId of destinations) {
          if (!site(state, siteId).discovered) exploreToward(state, siteId, attempt);
          else if (!site(state, siteId).owned && !accessReason(state, site(state, siteId))) attempt('colonize', { siteId });
        }
        for (const location of state.sites.filter(entry => entry.owned && entry.id !== 'hollow')) {
          buildTo('collector', 1, location.id);
          buildTo('feeder', 2, location.id);
          buildTo('heart', 1, location.id);
          buildTo('shell', 1, location.id);
          buildTo('conduit', 1, location.id);
        }
        buildTo('conduit', 1);
        creatureTo('warden', resolution === 'dominion' ? 3 : 2);
        if (resolution === 'partnership') {
          creatureTo('envoy', 1);
          if (site(state, 'city').discovered) positionGroup(state, 'envoy', 'city', attempt);
          if (state.trust < 60 && site(state).biomass > 100) attempt('trade');
        }
        if (resolution === 'dominion' && state.creatures.warden >= 3 && state.organs.shell >= 2 && !state.actors.directorate.awareness) {
          attempt('reveal');
          attempt('stance', { id: 'growth' });
        }
        attempt('resolve', { id: resolution });
      }
    }
    if (stopAtResolution && state.projects.some(project => project.kind === 'resolve')) return { state, milestones };
    step(state, 0.25);
    if (tick % 100 === 0) resourceInvariants(state);
  }
  assert.equal(state.campaign.path, resolution, `Campaign ${resolution} did not reach Revelation: ${JSON.stringify({ elapsed: state.elapsed, biomass: state.biomass, sites: state.sites.filter(entry => entry.owned).map(entry => [entry.id, entry.biomass, entry.organs]), discoveries: state.discoveries, creatures: state.creatures, actors: state.actors, resolutions: getView(state).resolutions, projects: state.projects, actions: milestones.slice(-20) })}`);
  onMilestone?.('regional revelation', state);
  return { state, milestones };
}


// A deliberately active player, not a pacing benchmark: every owned region may
// receive one manual feed action each simulated second. All capital, research,
// diplomacy and travel still pass through the same public actions as the UI.
function playStellarJourney({ maxSeconds = 20000, withCommissioning = false, withPassengers = false, stopWhen, opening: suppliedOpening, onTick, onMilestone } = {}) {
  const opening = suppliedOpening?.state?.campaign.path ? suppliedOpening : playCampaign('partnership', { opening: suppliedOpening, onTick, onMilestone });
  let state = opening.state;
  const milestones = [...opening.milestones], snapshots = [], blockers = new Map();
  const location = id => site(state, id);
  const attempt = (action, payload = {}) => {
    const result = act(state, action, payload);
    const key = `${action}:${payload.id || payload.siteId || ''}`;
    if (result.ok) {
      blockers.delete(key);
      if (action !== 'feed') milestones.push({ time: state.elapsed, action, ...payload });
    } else blockers.set(key, result.message);
    return result.ok;
  };
  const pending = (kind, target, siteId) => state.projects.some(p => p.kind === kind && p.target === target && (!siteId || p.siteId === siteId));
  const ensure = (id, amount = 1, siteId = 'hollow', ancestors = []) => {
    assert.ok(!ancestors.includes(id), `Cyclic prerequisite: ${[...ancestors,id].join(' -> ')}`);
    const organ = ORGANS.find(d => d.id === id), discovery = DISCOVERIES.find(d => d.id === id), definition = organ || discovery;
    assert.ok(definition, `Unknown prerequisite ${id}`);
    if (organ ? location(siteId).organs[id] >= amount : state.discoveries.includes(id)) return true;
    if ((definition.act || 1) > state.campaign.act || pending(organ ? 'build' : 'research', id, organ ? siteId : undefined)) return false;
    for (const requirement of definition.requires || []) {
      // Requirements refer to the whole organism, while requested construction
      // belongs to its explicit location. Never recreate a global prerequisite.
      if (ORGANS.some(o => o.id === requirement) && state.organs[requirement]) continue;
      if (!ensure(requirement, 1, 'hollow', [...ancestors,id])) return false;
    }
    // Study heavy frames from an actual co-located shell/extractor experiment.
    if(!organ && id==='heavy_frames' && !ensure('extractor',1,'hollow',[...ancestors,id]))return false;
    if(organ && id!=='conduit'){
      const result=act(state,'build',{id,siteId});
      if(result.ok){milestones.push({time:state.elapsed,action:'build',id,siteId});return false;}
      if(/body space|structural support/.test(result.message)){
        if(!pending('build','conduit',siteId))attempt('build',{id:'conduit',siteId});
        return false;
      }
    }
    attempt(organ ? 'build' : 'research', organ ? { id, siteId } : { id });
    return false;
  };
  const save = label => {
    resourceInvariants(state);
    const serialized = clone(state), restored = restoreGame(serialized);
    assert.ok(restored, `${label}: save must restore`);
    assert.deepEqual(restored, serialized, `${label}: native save must round-trip exactly`);
    state = restored;
    snapshots.push({ label, elapsed: state.elapsed, act: state.campaign.act });
    onMilestone?.(label, state);
  };
  const chain = ['city','coast','floodplain','granary','metropolis','meridian','orbital'];
  const research = ['continental','planetary_metabolism','worldmind','living_transit','heavy_frames','closed_ecologies','ark_design','void_adaptation','stellar_navigation'];
  const transplantIds = ['reef', 'solar', 'mobile_nursery', 'cortex'];
  const carriedAnatomy = new Map();
  let savedContinental = false, savedPacking = false, savedVoyage = false, savedArrival = false, savedTransplant = false, observedContact = false, cargoAtDeparture = 0;
  for (let tick = 0; state.elapsed < maxSeconds && !state.ending; tick++) {
    guardEarned(state, 'stellar', { actions: milestones.slice(-8) });
    // Optional read-only observation boundary for shorter earned acceptance runs.
    // Existing stellar journeys are unchanged when no predicate is supplied.
    if (stopWhen?.(state)) return { state, milestones, snapshots, observedContact, cargoAtDeparture };
    resolveSupplementalStory(state);
    if (state.event) {
      if (state.event.id === 'city_crisis') {
        if (!attempt('choice', { id: 'shelter' })) command(state, 'choice', { id: 'wait' });
      } else {
        const preferred = state.event.choices.find(c => c.id === 'listen') || state.event.choices.find(c => /continue|consider|accept|observe|remember|protect/i.test(c.id)) || state.event.choices[0];
        if (state.event.id === 'late_contact') observedContact = true;
        command(state, 'choice', { id: preferred.id });
      }
    }
    if (!state.event) {
      const transplanted = withCommissioning && transplantIds.every(id => location('cinderbelt').organs[id] > 0);
      for (const owned of state.sites.filter(s => s.owned && !(transplanted && s.id === 'cinderbelt'))) attempt('feed', { siteId: owned.id });
      // Install sustainable power, gathering and cognition before expensive
      // research can crowd those functions out of the attention budget.
      const foundation = ensure('solar', 2) && ensure('reef', 3) && ensure('deepcortex', 2);
      if (foundation) for (const id of research) if (!ensure(id)) break;
      for (const id of ['renewal','combine','directorate']) {
        const faction = state.campaign.factions[id];
        if (!faction.treaty && !pending('treaty', id)) {
          const contact = state.sites.find(location => location.owner === id && location.discovered);
          if (contact && positionGroup(state, 'envoy', contact.id, attempt)) {
            if (faction.relation < -15) attempt('diplomatic-gift', { id });
            else attempt('treaty', { id });
          }
        }
      }
      for (const id of chain) {
        const here = location(id);
        if ((here.act || 1) > state.campaign.act) continue;
        if (!here.owned) {
          if (!here.discovered) exploreToward(state, id, attempt);
          else if (!pending('colonize', id)) {
            const access = accessReason(state, here);
            if (access) blockers.set(`access:${id}`, access);
            else { blockers.delete(`access:${id}`); attempt('colonize', { siteId: id }); }
          }
          continue;
        }
        const developed = here.organs.collector >= 2 && here.organs.conduit >= 1 && here.organs.heart >= 1 && here.organs.reef >= 1;
        const reserve = id === 'orbital' ? 6000 : developed ? 120 : 1000;
        if (here.reserve !== reserve) command(state, 'reserve', { siteId: id, value: reserve });
        if (id === 'orbital' && !here.importPriority) command(state, 'supply', { siteId: id });
        if (!ensure('collector', 2, id)) continue;
        if (!ensure('conduit', 1, id)) continue;
        if (!ensure('heart', 1, id)) continue;
        if (foundation && !(withCommissioning && id === 'orbital' && state.late.ark.built) && !ensure('reef', 1, id)) continue;
      }
      if (state.campaign.act >= 4 && !savedContinental) { save('continental'); savedContinental = true; }
      const orbital = location('orbital');
      if (orbital.owned && state.discoveries.includes('stellar_navigation') && !state.late.ark.built) {
        if (ensure('solar', 2, 'orbital') && ensure('mobile_nursery', 1, 'orbital')) {
          const institution = state.campaign.factions[orbital.owner];
          if (institution && institution.relation < 30) attempt('diplomatic-gift', { id: orbital.owner });
          for (const purpose of ['infrastructure', 'ark']) {
            if (!state.governance.agreements.some(a => a.status === 'active' && a.kind === 'land-permission' && a.siteIds.includes('orbital') && a.rights.purpose === purpose)) attempt('land-permission', { siteId: 'orbital', purpose });
          }
          if (!orbital.structures.some(s => s.id === 'orbital_nursery') && !pending('megaproject','orbital_nursery','orbital')) attempt('megaproject', { id:'orbital_nursery', siteId:'orbital' });
          if (!state.late.ark.built && ensure('ark', 1, 'orbital')) attempt('ark-mobilize', { siteId:'orbital' });
        }
      }
      if (state.late.ark.built && !state.late.ark.launched && !state.late.ark.voyage) {
        if (withCommissioning) {
          for (const organId of transplantIds) {
            if (state.mobility.cargo.some(cargo => cargo.organId === organId) || state.mobility.jobs.some(job => job.kind === 'pack' && job.organId === organId)) continue;
            if (!ensure(organId, 1, 'orbital')) continue;
            const capital = orbital.organCosts[organId].at(-1);
            if (attempt('mobility-pack', { organId, siteId: 'orbital' })) carriedAnatomy.set(organId, capital);
          }
          if (state.mobility.jobs.length && !savedPacking) { save('packing'); savedPacking = true; }
        }
        if (withPassengers && state.late.ark.passengers < 100000) attempt('ark-load', { id:'people' });
        if (state.late.ark.biomass < 1000) attempt('fleet-load', { vesselId:state.fleet.selectedVesselId, amount:200, reserve:0 });
        if (state.late.ark.biomass >= 1000 && (!withPassengers || state.late.ark.passengers >= 100000) && (!withCommissioning || transplantIds.every(id => state.mobility.cargo.some(cargo => cargo.organId === id)))) {
          const reserve = state.late.ark.biomass;
          if (attempt('fleet-voyage', { vesselId:state.fleet.selectedVesselId, targetId:'cinderbelt' })) cargoAtDeparture = reserve;
        }
      }
      if (state.late.ark.voyage?.progress > 30 && !savedVoyage) { save('in passage'); savedVoyage = true; }
      if (state.late.ark.location === 'cinderbelt' && !state.late.ark.voyage) {
        if (!savedArrival) { save('stellar arrival'); savedArrival = true; }
        if (!withCommissioning) return { state, milestones, snapshots, observedContact, cargoAtDeparture };
        for (const cargo of [...state.mobility.cargo]) attempt('mobility-unpack', { cargoId: cargo.id, siteId: 'cinderbelt' });
        if (transplantIds.every(id => location('cinderbelt').organs[id] > 0) && !savedTransplant) { save('transplanted'); savedTransplant = true; }
        if (state.late.commissioning.records.cinderbelt?.qualifiedAt !== null && state.late.commissioning.records.cinderbelt?.qualifiedAt !== undefined) {
          save('commissioned');
          return { state, milestones, snapshots, observedContact, cargoAtDeparture, carriedAnatomy: Object.fromEntries(carriedAnatomy) };
        }
      }
    }
    if (!state.event) onTick?.(state, { attempt, ensure, pending });
    step(state, 1);
    if (tick % 120 === 0) resourceInvariants(state);
  }
  const view = getView(state);
  assert.fail(`Stellar journey stopped: ${JSON.stringify({elapsed:state.elapsed,act:state.campaign.act,ending:state.ending,event:state.event?.id,discoveries:state.discoveries,projects:state.projects,ark:state.late.ark,sites:state.sites.filter(s=>s.owned).map(s=>({id:s.id,biomass:s.biomass,feedstock:s.feedstock,health:s.health,organs:s.organs,rate:view.siteRates[s.id]})),blockers:[...blockers],actions:milestones.slice(-20)})}`);
}

export {playCampaign, playStellarJourney, command, resourceInvariants, positionGroup, exploreToward};
