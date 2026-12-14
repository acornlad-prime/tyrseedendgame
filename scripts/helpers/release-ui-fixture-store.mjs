/** Versioned, synthetic UI inputs. Construction provenance is never overwritten by revalidation. */
import assert from 'node:assert/strict';
import {validateInterlockingCheckpointCompatibility,LIVING_ORGANISM_NEUTRAL_OWNERS,OPENING_NEUTRAL_OWNERS,PREDATORY_NEUTRAL_OWNERS} from './interlocking-checkpoint-compatibility.mjs';
import {readFileSync,writeFileSync,readdirSync,mkdirSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {restoreGame,SAVE_VERSION,act} from '../../src/engine.js';
import {verifyHungerBrowserFixtures} from './hunger-browser-fixtures.mjs';
import {verifyNativeBrowserFixtures} from './native-browser-fixtures.mjs';
import {verifyEarthPressureBrowserFixtures} from './earth-pressure-browser-fixtures.mjs';
import {verifyCoexistenceBrowserFixtures} from './coexistence-browser-fixtures.mjs';
import {verifyContestedBrowserFixtures} from './contested-browser-fixtures.mjs';
import {migrationCensus,MIGRATION_GOAL} from './planetary-migration-fixtures.mjs';
import {planetaryScaleRegions} from '../../src/planetary-scale.js';
import {BROWSER_SCENARIOS} from './release-ui-fixture-construction.mjs';
export const FIXTURE_FORMAT=1;
export const ROOT=fileURLToPath(new URL('../../',import.meta.url));
export const FIXTURE_DIRECTORY=join(ROOT,'tests/fixtures/release-ui-v1');
export const sha256=value=>createHash('sha256').update(typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value)).digest('hex');
function files(directory){return readdirSync(directory,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name)).flatMap(entry=>entry.isDirectory()?files(join(directory,entry.name)):[join(directory,entry.name)]);}
// Include the runtime, builders, contract helpers and harness. No Git identity or
// timestamps in compatibility: cherry-picks remain valid; changed source does not.
export function sourceFingerprint(root=ROOT){
 const canonical=['docs/qa/fresh-cooperation/completed-checkpoint.json.gz.b64','docs/qa/fresh-cooperation/completed-report.json','tests/fixtures/published-v22-completed-life.json','tests/fixtures/earned-v23-stellar-opening.json.gz.b64'].map(path=>join(root,path)).filter(existsSync);
 const inputs=[...canonical,...files(join(root,'src')),...files(join(root,'scripts/helpers')),...files(join(root,'tests/helpers')),join(root,'scripts/hunger-browser-smoke.mjs')].sort();
 return sha256(inputs.map(path=>[relative(root,path),sha256(readFileSync(path))]));
}
const releaseVersion=()=>JSON.parse(readFileSync(join(ROOT,'package.json'),'utf8')).version;
/** Preserve source bytes and source checkpoint hashes; only absent, strictly
 * neutral expansion owners may be added to an in-memory UI input. */
export function restoreReleaseUiFixtureState(f,id='fixture'){
 const sourceStateSha256=sha256(f.state);
 if(f.checkpointSha256)assert.equal(sourceStateSha256,f.checkpointSha256,`${id}: source checkpoint hash`);
 const state=restoreGame(structuredClone(f.state)),owners=validateInterlockingCheckpointCompatibility(f.state,state);
 assert(owners.every(key=>Object.hasOwn(LIVING_ORGANISM_NEUTRAL_OWNERS,key)||Object.hasOwn(OPENING_NEUTRAL_OWNERS,key)||Object.hasOwn(PREDATORY_NEUTRAL_OWNERS,key)||['microbial-origin-1-to-2','hunger-domains-3-to-4'].includes(key)||([32,33,34].includes(f.state.version)&&[33,34,35].includes(state.version)&&['swarmRaids',`save-schema-${f.state.version}-to-${state.version}`].includes(key))),`${id}: unsupported absent owner outside the explicit living-organism/opening defaults`);
 return {state,compatibility:owners.length?{method:'Validated absent neutral owners and explicit schema32/33/34-to35 fail-closed migration; original bytes unchanged',owners:owners.filter(key=>Object.hasOwn(LIVING_ORGANISM_NEUTRAL_OWNERS,key)||Object.hasOwn(OPENING_NEUTRAL_OWNERS,key)||Object.hasOwn(PREDATORY_NEUTRAL_OWNERS,key)),...(owners.some(k=>k.startsWith('save-schema-'))?{schemaMigration:{from:f.state.version,to:state.version,neutralOwners:owners.includes('swarmRaids')?['swarmRaids']:[]}}:{}),...(owners.includes('microbial-origin-1-to-2')?{microbialOriginMigration:{from:1,to:2,method:'Exact grandfathered economy defaults; all original fields unchanged'}}:{}),...(owners.includes('hunger-domains-3-to-4')?{hungerDomainsMigration:{from:3,to:4,method:'Exact frozen legacy job balance profiles; all original paid fields unchanged'}}:{}),sourceStateSha256,restoredStateSha256:sha256(state)}:null};
}
function invariants(bundle){
 const neutralOwnerCompatibility={};
 assert.deepEqual(bundle.preflight.scenarios,BROWSER_SCENARIOS,'Scenario catalog changed; regenerate fixtures intentionally');
 assert(Object.keys(bundle.fixtures).length>0,'Empty fixture set');
 for(const [id,f] of Object.entries(bundle.fixtures)){
  assert(f.state.version===SAVE_VERSION||([32,33,34].includes(f.state.version)&&SAVE_VERSION===35)||([32,33].includes(f.state.version)&&SAVE_VERSION===34)||(f.state.version===32&&SAVE_VERSION===33),`${id}: obsolete save schema`);
  assert.equal(f.state.paused,true,`${id}: UI inputs must be paused`);
  assert.equal(f.state.event,null,`${id}: unanswered event`);
  assert.equal(f.state.lifeStory.pending,null,`${id}: unanswered story`);
  const restored=restoreReleaseUiFixtureState(f,id);
  f.state=restored.state;
  if(restored.compatibility)neutralOwnerCompatibility[id]=restored.compatibility;
 }
 if(Object.keys(neutralOwnerCompatibility).length)bundle.preflight={...bundle.preflight,neutralOwnerCompatibility};
 const verifiers={base:verifyHungerBrowserFixtures,native:verifyNativeBrowserFixtures,pressure:verifyEarthPressureBrowserFixtures,coexistence:verifyCoexistenceBrowserFixtures,contested:verifyContestedBrowserFixtures};
 for(const [group,verify] of Object.entries(verifiers)){
  assert(Array.isArray(bundle.groups[group])&&bundle.groups[group].length,`Missing fixture group ${group}`);
  verify(Object.fromEntries(bundle.groups[group].map(id=>{assert(bundle.fixtures[id],`Missing fixture ${id}`);return [id,bundle.fixtures[id]];})));
 }
 for(const [id,f]of Object.entries(bundle.fixtures)){
  if(!f.action||!(/^(repair|stellar|planetary|cooperation)/.test(id)))continue;
  const result=act(structuredClone(f.state),f.action,f.payload||{});
  assert.equal(result.ok,id!=='stellarProbation',`${id}: public action availability changed: ${result.message||result.reason}`);
 }
 const f=bundle.fixtures,order=migrationCensus(f.planetaryMigrationOrder.state),transit=migrationCensus(f.planetaryMigrationTransit.state),arrival=migrationCensus(f.planetaryMigrationArrival.state);
 assert.equal(transit.aboard,MIGRATION_GOAL);assert.equal(transit.arrived,0);
 assert.equal(arrival.arrived,MIGRATION_GOAL);assert.equal(arrival.aboard,0);
 for(const c of [transit,arrival])assert.equal(c.worldPopulation+c.aboard+c.deaths,order.worldPopulation,'Migration conserves actual people');
 const population=id=>planetaryScaleRegions(f[id].state).find(r=>r.id==='domain:asia').servedPopulation;
 assert(population('planetaryMature')>=99000000);assert(population('planetaryStarved')<1000000);assert(population('planetaryRecovered')>=90000000);
 return bundle;
}
export function validateEnvelope(manifest,bundle,{saveVersion=SAVE_VERSION}={}){
 assert.equal(manifest.format,FIXTURE_FORMAT,'Unsupported UI fixture format');
 assert.equal(manifest.kind,'prepared-native-ui','Never substitute user saves or playthrough evidence');
 assert(manifest.saveVersion===saveVersion||([32,33,34].includes(manifest.saveVersion)&&saveVersion===35)||([32,33].includes(manifest.saveVersion)&&saveVersion===34)||(manifest.saveVersion===32&&saveVersion===33),'UI fixture save version is stale; migrate explicitly');
 assert.equal(sha256(bundle),manifest.bundleSha256,'UI fixture bundle checksum mismatch');
 assert.deepEqual(Object.keys(bundle.fixtures).sort(),Object.keys(manifest.fixtures).sort(),'Fixture set mismatch');
 for(const [id,f]of Object.entries(bundle.fixtures))assert.equal(sha256(f),manifest.fixtures[id],`${id}: fixture metadata/state checksum mismatch`);
 return bundle;
}
function readBundle(directory,{migration=false}={}){
 assert(existsSync(join(directory,'manifest.json')),'Missing versioned UI fixtures: run npm run fixtures:ui:generate explicitly; the UI gate never rebuilds them');
 const manifest=JSON.parse(readFileSync(join(directory,'manifest.json'),'utf8'));
 const encoded=readFileSync(join(directory,'snapshots.json.gz.b64'),'utf8');
 assert.equal(sha256(encoded),manifest.archiveSha256,'UI fixture archive checksum mismatch');
 const bundle=JSON.parse(gunzipSync(Buffer.from(encoded,'base64')));
 return {manifest,bundle:validateEnvelope(manifest,bundle,migration?{saveVersion:manifest.saveVersion}:{})};
}
export function assertCompatibility(manifest,compatibility,{sourceSha256=sourceFingerprint(),release=releaseVersion()}={}){
 assert.equal(compatibility.bundleSha256,manifest.bundleSha256,'Compatibility belongs to a different fixture bundle');
 assert.equal(compatibility.saveVersion,SAVE_VERSION,'Compatibility save schema changed');
 assert.equal(compatibility.release,release,'Release changed: run npm run fixtures:ui:revalidate');
 assert.equal(compatibility.sourceSha256,sourceSha256,'UI fixture validation is stale: run npm run fixtures:ui:revalidate (no reconstruction), then commit compatibility.json');
}
export function loadReleaseUiFixtures({directory=FIXTURE_DIRECTORY}={}){
 const {manifest,bundle}=readBundle(directory);
 const compatibility=JSON.parse(readFileSync(join(directory,'compatibility.json'),'utf8'));
 assertCompatibility(manifest,compatibility);
 invariants(bundle);
 bundle.preflight={...bundle.preflight,release:releaseVersion(),fixtureBundle:{format:manifest.format,sha256:manifest.bundleSha256,construction:manifest.provenance,compatibility,loaded:true,constructed:false}};
 return bundle;
}
export function revalidateReleaseUiFixtures({directory=FIXTURE_DIRECTORY}={}){
 const {manifest,bundle}=readBundle(directory);invariants(bundle);
 const compatibility={bundleSha256:manifest.bundleSha256,saveVersion:SAVE_VERSION,release:releaseVersion(),sourceSha256:sourceFingerprint()};
 writeFileSync(join(directory,'compatibility.json'),JSON.stringify(compatibility,null,2)+'\n');
 return compatibility;
}
export function writeReleaseUiFixtures(bundle,{directory=FIXTURE_DIRECTORY,provenance={}}={}){
 invariants(bundle);mkdirSync(directory,{recursive:true});
 const encoded=gzipSync(JSON.stringify(bundle),{level:9}).toString('base64')+'\n';
 const manifest={format:FIXTURE_FORMAT,kind:'prepared-native-ui',saveVersion:SAVE_VERSION,bundleSha256:sha256(bundle),archiveSha256:sha256(encoded),provenance:{release:releaseVersion(),sourceCommit:execFileSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim(),sourceSha256:sourceFingerprint(),construction:'Explicit native prerequisite builders; prepared test states, not fresh campaign evidence.',canonicalInputs:{regional:{path:'docs/qa/fresh-cooperation/completed-checkpoint.json.gz.b64',sha256:sha256(readFileSync(join(ROOT,'docs/qa/fresh-cooperation/completed-checkpoint.json.gz.b64'))),kind:'derived-from-existing-canonical-regression-checkpoint'}},fixtureOrigins:Object.fromEntries(Object.keys(bundle.fixtures).map(id=>[id,id==='regional'?'existing-canonical-regression-derived':'authored-native-prepared'])),...provenance},fixtures:Object.fromEntries(Object.entries(bundle.fixtures).map(([id,f])=>[id,sha256(f)]))};
 writeFileSync(join(directory,'snapshots.json.gz.b64'),encoded);
 writeFileSync(join(directory,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 writeFileSync(join(directory,'compatibility.json'),JSON.stringify({bundleSha256:manifest.bundleSha256,saveVersion:SAVE_VERSION,release:releaseVersion(),sourceSha256:sourceFingerprint()},null,2)+'\n');return manifest;
}
export function compareReleaseUiConstruction(generated,{directory=FIXTURE_DIRECTORY}={}){
 const {bundle}=readBundle(directory);invariants(bundle);invariants(generated);
 // Release labels are descriptive; native snapshots and their metadata must be deterministic.
 assert.deepEqual(JSON.parse(JSON.stringify(generated.fixtures)),bundle.fixtures,'Native prerequisite construction differs from the committed snapshots');
 assert.deepEqual(Object.fromEntries(Object.entries(generated.groups).map(([k,v])=>[k,[...v].sort()])),Object.fromEntries(Object.entries(bundle.groups).map(([k,v])=>[k,[...v].sort()])));
 return {passed:true,fixtures:Object.keys(generated.fixtures).length};
}

/** Explicit native migration, never a loader fallback or substitute for construction. */
export function migrateReleaseUiFixtures({directory=FIXTURE_DIRECTORY}={}){
 const {manifest,bundle}=readBundle(directory,{migration:true});
 assert(Number.isInteger(manifest.saveVersion)&&manifest.saveVersion<=SAVE_VERSION,'Cannot migrate a future or invalid fixture schema');
 const changes={};
 for(const [id,f]of Object.entries(bundle.fixtures)){
  const before=sha256(f.state);f.state=restoreGame(structuredClone(f.state));
  const after=sha256(f.state);if(before!==after)changes[id]={before,after};
  if(f.checkpointSha256)f.checkpointSha256=after;
 }
 for(const [id,key]of [['cooperationSafeguard','safeguard'],['cooperationSeaInTransit','seaInTransit'],['cooperationSeaArrived','seaArrived']])bundle.preflight.humanCooperation.checkpoints[key].sha256=sha256(bundle.fixtures[id].state);
 bundle.preflight.saveVersion=SAVE_VERSION;
 // Validate before writing anything. Keep exact original bytes alongside the
 // migration, so an explicit normalization never erases construction evidence.
 invariants(bundle);
 const original=join(directory,'origins',manifest.bundleSha256);mkdirSync(original,{recursive:true});
 for(const name of ['manifest.json','snapshots.json.gz.b64']){
  const bytes=readFileSync(join(directory,name)),target=join(original,name);
  if(existsSync(target))assert.deepEqual(readFileSync(target),bytes,'Original fixture provenance is immutable');
  else writeFileSync(target,bytes);
 }
 const migration={fromBundleSha256:manifest.bundleSha256,fromSaveVersion:manifest.saveVersion,toSaveVersion:SAVE_VERSION,sourceSha256:sourceFingerprint(),method:'Native restoreGame normalization followed by full fixture invariants; no prerequisite construction',changes};
 return writeReleaseUiFixtures(bundle,{directory,provenance:{...manifest.provenance,migrations:[...(manifest.provenance.migrations||[]),migration]}});
}
