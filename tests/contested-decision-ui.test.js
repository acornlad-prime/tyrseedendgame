import test from 'node:test';
import assert from 'node:assert/strict';
import {preparedFreightGame} from './helpers/contested-freight-fixtures.js';
import {preparedContestedStrategyScenario} from './helpers/contested-strategy-fixtures.js';
import * as forces from '../src/forces.js';
import {contestedFreightAction,contestedFreightView} from '../src/contested-freight.js';
import {contestedStrategyView} from '../src/contested-strategy.js';
import {contestedAction} from '../src/contested-ui.js';

// Prepared projection scenarios, not earned campaign or playthrough evidence.
const at=(s,id)=>s.sites.find(t=>t.id===id);
const freightApi={contestedFreightConnected:true,contestedFreightEffectsConnected:true,nativeTargetVisible:()=>true,authorityReason:()=>'',industryAt:(s,t)=>({civic:.1,civicId:t.owner}),home:s=>at(s,'hollow'),route:(s,a,b)=>[a,b],note:()=>{}};
const strategyApi={attention:()=>100,usedAttention:s=>forces.forcesAttention(s),home:s=>at(s,'hollow'),projectReason:()=>'',note:()=>{},nativeTargetVisible:()=>true,contestedStrategyDischarge:forces.contestedStrategyDischarge,reserveForceGroups:forces.reserveForceGroups,releaseForceGroups:forces.releaseForceGroups,reservedForceStatus:forces.reservedForceStatus};
const freightActions=s=>contestedFreightView(s,freightApi).sites.find(t=>t.siteId===s.selectedSite).actions;
const strategyActions=s=>contestedStrategyView(s,strategyApi).sites.find(t=>t.siteId===s.selectedSite).actions;
const visibleTerms=row=>contestedAction(row).split('<details class="contested-action-details"')[0];

test('affordable construction exposes an unfunded customer, named upkeep payer and inspection before disclosure',()=>{
 const s=preparedFreightGame();s.campaign.factions.cities.biomass=160;
 const before=structuredClone(s),row=freightActions(s).find(a=>a.action==='contested-freight-market'&&a.payload.product==='water'&&a.payload.standard==='compatible');
 assert.equal(row.ok,true,row.reason);
 const html=visibleTerms(row);
 for(const text of ['Pay now','48 kg','Your body upkeep','0.025 kg per second','Customer pays your body','0.055 kg per second of service','0 kg above emergency reserve (shared)','customer has no spendable funds','Independent civic inspection rights','Paying a toll does not grant inspection rights'])assert.ok(html.includes(text),text);
 assert.match(contestedAction(row),/<details class="contested-action-details"[^>]*><summary>Terms and background/);
 assert.doesNotMatch(html,/guaranteed service duration|undefined|NaN/);
 assert.deepEqual(s,before);assert.equal(contestedAction(row),contestedAction(row));
});

test('funded customers show a shared spendable snapshot rather than a guaranteed service runway',()=>{
 const s=preparedFreightGame();s.campaign.factions.cities.biomass=200.375;
 const row=freightActions(s).find(a=>a.action==='contested-freight-market'&&a.payload.product==='materials'&&a.payload.standard==='compatible');
 assert.equal(row.commitment.warning,'');assert.match(visibleTerms(row),/40\.375 kg above emergency reserve \(shared\)/);
 assert.match(contestedAction(row),/not a guaranteed service duration/);
});

test('grant cards disclose recipient autonomy and only the spendable amount above emergency reserves',()=>{
 const s=preparedFreightGame();s.campaign.factions.cities.biomass=100;
 const before=structuredClone(s),row=freightActions(s).find(a=>a.action==='contested-freight-grant'&&a.payload.amount===1000),html=visibleTerms(row);
 assert.match(html,/local council owns this grant and can spend it on its other priorities/);
 assert.match(html,/Community treasury at /);assert.match(html,/940 kg above emergency reserve \(shared\)/);
 assert.match(contestedAction(row),/not a delivery budget/);assert.deepEqual(s,before);
});

test('delivery setup separates body payment, ongoing civic cargo funding and paid-passage tolls',()=>{
 const s=preparedFreightGame();at(s,'granary').administration='tribute';s.campaign.factions.cities.biomass=160;
 const row=freightActions(s).find(a=>a.action==='contested-freight-agree'&&a.payload.targetId==='metropolis'),html=visibleTerms(row);
 assert.equal(row.ok,true,row.reason);assert.match(html,/12 kg/);assert.ok(html.includes(at(s,'granary').name));
 assert.match(html,/Source civic treasury: 1 kg per new kg supplied/);assert.match(html,/Ongoing toll · your body/);assert.match(html,/0\.08 kg per kg delivered/);
 assert.match(html,/No civic funds for new cargo/);assert.match(html,/0 kg of existing source stock/);
});

test('paying for conversion warns about independent inspection rights before spending under occupation',()=>{
 const s=preparedFreightGame();
 const result=contestedFreightAction(s,'contested-freight-market',{siteId:'granary',product:'water',standard:'dependent',confirm:true},freightApi);assert.equal(result.ok,true,result.reason);
 at(s,'granary').administration='rule';
 const before=structuredClone(s),row=freightActions(s).find(a=>a.action==='contested-freight-convert'),html=visibleTerms(row);
 assert.equal(row.ok,true,row.reason);assert.match(html,/36 kg/);assert.match(html,/Conversion will not resolve this service blocker/);assert.match(html,/Occupation is not consent/);assert.match(html,/Paying a toll does not grant them/);assert.deepEqual(s,before);
});

test('military commitments expose supplied completion, all-time limits and withdrawal without recovery mislabelling',()=>{
 const {s}=preparedContestedStrategyScenario(),before=structuredClone(s),row=strategyActions(s).find(a=>a.action==='contested-strategy-plan'&&a.payload.objective==='conquest'&&a.payload.budget===140),html=visibleTerms(row);
 assert.equal(row.ok,true,row.reason);
 for(const text of ['140 kg','Source reserve throughout','40 kg','50% surviving body mass or 35% readiness','600 seconds, including the watch','then hold for 30 supplied seconds','Losing the source or its reserve also ends the plan','Departure needs an open return route'])assert.ok(html.includes(text),text);
 assert.doesNotMatch(contestedAction(row),/To continue: Survivors/);assert.match(contestedAction(row),/Victors stay at the captured place/);assert.deepEqual(s,before);
 const tribute=strategyActions(s).find(a=>a.action==='contested-strategy-plan'&&a.payload.objective==='tribute');
 assert.match(visibleTerms(tribute),/deliver 30 kg from surviving supplies/);assert.match(visibleTerms(tribute),/Guards \+ steady services \+ 1 work energy; extra growth paid locally/);
});

test('meeting offers disclose later signing costs and continuing inspection and public service requirements',()=>{
 const {s}=preparedContestedStrategyScenario(),row=strategyActions(s).find(a=>a.action==='contested-strategy-propose'),html=visibleTerms(row);
 assert.match(html,/12 kg/);assert.match(html,/48 kg from your body; 6 kg from each civic treasury/);
 assert.match(html,/Civic treasuries pay inspectors/);assert.match(html,/current independently funded safeguard inspection and an operating public service/);
 assert.match(contestedAction(row),/meeting fee buys talks only/);
});

test('relief counts new deliveries after guard arrival and evacuation keeps people distinct from cargo',()=>{
 const {s}=preparedContestedStrategyScenario();
 s.contestedFreight.agreements.push({id:'prepared-delivery',siteId:'quarry',targetId:'hollow',kind:'provisions',status:'active',rate:.05,delivered:7});
 s.institutions.projects.push({id:'prepared-evacuation',siteId:'hollow',kind:'evacuation',status:'building',plannedPopulation:20,movedPopulation:5});
 const before=structuredClone(s),actions=strategyActions(s),relief=actions.find(a=>a.payload.objective==='relief'&&a.payload.budget===140),rescue=actions.find(a=>a.payload.objective==='rescue'&&a.payload.budget===140);
 assert.match(visibleTerms(relief),/6 kg must arrive on the named provisions route after your guards arrive/);
 assert.match(visibleTerms(rescue),/remaining willing residents must arrive on the funded evacuation after your guards arrive/);
 assert.doesNotMatch(visibleTerms(rescue),/15 kg|20 kg/);assert.deepEqual(s,before);
});

test('unavailable and stale reports do not disclose invalid commitment numbers or remote balances',()=>{
 const {s}=preparedContestedStrategyScenario();s.event={id:'pending'};
 const html=strategyActions(s).map(contestedAction).join('');assert.doesNotMatch(html,/undefined|NaN|Terms and background/);
 const f=preparedFreightGame(),view=contestedFreightView(f,{...freightApi,nativeTargetVisible:()=>false});
 for(const site of view.sites){assert.deepEqual(site.actions,[]);assert.deepEqual(site.metrics,[]);}
});

test('commitment text is escaped and ready recovery is an outcome rather than a blocker',()=>{
 const row={action:'contested-strategy-plan',payload:{sourceId:'test'},label:'Ready',ok:true,cost:12,commitment:{summary:'<script>bad()</script>',facts:[{label:'<b>cost</b>',value:'A & B'}],requirement:'<img src=x>',warning:'<b>shortfall</b>',details:'<b>more</b>'},recovery:'Survivors keep supplies.'};
 const html=contestedAction(row);assert.doesNotMatch(html,/<script>|<img|<b>/);assert.match(html,/After commitment: Survivors keep supplies/);assert.doesNotMatch(html,/To continue:/);assert.match(html,/&lt;img src=x&gt;/);
});
