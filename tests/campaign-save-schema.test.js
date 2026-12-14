import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame,SAVE_VERSION} from '../src/engine.js';
test('new campaign owners export an incompatible fail-closed schema',()=>{
 assert.equal(SAVE_VERSION,34);
 const s=createGame();assert.equal(s.version,34);
 assert.equal(restoreGame(s).version,34);
 const oldAccepted=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33];
 assert.equal(oldAccepted.includes(s.version),false);
});
test('a legal previous no-new-owner save migrates without forced hunt history',()=>{
 const s=createGame('hollow',{initializeMicrobial:false});s.version=33;
 const r=restoreGame(s);assert.equal(r.version,34);assert.equal(r.communityHunting,undefined);assert.equal(r.communityHuntLedger,undefined);
});
