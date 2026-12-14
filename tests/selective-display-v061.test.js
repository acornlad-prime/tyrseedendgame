import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getView,restoreGame,createGame,step,adoptSimulationSnapshot} from '../src/engine.js';
import {normalizeDisplayRequest,selectedDisplayTheater} from '../src/display-projection.js';
const fixture=()=>restoreGame(JSON.parse(readFileSync(new URL('../docs/qa/performance-v061-trace/trace-input.json',import.meta.url))));
const request=(theaterId,openSections=[],tab='operations')=>({version:1,tab,siteId:'glacier',theaterId,openSections});
function compare(s,req){
 const before=JSON.stringify(s),full=getView(s,{immutableDisplay:true}),scoped=getView(s,{immutableDisplay:true,displayRequest:req});
 assert.equal(JSON.stringify(s),before,'both projections leave immutable native state untouched');
 const restored=structuredClone(scoped);delete restored.displayProjection;
 if(restored.planetaryInvasion?.active){const projected=restored.planetaryInvasion.proof,reference=full.planetaryInvasion.proof;for(const [key,value] of Object.entries(projected.body))assert.deepEqual(value,reference.body[key]);assert.deepEqual(projected.war,{defeated:reference.war.defeated,suppliedFormations:reference.war.suppliedFormations});restored.planetaryInvasion.proof=reference;}
 if(restored.planetaryInvasion?.displayProjection){
  if(restored.planetaryInvasion.cleanupPlan){assert.equal(restored.planetaryInvasion.cleanupPlan.theaterId,restored.planetaryInvasion.displayProjection.theaterId);assert(restored.planetaryInvasion.theaters.some(t=>t.id===restored.planetaryInvasion.cleanupPlan.theaterId));}
  restored.planetaryInvasion.cleanupPlan=full.planetaryInvasion.cleanupPlan;
  for(let i=0;i<restored.planetaryInvasion.frontier.nodes.length;i++){const node=restored.planetaryInvasion.frontier.nodes[i];if(node.detailsStatus==='deferred'){assert.deepEqual(Object.keys(node).sort(),['detailsStatus','theaterId']);restored.planetaryInvasion.frontier.nodes[i]=full.planetaryInvasion.frontier.nodes.find(n=>n.theaterId===node.theaterId);}}
  for(const holder of restored.planetaryInvasion.knowledge.holders){const original=full.planetaryInvasion.knowledge.holders.find(h=>h.id===holder.id);if(holder.detailsStatus==='deferred')for(const key of ['channels','passages','targets']){assert.equal(holder[key],null);holder[key]=original[key];}delete holder.detailsStatus;}
  if(restored.planetaryInvasion.awakening.geography.detailsStatus==='deferred'){const geography=full.planetaryInvasion.awakening.geography;assert.equal(restored.planetaryInvasion.awakening.geography.available,!!(geography.gateways.length||geography.corridors.length||geography.original?.owned));restored.planetaryInvasion.awakening.geography=geography;}
  for(const theater of restored.planetaryInvasion.theaters){
   const original=full.planetaryInvasion.theaters.find(t=>t.id===theater.id);
   if(theater.detailsStatus==='deferred'){
    for(const key of ['sectors','sectorPosts','passages','passageOptions','clearance','operational','observedTransitTargets','pursuitTargets','nativePursuitTargets','nativeStrongholds','unheldContacts','captureCapacity','neuralCustodyBatches','organization','posture','protection','siteSupplyTargets','processingExplanation','starterBudget','localReceipts']){assert.equal(theater[key],null,`deferred ${key}`);theater[key]=original[key];}
    assert.equal(theater.nativeRemainder.captureCapacity,null);theater.nativeRemainder.captureCapacity=original.nativeRemainder.captureCapacity;
    for(const site of theater.namedSites){const reference=original.namedSites.find(t=>t.siteId===site.siteId);for(const key of ['householdCaptures','identityControls','captureCapacity','nativePreparation']){assert.equal(site[key],null);site[key]=reference[key];}}
   }
   delete theater.detailsStatus;
  }
  for(const link of restored.planetaryInvasion.links){const original=full.planetaryInvasion.links.find(l=>l.id===link.id);if(link.reverseCapacityStatus==='deferred'){assert.equal(link.reverseCapacityKgPerSecond,null);link.reverseCapacityKgPerSecond=original.reverseCapacityKgPerSecond;}delete link.reverseCapacityStatus;}
  const substrate=restored.planetaryInvasion.substrate,originalSubstrate=full.planetaryInvasion.substrate;
  for(const source of substrate.sources){
   const original=originalSubstrate.sources.find(row=>row.theaterId===source.theaterId),id=source.theaterId;
   if(source.detailsStatus==='deferred'){
    assert.equal(source.capacityPlan,null);assert.equal(source.quote,null);assert.equal(substrate.actionsByTheater[id],null);
    source.capacityPlan=original.capacityPlan;source.quote=original.quote;substrate.actionsByTheater[id]=originalSubstrate.actionsByTheater[id];
    const node=substrate.nodes.find(row=>row.theaterId===id),originalNode=originalSubstrate.nodes.find(row=>row.theaterId===id);
    for(const order of node?.orders||[])if(order.status==='working'){assert.equal(order.stopAction,undefined);order.stopAction=originalNode.orders.find(row=>row.id===order.id).stopAction;}
   }else assert.deepEqual(substrate.actionsByTheater[id],originalSubstrate.actionsByTheater[id]);
   delete source.detailsStatus;
  }
  const projection=restored.planetaryInvasion.displayProjection;delete restored.planetaryInvasion.displayProjection;
  for(const node of restored.planetaryInvasion.cognition.nodes){
   const original=full.planetaryInvasion.cognition.nodes.find(n=>n.theaterId===node.theaterId);
   if(projection.cognitionOffers[node.theaterId]==='current')assert.deepEqual(node.offers,original.offers,'requested legal and refused offers are exact');
   else {assert.equal(node.offers,null,'deferred is not an empty list');node.offers=original.offers;}
   delete node.offersStatus;
  }
 }
 assert.deepEqual(restored,full,'all other fields including alerts, active plans, food, sectors and knowledge are exact');
 return {full,scoped};
}
test('selected/open cognition projection preserves every visible row and global report',()=>{
 const s=fixture(),id='oc_australia';
 const closed=compare(s,request(id));assert(Object.values(closed.scoped.planetaryInvasion.displayProjection.cognitionOffers).every(x=>x==='deferred'));
 const opened=compare(s,request(id,[`invasion-plans-${id}`]));assert.equal(opened.scoped.planetaryInvasion.displayProjection.cognitionOffers[id],'current');
 assert(JSON.stringify(closed.scoped).length<JSON.stringify(closed.full).length*.75,'closed plan quotes are not transferred');
 compare(s,request(id,[`invasion-plans-${id}`],'body'));
});
test('selection fallback, disconnected body and changed knowledge use the same snapshot',()=>{
 const s=fixture();let result=compare(s,request('not-a-theater'));const v=result.full.planetaryInvasion;
 assert.equal(result.scoped.planetaryInvasion.displayProjection.theaterId,selectedDisplayTheater(v.theaters,v.fronts,'not-a-theater').id);
 for(const link of s.planetaryMetabolism.links)link.enabled=false;
 const id=Object.keys(s.planetaryMetabolism.nodes)[0];s.planetaryCognition.focus[id]='instinct';
 compare(s,request(id,[`invasion-plans-${id}`]));
 s.planetaryCognition.knowledgeByHolder[id]=[];
 compare(s,request(id,[`invasion-plans-${id}`]));
});
test('early full-view fallback and native continuation stay unchanged by display reads',()=>{
 const s=createGame();compare(s,request(null,[],'body'));
 const a=fixture(),b=structuredClone(a);a.paused=b.paused=false;
 getView(a,{displayRequest:request('oc_australia')});step(a,.025);step(b,.025);
 assert.equal(JSON.stringify(a),JSON.stringify(b),'presentation does not change native continuation or current save');
});
test('request schema rejects unknown versions and normalizes open sections without changing input',()=>{
 const req=request('oc_australia',['b','a','b']),before=structuredClone(req);
 assert.deepEqual(normalizeDisplayRequest(req).openSections,['a','b']);assert.deepEqual(req,before);
 assert.throws(()=>normalizeDisplayRequest({...req,version:9}),/version/);
 assert.throws(()=>normalizeDisplayRequest({...req,openSections:null}),/request/);
});

test('display envelopes cannot enter native snapshot or saved-game authority',()=>{const target=createGame(),before=JSON.stringify(target),display={...target,__displayOnly:1};assert.throws(()=>adoptSimulationSnapshot(target,display),/display report/);assert.equal(JSON.stringify(target),before);assert.throws(()=>restoreGame(display),/display report/);});

test('substrate detail quotes are exact only for the selected open source; all ledgers remain exact',()=>{
 const s=fixture(),id='oc_australia';
 const {scoped}=compare(s,request(id,[`invasion-substrate-${id}`]));
 assert.equal(scoped.planetaryInvasion.substrate.sources.find(row=>row.theaterId===id).detailsStatus,'current');
 assert(scoped.planetaryInvasion.substrate.sources.filter(row=>row.theaterId!==id).every(row=>row.detailsStatus==='deferred'));
 compare(s,request(id,[`invasion-substrate-${id}`],'body'));
 compare(s,request('not-a-theater',[`invasion-substrate-${id}`]));
});

test('lesser and expanded Operations fallback retain all un-deferred global owner outputs',()=>{
 const s=fixture(),id='oc_australia';
 compare(s,request(id,[`manual-front-${id}`],'lesser'));
 for(const key of ['planetary-local-controls','campaign-command-overview'])compare(s,{...request(id,[key,`manual-front-${id}`]),expandedDisclosures:[key,`manual-front-${id}`],foodManagementPreview:false,selection:{planningSelection:null}});
});
