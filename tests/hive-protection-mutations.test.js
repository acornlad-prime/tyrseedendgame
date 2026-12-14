import test from 'node:test';
import assert from 'node:assert/strict';
import {
 HIVE_MUTATIONS,createHiveMutations,hiveGeneticSources,hiveMutationQuote,
 hiveMutationsAction,tickHiveMutations,hiveMutationsHeldMaterial,
 hiveMutationsView,planetaryGeneticCapability,restoreHiveMutations,
} from '../src/hive-mutations.js';
import {createLocalHabitat,startLocalHabitat,localHabitatQuote,localHabitatHarvest} from '../src/local-habitat.js';
import {hiveMutationsPanel} from '../src/hive-mutations-ui.js';

const protections=['radiation-repair','buried-nodes','sacrificial-layers'];
const existing=['web','sieve','lure','jaws','crawler','porter','interceptor','armor','fleet','efficient','forest_gatherer','arid_carrier','abyssal_frames','forest-digestion','arid-dormancy','marine-circulation','armored-assault','distributed-synapse'];
// Authored functional fixture. Regional receipts below are explicit inputs from
// the native finite-stock owner, not a claim of earned campaign progression.
function state(){
 const site=(id,name)=>({id,name,owned:true,discovered:true,health:1,biomass:id==='hollow'?30000:20,feedstock:1000,organs:{feeder:1,senses:1,nursery:1}});
 const s={elapsed:0,selectedSite:'hollow',biomass:30040,stats:{spent:0,lost:0,gathered:0},totalGathered:0,discoveries:['rooting','defense','symbiosis','planetary_metabolism'],projects:[],campaign:{daughters:[]},microbialOrigin:{stage:'emerged',siteId:'hollow'},sites:[site('hollow','First hollow'),site('desert','Arid interior'),site('forest','Forest floor')],hungerBiosphere:{regions:{forest:{harvestedStock:0},desert:{harvestedStock:0}}}};
 s.hiveMutations=createHiveMutations(s);s.localHabitat=createLocalHabitat(s);startLocalHabitat(s);return s;
}
function localSample(s,id){
 for(const n of s.localHabitat.nodes)if(['sediment','meltwater','brine','shore','fissure','carcass'].includes(n.id))n.known=n.connected=true;
 s.localHabitat.selectedId=id;
 const t=s.sites[0],before=t.feedstock;
 for(let i=0;i<8;i++)localHabitatHarvest(s,t,localHabitatQuote(s,t,1,.25),.25);
 assert(t.feedstock<before);assert(s.localHabitat.nodes.find(n=>n.id===id).consumedKg>=.25);
}
function regionalSample(s,id){s.sites.find(t=>t.id===id).feedstock-=3;s.hungerBiosphere.regions[id].harvestedStock+=3;}
function advance(s,seconds,rate=1){for(let i=0;i<seconds*4;i++){s.elapsed+=.25;tickHiveMutations(s,.25,{siteRates:{hollow:{predatoryGrowthWork:{rate}}}});}}
function learn(s,id){const q=hiveMutationQuote(s,{id});assert.equal(q.reason,'',q.reason);assert(hiveMutationsAction(s,'hive-mutation',{id}).ok);advance(s,q.duration);assert(s.hiveMutations.learned.some(r=>r.id===id));}
function parents(s){
 localSample(s,'sediment');localSample(s,'meltwater');regionalSample(s,'forest');regionalSample(s,'desert');
 for(const id of ['sieve','crawler','jaws','porter','interceptor','armor','efficient','forest_gatherer','arid_carrier','arid-dormancy'])learn(s,id);
}

test('protection patterns extend the existing tree and preserve its prior definitions',()=>{
 for(const id of existing)assert(HIVE_MUTATIONS.some(d=>d.id===id));
 for(const id of protections){const d=HIVE_MUTATIONS.find(d=>d.id===id);assert(d);assert.equal(d.branch,'planetary');assert(d.parents.every(parent=>existing.includes(parent)));assert.deepEqual(d.expression,{kind:'planetary',id});assert(d.cost>0&&d.duration>0);assert.equal(d.sourceReceiptRequired,true);}
 const repair=HIVE_MUTATIONS.find(d=>d.id==='radiation-repair');assert.equal(repair.source,'stress-microbial');assert.match(repair.description,/never blast or heat/);assert.match(repair.description,/No nuclear exposure/);
 assert.equal(HIVE_MUTATIONS.find(d=>d.id==='buried-nodes').source,'soil');
 assert.equal(HIVE_MUTATIONS.find(d=>d.id==='sacrificial-layers').source,'protective');
 assert.equal(HIVE_MUTATIONS.find(d=>d.id==='armor').cost,18);assert.equal(HIVE_MUTATIONS.find(d=>d.id==='armor').expression.kind,'adaptation');
});

test('generic microbes, map knowledge, human meals and contamination cannot counterfeit specific protective sources',()=>{
 const s=state();localSample(s,'sediment');assert(hiveGeneticSources(s,'microbial').length>0);
 s.microbialOrigin.cellular={adaptation:'membrane',adaptedMassKg:.2,actions:[{kind:'encounter',id:'incorporate'}]};
 s.lifeAccount={receipts:[{eventId:'authored-consumed-meal',sourceId:'meal',outcome:'consumed',siteId:'hollow',people:1}]};
 s.planetaryWar={contamination:[{theaterId:'as_west',dose:100}]};
 assert.equal(hiveGeneticSources(s,'stress-microbial').length,0);assert.equal(hiveGeneticSources(s,'soil').length,0);
 assert.equal(planetaryGeneticCapability(s,'as_west','radiation-repair').ok,false);
 regionalSample(s,'forest');assert.equal(hiveGeneticSources(s,'stress-microbial').length,0);assert.match(hiveGeneticSources(s,'soil')[0].label,/soil organisms and their burrowing structures/);
 regionalSample(s,'desert');assert.match(hiveGeneticSources(s,'stress-microbial')[0].label,/microbial stress-response structures/);
 const before=structuredClone(s);hiveGeneticSources(s,'soil');hiveGeneticSources(s,'stress-microbial');assert.deepEqual(s,before);
});

test('missing specific sources offer native sampling actions with explicit organisms and no free sample',()=>{
 const s=state(),before=structuredClone(s);
 const repair=hiveMutationQuote(s,{id:'radiation-repair'}),burial=hiveMutationQuote(s,{id:'buried-nodes'});
 assert.deepEqual(repair.acquisition.payload,{siteId:'desert'});assert.equal(repair.acquisition.action,'feed');assert.match(repair.acquisition.label,/dryland microbial films/);
 assert.deepEqual(burial.acquisition.payload,{siteId:'forest'});assert.equal(burial.acquisition.action,'feed');assert.match(burial.acquisition.label,/soil organisms and burrowing structures/);
 assert.deepEqual(s,before);
 s.planetaryMetabolism={nodes:{as_west:{expressions:[]},af_central:{expressions:[]}},samples:[]};
 assert.deepEqual(hiveMutationQuote(s,{id:'radiation-repair'}).acquisition.payload,{theaterId:'as_west',amountKg:3});
 assert.deepEqual(hiveMutationQuote(s,{id:'buried-nodes'}).acquisition.payload,{theaterId:'af_central',amountKg:3});
 const html=hiveMutationsPanel(hiveMutationsView(s));assert.match(html,/data-action="planetary-metabolism-sample"/);assert.match(html,/Tissue expression costs extra/);assert.match(html,/radiation repair cannot prevent blast or heat damage/);
 assert.equal(s.planetaryMetabolism.samples.length,0);
});

test('protection study is paid, powered, source-backed knowledge, never a free local or hive-wide expression',()=>{
 const s=state();parents(s);
 s.planetaryMetabolism={nodes:{as_west:{expressions:[]},af_central:{expressions:[]}},samples:[]};
 const q=hiveMutationQuote(s,{id:'radiation-repair'}),mass=s.sites[0].biomass,field=structuredClone(s.planetaryMetabolism);
 assert(hiveMutationsAction(s,'hive-mutation',{id:'radiation-repair'}).ok);assert.equal(s.sites[0].biomass,mass-q.costKg);assert.equal(hiveMutationsHeldMaterial(s),q.costKg);
 advance(s,2,0);assert.equal(s.hiveMutations.jobs[0].progress,0);assert.equal(planetaryGeneticCapability(s,'as_west','radiation-repair').ok,false);
 assert.deepEqual(restoreHiveMutations(s.hiveMutations,s),s.hiveMutations);
 advance(s,q.duration);assert.equal(hiveMutationsHeldMaterial(s),0);assert.equal(planetaryGeneticCapability(s,'as_west','radiation-repair').ok,true);assert.deepEqual(s.planetaryMetabolism,field);
 for(const id of ['buried-nodes','sacrificial-layers'])learn(s,id);
 assert.deepEqual(restoreHiveMutations(s.hiveMutations,s),s.hiveMutations);
 for(const id of ['forest','desert'])s.sites.find(t=>t.id===id).owned=false;
 assert.equal(hiveGeneticSources(s,'soil').length,0);assert.equal(hiveGeneticSources(s,'stress-microbial').length,0);
 for(const id of protections)assert.equal(planetaryGeneticCapability(s,'an_refuges',id).ok,true,'learned knowledge survives losing source access');
 assert.deepEqual(restoreHiveMutations(s.hiveMutations,s),s.hiveMutations);assert.deepEqual(s.planetaryMetabolism,field);
});

test('regional and planetary protection receipts restore exactly and reject forged sources or free legacy claims',()=>{
 const s=state();parents(s);for(const id of protections)learn(s,id);
 for(const mutate of [
  r=>{r.source.id='forest';r.source.siteId='forest';},
  r=>{r.source.kind='living-field';},
  r=>{r.source={kind:'legacy-expression',id:'planetary:radiation-repair',siteId:null,label:'Forged free immunity'};r.costKg=0;r.siteId=null;},
 ]){const bad=structuredClone(s.hiveMutations);mutate(bad.learned.find(r=>r.id==='radiation-repair'));assert.throws(()=>restoreHiveMutations(bad,s),/Genetic/);}
 const gone=structuredClone(s);gone.hungerBiosphere.regions.desert.harvestedStock=0;assert.throws(()=>restoreHiveMutations(gone.hiveMutations,gone),/Genetic/);
 const p=state();parents(p);p.planetaryMetabolism={nodes:{as_west:{expressions:[]}},samples:[{id:'paid-arid-sample',theaterId:'as_west',amountKg:3,pressureKitKg:0}]};learn(p,'radiation-repair');
 const record=p.hiveMutations.learned.find(r=>r.id==='radiation-repair');assert.equal(record.source.kind,'planetary-sample');assert.equal(record.source.id,'paid-arid-sample');assert.match(record.source.label,/microbial stress-response structures/);assert.deepEqual(restoreHiveMutations(p.hiveMutations,p),p.hiveMutations);
 p.planetaryMetabolism.samples[0].theaterId='ocn_n_atlantic';assert.throws(()=>restoreHiveMutations(p.hiveMutations,p),/Genetic/);
 const h=state();h.planetaryTheaters={theaters:{af_central:{harvestedKg:3},as_west:{harvestedKg:3},ocn_n_atlantic:{harvestedKg:3}}};assert.equal(hiveGeneticSources(h,'soil')[0].id,'af_central');assert.equal(hiveGeneticSources(h,'stress-microbial')[0].id,'as_west');
});

test('source-less saves do not acquire new protection patterns through legacy adoption',()=>{
 const s=state();s.planetaryMetabolism={nodes:{as_west:{expressions:protections.map(id=>({id}))}},samples:[]};
 const adopted=restoreHiveMutations(undefined,s);assert.equal(adopted.learned.length,0);for(const id of protections)assert.equal(planetaryGeneticCapability({...s,hiveMutations:adopted},'as_west',id).ok,false);
});
