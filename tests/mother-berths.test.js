import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,restoreGame} from '../src/engine.js';
import {motherAction,motherTick,motherView,motherCanBerth,motherHasSupport,motherMaterialBank} from '../src/mother.js';
import {createMotherAccess,restoreMotherAccess} from '../src/mother-berths.js';
import {motherPanel} from '../src/mother-ui.js';
const at=(s,id)=>s.sites.find(t=>t.id===id),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`);
const api={note(){},motherHasSupport,motherMaterialBank};
function state(){const s=createGame();s.campaign.act=5;s.late.mother.stage='demands';for(let i=0;i<550;i++){s.elapsed++;s.late.mother.elapsed++;motherTick(s,{},1,api);}Object.assign(s.late.ark,{built:true,launched:true,location:'pelagos',biomass:1000});return s;}
function tick(s,n,hooks=api,f={}){for(let i=0;i<n;i++){s.elapsed++;s.late.mother.elapsed++;motherTick(s,f,1,hooks);}}
test('limited berth pays both actual sources, binds its original vessel, grants only timed access and expires peacefully',()=>{
 const s=state(),a=s.lineage.strategy.access,mother=s.late.mother.biomass,original=s.late.ark,other={built:true,voyage:null,location:'pelagos',biomass:500};let selected='vessel-1';const hooks={...api,currentVesselId:()=>selected,vesselBodyFor:(s,id)=>id==='vessel-1'?original:other};
 assert.equal(motherAction(s,'mother-berth',{targetId:'rendezvous'},hooks).ok,true);near(original.biomass,850);near(s.late.mother.biomass,mother-150);assert.equal(a.talk.sourceVesselId,'vessel-1');assert.equal(motherCanBerth(s,'rendezvous'),false);tick(s,50,hooks);selected='vessel-2';s.late.ark=other;tick(s,50,hooks);near(a.talk.progress,100);original.location='cinderbelt';tick(s,20,hooks);near(a.talk.progress,100);original.location='pelagos';tick(s,20,hooks);assert.equal(a.talk,null);assert.equal(motherCanBerth(s,'rendezvous'),true);assert.equal(at(s,'rendezvous').owned,false);assert.equal(s.lineage.compact,null);assert.equal(s.late.mother.paid,0);near(other.biomass,500);assert.deepEqual(restoreMotherAccess(structuredClone(a),s),a);
 s.elapsed=a.grants[0].until;assert.equal(motherCanBerth(s,'rendezvous'),false);assert.equal(s.late.mother.opposed,false);
});
test('a distant Earth bank and an absent route cannot purchase access; failed proposals spend nothing',()=>{
 const s=state();s.selectedSite='hollow';at(s,'hollow').biomass=10000;s.late.ark.location='orbital';const before=structuredClone(s);assert.equal(motherAction(s,'mother-berth',{targetId:'rendezvous',sourceKind:'site'},api).ok,false);assert.deepEqual(s,before);assert.equal(motherAction(s,'mother-berth',{targetId:'rendezvous'},api).ok,false);assert.deepEqual(s,before);
});
test('an actual stellar source needs local power throughout talks and a successor cannot inherit consent',()=>{
 const s=state(),t=at(s,'pelagos');Object.assign(t,{owned:true,biomass:500});s.selectedSite=t.id;assert.equal(motherAction(s,'mother-berth',{targetId:'rendezvous',sourceKind:'site'},api).ok,true);tick(s,20);near(s.lineage.strategy.access.talk.progress,0);tick(s,20,api,{siteRates:{pelagos:{maintenanceFactor:1}}});near(s.lineage.strategy.access.talk.progress,20);s.campaign.daughters.push({id:'d1',status:'independent',holdings:['pelagos']});tick(s,20,api,{siteRates:{pelagos:{maintenanceFactor:1}}});near(s.lineage.strategy.access.talk.progress,20);assert.equal(motherAction(s,'mother-abandon-berth',{},api).ok,true);assert.equal(s.lineage.strategy.access.talk,null);assert.equal(motherCanBerth(s,'rendezvous'),false);assert.equal(s.late.mother.opposed,false);
});
test('paid berth native state rejects changed fees, timelines, forged routes and missing version-two state',()=>{
 const s=state();motherAction(s,'mother-berth',{targetId:'rendezvous'},api);for(const change of [a=>a.talk.cost++,a=>a.talk.motherCost++,a=>a.talk.sourceId='hollow',a=>a.talk.sourceVesselId=null,a=>a.talk.progress=121,a=>a.spent=0]){const bad=structuredClone(s.lineage.strategy.access);change(bad);assert.throws(()=>restoreMotherAccess(bad,s));}
 assert.deepEqual(restoreMotherAccess(undefined,s),createMotherAccess());const raw=structuredClone(s);delete raw.lineage.strategy.access;assert.throws(()=>restoreGame(raw));
});
test('berth UI explains preserved title, actual payment, nonviolent expiry and separate compacts',()=>{
 const s=state();at(s,'rendezvous').discovered=true;const v={late:{mother:{...s.late.mother,...motherView(s,api)}}},escape=x=>String(x).replaceAll('<','&lt;'),html=motherPanel(s,v,{escape,num:String,icon:()=>'',actionButton:(label,action)=>`<button data-action="${action}">${label}</button>`});for(const phrase of ['mother-berth','150 biomass','1,800','onward travel','Remote Earth stock','Mother keeps her title','separate lineage compact'])assert.ok(html.includes(phrase),phrase);
});
test('Mother hull construction needs unused supported local power and each nursery has bounded attention',async()=>{
 const {motherFleetBuildFactor}=await import('../src/mother.js'),s=state(),job={id:'hull-1',actorId:'mother',siteId:'rendezvous',energy:8,attention:2},other={...job,id:'hull-2'},hooks={...api,fleetConstructionWork:()=>[job,other]};
 assert.ok(motherFleetBuildFactor(s,job,job,.25,hooks)>0);assert.equal(motherFleetBuildFactor(s,other,other,.25,hooks),0);at(s,'rendezvous').energy=0;assert.equal(motherFleetBuildFactor(s,job,job,.25,hooks),0);
});
