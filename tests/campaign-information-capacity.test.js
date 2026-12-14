/** A20/A22 immutable authored-native acceptance boundaries, not earned play or
 * pacing. The release-ui-v1 archive and each fixture are checksum-verified;
 * current neutral-owner compatibility is explicit. No source fixture is edited,
 * no resources/population/consent/construction/travel are granted after load.
 * All subsequent state changes use public engine actions and .25-second steps. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {act,getView,step,restoreGame} from '../src/engine.js';
import {planetaryScaleWorkCapacity} from '../src/planetary-scale.js';
import {restoreReleaseUiFixtureState} from '../scripts/helpers/release-ui-fixture-store.mjs';
const sha=x=>createHash('sha256').update(typeof x==='string'||Buffer.isBuffer(x)?x:JSON.stringify(x)).digest('hex');
const dir='tests/fixtures/release-ui-v1',manifest=JSON.parse(readFileSync(`${dir}/manifest.json`)),encoded=readFileSync(`${dir}/snapshots.json.gz.b64`,'utf8');
assert.equal(sha(encoded),manifest.archiveSha256);const bundle=JSON.parse(gunzipSync(Buffer.from(encoded,'base64')));assert.equal(sha(bundle),manifest.bundleSha256);
const plain=s=>JSON.parse(JSON.stringify(s)),exact=s=>assert.deepEqual(restoreGame(plain(s)),plain(s));
const load=id=>{const f=bundle.fixtures[id];assert.equal(sha(f),manifest.fixtures[id]);assert.equal(manifest.provenance.fixtureOrigins[id],'authored-native-prepared');const {state}=restoreReleaseUiFixtureState(f,id);exact(state);return state;};
const command=(s,a,p)=>{const r=act(s,a,p);assert.ok(r.ok,`${a}: ${r.message||r.reason}`);return r;};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} != ${b}`);
function advance(s,n=1){if(s.paused)command(s,'pause');for(let i=0;i<n;i++){assert.equal(s.event,null,'Stop at an unhandled direct decision');assert.equal(s.lifeStory.pending,null);step(s,.25);}}
const siteView=(s,id)=>getView(s,{includePlanning:false}).mindContinuity.sites.find(t=>t.id===id);

test('A20 public report-channel isolation and reunion preserve dated observations and unknown geography',()=>{
 const s=load('pressureRegional');
 // This prepared boundary reaches the native one-choice echo on its first tick.
 // Answer it publicly; do not clear a dialog or fabricate its historical flags.
 advance(s);assert.equal(s.event?.id,'echo');command(s,'choice',{id:'listen'});if(!s.paused)command(s,'pause');
 const witnessed=siteView(s,'reservoir');assert.equal(witnessed.information.current,true);assert.equal(witnessed.information.source.siteId,'city');
 const report=structuredClone(s.mindContinuity.reports.find(r=>r.siteId==='reservoir'));assert.ok(report);assert.equal(report.observedAt,s.elapsed);
 // Both real listeners can see this same basin. Pay to quiet each before
 // separating the gateway; reconnection must not manufacture a new observation.
 for(const id of ['ridge','city']){const t=s.sites.find(t=>t.id===id),before=t.biomass;command(s,'body-sleep',{siteId:id,organId:'senses',amount:1});assert.ok(t.biomass<before);}
 command(s,'mind-isolate',{siteId:'city'});const body=s.mindContinuity.bodies.find(b=>b.siteId==='city');assert.equal(body.mode,'isolated');
 const centralBodyReport=structuredClone(s.mindContinuity.reports.find(r=>r.siteId==='city'));
 assert.equal(act(s,'build',{siteId:'city',id:'collector'}).ok,false,'No central purchase can cross an isolated report channel');
 exact(s);advance(s,40);assert.equal(s.elapsed-report.observedAt,10);if(!s.paused)command(s,'pause');
 const localBodyReport=body.localReports.find(r=>r.siteId==='city');assert.ok(localBodyReport.observedAt>centralBodyReport.observedAt,'Local paid body activity is recorded prospectively');
 const externalBodyReport=s.mindContinuity.reports.find(r=>r.siteId==='city');
 assert.equal(externalBodyReport.source.id,'senses:quarry','The neighboring connected listener can still witness exterior facts');assert.equal(externalBodyReport.source.kind,'local');assert.equal(externalBodyReport.facts.biomass,null);assert.equal(externalBodyReport.facts.reserve,null);assert.equal(externalBodyReport.facts.organs,null,'Exterior observation cannot read the isolated body’s private anatomy or reserve');
 const dated=siteView(s,'reservoir');assert.equal(dated.information.status,'dated');assert.equal(dated.information.current,false);assert.equal(dated.information.observedAt,report.observedAt);assert.equal(dated.information.age,10);
 assert.equal(siteView(s,'uplands'),undefined,'Unknown front geography is not disclosed by nearby activity');exact(s);
 command(s,'mind-reunite',{siteId:'city'});assert.equal(body.mode,'central');
 const reunited=s.mindContinuity.reports.find(r=>r.siteId==='city');assert.ok(reunited.observedAt>centralBodyReport.observedAt);assert.equal(reunited.receivedAt,s.elapsed,'Only the actually reconnected body can supply fresh local facts');
 assert.deepEqual(s.mindContinuity.reports.find(r=>r.siteId==='reservoir'),report,'An old witnessed report retains its original observedAt and receivedAt after reunion');
 const after=siteView(s,'reservoir');assert.equal(after.information.current,false);assert.equal(after.information.observedAt,report.observedAt);assert.equal(after.biomass,null);assert.equal(after.organs,null);assert.equal(siteView(s,'uplands'),undefined);exact(s);
 assert.equal(sha(bundle.fixtures.pressureRegional),manifest.fixtures.pressureRegional,'Immutable source is unchanged');
});

test('A22 paid tissue, unfinished hulls and freight share finite work and artery claims across priority changes',()=>{
 const s=load('planetaryMigrationOrder'),region='site:granary',destination='domain:asia';
 const cultivation=s.planetaryScale.districts.find(d=>d.id==='district-1'),industry=s.planetaryScale.districts.find(d=>d.id==='district-19'),receiver=s.planetaryScale.districts.find(d=>d.id==='district-23'),link=s.planetaryScale.links[0];
 const paidBefore=cultivation.biomass;command(s,'planetary-scale-adapt',{districtId:cultivation.id,areaKm2:100});close(paidBefore-cultivation.biomass,5000000);assert.equal(cultivation.adaptationCapitalKg,0);assert.equal(cultivation.adaptationStockKg,5000000);
 const hullBank=cultivation.biomass;command(s,'regional-fleet-build',{regionId:region,count:2});const hull=s.regionalTransport.batches.at(-1);close(hullBank-cultivation.biomass,40000);assert.equal(hull.workRemainingKg,40000);
 command(s,'planetary-scale-grow',{districtId:industry.id,targetAreaKm2:11});command(s,'planetary-scale-grow',{districtId:receiver.id,targetAreaKm2:1100});
 command(s,'regional-order',{batchId:s.regionalTransport.batches[0].id,fromId:region,toId:destination,kind:'deliver',amount:10000000,reserveKg:1000});const freight=s.regionalTransport.orders.at(-1);assert.equal(freight.delivered,0);exact(s);
 function one(){
  const before={adapt:cultivation.adaptationCapitalKg,hull:hull.workRemainingKg,industry:industry.capitalKg,receiver:receiver.capitalKg,loading:freight.loading?.progressKg||0,imports:receiver.importedKg};advance(s);
  const work=cultivation.adaptationCapitalKg-before.adapt+before.hull-hull.workRemainingKg,capacity=planetaryScaleWorkCapacity(s,region)*.25,transport=s.planetaryScale.transportClaims[link.id]||0;
  close(work,s.planetaryScale.workClaims[region]);assert.ok(work<=capacity+1e-6,'Adaptation and hull construction cannot each take the full shared industrial work');
  assert.ok(transport<=link.capacityKgPerSecond*link.health*.25+1e-6,'Tissue supplies and freight cannot exceed their actual shared artery');
  assert.ok(industry.capitalKg>before.industry);assert.ok(receiver.capitalKg>before.receiver,'Growth is actual funded tissue, not a changed target alone');
  assert.equal(freight.status,'loading');assert.equal(freight.delivered,0);assert.equal(s.regionalTransport.voyages.length,0,'Partial loading does not teleport material or invent a completed voyage');
  assert.ok(freight.loading.progressKg>before.loading);exact(s);return {before,work,capacity,transport,loaded:freight.loading.progressKg-before.loading,imported:receiver.importedKg-before.imports};
 }
 const first=one();assert.ok(cultivation.adaptationCapitalKg>0);assert.equal(hull.workRemainingKg,40000);close(first.work,first.capacity);
 const held=plain({cultivation,hull,freight});command(s,'planetary-scale-work-priority',{regionId:region,priority:'fleet-first'});assert.deepEqual(plain({cultivation,hull,freight}),held,'Priority changes neither capital nor completed work');
 const second=one();close(cultivation.adaptationCapitalKg,held.cultivation.adaptationCapitalKg);assert.ok(hull.workRemainingKg<held.hull.workRemainingKg);close(second.work,second.capacity);
 const competing=one();assert.ok(competing.imported>0,'Native remote tissue actually draws supply over the same artery while freight loads');assert.ok(competing.loaded<competing.transport);close(competing.loaded+competing.imported,competing.transport);
 const beforePriority=plain({cultivation,hull,freight});command(s,'planetary-scale-work-priority',{regionId:region,priority:'adaptation-first'});assert.deepEqual(plain({cultivation,hull,freight}),beforePriority);one();assert.ok(cultivation.adaptationCapitalKg>beforePriority.cultivation.adaptationCapitalKg);close(hull.workRemainingKg,beforePriority.hull.workRemainingKg);
 assert.ok(hull.workRemainingKg>0);assert.ok(cultivation.adaptationStockKg>0);assert.equal(s.regionalTransport.orders[0].delivered,0);exact(s);
 assert.equal(sha(bundle.fixtures.planetaryMigrationOrder),manifest.fixtures.planetaryMigrationOrder,'Immutable source is unchanged');
});
