import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {restoreGame,getDisplayView,getView,step} from '../src/engine.js';
import {planetaryWarView,planetaryWarDefeatProof} from '../src/planetary-war.js';
import {planetaryWorldRemainderProof} from '../src/planetary-theaters.js';
import {planetaryHarvestOrderView,planetaryHarvestOrderQuote} from '../src/planetary-harvest-command.js';
import {planetaryMetabolismStatus,planetaryMetabolismProof} from '../src/planetary-metabolism.js';
const fixture=()=>restoreGame(JSON.parse(readFileSync(new URL('../docs/qa/gameplay-v061/input-sector-post.json',import.meta.url))));
const request={version:1,tab:'operations',siteId:'glacier',theaterId:'oc_australia',openSections:[],expandedDisclosures:[],foodManagementPreview:false,selection:{planningSelection:null}};
test('report-local proof bundle is exact and rejected for a different physical state',()=>{
 const s=fixture(),before=JSON.stringify(s),proofs={state:s,war:planetaryWarDefeatProof(s),remainder:planetaryWorldRemainderProof(s)};
 const expectedWar=planetaryWarView(s,{}, {displayRequest:request}),expectedHarvest=planetaryHarvestOrderView(s);
 assert.deepEqual(planetaryWarView(s,{}, {displayRequest:request,proofs}),expectedWar);assert.deepEqual(planetaryHarvestOrderView(s,{},proofs),expectedHarvest);
 const wrong={state:structuredClone(s),war:{defeated:true},remainder:{}};
 assert.deepEqual(planetaryWarView(s,{}, {displayRequest:request,proofs:wrong}),expectedWar);assert.deepEqual(planetaryHarvestOrderView(s,{},wrong),expectedHarvest);
 assert.deepEqual(planetaryHarvestOrderQuote(s,'planetary-invasion-harvest-start').reason,expectedHarvest.startReason);
 assert.equal(JSON.stringify(s),before);
});
test('proof skips only the unconsumed reservation clone; normal status retains independent exact reservations',()=>{
 const s=fixture(),before=JSON.stringify(s),clone=globalThis.structuredClone;let reservationCopies=0;
 globalThis.structuredClone=(value,...rest)=>{if(value===s.planetaryMetabolism.reservations)reservationCopies++;return clone(value,...rest);};
 try{planetaryMetabolismProof(s);assert.equal(reservationCopies,0);const full=planetaryMetabolismStatus(s);assert.equal(reservationCopies,1);assert.deepEqual(full.reservations,s.planetaryMetabolism.reservations);assert.notEqual(full.reservations,s.planetaryMetabolism.reservations);full.reservations[0].status='test-mutation';assert.equal(JSON.stringify(s),before);}finally{globalThis.structuredClone=clone;}
});
test('returned report mutation cannot poison another report, default view, save or native continuation',()=>{
 const s=fixture(),before=JSON.stringify(s),full=getView(s),expected=getDisplayView(s,{displayRequest:request}),view=getDisplayView(s,{displayRequest:request});
 view.planetaryInvasion.proof.war.suppliedFormations.length=0;view.planetaryInvasion.awakening.blockers.push('test-mutation');view.planetaryInvasion.harvestOrder.blockers.push({reason:'test-mutation'});
 assert.deepEqual(getDisplayView(s,{displayRequest:request}),expected);assert.deepEqual(getView(s),full);assert.equal(JSON.stringify(s),before);assert.deepEqual(restoreGame(s),s);
 const other=restoreGame(JSON.parse(before));s.paused=other.paused=false;s.speed=other.speed=1;step(s,.25);step(other,.25);assert.deepEqual(s,other);
});
