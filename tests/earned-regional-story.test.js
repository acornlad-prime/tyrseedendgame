// Bounded continuation from the committed genuine cooperation run. No prepared
// resources, rights, population, discoveries, vessels or correspondence.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {restoreGame,getView,act,step} from '../src/engine.js';

test('earned marine arrival opens a harbor conversation without a later fleet or conquest',()=>{
 const envelope=JSON.parse(gunzipSync(Buffer.from(readFileSync(new URL('../docs/qa/fresh-cooperation/completed-checkpoint.json.gz.b64',import.meta.url),'utf8'),'base64'))),s=restoreGame(envelope.state);
 assert.equal(s.elapsed,envelope.state.elapsed);assert.deepEqual(s.sites,envelope.state.sites);assert(s.fleet.vessels.every(v=>!v.body.built));
 const passage=s.hungerMarine.passages.find(p=>p.targetId==='coast');assert.equal(passage.status,'used');assert(passage.initialFuel>0);
 // Let only the ordinary correspondence cadence pass; do not replay the campaign.
 step(s,Math.max(.25,s.livingEarthStory.nextAt-s.elapsed));assert(s.livingEarthStory.arrivals.some(a=>a.sceneId==='le-patagonia-01'));
 assert.equal(act(s,'living-earth-story-open',{id:'le-patagonia-01'}).ok,true);
 const view=getView(s,{includePlanning:false}),pending=view.livingEarthStory.pending;assert.equal(pending.id,'le-patagonia-01');assert.match(pending.body,/Inés Alarcón/);assert.doesNotMatch(pending.body,/no identified reply|moving flank|before coming closer/);
 assert.equal(pending.choices.find(c=>c.id==='pilot').options.length,0,'no built vessel means no fabricated freight option');assert.equal(pending.choices.find(c=>c.id==='protect').disabledReason,'');assert.equal(view.livingEarthStory.campaigns.some(c=>c.id.startsWith('le-path-')),false);
 const before={sites:structuredClone(s.sites),stats:structuredClone(s.stats),trust:s.trust,agreements:structuredClone(s.governance.agreements),marine:structuredClone(s.hungerMarine),fleet:structuredClone(s.fleet),observers:structuredClone(s.earthObservers)};
 assert.equal(act(s,'living-earth-story-choice',{id:'protect'}).ok,true);
 assert.deepEqual({sites:s.sites,stats:s.stats,trust:s.trust,agreements:s.governance.agreements,marine:s.hungerMarine,fleet:s.fleet,observers:s.earthObservers},before,'the choice only records its own binding restriction');
 assert(s.livingEarthStory.promises.some(p=>p.sceneId==='le-patagonia-01'&&p.type==='protect-residents'&&p.siteId==='coast'&&p.status==='active'));
 assert.match(act(s,'life-incorporation-feed',{siteId:'coast',count:1,confirm:true}).message,/protective promise/);
 const census=s.sites.map(t=>[t.id,t.population]);assert.equal(s.sites.find(t=>t.id==='uplands').population,0);
 assert.equal(act(s,'earth-observer-disclose',{observerId:'mateo-vera',siteId:'hollow',capabilityId:'cortex'}).ok,true);assert.equal(s.earthObservers.people.find(p=>p.id==='mateo-vera').siteId,'coast');assert.deepEqual(s.sites.map(t=>[t.id,t.population]),census,'the harbor office identifies an existing adult rather than adding population');
 assert.deepEqual(restoreGame(structuredClone(s)),s,'the exact earned continuation reloads normally');
});
