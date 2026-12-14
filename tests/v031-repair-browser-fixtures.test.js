import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {restoreGame} from '../src/engine.js';
import {prepareResidentRepairFixtures,prepareBulkRepairFixture,expectedRepairAction,repairSupport,repairSite} from '../scripts/helpers/v031-repair-browser-fixtures.mjs';
test('prepared repair fixtures distinguish paid landing, real built capacity and paid supply remedy',()=>{
  const fixtures=prepareResidentRepairFixtures();
  for(const f of Object.values(fixtures)){assert.equal(f.preparedFixture,true);assert.equal(f.fullCampaign,false);assert.deepEqual(restoreGame(structuredClone(f.state)),f.state);}
  const landed=expectedRepairAction(fixtures.repairLanding);assert.equal(landed.late.ark.biomass,850);assert.equal(repairSite(landed).population,100024);assert.equal(repairSupport(landed).unhousedPopulation,100000);
  const building=expectedRepairAction(fixtures.repairHabitat);assert.equal(repairSite(building).biomass,9600);assert.equal(repairSupport(building).habitatCapacity,0);
  assert.equal(repairSupport(fixtures.repairHoused.state).unsupportedPopulation,0);assert.equal(repairSupport(fixtures.repairSupply.state).habitatCapacity,100000);assert.equal(repairSupport(fixtures.repairSupply.state).unsupportedPopulation,100000);
  assert.equal(repairSupport(expectedRepairAction(fixtures.repairSupply)).unsupportedPopulation,0);
});
test('prepared bulk contract exercises exact quote, actual payment and duplicate refusal',()=>{
  const f=prepareBulkRepairFixture();assert.equal(f.payload.amount,f.quote.support.amount);assert.equal(f.payload.reserve,f.quote.playerCost+f.payload.amount);assert(f.payload.amount>f.quote.partnerCost-120,'The quote must also protect actual essential civic reserves.');assert.equal(f.fullCampaign,false);assert.deepEqual(restoreGame(structuredClone(f.state)),f.state);
});
test('both widths include repair checks using visible controls and exact save comparisons',()=>{
  const s=readFileSync(new URL('../scripts/hunger-browser-smoke.mjs',import.meta.url),'utf8');
  for(const name of ['bulk','landing','support'])assert.equal(s.split(`await check(page,'prepared-repair-${name}',`).length-1,1);
  assert.match(s,/widths=\[1440,390\]/);assert.match(s,/repair-capacity-without-supplies/);assert.match(s,/repair-supplies-restored/);assert.doesNotMatch(s,/localStorage|sessionStorage|addInitScript|setContent|window\.state/);
});
