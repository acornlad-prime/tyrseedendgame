import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {planetaryPreflightPanel,planetaryPreflightModel} from '../src/planetary-preflight-ui.js';
import {planetaryInvasionPanel} from '../src/planetary-invasion-ui.js';
import {planetaryAwakeningHuntQuote} from '../src/planetary-awakening-hunt.js';
import {planetaryEndingHistory} from '../src/planetary-ending-history.js';
import {fixture,theaterId,footholdPayload} from './fixtures/planetary-foothold-v068/authored.js';
import {planetaryFootholdIntentQuote,planetaryFootholdIntentAction,planetaryFootholdIntentTick} from '../src/planetary-foothold-intent.js';
import {planetaryWarHarvestAccess} from '../src/planetary-war.js';

// Inspect default content separately from the full disclosure text. Nested
// details are intentional; every disclosure must close before the next control.
function visible(html){let depth=0,out='';for(const part of html.split(/(<\/?details\b[^>]*>)/)){if(/^<details\b/.test(part)){depth++;continue;}if(/^<\/details/.test(part)){assert(depth>0);depth--;continue;}if(!depth)out+=part;}assert.equal(depth,0);return out;}
const view=()=>({active:true,visible:true,theaters:[{id:'a',name:'Local body',availableReserveKg:400,fuelKg:500,roles:{},namedSites:[]}],awakening:{},cognition:{attention:{components:[]}},shipments:[],profiles:[],roles:[],fronts:[],links:[],operations:[],news:[],sources:[],capabilities:[],totals:{},objective:{}});

test('preflight gives the price and obstacle first, keeps exact work and assumptions in closed disclosures',()=>{
 const p={action:'planetary-neural-cortex-grow',at:50,payload:{theaterId:'a',amountKg:150},quote:{ok:true,costKg:150,workFuelKg:24,constructionWorkKg:3000,queuedConstructionWorkKg:6000,constructionCapacityKgPerSecond:0,maturationSeconds:120,projectedSupportedEquivalentMinds:2,bindingConstraint:'Freight tissue needs fuel.'}},v=view(),before=structuredClone({p,v}),html=planetaryPreflightPanel(p,v),shown=visible(html),model=planetaryPreflightModel(p,v);
 for(const phrase of ['Paid now from local reserve','150 kg','Further fuel as work advances','24 kg','Construction has no work available','Freight tissue needs fuel','Developing: unavailable until mature and supplied','2 useful equivalents = 4 attention'])assert(shown.includes(phrase),phrase);
 assert.doesNotMatch(shown,/native owner|Native constraint|conditional future capacity|owner breakdown|Reviewed at|work-kg|Already queued construction/);
 assert.match(html,/<summary>How this works: costs and timing<\/summary>/);assert.match(html,/Already queued construction/);assert.match(html,/6,000 work-kg/);assert.match(html,/Costs and access are checked again/);assert(model.queueBlocked);assert.equal(model.potential.attention,4);assert.deepEqual({p,v},before);
});

test('refused and missing quotes keep honest unknowns and exact local shortfalls',()=>{
 const p={action:'planetary-metabolism-harvest',payload:{theaterId:'a'},quote:{ok:false,reason:'Refuel <this body>.',costKg:10.3,maxSourceKg:.00256,fuelBudget:{requiredFuelKg:14,availableFuelKg:1,shortfallKg:13,retainedMaintenanceFuelKg:3.7}}};
 const html=planetaryPreflightPanel(p,view()),shown=visible(html);
 for(const phrase of ['Unavailable','Refuel &lt;this body&gt;','Required 14 kg; available 1 kg; shortfall 13 kg','3.7 kg kept here for upkeep','Setup fuel exceeds','full setup fee still applies'])assert(shown.includes(phrase),phrase);
 assert.match(html,/kg fuel per kg raw food/);assert.match(html,/not a second immediate payment/);assert.doesNotMatch(shown,/not a second immediate payment|kg fuel per kg raw food/);
 const absent=visible(planetaryPreflightPanel({action:p.action,payload:p.payload,quote:{ok:false}},view()));assert.match(absent,/This order is unavailable/);assert.doesNotMatch(absent,/Fuel needed here|Required 0/);
});

test('fuel shortages and lost working roles remain visible while route accounting is optional',()=>{
 const v=view();v.theaters=[{id:'a',name:'Sender',fuelKg:1000,localFuelMaintenance:{fullHolderFuelKgPerSecond:10,arteryFuelKgPerSecond:2}},{id:'b',name:'Receiver',fuelKg:300,localFuelMaintenance:{fullHolderFuelKgPerSecond:5,conditionalArteryFallbackFuelKgPerSecond:2}}];v.links=[{id:'l',fromId:'a',toId:'b'}];
 const p={action:'planetary-metabolism-ship',payload:{linkId:'l',fromId:'a'},quote:{ok:true,linkId:'l',fromId:'a',toId:'b',kind:'tissue',amountKg:800,carriedFuelKg:100,costKg:50,fuelKg:50,duration:90,sourceOperationalAfter:false}},before=structuredClone({v,p}),html=planetaryPreflightPanel(p,v),shown=visible(html);
 assert.match(shown,/destination fuel runs out 30 game sec before arrival/);assert.match(shown,/Sender fuel runs out 5 game sec before/);assert.match(shown,/Local processing will stop/);assert.doesNotMatch(shown,/pre-departure bill|included once|receiver must sustain/);assert.match(html,/pre-departure bill/);assert.match(html,/Extra upkeep if the receiver must sustain the route/);assert.deepEqual({v,p},before);
});

test('foothold stages retain payment and consent boundaries with plain status text',()=>{
 const s=fixture(),api={planetaryWarHarvestAccess},p={...footholdPayload,neuralEquivalents:1,spendCapKg:100000},before=structuredClone(s),q=planetaryFootholdIntentQuote(s,'planetary-foothold-start',p,api);
 assert(q.ok,q.reason);assert.match(q.description,/authorizes no capture, conquest or travel/);assert.match(q.description,/upkeep costs more/);assert.deepEqual(s,before);
 assert(planetaryFootholdIntentAction(s,'planetary-foothold-start',p,api).ok);planetaryFootholdIntentTick(s,.25,api);const intent=s.planetaryInvasion.footholdIntent;assert.equal(intent.receipts.length,1);assert.equal(intent.reason,'Paid. Feeding and growth now share this body’s work.');assert(s.planetaryMetabolism.nodes[theaterId].standingHarvest.enabled);
 const source=readFileSync(new URL('../src/planetary-foothold-intent.js',import.meta.url),'utf8');for(const phrase of ['The cost of this step is unavailable.','This step could not begin.'])assert(source.includes(phrase));assert.doesNotMatch(source,/bad\('The native owner|reason\|\|'The native owner/);
});

test('final capture review states permanent scattering before the commit control without promising contact',()=>{
 const s={planetaryAwakening:{hunt:{observed:true,sorties:[{id:'h1',status:'staging'}]}}},before=structuredClone(s),action='planetary-awakening-hunt-commit',quote=planetaryAwakeningHuntQuote(s,action,{}),p={action,payload:{focus:'balanced'},quote};
 assert(quote.ok);const html=planetaryInvasionPanel(view(),{preview:p,selectedId:'a'}),shown=visible(html),warning='Successful contact captures a share of this finite object and permanently scatters the rest.';
 assert(shown.includes(warning));assert(shown.indexOf(warning)<shown.indexOf('data-action="'+action+'"'));assert.match(shown,/Choosing one material leaves less room for the others/);assert.deepEqual(s,before);
});

test('ending voice preserves source-specific quantities and missing history without rewriting saved endings',()=>{
 const s={ending:{kind:'planetary-organism',body:'Persisted ending text.',planetary:{architecture:'central',earthOrganicOrganKg:25,earthMineralScaffoldKg:12,earthStructuralWaterKg:7,fieldReserveKg:4,organFuelKg:3}},planetaryWar:{assaults:[{id:'o1',status:'won',sourceTheaterId:'sa_southern',targetTheaterId:'sa_southern',securedAreaKm2:2,lostKg:0,startedAt:0,endedAt:1}]}},before=structuredClone(s),passages=planetaryEndingHistory(s);
 assert.match(passages.find(p=>p.id==='material').text,/12 kg.*7 kg/);assert.match(passages.find(p=>p.id==='gateway').text,/2 km².*0 kg/);assert.match(passages.find(p=>p.id==='gateway').text,/not who stood there or what became of them/);assert.match(passages.find(p=>p.id==='remaining').text,/not escaped hunger/);assert.deepEqual(s,before);
});

test('dynamic output fallbacks and results use human terms without changing their action identifiers',()=>{
 const anchors={
  'devouring-campaign.js':['This work cannot begin.'],
  'earth-pressure-native.js':['The cost of this commitment is unavailable.'],
  'earth-pressure-story.js':['These are existing civic provisions, not food for your body.'],
  'coexistence-cities.js':['This work cannot begin.','Residents witness the coercion. Construction continues unless the armed operation stops it.'],
  'living-earth-story.js':['The contribution and passage compact has ended.','The vessel has arrived. The promised freight still needs unloading.'],
  'forces-sequences.js':['The dead stay dead.','The order is underway.'],
  'colony-fields-ui.js':['This action is unavailable. Review its requirements.','all remaining tissue, unfinished growth and reserve are lost to you.'],
 };
 for(const[file,phrases]of Object.entries(anchors)){const source=readFileSync(new URL('../src/'+file,import.meta.url),'utf8');for(const phrase of phrases)assert(source.includes(phrase),file+': '+phrase);}
});

test('staged outcome review keeps exact first-step fuel, maturation, caps and unknown end time in plain language',async()=>{
 const {planetaryOutcomePlanPreview}=await import('../src/planetary-outcome-plans-ui.js');
 const q={ok:true,steps:[{stage:'repair',status:'ready'},{stage:'deliver',status:'waiting'},{stage:'feed',status:'waiting'}],initialQuote:{fuelKg:5,capitalKg:7,travelSeconds:90,maturationSeconds:120,warning:'The receiving body needs supply.'},spec:{repairKg:7,cargoKg:11,harvestKg:13},fuelBudgetKg:19,attentionDemand:6,findings:[]},before=structuredClone(q),shown=visible(planetaryOutcomePlanPreview(q));
 for(const phrase of ['The steps you are authorizing','Next step · current cost','5 kg immediate fuel','7 kg reserve','90 game seconds','120 game seconds','receiving body needs supply','Delivery cap 11 kg','Ecological processing cap 13 kg','Dispatch-fuel cap 19 kg','6 local attention','no fixed arrival time'])assert(shown.includes(phrase),phrase);
 assert.doesNotMatch(shown,/native quote|native recipe|native seconds|native demands/);assert.deepEqual(q,before);
});

test('civic project and hidden-body fallback reviews retain permission and host-outcome boundaries',async()=>{
 const {civicPowersPanel}=await import('../src/civic-powers-ui.js'),{hiddenBodyAction}=await import('../src/hidden-bodies-ui.js');
 const s={selectedSite:'a',sites:[{id:'a',name:'Home',discovered:true}],campaign:{act:2}},v={civicPowers:{selected:{siteId:'a',charterId:'c',controls:[{action:'civic-powers-joint',payload:{siteId:'a'},label:'Review project',quote:{}}]},charters:[{id:'c',siteId:'a'}]}};
 const civicFull=civicPowersPanel(s,v,'projects'),civic=visible(civicFull);assert.match(civic,/Each shared project has its own construction and running costs/);assert.match(civic,/not command over people/);assert.match(civicFull,/Current permission could not be checked/);assert.match(civicFull,/disabled/);assert.doesNotMatch(civic,/native construction|native permission/);
 const blocked=hiddenBodyAction({action:'hidden-establish',payload:{},label:'Review host',quote:{ok:false}});assert.match(blocked,/The cost of this action is unavailable/);assert.match(blocked,/disabled/);
 const missing=hiddenBodyAction({action:'hidden-establish',payload:{},label:'Review host',quote:{ok:true,costKg:3}});assert.match(missing,/does not report the host outcome/);assert.match(missing,/disabled/);
});

test('traced command, project, identity and late-stage blockers no longer name implementation owners',()=>{
 const anchors={
  'campaign-command-ui.js':['Ready formations','No order is available yet.'],
  'campaign-theaters.js':['Costs and requirements are checked again when you submit.','Losses reached your withdrawal threshold.'],
  'coexistence-body.js':['This work could not begin.'],
  'coexistence-lives.js':['The cost or duration of this work is unavailable.'],
  'cooperation-programmes.js':['This commitment could not begin.'],
  'dominion-campaigns.js':['The action could not be carried out.'],
  'organism-paths.js':['Choose two different construction stages already paid for.'],
  'feeding-fronts.js':['Consumed ground stays consumed; paid growth and installed anatomy remain.'],
  'living-conflict.js':['Standing guards must be released from their current duties first.'],
  'civic-powers.js':['This project could not be ended.'],
  'named-household-identity.js':['This capture cannot take an incorporated person.'],
  'planetary-war.js':['The household has changed. Review which people are here before capturing them.'],
  'planetary-awakening.js':['Resolve the remaining resistance, harvest and human outcomes on Earth first.'],
  'planetary-harvest-command.js':['World harvest is disabled. A paid cancellation is still pending.'],
  'planetary-ending-history.js':['A foothold still remembered'],
 };
 for(const[file,phrases]of Object.entries(anchors)){const source=readFileSync(new URL('../src/'+file,import.meta.url),'utf8');for(const phrase of phrases)assert(source.includes(phrase),file+': '+phrase);}
});

test('hunt launch and nursery forecasts keep irreversible stakes visible and exact assumptions optional',async()=>{
 const {planetaryHuntLaunchExplanation}=await import('../src/planetary-awakening-ui.js'),{departureAllocationDisclosure}=await import('../src/planetary-departure-ui.js');
 const q={ok:true,maximumCaptureFraction:.9,minimumLossFraction:.025,maximumLossFraction:.325,description:'Exact work ratio, encounter window and source debits.'},before=structuredClone(q),html=planetaryHuntLaunchExplanation(q),shown=visible(html);
 for(const phrase of ['up to 90%','permanently scatters the rest','2.5% to 32.5%','Zero guidance makes no contact','still costs fuel and anatomy','cannot feed the body'])assert(shown.includes(phrase),phrase);
 assert.doesNotMatch(shown,/Exact work ratio/);assert.match(html,/Exact work ratio, encounter window and source debits/);assert.deepEqual(q,before);
 const a={projectedFactor:.25,currentCapacity:20,currentDemand:70,addedDemand:10,canFinishThisWindow:false,minimumGuardWindows:5,remainingGuardWindows:4,assumptions:'Long calculation <with> current supply.'},panel=departureAllocationDisclosure(a),primary=visible(panel);
 assert.match(primary,/25.0%/);assert.match(primary,/At least 5 paid guard windows would be needed; 4 remain/);assert.doesNotMatch(primary,/Long calculation/);assert.match(panel,/Long calculation &lt;with&gt; current supply/);
});
