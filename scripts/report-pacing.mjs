#!/usr/bin/env node
// Opt-in, deterministic regional cadence probe. No source mutations or fixture grants.
// Baseline decisions mirror tests/helpers/campaign-player.js at 1653d97.
import assert from 'node:assert/strict';
import { createGame, act, getView, step } from '../src/engine.js';
import { resourceInvariants, positionGroup, exploreToward } from '../tests/helpers/campaign-player.js';
const site = (state, id = 'hollow') => state.sites.find(s => s.id === id);
const round = n => Math.round(n * 1000) / 1000;
export function measure(resolution, policy, { includeState = false } = {}) {
  const state = createGame();

  const milestones = [];
  const counts = {}, failures = new Map(), checkpoints = [];
  let manualIncome = 0, automatedIncome = 0, projectProgressSeconds = 0, noProjectProgressSeconds = 0;
  let firstAutomation = null, lastProgress = 0, lastSignature = '', nextCheckpoint = 300;
  const attempt = (action, payload = {}) => {
    const before = state.totalGathered;
    const result = act(state, action, payload);
    if (result.ok) {
      counts[action] = (counts[action] || 0) + 1;
      if (action === 'feed') manualIncome += state.totalGathered - before;
      else milestones.push({ time: state.elapsed, action, ...payload });
    } else {
      const key = `${action}:${payload.id || payload.siteId || ''}: ${result.message}`;
      failures.set(key, (failures.get(key) || 0) + 1);
    }
    return result.ok;
  };
  attempt('stance', { id: 'conceal' });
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
    if (state.event?.id === 'identity_name') attempt('choice', { id: 'wait' });
    if (state.event?.id.startsWith('story_')) {
      const choices = getView(state).story.pending.choices;
      const exit = choices.find(c => c.harmless && !c.disabledReason) || choices.find(c => c.exit && !c.disabledReason);
      assert.ok(exit, 'Story retains an ordinary legal exit');
      assert.ok(attempt('choice', { id: exit.id }));
    }
    if(state.event?.id==='city_crisis'&&(!state.campaign.path||!state.discoveries.includes('canopy')))attempt('choice',{id:'wait'});
    if (state.event) {
      const choices = state.event.choices;
      const preferred = choices.find(choice => /observe|accept|speak|defend|stand|remember|protect|continue/i.test(`${choice.id} ${choice.label}`)) || choices[0];
      assert.ok(attempt('choice', { id: preferred.id }));
    }
    if (tick % 4 === 0 && !state.ending) {
      if (policy === 'active' || (counts.feed || 0) < 2) {
        for (const location of state.sites.filter(entry => entry.owned)) {
          if (policy === 'active' || (counts.feed || 0) < 2) attempt('feed', { siteId: location.id });
        }
      }
      if (['low-growth','low-adapt'].includes(policy) && state.organs.collector) {
        buildTo('feeder', state.organs.cortex ? (policy === 'low-adapt' ? 4 : 6) : 2);
        buildTo('collector', state.organs.cortex ? (policy === 'low-adapt' ? 4 : 5) : 2);
        if (state.discoveries.includes('rooting')) buildTo('conduit', 2);
      }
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
          else if (!site(state, siteId).owned) attempt('colonize', { siteId });
        }
        for (const location of state.sites.filter(entry => entry.owned && entry.id !== 'hollow')) {
          if (['low-colony','low-adapt'].includes(policy)) buildTo('feeder', 1, location.id);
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
    if (state.organs.feeder && firstAutomation === null) firstAutomation = state.elapsed;
    const signature = JSON.stringify([state.discoveries, state.organs, state.creatures, state.sites.map(s => [s.discovered, s.owned]), state.campaign.path]);
    if (signature !== lastSignature) { lastProgress = state.elapsed; lastSignature = signature; }
    const progressBefore = new Map(state.projects.map(p => [p.id, p.progress]));
    const before = state.totalGathered, elapsedBefore = state.elapsed;
    step(state, 0.25);
    automatedIncome += state.totalGathered - before;
    const progressed = state.projects.some(p => p.progress > (progressBefore.get(p.id) ?? p.progress)) || progressBefore.size > state.projects.length;
    if (progressed) projectProgressSeconds += state.elapsed - elapsedBefore;
    else noProjectProgressSeconds += state.elapsed - elapsedBefore;
    if (state.elapsed >= nextCheckpoint) {
      checkpoints.push({ seconds: state.elapsed, biomass: round(state.biomass), automatedIncome: round(automatedIncome), feeds: counts.feed || 0, projects: state.projects.map(p => p.target) });
      nextCheckpoint += 300;
    }
    if (tick % 100 === 0) resourceInvariants(state);
  }
  resourceInvariants(state);
  const view = getView(state);
  assert.ok(policy === 'active' || counts.feed === 2, 'Low-input policy has exactly two successful feeds');
  assert.equal(projectProgressSeconds + noProjectProgressSeconds, state.elapsed);
  return {
    ...(includeState ? { state } : {}),
    resolution, policy, reached: state.campaign.path === resolution, elapsed: state.elapsed,
    ending: state.ending?.kind || null, firstAutomation, counts,
    successfulActions: Object.values(counts).reduce((a,b) => a+b, 0),
    deliberateNonFeedActions: Object.entries(counts).filter(([k]) => k !== 'feed').reduce((a,[,b]) => a+b,0),
    manualIncome: round(manualIncome), automatedIncome: round(automatedIncome),
    projectProgressSeconds, noProjectProgressSeconds,
    secondsSinceStructuralProgress: state.campaign.path ? 0 : round(state.elapsed - lastProgress),
    discoveries: state.discoveries, projects: state.projects.map(p => ({ kind:p.kind, target:p.target, progress:round(p.progress), duration:p.duration })),
    sites: state.sites.filter(s => s.owned).map(s => ({ id:s.id, biomass:round(s.biomass), feedstock:round(s.feedstock), health:round(s.health), organs:s.organs, gather:round(view.siteRates[s.id]?.gather || 0), netRate:round(view.siteRates[s.id]?.biomassRate || 0), limitation:view.siteRates[s.id]?.limitation })),
    resolutions: view.resolutions, checkpoints,
    mostFrequentRejectedProbes: [...failures].sort((a,b) => b[1]-a[1]).slice(0,12),
    finalActions: milestones.slice(-12),
  };
}



if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
const results = [];
for (const resolution of ['partnership','dominion','exodus']) {
  for (const policy of ['active','low-fixed','low-growth','low-colony','low-adapt']) {
    const result = measure(resolution, policy);
    results.push(result);
    console.error(`${resolution}/${policy}: ${result.reached ? 'reached' : 'bounded stop'} at ${result.elapsed}s; ${result.counts.feed || 0} feeds; ${result.deliberateNonFeedActions} other actions; ${result.automatedIncome} automatic biomass`);
  }
}
console.log(JSON.stringify({ schema:1, scope:'regional transition only', baseline:'1653d97', boundSeconds:4000, integrationStepSeconds:0.25, decisionIntervalSeconds:1, results }, null, 2));

}
