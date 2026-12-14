/** v0.20 bounded public-engine acceptance. An active player, not a pacing benchmark.
 * Fresh runs and unmodified earned-checkpoint continuations never grant material,
 * actors, knowledge, outcomes or elapsed work. Prepared scenarios live in tests.
 */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { createGame, act, step, getView, restoreGame } from '../src/engine.js';
import { resourceInvariants } from '../tests/helpers/campaign-player.js';
import { experienceBodySpecimenModel } from '../src/experience-body.js';

export const at = (s, id) => s.sites.find(t => t.id === id);
export const view = s => getView(s, { includePlanning: false });
export const near = (a, b, label = 'conservation') => assert.ok(Math.abs(a - b) < 1e-6, `${label}: ${a} != ${b}`);
export const sha = bytes => createHash('sha256').update(bytes).digest('hex');
export function loadEarned(path) {
  const bytes = readFileSync(path), raw = JSON.parse(bytes), input = raw.state || raw;
  assert.ok([18, 19].includes(input.version), 'Use a verified schema18/19 source, never patch an invalid checkpoint');
  const state = restoreGame(structuredClone(input));
  resourceInvariants(state);
  assert.deepEqual(restoreGame(structuredClone(state)), state, 'the imported checkpoint restores exactly');
  return { state, provenance: { classification: 'earned-checkpoint-continuation', path: resolve(path), sha256: sha(bytes), sourceSchema: input.version, sourceElapsed: input.elapsed, sourceProvenance: raw.provenance || null } };
}
let activeCampaign = null;
export class PublicCampaign {
  constructor(state, { provenance = { classification: 'prepared-native-scenario' }, output = null } = {}) {
    activeCampaign = this;
    this.state = state; this.output = output; this.provenance = provenance;
    this.actions = []; this.times = []; this.checkpoints = []; this.start = state.elapsed;
  }
  command(action, payload = {}, { reject = false } = {}) {
    const s = this.state, before = { biomass: s.biomass, gathered: s.totalGathered, spent: s.stats.spent, recovered: s.stats.recovered, elapsed: s.elapsed };
    const previous = reject ? structuredClone(s) : null;
    const result = act(s, action, payload);
    this.actions.push({ time: s.elapsed, action, payload: structuredClone(payload), ok: result.ok, message: result.message || '', before, after: { biomass: s.biomass, gathered: s.totalGathered, spent: s.stats.spent, recovered: s.stats.recovered, elapsed: s.elapsed } });
    if (reject) { assert.equal(result.ok, false, `${action} must reject`); assert.deepEqual(s, previous, `${action} refusal must be atomic`); }
    else assert.equal(result.ok, true, `${action} ${JSON.stringify(payload)}: ${result.message}`);
    return result;
  }
  settle() {
    const s = this.state;
    // Never auto-keep an earned ending: new finales must execute their stages.
    for (let i = 0; i < 10 && !s.ending; i++) {
      if (s.event) {
        const choices = s.event.id.startsWith('story_') ? view(s).story.pending.choices : s.event.choices;
        const c = choices.find(c => c.harmless && !c.disabledReason) || choices.find(c => c.exit && !c.disabledReason) || choices.find(c => ['wait', 'listen', 'consider', 'continue', 'observe'].includes(c.id) && !c.disabledReason) || choices.find(c => !c.disabledReason);
        assert.ok(c, `Legal response needed to ${s.event.id}`); this.command('choice', { id: c.id }); continue;
      }
      if (s.lifeStory.pending) { this.command('life-story-defer'); continue; }
      if (s.paused && !s.experienceFinales.aftermath && s.experienceFinales.resolution?.status !== 'planning') this.command('pause');
      break;
    }
    const c = s.lineage?.compact;
    if (this.maintainCompact && !s.event && !s.lifeStory.pending && !s.ending && !s.experienceFinales.aftermath && c?.status === 'active' && c.terms.id === 'provision' && s.elapsed >= c.nextDueAt - 60) this.command('mother-clause-pay', { sourceKind: 'site', siteId: c.siteId, recipientId: c.recipientId });
  }
  until(condition, seconds = 600, label = 'condition') {
    const s = this.state, beginning = s.elapsed, deadline = beginning + seconds;
    for (let ticks = 0; !condition() && s.elapsed < deadline && ticks < seconds * 4 + 200; ticks++) {
      this.settle(); assert.equal(s.ending, null, `${label}: life ended unexpectedly`);
      const before = s.elapsed; step(s, .25);
      if (s.elapsed <= before) assert.ok(condition(), `${label}: time is blocked at ${s.elapsed}, pending=${s.lifeStory.pending?.threadId}, event=${s.event?.id}, finale=${s.experienceFinales.resolution?.status}`);
    }
    this.times.push({ from: beginning, to: s.elapsed, requestedBound: seconds, label });
    assert.ok(condition(), `${label} not reached by ${s.elapsed}: ${JSON.stringify(view(s).experienceWorld.jobs)}`);
    this.settle(); return s;
  }
  pass(seconds, label = 'public time') { const end = this.state.elapsed + seconds; return this.until(() => this.state.elapsed >= end, seconds + 1, label); }
  native(label) {
    const s = this.state; resourceInvariants(s);
    assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))), s, `${label}: native state must restore exactly`);
    const before = structuredClone(s), first = view(s); assert.deepEqual(view(s), first); assert.deepEqual(s, before, 'views stay pure');
    const bytes = JSON.stringify({ provenance: this.provenance, state: s });
    const record = { label, elapsed: s.elapsed, sha256: sha(bytes), bytes: Buffer.byteLength(bytes) };
    if (this.output) {
      const occurrence = this.checkpoints.filter(c => c.label === label).length + 1;
      record.path = `${this.output}-${label.replaceAll(/[^a-zA-Z0-9-]/g, '-')}${occurrence > 1 ? `-${occurrence}` : ''}.json`;
      writeFileSync(record.path, bytes);
    }
    this.checkpoints.push(record); return s;
  }
  finish(result = {}) {
    this.native('state');
    const report = { version: '0.20.0', provenance: this.provenance, startedAt: this.start, endedAt: this.state.elapsed, simulatedSeconds: this.state.elapsed - this.start, result, actions: this.actions, timeTransitions: this.times, checkpoints: this.checkpoints };
    if (this.output) writeFileSync(`${this.output}.json`, JSON.stringify(report, null, 2));
    return { state: this.state, report };
  }
}
export function runFreshOpening({ origin = 'hollow', output } = {}) {
  const p = new PublicCampaign(createGame(origin), { output, provenance: { classification: 'fresh-schema19-public-life', origin, sourceSchema: 19, sourceElapsed: 0 } }), s = p.state;
  const beforeBody = experienceBodySpecimenModel(s, view(s));
  p.command('stance', { id: 'conceal' });
  // Finite local hand-feeding is an ordinary costed choice, never an injection.
  while (at(s, origin).biomass < 420) p.command('feed', { siteId: origin });
  p.command('life-plan-create', { goalId: 'shore', layoutId: 'compact', siteId: origin, researchSiteId: origin, vesselId: null, budget: 500, reserve: 24, researchReserve: 24, provision: 0 });
  const plan = s.experiencePlans.plans.at(-1);
  p.command('life-plan-approve', { id: plan.id });
  p.until(() => plan.status === 'completed' || plan.status === 'paused', 900, 'fresh paid shore plan');
  assert.equal(plan.status, 'completed', plan.reason);
  assert.ok(plan.spent > 0 && plan.receipts.length >= 5);
  for (const id of ['feeder', 'collector', 'heart', 'senses', 'cortex']) assert.ok(at(s, origin).organs[id]);
  assert.ok(s.discoveries.includes('rooting'));
  const afterBody = experienceBodySpecimenModel(s, view(s));
  assert.ok(afterBody.embodiment.collecting > beforeBody.embodiment.collecting);
  assert.ok(afterBody.embodiment.rooting > beforeBody.embodiment.rooting);
  assert.equal(afterBody.embodiment.originMemory.siteId, origin);
  p.native('paid-shore');
  // A second paid plan is interrupted by an explicit player decision. The
  // already committed normal project survives; no unfinished body is certified.
  while (at(s, origin).biomass < 320) p.command('feed', { siteId: origin });
  p.command('life-plan-create', { goalId: 'nursery', layoutId: 'compact', siteId: origin, researchSiteId: origin, vesselId: null, budget: 500, reserve: 24, researchReserve: 24, provision: 0 });
  const nursery = s.experiencePlans.plans.at(-1); p.command('life-plan-approve', { id: nursery.id });
  p.until(() => nursery.receipts.length > 0 || nursery.status === 'paused', 60, 'second plan starts real paid work');
  assert.ok(nursery.receipts.length, nursery.reason);
  const paid = nursery.spent, projectIds = s.projects.map(j => j.id);
  p.command('life-plan-cancel', { id: nursery.id });
  p.until(() => !s.projects.some(j => projectIds.includes(j.id)), 200, 'already paid project survives plan cancellation');
  assert.equal(nursery.status, 'cancelled'); near(nursery.spent, paid);
  return p.finish({ planStatus: plan.status, planSpent: plan.spent, planReceipts: plan.receipts, cancelledPlanSpent: nursery.spent, anatomy: at(s, origin).organs, phenotype: afterBody.embodiment.description });
}
function worldJob(p, action, payload) {
  p.settle(); p.command(action, payload); const j = p.state.experienceWorld.jobs.at(-1); assert.equal(j.status, 'building');
  p.native(`paid-${j.id}`); p.until(() => j.status !== 'building', 700, `${j.kind} ${j.target}`); assert.equal(j.status, 'complete', j.reason); return j;
}
export function runEarnedWorld({ checkpoint, output, mysteryId = 'double_breath', dilemmaId = 'reed_meal', mode = 'preserve' }) {
  const input = loadEarned(checkpoint), p = new PublicCampaign(input.state, { provenance: input.provenance, output }), s = p.state;
  p.native('imported'); p.settle();
  const mystery = view(s).experienceWorld.mysteries.find(d => d.id === mysteryId); assert.ok(mystery, `Missing discovered mystery ${mysteryId}`);
  const site = at(s, mystery.siteId), before = site.biomass;
  p.command('life-explore-survey', { id: mysteryId, approach: 'observe' });
  near(site.biomass, before - 24); const cancelled = s.experienceWorld.jobs.at(-1);
  p.pass(4, 'partial paid investigation'); const refund = (cancelled.cost - cancelled.actorPaid) * (1 - cancelled.progress / cancelled.duration), stock = site.biomass;
  p.command('life-explore-cancel', { id: cancelled.id }); near(site.biomass, stock + refund); assert.ok(cancelled.progress > 0 && cancelled.progress < cancelled.duration); p.native('cancelled-survey');
  worldJob(p, 'life-explore-survey', { id: mysteryId, approach: 'observe' });
  const option = view(s).experienceWorld.mysteries.find(d => d.id === mysteryId).options.find(o => o.id === 'solo');
  if (!option.learned) { p.command('life-explore-study', { id: mysteryId, knowledge: option.knowledge }); p.until(() => s.lifeWorld.discoveries.some(d => d.id === option.knowledge), 700, 'paid discovery behind the interpretation'); }
  const installed = worldJob(p, 'life-explore-install', { id: mysteryId, option: 'solo' });
  const asset = s.experienceWorld.assets.find(a => a.jobId === installed.id); p.pass(5, 'real service and upkeep'); assert.ok(asset.upkeepPaid > 0 && asset.serviceSeconds > 0);
  p.command('life-explore-install', { id: mysteryId, option: 'solo' }, { reject: true });
  if (mode === 'preserve') {
    const d = view(s).experienceWorld.dilemmas.find(d => d.id === dilemmaId); assert.ok(d);
    if (!d.learned) { p.command('life-explore-study', { id: dilemmaId, knowledge: d.knowledge }); p.until(() => s.lifeWorld.discoveries.some(k => k.id === d.knowledge), 700, 'paid preservation knowledge'); }
    const preserved = worldJob(p, 'life-explore-preserve', { id: dilemmaId }); p.pass(5);
    assert.equal(view(s).experienceWorld.dilemmas.find(d => d.id === dilemmaId).protectedStock, 600);
    assert.ok(s.experienceWorld.assets.find(a => a.jobId === preserved.id).upkeepPaid > 0);
  } else {
    const d = view(s).experienceWorld.dilemmas.find(d => d.id === dilemmaId), source = at(s, d.siteId), stock = source.feedstock, biomass = source.biomass;
    p.command('policy-feed', { id: 'consume' });
    p.command('life-explore-consume', { id: dilemmaId }); near(source.feedstock, stock - 600); near(source.biomass, biomass - 30);
    const meal = s.experienceWorld.dilemmas.find(d => d.id === dilemmaId).consume;
    p.until(() => meal.status !== 'working', 700, 'finite appetite payment and yield'); assert.equal(meal.status, 'complete'); near(meal.processed, 600); near(meal.yielded, 480);
    p.command('life-explore-consume', { id: dilemmaId }, { reject: true }); p.command('life-explore-preserve', { id: dilemmaId }, { reject: true });
  }
  return p.finish({ mysteryId, dilemmaId, mode, world: s.experienceWorld });
}
export function chooseBond(p, id, choice) { p.settle(); p.command('life-bond-open', { id }); p.command('life-bond-choice', { id: `${id}:${choice}` }); return p.state.experienceBonds.records.at(-1); }
export function runEarnedBonds({ checkpoint, output }) {
  const input = loadEarned(checkpoint), p = new PublicCampaign(input.state, { provenance: input.provenance, output }), s = p.state;
  p.native('imported'); p.settle();
  chooseBond(p, 'room-name', 'rain');
  const giftBefore = s.stats.spent; chooseBond(p, 'bottle-table', 'gift'); near(s.stats.spent, giftBefore + 60);
  chooseBond(p, 'daughter-advice', 'cultivate'); p.pass(90, 'earlier advice becomes a later paid possibility');
  // The first daughter's existing holding is undamaged. Earlier advice opens a
  // real, voluntary repair option; it must not manufacture damage or free aid.
  p.command('life-bond-open', { id: 'daughter-drawing' });
  p.command('life-bond-choice', { id: 'daughter-drawing:help' }, { reject: true });
  p.command('life-bond-close');
  const drawing = s.governance.agreements.some(a => a.asset?.kind === 'watershed' && a.siteIds.includes(s.campaign.daughters[1].holdings[0])) ? 'joint-grid' : 'watershed';
  const offer = chooseBond(p, 'second-daughter', drawing); assert.equal(offer.receipt.playerPaid, drawing === 'watershed' ? 150 : 200); assert.equal(offer.receipt.partnerPaid, drawing === 'watershed' ? 100 : 120);
  p.native('paid-joint-drawing'); const agreement = s.governance.agreements.find(a => a.id === offer.receipt.id);
  p.until(() => !!agreement.asset, 900, 'daughter’s drawing becomes a real jointly owned service');
  const group = s.forces.groups.find(g => g.actorId === 'player' && g.formId === 'warden' && g.location.kind === 'site' && g.location.siteId === 'reservoir');
  assert.ok(group, 'use a real existing commanded watch, never mint one');
  p.command('group-supply', { groupId: group.id, amount: 120 });
  if (!s.governance.agreements.some(a => a.kind === 'daughter-compact' && a.status === 'active' && a.participants.includes(offer.actorId))) p.command('daughter-compact', { id: offer.actorId });
  p.command('group-move', { id: group.id, siteId: offer.siteId });
  p.until(() => group.location.kind === 'site' && group.location.siteId === offer.siteId, 300, 'actual existing watch travels to her holding');
  p.until(() => !s.campaign.daughters.find(d => d.id === offer.actorId).project, 400, 'she finishes autonomous work before volunteering extra help');
  p.command('group-supply', { groupId: group.id, amount: 40 }, { reject: true });
  const localBefore = at(s, offer.siteId).biomass, stockBefore = group.biomass, spentBefore = s.stats.spent;
  const provision = chooseBond(p, 'sisters-border', 'provision');
  near(at(s, offer.siteId).biomass, localBefore - 40, 'her own real local contribution');
  near(group.biomass, stockBefore + 40, 'real carried provisions'); near(s.stats.spent, spentBefore, 'no player charge for her offer');
  assert.equal(provision.receipt.playerPaid, 0); assert.equal(provision.receipt.partnerPaid, 40);
  p.native('earned-voluntary-provisions');
  chooseBond(p, 'daughter-offer', 'offer'); const aid = s.experienceBonds.records.at(-1); assert.equal(aid.receipt.fundedAt, null);
  p.command('life-bond-fund', { id: aid.id }); p.native('funded-incoming-aid');
  const record = s.federation.records.find(r => r.id === aid.receipt.id);
  p.until(() => ['completed', 'cancelled', 'lost'].includes(record.status), 900, 'daughter’s own help physically arrives'); assert.equal(record.status, 'completed', record.reason);
  assert.ok(record.contributions.some(c => c.actorId !== 'player' && c.delivered === 80));
  p.command('life-bond-fund', { id: aid.id }, { reject: true });
  return p.finish({ bonds: s.experienceBonds, aid: record, provision: provision.receipt, agreement: agreement.id });
}
export function fundJointPartner(p, id, siteId) {
  const s = p.state, partnerId = at(s, siteId).owner, need = id === 'watershed' ? 100 : 120;
  const bank = s.campaign.factions[partnerId];
  if (bank.biomass >= need) return;
  p.command('joint-pledge', { id, siteId, partnerId });
  const pledge = s.civicCommitments.pledges.find(x => x.actorId === partnerId && x.siteId === siteId && x.targetId === id && x.status === 'saving') || s.civicCommitments.pledges.at(-1);
  for (let gifts = 0; pledge.held + bank.biomass < need - 1e-7 && gifts < 8; gifts++) {
    if (bank.giftCooldown > 0) p.until(() => bank.giftCooldown <= 0, 500, 'ordinary civic gift cooldown');
    p.command('diplomatic-gift', { id: partnerId }); p.pass(.25, 'actual matching share enters civic earmark');
  }
  assert.ok(pledge.held + bank.biomass >= need - 1e-7, 'the actual civic partner must own its share');
}
export function runEarnedChallenge({ checkpoint, output, kind }) {
  const input = loadEarned(checkpoint), p = new PublicCampaign(input.state, { provenance: input.provenance, output }), s = p.state; p.native('imported'); p.settle();
  for (const j of [...s.projects].filter(j => j.kind === 'finale')) p.command('cancel', { id: j.id });
  const params = kind === 'commonwealth' ? { sourceId: 'reservoir', targetId: 'marsh', thirdId: 'quarry' } : kind === 'partnership' ? { sourceId: 'metropolis', targetId: 'granary' } : { sourceId: 'coast', targetId: 'floodplain', thirdId: 'granary' };
  let r = s.experienceFinales.challenges.find(r => r.kind === kind && ['active', 'completed'].includes(r.status));
  if (!r) { p.command('life-finale-start', { kind, ...params }); r = s.experienceFinales.challenges.at(-1); }
  for (const stage of kind === 'commonwealth' ? ['watch-1', 'watch-2'] : kind === 'partnership' ? ['water', 'grid'] : ['terms-0', 'terms-1', 'terms-2']) {
    if (r.receipts.some(x => x.step === stage)) continue;
    if (kind === 'partnership') fundJointPartner(p, stage === 'water' ? 'watershed' : 'joint-grid', stage === 'water' ? r.sourceId : r.targetId);
    p.command('life-finale-work', { id: r.id, step: stage }); p.native(`paid-${stage}`);
  }
  p.until(() => r.status === 'completed', 1800, `${kind} new commitments and sustained service`);
  assert.ok(r.receipts.every(x => x.amount > 0 && x.finished)); assert.equal(r.service, 60);
  return p.finish({ challenge: r });
}


export function runEarnedFinale({ checkpoint, output, resolution }) {
  const input = loadEarned(checkpoint), p = new PublicCampaign(input.state, { provenance: input.provenance, output }), s = p.state;
  p.maintainCompact = true; p.native('imported'); p.settle();
  if (!s.experienceFinales.resolution) {
    for (const j of [...s.projects].filter(j => j.kind === 'finale')) p.command('cancel', { id: j.id });
    p.command('life-finale-inspect', { siteId: 'cinderbelt' });
    p.native('before-new-inheritance'); p.command('finale', { id: resolution }); p.native('new-paid-inheritance');
    p.until(() => !!s.experienceFinales.resolution?.pendingEnding, 700, 'new paid inheritance hands off to staged resolution');
  }
  const r = s.experienceFinales.resolution; assert.equal(r.kind, resolution); const originalEnding = structuredClone(r.pendingEnding);
  assert.equal(s.ending, null); p.native('earned-staged-handoff');
  const v = s.fleet.vessels.find(v => v.ownerId === 'player' && v.controllerId === 'player' && v.body.built && v.role === 'ark');
  if (resolution === 'join' && !at(s, s.lineage.compact.recipientId).discovered) {
    // A signed port address is not field knowledge. Visit its actual shore, then
    // return to the neighboring owned source before committing new cargo.
    if (s.paused) p.command('pause');
    for (const targetId of [ ...(v.body.location === 'cinderbelt' ? ['pelagos'] : []), s.lineage.compact.recipientId, 'pelagos' ]) {
      p.command('fleet-voyage', { vesselId: v.id, targetId }); p.until(() => !v.body.voyage, 600, 'paid reconnaissance of the agreed port'); p.native(`reconnaissance-${targetId}`);
    }
  }
  const params = resolution === 'replace' ? { sourceId: 'cradle' } : resolution === 'resist' ? { sourceId: 'pelagos', targetId: 'cinderbelt' } : resolution === 'bargain' ? { sourceId: 'metropolis' } : { sourceId: resolution === 'join' ? v.body.location : 'cinderbelt', targetId: resolution === 'join' ? s.lineage.compact.recipientId : 'pelagos', vesselId: v.id };
  if (r.status === 'planning') p.command('life-finale-configure', { id: r.id, ...params });
  p.settle();
  const work = (stage, more = {}) => p.command('life-finale-work', { id: r.id, step: stage, ...more });
  const done = stage => r.receipts.some(x => x.step === stage);
  if (resolution === 'replace') {
    for (const stage of ['collector', 'feeder', 'nursery']) if (!done(stage)) { work(stage); p.native(`new-${stage}`); }
  } else if (resolution === 'resist') {
    if (v.body.location === r.sourceId && v.body.biomass > 1300 && at(s, r.sourceId).biomass < 1800) p.command('fleet-unload', { vesselId: v.id, amount: 1000, reserve: 300 });
    if (!done('wall')) work('wall');
    if (!done('defense')) {
      const groups = s.forces.groups.filter(g => g.actorId === 'player' && g.location.kind === 'site' && g.location.siteId === r.sourceId && !g.operationId && g.capital.length && g.formId === 'colossus'); assert.ok(groups.length);
      work('defense', { groupIds: groups.map(g => g.id) });
    }
  } else if (resolution === 'bargain') {
    if (!done('water')) { fundJointPartner(p, 'watershed', r.sourceId); work('water'); }
    if (!done('clause') && s.lineage.compact.terms.id === 'provision') work('clause', { paymentSiteId: 'pelagos' });
  } else {
    if (!done('load')) work('load');
    if (resolution === 'separate' && !done('escort')) {
      let g = s.forces.groups.find(g => g.actorId === 'player' && g.location.kind === 'site' && g.location.siteId === r.sourceId && !g.operationId && g.capital.reduce((n, x) => n + x, 0) >= 70);
      if (!g) { const existing = new Set(s.forces.groups.map(g => g.id)); p.command('creature', { id: 'warden', siteId: r.sourceId }); p.until(() => s.forces.groups.some(g => !existing.has(g.id) && g.actorId === 'player'), 300, 'new paid escort'); g = s.forces.groups.find(g => !existing.has(g.id) && g.actorId === 'player'); }
      if (g.biomass < 120) p.command('group-supply', { groupId: g.id, amount: 120 });
      work('embark', { groupId: g.id });
    }
    p.native('paid-mobile-commitments');
    // Real authored links, each with its own ordinary passage, life support and consent.
    while (v.body.location !== r.targetId) {
      if (!v.body.voyage) {
        const next = at(s, v.body.location).neighbors.includes(r.targetId) ? r.targetId : 'pelagos';
        work('sail', { targetId: next }); p.native(`paid-passage-${next}`);
      }
      p.until(() => !v.body.voyage, 600, 'actual provisioned passage');
    }
    if (resolution === 'join') { if (!done('handover')) work('handover'); }
    else {
      for (let unloading = 0; r.delivered < 600 - 1e-6 && unloading < 10; unloading++) { work('unload'); p.pass(.25, 'source lots enter delivery proof'); }
      assert.ok(r.delivered >= 600 - 1e-6);
      const escort = r.receipts.find(x => x.step === 'escort'), group = s.forces.groups.find(g => g.id === escort.refId);
      if (group.location.kind === 'ark') work('disembark');
      if (group.biomass < 120) p.command('group-supply', { groupId: group.id, amount: 120 });
    }
  }
  p.native('paid-new-resolution');
  p.until(() => r.status === 'completed', 1200, 'new resolution stages and uninterrupted upkeep');
  assert.ok(r.receipts.length && r.receipts.every(x => x.finished)); assert.equal(r.service, 60);
  p.native('completed-new-resolution');
  const aftermath = s.experienceFinales.aftermath; assert.ok(aftermath); const physical = structuredClone(s.sites), time = s.elapsed;
  for (const siteId of aftermath.siteIds.slice(0, 2)) p.command('life-finale-visit', { siteId });
  p.command('life-finale-personal', { choice: 'listen' }); p.command('life-finale-end');
  assert.deepEqual(s.ending, originalEnding); assert.deepEqual(s.sites, physical); assert.equal(s.elapsed, time);
  p.command('life-rhythm-coda', { id: 'remember' });
  return p.finish({ resolution: r, ending: s.ending, aftermath, stagedCompletion: true, keptWithoutStages: false });
}


export function runLegacyVisits({ checkpoint, output }) {
  const input = loadEarned(checkpoint), p = new PublicCampaign(input.state, { provenance: input.provenance, output }), s = p.state;
  assert.equal(s.ending?.kind, 'inheritance'); assert.equal(s.experienceFinales.legacyCompleted, true); assert.equal(s.experienceFinales.resolution, null);
  const ending = structuredClone(s.ending), physical = structuredClone([s.sites, s.stats, s.fleet, s.lineage]), elapsed = s.elapsed;
  p.command('life-finale-aftermath'); const a = s.experienceFinales.aftermath;
  for (const siteId of a.siteIds.slice(0, 2)) p.command('life-finale-visit', { siteId });
  p.command('life-finale-personal', { choice: 'quiet' }); p.command('life-finale-end');
  p.command('life-finale-start', { kind: 'partnership', sourceId: 'metropolis', targetId: 'granary' }, { reject: true });
  assert.deepEqual(s.ending, ending); assert.deepEqual([s.sites, s.stats, s.fleet, s.lineage], physical); assert.equal(s.elapsed, elapsed);
  return p.finish({ legacyResolution: s.late.outcome.resolution, oldEndingPreserved: true, newlyEarnedStages: false });
}
export function auditExperienceReports(paths, { requireMatrix = false } = {}) {
  const results = [];
  const verifySource = source => {
    if (source?.path && source.sha256) { assert.ok(existsSync(source.path), `Missing exact original source ${source.path}`); assert.equal(sha(readFileSync(source.path)), source.sha256, `Source changed: ${source.path}`); }
    if (source?.sourceProvenance) verifySource(source.sourceProvenance);
  };
  for (const path of paths) {
    const bytes = readFileSync(path), report = JSON.parse(bytes), checkpoint = report.checkpoints.find(c => c.label === 'state');
    assert.ok(checkpoint?.path, `${path}: only finished reports belong in acceptance`);
    for (const saved of report.checkpoints) {
      assert.ok(saved.path, `${path}: checkpoint path is required`);
      const savedBytes = readFileSync(saved.path);
      assert.equal(sha(savedBytes), saved.sha256, `${path}: ${saved.label} checkpoint hash`);
      const savedRaw = JSON.parse(savedBytes), restored = restoreGame(savedRaw.state || savedRaw);
      resourceInvariants(restored); assert.deepEqual(restoreGame(structuredClone(restored)), restored);
      assert.equal(restored.elapsed, saved.elapsed);
    }
    const stateBytes = readFileSync(checkpoint.path); assert.equal(sha(stateBytes), checkpoint.sha256, `${path}: final checkpoint hash`);
    const raw = JSON.parse(stateBytes), s = restoreGame(raw.state || raw); resourceInvariants(s); assert.deepEqual(restoreGame(structuredClone(s)), s);
    verifySource(report.provenance); assert.ok(['fresh-schema19-public-life', 'earned-checkpoint-continuation'].includes(report.provenance.classification));
    if (report.result.stagedCompletion) {
      const r = s.experienceFinales.resolution;
      assert.equal(r.status, 'completed'); assert.equal(r.service, 60); assert.ok(r.receipts.length && r.receipts.every(x => x.finished));
      assert.equal(r.pendingEnding, null); assert.ok(s.experienceFinales.aftermath.finished); assert.ok(s.experienceFinales.aftermath.choice);
      assert.equal(s.ending.kind, 'inheritance'); assert.equal(s.late.outcome.resolution, r.kind);
      assert.equal(report.result.keptWithoutStages, false); assert.ok(!report.actions.some(a => a.action === 'life-finale-keep-ending'));
    }
    if (report.result.challenge) { const r = s.experienceFinales.challenges.find(r => r.id === report.result.challenge.id); assert.equal(r.status, 'completed'); assert.equal(r.service, 60); assert.ok(r.receipts.every(r => r.finished)); }
    if (report.result.oldEndingPreserved) { assert.equal(s.experienceFinales.resolution, null); assert.equal(report.result.newlyEarnedStages, false); }
    results.push({ path: resolve(path), reportSha256: sha(bytes), stateSha256: checkpoint.sha256, classification: report.provenance.classification, simulatedSeconds: report.simulatedSeconds, stagedResolution: report.result.stagedCompletion ? s.late.outcome.resolution : null, challenge: report.result.challenge?.kind || null, legacyResolution: report.result.legacyResolution || null, worldMode: report.result.mode || null, reciprocalAid: !!report.result.aid, freshPlan: report.result.planStatus === 'completed' });
  }
  if (requireMatrix) {
    assert.ok(results.some(r => r.freshPlan && r.classification === 'fresh-schema19-public-life'));
    for (const mode of ['preserve', 'consume']) assert.ok(results.some(r => r.worldMode === mode), `Missing paid ${mode} continuation`);
    assert.ok(results.some(r => r.reciprocalAid), 'Missing completed reciprocal aid');
    for (const kind of ['partnership', 'dominion']) assert.ok(results.some(r => r.challenge === kind), `Missing earned ${kind} challenge`);
    for (const kind of ['separate', 'resist', 'join', 'bargain', 'replace']) {
      assert.ok(results.some(r => r.stagedResolution === kind), `Missing genuine staged ${kind}`);
      assert.ok(results.some(r => r.legacyResolution === kind), `Missing preserved old ${kind}`);
    }
  }
  return { passed: true, reports: results.length, results };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), value = (key, fallback) => args.includes(key) ? args[args.indexOf(key) + 1] : fallback;
  const scenario = value('--scenario', 'fresh'), output = value('--output', `/tmp/lh-experience-${scenario}`), checkpoint = value('--checkpoint');
  mkdirSync(dirname(output), { recursive: true });
  try {
    if (scenario === 'audit') { const reportPaths = value('--reports', '').split(',').filter(Boolean); const result = auditExperienceReports(reportPaths, { requireMatrix: args.includes('--require-matrix') }); writeFileSync(`${output}.json`, JSON.stringify(result, null, 2)); console.log(JSON.stringify(result, null, 2)); process.exit(0); }
    const result = scenario === 'fresh' ? runFreshOpening({ output, origin: value('--origin', 'hollow') }) : scenario === 'world' ? runEarnedWorld({ checkpoint, output, mysteryId: value('--mystery', 'double_breath'), dilemmaId: value('--dilemma', 'reed_meal'), mode: value('--mode', 'preserve') }) : scenario === 'bonds' ? runEarnedBonds({ checkpoint, output }) : scenario === 'legacy' ? runLegacyVisits({ checkpoint, output }) : scenario === 'finale' ? runEarnedFinale({ checkpoint, output, resolution: value('--resolution', 'separate') }) : runEarnedChallenge({ checkpoint, output, kind: scenario });
    console.log(JSON.stringify({ passed: true, scenario, output, elapsed: result.state.elapsed, simulatedSeconds: result.report.simulatedSeconds, checkpoints: result.report.checkpoints, result: result.report.result }, null, 2));
  } catch (error) {
    if (activeCampaign) {
      writeFileSync(`${output}-failed-state.json`, JSON.stringify({ provenance: activeCampaign.provenance, state: activeCampaign.state }));
      writeFileSync(`${output}-failure.json`, JSON.stringify({ error: error.stack, provenance: activeCampaign.provenance, actions: activeCampaign.actions, timeTransitions: activeCampaign.times, checkpoints: activeCampaign.checkpoints }, null, 2));
    }
    console.error(error.stack); process.exitCode = 1;
  }
}
