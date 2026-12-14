import test from 'node:test';import assert from 'node:assert/strict';
import{createForces,addGroup,groupEffects,groupTotals,recruitForActor}from'../src/forces.js';
import{groupModifiers,groupUpkeep}from'../src/adaptations.js';
import{HIDDEN_COMPOSITE_FORM}from'../src/hidden-body-forms.js';
const state=()=>({sites:[{id:'x',owned:true,health:1,organs:{}}],forces:createForces(),campaign:{factions:{human:{biomass:10000}}}});
test('unfolded composite outputs scale actual capital and readiness, not a free count',()=>{const s=state(),g=addGroup(s,{formId:HIDDEN_COMPOSITE_FORM.id,capital:[30],hiddenSourceId:'hidden-body-1',siteId:'x',biomass:7,readiness:.5});assert.equal(g.biomass,7);assert.equal(groupModifiers(g).strength,.5);assert.equal(groupUpkeep(g),.6);const effect=groupEffects(s,'x');assert.equal(effect.defense,1);assert.equal(effect.gather,.075);g.capital[0]=15;assert.equal(groupEffects(s,'x').defense,.5);assert.equal(groupUpkeep(g),.3);assert.equal(groupTotals(s).hidden_composite,1);});
test('ordinary actor recruitment cannot manufacture a composite or spend its bank',()=>{const s=state(),before=JSON.stringify(s);assert.equal(recruitForActor(s,'human',s.sites[0],HIDDEN_COMPOSITE_FORM.id),null);assert.equal(JSON.stringify(s),before);assert(!Object.hasOwn(groupTotals(s),'hidden_composite'));});
test('legacy form modifiers remain unchanged',()=>{const g={formId:'warden',capital:[70],adaptation:null};assert.equal(groupModifiers(g).strength,1);assert.equal(groupUpkeep(g),.8);});
