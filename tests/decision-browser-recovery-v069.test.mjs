import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {restoreGame,getView} from '../src/engine.js';
import {planetaryInvasionPanel} from '../src/planetary-invasion-ui.js';
import {paidArteryNavigationV069} from '../scripts/helpers/decision-browser-cases-v069.mjs';
import {assertDecisionBrowserInputV069} from '../scripts/verify-decision-pass-v069.mjs';
const inputs=JSON.parse(readFileSync('docs/qa/decision-pass-v069/browser-inputs.json')).fixtures;
test('paid artery exists only after its existing manual-front disclosure renders',()=>{
 const f=inputs['paid-state'],s=restoreGame(JSON.parse(readFileSync(f.path))),before=JSON.stringify(s),v=getView(s).planetaryInvasion;
 const navigation=paidArteryNavigationV069(f),key=`manual-front-${f.theaterId}`,target=`id="invasion-artery-${f.arteryId}"`;
 assert.equal(navigation.disclosure,`[data-key="${key}"]`);assert.equal(navigation.target,`[${target}]`);
 const collapsed=planetaryInvasionPanel(v,{selectedId:f.theaterId,expanded:new Set(['awakening-stage-cortex'])});
 assert(collapsed.includes(`data-key="${key}"`));assert(!collapsed.includes(target));
 const expanded=planetaryInvasionPanel(v,{selectedId:f.theaterId,expanded:new Set(['awakening-stage-cortex',key])});
 assert(expanded.includes(target));assert.equal(JSON.stringify(s),before);
});
test('import oracle accepts only the exact first-organs lesson receipt and no other state change',()=>{
 const raw=JSON.parse(readFileSync(inputs.early.path)),actual=JSON.parse(JSON.stringify(restoreGame(structuredClone(raw))));
 actual.openingGuidance.seen=['first-organs'];assert.doesNotThrow(()=>assertDecisionBrowserInputV069('early',structuredClone(raw),actual));
 for(const mutate of [s=>{s.openingGuidance.seen=[];},s=>{s.openingGuidance.seen.push('awakening');},s=>{s.elapsed+=.25;},s=>{s.sites[0].biomass+=1;}]){const changed=structuredClone(actual);mutate(changed);assert.throws(()=>assertDecisionBrowserInputV069('early',structuredClone(raw),changed));}
 const other=JSON.parse(readFileSync(inputs.continental.path));assert.throws(()=>assertDecisionBrowserInputV069('continental',structuredClone(other),{...other,elapsed:other.elapsed+.25}));
});

test('supplemental nursery fixtures distinguish reconstruction from exact captured terminal',()=>{
 const manifest=JSON.parse(readFileSync('docs/qa/decision-pass-v069/browser-inputs.json')),receipt=JSON.parse(readFileSync('docs/qa/decision-pass-v069/visual-fixture-preparation.json'));
 assert.equal(receipt.simulationSteps,0);assert.equal(receipt.browserCommands,0);assert.equal(receipt.nativeCommandsForDeclaredReconstruction,1);
 const paid=manifest.fixtures['departure-paid-visual'],held=manifest.fixtures['departure-held-visual'];
 assert.equal(paid.provenance.kind,'declared-native-reconstruction-of-witnessed-command');assert.equal(paid.preparation[0].originalPaidStateArtifactExists,false);assert(paid.preparation[0].matchedOriginalScreenFacts.length>=3);
 assert.equal(held.provenance.kind,'exact-retained-browser-terminal-copy');assert.deepEqual(readFileSync(held.path),readFileSync(held.provenance.sourcePath));
 assert.equal(JSON.parse(readFileSync(paid.path)).elapsed,JSON.parse(readFileSync(held.path)).elapsed);
});
