import test from 'node:test';
import assert from 'node:assert/strict';
import { conflictRecoveryPanel, conflictRuinsPanel, parseConflictPreview } from '../src/living-conflict-ui.js';
function view() { return { livingConflict: { visible: true, picker: { sources: [{ id: 'source', name: 'Safe <home>' }], targets: [{ id: 'target', name: 'Known coast' }], groups: [{ id: 'g1', siteId: 'source', siteName: 'Safe home', name: 'Wardens', bodies: 2, readiness: .8 }], organs: [], connections: [], departures: [] }, options: [{ id: 'corridor', name: 'Protect a corridor', goal: 'Hold actual endpoints.', outcome: 'Existing people stay real.' }, { id: 'organ', name: 'Disable operating anatomy' }], objectives: [], ruins: [], cuts: [], work: [], plans: [] } }; }
const privateState = new Proxy({ selectedSite: 'source' }, { get(s, key) { if (key !== 'selectedSite') throw Error(`Private state read: ${String(key)}`); return s[key]; } });
test('conflict renderers use only projected data and never call native probes', () => {
 const v = view(), before = structuredClone(v), helpers = { quote() { throw Error('No render probe'); }, act() { throw Error('No render action'); } };
 const html = conflictRecoveryPanel(privateState, v, helpers); assert.match(html, /Safe &lt;home&gt;/); assert.match(html, /data-conflict-preview="true"/); assert.doesNotMatch(html, /data-action="life-conflict-corridor"/); assert.doesNotMatch(html, /Disable operating anatomy/); assert.deepEqual(v, before);
 assert.equal(conflictRuinsPanel(privateState, v, helpers), '');
});
test('only an explicit successful quote produces an exact objective confirmation', () => {
 const v = view(), payload = { sourceId: 'source', targetId: 'target', groupIds: ['g1'], targetGroupIds: ['g2'], support: 40, targetSupport: 55, withdrawAt: .5 }, helpers = { conflictPreview: { kind: 'corridor', payload, result: { ok: true, support: 95, attention: 4 }, time: 30 } };
 const html = conflictRecoveryPanel(privateState, v, helpers); assert.match(html, /95 kg/); assert.match(html, /Quoted at 30 seconds/); assert.match(html, /data-action="life-conflict-corridor"/); assert.ok(html.includes(`data-life-payload="${JSON.stringify(payload).replaceAll('"','&quot;')}"`));
 helpers.conflictPreview.result = { ok: false, message: 'A promise protects this route.' }; const failed = conflictRecoveryPanel(privateState, v, helpers); assert.doesNotMatch(failed, /data-action="life-conflict-corridor"/); assert.match(failed, /A promise protects this route/);
});
test('foreign operations expose only provided summaries and cannot be commanded', () => {
 const v = view(); v.livingConflict.objectives.push({ id: 'lo1', actorId: 'cities', name: 'Sever a connection', targetName: 'Known coast', goal: 'Reach a junction.', status: 'active', progress: null, supportRemaining: null, reason: 'Locally witnessed.' });
 const html = conflictRecoveryPanel(privateState, v); assert.match(html, /locally witnessed operation/); assert.doesNotMatch(html, /life-conflict-cancel|unused operation supply|Publicly disclosed human preparations/);
});
test('ruins show finite amounts, fresh processing costs and native blocked reasons', () => {
 const v = view(); v.livingConflict.ruins.push({ id: 'lr1', ownerId: 'player', siteId: 'source', siteName: 'Safe home', remaining: 35, recovered: 5, restored: 0, irreversible: 60, organId: 'collector', salvage: { ok: true, amount: 35, fee: 12.2, duration: 35, siteId: 'source' }, restore: { ok: false, reason: 'Residents require their current support.' } });
 v.livingConflict.cuts.push({ id: 'lc1', fromId: 'source', toId: 'target', fromName: 'Safe home', toName: 'Known coast', current: false, status: 'unconfirmed' });
 const html = conflictRuinsPanel(privateState, v); assert.match(html, /35 kg/); assert.match(html, /12.2 kg/); assert.match(html, /Residents require their current support/); assert.match(html, /present condition unconfirmed/); assert.doesNotMatch(html, /data-action="life-conflict-repair"/);
 assert.match(html, /data-action="life-conflict-restore"[^>]*disabled/); assert.match(html, /&quot;amount&quot;:35/);
});
function previewButton(kind, values) { return { closest: () => ({ dataset: { conflictForm: kind }, querySelectorAll: () => values.map(([key,value,checked]) => ({ dataset: { conflictField: key }, value, checked })) }) }; }
test('preview parsing binds exact observed target and selected real groups without side effects', () => {
 const b = previewButton('organ', [['sourceId','source'],['organTarget','{"targetId":"target","organId":"collector","ownerId":"intruder"}'],['groupIds','g1',true],['groupIds','g2',false],['support','50'],['withdrawAt','.6'],['treasury','100000']]);
 assert.deepEqual(parseConflictPreview(b), { kind: 'organ', payload: { sourceId: 'source', targetId: 'target', organId: 'collector', groupIds: ['g1'], support: 50, withdrawAt: .6 } });
 assert.equal(parseConflictPreview(previewButton('human-strike', [])), null); assert.equal(parseConflictPreview(previewButton('organ', [['support','NaN']])), null); assert.equal(parseConflictPreview(previewButton('organ', [['organTarget','bad-json']])), null);
});
