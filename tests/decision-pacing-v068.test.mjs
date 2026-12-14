import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeTrace} from '../scripts/decision-pacing-v068.mjs';
test('censored horizons are not fabricated human decisions',()=>{const m=summarizeTrace([{nativeSeconds:0,snapshot:{opportunities:['a']}},{nativeSeconds:.5,snapshot:{opportunities:['a']}}]);assert.equal(m.firstNewOpportunityNativeSeconds,null);assert.equal(m.timeToNextChoiceCensored,true);assert.equal(m.humanDecisionRate,null);assert.equal(m.hiddenBlockCount,null);});
test('only a new surfaced opportunity ends the censored observation',()=>{const m=summarizeTrace([{nativeSeconds:0,snapshot:{opportunities:['a']}},{nativeSeconds:.25,snapshot:{opportunities:[]}},{nativeSeconds:.5,snapshot:{opportunities:['b']}}]);assert.equal(m.firstNewOpportunityNativeSeconds,.5);assert.equal(m.timeToNextChoiceCensored,false);});
