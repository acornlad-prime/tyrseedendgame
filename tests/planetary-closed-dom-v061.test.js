import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getView,restoreGame} from '../src/engine.js';
import {planetaryOperationalPanel} from '../src/planetary-war-operations-ui.js';
import {planetaryOutcomePlansPanel} from '../src/planetary-outcome-plans-ui.js';
import {planetaryKnowledgePanel} from '../src/planetary-knowledge-ui.js';
import {planetaryGeographyPanel} from '../src/planetary-geography-ui.js';
import {planetaryAwakeningPanel} from '../src/planetary-awakening-ui.js';
const body=html=>html.slice(html.indexOf('</summary>')+10,-10);
const tags=html=>(html.match(/<\/?[a-z][^>]*>/gi)||[]).length;
test('closed planetary disclosures skip hidden DOM; reopening restores exact eager controls and identities',()=>{
 const s=restoreGame(JSON.parse(readFileSync(new URL('../docs/qa/gameplay-v061/input-sector-post.json',import.meta.url)))),saved=JSON.stringify(s),v=getView(s).planetaryInvasion,t=v.theaters.find(t=>t.id==='oc_australia');
 const cases=[['bounded-operations-'+t.id,planetaryOperationalPanel,[v,t]],['outcome-plans-'+t.id,planetaryOutcomePlansPanel,[v,t]],['knowledge-'+t.id,planetaryKnowledgePanel,[v.knowledge,t.id]],['planetary-geography',planetaryGeographyPanel,[v.awakening.geography]]];
 let eagerBytes=0,closedBytes=0,eagerTags=0,closedTags=0;
 for(const [key,render,args] of cases){
  const eager=render(...args),closed=render(...args,{expanded:new Set()}),opened=render(...args,{expanded:new Set([key])});assert(eager.length>500,key);
  assert.equal(body(closed),'',key+' hidden bodies are not parsed');assert.equal(body(opened),body(eager),key+' open controls use exact same native data');
  assert.match(closed,new RegExp(`data-lazy-disclosure="${key}"`));assert.match(opened,/ open><summary>/);assert(!closed.includes('data-invasion-form='));
  assert.equal(render(...args,{expanded:null}),eager,'noninteractive consumers retain byte-identical markup');assert.equal(render(...args,{expanded:new Set()}),closed);assert.equal(render(...args,{expanded:new Set([key])}),opened,'close/reopen keeps form and field identities');
  if(key.startsWith('knowledge-')){assert(closed.includes(`id="${key}"`));assert(opened.includes(`id="${key}"`));}
  eagerBytes+=eager.length;closedBytes+=closed.length;eagerTags+=tags(eager);closedTags+=tags(closed);
 }
 assert(closedBytes<eagerBytes*.05);assert(closedTags<eagerTags*.05);
 const awake=planetaryAwakeningPanel(v.awakening,{expanded:new Set()});assert(awake.includes('data-lazy-disclosure="planetary-geography"'));assert(!awake.includes('data-invasion-form-id="original-transition"'));
 assert.equal(JSON.stringify(s),saved);assert.deepEqual(restoreGame(s),s);
});
test('closed panels do not evaluate expensive nested body providers',()=>{
 const throwing=()=>{throw new Error('hidden body evaluated');};
 const t={id:'test',tissueKg:1};Object.defineProperty(t,'roles',{get:throwing});assert(planetaryOperationalPanel({},t,{expanded:new Set()}).includes('Bounded operations'));
 const v={active:true};Object.defineProperty(v,'links',{get:throwing});assert(planetaryOutcomePlansPanel(v,t,{expanded:new Set()}).includes('Inspected outcome'));
 const g={gateways:[{}]};Object.defineProperty(g.gateways[0],'service',{get:throwing});assert(planetaryGeographyPanel(g,{expanded:new Set()}).includes('Situated gateways'));
 const knowledge={visible:true,holders:[{id:'test'}],records:[],findings:[]};Object.defineProperty(knowledge,'sources',{get:throwing});assert(planetaryKnowledgePanel(knowledge,'test',{expanded:new Set()}).includes('reconnaissance'));
});
test('empty and unavailable panels retain their previous absence',()=>{
 const expanded=new Set();assert.equal(planetaryOperationalPanel({},null,{expanded}),'');assert.equal(planetaryOutcomePlansPanel({},null,{expanded}),'');assert.equal(planetaryGeographyPanel({},{expanded}),'');assert.equal(planetaryKnowledgePanel({visible:true},'missing',{expanded}),'');
 const historical={visible:true,records:[],findings:[{targetTheaterId:'test',question:'supply',estimate:'Known historical supply',ageSeconds:0,confidence:'historical',unknown:'Current state unknown'}]};const eager=planetaryKnowledgePanel(historical,'test'),open=planetaryKnowledgePanel(historical,'test',{expanded:new Set(['knowledge-test'])});assert.equal(body(open),body(eager));assert(open.includes('Returned local knowledge'));
});
