import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getView,restoreGame,act,step} from '../src/engine.js';
const input=JSON.parse(readFileSync(new URL('../docs/qa/v061-gameplay-inputs/sector-post.json',import.meta.url)));
const state=()=>restoreGame(input.state||input);
test('support quote reuse is immutable and invalidates between complete report reads',()=>{
 const s=state(); const check=()=>{const before=JSON.stringify(s);assert.deepEqual(getView(s,{immutableDisplay:true}),getView(structuredClone(s),{immutableDisplay:true}));assert.equal(JSON.stringify(s),before);};
 check();const site=s.sites.find(t=>t.owned&&t.biomass>0);assert.ok(site);site.biomass=0;check();site.health*=.5;check();const g=s.forces.groups.find(g=>g.actorId==='player'&&g.location.kind==='site');assert.ok(g);g.biomass=0;g.readiness*=.5;check();
});
test('native advancement and current save reload remain exact after populated report cache',()=>{
 const s=state();getView(s);s.paused=false;s.speed=1;const before=s.elapsed;step(s,.25);assert.equal(s.elapsed,before+.25);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);const view=getView(s);assert.deepEqual(view,getView(structuredClone(s)));
});
