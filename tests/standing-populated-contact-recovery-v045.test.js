import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {restoreGame,step} from '../src/engine.js';
import {planetaryNamedGarrison} from '../src/planetary-metabolism.js';
const raw=JSON.parse(gunzipSync(Buffer.from(fs.readFileSync(new URL('./fixtures/planetary-mind-v045/earned-world-harvest-replacement-guard-v1.json.gz.b64',import.meta.url),'utf8'),'base64')));
test('standing harvest funds known populated reconquest and its travelling guard without inventing control or casualties',()=>{
 const s=restoreGame(structuredClone(raw)),site=s.sites.find(x=>x.id==='caldera'),beforePopulation=site.population,body=s.planetaryMetabolism.nodes.af_east_south,beforeFuel=body.fuelKg;
 assert(beforePopulation>0);assert.equal(s.planetaryTheaters.namedSites.caldera.controlled,false);
 step(s,11);
 const granary=s.planetaryWar.assaults.find(x=>x.strongholdSiteId==='granary'&&x.startedAt>=raw.elapsed);assert(granary,'The same standing order must honor the canonical population-scaled mass requirement');assert(granary.initialMassKg>=s.sites.find(x=>x.id==='granary').population*.2);
 const ice=s.planetaryWar.assaults.find(x=>x.strongholdSiteId==='icevault'&&x.startedAt>=raw.elapsed);assert(ice,'Other authored human factions use the same canonical recovery');
 const attack=s.planetaryWar.assaults.find(x=>x.strongholdSiteId==='caldera'&&x.startedAt>=raw.elapsed);
 assert(attack,'Actual standing order must buy a native territorial approach');
 const g=planetaryNamedGarrison(s,'caldera');assert(g.reservationId);assert.equal(g.arrived,false);assert(g.defenseKg>0);assert.equal(s.planetaryTheaters.namedSites.caldera.controlled,false);assert.equal(site.population,beforePopulation);assert(body.fuelKg<beforeFuel);
 assert.deepEqual(restoreGame(structuredClone(s)),s);
});
