// Focused adapter contracts, NOT earned campaign evidence. Tiny frozen read models
// below exercise command dispatch only; real fresh campaigns remain separate.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame, act } from '../src/engine.js';
import { FRESH_ENDINGS, endingDriverState, advanceFreshEnding, maintainFreshStellarHome } from '../scripts/helpers/fresh-ending-driver.mjs';
const freeze = x => { if (x && typeof x === 'object') { for (const v of Object.values(x)) freeze(v); Object.freeze(x); } return x; };
function adapter(state, ending = 'separate', options = {}) {
  const calls = [];
  return { state, row: { ending, strategy: 'cultivation', government: 'partnership', ...options }, record: { progress: {} }, calls,
    at(id) { return state.sites.find(t => t.id === id); },
    command(action, payload = {}) { calls.push({ action, payload }); return { ok: true }; },
    view() { return { late: { mother: { compact: null } }, experienceFinales: { resolution: state.experienceFinales.resolution && { ...state.experienceFinales.resolution, requirements: [], reason: '' } } }; },
    milestone() {}, pending() { return false; }, ensure() { return true; },
  };
}
const place = (id, extra = {}) => ({ id, owned: true, owner: null, core: true, health: 1, ruined: false, act: 5, organs: {}, reserve: 120, importPriority: false, neighbors: [], ...extra });
function resolution(kind, status = 'active') {
  const r = { id: 'resolution-1', kind, status, sourceId: kind === 'replace' ? 'cradle' : 'cinderbelt', targetId: 'lunar_refuge', vesselId: 'vessel-1', receipts: [], delivered: 0, pendingEnding: { kind: 'inheritance' }, service: 0 };
  return { elapsed: 5000, ending: null, paused: false, event: null,
    sites: [place('cinderbelt'), place('lunar_refuge'), place('cradle')],
    campaign: { daughters: [] }, governance: { agreements: [] },
    experienceFinales: { resolution: r, aftermath: null }, lineage: { compact: null },
    fleet: { selectedVesselId: 'vessel-1', vessels: [{ id: 'vessel-1', ownerId: 'player', controllerId: 'player', role: 'ark', body: { built: true, location: 'cinderbelt', voyage: null } }] },
    forces: { groups: [], reservations: [] }, late: { outcome: { resolution: kind } },
  };
}
test('five explicit resolutions and restartable same-life settings', () => {
  assert.deepEqual(FRESH_ENDINGS, ['separate', 'resist', 'join', 'bargain', 'replace']);
  const d = adapter(createGame()); const p = endingDriverState(d); p.operationCursor = 3;
  d.record.progress = JSON.parse(JSON.stringify(d.record.progress));
  assert.equal(endingDriverState(d).operationCursor, 3);
  d.row.ending = 'join'; assert.throws(() => endingDriverState(d), /different life/);
});
test('fresh frozen opening cannot be mistaken for earned stellar progress', () => {
  const state = createGame(), before = JSON.stringify(state), d = adapter(freeze(state));
  assert.match(advanceFreshEnding(d).blocked, /Earn the living-world/);
  assert.equal(JSON.stringify(state), before); assert.equal(d.calls.length, 0);
});
test('native early-state rejection leaves financial and physical fields unchanged', () => {
  const state = createGame(), d = adapter(state); d.command = (action, payload) => act(state, action, payload);
  const biomass = state.biomass; const result = advanceFreshEnding(d);
  assert(result.blocked); assert.equal(state.biomass, biomass); assert.equal(state.late.outcome, null);
});
test('unknown pending stories become explicit decisions, not chosen defaults', () => {
  const s = createGame(); s.event = { id: 'test-prompt', choices: [{ id: 'irreversible' }] };
  const d = adapter(freeze(s)); const r = advanceFreshEnding(d);
  assert.equal(r.yield, true); assert.equal(r.decision.id, 'test-prompt'); assert.deepEqual(d.calls, []);
});
test('Mother information prompts use only noncommitting listen/consider', () => {
  for (const [id, choice] of [['late_contact', 'listen'], ['late_demands', 'consider']]) {
    const s = createGame(); s.event = { id }; const d = adapter(freeze(s)); advanceFreshEnding(d);
    assert.deepEqual(d.calls, [{ action: 'choice', payload: { id: choice } }]);
  }
});
for (const [kind, step] of [['separate', 'load'], ['join', 'load'], ['resist', 'wall'], ['replace', 'collector'], ['bargain', 'water']]) {
  test(`${kind}: dispatch first actual paid undertaking step, without granting receipt`, () => {
    const s = freeze(resolution(kind)), d = adapter(s, kind); advanceFreshEnding(d);
    assert.deepEqual(d.calls[0], { action: 'life-finale-work', payload: { id: 'resolution-1', step } });
    assert.equal(s.experienceFinales.resolution.receipts.length, 0);
  });
}
test('planning names actual vessel and a different real refuge', () => {
  const s = freeze(resolution('separate', 'planning')), d = adapter(s); advanceFreshEnding(d);
  assert.deepEqual(d.calls, [{ action: 'life-finale-configure', payload: { id: 'resolution-1', sourceId: 'cinderbelt', targetId: 'lunar_refuge', vesselId: 'vessel-1' } }]);
});
test('failed optional undertaking is not mislabeled completed by keeping old ending', () => {
  const s = freeze(resolution('separate', 'abandoned')), d = adapter(s);
  assert.match(advanceFreshEnding(d).blocked, /not completed/); assert.equal(d.calls.length, 0);
});
test('completed undertaking visits real places, chooses, and seals through public acts', () => {
  for (const [a, expected] of [
    [{ siteIds: ['cinderbelt', 'lunar_refuge'], visited: [], choice: null, finished: false }, 'life-finale-visit'],
    [{ siteIds: ['cinderbelt', 'lunar_refuge'], visited: ['cinderbelt', 'lunar_refuge'], choice: null, finished: false }, 'life-finale-personal'],
    [{ siteIds: ['cinderbelt', 'lunar_refuge'], visited: ['cinderbelt', 'lunar_refuge'], choice: 'listen', finished: false }, 'life-finale-end'],
  ]) {
    const s = resolution('separate', 'completed'); s.experienceFinales.aftermath = a;
    const d = adapter(freeze(s)); advanceFreshEnding(d); assert.equal(d.calls[0].action, expected);
  }
});
test('commissioning disables import request via command instead of hand-feeding', () => {
  const s = resolution('separate'); s.sites[0].importPriority = true;
  const d = adapter(freeze(s)); maintainFreshStellarHome(d, 'cinderbelt');
  assert.deepEqual(d.calls, [{ action: 'supply', payload: { siteId: 'cinderbelt' } }]);
});
test('production adapter imports no fixtures, restoreGame, filesystem or stepping helpers', () => {
  const source = readFileSync(new URL('../scripts/helpers/fresh-ending-driver.mjs', import.meta.url), 'utf8');
  assert(!/from\s+['"].*(?:fixtures|tests\/helpers|node:fs)/.test(source));
  assert(!/\b(?:restoreGame|createGame|readFileSync|writeFileSync)\s*\(/.test(source));
  assert(!/\b(?:s|state)\.[\w.]+\s*=(?!=)/.test(source), 'No direct game-state assignment');
});

test('civic refuge requests exact service entry before remote loading or construction permission', async () => {
  const { establishFreshRefuge } = await import('../scripts/helpers/fresh-ending-driver.mjs');
  const s = resolution('separate');
  Object.assign(s.sites[1], { owner: 'directorate', owned: false, population: 24, industry: 2, discovered: true });
  s.governance.agreements = [{ id: 'access-1', kind: 'access', status: 'active', participants: ['player', 'directorate'], siteIds: ['orbital'] }];
  s.campaign.factions = { directorate: { treaty: true } };
  s.civicPowers = { accesses: [] };
  const d = adapter(freeze(s)); establishFreshRefuge(d, 'lunar_refuge');
  assert.deepEqual(d.calls, [{ action: 'agreement-request-entry', payload: { id: 'access-1', siteId: 'lunar_refuge' } }]);
  assert.equal(s.sites[1].owner, 'directorate'); assert.equal(s.sites[1].population, 24);
});

test('home housing follows actual transported residents, not native population', () => {
  for (const count of [0, 100001]) {
    const s = resolution('separate'); s.sites[0].population = 999999;
    s.settlements = { cohorts: count ? [{ location: 'site', siteId: 'cinderbelt', count }] : [], programs: [] };
    const d = adapter(freeze(s)), ensured = [];
    d.ensure = (id, amount, siteId) => { ensured.push({ id, amount, siteId }); return true; };
    maintainFreshStellarHome(d, 'cinderbelt');
    assert.deepEqual(ensured.filter(x => x.id === 'canopy_organ'), count ? [{ id: 'canopy_organ', amount: 2, siteId: 'cinderbelt' }] : []);
    assert.equal(ensured.find(x => x.id === 'solar')?.amount, count ? 3 : undefined);
    assert.equal(ensured.find(x => x.id === 'reef')?.amount, count ? 5 : undefined);
  }
});

test('existing sleeping support is woken publicly, never counted as operating anatomy', () => {
 const s=resolution('separate');s.sites[0].organs.cortex=1;
 s.distributedBody={sleepers:[{siteId:'cinderbelt',organId:'cortex',amount:1}]};
 const d=adapter(freeze(s));maintainFreshStellarHome(d,'cinderbelt');
 assert.deepEqual(d.calls,[{action:'body-wake',payload:{siteId:'cinderbelt',organId:'cortex',amount:1}}]);
});

test('supplied no-resident second home needs only ordinary local cognition and growth', () => {
 const s=resolution('separate'),d=adapter(freeze(s)),ensured=[];
 d.ensure=(id,count,siteId)=>{ensured.push({id,count,siteId});return true;};
 d.view=()=>({siteRates:{cinderbelt:{gather:1,fuel:.1,arkSupply:.02,healing:0,supply:85,demand:7,maintenanceDeficit:0}}});
 assert.equal(maintainFreshStellarHome(d,'cinderbelt'),null);
 assert.deepEqual(ensured,[{id:'cortex',count:1,siteId:'cinderbelt'},{id:'nursery',count:1,siteId:'cinderbelt'}]);
});
test('second home grows supply only against actual native shortfall',()=>{
 for(const energyShort of [false,true]){
  const s=resolution('separate');Object.assign(s.sites[0].organs,{cortex:1,nursery:1,solar:2,reef:1});
  const d=adapter(freeze(s)),ensured=[];d.ensure=(id,count)=>{ensured.push({id,count});return false;};
  d.view=()=>({siteRates:{cinderbelt:{gather:0,fuel:0,supply:energyShort?1:85,demand:7,maintenanceDeficit:0}}});
  assert.equal(maintainFreshStellarHome(d,'cinderbelt').working,true);
  assert.deepEqual(ensured,[{id:energyShort?'solar':'reef',count:energyShort?3:2}]);
 }
});
test('Separate recruits a real70-biomass Warden rather than requiring a colossus',()=>{
 const s=resolution('separate');s.experienceFinales.resolution.receipts=[{step:'load',finished:true}];
 const d=adapter(freeze(s));advanceFreshEnding(d);
 assert.deepEqual(d.calls,[{action:'creature',payload:{id:'warden',siteId:'cinderbelt'}}]);
});
