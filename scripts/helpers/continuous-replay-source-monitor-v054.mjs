import assert from 'node:assert/strict';

/** Replay only: native ESM is loaded once; source never supplies mutable game data.
 * Keep full initial/periodic/final byte checks, not thousands of identical scans.
 * The ordinary continuous runner and its per-command state guards are unchanged. */
export function replaySourceMonitor(readFingerprint,{now=()=>performance.now()}={}){
 const started=now(),fingerprint=readFingerprint(),checks=[{wallMilliseconds:0,reason:'initial',fingerprint}];
 let last=started,final=false;
 function check(reason){const at=now();assert(at>=last,'Replay source clock must be monotonic');const actual=readFingerprint();checks.push({wallMilliseconds:at-started,reason,fingerprint:actual});assert.equal(actual,fingerprint,'Replay source bytes changed');last=at;return fingerprint;}
 return {
  fingerprint,
  sourceNow(){if(final)return check('post-final-guard');if(now()-last>=1000)check('periodic');return fingerprint;},
  finish(){const result=check('final');final=true;return result;},
  proof(){assert(final,'Force a final full source check before recording acceptance');return {kind:'replay-only-immutable-esm-source-monitor',intervalMilliseconds:1000,initialFingerprint:fingerprint,checkCount:checks.length,checks:structuredClone(checks),scope:'Full source bytes checked before native creation, at each guard after one wall second, and before final checkpoint. Native quartersteps, commands and per-record state hashes are unchanged.'};}
 };
}
