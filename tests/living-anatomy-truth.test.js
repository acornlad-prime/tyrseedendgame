import test from 'node:test';
import assert from 'node:assert/strict';
import { installedAnatomySvg, installedAnatomy } from '../src/living-anatomy-art.js';
import { livingLandscape } from '../src/living-landscape.js';
import { livingAreaPanel } from '../src/living-area-ui.js';
import { bodyPlansPanel } from '../src/body-plans-ui.js';
import { encounteredBodyPlansView } from '../src/living-world-guidance.js';
const esc = x=>String(x);
const fixture = () => ({siteId:'hollow',name:'Hollow',motif:'antarctic',biome:'ice',core:true,organs:[{id:'feeder',name:'Feeding tendrils',count:2},{id:'senses',name:'Listening tissue',count:1}],structures:[],marine:[],services:[],groups:[],growth:0,population:0,industry:0,exposure:12,stance:'conceal',areaKm2:null});
test('installed organs have distinct, counted forms; absent organs are not drawn',()=>{
 const m=fixture(), svg=installedAnatomySvg(m,'proof');
 assert.equal(installedAnatomy(m).length,3);
 for(const kind of ['heart','feeding','sensing']) assert.match(svg,new RegExp(`data-organ-kind="${kind}"`));
 assert.match(svg,/data-key="anatomy-feeder"[^>]*data-installed-count="2"/);
 assert.doesNotMatch(svg,/data-key="anatomy-collector"/);
 assert.match(svg,/tabindex="0"/);
 assert.match(svg,/conceptual layout, not measured depth/);
 assert.equal(installedAnatomySvg({...m,core:false,organs:[]},'empty'),'');
});
test('large counts remain explicit and geometry stays bounded',()=>{
 const svg=installedAnatomySvg({...fixture(),organs:[{id:'feeder',count:1000}]},'proof');
 assert.match(svg,/data-installed-count="1000"/);
 assert.match(svg,/Three symbols represent/);
 assert.ok(svg.length<6000);
});
test('installed fan changes only collecting membranes',()=>{
 const m={...fixture(),organs:[{id:'collector',count:2}]};
 const ordinary=installedAnatomySvg(m,'proof'),fan=installedAnatomySvg({...m,openedFan:true},'proof');
 assert.notEqual(ordinary,fan); assert.match(fan,/opened fan/);
 assert.equal(installedAnatomySvg(fixture(),'same'),installedAnatomySvg({...fixture(),openedFan:true},'same'));
});
test('both landscape paths replace misleading above-ground organ funnels',()=>{
 for(const siteId of ['hollow','city']){
  const svg=livingLandscape({...fixture(),siteId},'proof',esc);
  assert.match(svg,/data-key="installed-anatomy"/);
  assert.doesNotMatch(svg,/data-key="asset-organ-|data-key="core"/);
  assert.equal((svg.match(/data-key="anatomy-core"/g)||[]).length,1);
 }
 const panel=livingAreaPanel({}, {livingArea:fixture()});
 assert.match(panel,/Feeding tendrils ×2/); assert.match(panel,/does not move organs underground/);
});
const plans = () => ({siteId:'hollow',siteName:'Hollow',plans:[
 {id:'fan',name:'Fan',specializationId:'sun-fan',description:'Collect light',needs:[{amount:2,installed:2,pending:0,missing:0,alternatives:[{id:'collector',name:'Collector crown'}]}],specializationQuote:{cost:64,baseCost:64,duration:55,energy:2,attention:1},items:[]},
 {id:'citadel',name:'Citadel',specializationId:'fortress-ring',description:'Protect the body',needs:[],items:[]}
]});
test('optional Fan explains net benefit and future alternatives remain inspectable',()=>{
 const v=encounteredBodyPlansView({discoveries:[],campaign:{act:1}}, {bodyPlans:plans()});
 assert.equal(v.bodyPlans.plans.length,2);assert.match(v.bodyPlans.plans[1].futureReason,/discover/i);
 const panel=bodyPlansPanel({},v);
 assert.match(panel,/Optional body arrangements/);assert.match(panel,/Net power: \+3\/s/);
 assert.match(panel,/Arrange as Fan/);assert.match(panel,/Citadel · future alternative/);
 assert.doesNotMatch(panel,/Arrange as Citadel/);assert.match(panel,/Requires: 2 Collector crown/);
});
test('live projection reads installed local inventory and global exposure without mutation',async()=>{
 const {createGame}=await import('../src/engine.js');
 const {livingAreaView}=await import('../src/living-area.js');
 const s=createGame('hollow',{initializeMicrobial:false});
 const site=s.sites.find(t=>t.id===s.selectedSite);site.organs.feeder=2;site.organs.senses=1;s.exposure=17;s.stance='conceal';
 const before=JSON.stringify(s),m=livingAreaView(s);
 assert.equal(m.organs.find(o=>o.id==='feeder').count,2);
 assert.equal(m.organs.find(o=>o.id==='senses').name,'Listening tissue');
 assert.equal(m.exposure,17);assert.equal(m.stance,'conceal');assert.equal(m.openedFan,false);
 assert.equal(JSON.stringify(s),before);
 s.lifeBody.layouts.push({siteId:site.id,specializationId:'sun-fan'});
 assert.equal(livingAreaView(s).openedFan,true);
});

test('fresh real engine view keeps unchosen optional arrangements out of urgent guidance',async()=>{
 const {createGame,getView}=await import('../src/engine.js');
 const {livingWorldGuidance}=await import('../src/living-world-guidance.js');
 const {progressiveLivingWorldSection,livingWorldGuidancePanel}=await import('../src/living-world-guidance-ui.js');
 const s=createGame('hollow',{initializeMicrobial:false}),v=getView(s,{includePlanning:false});
 const g=livingWorldGuidance(s,v);
 assert.equal(g.pressures.filter(p=>p.system==='body').length,0);
 const section=g.sections.find(x=>x.system==='body');
 assert.equal(section.countLabel,'1 optional · 3 future');assert.equal(section.notice,null);
 assert.doesNotMatch(livingWorldGuidancePanel(s,{...v,livingWorldGuidance:g}),/Fan|collecting crowns/);
 const panel=progressiveLivingWorldSection(s,{...v,livingWorldGuidance:g},'body','<p>Optional catalog</p>');
 assert.match(panel,/1 optional · 3 future/);assert.doesNotMatch(panel,/4 current|Needs attention/);
 // A shared prerequisite under construction does not choose the Fan for you.
 const projected=structuredClone(v.bodyPlans);projected.plans[0].needs[0].pending=1;
 assert.equal(livingWorldGuidance(s,{...v,bodyPlans:projected}).pressures.filter(p=>p.system==='body').length,0);
});

test('actual installed failures and paid body jobs retain warning guidance',async()=>{
 const {createGame,getView}=await import('../src/engine.js');
 const {livingWorldGuidance}=await import('../src/living-world-guidance.js');
 // Authored damaged-layout boundary, not earned construction: installed Fan
 // survives in the layout ledger while its prerequisite crowns are absent.
 const s=createGame('hollow',{initializeMicrobial:false});
 s.lifeBody.layouts.push({id:'body-test',siteId:s.selectedSite,specializationId:'sun-fan',ownerId:null,maneuverUntil:0});
 const v=getView(s,{includePlanning:false}),g=livingWorldGuidance(s,v);
 const warning=g.pressures.find(p=>p.id==='body:installed:sun-fan');
 assert.ok(warning);assert.equal(warning.status,'blocked');assert.match(warning.detail,/collecting crowns/);
 const native={...v.lifeBody,options:[],jobs:[{id:'paid-fan',siteId:s.selectedSite,specializationId:'sun-fan',name:'The opened fan',status:'building',reason:'Not enough local energy.'}]};
 const job= livingWorldGuidance(s,{...v,lifeBody:native}).pressures.find(p=>p.id==='body:job:paid-fan');
 assert.ok(job);assert.equal(job.status,'blocked');assert.match(job.detail,/local energy/);
});
