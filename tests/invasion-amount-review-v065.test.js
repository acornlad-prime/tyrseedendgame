import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {reviewInvasionAmount} from '../src/invasion-amount-review.js';
import {createInvasionDraftStore} from '../src/invasion-drafts.js';
import {planetaryInvasionFormPayload,planetaryInvasionPanel} from '../src/planetary-invasion-ui.js';
import {createGame} from '../src/engine.js';
import {ensurePlanetaryTheaters} from '../src/planetary-theaters.js';
import {createPlanetaryWar,planetaryWarActionQuote} from '../src/planetary-war.js';
import {createPlanetaryMetabolism,restorePlanetaryMetabolism,planetaryMetabolismQuote} from '../src/planetary-metabolism.js';
import {planetarySectorModel} from '../src/planetary-sectors.js';

// Authored module boundaries only. No exported save, live campaign, browser,
// native tick, earned-progress claim or action dispatcher is used in this file.
function fixture(id='sa_southern'){
 const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});
 s.event=null;s.lifeStory.pending=null;s.campaign.act=4;s.discoveries.push('planetary_metabolism');s.hiveMutations=undefined;
 for(const site of s.sites){site.owned=true;site.discovered=true;site.owner=null;site.health=1;site.ruined=false;site.biomass=1e12;site.reserve=0;}
 assert(ensurePlanetaryTheaters(s).ok);s.planetaryWar=createPlanetaryWar(s);
 const siteId=id==='as_china'?'meridian':'coast',capitalKg=1e8,fuelKg=capitalKg*.5,reserveKg=capitalKg*.3;
 s.sites.find(t=>t.id===siteId).biomass-=capitalKg+fuelKg+reserveKg;
 const raw=createPlanetaryMetabolism(s);raw.version=1;
 raw.nodes[id]={theaterId:id,createdAt:s.elapsed,roles:{assault:capitalKg*.2,infiltration:0,feeding:capitalKg*.35,freight:capitalKg*.2,defense:capitalKg*.15,synapse:capitalKg*.1},reserveKg,fuelKg,profile:'balanced',commitment:'hold',legacyReachKm2:0,harvestedAreaKm2:0,maintainedSeconds:0,operatingFactor:0,processingRateKgPerSecond:0,freightRateKgPerSecond:0,fuelSpentKg:0,lastReason:'Authored paid historical body.',standingHarvest:null,processingOrder:null,samplingOrder:null,expressions:[]};
 raw.imports.push({sourceType:'site',sourceId:siteId,theaterId:id,capitalKg,fuelKg,reserveKg,count:1,lastAt:s.elapsed,receipt:null});raw.totals.importedKg=capitalKg+fuelKg+reserveKg;s.planetaryMetabolism=restorePlanetaryMetabolism(raw,s);
 return s;
}
const harvestApi={planetaryWarHarvestAccess:(s,id)=>({ok:true,securedAreaKm2:s.planetaryTheaters.theaters[id].initialAreaKm2,extractionFactor:1})};
const quoteFor=s=>(action,payload)=>action==='planetary-assault'?planetaryWarActionQuote(s,action,payload):planetaryMetabolismQuote(s,action,payload,harvestApi);
const harvestDraft=(extra={})=>({action:'planetary-metabolism-harvest',formId:'harvest-sa_southern',payload:{theaterId:'sa_southern',commitment:'resupply',maxSourceKg:1000,confirm:true,...extra}});
const frontDraft=(id='sa_southern',extra={})=>({action:'planetary-assault',formId:'assault-'+id,payload:{sourceTheaterId:id,targetTheaterId:id,objective:'industry',assaultKg:10000,infiltrationKg:0,defenseKg:1000,fuelKg:100000,areaKm2:1000,...extra}});
function form(draft,values){
 const fields=Object.entries(values).map(([name,value])=>({dataset:{invasionField:name},tagName:typeof value==='number'?'INPUT':'SELECT',type:typeof value==='number'?'number':'select-one',value:String(value)}));
 const owner={dataset:{invasionForm:draft.action,invasionFormId:draft.formId,invasionBase:JSON.stringify(draft.payload)},querySelectorAll:()=>fields};
 for(const field of fields)field.closest=()=>owner;
 return {owner,fields,button:{closest:()=>owner},root:{querySelectorAll:selector=>selector==='[data-invasion-field]'?fields:[]}};
}
function display(){
 const t={id:'sa_southern',name:'Authored front',neighborIds:[],domainId:'south_america',areaKm2:100,controlledAreaKm2:99.75,consumedAreaKm2:0,convertedAreaKm2:0,tissueKg:1e6,physicalAreaKm2:2,stockKg:.375,population:0,captured:0,displaced:0,roles:{assault:200000,defense:150000},reserveKg:100000,fuelKg:20000,namedSites:[],nativeRemainder:null};
 return {visible:true,active:true,theaters:[t],objective:{},profiles:[],roles:[],capabilities:[],sources:[],fronts:[],links:[],shipments:[],operations:[],totals:{},news:[]};
}

test('clearing fields still sends zero; normal review preserves explicit manual budgets',()=>{
 for(const [draft,key] of [[harvestDraft(),'maxSourceKg'],[frontDraft(),'areaKm2']]){
  const f=form(draft,{[key]:12});f.fields[0].value='';
  assert.equal(planetaryInvasionFormPayload(f.button).payload[key],0);
  f.fields[0].value='12.125';const parsed=planetaryInvasionFormPayload(f.button),seen=[];
  const reviewed=reviewInvasionAmount(parsed,(action,payload)=>{seen.push({...payload});return {ok:true,[key]:payload[key]};});
  assert.equal(seen[0][key],12.125);assert.equal(reviewed.payload[key],12.125);assert(!reviewed.maximumField);
 }
});

test('explicit current-source maximum replaces a stale edited cap without changing native state',()=>{
 const s=fixture(),stock=s.planetaryTheaters.theaters.sa_southern;stock.stockKg=42.375;
 const d=harvestDraft(),store=createInvasionDraftStore(),f=form(d,{maxSourceKg:1000});store.remember(f.fields[0],s);
 const remount=form(d,{maxSourceKg:42.375});store.restore(remount.root,s);assert.equal(remount.fields[0].value,'1000');
 const parsed=planetaryInvasionFormPayload(remount.button),before=structuredClone(s);
 assert.equal(reviewInvasionAmount(parsed,quoteFor(s)).quote.ok,false);
 const reviewed=reviewInvasionAmount(parsed,quoteFor(s),'maxSourceKg');assert(reviewed.quote.ok,reviewed.quote.reason);
 assert.equal(reviewed.payload.maxSourceKg,42.375);assert.equal(parsed.payload.maxSourceKg,1000);assert.deepEqual(s,before);
 // The app performs this only after a successful explicit maximum review.
 remount.fields[0].value=String(reviewed.payload.maxSourceKg);store.remember(remount.fields[0],s);
 const next=form(d,{maxSourceKg:3});store.restore(next.root,s);assert.equal(next.fields[0].value,'42.375');
});

test('fractional source maximum is exact, paid and frozen rather than reevaluated on commit',()=>{
 const s=fixture(),stock=s.planetaryTheaters.theaters.sa_southern;stock.stockKg=.375;
 const review=reviewInvasionAmount(harvestDraft(),quoteFor(s),'maxSourceKg');assert(review.quote.ok,review.quote.reason);
 assert.equal(review.payload.maxSourceKg,.375);assert(review.quote.costKg>0);
 stock.stockKg=.75;assert.equal(quoteFor(s)(review.action,review.payload).maxSourceKg,.375);
 stock.stockKg=.125;assert.equal(quoteFor(s)(review.action,review.payload).ok,false);
 const html=planetaryInvasionPanel(display(),{preview:review});assert.match(html,/Finite native source limit: 0\.375 kg/);assert.match(html,/data-invasion-field="maxSourceKg" type="number" min="0" step="any" value="0\.375"/);
 assert.match(html,/data-invasion-maximum="maxSourceKg"/);assert.match(html,/data-invasion-maximum="areaKm2"/);
 const commit=html.match(/data-action="planetary-metabolism-harvest" data-life-payload="([^"]+)"/);assert(commit);assert.equal(JSON.parse(commit[1].replaceAll('&quot;','"')).maxSourceKg,.375);
});

test('native maximum uses sub-rounding frontage and subtracts another front reservation',()=>{
 const s=fixture(),t=s.planetaryTheaters.theaters.sa_southern;t.controlledAreaKm2=t.initialAreaKm2-.125;
 s.planetaryWar.assaults.push({id:'authored-other-front',kind:'assault',sourceTheaterId:'sa_amazon',targetTheaterId:'sa_southern',status:'fighting',areaKm2:.03125});
 const before=structuredClone(s),d=frontDraft(),review=reviewInvasionAmount(d,quoteFor(s),'areaKm2');
 assert(review.quote.ok,review.quote.reason);assert.equal(review.payload.areaKm2,.09375);assert.equal(d.payload.areaKm2,1000);assert.deepEqual(s,before);
 assert.equal(quoteFor(s)(d.action,d.payload).ok,false);
 const html=planetaryInvasionPanel(display(),{preview:review});assert.match(html,/Committed frontage: 0\.09375 km²/);
 s.planetaryWar.assaults[0].areaKm2=.0625;assert.equal(quoteFor(s)(review.action,review.payload).ok,false,'new reservation invalidates the frozen frontage');
 s.planetaryWar.assaults.length=0;assert.equal(quoteFor(s)(review.action,review.payload).areaKm2,.09375,'freed ground never expands a reviewed budget');
});

test('sub-milli frontage and tissue-limited maximum retain native precision',()=>{
 const s=fixture(),t=s.planetaryTheaters.theaters.sa_southern;
 const capacity=reviewInvasionAmount(frontDraft(),quoteFor(s),'areaKm2');assert(capacity.quote.ok,capacity.quote.reason);assert(capacity.payload.areaKm2>0&&capacity.payload.areaKm2<t.initialAreaKm2);
 t.controlledAreaKm2=t.initialAreaKm2-1/4096;
 const tiny=reviewInvasionAmount(frontDraft(),quoteFor(s),'areaKm2');assert(tiny.quote.ok,tiny.quote.reason);assert.equal(tiny.payload.areaKm2,1/4096);
 const html=planetaryInvasionPanel(display(),{preview:tiny});assert.match(html,/Committed frontage: 0\.000244140625 km²/);assert.match(html,/data-invasion-field="areaKm2" type="number" min="0" step="any"/);
});

test('fresh target and sector selections reach native quote; automatic sector is frozen',()=>{
 const s=fixture('as_china'),m=planetarySectorModel(s,'as_china'),coast=m.sectors.find(x=>x.id==='coast'),river=m.sectors.find(x=>x.id==='river');
 coast.controlledAreaKm2=coast.initialAreaKm2-.125;river.controlledAreaKm2=river.initialAreaKm2-.375;
 const auto=reviewInvasionAmount(frontDraft('as_china'),quoteFor(s),'areaKm2');assert(auto.quote.ok,auto.quote.reason);assert.equal(auto.payload.areaKm2,.125);assert.equal(auto.payload.targetSectorId,'coast');
 const f=form(frontDraft('as_china'),{targetTheaterId:'as_china',targetSectorId:'river',areaKm2:99});
 const riverReview=reviewInvasionAmount(planetaryInvasionFormPayload(f.button),quoteFor(s),'areaKm2');assert(riverReview.quote.ok,riverReview.quote.reason);assert.equal(riverReview.payload.areaKm2,.375);assert.equal(riverReview.payload.targetSectorId,'river');
 f.fields.find(x=>x.dataset.invasionField==='targetTheaterId').value='as_india';
 f.fields.find(x=>x.dataset.invasionField==='targetSectorId').value='';
 const received=[];reviewInvasionAmount(planetaryInvasionFormPayload(f.button),(a,p)=>{received.push({...p});return {ok:false,reason:'Authored unavailable route.'};},'areaKm2');
 assert.equal(received[0].targetTheaterId,'as_india');assert.equal(received[0].targetSectorId,'');assert(!('areaKm2' in received[0]));assert.equal(riverReview.payload.targetTheaterId,'as_china');
});

test('maximum cannot bypass native fuel/access checks and failed review does not replace an amount',()=>{
 const s=fixture(),draft=frontDraft('sa_southern',{fuelKg:0}),review=reviewInvasionAmount(draft,quoteFor(s),'areaKm2');assert.equal(review.quote.ok,false);assert.match(review.quote.reason,/fuel/);assert(!review.maximumField);assert.equal(draft.payload.areaKm2,1000);
 const blocked=reviewInvasionAmount(harvestDraft(),(a,p)=>planetaryMetabolismQuote(s,a,p,{planetaryWarHarvestAccess:()=>({ok:false,reason:'Authored lost access.'})}),'maxSourceKg');assert.equal(blocked.quote.ok,false);assert.equal(blocked.quote.reason,'Authored lost access.');assert(!blocked.maximumField);
 for(const value of [0,-1,Infinity,NaN,undefined])assert.equal(reviewInvasionAmount(harvestDraft(),()=>({ok:true,maxSourceKg:value}),'maxSourceKg').quote.ok,false);
 assert.throws(()=>reviewInvasionAmount(frontDraft('sa_southern',{objective:'pursuit'}),()=>({ok:true,areaKm2:1}),'areaKm2'),/no current maximum/);
});

test('source identity, commitment and repeated reviews remain explicit and finite',()=>{
 for(const source of [{siteId:'named-source'},{sourceDomainId:'south_america'}]){
  const d=harvestDraft({...source,commitment:'defend'}),seen=[];
  const quote=(a,p)=>{seen.push({...p});return {ok:true,maxSourceKg:1.125};};
  const a=reviewInvasionAmount(d,quote,'maxSourceKg'),b=reviewInvasionAmount(d,quote,'maxSourceKg');
  assert.deepEqual(a,b);assert.equal(seen.length,2);for(const p of seen){assert(!('maxSourceKg' in p));assert.equal(p.commitment,'defend');for(const [k,v] of Object.entries(source))assert.equal(p[k],v);}
  d.payload.commitment='expand';assert.equal(a.payload.commitment,'defend');
 }
});

test('app wires explicit maximum through native review and draft preservation, never command dispatch',()=>{
 const src=fs.readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 const branch=src.slice(src.indexOf('if(target.dataset.invasionReview||target.dataset.invasionMaximum)'),src.indexOf('if(target.dataset.bodyTool)'));
 assert.match(branch,/reviewInvasionAmount\(draft,\(action,payload\)=>quotePlanetaryInvasion\(state,action,payload\),maximumField\)/);
 assert.match(branch,/if\(invasionPreview.maximumField\)/);assert.match(branch,/field.value=String\(invasionPreview.payload\[invasionPreview.maximumField\]\)/);assert.match(branch,/invasionDraftStore.remember\(field,state\)/);assert.doesNotMatch(branch,/\bcommand\(/);
});
