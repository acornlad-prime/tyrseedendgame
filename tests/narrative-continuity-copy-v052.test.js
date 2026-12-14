import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const ui=readFileSync(new URL('../src/planetary-invasion-ui.js',import.meta.url),'utf8');
test('historical identity-ended totals never assert current retained tissue or memories',()=>{
 const source=ui.match(/function finalePanel\(f,v\)\{[\s\S]*?\n\}/)?.[0];assert(source);const render=new Function('amount','n','mass','esc','rows','destinationName','button','nativeTime',`return (${source});`)(x=>Number(x)||0,x=>String(x||0),x=>String(x||0),x=>String(x||''),x=>x||[],()=>'',()=>'',x=>String(x));
 const f={paidKg:0,targetKg:1,matureKg:0,survivors:{escapedOffworldPeople:3,incorporatedLivingPeople:7,incorporatedNativeCensusPeople:0},populationOutcomes:{identityEndedHiveLives:7},cradles:[],blockers:[]};const before=structuredClone(f),html=render(f,{});assert.match(html,/7 people are recorded as having lost their independent identities/);assert.match(html,/does not prove their tissue or memories survive now/);assert.doesNotMatch(html,/persist as unified living hive tissue and memory/);assert.deepEqual(f,before);
});
test('exact native readiness quote does not promise a launch its action never executes',()=>{
 const source=readFileSync(new URL('../src/planetary-invasion.js',import.meta.url),'utf8'),line=source.split('\n').find(l=>l.includes("if(action==='planetary-invasion-launch')")&&l.includes('const proof='));assert(line);const quote=new Function('s','action','planetaryInvasionProof','good','bad','api',line);const s={planetaryInvasion:{fleetMilestoneAt:null}},before=structuredClone(s);const result=quote(s,'planetary-invasion-launch',()=>({ready:true}),x=>({ok:true,...x}),x=>({ok:false,reason:x}),{});assert.equal(result.name,'Confirm first invasion-wave readiness');assert.deepEqual(s,before);assert.match(source,/fleetMilestoneAt\?\?=now\(s\)/);
});

test('named reserve-heart continuation never claims all lost material or memories are restored',()=>{
 const engine=readFileSync(new URL('../src/engine.js',import.meta.url),'utf8');assert.doesNotMatch(engine,/reserve heart remembers everything/);assert.match(engine,/You continue from surviving tissue; this does not restore the lost body or memories held only there/);
});
