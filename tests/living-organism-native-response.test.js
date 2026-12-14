import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {act,step,restoreGame} from '../src/engine.js';
import {harvestSourceTotals} from '../src/harvest-provenance.js';
const path=new URL('./fixtures/planetary-response/native-front-v1.json',import.meta.url);
const must=r=>{assert.equal(r?.ok,true,r?.message||r?.reason);return r;};
function advance(s,seconds){for(let n=0;n<seconds*4;n++){step(s,.25);if(s.event){assert(['city_crisis','identity_name'].includes(s.event.id),`Unexpected decision ${s.event.id}`);must(act(s,'choice',{id:'wait'}));}}}
test('public paid destruction produces scoped evidence, an autonomous paid alternative, and exact save continuation',{timeout:45000},()=>{
 const bytes=readFileSync(path),provenance=JSON.parse(readFileSync(new URL('./fixtures/planetary-response/native-front-v1.provenance.json',import.meta.url)));assert.equal(createHash('sha256').update(bytes).digest('hex'),provenance.sha256);
 const initial=JSON.parse(bytes),s=restoreGame(structuredClone(initial));assert.deepEqual(s,initial);
 const front=s.sites.find(t=>t.id==='metropolis'),before=front.biomass,population=front.population;
 must(act(s,'life-incorporation-feed',{siteId:front.id,count:10,confirm:true}));assert.equal(front.biomass,before-80);
 assert.equal(harvestSourceTotals(s,front.id).yielded,0);
 advance(s,65);assert.equal(s.hungerIncorporation.jobs[0].status,'complete');assert.equal(front.population,population-10);
 assert.equal(harvestSourceTotals(s,front.id).yielded,250);assert.equal(harvestSourceTotals(s,front.id).consumed,300);
 const e=s.humanAgendas.evidence.find(e=>e.actorId==='cities'&&e.kind==='devouring');assert(e);assert.equal(e.people,10);assert.equal(e.source.id,'incorporation:incorporation-job-1');
 assert(!s.humanAgendas.evidence.some(e=>e.actorId==='directorate'));
 // Independent actors choose and pay their own native plans; no player
 // command spends their banks or dictates their response.
 advance(s,25);assert(s.planetaryResponseNetwork.reports.some(r=>r.evidenceId===e.id));
 const native=s.humanAgendas.plans.find(p=>p.actorId==='cities'&&p.evidenceId===e.id);assert(native);assert.equal(native.kind,'alternative');assert.equal(native.cost,24);assert.equal(native.startedAt,90);
 assert(s.campaign.factions.cities.spent>=native.cost);
 assert.deepEqual(restoreGame(structuredClone(s)),s);
 advance(s,60);assert.equal(native.status,'committed');const project=s.institutions.projects.find(p=>p.id===native.resultId);assert(project);assert.equal(project.actorId,'cities');assert.equal(project.siteId,'granary');assert.equal(project.paid.institution,120);assert(project.startedAt>=native.startedAt);
 const restored=restoreGame(structuredClone(s));assert.deepEqual(restored,s);advance(s,.25);advance(restored,.25);assert.deepEqual(restored,s);
 const forged=structuredClone(s);forged.fleet.harvestReserves.metropolis.lots.push({sourceId:'metropolis',amount:251});assert.throws(()=>restoreGame(forged));
});
test('new response owner autonomously pays its own bounded coordination before competing native work',{timeout:45000},()=>{
 // Authored scheduler-phase variant of the same immutable pre-front boundary.
 // This is initial input only: no clock, funding or permission edits after start.
 const initial=JSON.parse(readFileSync(path));initial.planetaryResponseNetwork.nextReviewAt=5;
 const s=restoreGame(structuredClone(initial));assert.deepEqual(s,initial);
 must(act(s,'life-incorporation-feed',{siteId:'metropolis',count:10,confirm:true}));
 advance(s,64.75);const spent=s.campaign.factions.cities.spent;advance(s,.25);
 const c=s.planetaryResponseNetwork.commitments.find(c=>c.actorId==='cities'&&c.kind==='inspect');assert(c);assert.equal(c.startedAt,65);assert.equal(c.cost,18);assert(s.campaign.factions.cities.spent>=spent+18);assert(s.campaign.factions.cities.spent<spent+19); // Plus ordinary paid native upkeep in this quarter-second.
 const p=s.humanAgendas.plans.find(p=>p.id===c.nativeId);assert(p);assert.equal(p.startedAt,c.startedAt);assert.equal(p.cost,c.cost);assert.equal(p.progress,0);
 advance(s,60);assert.equal(c.status,'completed');assert.equal(p.status,'completed');
 assert(s.planetaryResponseNetwork.commitments.some(c=>c.actorId==='cities'&&c.kind==='alternative'&&c.cost===24));
 assert.deepEqual(restoreGame(structuredClone(s)),s);
});
