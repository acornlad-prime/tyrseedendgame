import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {createHash} from 'node:crypto';
import {getView,quotePlanetaryInvasion} from '../src/engine.js';
import {planetaryParallelOpportunities,PLANETARY_OPPORTUNITY_LIMITS as LIMITS} from '../src/planetary-opportunities.js';
import {planetaryParallelWorkPanel,planetaryInvasionPrepareExistingForm,planetaryCommandConnectionPanel,planetaryInvasionPanel} from '../src/planetary-invasion-ui.js';
import {planetaryCommandRoutesView,PLANETARY_COMMAND_ROUTE_LIMITS as ROUTE_LIMITS} from '../src/planetary-invasion.js';
const hash=x=>createHash('sha256').update(x).digest('hex');
function earned(name){const path=new URL(`./fixtures/planetary-mind-v045/${name}`,import.meta.url),data=zlib.gunzipSync(Buffer.from(fs.readFileSync(new URL(path+'.json.gz.b64'),'utf8'),'base64')),manifest=JSON.parse(fs.readFileSync(new URL(path+'-manifest.json'),'utf8'));assert.equal(hash(data),manifest.stateSha256);assert.equal(manifest.kind,'earned-unassisted-continuation');return JSON.parse(data);}
function projection(s){const before=JSON.stringify(s),v=getView(s,{includePlanning:false}).planetaryInvasion;assert.equal(JSON.stringify(s),before,'the entire campaign remains unchanged');const p=v.parallelWork;assert.ok(p.quoteCount<=LIMITS.quotes);assert.ok(p.projectionCount<=LIMITS.projections);assert.ok(p.candidateCount<=LIMITS.frontCandidates);assert.ok(p.opportunities.length<=LIMITS.pointers);return v;}

test('earned foundation shortlist is bounded, native-quoted, honest about costs and vanishes after completion',()=>{
 for(const name of ['earned-continental-cortex-complete-v1','earned-geological-anchors-complete-v1']){const v=projection(earned(name));assert.equal(v.parallelWork.visible,false);assert.equal(v.parallelWork.quoteCount,0);assert.equal(planetaryParallelWorkPanel(v), '');}
 const s=earned('earned-geological-anchors-progress-v1'),v=projection(s),p=v.parallelWork;assert.equal(p.visible,true);assert.ok(p.opportunities.length>=2);assert.deepEqual([...p.constructionTheaterIds].sort(),['af_east_south','as_south','oc_pacific']);
 const refit=p.opportunities.find(o=>o.kind==='refit');assert.ok(refit);const rq=quotePlanetaryInvasion(s,'planetary-metabolism-allocate',{theaterId:refit.theaterId,profile:refit.profileId});assert.equal(rq.ok,true);assert.equal(rq.costKg,refit.refitFuelKg);assert.ok(refit.additionalPlants>0);assert.ok(refit.plantOrganicKg>0);assert.ok(refit.plantWorkKg>0);assert.ok(refit.proposedSeconds<refit.currentSeconds);assert.ok(refit.rolesAfter.feeding<refit.rolesBefore.feeding);
 const fronts=p.opportunities.filter(o=>o.kind==='front');assert.ok(fronts.length);assert.equal(new Set(fronts.map(o=>o.targetTheaterId)).size,fronts.length,'do not offer competing full-front examples against the same target');
 for(const o of fronts){const r=s.planetaryMetabolism.nodes[o.theaterId],q=quotePlanetaryInvasion(s,'planetary-assault',o.payload);assert.equal(q.ok,true,q.reason);assert.equal(o.availability,'affordable');assert.ok(q.fuelKg+o.maintenanceFuelKg<=r.fuelKg);assert.ok(o.retainedDefenseKg>=o.arteryGuardKg);assert.equal(o.retainedFreightKg,r.roles.freight);assert.equal(o.retainedSynapseKg,r.roles.synapse);assert.ok(!p.constructionTheaterIds.includes(o.theaterId));assert.equal(o.payload.strongholdSiteId,undefined);assert.equal(o.payload.targetFormationId,undefined);assert.ok(o.attention.projectedDemand>o.attention.currentDemand);}
 const html=planetaryParallelWorkPanel(v,fronts[0].theaterId);assert.match(html,/not a prediction of victory/);assert.match(html,/Refitting alone does not remove/);assert.match(html,/data-invasion-prepare=/);assert.match(html,/data-invasion-values=/);assert.doesNotMatch(html,/data-action=|data-invasion-review=/,'pointers navigate to existing controls, never duplicate execution/review controls');
});

test('authored quote gates distinguish paid local refuel from immediately affordable fronts and reject missing stores',()=>{
 // These deliberate read-only perturbations are authored gate cases, not new
 // earned outcomes, assistance, simulation advances or fixture rewrites.
 const s=earned('earned-geological-anchors-progress-v1'),first=projection(s).parallelWork.opportunities.find(o=>o.kind==='front'),id=first.theaterId;s.planetaryMetabolism.nodes[id].fuelKg=0;
 const v=projection(s),prep=v.parallelWork.opportunities.find(o=>o.kind==='front'&&o.theaterId===id);assert.ok(prep);assert.equal(prep.availability,'preparation');assert.ok(prep.refuelKg>0);assert.equal(quotePlanetaryInvasion(s,'planetary-assault',prep.payload).ok,false);assert.equal(quotePlanetaryInvasion(s,'planetary-metabolism-refuel',{theaterId:id,amountKg:prep.refuelKg}).ok,true);assert.match(planetaryParallelWorkPanel(v,id),/not affordable before that separate paid refuel/);
 s.planetaryMetabolism.nodes[id].reserveKg=0;assert.ok(!projection(s).parallelWork.opportunities.some(o=>o.kind==='front'&&o.theaterId===id),'unfunded local front is not presented as affordable from global or in-transit stores');
});

test('authored hidden named holdings are not searched, discovered or offered as targets',()=>{
 const s=earned('earned-geological-anchors-progress-v1');const hidden=s.sites.find(t=>!t.owned&&!t.discovered)||s.sites.find(t=>!t.owned);assert.ok(hidden);hidden.name='Secret settlement never seen';hidden.discovered=false;
 const v=projection(s),html=planetaryParallelWorkPanel(v);assert.doesNotMatch(html,/Secret settlement|undiscovered-opportunity-test/);assert.ok(v.parallelWork.opportunities.every(o=>!o.payload?.strongholdSiteId&&!o.payload?.targetSiteId));assert.equal(hidden.discovered,false);
});

test('pointer prefill uses exact existing fields, opens their details, and never spends or auto-reviews',()=>{
 const fields=[{dataset:{invasionField:'targetTheaterId'},tagName:'SELECT',options:[{value:'as_west'},{value:'oc_australia'}],value:'oc_australia'},{dataset:{invasionField:'assaultKg'},type:'number',value:'1'},{dataset:{invasionField:'fuelKg'},type:'number',value:'2'}],details={tagName:'DETAILS',open:false,parentElement:null};let focused=0,scrolled=0;
 const form={dataset:{invasionFormId:'assault-ocn_indian'},parentElement:details,querySelectorAll:()=>fields,querySelector:()=>({focus:()=>focused++}),scrollIntoView:()=>scrolled++},root={querySelectorAll:()=>[form]},payload={targetTheaterId:'as_west',assaultKg:913382013545,fuelKg:131666851939};
 assert.equal(planetaryInvasionPrepareExistingForm(root,form.dataset.invasionFormId,payload),true);assert.equal(fields[0].value,'as_west');assert.equal(fields[1].value,String(payload.assaultKg));assert.equal(fields[2].value,String(payload.fuelKg));assert.equal(details.open,true);assert.equal(focused,1);assert.equal(scrolled,1);assert.equal(planetaryInvasionPrepareExistingForm(root,'missing',payload),false);assert.equal(focused,1);
});


test('earned command cuts identify native exact repair controls without changing the campaign',()=>{
 const s=earned('earned-world-harvest-renewal-paid-v1'),v=projection(s),before=JSON.stringify(s),diagnosis=v.cognition.commandRoutes;
 assert.equal(s.elapsed,46352.5);assert.equal(diagnosis.repairCandidateCount,2);assert.ok(diagnosis.quoteCount<=ROUTE_LIMITS.quotes);
 for(const [id,linkId]of [['na_mexico','planetary-artery-476'],['na_northern','planetary-artery-848']]){
  const t=v.theaters.find(t=>t.id===id),component=v.cognition.attention.components.find(c=>c.holderIds.includes(id)),routes=diagnosis.byComponent[component.id];assert.notEqual(component.id,v.cognition.attention.homeComponentId);assert.equal(routes.length,1);
  const route=routes[0],repair=route.repair;assert.equal(route.linkId,linkId);assert.ok(repair);
  const q=quotePlanetaryInvasion(s,'planetary-metabolism-repair',{linkId,theaterId:repair.theaterId});assert.equal(q.ok,true,q.reason);assert.equal(q.amountKg,repair.amountKg);assert.equal(q.repairKg,repair.amountKg);assert.equal(q.growthKg,0,'this pointer must never quietly enlarge the artery');
  const html=planetaryCommandConnectionPanel(v,t);assert.match(html,/Command connection interrupted/);assert.match(html,/Combined current capacity is enough/);assert.match(html,/before buying more neural tissue/);assert.ok(html.includes('data-invasion-prepare="repair-'+linkId+'"'));assert.ok(html.includes('data-invasion-theater-id="'+repair.theaterId+'"'));assert.ok(html.includes(String(repair.amountKg)));assert.doesNotMatch(html,/data-action=|data-invasion-review=/,'diagnosis only navigates to the single existing review control');
  const full=planetaryInvasionPanel(v,{selectedId:id});assert.match(full,/Check actual command connections above before adding local cognition/);assert.match(full,/data-invasion-form="planetary-metabolism-repair"/,'the original reviewed repair form remains the execution owner');
 }
 assert.equal(JSON.stringify(s),before);
});

test('earned restored command routes remove repair suggestions without a second campaign run',()=>{
 const s=earned('earned-world-harvest-restored-neural-routes-v1'),v=projection(s);assert.equal(s.elapsed,46652.5);assert.equal(v.cognition.commandRoutes.quoteCount,0);assert.deepEqual(v.cognition.commandRoutes.byComponent,{});
 for(const id of ['na_mexico','na_northern']){const html=planetaryCommandConnectionPanel(v,v.theaters.find(t=>t.id===id));assert.match(html,/Connected to central command/);assert.doesNotMatch(html,/interrupted|data-invasion-prepare=|buying more neural/);}
});

function commandGate(){
 // These synthetic view/edge boundaries reuse immutable paid anatomy but do not
 // advance a campaign, make a repair purchase, or claim an earned condition.
 const s=earned('earned-world-harvest-renewal-paid-v1'),l=s.planetaryMetabolism.links.find(l=>l.id==='planetary-artery-476'),attention={homeComponentId:'home',used:15,capacity:100,components:[{id:'home',holderIds:[l.fromId],capacity:100,demand:10},{id:'isolated',holderIds:[l.toId],capacity:0,demand:5}]},link={...l,pendingCapitalKg:0},edge={id:l.id,fromId:l.fromId,toId:l.toId,operational:false,reason:'This artery has no enabled mature transport tissue.'},theaters=[{id:l.fromId,name:'Supplied source'},{id:l.toId,name:'Isolated receiver'}];
 const api={planetaryMetabolismOperationalArteries:()=>[edge]},view=diagnosis=>({theaters,cognition:{attention,commandRoutes:diagnosis}});return {s,l,attention,link,edge,api,view,theater:theaters[1]};
}

test('pending paid command repair remains development, not another purchase',()=>{
 const f=commandGate(),before=JSON.stringify(f.s);f.link.pendingCapitalKg=1000;f.link.constructionReason='Paid replacement still needs biological maturation and supplied work.';
 const d=planetaryCommandRoutesView(f.s,f.attention,[f.link],f.api),html=planetaryCommandConnectionPanel(f.view(d),f.theater);assert.equal(d.quoteCount,0);assert.equal(d.byComponent.isolated[0].repair,null);assert.match(html,/Paid artery tissue is developing/);assert.match(html,/Finish this existing work/);assert.match(html,/biological maturation and supplied work/);assert.doesNotMatch(html,/data-invasion-prepare=|Paid replacement:/);assert.equal(JSON.stringify(f.s),before);
});

test('canonical fuel and blockade failures do not become invented tissue repairs',()=>{
 for(const reason of ['The shared local fuel stores cannot maintain this artery after the existing body and earlier arteries.','An actual paid blockade has cut this artery.']){
  const f=commandGate();f.link.capitalKg=f.link.designCapitalKg;f.edge.reason=reason;
  const d=planetaryCommandRoutesView(f.s,f.attention,[f.link],f.api),html=planetaryCommandConnectionPanel(f.view(d),f.theater);assert.equal(d.quoteCount,0);assert.ok(html.includes(reason));assert.doesNotMatch(html,/data-invasion-prepare="repair-|Paid replacement:/);if(reason.includes('fuel')){assert.match(html,/Review sending-body refuel/);assert.match(html,/Review receiving-body refuel/);assert.match(html,/data-invasion-prepare="fuel-/);}else assert.doesNotMatch(html,/data-invasion-prepare=/);
 }
 const f=commandGate(),reason='Clear the observed paid blockade before exposed repair.';f.api.planetaryWarArteryAccess=()=>({ok:false,blocked:true,loadingFactor:0,travelFactor:0,repairFactor:0,reason});
 const before=JSON.stringify(f.s),d=planetaryCommandRoutesView(f.s,f.attention,[f.link],f.api),html=planetaryCommandConnectionPanel(f.view(d),f.theater);assert.ok(d.quoteCount<=2);assert.equal(d.byComponent.isolated[0].repair,null);assert.equal(d.byComponent.isolated[0].repairReason,reason);assert.ok(html.includes(reason));assert.doesNotMatch(html,/data-invasion-prepare=/);assert.equal(JSON.stringify(f.s),before);
});

test('component authority and operational edges beat raw adjacency; an unknown route does not prescribe brains',()=>{
 const f=commandGate();f.edge.operational=true;
 let d=planetaryCommandRoutesView(f.s,f.attention,[f.link],f.api);assert.deepEqual(d.byComponent,{});assert.equal(d.quoteCount,0);
 f.edge.operational=false;f.attention.components[0]={id:'home',holderIds:['unrelated-home'],capacity:100,demand:10};f.attention.components.push({id:'another-isolated',holderIds:[f.l.fromId],capacity:0,demand:0});
 d=planetaryCommandRoutesView(f.s,f.attention,[f.link],f.api);assert.deepEqual(d.byComponent,{},'a raw edge to another isolated component is not a proven home reconnection');assert.equal(d.quoteCount,0);
 const html=planetaryCommandConnectionPanel(f.view(d),f.theater);assert.match(html,/No direct failed artery to central command is identified/);assert.match(html,/isolation alone does not establish a need for more neural tissue/);assert.doesNotMatch(html,/data-invasion-prepare=/);
 d=planetaryCommandRoutesView(f.s,f.attention,[f.link],{});assert.deepEqual(d.byComponent,{},'missing canonical edge data cannot fall back to raw adjacency');
});

test('repair shortlist has a constant quote bound and connected overload remains a capacity diagnosis',()=>{
 const f=commandGate(),before=JSON.stringify(f.s),links=Array.from({length:20},(_,i)=>({...f.link,id:'authored-route-'+i})),edges=links.map(l=>({...f.edge,id:l.id}));f.s.planetaryMetabolism.links.push(...links);
 const authored=JSON.stringify(f.s),d=planetaryCommandRoutesView(f.s,f.attention,links,{...f.api,planetaryMetabolismOperationalArteries:()=>edges});assert.equal(d.byComponent.isolated.length,20,'all actual canonical failure reasons stay visible');assert.equal(d.repairCandidateCount,ROUTE_LIMITS.repairCandidates);assert.ok(d.quoteCount<=ROUTE_LIMITS.quotes);assert.equal(JSON.stringify(f.s),authored);assert.notEqual(authored,before,'authored duplicate-route fixture is explicit, not earned progress');
 const v={cognition:{attention:{homeComponentId:'home',capacity:10,used:30,components:[{id:'home',holderIds:[f.theater.id],capacity:10,demand:30}]}}},html=planetaryCommandConnectionPanel(v,f.theater);assert.match(html,/Connected to central command/);assert.match(html,/total demand exceeds current supplied capacity by 20/);assert.doesNotMatch(html,/Command connection interrupted|before buying more neural tissue|data-invasion-prepare=/);
});

test('repair pointer fills only exact existing repair amount and never triggers review',()=>{
 const field={dataset:{invasionField:'amountKg'},type:'number',value:'999999999999'},details={tagName:'DETAILS',open:false,parentElement:null};let focused=0,scrolled=0;
 const form={dataset:{invasionFormId:'repair-planetary-artery-476'},parentElement:details,querySelectorAll:()=>[field],querySelector:()=>({focus:()=>focused++}),scrollIntoView:()=>scrolled++},root={querySelectorAll:()=>[form]};
 assert.equal(planetaryInvasionPrepareExistingForm(root,form.dataset.invasionFormId,{amountKg:419641813.7277649}),true);assert.equal(field.value,'419641813.7277649');assert.equal(details.open,true);assert.equal(focused,1);assert.equal(scrolled,1);
});


let harvestGroundView;
function harvestGroundBoundary(){
 const s=earned('earned-world-harvest-organ-supply-restored-v1');
 harvestGroundView??=projection(s);
 return {s,v:structuredClone(harvestGroundView)};
}

test('earned supplied harvest ground reuses one native-quoted neighboring front after foundations finish',()=>{
 const {s,v}=harvestGroundBoundary(),p=v.parallelWork,before=JSON.stringify(s),north=v.theaters.find(t=>t.id==='af_north');assert.equal(s.elapsed,47382.5);assert.deepEqual(p.constructionTheaterIds,[]);assert.deepEqual(p.harvestGroundTheaterIds,['af_north']);assert.equal(p.visible,true);assert.equal(p.opportunities.length,1);
 const o=p.opportunities[0];assert.equal(o.kind,'front');assert.equal(o.theaterId,'af_west');assert.equal(o.targetTheaterId,'af_north');assert.equal(o.availability,'affordable');assert.equal(o.payload.objective,'territory');assert.equal(o.payload.strongholdSiteId,undefined);assert.equal(o.refuelKg,0);
 const nativePayload={...o.payload};delete nativePayload.areaKm2;const q=quotePlanetaryInvasion(s,'planetary-assault',nativePayload);assert.equal(q.ok,true,q.reason);assert.equal(o.payload.areaKm2,q.areaKm2,'native owner chooses frontage after accounting for already committed local ground');assert.ok(q.areaKm2<north.initialAreaKm2-north.controlledAreaKm2,'continuing local front keeps its own commitment');assert.ok(q.areaKm2>5e6);assert.ok(q.fuelKg+o.maintenanceFuelKg<=s.planetaryMetabolism.nodes.af_west.fuelKg);
 assert.equal(o.retainedFreightKg,s.planetaryMetabolism.nodes.af_west.roles.freight);assert.equal(o.retainedSynapseKg,s.planetaryMetabolism.nodes.af_west.roles.synapse);assert.ok(o.retainedDefenseKg>=o.arteryGuardKg);assert.ok(o.attention.projectedDemand>o.attention.currentDemand);assert.ok(p.quoteCount<=LIMITS.quotes);assert.ok(p.projectionCount<=LIMITS.projections);assert.ok(p.candidateCount<=LIMITS.frontCandidates);
 const html=planetaryParallelWorkPanel(v,'af_north');assert.match(html,/Reinforce unfinished harvest ground/);assert.match(html,/existing local orders continue/);assert.match(html,/West African coastal belt/);assert.match(html,/data-invasion-prepare="assault-af_west"/);assert.equal((html.match(/data-invasion-prepare=/g)||[]).length,1);assert.doesNotMatch(html,/data-action=|data-invasion-review=|While paid foundations develop/);assert.equal(JSON.stringify(s),before);
});

test('harvest reinforcement vanishes for completed, exhausted, unsupplied, named or stopped sources',()=>{
 for(const change of ['controlled','exhausted','unsupplied','named','stopped']){
  const {s,v}=harvestGroundBoundary(),t=v.theaters.find(t=>t.id==='af_north');
  if(change==='controlled'){t.controlledAreaKm2=t.initialAreaKm2;s.planetaryTheaters.theaters.af_north.controlledAreaKm2=t.initialAreaKm2;}
  if(change==='exhausted'){t.stockKg=0;s.planetaryTheaters.theaters.af_north.stockKg=0;}
  if(change==='unsupplied'){t.operatingFactor=0;s.planetaryMetabolism.nodes.af_north.operatingFactor=0;}
  if(change==='named'){t.standingHarvest.sourceSiteId='authored-unrelated-named-contact';s.planetaryMetabolism.nodes.af_north.standingHarvest.sourceSiteId='authored-unrelated-named-contact';}
  if(change==='stopped')s.planetaryInvasion.harvestOrder.enabled=false;
  const before=JSON.stringify(s),p=planetaryParallelOpportunities(s,v.theaters);assert.equal(p.visible,false,change);assert.equal(p.quoteCount,0,change);assert.equal(p.projectionCount,0,change);assert.deepEqual(p.opportunities,[],change);assert.equal(JSON.stringify(s),before,change);
 }
});

test('incoming fronts wait; native fighting frontage permits only genuinely unreserved ground',()=>{
 // A read-only authored commitment gate, not a paid/arrived operation or an
 // earned outcome. The real controller independently owns operation 2278.
 for(const status of ['deploying','fighting']){
  const {s,v}=harvestGroundBoundary(),beforeArea=s.planetaryTheaters.theaters.af_north.controlledAreaKm2;s.planetaryWar.assaults.push({id:'authored-outside-front',kind:'assault',objective:'territory',status,sourceTheaterId:'af_west',targetTheaterId:'af_north',strongholdSiteId:null,areaKm2:v.parallelWork.opportunities[0].payload.areaKm2});
  const before=JSON.stringify(s),p=planetaryParallelOpportunities(s,v.theaters);assert.equal(p.visible,false);assert.ok(p.quoteCount<=LIMITS.quotes);assert.equal(p.projectionCount,0);assert.equal(s.planetaryTheaters.theaters.af_north.controlledAreaKm2,beforeArea);assert.equal(JSON.stringify(s),before);
 }
 const {s,v}=harvestGroundBoundary();s.planetaryWar.assaults.push({id:'authored-partial-outside-front',kind:'assault',objective:'territory',status:'fighting',sourceTheaterId:'af_west',targetTheaterId:'af_north',strongholdSiteId:null,areaKm2:1000});
 const before=JSON.stringify(s),p=planetaryParallelOpportunities(s,v.theaters);assert.equal(p.visible,true,'a different neighboring source may quote genuine separately unreserved ground');assert.ok(p.opportunities.every(o=>o.targetTheaterId==='af_north'&&o.theaterId!=='af_west'));
 for(const o of p.opportunities){const payload={...o.payload};delete payload.areaKm2;const q=quotePlanetaryInvasion(s,'planetary-assault',payload);assert.equal(q.ok,true,q.reason);assert.equal(o.payload.areaKm2,q.areaKm2);}
 assert.equal(JSON.stringify(s),before);
});
