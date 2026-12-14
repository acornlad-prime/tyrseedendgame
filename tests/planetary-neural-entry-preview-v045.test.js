import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import zlib from 'node:zlib';import {createHash} from 'node:crypto';
import {restoreGame,act,quotePlanetaryInvasion} from '../src/engine.js';import {planetaryMetabolismSiteTheater} from '../src/planetary-metabolism.js';
const bytes=zlib.gunzipSync(Buffer.from(fs.readFileSync(new URL('./fixtures/planetary-invasion-v044/earned-pre-promotion-v1.json.gz.b64',import.meta.url),'utf8'),'base64'));
function fixture(){assert.equal(createHash('sha256').update(bytes).digest('hex'),'8145dbbd3da150c8ba3cda44e45cd6e07a5fedcaee28c1143c678afe882c44b3');const s=restoreGame(JSON.parse(bytes));assert.ok(act(s,'planetary-invasion-begin',{confirm:true}).ok);return s;}
// Ordinary public promotion and read-only quotes from an earned older-content
// lineage. These are integration boundaries, not a fresh v0.45 pacing route.
test('small earned field import fits actual central spare attention; large activation exposes strain',()=>{
 const s=fixture(),before=JSON.stringify(s),quotes=[];
 for(const id of ['hunger-domain-3','hunger-domain-10']){const j=s.hungerDomains.jobs.find(j=>j.id===id),p={jobId:id,theaterId:planetaryMetabolismSiteTheater(s,j.siteId,j.domainId),capitalKg:j.frontCapital,fuelKg:j.remoteFuel,profile:'balanced'},q=quotePlanetaryInvasion(s,'planetary-metabolism-import-front',p);assert.ok(q.ok,q.reason);assert.ok(q.attentionProjection);quotes.push({p,q});}
 assert.equal(JSON.stringify(s),before,'Preview does not mutate real matter, jobs or command state.');
 const small=quotes[0].q.attentionProjection,large=quotes[1].q.attentionProjection;
 assert.equal(small.suppliedProjection.projected.capacity,15);assert.ok(small.suppliedProjection.projected.demand<15);
 const expansion=large.activationOptions.find(x=>x.commitment==='expand').projection.projected;assert.ok(expansion.demand>1800);assert.ok(expansion.frontFactor<.2);assert.equal(expansion.capacity,15);
 const paid=act(s,'planetary-metabolism-import-front',quotes[0].p);assert.ok(paid.ok,paid.reason);assert.equal(s.planetaryMetabolism.nodes[quotes[0].p.theaterId].commitment,'hold');assert.equal(s.planetaryNeuralHarvest,null,'Import does not manufacture retained people.');assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
});
