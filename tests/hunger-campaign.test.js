import { emitEarned } from './helpers/earned-progress.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { playMicroscopicOpening } from './helpers/hunger-campaign-player.js';

test('fresh microscopic life earns the same physical adult through public actions', () => {
  const opening = playMicroscopicOpening();
  const { state: s, milestones } = opening;
  assert.equal(s.elapsed > 200, true);
  assert.equal(s.microbialOrigin.routeId, 'marine');
  assert.deepEqual(s.microbialOrigin.jobs.map(j => j.id), ['thaw', 'colony-marine', 'habitat', 'tissue', 'emerge']);
  assert.equal(s.microbialOrigin.seedLivingMassKg, 1e-14);
  assert.equal(milestones[0].storedFoodKg, 12e-12);
  assert.ok(s.microbialOrigin.investedLivingMassKg > 1.9);
  assert.ok(s.stats.gathered > s.stats.spent);
  assert.equal(s.sites.filter(t => t.owned).length, 1);
  assert.equal(s.sites.find(t => t.owned).organs.heart, 0);
  assert.equal(s.hungerSovereignty.strategy, null);
  assert.equal(s.hungerSovereignty.government, null);
});

// Lean earned release acceptance, never part of a thousand-test repeat loop:
// LONG_HUNGER_V023=release node --test tests/hunger-campaign.test.js
// LONG_HUNGER_V023=cooperative,dominion,unified node --test tests/hunger-campaign.test.js
// One fresh opening is shared by exported alternatives; histories, capital,
// ownership, discoveries, populations and proofs are never injected.
const requested = (process.env.LONG_HUNGER_V023 || '').split(',').filter(Boolean);
const selected = requested.includes('release') ? ['cooperative', 'dominion', 'unified'] : requested;
assert.ok(selected.every(name => ['cooperative', 'dominion', 'unified'].includes(name)));

test('connected hunger campaigns reach earned late victories', { skip: !selected.length, timeout: 1800000 }, async t => {
  const { playConnectedHungerOpening, continueHungerRegime } = await import('./helpers/hunger-campaign-player.js');
  const { continueInheritanceJourney } = await import('./helpers/inheritance-player.js');
  const { restoreGame, getView } = await import('../src/engine.js');
  const { writeFileSync, mkdirSync } = await import('node:fs');
  const directory = process.env.LONG_HUNGER_V023_SNAPSHOTS;
  if (directory) mkdirSync(directory, { recursive: true });
  const save = (label, state) => {
    if (directory) writeFileSync(`${directory}/${label.replaceAll(' ', '-')}.json`, JSON.stringify(state));
    emitEarned({ milestone: label, elapsed: state.elapsed });
  };
  const started = performance.now();
  const opening = playConnectedHungerOpening({ onMilestone: save, onProgress: report => emitEarned(report) });
  const preserved = JSON.stringify(opening.state);
  for (const name of selected) await t.test(name, () => {
    emitEarned({branch:name,event:'start'});
    const regime = name === 'cooperative' ? opening : continueHungerRegime(opening, { government: name, onMilestone: (label, state) => save(`${name}-${label}`, state), onProgress: report => emitEarned(report) });
    if (name !== 'cooperative') assert.equal(regime.completed, true, JSON.stringify(regime.report));
    const result = continueInheritanceJourney(regime, { resolution: 'separate', dominion: name === 'dominion', expectedConfiguration: name === 'unified' ? 'host' : undefined, inheritanceInstructions: name === 'cooperative' ? undefined : { priority: 'consume', natives: 'rule', autonomy: 'bound' }, maxSeconds: 10000, onProgress: report => emitEarned({branch:name,report}) });
    assert.equal(result.completed, true, JSON.stringify(result.report));
    const s = result.state, view = getView(s);
    assert.equal(s.ending.kind, 'inheritance');
    assert.equal(s.late.outcome.resolution, 'separate');
    assert.equal(s.late.outcome.legacy, false);
    assert.equal(s.microbialOrigin.legacy, false);
    assert.equal(s.microbialOrigin.jobs.filter(j => j.status === 'completed').length, 5);
    assert.ok(s.hungerMarine.passages.filter(p => p.status === 'used').length >= 4);
    assert.deepEqual(restoreGame(structuredClone(s)), s);
    if (name === 'cooperative') {
      assert.deepEqual(s.late.outcome.configurations, ['partnership']);
      assert.equal(s.hungerSovereignty.strategy, 'cultivation');
      assert.equal(s.hungerSovereignty.government, 'partnership');
      assert.ok(s.hungerServices.jobs.some(j => j.kind === 'water' && j.serviceSeconds >= 120 && j.processed > 0));
      assert.ok(s.settlements.programs.some(p => p.siteId === 'cinderbelt'));
    } else {
      assert.deepEqual(s.late.outcome.inheritance, { priority: 'consume', natives: 'rule', autonomy: 'bound' });
      assert.equal(s.hungerSovereignty.strategy, 'conversion');
      assert.equal(s.hungerSovereignty.government, name);
      assert.equal(view.hungerSwarm.qualification.qualified, true);
      const domain = s.hungerDomains.jobs.find(j => j.domainId === 'south_america' && j.mode === (name === 'dominion' ? 'tribute' : 'convert'));
      assert.equal(domain.status, 'completed');
      assert.ok(domain.affectedArea >= .1 - 1e-7);
      assert.ok(domain.initialCapital > 0 && domain.cost > 330 && domain.returnProgress > 0);
      if (name === 'dominion') {
        assert.ok(s.late.outcome.configurations.includes('dominion'));
        assert.equal(view.configurations.dominion.qualified, true);
        for (const id of ['coast', 'floodplain', 'granary']) {
          assert.ok(s.hungerSovereignty.tributes[id].paid >= 1);
          assert.ok(s.hungerSovereignty.tributes[id].cycles >= 1);
          assert.ok(s.sites.find(t => t.id === id).population > 0);
        }
        assert.equal(domain.residentsLost, 0);
        assert.ok(domain.tributeTaken > 0 && domain.cargoDelivered > 0);
      } else {
        assert.deepEqual(s.late.outcome.configurations, ['host']);
        assert.equal(s.settlements.programs.length, 0, 'pure conversion needs no cooperative settlement');
        assert.ok(s.hungerSwarm.losses.some(l => l.population > 0));
        assert.ok(domain.materialConsumed > 0 && domain.convertedCapital > 0);
      }
    }
    save(`${name}-victory`, s);
    emitEarned({ branch: name, totalSimulatedSeconds: s.elapsed, spent: s.stats.spent, configurations: s.late.outcome.configurations });
  });
  assert.equal(JSON.stringify(opening.state), preserved, 'alternate continuations leave their earned common opening unchanged');
  emitEarned({ wallSeconds: (performance.now() - started) / 1000, openingSeconds: opening.state.elapsed });
});
