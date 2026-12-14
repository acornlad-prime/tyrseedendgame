// Explicit prepared geography/anatomy, then real public commands. These four
// fixtures prove native UI boundaries; they are not an earned campaign or pacing run.
import assert from 'node:assert/strict';
import {getView,act,restoreGame} from '../../src/engine.js';
import {preparedFreightGame} from '../../tests/helpers/contested-freight-fixtures.js';
import {preparedContestedBodyNative} from '../../tests/fixtures/contested-body-fixture.js';
import {preparedContestedPolitics} from '../../tests/helpers/contested-politics-browser-fixture.js';
import {preparedContestedStrategyScenario} from '../../tests/helpers/contested-strategy-fixtures.js';
import {snapshotCoexistence} from '../../tests/helpers/coexistence-fixtures.js';
import {contestedAction,contestedSections} from '../../src/contested-ui.js';

const specifications=[
  ['contestedFreight',preparedFreightGame,'map','territory-contested-freight','contested-freight-market',row=>row.payload?.product==='water'&&row.payload?.standard==='compatible'],
  ['contestedBody',preparedContestedBodyNative,'body','body-contested-body','contested-body-mandate',row=>row.payload?.mode==='distributed'],
  ['contestedPolitics',preparedContestedPolitics,'relations','relations-contested-politics','contested-politics-fund',()=>true],
  ['contestedStrategy',async()=>{const fixture=await preparedContestedStrategyScenario();return fixture.s;},'operations','operations-contested-strategy','contested-strategy-plan',row=>row.payload?.objective==='conquest'],
];
const balances=s=>s.sites.reduce((sum,t)=>sum+(t.biomass||0),0)+Object.values(s.campaign.factions).reduce((sum,f)=>sum+(f.biomass||0),0);
const population=s=>s.sites.reduce((sum,t)=>sum+(t.population||0),0);

export async function prepareContestedBrowserFixtures(){
  const fixtures={};
  for(const [key,prepare,tab,section,action,match]of specifications){
    const state=snapshotCoexistence(await prepare()),before=structuredClone(state),view=getView(state,{includePlanning:false});
    assert.deepEqual(state,before,`${key}: projecting prepared controls cannot mutate state`);
    const projection=view[key],local=projection?.sites?.find(row=>(row.siteId||row.id)===state.selectedSite);
    assert.equal(projection?.visible,true,`${key}: reached projection must be visible`);
    assert.equal(local?.current,true,`${key}: selected report must be current`);
    const choices=local.actions||[],choice=choices.find(row=>row.action===action&&row.ok===true&&row.cost>0&&match(row));
    assert(choice,`${key}: a paid current choice must be available; ${choices.map(row=>`${row.label}: ${row.reason}`).join('; ')}`);
    const confirmation=typeof choice.confirmation==='string'?choice.confirmation:'';
    assert(!choice.requiresConfirmation&&!choice.payload?.confirm||confirmation,`${key}: required confirmation needs actual consequence text`);
    const payload=structuredClone(choice.payload);delete payload.confirm;
    const button=contestedAction(choice),panel=contestedSections(state,view,tab);
    assert.doesNotMatch(button,/ disabled aria-disabled/,`${key}: the real projected choice must be clickable`);
    assert(panel.includes(`id="${section}"`),`${key}: choice must be mounted in the real tab`);
    assert(panel.includes(`data-action="${action}"`),`${key}: the native command must be exposed`);
    fixtures[key]={state,key,tab,section,action:choice.action,payload,confirmation,cost:choice.cost};
  }
  verifyContestedBrowserFixtures(fixtures);return fixtures;
}

export function expectedContestedOutcome(fixture){
  const state=structuredClone(fixture.state),result=act(state,fixture.action,{...structuredClone(fixture.payload),...(fixture.confirmation?{confirm:true}:{})});
  assert(result.ok,`${fixture.action}: ${result.message||result.reason}`);
  assert.notDeepEqual(state[fixture.key],fixture.state[fixture.key],`${fixture.key}: the owner must record a genuine commitment`);
  assert.equal(state.elapsed,fixture.state.elapsed,'A paused choice cannot advance simulation time');
  const raw=JSON.parse(JSON.stringify(state));
  assert.deepEqual(restoreGame(structuredClone(raw)),raw,`${fixture.key}: paid output must strictly reload`);
  return raw;
}

export function verifyContestedBrowserFixtures(fixtures){
  assert.deepEqual(Object.keys(fixtures).sort(),specifications.map(([key])=>key).sort(),'Exactly four domain fixtures are required');
  for(const [key,fixture]of Object.entries(fixtures)){
    assert.deepEqual(restoreGame(structuredClone(fixture.state)),fixture.state,`${key}: exact prepared input restore`);
    const after=expectedContestedOutcome(fixture);
    assert.equal(population(after),population(fixture.state),`${key}: starting this commitment cannot create or consume people`);
    assert(balances(fixture.state)-balances(after)>=fixture.cost-1e-7,`${key}: the displayed paid choice must charge an existing account`);
    const before=structuredClone(after);getView(after,{includePlanning:false});assert.deepEqual(after,before,`${key}: inspecting the paid result remains read-only`);
  }
  return {passed:true,preparedFixtures:true,browserChecksRun:false,fullCampaign:false,scenarios:Object.keys(fixtures)};
}
