import test from 'node:test';
import assert from 'node:assert/strict';
import {DEPTH_ORDERS,loadDepthInput,preflightDepthOrders,validateDepthReport} from '../scripts/helpers/planetary-depth-browser-checkpoint.mjs';
import {getView,quotePlanetaryInvasion} from '../src/engine.js';
import {planetaryInvasionPanel} from '../src/planetary-invasion-ui.js';
import {MIND_IDENTITY_FILES,MIND_CLOUD_IDENTITY_FILES} from '../scripts/helpers/planetary-mind-browser-checkpoint.mjs';
test('depth controls use one immutable earned input and four isolated paused public actions',async()=>{
 const result=await preflightDepthOrders();assert.equal(result.passed,true);assert.equal(result.input.elapsed,38432.5);assert.equal(result.orders.length,4);assert(result.orders.every(o=>o.passed));
});
test('each new acceptance control is actually exposed through the current selected-front UI',async()=>{
 const {state}=await loadDepthInput(),view=getView(state,{includePlanning:false}).planetaryInvasion;
 for(const o of DEPTH_ORDERS){const q=quotePlanetaryInvasion(state,o.action,o.payload);assert.equal(q.ok,true,q.reason);const html=planetaryInvasionPanel(view,{selectedId:o.theaterId,preview:{action:o.action,payload:o.payload,quote:q}});assert(html.includes(`data-invasion-form-id="${o.formId}"`));assert(html.includes(`data-action="${o.action}"`));if(o.name==='bounded-plan')assert.match(html,/Explicit native recipe, no hidden planner/);if(o.name==='original-reserve'){assert.match(html,/native local biomass units/);assert(html.includes(q.siteName));}}
});
test('supplemental fixture/recipe and actual screenshot are required, never inferred from old four-view evidence',()=>{
 for(const identity of [MIND_IDENTITY_FILES,MIND_CLOUD_IDENTITY_FILES])assert(identity.includes('scripts/helpers/planetary-depth-browser-checkpoint.mjs'));
 assert.throws(()=>validateDepthReport(undefined));assert.throws(()=>validateDepthReport({completed:true,campaignProgress:true,directSteps:0}));
});
