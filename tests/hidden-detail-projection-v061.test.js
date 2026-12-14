import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {getView,getDisplayView,restoreGame,step} from '../src/engine.js';
import {planetaryGeographyAvailable,planetaryGeographyView} from '../src/planetary-geography.js';
import {planetaryGeographyPanel} from '../src/planetary-geography-ui.js';
import {planetaryKnowledgePanel,planetaryKnowledgeBootstrapGuidance} from '../src/planetary-knowledge-ui.js';
import {planetaryInvasionPanel,planetaryNuclearWarnings,planetaryParallelWorkPanel,planetaryIntakeQuotePreview} from '../src/planetary-invasion-ui.js';
const fixture=()=>restoreGame(JSON.parse(readFileSync(new URL('../docs/qa/gameplay-v061/input-sector-post.json',import.meta.url))));
const request=(id,sections=[])=>({version:1,tab:'operations',siteId:'glacier',theaterId:id,openSections:sections,expandedDisclosures:sections,foodManagementPreview:false,selection:{planningSelection:null}});
test('selected frontier and open knowledge/geography are exact; closed detail never removes live global facts',()=>{
 const s=fixture(),save=JSON.stringify(s),full=getView(s,{immutableDisplay:true}),original=full.planetaryInvasion;
 for(const id of ['oc_australia','eu_atlantic','missing'])for(const open of [false,true]){
  const sections=open?[`knowledge-${id}`,'planetary-geography',`manual-front-${id}`,`bounded-operations-${id}`,`outcome-plans-${id}`]:[],r=request(id,sections),v=getDisplayView(s,{displayRequest:r}).planetaryInvasion,effective=v.displayProjection.theaterId;
  assert.deepEqual(v.frontier.nodes.find(n=>n.theaterId===effective),original.frontier.nodes.find(n=>n.theaterId===effective));
  for(const node of v.frontier.nodes.filter(n=>n.theaterId!==effective))assert.deepEqual(node,{theaterId:node.theaterId,detailsStatus:'deferred'});
  for(const key of ['findings','records','returnedSources','sources','learnedMutations','bootstrapAttentionDemand','archivedMissions'])assert.deepEqual(v.knowledge[key],original.knowledge[key]);
  for(const holder of v.knowledge.holders){const h={...holder},base=original.knowledge.holders.find(n=>n.id===h.id);if(holder.detailsStatus==='deferred')for(const key of ['channels','passages','targets']){assert.equal(h[key],null);h[key]=base[key];}delete h.detailsStatus;assert.deepEqual(h,base);}
  const awakening={...v.awakening};awakening.geography=original.awakening.geography;assert.deepEqual(awakening,original.awakening,'all integration, proof, readiness and visible stage choices preserved');
  if(open)assert.deepEqual(v.awakening.geography,original.awakening.geography);else {assert.equal(v.awakening.geography.detailsStatus,'deferred');assert.equal(v.awakening.geography.available,planetaryGeographyAvailable(s));for(const gateway of original.awakening.geography.gateways){const q={gatewayId:gateway.id,replacementKg:10,fuelKg:20,intakeKg:30,maturationSeconds:300};assert.equal(planetaryIntakeQuotePreview(q,v),planetaryIntakeQuotePreview(q,original),'reviewed intake description survives disclosure close');}}
  assert.equal(planetaryKnowledgeBootstrapGuidance(v.knowledge,effective),planetaryKnowledgeBootstrapGuidance(original.knowledge,effective));
  assert.equal(planetaryNuclearWarnings(v),planetaryNuclearWarnings(original));assert.equal(planetaryParallelWorkPanel(v,effective),planetaryParallelWorkPanel(original,effective));
  // Earlier scope rules for cognition/substrate/tactical details already have
  // independent full-equivalence tests. Match those inputs to isolate these details.
  const reference={...v,frontier:original.frontier,knowledge:original.knowledge,awakening:original.awakening};
  assert.equal(planetaryInvasionPanel(v,{selectedId:id,expanded:new Set(sections)}),planetaryInvasionPanel(reference,{selectedId:id,expanded:new Set(sections)}));
 }
 assert.equal(JSON.stringify(s),save);assert.deepEqual(getView(s,{immutableDisplay:true}),full,'uncached partial detail never contaminates later full reads');assert.deepEqual(restoreGame(s),s);
 const a=restoreGame(JSON.parse(save)),b=restoreGame(JSON.parse(save));getDisplayView(a,{displayRequest:request('oc_australia')});a.paused=b.paused=false;a.speed=b.speed=1;step(a,.25);step(b,.25);assert.deepEqual(a,b,'display leaves native continuation exact');
});
test('deferred opened controls explicitly wait; availability is the exact legacy geography root predicate',()=>{
 const s=fixture(),v=getDisplayView(s,{displayRequest:request('oc_australia')}).planetaryInvasion;
 assert.match(planetaryGeographyPanel(v.awakening.geography,{expanded:new Set(['planetary-geography'])}),/Updating the current geography controls/);
 assert.match(planetaryKnowledgePanel(v.knowledge,'oc_australia',{expanded:new Set(['knowledge-oc_australia'])}),/Updating the current reconnaissance controls/);
 for(const mutate of [()=>{},()=>{s.planetaryMetabolism.nodes={};},()=>{for(const t of s.sites)t.owned=false;}]){mutate();const g=planetaryGeographyView(s);assert.equal(planetaryGeographyAvailable(s),!!(g.gateways.length||g.corridors.length||g.original?.owned));}
});

test('canonical openSections requests supply detail without requiring app-only disclosure metadata',()=>{const s=fixture(),r=request('oc_australia',['knowledge-oc_australia','planetary-geography']);delete r.expandedDisclosures;const full=getView(s).planetaryInvasion,view=getView(s,{displayRequest:r}).planetaryInvasion;assert.deepEqual(view.awakening.geography,full.awakening.geography);const h={...view.knowledge.holders.find(h=>h.id==='oc_australia')};assert.equal(h.detailsStatus,'current');delete h.detailsStatus;assert.deepEqual(h,full.knowledge.holders.find(h=>h.id==='oc_australia'));});
