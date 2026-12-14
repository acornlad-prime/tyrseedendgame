/** Read-only evidence audit. Never advances or reconstructs a campaign. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {sha256} from './cleanup-progression-v070.mjs';
export function verifySourceOutcome(initial,completed){
 assert.equal(completed.length,initial.length);let consumed=0,stock=0;
 for(const before of initial){const after=completed.find(x=>x.siteId===before.siteId);assert(after,'Missing exact selected source');assert.equal(after.stockKg,0,'Recorded source must actually be exhausted, not merely inaccessible or preserved');assert.equal(after.executableStockKg,0);for(const key of ['population','captured','displaced'])assert.equal(after[key],0,`Unresolved ${key}`);const expected=before.population+before.captured+before.displaced;assert.equal(after.consumed-before.consumed,expected,'Expected people must be actually processed, not transferred or credited by another outcome');consumed+=expected;stock+=before.stockKg;}
 return {selectedSources:initial.length,actualConsumedPeople:consumed,actualExhaustedSourceKg:stock};
}
export function verifyCleanupEvidence(directory){
 const read=name=>readFileSync(join(directory,name)),result=JSON.parse(read('result.json')),events=read('trace.jsonl').toString().trim().split('\n').map(JSON.parse),completion=events.find(x=>x.kind==='sources-complete');assert(result.completed&&!result.rightCensored&&!result.error);assert(completion,'An actual completed source trace is required');assert.equal(completion.nativeSeconds,result.sourcesCompleteAtNativeSeconds);
 assert.equal(sha256(read('executed-runner.mjs')),result.instrumentSha256);assert.equal(sha256(read('input-manifest.json')),result.manifestSha256);assert.deepEqual(result.assistance,[]);assert(result.validation.exactRestore&&result.validation.roundtrip&&result.validation.materialConserved);
 const primary=verifySourceOutcome(result.initial.sources,completion.snapshot.sources);assert.deepEqual(verifySourceOutcome(result.initial.sources,result.terminal.sources),primary);
 const initial=JSON.parse(gunzipSync(read('initial.json.gz'))),terminal=JSON.parse(gunzipSync(read('terminal.json.gz')));assert.equal(terminal.elapsed-initial.elapsed,result.nativeSeconds);assert.equal(result.steps*.25,result.nativeSeconds);
 for(const x of result.terminal.sources){const site=terminal.sites.find(s=>s.id===x.siteId),account=terminal.planetaryTheaters.namedSites[x.siteId];assert.equal(site.feedstock,x.stockKg);assert.equal(site.population,x.population);assert.equal(account.captured,x.captured);assert.equal(account.displaced,x.displaced);assert.equal(account.consumed,x.consumed);}
 return {kind:'cleanup-progression-outcome-audit-v070',passed:true,scenario:result.scenario,strategy:result.strategy,inputSha256:result.entry.sha256,sourceSha256:result.sourceIdentity.sha256,instrumentSha256:result.instrumentSha256,...primary,sourcesCompleteAtNativeSeconds:completion.nativeSeconds,trackedPendingJourneysSettledAtNativeSeconds:result.settledAtNativeSeconds,remainingStationedGarrisons:result.terminal.sources.filter(x=>x.garrison?.reservationId&&x.garrison.arrived&&x.garrison.returnAt===null).map(x=>({siteId:x.siteId,...x.garrison})),artifacts:['result.json','trace.jsonl','initial.json.gz','terminal.json.gz','executed-runner.mjs','input-manifest.json'].map(path=>({path,sha256:sha256(read(path)),bytes:read(path).length})),scope:'Recorded stock is zero and actual consumed gain equals every initial selected person at both the source-completion trace and the retained terminal. No credit for preserved/inaccessible matter, transfer, ending flags or command admission.'};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(verifyCleanupEvidence(process.argv[2]),null,2));
