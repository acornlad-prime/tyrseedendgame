import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {restoreGame,getView} from '../src/engine.js';
import {planetaryMetabolismUpkeep} from '../src/planetary-metabolism.js';

test('canonical field upkeep matches every earned body projection without changing its accounts',()=>{
 const path=new URL('./fixtures/planetary-mind-v045/earned-world-harvest-canonical-upkeep-boundary-v1.json.gz.b64',import.meta.url);
 const raw=JSON.parse(gunzipSync(Buffer.from(fs.readFileSync(path,'utf8').trim(),'base64')));
 const state=restoreGame(raw);assert.deepEqual(state,raw);
 const view=getView(state).planetaryInvasion;
 for(const body of view.theaters){if(!state.planetaryMetabolism.nodes[body.id])continue;assert.equal(planetaryMetabolismUpkeep(state,body.id),body.upkeepFuelKgPerSecond,body.id);}
 assert.equal(planetaryMetabolismUpkeep(state,'missing'),0);
 assert.deepEqual(state,raw);
});
