import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mobileBody} from './helpers/mobility-fixture.js';
import {prepareLifeBrowserFixture,verifyLifeBrowserFixtureContracts,verifyPublishedLifeMigration,LIFE_BROWSER_SCENARIOS} from '../scripts/helpers/browser-fixtures.mjs';
import {getView,restoreGame} from '../src/engine.js';
import {lifeBodyPanel} from '../src/life-body-ui.js';
import {lifeRhythmPanel} from '../src/life-rhythm-ui.js';
import {lifeStoryPanel} from '../src/life-story-ui.js';
import {lifePoliticsPanel} from '../src/life-politics-ui.js';
import {lifeWorldPanel} from '../src/life-world-ui.js';

// A prepared economy/anatomy snapshot. These assertions validate browser input
// and rendered-control contracts; they do not execute a browser or earn a route.
let prepared;
function fixture(){
  if(!prepared)prepared=prepareLifeBrowserFixture(mobileBody());
  return structuredClone(prepared);
}

test('prepared v0.19 Life browser scenario passes native restoration, render and command preflight',()=>{
  const life=fixture(),ending=structuredClone(life.state);
  ending.ending={kind:'extinction',title:'Prepared personal closing encounter',body:'Prepared terminal UI state; not an earned ending.'};
  assert.deepEqual(restoreGame(structuredClone(ending)),ending);
  const result=verifyLifeBrowserFixtureContracts(life,ending);
  assert.equal(result.passed,true);assert.equal(result.browserChecksRun,false);assert.equal(result.campaignAcceptance,false);
  assert.deepEqual(result.scenarios,LIFE_BROWSER_SCENARIOS);
});

test('rendered Life panels have unique control IDs and escaped payloads with actual named sources',()=>{
  const {state}=fixture(),view=getView(state,{includePlanning:false}),before=structuredClone(state);
  const html=[lifeBodyPanel(state,view),lifeRhythmPanel(state,view),lifeStoryPanel(state,view),lifePoliticsPanel(state,view),lifeWorldPanel(state,view)].join('\n');
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);assert.equal(new Set(ids).size,ids.length,'Every rendered control ID is unique');
  const decode=text=>text.replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
  const payloads=[...html.matchAll(/data-life-payload="([^"]+)"/g)].map(match=>JSON.parse(decode(match[1])));
  assert(payloads.length>20);assert(payloads.some(p=>p.id==='osmotic_memory'&&p.siteId==='hollow'));
  for(const field of ['siteId','reserve','maxRuns','budget','targetId','vesselId','vesselReserve','amount','groupIds','cohortIds','threshold','partnerId'])assert(html.includes(`name="${field}"`),`Visible exact order field ${field}`);
  assert.deepEqual(state,before,'Rendering never commits choices or consumes reserves');
});

test('authentic published v0.18 memory migrates without granted discoveries, scenes, policies or enabled orders',()=>{
  const raw=JSON.parse(readFileSync(new URL('./fixtures/published-v18-paid-growth.json',import.meta.url),'utf8'));
  const result=verifyPublishedLifeMigration(raw);
  assert.equal(result.fromSchema,17);assert.equal(result.toSchema,21);assert.equal(result.browserChecksRun,false);
});
