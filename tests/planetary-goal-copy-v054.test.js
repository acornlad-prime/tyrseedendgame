import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryInvasionObjective} from '../src/planetary-invasion.js';
import {planetaryAwakeningPanel} from '../src/planetary-awakening-ui.js';
test('continental goal reports its actual maintained count rather than denying ocean expansion',()=>{
 for(const count of [0,1]){
  const s={planetaryInvasion:{}},proof={body:{nodes:[{theaterId:'ocn_s_pacific'}]},continents:Array.from({length:6},(_,i)=>({areaKm2:i<count?100:0}))},before=JSON.stringify({s,proof});
  const goal=planetaryInvasionObjective(s,{},proof);assert.match(goal.title,/two inhabited continents/);assert(goal.description.includes(`${count} of 2 inhabited continents`));assert.match(goal.description,/Ocean basins and Antarctica do not count/);assert.equal(JSON.stringify({s,proof}),before);
 }
 const goal=planetaryInvasionObjective({planetaryInvasion:{}},{},{body:{nodes:[{}]},continents:[{areaKm2:1},{areaKm2:1}],war:{defeated:false}});assert.equal(goal.title,'Break organized planetary resistance');
});
test('unselected architecture label names cortical design, not all already paid anatomy',()=>{
 const view={visible:true,architecture:null,offers:[],stages:[{id:'circulation',complete:false,components:[]}]},before=JSON.stringify(view),html=planetaryAwakeningPanel(view);assert.match(html,/Cortical design not yet chosen/);assert.doesNotMatch(html,/Anatomy not yet chosen/);assert.equal(JSON.stringify(view),before);
});

import {planetaryMetabolismWorkReason} from '../src/planetary-metabolism.js';
test('work explanation names the dominant real modifier, not numerical contamination dust',()=>{
 const effects={attentionWorkFactor:.245987,nuclearWorkFactor:.9999999999478,protectionWorkFactor:1},before=JSON.stringify(effects);
 assert.match(planetaryMetabolismWorkReason(effects),/shared attention \(24\.6% factor\)/);assert.doesNotMatch(planetaryMetabolismWorkReason(effects),/contamination/);assert.equal(JSON.stringify(effects),before);
 assert.match(planetaryMetabolismWorkReason({...effects,attentionWorkFactor:.9,nuclearWorkFactor:.4,protectionWorkFactor:.8}),/persistent contamination \(40% factor\)/);
 assert.match(planetaryMetabolismWorkReason({...effects,attentionWorkFactor:.8,protectionWorkFactor:.6}),/expressed protection \(60% factor\)/);
 assert.match(planetaryMetabolismWorkReason({...effects,attentionWorkFactor:.5,protectionWorkFactor:.5}),/shared attention \+ expressed protection \(50% factor each\)/);
 assert.equal(planetaryMetabolismWorkReason({attentionWorkFactor:1,nuclearWorkFactor:.9999999999478,protectionWorkFactor:1}),'');
});
