import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCellularAllocation} from '../src/cellular-allocation-input.js';
test('custom percentages become conserved tissue shares',()=>{assert.deepEqual(parseCellularAllocation(new Map([['digestion','40'],['transport','25'],['protection','20'],['sensing','15']])),{ok:true,shares:[.4,.25,.2,.15]});});
test('custom percentages reject missing, nonfinite, out of range and nonconserved inputs',()=>{for(const values of [{},{digestion:Infinity,transport:25,protection:25,sensing:25},{digestion:71,transport:9,protection:10,sensing:10},{digestion:20,transport:20,protection:20,sensing:20},{digestion:90,transport:-10,protection:10,sensing:10}])assert.equal(parseCellularAllocation(values).ok,false);});
