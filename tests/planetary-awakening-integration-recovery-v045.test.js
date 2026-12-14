import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryAwakeningAction as act,planetaryAwakeningQuote as quote,planetaryAwakeningAttentionDemands as demands,planetaryAwakeningProof as proof,planetaryAwakeningView as view,restorePlanetaryAwakening as restore} from '../src/planetary-awakening.js';
import {awakeningAttentionFor} from '../src/planetary-awakening-content.js';
import {planetaryAwakeningPanel} from '../src/planetary-awakening-ui.js';
import {fixture,buildAll} from './fixtures/planetary-awakening-authored-v045.js';
const action='planetary-awakening-integrate';
const change=(f,mode)=>act(f.s,action,{mode,confirm:true},f.api);
const total=f=>demands(f.s).reduce((a,r)=>a+r.demand,0);
function started(){const f=fixture();buildAll(f);assert(change(f,'parallel').ok);return f;}

test('underallocated parallel coordination can explicitly recover with the actual two-billion workload',()=>{
 const f=started();f.api.planetaryCognitionAttention=()=>({externalFactors:Object.fromEntries(demands(f.s).map(r=>[r.id,Math.min(1,awakeningAttentionFor(2e9)/total(f))]))});
 assert.equal(total(f),awakeningAttentionFor(8e9));f.advance(10);assert.equal(f.s.planetaryAwakening.integration.activeSeconds,0);
 const before=structuredClone(f.s),q=quote(f.s,action,{mode:'sequential'},f.api);assert(q.ok,q.reason);assert.equal(q.attentionDemand,awakeningAttentionFor(2e9));assert.equal(q.duration,720);
 assert(change(f,'sequential').ok);const expected=structuredClone(before);Object.assign(expected.planetaryAwakening.integration,{mode:'sequential',activeSeconds:0,lastFactor:0,completedAt:null});assert.deepEqual(f.s,expected);
 assert.equal(total(f),awakeningAttentionFor(2e9));f.advance(720);assert.equal(f.s.planetaryAwakening.integration.activeSeconds,180);assert.equal(f.s.planetaryAwakening.integration.lastFactor,1);assert.equal(proof(f.s,f.api).hunt.completed,false);assert.equal(proof(f.s,f.api).ready,false);assert.deepEqual(restore(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);
});

test('switching under world and supply strain preserves paid accounts and clears only coherence',()=>{
 const f=started();f.advance(180);assert.notEqual(f.s.planetaryAwakening.integration.completedAt,null);f.s._worldReady=false;f.s._links=false;f.s._attention=.25;
 const before=structuredClone(f.s);assert(change(f,'sequential').ok);const expected=structuredClone(before);Object.assign(expected.planetaryAwakening.integration,{mode:'sequential',activeSeconds:0,lastFactor:0,completedAt:null});assert.deepEqual(f.s,expected);assert.deepEqual(restore(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);
 assert(change(f,'parallel').ok);assert.equal(f.s.planetaryAwakening.integration.workedSeconds,before.planetaryAwakening.integration.workedSeconds);assert.equal(f.s.planetaryAwakening.integration.startedAt,before.planetaryAwakening.integration.startedAt);
});

test('mode changes require explicit confirmation, a different mode, living cortex and a non-terminal campaign',()=>{
 const f=started();for(const payload of [{mode:'parallel',confirm:true},{confirm:true},{mode:'sequential'},{mode:'invalid',confirm:true}]){const before=structuredClone(f.s);assert.equal(act(f.s,action,payload,f.api).ok,false);assert.deepEqual(f.s,before);}
 f.s.ending={id:'finished'};assert.equal(change(f,'sequential').ok,false);delete f.s.ending;
 for(const c of f.s.planetaryAwakening.stages.find(r=>r.id==='cortex').components)c.livingKg=0;assert.match(change(f,'sequential').reason,/living cortical/);
});

test('active hunting gates switching until the native return, without changing hunt work',()=>{
 const f=started();assert(act(f.s,'planetary-awakening-hunt',{tactic:'envelop',confirm:true},f.api).ok);const before=structuredClone(f.s);assert.match(change(f,'sequential').reason,/Return or recall/);assert.deepEqual(f.s,before);
 assert(act(f.s,'planetary-awakening-recall',{},f.api).ok);assert.equal(change(f,'sequential').ok,false);f.advance(600);assert(change(f,'sequential').ok);assert.deepEqual(restore(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);
});

test('presentation defaults initial choice to deliberate waves and keeps a switch review visible',()=>{
 const f=fixture();buildAll(f);let v=view(f.s,f.api),html=planetaryAwakeningPanel(v);assert.equal(v.integrate.payload.mode,'sequential');assert.match(html,/value="sequential" selected/);assert.match(html,/eight-billion-equivalent/);assert.match(html,/two-billion-equivalent/);
 assert(change(f,'parallel').ok);v=view(f.s,f.api);html=planetaryAwakeningPanel(v);assert.equal(v.integrate.quote.ok,true);assert.equal(v.integrate.payload.mode,'sequential');assert.match(html,/Review switch to deliberate waves/);assert.match(html,/Current mode: Simultaneous/);assert.match(html,/not paid organs/);
 assert(change(f,'sequential').ok);assert.match(planetaryAwakeningPanel(view(f.s,f.api)),/Review switch to simultaneous coordination/);
});
