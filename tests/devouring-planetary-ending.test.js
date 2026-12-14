import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {act,getView,restoreGame,step} from '../src/engine.js';
import {hungerPlanetaryOutcome} from '../src/hunger-outcomes.js';
import {devouringCampaignProof} from '../src/devouring-campaign.js';
const hash=x=>createHash('sha256').update(x).digest('hex');

test('A29: authored native planetary boundary pays its last finite ecology gate and actual independent ending',()=>{
 const root=new URL('./fixtures/devouring-planetary-v1/',import.meta.url),manifest=JSON.parse(readFileSync(new URL('manifest.json',root))),archive=readFileSync(new URL('before.json.gz.b64',root));
 assert.equal(manifest.kind,'authored');assert.equal(manifest.earnedWholeCampaign,false);assert.equal(hash(archive),manifest.archiveSha256);
 const bytes=gunzipSync(Buffer.from(archive.toString().trim(),'base64'));assert.equal(hash(bytes),manifest.stateSha256);
 const s=restoreGame(JSON.parse(bytes)),before=hungerPlanetaryOutcome(s),abyss=s.sites.find(t=>t.id==='abyss'),home=s.sites.find(t=>t.id==='cinderbelt');
 assert.deepEqual(restoreGame(structuredClone(s)),s);assert.equal(before.domains.planetaryHarvest,true);assert.equal(before.harvest,false);assert(before.nativeLossFraction<.8);assert.equal(s.ending,null);assert.equal(s.late.outcome,null);
 const initialStock=abyss.feedstock,initialBank=abyss.biomass,initialPopulation=before.population;
 assert.equal(act(s,'life-hunger-swarm-harvest',{siteId:'abyss',confirm:true}).ok,true);
 const last=s.hungerSwarm.jobs.at(-1);assert.equal(last.cost,40);assert.equal(initialBank-abyss.biomass,40);assert.equal(initialStock-abyss.feedstock,1800);assert.equal(last.processed,0);assert.equal(last.yielded,0);assert.equal(hungerPlanetaryOutcome(s).harvest,false);assert.deepEqual(restoreGame(structuredClone(s)),s);
 const nativeStep=()=>{if(s.event){assert(['identity_name','community-hunt','encounter'].includes(s.event.id),`Unexpected decision ${s.event.id}`);assert.equal(act(s,'choice',{id:s.event.id==='identity_name'?'wait':'withdraw'}).ok,true);}if(s.lifeStory?.pending)assert.equal(act(s,'life-story-defer').ok,true);if(s.paused)assert.equal(act(s,'pause').ok,true);step(s,.25);};
 const workAt=s.elapsed;while(last.status!=='complete'&&s.elapsed-workAt<150){assert.equal(s.ending,null);nativeStep();}
 assert.equal(last.status,'complete',last.reason);assert.equal(last.processed,1800);assert.equal(last.yielded,1530);assert.equal(last.stock,last.processed);assert.equal(last.lostStock,0);
 const after=hungerPlanetaryOutcome(s);assert.equal(after.harvest,true);assert(after.nativeLossFraction>=.8);assert(after.planetaryNativeLossFraction>=.8);assert.equal(after.population,initialPopulation);assert.equal(devouringCampaignProof(s,{},getView(s,{includePlanning:false})).planetaryQualified,true);assert.deepEqual(restoreGame(structuredClone(s)),s);
 s.selectedSite=home.id;const bank=home.biomass,paidAt=s.elapsed,action=act(s,'finale',{id:'separate'});assert.equal(action.ok,true,action.message);assert.equal(bank-home.biomass,900);const finale=s.projects.find(p=>p.kind==='finale');assert.equal(finale.duration,180);assert.equal(finale.progress,0);
 while(!s.experienceFinales?.resolution?.pendingEnding&&!s.ending&&s.elapsed-paidAt<240)nativeStep();
 assert.equal(s.elapsed-paidAt,180);assert.equal(s.late.outcome?.resolution,'separate');assert.deepEqual(s.late.outcome.configurations,['host']);
 assert.equal(act(s,'life-finale-keep-ending').ok,true);assert.equal(s.ending?.kind,'inheritance');assert.match(s.ending.body,/A world remade by hunger/);assert.match(s.ending.body,/Scale of the devouring inheritance: planetary/);assert.match(s.ending.body,/Surviving residents remain explicitly counted/);assert.match(s.ending.body,/independent future/);assert.deepEqual(restoreGame(structuredClone(s)),s);
});
