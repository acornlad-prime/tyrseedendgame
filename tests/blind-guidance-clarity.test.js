import test from 'node:test';
import assert from 'node:assert/strict';
import {openingLessonMarkup} from '../src/opening-guidance-ui.js';
import {microbialNextDecision} from '../src/microbial-origin-ui.js';
test('late help explains current primary screens and separate resource accounts',()=>{
 const h=openingLessonMarkup({campaign:{act:4}},'campaign-help');
 for(const t of ['Act 4','Operations','Transport','Patterns','Human front','Lesser paths','feedstock','Preparation is not arrival'])assert.ok(h.includes(t),t);
 assert.doesNotMatch(h,/Use your new senses/);
});
test('emergence comparison opens organ tool, not feeding ground',()=>{
 const h=openingLessonMarkup({localHabitat:{},microbialOrigin:{stage:'emerged'},sites:[]},'first-organs');
 assert.match(h,/data-body-tool-target="growth"/);
});
test('supporting tissue blocker recommends actual growth rather than more reserve',()=>{
 const h=microbialNextDecision({stage:'habitat',cellular:{differentiatedMassKg:.0000921,oxygen:1},foodSource:{accessibleKg:1},storedFoodKg:.00216,rates:{biomassRate:.0001},allocations:[{id:'growth'},{id:'reserve'}],allocation:'reserve',options:[{id:'tissue',name:'Living tissue',cost:.001,reason:'Build living tissue: 1 gram of supporting tissue is needed.'}]});
 assert.match(h,/Build the supporting tissue/);assert.match(h,/data-action="life-microbe-allocation"/);assert.match(h,/Stored food is not supporting tissue/);
});
import {bodyStatusPanel} from '../src/body-workspace-ui.js';
import {readFileSync} from 'node:fs';
import {restoreGame,quoteSiteOrder,act} from '../src/engine.js';
test('stalled occupied body explains maintenance before projects and honest garrison remedy',()=>{
 const h=bodyStatusPanel({id:'city',name:'Frei',biomass:0,health:1},{siteRates:{city:{supply:3.79,demand:9.57,maintenance:2.871,serviceDemand:2.7,service:.34}},projectRates:{p:{rate:0}}},{projects:[{id:'p',siteId:'city',duration:40,progress:0,name:'Crown'}]});assert.match(h,/Project priority cannot free power/);assert.match(h,/increase occupation resistance/);assert.match(h,/3.79/);
});
test('root quote is side effect free and matches the paid native target and payer',()=>{
 const s=restoreGame(JSON.parse(readFileSync('docs/qa/v061-gameplay-inputs/sector-cutoff.json'))),before=JSON.stringify(s),q=quoteSiteOrder(s,'colonize','reservoir');assert(q.ok);assert.equal(JSON.stringify(s),before);const payer=s.sites.find(t=>t.id===q.payerId),stock=payer.biomass;const r=act(s,'colonize',{siteId:'reservoir'});assert(r.ok,r.message);assert.equal(stock-payer.biomass,q.cost);assert.equal(s.projects.at(-1).duration,q.duration);assert.equal(s.projects.at(-1).target,q.targetId);
});
import {compactSections} from '../src/compact-navigation-ui.js';
import {lazyDetails} from '../src/lazy-details-ui.js';
test('opened empty optional sections explain absence instead of blank content',()=>{
 assert.match(compactSections([{id:'infrastructure',title:'Infrastructure',html:()=>''}],undefined,new Set(['infrastructure-details'])),/No current controls/);
 assert.match(lazyDetails('infrastructure','Infrastructure',()=>'',{expanded:new Set(['infrastructure'])}),/No current controls or records/);
});
test('compact body goal uses the same paid-work lifecycle instead of next-copy shortage',()=>{
 const h=bodyStatusPanel({id:'city',name:'Frei',biomass:0},{},{goal:{name:'Feeding tendrils',blocked:'Needs 23 kg at Frei'},goalLifecycle:{kind:'working',status:'Paid work paused',reason:'No work energy'}});assert.match(h,/Paid work paused/);assert.match(h,/No second payment/);assert.doesNotMatch(h,/Needs 23 kg/);
});
