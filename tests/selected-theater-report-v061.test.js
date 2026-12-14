import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {getView,getDisplayView,restoreGame} from '../src/engine.js';
import {planetaryInvasionPanel,planetaryNuclearWarnings,planetaryThreatModel,planetaryParallelWorkPanel} from '../src/planetary-invasion-ui.js';
const fixture=()=>restoreGame(JSON.parse(readFileSync(new URL('../docs/qa/gameplay-v061/input-sector-post.json',import.meta.url))));
test('selected theater changes rebuild exact local controls while global map threats and commitments remain exact',()=>{
 const s=fixture(),saved=JSON.stringify(s),full=getView(s,{immutableDisplay:true}),firstLink=full.planetaryInvasion.links[0];
 for(const selectedId of ['oc_australia',firstLink.toId,'not-a-theater']){
 const openSections=[`manual-front-${selectedId}`,`invasion-plans-${selectedId}`,`invasion-substrate-${selectedId}`,'invasion-map-overview'],request={version:1,tab:'operations',siteId:s.selectedSite,theaterId:selectedId,openSections,expandedDisclosures:openSections,foodManagementPreview:false,selection:{planningSelection:null}},view=getDisplayView(s,{immutableDisplay:true,displayRequest:request}),v=view.planetaryInvasion,effective=v.displayProjection.theaterId,selected=v.theaters.find(t=>t.id===effective),original=full.planetaryInvasion.theaters.find(t=>t.id===effective);
 const local={...selected};delete local.detailsStatus;assert.deepEqual(local,original,'selected native controls and diagnostics are complete');
 for(const t of v.theaters){assert.deepEqual(t.constructionCommitments,full.planetaryInvasion.theaters.find(r=>r.id===t.id).constructionCommitments);if(t.id!==effective){assert.equal(t.detailsStatus,'deferred');assert.equal(t.captureCapacity,null);assert.equal(t.siteSupplyTargets,null);assert.equal(t.sectorPosts,null);}}
 for(const link of v.links){const reference=full.planetaryInvasion.links.find(l=>l.id===link.id);for(const key of ['arteryAccess','capacityKgPerSecond','capitalKg','pendingCapitalKg','loadingCapacityKgPerSecond','bindingConstraint'])assert.deepEqual(link[key],reference[key]);if(link.toId===effective)assert.equal(link.reverseCapacityKgPerSecond,reference.reverseCapacityKgPerSecond);else assert.equal(link.reverseCapacityStatus,'deferred');}
 // Existing cognition/substrate disclosures already have their own independent
 // selected/open proof. Hold those scopes equal; compare every other rendered field.
 const reference={...full.planetaryInvasion,cognition:v.cognition,substrate:v.substrate};
 assert.equal(planetaryInvasionPanel(v,{selectedId,expanded:new Set(openSections)}),planetaryInvasionPanel(reference,{selectedId,expanded:new Set(openSections)}));
 assert.equal(planetaryNuclearWarnings(v),planetaryNuclearWarnings(reference));assert.deepEqual(planetaryThreatModel(v),planetaryThreatModel(reference));assert.equal(planetaryParallelWorkPanel(v,effective),planetaryParallelWorkPanel(reference,effective));
 }
 assert.equal(JSON.stringify(s),saved);assert.deepEqual(getView(s,{immutableDisplay:true}),full,'partial proof cannot contaminate a later full native diagnostic');assert.deepEqual(restoreGame(s),s);
});

test('cross-theater assault preview retains authored public sector names when target tactical details are deferred',()=>{
 const s=fixture(),full=getView(s,{immutableDisplay:true}),sections=['manual-front-oc_australia'],request={version:1,tab:'operations',siteId:s.selectedSite,theaterId:'oc_australia',openSections:sections,expandedDisclosures:sections,foodManagementPreview:false,selection:{planningSelection:null}},v=getDisplayView(s,{immutableDisplay:true,displayRequest:request}).planetaryInvasion;
 // Authored native-shaped refusal isolates the cross-theater label consumer;
 // it grants no route, tissue, knowledge or command admission.
 const preview={action:'planetary-assault',payload:{sourceTheaterId:'oc_australia',targetTheaterId:'as_china',targetSectorId:'interior'},quote:{ok:false,reason:'No paid route is committed.',targetTheaterId:'as_china',targetSectorId:'interior'}};
 assert.equal(v.theaters.find(t=>t.id==='as_china').sectors,null);
 const reference={...full.planetaryInvasion,cognition:v.cognition,substrate:v.substrate},options={selectedId:'oc_australia',preview,expanded:new Set(sections)},html=planetaryInvasionPanel(v,options);
 assert.equal(html,planetaryInvasionPanel(reference,options));assert.match(html,/Target sector: Interior supply basins/);assert.doesNotMatch(html,/Target sector: interior[.<]/);
});
