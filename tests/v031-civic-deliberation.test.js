import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {restoreGame,act,step,getView} from '../src/engine.js';
const load=()=>restoreGame(JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/v031-civic-deliberation/earned-state.json.gz',import.meta.url)))));
const institution=s=>s.institutions.projects.find(p=>p.siteId==='city'&&p.actorId==='cities'&&p.kind==='civic_utilities');
const petition=s=>act(s,'life-incorporation-petition',{siteId:'city',institutionId:institution(s).id,count:1});
test('actual fresh-earned independent civic utility hosts paid deliberation without becoming joint',()=>{
 const s=load(),p=institution(s),t=s.sites.find(t=>t.id==='city'),before=structuredClone(p),people=t.population,biomass=t.biomass;
 assert.equal(p.joint,false);assert(p.paid.institution>0&&p.upkeepPaid>0&&p.uptime>0);
 const offered=getView(s,{includePlanning:false}).hungerIncorporation.sites.find(t=>t.id==='city').institutions.find(i=>i.id===p.id);
 assert(offered);assert.equal(offered.reason,'');
 assert.equal(petition(s).ok,true);assert.equal(t.biomass,biomass-20);assert.equal(t.population,people);assert.equal(s.hungerIncorporation.decisions.length,0);assert.deepEqual(p,before);
 const job=s.hungerIncorporation.jobs.at(-1);assert.equal(job.duration,30);assert.equal(job.progress,0);
 for(let i=0;i<120&&!s.hungerIncorporation.decisions.length;i++)step(s,1);
 assert.equal(s.hungerIncorporation.decisions.length,1);const decision=s.hungerIncorporation.decisions[0];assert.equal(decision.count,1);assert.equal(p.joint,false);assert.equal(t.owner,'cities');assert.equal(t.population,people);
 assert.equal(s.hungerIncorporation.batches.length,0,'deliberation does not silently incorporate anyone');
 const beforeIncorporation=t.biomass;
 assert.equal(act(s,'life-incorporation-incorporate',{siteId:'city',decisionId:decision.id,count:1}).ok,true);
 assert.equal(t.biomass,beforeIncorporation-100);
 for(let i=0;i<180&&!s.hungerIncorporation.batches.length;i++)step(s,1);
 assert.equal(s.hungerIncorporation.batches.length,1);const batch=s.hungerIncorporation.batches[0];assert.equal(batch.count,1);assert.equal(batch.coercive,false);assert.equal(batch.status,'supported');assert.equal(t.population,people);assert.equal(p.joint,false);
 const operations=getView(s,{includePlanning:false}).hungerIncorporation.batches[0].operations;assert(operations.some(o=>o.id===p.id&&!o.reason));
 assert.equal(act(s,'life-incorporation-coordinate',{batchId:batch.id,institutionId:p.id}).ok,true);
 assert.deepEqual(restoreGame(structuredClone(s)),s);
});
for(const [name,alter]of [
 ['suspended',p=>p.status='suspended'],['unpaid',p=>p.paid.institution=0],['wrong owner',p=>p.actorId='renewal'],['no upkeep',p=>p.upkeepPaid=0],['no uptime',p=>p.uptime=0],['arrears',p=>p.arrears=1],
])test(`deliberation rejects ${name} civic institution without payment or population mutation`,()=>{
 const s=load(),p=institution(s),id=p.id;alter(p);const before=structuredClone(s);
 const result=act(s,'life-incorporation-petition',{siteId:'city',institutionId:id,count:1});assert.equal(result.ok,false);assert.match(result.message,/paid, maintained institution/);assert.deepEqual(s,before);
});
test('owner-funded deliberation still refuses imposed rule and occupation',()=>{
 for(const mode of ['rule','occupation']){const s=load();if(mode==='rule')s.sites.find(t=>t.id==='city').administration='rule';else s.forces.occupations.push({siteId:'city',actorId:'player'});const before=structuredClone(s);assert.equal(petition(s).ok,false);assert.deepEqual(s,before);}
});
