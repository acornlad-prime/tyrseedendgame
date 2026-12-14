import { guardEarned } from './earned-progress.js';
import assert from 'node:assert/strict';
import { createGame, act, getView, restoreGame, ORGANS, DISCOVERIES } from '../../src/engine.js';
import { anatomyBuildReason } from '../../src/anatomy.js';
import { marinePassageQuote, hungerMarineAccess } from '../../src/hunger-marine.js';
import { earthRoute } from '../../src/earth-setting.js';
const isRemoteRoute = (from, to) => earthRoute(from, to).kind === 'long-distance';
import { playStellarJourney, resourceInvariants } from './campaign-player.js';
import { step, resolveSupplementalStory } from './story-driver.js';

/** Earned v0.23 opening. The only writes are ordinary public actions and time.
 * No fixture stock, paid anatomy, discoveries, titles, evidence or timers are
 * installed. Observers may export the state, but must never mutate it. */
export function playMicroscopicOpening({ route = 'marine', maxSeconds = 900, onMilestone } = {}) {
  assert.ok(['marine', 'thaw', 'station'].includes(route));
  const state = createGame(), milestones = [], start = performance.now(), cpuStart = process.cpuUsage();
  const observed = new Set();
  const record = label => {
    resourceInvariants(state);
    const entry = { label, elapsed: state.elapsed, stage: state.microbialOrigin.stage,
      bodyMassKg: state.microbialOrigin.seedLivingMassKg + state.microbialOrigin.investedLivingMassKg,
      storedFoodKg: state.sites.find(s => s.id === state.microbialOrigin.siteId).biomass };
    milestones.push(entry); onMilestone?.(entry, state);
  };
  const attempt = (action, payload = {}) => {
    const result = act(state, action, payload);
    if (result.ok) milestones.push({ time: state.elapsed, action, ...payload });
    return result;
  };
  record('microscopic origin');
  while (state.elapsed < maxSeconds && state.microbialOrigin.stage !== 'emerged' && !state.ending) {
    guardEarned(state, 'microscopic', { actions: milestones.slice(-8) });
    resolveSupplementalStory(state);
    assert.equal(state.event, null, `Unexpected microscopic story: ${state.event?.id}`);
    const micro = state.microbialOrigin;
    if (!observed.has(micro.stage)) { observed.add(micro.stage); if (micro.stage !== 'frozen') record(micro.stage); }
    if (micro.stage !== 'frozen' && !micro.surveyed) attempt('life-microbe-sense');
    if (micro.stage !== 'frozen' && state.elapsed >= micro.nextSipAt) attempt('life-microbe-feed');
    if (!micro.jobs.some(j => j.status === 'building')) {
      const id = { frozen: 'thaw', cell: `colony-${route}`, colony: 'habitat', habitat: 'tissue', tissue: 'emerge' }[micro.stage];
      attempt('life-microbe-start', { id });
    }
    step(state, 1);
  }
  assert.equal(state.microbialOrigin.stage, 'emerged', `Microscopic opening stalled: ${JSON.stringify(getView(state).microbialOrigin)}`);
  record('adult emergence');
  assert.equal(state.microbialOrigin.legacy, false);
  assert.equal(state.microbialOrigin.jobs.filter(j => j.status === 'completed').length, 5);
  assert.equal(state.sites.filter(s => s.owned).length, 1);
  assert.equal(Object.values(state.organs).reduce((n, count) => n + count, 0), 0);
  assert.deepEqual(restoreGame(structuredClone(state)), state);
  const cpu = process.cpuUsage(cpuStart);
  return { state, milestones, cpuSeconds: (cpu.user + cpu.system) / 1e6, wallSeconds: (performance.now() - start) / 1000 };
}

/** Route policy for the connected Earth atlas. Remote maps never substitute
 * for a carried group, local marine anatomy, provisions or founding cargo. */
export function createMarineCampaignDriver({ onMilestone } = {}) {
  let lastSecond = -1;
  const milestones = [], blockers = new Map(), observed = new Set();
  const routes = [
    ['quarry', 'ridge'], ['ridge', 'uplands'], ['city', 'coast'], ['uplands', 'coast'],
    ['coast', 'floodplain'], ['floodplain', 'granary'], ['granary', 'metropolis'],
    ['granary', 'foundry'], ['uplands', 'plateau'], ['foundry', 'meridian'], ['meridian', 'orbital'],
  ];
  const driver = (state, context = {}) => {
    if (state.event || state.lifeStory?.pending || state.ending || state.elapsed < lastSecond + 1) return;
    lastSecond = state.elapsed;
    const at = id => state.sites.find(s => s.id === id);
    const attempt = (action, payload = {}) => {
      const result = act(state, action, payload), key = `${action}:${payload.id || payload.kind || ''}:${payload.siteId || payload.targetId || ''}`;
      if (result.ok) { blockers.delete(key); milestones.push({ time: state.elapsed, action, ...payload }); }
      else blockers.set(key, result.message);
      return result.ok;
    };
    const pending = (kind, id, siteId) => state.projects.some(p => p.kind === kind && p.target === id && (!siteId || p.siteId === siteId));
    const build = (id, count, siteId) => {
      const t = at(siteId); if (!t?.owned) return false;
      if (t.organs[id] >= count) return true;
      if (!pending('build', id, siteId)) {
        if (context.ensure) context.ensure(id, count, siteId);
        else attempt('build', { id, siteId });
      }
      return false;
    };
    const mark = (label, detail = {}) => {
      if (observed.has(label)) return;
      observed.add(label); resourceInvariants(state);
      assert.deepEqual(restoreGame(structuredClone(state)), state, `${label}: native earned snapshot round-trips`);
      const record = { label, elapsed: state.elapsed, ...detail };
      milestones.push(record); onMilestone?.(label, state, detail);
    };
    for (const j of state.hungerMarine?.passages || []) {
      if (['delivered', 'landed', 'used', 'unloaded'].includes(j.status)) mark(`marine arrival ${j.targetId}`, { passageId: j.id, sourceId: j.sourceId, targetId: j.targetId });
      if (j.status === 'delivered' && at(j.targetId).owner && !state.campaign.factions[at(j.targetId).owner]?.treaty) attempt('life-hunger-marine-disembark', { id: j.id });
      if (['delivered', 'landed'].includes(j.status) && at(j.targetId).owned) attempt('life-hunger-marine-unload', { id: j.id });
    }
    for (const [sourceId, targetId] of routes) {
      const source = at(sourceId), target = at(targetId);
      if (!source.owned || (target.act || 1) > state.campaign.act || target.owner === 'sibling') continue;
      if (target.owned) { if (['uplands', 'coast'].includes(targetId)) mark('first overseas root', { siteId: targetId }); continue; }
      // Public exploration remains responsible for nearby unknown terrain.
      // earthRoute is loaded separately; the public action remains authoritative.
      const remote = isRemoteRoute(sourceId, targetId);
      if (!remote) {
        if (!target.discovered) {
          const scouts = state.forces.groups.filter(g => g.actorId === 'player' && g.formId === 'scout' && g.location.kind === 'site' && g.location.siteId === sourceId && !g.operationId);
          if (scouts.length) attempt('explore', { siteId: targetId });
          else if (build('nursery', 1, sourceId) && !pending('creature', 'scout', sourceId)) attempt('creature', { id: 'scout', siteId: sourceId });
        } else if (!pending('colonize', targetId)) attempt('colonize', { siteId: targetId });
        continue;
      }
      if (!state.hungerMarine) continue;
      if (source.reserve < 1000) attempt('reserve', { siteId: sourceId, value: 1000 });
      if (!source.importPriority && source.biomass < 600) attempt('supply', { siteId: sourceId });
      const delivered = state.hungerMarine.passages.find(j => j.targetId === targetId && ['delivered', 'landed'].includes(j.status));
      if (delivered) {
        const carrier = state.forces.groups.find(g => g.id === delivered.groupId);
        if (carrier?.location.kind === 'site' && carrier.location.siteId !== targetId && !carrier.operationId && !state.projects.some(p => p.groupId === carrier.id)) {
          const queue = [[carrier.location.siteId]], seen = new Set(queue[0]);
          while (queue.length) {
            const path = queue.shift();
            if (path.at(-1) === targetId) { if (path.length > 1) attempt('group-move', { groupId: carrier.id, siteId: path[1] }); break; }
            for (const next of at(path.at(-1)).neighbors) if (!seen.has(next) && at(next).discovered && !isRemoteRoute(path.at(-1), next)) { seen.add(next); queue.push([...path, next]); }
          }
          continue;
        }
        const faction = target.owner && state.campaign.factions[target.owner];
        if (faction && !faction.treaty) {
          if (faction.relation < -15) attempt('diplomatic-gift', { id: target.owner });
          else attempt('treaty', { id: target.owner });
        } else if (!pending('colonize', targetId)) attempt('colonize', { siteId: targetId });
        continue;
      }
      if (state.hungerMarine.passages.some(j => j.targetId === targetId && ['preparing', 'travelling'].includes(j.status))) continue;
      // These paid local organs preserve energy and attention while preparing
      // the ship-like anatomy; no globally installed nursery is borrowed.
      if (!build('collector', 3, sourceId) || !build('feeder', 2, sourceId) || !build('heart', 1, sourceId) || !build('conduit', 1, sourceId) || !build('senses', 1, sourceId) || !build('cortex', 1, sourceId) || !build('nursery', 1, sourceId)) continue;
      let ready = true;
      for (const kind of ['osmotic-skin', 'swimming-nursery']) {
        const structure = state.hungerMarine.structures.find(j => j.siteId === sourceId && j.kind === kind && ['building', 'active', 'suspended'].includes(j.status));
        if (!structure) attempt('life-hunger-marine-build', { kind, siteId: sourceId });
        if (structure?.status !== 'active') { ready = false; break; }
      }
      if (!ready) continue;
      const formId = target.discovered && target.owner && !state.campaign.factions[target.owner]?.treaty ? 'envoy' : 'scout';
      const candidates = state.forces.groups.filter(g => g.actorId === 'player' && g.formId === formId && g.location.kind === 'site' && g.location.siteId === sourceId && !g.operationId && !state.forces.reservations.some(r => r.groupIds.includes(g.id)));
      if (!candidates.length && !pending('creature', formId, sourceId)) attempt('creature', { id: formId, siteId: sourceId });
      const group = candidates.find(g => g.readiness >= .35);
      if (group) {
        const quote = marinePassageQuote(state, sourceId, targetId, group.id);
        if (quote.load > hungerMarineAccess(state, sourceId).capacity) {
          const raft = state.hungerMarine.structures.find(j => j.siteId === sourceId && j.kind === 'surface-raft' && ['building', 'active', 'suspended'].includes(j.status));
          if (!raft) {
            const result = act(state, 'life-hunger-marine-build', { kind: 'surface-raft', siteId: sourceId });
            if (!result.ok && /room/.test(result.message)) build('conduit', source.organs.conduit + 1, sourceId);
            else if (result.ok) milestones.push({ time: state.elapsed, action: 'life-hunger-marine-build', kind: 'surface-raft', siteId: sourceId });
          }
        } else attempt('life-hunger-marine-passage', { sourceId, targetId, groupId: group.id });
      }
    }
  };
  return { driver, milestones, blockers };
}

/** The cooperative baseline chooses and funds both current policies after its
 * first actual marine arrival; the inherited regional label is not evidence. */
export function createCooperativeHungerDriver({ onMilestone } = {}) {
  let lastSecond = -1;
  const milestones = [], observed = new Set();
  const driver = state => {
    if (state.event || state.lifeStory?.pending || state.ending || state.elapsed < lastSecond + 1 || !state.hungerMarine?.passages.some(p => ['delivered', 'landed', 'used', 'unloaded'].includes(p.status))) return;
    lastSecond = state.elapsed;
    const policy = state.hungerSovereignty;
    const command = (action, payload) => { const result = act(state, action, payload); if (result.ok) milestones.push({ time: state.elapsed, action, ...payload }); return result; };
    if (!policy.pending && policy.strategy !== 'cultivation') command('life-hunger-policy-strategy', { id: 'cultivation', sourceId: 'hollow' });
    else if (!policy.pending && policy.government !== 'partnership') command('life-hunger-policy-government', { id: 'partnership', sourceId: 'hollow' });
    else if (!policy.pending && policy.pairing?.id !== 'cultivation-partnership') {
      const source = state.sites.find(t => t.owned && t.population > 0 && t.owner && t.biomass >= Math.max(80, t.reserve) + 25);
      if (source) command('life-hunger-policy-pairing', { id: 'cultivation-partnership', choice: 'habitat-first', siteId: source.id });
    }
    if (policy.pairing?.id === 'cultivation-partnership' && !observed.has('paid cooperative government')) {
      observed.add('paid cooperative government'); resourceInvariants(state); onMilestone?.('paid cooperative government', state);
    }
    if (policy.pairing?.id === 'cultivation-partnership') {
      const service = state.hungerServices.jobs.find(j => j.siteId === 'city' && j.kind === 'water' && ['building', 'active', 'suspended'].includes(j.status));
      if (!service) {
        const result = command('life-hunger-service-build', { kind: 'water', siteId: 'city' });
        if (!result.ok && /room/.test(result.message) && !state.projects.some(p => p.kind === 'build' && p.target === 'conduit' && p.siteId === 'city')) command('build', { id: 'conduit', siteId: 'city' });
      }
      if (service?.status === 'active' && service.serviceSeconds >= 120 && !observed.has('maintained public water')) {
        observed.add('maintained public water'); resourceInvariants(state); onMilestone?.('maintained public water', state);
      }
    }
  };
  return { driver, milestones };
}

/** Paid political and feeding continuations of a genuinely earned export.
 * Capturing established civic roots keeps their recorded owners and residents;
 * the unified branch's later assimilation is a separate explicit action. */
export function continueHungerRegime(opening, { government, maxSeconds = 6000, onMilestone, onProgress } = {}) {
  assert.ok(['dominion', 'unified'].includes(government));
  const state = restoreGame(structuredClone(opening.state || opening));
  const start = state.elapsed, wallStart = performance.now(), cpuStart = process.cpuUsage(), milestones = [], blockers = new Map(), observed = new Set();
  const sites = ['coast', 'floodplain', 'granary'];
  const at = id => state.sites.find(s => s.id === id);
  const organById = new Map(ORGANS.map(o => [o.id, o])), discoveryById = new Map(DISCOVERIES.map(d => [d.id, d]));
  const attempt = (action, payload = {}) => {
    const result = act(state, action, payload), key = `${action}:${payload.id || payload.kind || ''}:${payload.siteId || ''}`;
    if (result.ok) { blockers.delete(key); if (action !== 'feed') milestones.push({ time: state.elapsed, action, ...payload }); }
    else blockers.set(key, result.message);
    return result;
  };
  const pending = (kind, id, siteId) => state.projects.some(p => p.kind === kind && p.target === id && (!siteId || p.siteId === siteId));
  function ensure(id, count = 1, siteId = 'hollow', ancestors = []) {
    assert.ok(!ancestors.includes(id), `Cyclic prerequisite ${id}`);
    const organ = organById.get(id), definition = organ || discoveryById.get(id);
    assert.ok(definition, `Unknown definition ${id}`);
    if (organ ? at(siteId).organs[id] >= count : state.discoveries.includes(id)) return true;
    if (pending(organ ? 'build' : 'research', id, organ ? siteId : null)) return false;
    for (const requirement of definition.requires || []) {
      if (organById.has(requirement) && state.organs[requirement]) continue;
      if (!ensure(requirement, 1, 'hollow', [...ancestors, id])) return false;
    }
    if (organ && anatomyBuildReason(state, at(siteId), id)) {
      const support = ['conduit', 'relay', 'carrier_gate', 'worldroot'].map(key => organById.get(key)).filter(o => o && o.id !== id && !pending('build', o.id, siteId) && (o.requires || []).every(req => organById.has(req) ? state.organs[req] > 0 : state.discoveries.includes(req)) && !anatomyBuildReason(state, at(siteId), o.id)).sort((a, b) => a.cost * 1.25 ** at(siteId).organs[a.id] - b.cost * 1.25 ** at(siteId).organs[b.id]);
      if (support[0]) attempt('build', { id: support[0].id, siteId });
      return false;
    }
    attempt(organ ? 'build' : 'research', organ ? { id, siteId } : { id });
    return false;
  }
  function mark(label) {
    if (observed.has(label)) return;
    observed.add(label); resourceInvariants(state);
    assert.deepEqual(restoreGame(structuredClone(state)), state, `${label}: earned export round-trips`);
    milestones.push({ label, elapsed: state.elapsed }); onMilestone?.(label, state);
  }
  let latestView = null;
  for (let tick = 0; state.elapsed - start < maxSeconds && !state.ending; tick++) {
    guardEarned(state, 'regime', { actions: milestones.slice(-8), blockers: [...blockers].slice(-8) });
    resolveSupplementalStory(state);
    if (state.event) {
      const choice = state.event.choices.find(c => ['listen', 'consider', 'wait', 'continue', 'observe'].includes(c.id)) || state.event.choices[0];
      assert.equal(attempt('choice', { id: choice.id }).ok, true);
      continue;
    }
    assert.ok(sites.every(id => at(id).owned), 'The genuine connected opening must retain all three civic roots.');
    for (const t of state.sites.filter(s => s.owned && s.act !== 5)) attempt('feed', { siteId: t.id });
    ensure('solar', 3, 'hollow'); ensure('deepcortex', 3, 'hollow');
    ensure('solar', 2, 'cinderbelt'); ensure('reef', 4, 'cinderbelt'); ensure('deepcortex', 1, 'cinderbelt');
    const military = ensure('bulwark', 1, 'hollow');
    for (const id of sites) {
      const t = at(id);
      if (t.reserve < 1000) attempt('reserve', { siteId: id, value: 1000 });
      if (!t.importPriority && t.biomass < 800) attempt('supply', { siteId: id });
      if (!ensure('solar', 1, id) || !ensure('reef', 2, id) || !ensure('cortex', 1, id) || !ensure('mobile_nursery', 1, id) || !military) continue;
      const local = state.forces.groups.filter(g => g.actorId === 'player' && g.formId === 'colossus' && g.location.kind === 'site' && g.location.siteId === id);
      if (local.length < (id === 'coast' ? 2 : 1) && !pending('creature', 'colossus', id)) attempt('creature', { id: 'colossus', siteId: id });
      for (const group of local) if (group.biomass < 100) attempt('group-supply', { groupId: group.id, amount: 150 });
      if (local.length && !state.forces.occupations.some(o => o.siteId === id && o.actorId === 'player') && !state.dominion.jobs.some(j => j.siteId === id)) attempt('dominion-appropriate', { siteId: id, confirm: true });
    }
    const occupations = state.forces.occupations.filter(o => o.actorId === 'player' && sites.includes(o.siteId));
    const policy = state.hungerSovereignty;
    if (occupations.length === 3) {
      mark('three actual occupations');
      if (!policy.pending && policy.government !== government) attempt('life-hunger-policy-government', { id: government, sourceId: 'hollow' });
      else if (!policy.pending && policy.strategy !== 'conversion') attempt('life-hunger-policy-strategy', { id: 'conversion', sourceId: 'hollow' });
      else if (!policy.pending && policy.pairing?.id !== `conversion-${government}`) attempt('life-hunger-policy-pairing', { id: `conversion-${government}`, choice: government === 'dominion' ? 'kept-subjects' : 'efficient-digestion', siteId: government === 'dominion' ? 'coast' : 'hollow' });
    }
    if (policy.strategy === 'conversion' && policy.government === government && policy.pairing?.id === `conversion-${government}`) {
      mark(`paid conversion ${government}`);
      const domainMode = government === 'dominion' ? 'tribute' : 'convert';
      if (!state.hungerDomains.jobs.some(j => j.domainId === 'south_america')) {
        const expedition = state.forces.groups.filter(g => g.actorId === 'player' && g.formId === 'colossus' && g.location.kind === 'site' && g.location.siteId === 'coast' && !g.operationId && g.readiness >= .9 && g.biomass >= 100 && !state.forces.reservations.some(r => r.groupIds.includes(g.id)));
        if (expedition.length >= 2) {
          const result = attempt('life-hunger-domain-start', { domainId: 'south_america', mode: domainMode, siteId: 'coast', areaKm2: .1, groupIds: [expedition[1].id], confirm: true });
          if (!result.ok && /room/.test(result.message)) ensure('conduit', at('coast').organs.conduit + 1, 'coast');
        }
      }
      const domain = state.hungerDomains.jobs.find(j => j.domainId === 'south_america' && j.mode === domainMode && j.status === 'completed');
      if (domain) mark(`completed inaugural ${domainMode} expedition`);
      for (const id of sites) {
        const territory = state.hungerSwarm.territories.find(t => t.siteId === id);
        if (state.hungerSwarm.jobs.some(j => j.siteId === id && j.status === 'building')) continue;
        if (!territory?.footholdJobId) {
          const result = attempt('life-hunger-swarm-foothold', { siteId: id });
          if (!result.ok && /protection/.test(result.message)) attempt('life-hunger-swarm-breach', { siteId: id, confirm: true });
        } else if (territory.convertedStock < 600) attempt('life-hunger-swarm-convert', { siteId: id });
        else if (!territory.nurseryJobId) attempt('life-hunger-swarm-nursery', { siteId: id });
        else if (id === 'coast' && !state.hungerSwarm.traits.some(t => t.traitId === 'tidal-fold' && t.status === 'installed')) attempt('life-hunger-swarm-evolve', { siteId: id, traitId: 'tidal-fold' });
        else if (government === 'unified' && id === 'coast' && at(id).population > 0) attempt('life-hunger-swarm-assimilate', { siteId: id, confirm: true });
        if (government === 'dominion') {
          const quota = policy.tributes[id];
          if (!quota?.active && !quota?.pending) attempt('life-hunger-policy-quota', { siteId: id, amount: 50 });
          // A depleted civic treasury cannot magically meet the posted quota.
          // Exercise actual arrears enforcement once per subject when a real
          // payment exists, preserving its cost, industrial loss and resistance.
          if (quota?.paid < 1 && quota.arrears > 0 && state.campaign.factions[quota.civicId].biomass >= 1) attempt('life-hunger-policy-enforce', { siteId: id });
        }
      }
    }
    if (tick % 30 === 0) {
      latestView = getView(state);
      if (latestView.hungerSwarm.qualification.qualified) mark('maintained invasive swarm');
      const quotasPaid = sites.every(id => policy.tributes[id]?.paid >= 1 && policy.tributes[id]?.cycles >= 1);
      if (government === 'dominion' && quotasPaid) mark('real invoiced tribute collected');
      if (government === 'unified' && state.hungerSwarm.losses.some(l => l.population > 0)) mark('actual community assimilated');
      const domainDone = state.hungerDomains.jobs.some(j => j.domainId === 'south_america' && j.mode === (government === 'dominion' ? 'tribute' : 'convert') && j.status === 'completed');
      const done = domainDone && latestView.hungerSwarm.qualification.qualified && (government === 'dominion' ? quotasPaid && latestView.configurations.dominion.qualified : state.hungerSwarm.losses.some(l => l.population > 0));
      if (done) { const cpu = process.cpuUsage(cpuStart); return { completed: true, state, milestones, cpuSeconds: (cpu.user + cpu.system) / 1e6, wallSeconds: (performance.now() - wallStart) / 1000, simulatedSeconds: state.elapsed - start }; }
    }
    if (tick % 600 === 0) onProgress?.({ elapsed: state.elapsed, simulatedSeconds: state.elapsed - start, government, occupations: occupations.length, policy: { strategy: policy.strategy, government: policy.government }, blockers: [...blockers].slice(-15) }, state);
    step(state, 1);
  }
  return { completed: false, state, milestones, report: { elapsed: state.elapsed, government, ending: state.ending, blockers: [...blockers], swarm: (latestView || getView(state)).hungerSwarm.qualification, dominion: (latestView || getView(state)).configurations.dominion } };
}

/** Shared continuous earned opening for alternate, unmodified exports. */
export function playConnectedHungerOpening({ opening, maxSeconds = 30000, onMilestone, onProgress } = {}) {
  const start = performance.now(), cpuStart = process.cpuUsage(), milestones = [];
  const record = (label, state) => { milestones.push({ label, elapsed: state.elapsed }); onMilestone?.(label, state); };
  const marine = createMarineCampaignDriver({ onMilestone: record });
  const cooperative = createCooperativeHungerDriver({ onMilestone: record });
  let lastProgress = 0;
  const earned = opening || playMicroscopicOpening({ onMilestone: (entry, state) => record(entry.label, state) });
  let result = playStellarJourney({ opening: earned, maxSeconds, withCommissioning: true, withPassengers: true,
    onMilestone: record,
    onTick: (s, context) => {
      marine.driver(s, context); cooperative.driver(s);
      if (s.elapsed - lastProgress >= 600) { lastProgress = s.elapsed; onProgress?.({ elapsed: s.elapsed, blockers: [...marine.blockers].slice(-12) }, s); }
    },
  });
  result = completeCooperativeServices(result, { onMilestone: record });
  assert.equal(result.state.microbialOrigin.legacy, false);
  assert.ok(result.state.hungerMarine.passages.some(p => p.status === 'used'));
  assert.equal(result.state.hungerSovereignty.strategy, 'cultivation');
  assert.equal(result.state.hungerSovereignty.government, 'partnership');
  assert.equal(result.state.hungerSovereignty.pairing?.id, 'cultivation-partnership');
  const cpu = process.cpuUsage(cpuStart);
  return { ...result, cpuSeconds: (cpu.user + cpu.system) / 1e6, wallSeconds: (performance.now() - start) / 1000, milestones: [...result.milestones, ...marine.milestones, ...cooperative.milestones, ...milestones] };
}

export function completeCooperativeServices(opening, { maxSeconds = 900, onMilestone } = {}) {
  const state = restoreGame(structuredClone(opening.state || opening)), start = state.elapsed;
  const cooperative = createCooperativeHungerDriver({ onMilestone });
  while (state.elapsed - start < maxSeconds && !state.ending) {
    guardEarned(state, 'services');
    resolveSupplementalStory(state);
    if (state.event) {
      const choice = state.event.choices.find(c => ['listen', 'consider', 'wait', 'continue', 'observe'].includes(c.id)) || state.event.choices[0];
      assert.equal(act(state, 'choice', { id: choice.id }).ok, true); continue;
    }
    cooperative.driver(state);
    for (const t of state.sites.filter(t => t.owned && t.act !== 5)) act(state, 'feed', { siteId: t.id });
    if (state.hungerServices.jobs.some(j => j.kind === 'water' && j.status === 'active' && j.serviceSeconds >= 120)) {
      resourceInvariants(state); assert.deepEqual(restoreGame(structuredClone(state)), state);
      return { ...opening, state, milestones: [...(opening.milestones || []), ...cooperative.milestones] };
    }
    step(state, 1);
  }
  assert.fail(`Cooperative service stalled: ${JSON.stringify(getView(state).hungerServices)}`);
}
