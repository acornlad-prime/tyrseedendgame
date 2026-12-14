import test from 'node:test';
import assert from 'node:assert/strict';
import {finalSourceChanges,readAcceptedAmendment,ACCEPTED_RESULT_SHA} from '../scripts/verify-comprehension-final-v062.mjs';
const f=(path,sha256='a')=>({path,sha256,bytes:4});
const before=()=>[f('src/app.js'),f('src/body-workspace-ui.js'),f('src/planetary-frontier-ui.js'),f('src/planning-navigation.js'),f('src/engine.js')];
const after=()=>[f('src/app.js','b'),f('src/body-workspace-ui.js','b'),f('src/planetary-frontier-ui.js','b'),f('src/planning-navigation.js','b'),f('src/engine.js'),f('src/territory-status-ui.js')];
test('only exact final presentation edits and one helper addition are permitted',()=>assert.equal(finalSourceChanges(before(),after()).length,5));
test('engine, workers, CSS and arbitrary helpers cannot enter through final bridge',()=>{for(const path of ['src/engine.js','src/view-worker.js','src/styles.css','src/other.js']){const a=after();const row=a.find(x=>x.path===path);if(row)row.sha256='bad';else a.push(f(path));assert.throws(()=>finalSourceChanges(before(),a));}});
test('sealed accepted amendment keeps its own source and successful running timing',async()=>{const a=await readAcceptedAmendment();assert.equal(a.identity.resultSha256,ACCEPTED_RESULT_SHA);assert(a.report.passed);assert.equal(a.report.screens.length,28);assert.equal(a.report.runningProbe.probes[0].latencyMs,129.30000000001746);});

import {mapSourceChanges,readFinalTailProof,FINAL_TAIL_SHA} from '../scripts/verify-comprehension-final-v062.mjs';
test('map supplement accepts only its two presentation files',()=>{const a=[f('src/territory-status-ui.js'),f('src/visuals.js'),f('src/app.js')],b=[f('src/territory-status-ui.js','b'),f('src/visuals.js','b'),f('src/app.js')];assert.equal(mapSourceChanges(a,b).length,2);b[2].sha256='bad';assert.throws(()=>mapSourceChanges(a,b));});
test('accepted8d04 tail remains exact and distinct from last map supplement',async()=>{const r=await readFinalTailProof();assert.equal(r.identity.resultSha256,FINAL_TAIL_SHA);assert.equal(r.report.checks.length,7);assert.equal(r.report.screens.length,18);assert(r.report.passed);});

import {readFile} from 'node:fs/promises';
import {readMapProof,applyCaptionTransform,CAPTION_TRANSFORM,MAP_PROOF_ROOT} from '../scripts/verify-comprehension-final-v062.mjs';
test('prior map evidence retains original source and excludes superseded rate wording',async()=>{const r=await readMapProof();assert.equal(r.report.checks.length,4);assert.equal(r.report.screens.length,12);assert.match(r.identity.retainedScope,/EXCLUDED/);});
test('forecast scope bridge permits only byte-exact reviewed transforms',async()=>{const p=JSON.parse(await readFile(CAPTION_TRANSFORM));assert.equal(p.files.length,4);for(const f of p.files){const old=await readFile(MAP_PROOF_ROOT+'/source-before-captions/'+f.path.slice(4),'utf8');assert.equal(applyCaptionTransform(old,f),await readFile(f.path,'utf8'));assert.throws(()=>applyCaptionTransform(old+' ',f));const changed=structuredClone(f);changed.edits[0].after+='unreviewed';assert.throws(()=>applyCaptionTransform(old,changed));}});
