import test from 'node:test';
import assert from 'node:assert/strict';
import {activityRuns,workerBounds,statistics} from '../scripts/helpers/v053-runtime-evidence.mjs';
test('native lifetime intervals retain expiry, restart and right censoring',()=>{const x=activityRuns([{elapsed:10,counts:{surge:1}},{elapsed:70,counts:{surge:0}},{elapsed:90,counts:{surge:2}}],100);assert.deepEqual(x.surge,{intervals:[{start:10,end:70},{start:90,end:100}],activeNativeSeconds:70,rightCensored:true});});
test('unattributed roundtrip is only a bound and excludes absent timings',()=>{const x=workerBounds([{kind:'realtime',roundtripMs:40,nativeMs:20,projectionMs:5},{kind:'realtime',roundtripMs:80}]).realtime;assert.equal(x.roundtripMs.count,2);assert.equal(x.unattributedRoundtripMs.count,1);assert.equal(x.unattributedRoundtripMs.max,15);assert.match(x.interpretation,/not a transfer measurement/);});
test('empty measurements never imply zero latency',()=>assert.deepEqual(statistics([undefined,NaN]),{count:0,min:null,p50:null,p95:null,max:null}));
