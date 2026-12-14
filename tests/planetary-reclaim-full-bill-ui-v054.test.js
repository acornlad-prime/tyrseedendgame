import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {getView,restoreGame,quotePlanetaryInvasion} from '../src/engine.js';
import {planetaryInvasionPanel} from '../src/planetary-invasion-ui.js';
const dir=fs.readdirSync(new URL('../artifacts/v054-continuous/',import.meta.url)).find(p=>p.startsWith('284-'));
test('actual brain-heavy source reclaim preview separates field estimate from the current full holder bill',()=>{
 const s=restoreGame(JSON.parse(fs.readFileSync(new URL(`../artifacts/v054-continuous/${dir}/checkpoint.json`,import.meta.url))).state),before=JSON.stringify(s),v=getView(s).planetaryInvasion,p={theaterId:'ocn_s_atlantic',role:'assault',amountKg:1e11,confirm:true},q=quotePlanetaryInvasion(s,'planetary-metabolism-reclaim',p);assert(q.ok,q.reason);const t=v.theaters.find(t=>t.id===p.theaterId);assert(t.localFuelMaintenance.fullHolderFuelKgPerSecond>t.upkeepFuelKgPerSecond*2);
 const preview={action:'planetary-metabolism-reclaim',payload:p,quote:q},html=planetaryInvasionPanel(v,{selectedId:p.theaterId,preview});assert.match(html,/Remaining field-anatomy maintenance only/);assert.match(html,/Other current local fuel users add/);assert.match(html,/before work or conditional artery fallback/);assert.match(html,/does not promise that every local body remains supplied/);assert.equal(JSON.stringify(s),before);
 const missing=structuredClone(v);delete missing.theaters.find(t=>t.id===p.theaterId).localFuelMaintenance;const unknown=planetaryInvasionPanel(missing,{selectedId:p.theaterId,preview});assert.match(unknown,/Neural bodies and other local fuel users are not included/);assert.doesNotMatch(unknown,/Other current local fuel users add/);
});
