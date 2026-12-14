import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadSwarmWarfareBrowserFixtures,expectedSwarmWarfareAction} from '../scripts/helpers/swarm-warfare-browser-fixtures.mjs';
import {restoreGame} from '../src/engine.js';
test('cached authored warfare stages support paid visible raid and processing commands without construction',()=>{
 const fixtures=loadSwarmWarfareBrowserFixtures();
 const raid=expectedSwarmWarfareAction(fixtures.before);assert.equal(raid.swarmRaids.records.length,1);assert.equal(raid.swarmRaids.records[0].captured,0);
 const processing=expectedSwarmWarfareAction(fixtures.held);assert.equal(processing.swarmRaids.records[0].status,'processing');assert.equal(processing.swarmRaids.records[0].remaining,60);
 const stopped=expectedSwarmWarfareAction({state:processing},'swarm-raid-stop',{raidId:'sr1'});assert.equal(stopped.swarmRaids.records[0].status,'held');assert.equal(stopped.swarmRaids.records[0].remaining,60);
 for(const state of [raid,processing,stopped])assert.deepEqual(restoreGame(structuredClone(state)),state);
});
test('warfare browser smoke uses visible import/export and confirmations, not page engine injection',()=>{
 const source=readFileSync(new URL('../scripts/helpers/swarm-warfare-browser-fixtures.mjs',import.meta.url),'utf8');
 assert.match(source,/waitForEvent\('dialog'\)/);assert.match(source,/reloadAndCompare/);assert.match(source,/declined/);assert.doesNotMatch(source,/page\.evaluate|step\(/);
 const runner=readFileSync(new URL('../scripts/hunger-browser-smoke.mjs',import.meta.url),'utf8');assert.match(runner,/prepared-swarm-warfare/);
});

test('cached actual clearance losses retain finite material and start real paid restoration',()=>{
 const f=loadSwarmWarfareBrowserFixtures().clearance;
 const ruins=f.state.livingConflict.ruins.filter(r=>['lr34','lr35'].includes(r.id));assert.deepEqual(ruins.map(r=>[r.organId,r.removed,r.retained,r.irreversible]),[['feeder',40,4,36],['collector',30,3,27]]);
 const after=expectedSwarmWarfareAction(f);assert.equal(after.sites.find(t=>t.id==='hollow').organs.feeder,0);assert.equal(after.sites.find(t=>t.id==='hollow').organs.collector,1);assert.deepEqual(restoreGame(structuredClone(after)),after);
});
