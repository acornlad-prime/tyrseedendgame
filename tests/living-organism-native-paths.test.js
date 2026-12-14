import test from 'node:test';import assert from 'node:assert/strict';
import {act,step,getView,restoreGame} from '../src/engine.js';
import {loadCampaignCheckpoint} from '../scripts/helpers/campaign-checkpoint-catalog.mjs';
import {advanceNativeBody} from './helpers/living-organism-native-body-fixture.js';
const at=(s,id)=>s.sites.find(t=>t.id===id),exact=s=>assert.deepEqual(restoreGame(structuredClone(s)),s);
const command=(s,a,p)=>{const r=act(s,a,p);assert.equal(r.ok,true,r.reason||r.message);return r;};
test('canonical paid cortex changes two actual construction stages and survives full saves',()=>{
 const {state:s}=loadCampaignCheckpoint('living-native-path-ready');exact(s);assert(s.hungerUnification.tissues[0].paidUpkeep>0);const opening=at(s,'metropolis').biomass;
 const paid=command(s,'organism-path-architecture',{siteId:'metropolis',architecture:'fabrication_cortex'});assert.equal(at(s,'metropolis').biomass,opening-520);const receipt=s.planetaryDevelopment.receipts.find(r=>r.id===paid.nativeResult.receiptId);assert.notEqual(receipt.status,'active');exact(s);
 command(s,'agreement-request-entry',{id:'agreement-1',siteId:'granary'});command(s,'colonize',{siteId:'granary'});advanceNativeBody(s,s=>at(s,'granary').owned,100);advanceNativeBody(s,()=>receipt.status==='active',240);exact(s);
 const oldCounts=['metropolis','granary'].map(id=>at(s,id).organs.collector);for(const siteId of ['metropolis','granary'])command(s,'build',{siteId,id:'collector'});
 const ids=s.projects.filter(p=>p.kind==='build').map(p=>p.id),ordinary=structuredClone(s);assert.equal(ids.length,2);command(s,'organism-path-fabrication',{siteId:'metropolis',projectIds:ids});const v=getView(s,{includePlanning:false});assert.equal(v.projectRates[ids[0]].rate,2.6);assert.equal(v.projectRates[ids[1]].rate,0);assert.match(v.projectRates[ids[1]].reason,/preceding/);exact(s);
 // Branch from genuinely paid native work: cancellation is interruption, never a fabricated completion.
 const cancelled=structuredClone(s),bank=at(cancelled,'metropolis').biomass;command(cancelled,'cancel',{id:ids[0]});assert(at(cancelled,'metropolis').biomass>bank);assert.equal(getView(cancelled,{includePlanning:false}).projectRates[ids[1]].rate,0);assert.equal(cancelled.organismPaths.records.at(-1).data.completedIds.length,0);exact(cancelled);step(cancelled,.25);exact(cancelled);
 // Explicit destructive stress branch, not an earned resource transition: no reserve means this current upkeep quantum cannot fund extra cortex work.
 const depleted=structuredClone(s);at(depleted,'metropolis').biomass=0;command(depleted,'speed',{value:1});assert.equal(getView(depleted,{includePlanning:false}).projectRates[ids[0]].rate,0);step(depleted,.25);assert.equal(depleted.projects.find(p=>p.id===ids[0]).progress,0);assert.equal(depleted.hungerUnification.tissues[0].status,'suspended');exact(depleted);
 const start=s.elapsed;step(s,.25);assert.equal(s.projects.find(p=>p.id===ids[0]).progress,.65);assert.equal(s.projects.find(p=>p.id===ids[1]).progress,0);
 advanceNativeBody(s,s=>ids.every(id=>!s.projects.some(p=>p.id===id)),50);const coordinatedSeconds=s.elapsed-start;advanceNativeBody(ordinary,s=>ids.every(id=>!s.projects.some(p=>p.id===id)),50);assert(coordinatedSeconds<ordinary.elapsed-start,'paid staged coordination beats ordinary simultaneous equal work');
 const record=s.organismPaths.records.find(r=>r.kind==='fabrication');assert.deepEqual(record.data.completedIds,ids);assert.equal(record.data.completions.length,2);for(const [i,id]of ['metropolis','granary'].entries())assert.equal(at(s,id).organs.collector,oldCounts[i]+1);exact(s);exact(ordinary);
 const reload=restoreGame(structuredClone(s));step(s,.25);step(reload,.25);assert.deepEqual(reload,s);
});
