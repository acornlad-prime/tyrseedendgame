import {organismPathsReplacementQuote} from '../src/organism-paths.js';
import test from 'node:test';import assert from 'node:assert/strict';
import {act,step,restoreGame,getView,nativeSiteServiceDemand,organismPathsReplacementDemand} from '../src/engine.js';
import {hungerUnificationServiceDemand} from '../src/hunger-unification.js';
import {planetaryDevelopmentEffects} from '../src/planetary-development.js';
import {loadCampaignCheckpoint} from '../scripts/helpers/campaign-checkpoint-catalog.mjs';
test('replacement reviews the native energy ledger, not an autonomous regional census',()=>{
 const {state:s}=loadCampaignCheckpoint('living-native-path-ready'),t=s.sites.find(t=>t.id==='metropolis');assert(t.population>1000000);const before=structuredClone(s),v=getView(s,{includePlanning:false});
 const full=nativeSiteServiceDemand(s,t),internal=hungerUnificationServiceDemand(s,t)*planetaryDevelopmentEffects(s,t).serviceDemandMultiplier;
 assert.equal(full,v.siteRates[t.id].serviceDemand);assert(internal>0);assert.equal(organismPathsReplacementDemand(s,t),Math.max(0,full-internal));assert.deepEqual(s,before);
 // Raise, never shrink, the authored regional census. Independent residents do
 // not become body-housed capacity commitments merely by being counted here.
 t.population=20000000;const larger=structuredClone(s);assert.equal(nativeSiteServiceDemand(s,t),full);assert.equal(organismPathsReplacementDemand(s,t),Math.max(0,full-internal));assert.deepEqual(s,larger);
});

test('existing multimillion native-ready city retains genuine independent supply through public refit and exact reload',()=>{
 const {state:s}=loadCampaignCheckpoint('living-native-path-ready'),t=s.sites.find(t=>t.id==='metropolis'),population=t.population;assert(population>1000000);assert.deepEqual(restoreGame(structuredClone(s)),s);
 const utility=s.institutions.projects.find(p=>p.siteId===t.id&&p.kind==='civic_utilities'),api={organismPathsReplacementDemand},before=organismPathsReplacementQuote(s,utility.id,t.id,api);assert.equal(before.ok,true);assert.equal(before.supply,11);assert(before.capacity<population,'ordinary autonomous census is not body-housed occupancy');
 const bank=t.biomass,result=act(s,'living-body-molt',{siteId:t.id,fromOrganId:'conduit',organId:'collector',confirm:true});assert.equal(result.ok,true,result.message);assert(t.biomass<bank);assert.equal(t.population,population);assert.equal(getView(s,{includePlanning:false}).siteRates[t.id].service,1);assert.deepEqual(restoreGame(structuredClone(s)),s);
 const elapsed=s.elapsed;step(s,.25);assert.equal(s.elapsed,elapsed+.25);assert.equal(getView(s,{includePlanning:false}).siteRates[t.id].service,1);assert.equal(organismPathsReplacementQuote(s,utility.id,t.id,api).ok,true);assert.equal(utility.status,'active');assert.equal(utility.arrears,0);assert.deepEqual(restoreGame(structuredClone(s)),s);
 const reload=restoreGame(structuredClone(s));step(s,.25);step(reload,.25);assert.deepEqual(reload,s);
});
