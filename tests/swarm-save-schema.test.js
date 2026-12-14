import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame,SAVE_VERSION} from '../src/engine.js';
import {createSwarmRaids} from '../src/swarm-raids.js';

test('new schema requires raid custody owner; legacy neutral migration never mutates source',()=>{
 const current=createGame();assert.equal(SAVE_VERSION,33);assert.deepEqual(restoreGame(structuredClone(current)).swarmRaids,createSwarmRaids());
 const absent=structuredClone(current);delete absent.swarmRaids;assert.throws(()=>restoreGame(absent));
 const legacy={...absent,version:32},before=structuredClone(legacy),restored=restoreGame(legacy);assert.equal(restored.version,33);assert.deepEqual(restored.swarmRaids,createSwarmRaids());assert.deepEqual(legacy,before);
 for(const version of [32,33]){const invalid=structuredClone(current);invalid.version=version;invalid.swarmRaids.totals.captured=1;assert.throws(()=>restoreGame(invalid));}
});
