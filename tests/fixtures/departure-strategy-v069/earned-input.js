import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {restoreGame,act,advanceRealtime,realtimeStepSeconds} from '../../../src/engine.js';

// Genuine immutable browser export, before its first outward hunt. No resource,
// work, maturity, consent, people, target, or completion edits are made here.
export const DEPARTURE_EARNED_INPUT_SHA='095c90b11b28bb51091a09881e7585dc4d33eaf0ef352b255123e3a37d13fbd3';
const bytes=readFileSync(new URL(`../../../artifacts/browser-checkpoints/sha256/${DEPARTURE_EARNED_INPUT_SHA}/save.json`,import.meta.url));
assert.equal(createHash('sha256').update(bytes).digest('hex'),DEPARTURE_EARNED_INPUT_SHA);
const yes=r=>assert(r.ok,r.reason||r.message);
export function departureEarnedInput(){
 const s=restoreGame(JSON.parse(bytes));assert.equal(s.elapsed,113361.75);assert.equal(s.paused,true);
 // Existing paid launch organs are already mature. Resume their ordinary mode
 // and pay exactly one native step so current supply/operating factors refresh.
 yes(act(s,'planetary-awakening-mode',{stageId:'predation',mode:'active'}));
 yes(act(s,'pause'));advanceRealtime(s,realtimeStepSeconds(s));
 assert.equal(s.elapsed,113362);assert.equal(s.ending,null);if(!s.paused)yes(act(s,'pause'));
 assert.equal(s.planetaryAwakening.hunt.sorties.length,0);
 assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
 return s;
}
