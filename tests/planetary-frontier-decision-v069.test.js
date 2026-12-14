import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {restoreGame,getView} from '../src/engine.js';
import {planetaryRegionalWork} from '../src/planetary-regional-work.js';
import {planetaryDecisionModel,planetaryDecisionPanel} from '../src/planetary-operations-ui.js';
import {planetaryInvasionPanel} from '../src/planetary-invasion-ui.js';
import {regionalWorkDisclosures} from '../src/planetary-work-ui.js';

const capReason='The approved new-tissue limit is reached before the chosen tissue goal. Review a new bounded tissue budget; existing paid anatomy remains.';
const t={id:'a',name:'Atlantic',roles:{feeding:100,freight:100,synapse:100},health:1,tissueKg:300,fuelKg:500,reserveKg:1000,immatureKg:0,namedSites:[]};
const goal=()=>({id:'goal',status:'active',goal:{kind:'watershed',id:'a',amount:100},anatomyId:'membrane',processedKg:25,committedKg:50,tissueKgCap:50,reason:'Digestion and new anatomy advance together through the same finite local source and paid work.'});
const report=(limits,extra={})=>({active:true,elapsed:100,theaters:[t],operations:[],shipments:[],links:[],frontier:{nodes:[{theaterId:'a',frontier:goal(),frontierLimits:limits,suggestion:{},fixedAnatomy:[],...extra}]}});

test('a spent required-tissue allowance blocks the goal while absorption may remain allowed',()=>{
 const v=report({tissueGapKg:10,sourceAreaGapKm2:5,tissueBudgetKg:0,workRemainingKg:0,pendingKg:0,canAbsorb:true,canFundTissue:false,constructionAllowed:false,biologicalWait:false,reasons:[{kind:'tissue-cap',text:capReason}]}),before=structuredClone(v),r=planetaryRegionalWork(v)[0];
 assert.equal(r.status,'Tissue limit reached');assert.equal(r.priority,'blocked');assert.match(r.reason,/Source absorption can still proceed/);assert.doesNotMatch(r.reason,/all work|feeding.*stopped/);assert.match(r.detail,/10 kg more tissue/);assert.match(r.detail,/5 km²/);
 assert.equal(r.target.section,'frontier-watershed-a');assert.deepEqual(regionalWorkDisclosures('a',r.target.section,r.target.disclosures),['frontier-watershed-a','manual-front-a']);assert.equal(r.inspect.section,'living-front-a');assert.deepEqual(v,before);
});

test('active direction alone is not work evidence; funded biological development remains distinct',()=>{
 const v=report(null),r=planetaryRegionalWork(v)[0];assert.equal(r.status,'Progress not reported');assert.equal(r.priority,'decision');
 v.frontier.nodes[0].frontierLimits={workRemainingKg:0,pendingKg:5,biologicalWait:true,reasons:[]};v.frontier.nodes[0].fixedAnatomy=[{id:'membrane',capitalKg:5,pendingKg:5,broods:[{capitalKg:5,workKg:10,readyAt:150}]}];
 const growing=planetaryRegionalWork(v).find(r=>r.kind==='frontier');assert.equal(growing.status,'Growing');assert.equal(growing.priority,'progressing');
});

test('earned default names paid owners and reports the capped goal without stopping other living work',()=>{
 const sha='32aefb24829d99e32fd8bea1d7e69ffb232a75ee4690dabcf7d6b8eb817ea4ad',bytes=readFileSync(new URL(`../artifacts/browser-checkpoints/sha256/${sha}/save.json`,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),sha);
 const s=restoreGame(JSON.parse(bytes)),before=JSON.stringify(s),theaterId='ocn_s_atlantic',v=getView(s,{displayRequest:{version:1,tab:'operations',theaterId,openSections:[]},immutableDisplay:true}).planetaryInvasion,t=v.theaters.find(t=>t.id===theaterId),f=v.frontier.nodes.find(f=>f.theaterId===theaterId),l=f.frontierLimits,m=planetaryDecisionModel(v,theaterId),r=m.work.find(w=>w.kind==='frontier');
 assert.equal(f.frontier.committedKg,f.frontier.tissueKgCap);assert(l.tissueGapKg>8.7e6);assert(l.sourceAreaGapKm2>53);assert.equal(l.tissueBudgetKg,0);assert.equal(l.pendingKg,0);assert.equal(l.workRemainingKg,0);assert.equal(l.canFundTissue,false);assert.equal(l.constructionAllowed,false);assert.equal(l.biologicalWait,false);assert.equal(l.canAbsorb,true);
 assert.equal(r.status,'Tissue limit reached');assert.equal(r.priority,'blocked');assert.equal(m.stop,r.reason);assert.equal(m.entries.find(e=>e.priority==='blocked').id,r.id);assert.match(r.reason,/Source absorption can still proceed/);
 assert.notEqual(m.work.find(w=>w.kind==='feeding').priority,'blocked');assert.equal(m.work.find(w=>w.kind==='artery').status,'Working');assert.equal(m.work.find(w=>w.kind==='cognition').status,'Working');assert.equal(m.work.find(w=>w.kind==='support').status,'Progress not reported');
 const html=planetaryDecisionPanel(v,theaterId,{operationsPriority:'decision'}),start=html.indexOf('<ul class="operations-paid-summary"'),summary=html.slice(start,html.indexOf('</ul>',start));assert(start>0);assert.equal(m.work.length,5);
 for(const w of m.work){assert(summary.includes(`data-paid-owner="${w.id}"`));assert(summary.includes(w.title));assert(summary.includes(w.status));const a=w.inspect||w.target;if(a.section)assert(summary.includes(`data-section="${a.section}"`));}
 assert.doesNotMatch(summary,/data-operation-priority|<progress|shared work-kg remaining/);assert.match(html,/<strong>Next:<\/strong> Bounded living growth/);assert.match(html,/data-section="frontier-watershed-ocn_s_atlantic"/);
 const full=planetaryInvasionPanel(v,{selectedId:theaterId,expanded:new Set(['frontier-watershed-'+theaterId,'invasion-theater-account'])});assert.match(full,/data-invasion-form-id="frontier-watershed-ocn_s_atlantic"/);assert.match(full,/data-invasion-form="planetary-frontier-redirect"/);
 assert.equal(t.immatureKg,0);assert.equal(f.fixedImmatureKg,0);assert.match(full,/No immature field brood is waiting to grow/);assert.doesNotMatch(full,/This tissue is still growing and vulnerable|Committed tissue still needs to grow/);assert.equal(JSON.stringify(s),before);
});
