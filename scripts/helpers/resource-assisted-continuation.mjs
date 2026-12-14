/** Test-only funding. Never imported by game code. Earned checkpoints are read-only. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, lstatSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import { restoreGame } from '../../src/engine.js';
import { resourceInvariants } from '../../tests/helpers/campaign-player.js';
import { digest } from './fresh-path-driver.mjs';
export const VALIDATION_MODE = 'resource-assisted-functional-not-earned';
const stateHash = state => digest(JSON.stringify(state));
/** Copy immutable parent source snapshots and audit sidecars, never stale reports. */
export function preserveParentEvidence({ source, output }) {
  source = resolve(source); output = resolve(output);
  assert.notEqual(source, output); assert(existsSync(output));
  const files = [];
  function collect(relative) {
    const path = join(source, relative), stat = lstatSync(path);
    assert(!stat.isSymbolicLink(), 'Evidence symlinks are not allowed.');
    if (stat.isDirectory()) for (const name of readdirSync(path)) collect(join(relative, name));
    else { assert(stat.isFile()); files.push(relative); }
  }
  if (existsSync(join(source, 'planetary-sources'))) collect('planetary-sources');
  for (const name of readdirSync(source)) {
    if (name.endsWith('.json') && !['report.json', 'planetary-report.json', 'checkpoint.json', 'parent-evidence-manifest.json'].includes(name)) collect(name);
  }
  const manifest = { source, purpose: 'Immutable parent evidence; not new assisted results.', files: [] };
  for (const file of files.sort()) {
    const bytes = readFileSync(join(source, file)), target = join(output, file);
    if (existsSync(target)) {
      assert(!lstatSync(target).isSymbolicLink());
      assert.equal(digest(readFileSync(target)), digest(bytes), 'Refusing to overwrite differing evidence: ' + file);
    } else {
      mkdirSync(dirname(target), { recursive: true }); writeFileSync(target, bytes, { flag: 'wx' });
    }
    manifest.files.push({ file, sha256: digest(bytes), bytes: bytes.length });
  }
  const manifestPath = join(output, 'parent-evidence-manifest.json');
  const content = JSON.stringify(manifest, null, 2) + '\n';
  if (existsSync(manifestPath)) assert.equal(readFileSync(manifestPath, 'utf8'), content, 'Parent evidence manifest changed.');
  else writeFileSync(manifestPath, content, { flag: 'wx' });
  return manifest;
}
export function forkAssistedCheckpoint({ source, output, allowExcludedTail = false }) {
  source = resolve(source); output = resolve(output);
  assert.notEqual(source, output);
  assert(!existsSync(output), 'Assisted output must be a new directory.');
  const bytes = readFileSync(join(source, 'checkpoint.json.gz'));
  const record = JSON.parse(gunzipSync(bytes));
  assert(!record.validationMode, 'Fork from an earned checkpoint, not another assisted branch.');
  resourceInvariants(record.state);
  assert.deepEqual(restoreGame(structuredClone(record.state)), record.state);
  const journalBytes = readFileSync(join(source, 'events.jsonl'));
  const lines = journalBytes.toString().trim().split('\n').filter(Boolean);
  let previous = '', sequence = 0;
  for (const line of lines) {
    const { hash, ...entry } = JSON.parse(line);
    assert.equal(entry.previous, previous); assert.equal(entry.sequence, ++sequence);
    assert.equal(hash, digest(JSON.stringify(entry))); previous = hash;
  }
  assert(lines.length >= record.sequence, 'Checkpoint extends beyond journal.');
  assert.equal(record.sequence ? JSON.parse(lines[record.sequence - 1]).hash : '', record.eventHash);
  const excluded = lines.length - record.sequence;
  assert(!excluded || allowExcludedTail, 'Journal has later events; explicit exclusion is required, never implicit replay.');
  record.validationMode = VALIDATION_MODE;
  record.assistance = {
    parent: { checkpointPath: join(source, 'checkpoint.json.gz'), checkpointSha256: digest(bytes), stateSha256: stateHash(record.state), journalSha256: digest(journalBytes), sequence: record.sequence, eventHash: record.eventHash, elapsed: record.state.elapsed },
    excludedJournalTail: { events: excluded, firstSequence: excluded ? record.sequence + 1 : null, reason: excluded ? 'Uncheckpointed events not replayed; original journal retained unchanged.' : null },
    externalInputs: [], totalExternalBiomass: 0,
    limitations: ['Does not validate earned affordability or pacing.', 'No population, consent, rights, discoveries, growth, completion, or transport receipts are granted.']
  };
  mkdirSync(output, { recursive: true });
  record.assistance.parentEvidence = preserveParentEvidence({ source, output });
  writeFileSync(join(output, 'events.jsonl'), lines.slice(0, record.sequence).join('\n') + (record.sequence ? '\n' : ''));
  writeFileSync(join(output, 'checkpoint.json.gz'), gzipSync(JSON.stringify(record)));
  writeFileSync(join(output, 'assisted-origin.json'), JSON.stringify({ validationMode: record.validationMode, provenance: record.provenance, ...record.assistance }, null, 2) + '\n');
  return { rowId: record.rowId, output, validationMode: record.validationMode, parent: record.assistance.parent };
}
export function grantSiteBiomass(driver, { siteId, amount, reason }) {
  assert([VALIDATION_MODE,'fixture-assisted-functional-not-earned'].includes(driver.record.validationMode), 'Funding requires a separately forked assisted checkpoint.');
  assert(Number.isFinite(amount) && amount > 0 && amount <= 1e9, 'Grant must be a positive finite bounded economic amount.');
  assert(typeof reason === 'string' && reason.trim(), 'State the resource wait bypassed.');
  const s = driver.state, site = s.sites.find(x => x.id === siteId);
  assert(site?.owned, 'Only already-owned stores may receive test funding.');
  assert(!s.campaign.daughters.some(m => ['entrusted', 'independent'].includes(m.status) && m.holdings.includes(siteId)), 'Cannot fund another authority through this helper.');
  const before = stateHash(s), beforeBalance = site.biomass;
  const candidate = structuredClone(s), target = candidate.sites.find(x => x.id === siteId);
  target.biomass += amount; candidate.biomass += amount;
  resourceInvariants(candidate);
  assert.deepEqual(restoreGame(structuredClone(candidate)), candidate, 'Funding must preserve exact native round-trip.');
  // Only the store and its aggregate change. Gathered, harvest and civic/planetary ledgers are untouched.
  site.biomass = target.biomass; s.biomass = candidate.biomass;
  const entry = { id: driver.record.assistance.externalInputs.length + 1, elapsed: s.elapsed, store: `sites.${siteId}.biomass`, resource: 'biomass', amount, beforeBalance, afterBalance: site.biomass, beforeStateSha256: before, afterStateSha256: stateHash(s), reason, accounting: 'External test input, not gathered income; reconcile separately from native earned counters.' };
  driver.record.assistance.externalInputs.push(entry);
  driver.record.assistance.totalExternalBiomass += amount;
  driver.log('external-test-resource-grant', entry);
  driver.save();
  return entry;
}
