import test from 'node:test';
import assert from 'node:assert/strict';
import { commonwealthEndingReady } from '../scripts/helpers/fresh-commonwealth-adapter.mjs';
import { pathRow } from '../scripts/helpers/fresh-path-matrix.mjs';
// Read-only adapter contract cases, never campaign evidence or game-state fixtures.
function model(strategy) {const row=pathRow(`${strategy}-commonwealth`);return {row,state:{descendants:{records:[{},{},{}]},hungerSovereignty:{strategy,government:'commonwealth'},hungerPaths:{journeys:[{pairId:row.id,receipt:{},fulfilledAt:20}]}},record:{evidence:{stances:row.stances.map(choice=>({pairId:row.id,choice,paid:25,observedSeconds:10}))}}};}
const config={qualified:true,qualifiedCount:3},challenge={kind:'commonwealth',status:'completed'};
for(const strategy of ['cultivation','parasitism','migratory','conversion'])test(`${strategy}: explicit allocated ending requires live material evidence`,()=>{const d=model(strategy);assert.equal(d.row.ending,strategy==='cultivation'?'resist':'separate');assert.equal(commonwealthEndingReady(d,config,challenge),true);assert.equal(commonwealthEndingReady(d,{qualified:true,qualifiedCount:0},challenge),false);assert.equal(commonwealthEndingReady(d,config,{...challenge,status:'active'}),true);d.record.evidence.stances.pop();assert.equal(commonwealthEndingReady(d,config,challenge),false);});
test('historical configuration cannot hide a changed government',()=>{const d=model('cultivation');d.state.hungerSovereignty.government='partnership';assert.equal(commonwealthEndingReady(d,config,challenge),false);});
test('conversion journey setup stops after earned receipt before descendant allocation',async()=>{const {readFileSync}=await import('node:fs');const source=readFileSync(new URL('../scripts/helpers/fresh-commonwealth-adapter.mjs',import.meta.url),'utf8');assert.match(source,/if\(d\.row\.strategy==='conversion'&&!s\.hungerPaths\.journeys\.some\(j=>j\.pairId===d\.row\.id&&j\.receipt&&Number\.isFinite\(j\.fulfilledAt\)\)\)/);});

const freezeModel=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freezeModel);Object.freeze(x);}return x;};
for(const [relation,pact,giftCooldown,action] of [[10,false,0,'sibling-gift'],[25,false,0,'sibling-pact'],[35,true,0,'sibling-gift'],[50,true,0,'sibling-fuse'],[35,true,15,null]])test(`consensual route respects native relation/pact/cooldown ${relation}/${pact}/${giftCooldown}`,async()=>{const{advanceConsensualSiblingRoute}=await import('../scripts/helpers/fresh-commonwealth-adapter.mjs');const calls=[],s=freezeModel({elapsed:100,sibling:{awakened:true,fused:false,relation,pact,giftCooldown},sites:[{id:'abyss',owner:'sibling',health:1,biomass:100,organs:{heart:1}}],projects:[]});const d={state:s,row:{strategy:'conversion'},record:{progress:{}},command:a=>calls.push(a),milestone:()=>{}};advanceConsensualSiblingRoute(d);assert.deepEqual(calls,action?[action]:[]);});
test('orbital bypass inspects before treaty and allows a second actual envoy crossing',async()=>{const {readFileSync}=await import('node:fs');const source=readFileSync(new URL('../scripts/helpers/fresh-commonwealth-adapter.mjs',import.meta.url),'utf8');assert.match(source,/t\.owner&&!actualAccess\(id\)&&\(t\.owned\|\|landed\)/);assert.match(source,/id!=='orbital'\|\|s\.humanAgendas\.contracts\.some/);assert.match(source,/actualAccess\(id\)\|\|\(id!=='orbital'&&entry\)/);assert.match(source,/record\.abyssForecast=/);});
test('Separate reserve recovery buys real destination provision without changing source lots',async()=>{
 const {advanceFreshPath}=await import('../scripts/helpers/fresh-commonwealth-adapter.mjs');
 const state=freezeModel({experienceFinales:{resolution:{kind:'separate',status:'active',vesselId:'v1',sourceId:'lunar_refuge',targetId:'cinderbelt',startedAt:100,delivered:308.642}},fleet:{vessels:[{id:'v1',body:{voyage:null,location:'cinderbelt',biomass:299.2},lots:[{sourceId:'lunar_refuge',amount:299.2,loadedAt:101}]}]}});
 const calls=[],marks=[];const d={state,record:{progress:{}},command:(action,payload)=>{calls.push({action,payload});return {ok:true};},milestone:(id,detail)=>marks.push({id,detail})};
 assert.deepEqual(advanceFreshPath(d),{working:true});
 assert.deepEqual(calls,[{action:'fleet-load',payload:{vesselId:'v1',amount:600,reserve:120}}]);
 assert.equal(marks[0].detail.originalSourceCargo,299.2);
 assert.equal(marks[0].detail.delivered,308.642);
});
