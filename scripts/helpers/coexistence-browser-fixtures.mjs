// Explicit prepared geography/anatomy, followed by real native commands.
// These are bounded interface proofs, not claimed full campaign playthroughs.
import assert from 'node:assert/strict';
import {getView,act,restoreGame} from '../../src/engine.js';
import {preparedCoexistenceCity,preparedCoexistenceBody,preparedCoexistenceOccupation,preparedCoexistenceLives,snapshotCoexistence} from '../../tests/helpers/coexistence-fixtures.js';
const specifications=[
 ['coexistenceCity',preparedCoexistenceCity,'coexistenceCities','map','territory-coexistence-cities','life-coexistence-city-build'],
 ['coexistenceBody',preparedCoexistenceBody,'coexistenceBody','body','body-coexistence','life-coexistence-body-specialize'],
 ['coexistenceOccupation',preparedCoexistenceOccupation,'coexistenceOccupation','operations','operations-coexistence','life-coexistence-occupation-inspect'],
 ['coexistenceLives',preparedCoexistenceLives,'coexistenceLives','life','life-coexistence-lives',null],
];
export function prepareCoexistenceBrowserFixtures(){
 const fixtures={};
 for(const [id,prepare,key,tab,section,action] of specifications){
  const state=snapshotCoexistence(prepare()),view=getView(state,{includePlanning:false}),projection=view[key];
  assert(projection?.visible,`${id}: an earned projection must be visible`);
  const local=projection.sites.find(row=>(row.siteId||row.id)===state.selectedSite);
  assert(local?.current,`${id}: current local information must exist`);
  const available=id==='coexistenceLives'?(local.scenes||[]).filter(scene=>scene.ready).flatMap(scene=>(scene.actions||[]).map(choice=>({...choice,sceneTitle:scene.title}))):local.actions||[];
  const choice=available.find(row=>row.ok===true&&row.cost>0&&(!action||row.action===action));
  assert(choice,`${id}: a meaningful paid choice must be available; ${available.map(row=>`${row.label}: ${row.reason}`).join('; ')}`);
  fixtures[id]={state,key,tab,section,action:choice.action,payload:choice.payload,confirmation:choice.confirmation||'',cost:choice.cost,sceneTitle:choice.sceneTitle||null};
 }
 verifyCoexistenceBrowserFixtures(fixtures);return fixtures;
}
export function expectedCoexistenceOutcome(fixture){
 const s=structuredClone(fixture.state),result=act(s,fixture.action,{...fixture.payload,...(fixture.confirmation?{confirm:true}:{})});
 assert(result.ok,`${fixture.action}: ${result.message||result.reason}`);
 assert.notDeepEqual(s[fixture.key],fixture.state[fixture.key],'The new owner must record the real commitment');
 assert.equal(s.elapsed,fixture.state.elapsed,'A paused decision does not simulate time');
 return snapshotCoexistence(s);
}
export function verifyCoexistenceBrowserFixtures(fixtures){
 for(const [id,f]of Object.entries(fixtures)){
  assert.deepEqual(restoreGame(structuredClone(f.state)),f.state,`${id}: exact prepared input restore`);
  const after=expectedCoexistenceOutcome(f);
  assert.deepEqual(restoreGame(structuredClone(after)),after,`${id}: exact paid output restore`);
  assert.equal(after.sites.reduce((sum,t)=>sum+(t.population||0),0),f.state.sites.reduce((sum,t)=>sum+(t.population||0),0),`${id}: starting this paid work cannot create or consume people`);
 }
 return {passed:true,preparedFixtures:true,browserChecksRun:false,fullCampaign:false,scenarios:Object.keys(fixtures)};
}
