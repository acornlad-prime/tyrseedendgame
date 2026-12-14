/** Restartable public-command driver. Adapters decide strategy; this module does
 * not repair state, import historical saves, suppress actors, or award evidence. */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, appendFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createGame, restoreGame, act, step, getView, ORGANS, DISCOVERIES } from '../../src/engine.js';
import { anatomyBuildReason } from '../../src/anatomy.js';
import { hungerSovereigntyEffects } from '../../src/hunger-sovereignty.js';
import { resourceInvariants, positionGroup, exploreToward } from '../../tests/helpers/campaign-player.js';
import { pathRow, assessPath } from './fresh-path-matrix.mjs';
export const digest = value => createHash('sha256').update(value).digest('hex');
function atomic(path, bytes) { writeFileSync(`${path}.tmp`, bytes); renameSync(`${path}.tmp`, path); }
function revision() { return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); }
export class FreshPathDriver {
  constructor({ rowId, output, resume = false }) {
    this.row = pathRow(rowId); this.output = output; mkdirSync(output, { recursive: true });
    this.checkpoint = join(output, 'checkpoint.json.gz'); this.events = join(output, 'events.jsonl');
    if (resume) {
      assert(existsSync(this.checkpoint), 'Resume requires this row’s own checkpoint.');
      this.record = JSON.parse(gunzipSync(readFileSync(this.checkpoint)));
      assert.equal(this.record.rowId, rowId); assert.equal(this.record.provenance.kind, 'independent-fresh-createGame');
      assert.equal(this.record.provenance.initialElapsed, 0); assert.equal(this.record.provenance.initialStage, 'frozen');
      this.state = restoreGame(this.record.state); this.record.state = this.state;
      this.verifyJournal();
    } else {
      assert(!existsSync(this.checkpoint) && !existsSync(this.events), 'Fresh start requires an unused output directory; use explicit resume for this life.');
      this.state = createGame(this.row.origin);
      assert.equal(this.state.elapsed, 0); assert.equal(this.state.microbialOrigin.stage, 'frozen');
      this.record = { format: 1, rowId, provenance: { kind: 'independent-fresh-createGame', runId: randomUUID(), origin: this.row.origin, initialElapsed: 0, initialStage: 'frozen', initialStateSha256: digest(JSON.stringify(this.state)), createdAt: new Date().toISOString() }, state: this.state, revisions: [], progress: {}, evidence: { stances: [] }, counts: { succeeded: 0, failed: 0, steps: 0 }, blockers: {}, sequence: 0, eventHash: '', milestones: [], status: 'running' };
      this.log('fresh-start', this.record.provenance);
    }
    const sha = revision(); if (this.record.revisions.at(-1)?.sha !== sha) this.record.revisions.push({ sha, elapsed: this.state.elapsed });
    this.save();
  }
  log(kind, detail) {
    const entry = { sequence: ++this.record.sequence, elapsed: this.state.elapsed, kind, detail, previous: this.record.eventHash };
    const hash = digest(JSON.stringify(entry)); appendFileSync(this.events, `${JSON.stringify({ ...entry, hash })}\n`); this.record.eventHash = hash;
  }
  verifyJournal() {
    const lines = readFileSync(this.events, 'utf8').trim().split('\n').filter(Boolean); let previous = '', sequence = 0;
    for (const line of lines) { const { hash, ...entry } = JSON.parse(line); assert.equal(entry.previous, previous); assert.equal(entry.sequence, ++sequence); assert.equal(hash, digest(JSON.stringify(entry))); previous = hash; }
    assert.equal(sequence, this.record.sequence, 'Journal/checkpoint disagree; do not silently replay an uncertain action.'); assert.equal(previous, this.record.eventHash);
  }
  at(id = this.row.origin) { return this.state.sites.find(t => t.id === id); }
  pending(kind, id, siteId) { return this.state.projects.some(p => p.kind === kind && p.target === id && (!siteId || p.siteId === siteId)); }
  view() { return getView(this.state, { includePlanning: false }); }
  command(action, payload = {}) {
    const key = JSON.stringify([action, payload]); const result = act(this.state, action, payload);
    if (result.ok) {
      this.record.counts.succeeded++; delete this.record.blockers[key]; this.log('command', { action, payload, message: result.message });
      if (action === 'life-hunger-policy-pairing') { const p = this.state.hungerSovereignty.pairing; this.record.evidence.stances.push({ pairId: p.id, choice: p.choice, sourceId: p.sourceId, paid: p.paid, elapsed: this.state.elapsed, observedSeconds: 0, effects: hungerSovereigntyEffects(this.state, this.at(p.sourceId)), biomassAtSelection: this.at(p.sourceId).biomass }); }
    } else {
      this.record.counts.failed++; const old = this.record.blockers[key];
      if (!old || old.message !== result.message) this.log('blocked', { action, payload, message: result.message });
      this.record.blockers[key] = { message: result.message, firstAt: old?.firstAt ?? this.state.elapsed, lastAt: this.state.elapsed, count: (old?.count || 0) + 1 };
      // Bound checkpoint metadata, not the immutable external evidence journal.
      const keys = Object.keys(this.record.blockers); if (keys.length > 160) delete this.record.blockers[keys[0]];
    }
    return result;
  }
  attempt(action, payload = {}) { return this.command(action, payload).ok; }
  tick(seconds = 1) {
    assert(Number.isFinite(seconds) && seconds > 0 && seconds <= 300);
    const before = this.state.elapsed, p = this.state.hungerSovereignty.pairing;
    step(this.state, seconds); this.record.counts.steps++;
    if (p && this.state.elapsed > before) { const evidence = this.record.evidence.stances.findLast(r => r.pairId === p.id && r.choice === p.choice && r.elapsed === p.changedAt); if (evidence) { evidence.observedSeconds += this.state.elapsed - before; evidence.lastBiomass = this.at(p.sourceId)?.biomass; evidence.lastObservedAt = this.state.elapsed; } }
    return this.state.elapsed - before;
  }
  milestone(id, detail = {}) { if (this.record.milestones.some(m => m.id === id)) return; const m = { id, elapsed: this.state.elapsed, detail }; this.record.milestones.push(m); this.log('milestone', m); console.log(JSON.stringify(m)); this.save(); }
  ensure(id, count = 1, siteId = this.row.origin, ancestors = []) {
    assert(!ancestors.includes(id), `Circular prerequisite ${id}`); const organ = ORGANS.find(o => o.id === id), def = organ || DISCOVERIES.find(d => d.id === id); assert(def, `Unknown anatomy/discovery ${id}`);
    if (organ ? this.at(siteId).organs[id] >= count : this.state.discoveries.includes(id)) return true;
    if (this.pending(organ ? 'build' : 'research', id, organ ? siteId : undefined) || (def.act || 1) > this.state.campaign.act) return false;
    for (const required of def.requires || []) if (!this.state.organs[required] && !this.ensure(required, 1, this.row.origin, [...ancestors, id])) return false;
    if (id === 'heavy_frames' && !this.ensure('extractor', 1, this.row.origin, [...ancestors, id])) return false;
    if (organ && anatomyBuildReason(this.state, this.at(siteId), id)) {
      const support = ['conduit', 'relay', 'carrier_gate', 'worldroot'].map(key => ORGANS.find(o => o.id === key)).filter(o => o && o.id !== id && (o.act || 1) <= this.state.campaign.act && this.at(siteId).organs[o.id] < 12 && !this.pending('build', o.id, siteId) && (o.requires || []).every(req => this.state.organs[req] > 0 || this.state.discoveries.includes(req)) && !anatomyBuildReason(this.state, this.at(siteId), o.id)).sort((a, b) => a.cost * 1.25 ** this.at(siteId).organs[a.id] - b.cost * 1.25 ** this.at(siteId).organs[b.id]);
      if (support[0]) this.attempt('build', { id: support[0].id, siteId }); return false;
    }
    this.attempt(organ ? 'build' : 'research', organ ? { id, siteId } : { id }); return false;
  }
  creature(id, count = 1, siteId = this.row.origin) { if (this.state.forces.groups.filter(g => g.actorId === 'player' && g.formId === id).reduce((n, g) => n + g.capital.length, 0) >= count) return true; if (!this.pending('creature', id, siteId)) this.attempt('creature', { id, siteId }); return false; }
  explore(id) { return exploreToward(this.state, id, this.attempt.bind(this)); }
  position(form, id) { return positionGroup(this.state, form, id, this.attempt.bind(this)); }
  microscopicOpening() {
    const m = this.state.microbialOrigin; if (m.stage === 'emerged') return true;
    if (m.stage !== 'frozen' && !m.surveyed) this.attempt('life-microbe-sense');
    if (m.stage !== 'frozen' && this.state.elapsed >= m.nextSipAt) this.attempt('life-microbe-feed');
    if (!m.jobs.some(j => j.status === 'building')) this.attempt('life-microbe-start', { id: { frozen: 'thaw', cell: `colony-${this.row.microbialRoute}`, colony: 'habitat', habitat: 'tissue', tissue: 'emerge' }[m.stage] });
    return false;
  }
  summary() { return { validationMode: this.record.validationMode || 'earned', assistance: this.record.assistance || null, rowId: this.row.id, provenance: this.record.provenance, revisions: this.record.revisions, elapsed: this.state.elapsed, status: this.record.status, ending: this.state.ending, assessment: assessPath(this.row, this.state, this.record.evidence), counts: this.record.counts, milestones: this.record.milestones, blockers: this.record.blockers, sequence: this.record.sequence, eventHash: this.record.eventHash }; }
  save() {
    resourceInvariants(this.state); assert.deepEqual(restoreGame(structuredClone(this.state)), this.state, 'Native checkpoint must round-trip without repair.');
    const assessment = assessPath(this.row, this.state, this.record.evidence);
    if (assessment.complete) this.record.status = 'completed'; else if (this.state.ending) this.record.status = this.state.ending.kind === 'extinction' ? 'lost' : 'terminal-incomplete';
    const bytes = gzipSync(JSON.stringify(this.record)); atomic(this.checkpoint, bytes); atomic(join(this.output, 'report.json'), JSON.stringify({ ...this.summary(), checkpointSha256: digest(bytes) }, null, 2) + '\n');
  }
  async runSlice(adapter, { wallSeconds = 60, stepSeconds = 1, saveEverySeconds = 20 } = {}) {
    assert(wallSeconds > 0 && wallSeconds <= 110); assert(stepSeconds > 0 && stepSeconds <= 300);
    const start = performance.now(); let saved = start;
    this.record.status = 'running';
    try {
      while ((performance.now() - start) / 1000 < wallSeconds && !this.state.ending) {
        // Adapter must handle pending stories explicitly. No silent choice or flag injection.
        const result = await adapter(this);
        if (result?.blocked) { this.record.status = 'blocked'; this.log('adapter-blocked', { reason: result.blocked }); break; }
        if (result?.yield) break;
        if (this.state.paused || this.state.event || this.state.lifeStory?.pending || this.state.livingEarthStory?.pending || this.state.earthPressureStory?.pending) { this.record.status = 'decision-needed'; this.log('decision-needed', { event: this.state.event?.id, lifeStory: this.state.lifeStory?.pending?.id }); break; }
        this.tick(stepSeconds);
        if ((performance.now() - saved) / 1000 >= saveEverySeconds) { this.save(); saved = performance.now(); }
      }
    } catch (error) { this.record.status = 'blocked'; this.log('exception', { message: error.message }); this.save(); throw error; }
    this.save(); return this.summary();
  }
}

/** Cooperative-era economic building blocks, without hardcoded later policy.
 * Story choices and regional resolution prerequisites remain adapter-owned. */
export function advanceFreshFoundation(d, { sites = ['marsh', 'quarry'], interval = 10 } = {}) {
  if (!d.microscopicOpening()) return { phase: 'microscopic' };
  const s = d.state, p = d.record.progress;
  d.milestone('microscopic-emergence', { route: s.microbialOrigin.routeId });
  if (s.elapsed < (p.foundationThinkAt ?? -Infinity) + interval) return { phase: 'foundation' };
  p.foundationThinkAt = s.elapsed;
  if (s.stance !== 'conceal') d.attempt('stance', { id: 'conceal' });
  if (d.at().organs.feeder < 2 && s.elapsed >= (p.foundationFeedAt ?? -Infinity) + 15) { d.attempt('feed', { siteId: d.row.origin }); p.foundationFeedAt = s.elapsed; }
  for (const [id, count] of [['feeder', 2], ['collector', 3], ['senses', 1], ['cortex', 2], ['rooting', 1], ['language', 1], ['defense', 1], ['nursery', 1], ['shell', 1], ['conduit', 1]]) d.ensure(id, count);
  d.creature('scout');
  for (const id of sites) {
    const t = d.at(id); if (!t.discovered) d.explore(id); else if (!t.owned && !d.pending('colonize', id)) d.attempt('colonize', { siteId: id });
    if (!t.owned) continue;
    if (t.reserve !== 200) d.attempt('reserve', { siteId: id, value: 200 });
    if (!t.importPriority) d.attempt('supply', { siteId: id });
    for (const [organ, count] of [['collector', 2], ['feeder', 2], ['heart', 1], ['conduit', 1]]) d.ensure(organ, count, id);
  }
  return { phase: 'foundation', regionalReady: !!s.campaign.path };
}
