import {identityNamingForm} from '../src/identity-ui.js';
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {getView,getDisplayView,restoreGame,step,createGame} from '../src/engine.js';
import {planningPanel} from '../src/planning-ui.js';
import {detectionStrip,openingResourceAccount} from '../src/opening-guidance-ui.js';
import {planetaryInvasionPanel,planetaryNuclearWarnings} from '../src/planetary-invasion-ui.js';
import {foodVulnerabilityPanel} from '../src/food-vulnerability-ui.js';
import {knownPlanningState,knownNetworkNotice} from '../src/knowledge-presentation-ui.js';
import {progressiveView,unfoldingState} from '../src/progressive-ui.js';
import {displayStateFor} from '../src/display-state.js';
import {createBiologicalCueTracker} from '../src/biological-cues.js';
const fixtures=['gameplay-v061/input-sector-post.json','performance-v061-trace/trace-input.json'];
const fixture=(path=fixtures[0])=>restoreGame(JSON.parse(readFileSync(new URL('../docs/qa/'+path,import.meta.url))));
const request=(sections=[])=>({version:1,tab:'operations',siteId:'glacier',theaterId:'oc_australia',openSections:sections,expandedDisclosures:sections,foodManagementPreview:false,selection:{planningSelection:null}});
const options=r=>({immutableDisplay:true,displayRequest:r});
const forecastKeys=['siteRates','projectRates','fleetRates','mobilityRates','regionalMobilityRates','strategicRates','dominionRates','regionalDevelopmentRates','daughterPlanRates','adaptationRates','descendantRates','transfers','treatyTransfers','controlledIncome','energySupply','energyDemand','energyUsed','biomassRate','powerFactor','pactIncome','governanceAttentionAvailable','operationAttentionAvailable','transferRate','logisticsLinks'];
test('dedicated Operations builder preserves exact active controls, observed global facts and objective markup',()=>{
 for(const path of fixtures)for(const sections of [[],['invasion-plans-oc_australia','invasion-substrate-oc_australia','passage-windows']]){
 const s=fixture(path),before=JSON.stringify(s),r=request(sections),full=getView(s,options(r)),scoped=getDisplayView(s,options(r));
 assert.equal(scoped.displayProjection.mode,'operations-summary');assert.deepEqual(scoped.identity,full.identity);assert.equal(identityNamingForm(scoped.identity),identityNamingForm(full.identity));
 const compact=displayStateFor(s,scoped,r);assert.equal(compact.mode,'compact');
 for(const fn of [detectionStrip,openingResourceAccount])assert.equal(fn(compact.state,scoped),fn(s,full),'compact '+fn.name);
 assert.equal(planningPanel(compact.state,scoped),planningPanel(s,full));
 assert.deepEqual(createBiologicalCueTracker().update(compact.state,null),createBiologicalCueTracker().update(s,null));
 assert.deepEqual(scoped.planetaryInvasion,full.planetaryInvasion,'all invasion fields, active quotes, alerts and paused/hidden findings');
 for(const key of forecastKeys)assert.deepEqual(scoped[key],full[key],key);
 for(const key of ['known','mapSites','selectedSite','selectedDetail','partial','actors','forces','projects','logs'])assert.deepEqual(scoped.presentation[key],full.presentation[key],'observed '+key);
 for(const key of ['governance','engagement','encounterConsumption','foodVulnerability','planetaryContinuity'])assert.deepEqual(scoped[key],full[key],key);
 if(sections.includes('passage-windows'))assert.deepEqual(scoped.planetaryRouteWindows,full.planetaryRouteWindows);
 for(const expanded of [false,true])assert.equal(planningPanel(s,scoped,null,{expanded}),planningPanel(s,full,null,{expanded}),'objective markup');
 for(const fn of [detectionStrip,openingResourceAccount])assert.equal(fn(s,scoped),fn(s,full),fn.name);
 assert.equal(knownNetworkNotice(scoped),knownNetworkNotice(full));
 assert.equal(planetaryNuclearWarnings(scoped.planetaryInvasion),planetaryNuclearWarnings(full.planetaryInvasion));
 assert.equal(foodVulnerabilityPanel(scoped.foodVulnerability),foodVulnerabilityPanel(full.foodVulnerability));
 assert.equal(planetaryInvasionPanel(scoped.planetaryInvasion,{selectedId:r.theaterId,expanded:new Set(sections)}),planetaryInvasionPanel(full.planetaryInvasion,{selectedId:r.theaterId,expanded:new Set(sections)}));
 const a=unfoldingState(knownPlanningState(s,full),progressiveView(knownPlanningState(s,full),full)),b=scoped.displayNavigation;
 for(const key of ['operations','relations','life','horizons'])assert.equal(b[key],!!a[key],key+' navigation');
 assert.equal(JSON.stringify(s),before,'display reads never mutate authority/save');
 assert.deepEqual(createBiologicalCueTracker().update(s,null),createBiologicalCueTracker().update(restoreGame(JSON.parse(before)),null));
 }
});
test('unaudited contexts fall back to complete getView without sparse invented owner rows',()=>{
 const variants=[['other tab',(s,r)=>r.tab='body'],['overview',(s,r)=>r.expandedDisclosures=['campaign-command-overview']],['local controls',(s,r)=>r.expandedDisclosures=['planetary-local-controls']],['research',(s)=>s.discoveries=s.discoveries.filter(id=>id!=='rooting')],['selected plan',(s,r)=>r.selection.planningSelection='research:rooting'],['food review',(s,r)=>r.foodManagementPreview=true],['act',(s)=>s.campaign.act=3],['deprecated',(s)=>s.deprecatedPathsEnabled=true],['pending decision',(s)=>s.event={id:'test'}],['missing disclosures',(s,r)=>delete r.expandedDisclosures],['missing food flag',(s,r)=>delete r.foodManagementPreview],['partial contact',(s)=>{s.mindContinuity.bodies.push({siteId:s.sites.find(t=>t.owned).id,mode:'isolated',lostAt:null,separatedAt:s.elapsed,reunitedAt:null,promises:[],experiences:[],localReports:[],discoveries:[],unrecorded:false});}],['no known senses',(s)=>{s.discoveries=s.discoveries.filter(id=>id!=='senses');for(const t of s.sites)t.organs.senses=0;}]];
 for(const [name,mutate] of variants){const s=fixture(),r=request();mutate(s,r);const full=getView(s,options(r)),scoped=getDisplayView(s,options(r));assert.notEqual(scoped.displayProjection?.mode,'operations-summary',name);assert.deepEqual(scoped,full,name);}
});
test('microscopic opening retains the complete diagnostic view',()=>{const s=createGame(),r=request();assert.deepEqual(getDisplayView(s,options(r)),getView(s,options(r)));});
test('dedicated display leaves current native continuation and saves unchanged',()=>{
 const a=fixture(),b=structuredClone(a);getDisplayView(a,options(request()));a.paused=b.paused=false;a.speed=b.speed=1;step(a,.25);step(b,.25);assert.deepEqual(a,b);assert.deepEqual(restoreGame(a),restoreGame(b));
});
