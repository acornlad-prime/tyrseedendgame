import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {createHash} from 'node:crypto';
import {restoreGame,step} from '../src/engine.js';
import {restorePlanetaryNeuralHarvest,planetaryNeuralHarvestProof} from '../src/planetary-neural-harvest.js';

test('earned retained brood restores its unchanged split-loss arithmetic without permitting excess work',()=>{
 // Exact unassisted checkpoint after paid retention and public withdrawal, not
 // an authored cohort or repaired save. Its original diagnostic stays intact.
 const bytes=zlib.gunzipSync(Buffer.from(fs.readFileSync(new URL('./fixtures/planetary-mind-v045/earned-retained-half-billion-developing-v1.json.gz.b64',import.meta.url),'utf8'),'base64'));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'d3f58cae7d4438fded896644f5d1fa691fc4d38734512a8f98d41acef780378c');
 const s=JSON.parse(bytes),before=JSON.stringify(s),r=s.planetaryNeuralHarvest.nodes.as_south,b=r.broods[0];
 assert.equal(s.elapsed,23673);assert.equal(b.id,'neural-brood-26');
 assert.equal(b.workKg-2*b.kg,0.0000152587890625,'Separate tissue subtraction and work multiplication differ by four ULPs.');
 assert.equal(r.maturationWorkKg-2*r.inputKg,0.00000762939453125,'Accumulated paid work differs by two ULPs.');
 assert.equal(planetaryNeuralHarvestProof(s).historicalIdentityEndedPeople,499547131);
 assert.equal(s.planetaryTheaters.namedSites.granary.incorporated,248488131);
 assert.equal(s.planetaryTheaters.namedSites.granary.captured,0);
 assert.deepEqual(restoreGame(structuredClone(s)),s);
 assert.equal(JSON.stringify(s),before,'Restoration must not normalize authoritative earned fields.');
 for(const [label,mutate]of [
  ['one gram of extra brood work',x=>x.planetaryNeuralHarvest.nodes.as_south.broods[0].workKg+=.001],
  ['one gram of extra paid work',x=>x.planetaryNeuralHarvest.nodes.as_south.maturationWorkKg+=.001],
  ['one invented custody outcome',x=>x.planetaryTheaters.namedSites.granary.incorporated++],
  ['one erased kilogram of lost tissue',x=>x.planetaryNeuralHarvest.nodes.as_south.lostKg-=1],
 ]){const invalid=structuredClone(s);mutate(invalid);assert.throws(()=>restorePlanetaryNeuralHarvest(invalid.planetaryNeuralHarvest,invalid),/Invalid planetary neural harvest/,label);}
 // A single ordinary native microstep, not a campaign replay or a new earned
 // continuation. It must retain loss history and the same identity outcomes.
 const next=restoreGame(structuredClone(s));step(next,.25);
 assert.equal(next.elapsed,s.elapsed+.25);assert.equal(planetaryNeuralHarvestProof(next).historicalIdentityEndedPeople,499547131);
 assert.ok(next.planetaryNeuralHarvest.nodes.as_south.lostKg>=r.lostKg);
 assert.deepEqual(restoreGame(structuredClone(next)),next);
});
