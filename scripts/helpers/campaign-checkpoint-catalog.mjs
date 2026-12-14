import {validateInterlockingCheckpointCompatibility} from './interlocking-checkpoint-compatibility.mjs';
/** Immutable regression inputs; compatibility is exact native restore, not a global code hash. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {restoreGame,SAVE_VERSION} from '../../src/engine.js';
export const CATALOG_ROOT=fileURLToPath(new URL('../../',import.meta.url));
export const CATALOG_PATH='tests/fixtures/campaign-checkpoints/catalog.json';
export const checkpointHash=value=>createHash('sha256').update(typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value)).digest('hex');
export function readCampaignCatalog({root=CATALOG_ROOT}={}) {
 const catalog=JSON.parse(readFileSync(resolve(root,CATALOG_PATH),'utf8'));
 assert.equal(catalog.format,1,'Unsupported campaign catalog');
 assert(catalog.saveVersion===SAVE_VERSION||[32,33,34].includes(catalog.saveVersion)&&SAVE_VERSION===35||[32,33].includes(catalog.saveVersion)&&SAVE_VERSION===34||catalog.saveVersion===32&&SAVE_VERSION===33,'Catalog save schema changed; explicitly migrate selected inputs');
 assert.equal(new Set(catalog.checkpoints.map(c=>c.id)).size,catalog.checkpoints.length,'Duplicate checkpoint');
 for(const c of catalog.checkpoints){
  assert(catalog.sources[c.sourceId],`Missing checkpoint source ${c.sourceId}`);
  assert(['earned','assisted','authored','earned-derived'].includes(c.provenance.kind),'Unknown provenance classification');
  assert.match(c.provenance.originalSourceSha256,/^[a-f0-9]{64}$/,'Original source hash required');
  assert.match(c.provenance.originalStateSha256,/^[a-f0-9]{64}$/,'Original state hash required');
  assert(Array.isArray(c.provenance.migrations),'Migration history required');
  let migratedHash=c.provenance.originalStateSha256;
  for(const migration of c.provenance.migrations){
   assert(migration.method&&migration.sourceSha256,'Migration method/source required');
   if(migration.change){assert.equal(migration.change.before,migratedHash,'Broken checkpoint migration chain');migratedHash=migration.change.after;}
  }
  assert.equal(migratedHash,c.stateSha256,'Checkpoint migration chain does not reach adopted state');
 }
 assert.equal(new Set(catalog.scenarios.map(s=>s.id)).size,catalog.scenarios.length,'Duplicate scenario');
 for(const s of catalog.scenarios)assert(catalog.checkpoints.some(c=>c.id===s.checkpointId),`Unknown checkpoint for ${s.id}`);
 return catalog;
}
export function loadCampaignCheckpoint(id,{root=CATALOG_ROOT,catalog=readCampaignCatalog({root})}={}) {
 const checkpoint=catalog.checkpoints.find(c=>c.id===id);assert(checkpoint,`Unknown campaign checkpoint: ${id}`);
 const source=catalog.sources[checkpoint.sourceId];const bytes=readFileSync(resolve(root,source.path));
 assert.equal(checkpointHash(bytes),source.archiveSha256,'Campaign checkpoint archive checksum mismatch');
 let state;
 if(source.kind==='ui-bundle') {
  const bundle=JSON.parse(gunzipSync(Buffer.from(bytes.toString('utf8'),'base64')));
  assert.equal(checkpointHash(bundle),source.bundleSha256,'Campaign bundle checksum mismatch');
  assert(bundle.fixtures[checkpoint.fixtureId],'Missing selected fixture');state=bundle.fixtures[checkpoint.fixtureId].state;
 } else {assert.equal(source.kind,'state-json','Unsupported checkpoint source');state=JSON.parse(bytes);}
 assert.equal(checkpointHash(state),checkpoint.stateSha256,'Campaign state checksum mismatch');
 assert(state.version===SAVE_VERSION||[32,33,34].includes(state.version)&&SAVE_VERSION===35||[32,33].includes(state.version)&&SAVE_VERSION===34||state.version===32&&SAVE_VERSION===33,'Checkpoint schema changed; no implicit migration');
 const restored=restoreGame(structuredClone(state));
 const addedOwners=validateInterlockingCheckpointCompatibility(state,restored);
 const provenance=structuredClone(checkpoint.provenance);
 if(addedOwners.length){
  const sourceSha256=checkpointHash(readFileSync(resolve(root,'scripts/helpers/interlocking-checkpoint-compatibility.mjs')));
  provenance.migrations.push({method:'Explicit schema32/33/34-to35 compatibility: neutral owners, empty custody where absent, and frozen legacy continental job terms; immutable source bytes preserved',sourceSha256,owners:addedOwners,change:{before:checkpoint.stateSha256,after:checkpointHash(restored)}});
 }
 return {state:restored,provenance,checkpoint:structuredClone(checkpoint)};
}
export const campaignScenarios=options=>readCampaignCatalog(options).scenarios;
export function selectCampaignScenarios(changedPaths,{root=CATALOG_ROOT,catalog=readCampaignCatalog({root}),manifest=JSON.parse(readFileSync(resolve(root,'tests/fixtures/campaign-checkpoints/maintenance.json'),'utf8'))}={}) {
 assert.equal(manifest.format,1,'Unsupported maintenance manifest');const ids=new Set(),focusedTests=new Set(),unmapped=[],exemptions=[];
 for(const path of [...new Set(changedPaths)]) {
  if(!path.startsWith('src/'))continue;
  const entry=manifest.modules[path];
  if(!entry){unmapped.push(path);continue;}
  for(const test of entry.focusedTests||[]){assert(typeof test==='string'&&test.startsWith('tests/')&&test.endsWith('.test.js'),`Invalid focused test: ${path}`);focusedTests.add(test);}
  if(entry.exemption){assert(entry.exemption.reason?.length>=20&&entry.exemption.test,`Incomplete exemption: ${path}`);exemptions.push({path,...entry.exemption});continue;}
  assert(entry.scenarios?.length,`Empty scenario mapping: ${path}`);
  for(const id of entry.scenarios){assert(catalog.scenarios.some(s=>s.id===id),`Unknown mapped scenario ${id}`);ids.add(id);}
 }
 return {scenarios:catalog.scenarios.filter(s=>ids.has(s.id)),unmapped,exemptions,focusedTests:[...focusedTests]};
}
