import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {humanCoalitionAction,humanCoalitionsPanel,humanCoalitionsNotice,humanCoalitionOperationsPanel,humanCoalitionOperationsNotice} from '../src/human-coalitions-ui.js';

const state = () => ({selectedSite:'river',sites:[{id:'river',name:'Raw current secret name',population:999999},{id:'hidden',name:'Unseen treasury state',population:888888}],campaign:{factions:{secret:{biomass:777777}}}});
const action = (extra={}) => ({id:'offer-1',action:'life-coalition-safeguard',payload:{coalitionId:'coalition-1',actorId:'cities',siteId:'river',sourceId:'river'},label:'Offer an inspected safeguard',cost:45,playerCost:45,civicCost:18,payer:'Your named local reserve',ok:true,reason:'',consequence:'Binding local restraint and paid inspection; earlier deaths or coercion remain recorded.',...extra});
const shipment = (extra={}) => ({id:'shipment-1',coalitionId:'coalition-1',kind:'aid',actorName:'Municipal assemblies',receivingActorName:'Habitat custodians',sourceId:'river',sourceName:'Thames estuary report',targetId:'refuge',targetName:'Severn refuge report',status:'travelling',mode:'land',initialCargo:60,cargo:60,delivered:0,cost:75,charterCost:15,progress:30,duration:120,returnDuration:0,startedAt:100,arrivalAt:null,reason:'',fundingLabel:'Municipal assemblies pay from their own civic treasury.',authorityLabel:'Habitat custodians retain authority at the refuge.',...extra});
function view() {
  return {humanCoalitions:{visible:true,available:true,summary:'One active survival agreement.',coalitions:[{id:'coalition-1',siteId:'river',siteName:'Thames estuary report',name:'Thames survival agreement',stage:'refuge',stageName:'Refuge cooperation',status:'active',why:'Witnessed harm puts independent homes at risk.',reason:'The receiving port needs working shelter.',members:[{id:'cities',name:'Municipal assemblies',committed:98,commitment:200},{id:'renewal',name:'Habitat custodians',committed:160,commitment:200}],authorities:[{siteId:'river',siteName:'Thames estuary report',jurisdiction:'Existing local governments',authority:'Local councils retain civil authority.'},{siteId:'refuge',siteName:'Severn refuge report',authority:'Habitat custodians keep authority.'}]}],agreements:[{id:'admission-1',coalitionId:'coalition-1',sourceId:'river',sourceName:'Thames estuary report',targetId:'refuge',targetName:'Severn refuge report',routeName:'A funded overland corridor',status:'active',quota:100000,departedPopulation:120,arrivedPopulation:80,paid:.008,payer:'Municipal assemblies',receivingActorName:'Habitat custodians',reason:'The next convoy needs funded reception.'}],aid:[{id:'contribution-1',coalitionId:'coalition-1',nativeId:'shipment-1',nativeSystem:'human-coalition-logistics',kind:'aid',sourceId:'river',sourceName:'Thames estuary report',targetId:'refuge',targetName:'Severn refuge report',status:'active',cost:75,payer:'Municipal assemblies',actorName:'Municipal assemblies'}],objectives:[{coalitionId:'coalition-1',kind:'protect',siteId:'river',siteName:'Thames estuary report',why:'Keep the witnessed civilian route open.',status:'active'}],history:Array.from({length:15},(_,i)=>({coalitionId:'coalition-1',siteId:'river',at:i*60,text:`Warning memory ${i}`})),actions:[action()]},humanCoalitionLogistics:[shipment()]};
}

test('survival UI stays hidden without an explicit public projection',()=>{
  for (const projection of [{},{humanCoalitions:{available:true}},{humanCoalitions:{visible:false}}]) {
    assert.equal(humanCoalitionsPanel(state(),projection),'');
    assert.equal(humanCoalitionOperationsPanel(state(),projection),'');
    assert.equal(humanCoalitionsNotice(state(),projection),'');
    assert.equal(humanCoalitionOperationsNotice(state(),projection),'');
  }
  const v=view();v.humanCoalitions={visible:true,coalitions:[],agreements:[],aid:[],objectives:[],actions:[],history:[]};v.humanCoalitionLogistics=[];
  assert.equal(humanCoalitionsPanel(state(),v),'');assert.equal(humanCoalitionOperationsPanel(state(),v),'');
});

test('Relations leads with witnessed cause, exact blockers and two native choices',()=>{
  const s=state(),v=view();v.humanCoalitions.actions.push(action({id:'offer-2',label:'Second native safeguard'}),action({id:'offer-3',label:'Third native safeguard'}));
  const before=structuredClone([s,v]),html=humanCoalitionsPanel(s,v),immediate=html.slice(0,html.indexOf('Other available negotiations'));
  assert.match(html,/A shared response around Thames estuary report/);
  assert.match(html,/Witnessed harm puts independent homes at risk/);
  assert.match(html,/The receiving port needs working shelter/);
  assert.equal((immediate.match(/data-action=/g)||[]).length,2);
  assert.equal((html.match(/data-action=/g)||[]).length,3);
  assert.match(html,/45 kg · Your named local reserve/);assert.match(html,/Partner funding: 18 kg/);
  assert.match(html,/Binding local restraint and paid inspection/);
  assert.match(html,/keeps command of its own people and formations/);assert.match(html,/not a shared treasury/);
  assert.match(html,/98 kg committed · 200 kg agreed limit/);
  assert.match(html,/data-key="coalition-coalition-1-terms"/);
  assert.deepEqual([s,v],before);
});

test('autonomous cooperation creates no player controls without a real negotiation',()=>{
  const v=view();v.humanCoalitions.actions=[];
  const html=humanCoalitionsPanel(state(),v),operations=humanCoalitionOperationsPanel(state(),v);
  assert.match(html,/institutions choose and fund their own work/);assert.doesNotMatch(html,/data-action=/);
  assert.doesNotMatch(operations,/data-action=/);
  assert.match(html,/Actual aid or refugee arrivals can support regional mutual aid/);
  assert.match(html,/Witnessed mass loss or lethal encroachment/);
  assert.match(html,/New safeguards do not erase earlier harm/);
});

test('negotiations preserve exact payloads, costs, consequences and fail closed on stale terms',()=>{
  const row=action({cost:.025,civicCost:.04,payload:{coalitionId:'real-id',siteId:'river',amount:12},requiresConfirmation:true,confirmation:'This changes the local restraint terms.'}),before=structuredClone(row),html=humanCoalitionAction(row);
  assert.match(html,/&quot;amount&quot;:12/);assert.match(html,/Cost: 0.025 kg/);assert.match(html,/Partner funding: 0.04 kg/);
  assert.match(html,/data-pressure-confirm="This changes the local restraint terms/);assert.doesNotMatch(html,/disabled/);assert.deepEqual(row,before);
  assert.match(humanCoalitionAction(action({reason:'Keep the named local reserve.'})),/disabled aria-disabled="true" title="Keep the named local reserve/);
  assert.match(humanCoalitionAction(action({cost:undefined})),/current cost quote has not been received/);
  assert.match(humanCoalitionAction(action({reason:undefined,ok:undefined})),/current permission check is unavailable/);
  assert.match(humanCoalitionAction(action({requiresConfirmation:true})),/consequences of this change are not available/);
  assert.match(humanCoalitionAction(action({ok:false})),/unavailable in the current report/);
  assert.equal(humanCoalitionAction(action({action:'life-unrelated-secret'})),'');
  assert.equal(humanCoalitionAction(action({payload:[]})),'');
  const labeled=humanCoalitionAction(action({costLabel:'45 kg from your local reserve + 18 kg from the inspecting institution'}));
  assert.match(labeled,/45 kg from your local reserve \+ 18 kg from the inspecting institution/);assert.doesNotMatch(labeled,/Partner funding/);
});

test('refuge permission separates departed people, real arrivals and retained authority',()=>{
  const html=humanCoalitionsPanel(state(),view());
  assert.match(html,/80 people actually arrived · 120 departed/);assert.match(html,/Admission limit: 100,000 people/);
  assert.match(html,/Reception paid: 0.008 kg/);assert.match(html,/The next convoy needs funded reception/);
  assert.match(html,/Authority at the refuge remains with Habitat custodians/);assert.match(html,/Arriving residents keep their civic identity/);
  const v=view();delete v.humanCoalitions.agreements[0].arrivedPopulation;delete v.humanCoalitions.agreements[0].departedPopulation;
  const unknown=humanCoalitionsPanel(state(),v);assert.match(unknown,/Arrivals not received · Departures not received/);assert.doesNotMatch(unknown,/0 people actually arrived/);
});

test('Operations reports passage progress without pretending dispatched aid has arrived',()=>{
  const s=state(),v=view(),before=structuredClone([s,v]),html=humanCoalitionOperationsPanel(s,v);
  assert.match(html,/0 kg actually delivered from 60 kg dispatched/);assert.match(html,/60 kg still carried/);
  assert.match(html,/Passage progress: 30 sec of 120 sec/);assert.match(html,/Arrival is recorded separately/);
  assert.match(html,/Municipal assemblies pay from their own civic treasury/);
  assert.match(html,/Total committed: 75 kg, including 15 kg for transport/);assert.match(html,/Habitat custodians retain authority/);
  assert.equal((html.match(/Total committed: 75 kg/g)||[]).length,1);assert.doesNotMatch(html,/75 kg committed by/);
  assert.match(humanCoalitionOperationsNotice(s,v),/Deliver civic aid · In transit · Thames estuary report → Severn refuge report/);
  assert.deepEqual([s,v],before);
});

test('ongoing native transport redaction remains unknown instead of becoming zero delivery',()=>{
  const v=view();v.humanCoalitionLogistics[0]=shipment({cargo:null,delivered:null,lost:null,refund:null,reason:'The paid manifest has not yet reported arrival.'});
  const html=humanCoalitionOperationsPanel(state(),v);assert.match(html,/Delivered amount not received from 60 kg dispatched/);assert.match(html,/has not yet reported arrival/);assert.doesNotMatch(html,/0 kg actually delivered|60 kg still carried/);
  v.humanCoalitions.agreements[0].authority='The named receiving government continues under the signed refuge terms.';assert.match(humanCoalitionsPanel(state(),v),/named receiving government continues/);
});

test('stranded and returning journeys keep their actual blocker and route progress',()=>{
  const v=view();v.humanCoalitionLogistics[0]=shipment({status:'stranded',reason:'The destination no longer consents to receive this charter.'});
  assert.match(humanCoalitionOperationsNotice(state(),v),/Route blocked.*destination no longer consents/);
  const html=humanCoalitionOperationsPanel(state(),v);assert.match(html,/destination no longer consents/);assert.match(html,/0 kg actually delivered/);
  v.humanCoalitionLogistics[0]=shipment({status:'returning',returnDuration:30,progress:15});
  assert.match(humanCoalitionOperationsPanel(state(),v),/Return passage: 15 sec of 30 sec/);
});

test('passenger manifests only become arrival claims after native arrival',()=>{
  const v=view();v.humanCoalitionLogistics=[shipment({kind:'passengers',passengers:900,initialCargo:0,cargo:0,cost:15})];
  let html=humanCoalitionOperationsPanel(state(),v);assert.match(html,/900 people on the recorded manifest/);assert.match(html,/No completed arrival is recorded/);assert.doesNotMatch(html,/900 people actually arrived|900 people returned/);
  v.humanCoalitionLogistics[0].status='arrived';html=humanCoalitionOperationsPanel(state(),v);assert.match(html,/900 people actually arrived at Severn refuge report/);assert.doesNotMatch(html,/Passage progress:/);
  v.humanCoalitionLogistics[0].status='returned';html=humanCoalitionOperationsPanel(state(),v);assert.match(html,/900 people returned to Thames estuary report/);assert.doesNotMatch(html,/900 people actually arrived/);
});

test('a commitment receipt does not invent missing native progress',()=>{
  const v=view();v.humanCoalitionLogistics=[];
  const html=humanCoalitionOperationsPanel(state(),v);assert.match(html,/75 kg committed by Municipal assemblies/);
  assert.match(html,/payment is recorded. A current arrival or passage report has not been received/);
  assert.doesNotMatch(html,/kg actually delivered|Passage progress:/);
  v.humanCoalitions.aid[0]={...v.humanCoalitions.aid[0],kind:'defend',nativeSystem:'forces',reason:'No ready local formation can take the route.'};
  const defense=humanCoalitionOperationsPanel(state(),v);assert.match(defense,/No ready local formation/);assert.match(defense,/Command of these formations stays with Municipal assemblies/);assert.match(defense,/receiving community keeps its own government/);
});

test('only two ongoing journeys are immediate; terminal journeys and bounded history stay folded',()=>{
  const v=view();v.humanCoalitionLogistics=Array.from({length:4},(_,i)=>shipment({id:`shipment-${i}`}));v.humanCoalitionLogistics.push(shipment({id:'past',status:'arrived',delivered:60,cargo:0}));
  const html=humanCoalitionOperationsPanel(state(),v),immediate=html.slice(0,html.indexOf('Other ongoing passages'));
  assert.equal((immediate.match(/class="human-coalition-shipment"/g)||[]).length,2);
  assert.match(html,/Other ongoing passages · 2/);assert.match(html,/Completed and interrupted passages · 1/);
  const relations=humanCoalitionsPanel(state(),v);assert.match(relations,/Latest 12 dated records/);assert.doesNotMatch(relations,/Warning memory 0<|Warning memory 1<|Warning memory 2</);assert.match(relations,/Warning memory 14/);
});

test('known places navigate existing sections without exposing other local records or raw world state',()=>{
  const s=state(),v=view();v.humanCoalitions.coalitions.push({id:'remote',siteId:'known-remote',siteName:'Other reported region',name:'Remote private detail',why:'Other local evidence'});
  v.humanCoalitionLogistics.push(shipment({id:'remote-trip',sourceId:'known-remote',targetId:'elsewhere',sourceName:'Other shipment detail',targetName:'Far receipt'}));
  const html=humanCoalitionsPanel(s,v)+humanCoalitionOperationsPanel(s,v);
  assert.match(html,/Other reported region/);assert.doesNotMatch(html,/Remote private detail|Other local evidence|Other shipment detail|Raw current secret name|Unseen treasury state|999999|888888|777777/);
  assert.match(html,/data-tab="relations" data-section="governance-human-coalitions" data-inspect-site="known-remote"/);
  assert.match(html,/data-tab="operations" data-section="operations-human-coalitions"/);
  assert.match(humanCoalitionsNotice(s,v),/Thames estuary report · Refuge cooperation · In force: The receiving port/);
});

test('all rendered labels are escaped and rendering never probes raw state or imports a simulation owner',()=>{
  const v=view();v.humanCoalitions.coalitions[0].name='<img src=x onerror="danger">';v.humanCoalitions.actions[0].consequence='<script>bad</script>';v.humanCoalitionLogistics[0].sourceName='<svg onload="bad">';
  const html=humanCoalitionsPanel(state(),v)+humanCoalitionOperationsPanel(state(),v);
  assert.match(html,/&lt;img/);assert.match(html,/&lt;script&gt;/);assert.match(html,/&lt;svg/);assert.doesNotMatch(html,/<img|<script|<svg/);
  const source=readFileSync(new URL('../src/human-coalitions-ui.js',import.meta.url),'utf8');
  assert.doesNotMatch(source,/getView\(|structuredClone\(|\bact\(|s\.sites|s\.humanCoalitions|s\.forces|s\.campaign|\.quote\(|from ['"]\.\/human-coalitions\.js/);
  const css=readFileSync(new URL('../src/human-coalitions-ui.css',import.meta.url),'utf8');
  assert.match(css,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);assert.match(css,/@media\(max-width:760px\)/);assert.match(css,/min-height:44px/);assert.match(css,/focus-visible/);assert.match(css,/--sticky-ui-height/);
});

test('cached sea passenger harness resolves actual journey without changing native state',async()=>{
 const {gunzipSync}=await import('node:zlib');
 const {seaPassengerBrowserFixture}=await import('../scripts/helpers/human-cooperation-browser-fixtures.mjs');
 const bundle=JSON.parse(gunzipSync(Buffer.from(readFileSync(new URL('./fixtures/release-ui-v1/snapshots.json.gz.b64',import.meta.url),'utf8'),'base64')));
 for(const [id,arrived] of [['cooperationSeaInTransit',false],['cooperationSeaArrived',true]]){
  const original=bundle.fixtures[id],before=JSON.stringify(original),f=seaPassengerBrowserFixture(original,{arrived});
  const j=f.state.humanCoalitionLogistics.shipments.find(j=>j.id===f.shipmentId);
  assert.equal(j.kind,'passengers');assert.equal(j.passengers,30000);assert.equal(j.status,arrived?'arrived':'travelling');
  assert.equal(f.manifestId,j.manifestId);assert.equal(f.admissionId,j.admissionId);assert.equal(f.state,original.state);assert.equal(JSON.stringify(original),before);
 }
});


test('supported Human front place links stay on Human front while legacy navigation keeps its default',()=>{
  const s=state(),v=view(),before=structuredClone([s,v]);
  const supported=humanCoalitionsPanel(s,v,{navigationTab:'life'});
  assert.match(supported,/id="governance-human-coalitions"/);
  assert.match(supported,/data-tab="life" data-section="governance-human-coalitions" data-inspect-site="refuge"/);
  assert.doesNotMatch(supported,/data-tab="relations"/);
  const legacy=humanCoalitionsPanel(s,v);
  assert.match(legacy,/data-tab="relations" data-section="governance-human-coalitions" data-inspect-site="refuge"/);
  assert.deepEqual([s,v],before);
});
