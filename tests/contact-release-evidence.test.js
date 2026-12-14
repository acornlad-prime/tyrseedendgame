import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {verifyContactBrowser,verifyContactResult} from '../scripts/verify-contact-browser.mjs';

const resultPath=new URL('../docs/qa/contact-browser-passed-result.json',import.meta.url);
const lock={sourceHead:'ff76a72b76448d7f0375facd18f5c63f1cc32d08',runId:39873761602,runAttempt:1};

test('locked contact publication verifies actual completed evidence without rerunning a browser or native continuation',async()=>{
 const result=await verifyContactBrowser();assert.equal(result.passed,true);assert.equal(result.browserChecksRun,false);assert.equal(result.nativeContinuationRun,false);assert.equal(result.sourceRun,39873761602);assert.equal(result.newSegments,4);assert.equal(result.accessibilityAudits,13);assert.equal(result.reviewedScreenshots,14);assert.equal(result.restoredImmutableCheckpoints,15);
});

test('contact publication rejects any changed result, build manifest or visual review bytes',async()=>{
 for(const name of ['contact-browser-passed-result.json','contact-browser-build-manifest.json','contact-browser-visual-review.json']){
  const read=async(path,...args)=>{const bytes=await readFile(path,...args);return String(path).endsWith(name)?Buffer.concat([bytes,Buffer.from(' ')]):bytes;};
  await assert.rejects(verifyContactBrowser({read}),/Changed pinned contact evidence/);
 }
});

test('contact contract rejects incomplete evidence and false layout or consequence claims',async()=>{
 const original=JSON.parse(await readFile(resultPath));verifyContactResult(original,lock);
 for(const mutate of [
  r=>{r.status='preflight-passed';},
  r=>{r.checks.pop();},
  r=>{r.accessibility.pop();},
  r=>{r.checks[0].comparison.heightReductionPercent+=1;},
  r=>{r.checks[0].layout.controls[0].height=42;},
  r=>{r.checks[0].layout.actions.y=900;},
  r=>{r.checks[1].consumption.foodKg=46;},
  r=>{r.checks[1].consumption.deaths=0;},
  r=>{r.checks[2].reloadExact=false;},
  r=>{r.checks[2].suppliesCommitted=0;},
  r=>{r.checks[3].knownSites=[];},
 ]){const changed=structuredClone(original);mutate(changed);assert.throws(()=>verifyContactResult(changed,lock));}
});
