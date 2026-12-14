import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryAttentionProjectionPreview} from '../src/planetary-invasion-ui.js';
test('large committed import displays component-local strain and recovery before commitment',()=>{
 const html=planetaryAttentionProjectionPreview({current:{capacity:15,demand:9.5,coordinationFactor:1,frontFactor:1},projected:{capacity:15,demand:1849.5,connectedToHome:true,coordinationFactor:.008,frontFactor:.1568},conditions:['Actual paid supply is required.']});
 assert.match(html,/central command/);assert.match(html,/1,850/);assert.match(html,/0.8%/);assert.match(html,/smaller body/);assert.match(html,/Actual paid supply/);
});
test('isolated component never promises distant attention and missing forecasts remain absent',()=>{
 const html=planetaryAttentionProjectionPreview({current:{capacity:2,demand:1,coordinationFactor:1,frontFactor:1},projected:{capacity:2,demand:1.5,connectedToHome:false,coordinationFactor:1,frontFactor:1}});
 assert.match(html,/distant brains cannot fund/);assert.doesNotMatch(html,/Most of this workload/);assert.equal(planetaryAttentionProjectionPreview(null),'');
});
test('held import exposes later activation and conditional maturity instead of hiding the cliff',()=>{
 const point={capacity:15,demand:1,coordinationFactor:1,frontFactor:1,connectedToHome:true};
 const p={current:point,projected:point,suppliedProjection:{label:'After actual local upkeep',projected:point},activationOptions:[{label:'Expand after paying for source access',projection:{projected:{...point,demand:1849,frontFactor:.157,coordinationFactor:.008}}}]};
 const html=planetaryAttentionProjectionPreview(p);assert.match(html,/After actual local upkeep/);assert.match(html,/Workload if you later activate/);assert.match(html,/Expand after paying/);assert.match(html,/15.7% working speed/);assert.match(html,/separate real order/);
});
