import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {getView,restoreGame,step} from '../src/engine.js';
import {withPlanetaryCognitionSourceRead,planetaryCognitionKnowledgeAt} from '../src/planetary-cognition.js';
const raw=JSON.parse(readFileSync(new URL('../docs/qa/v061-gameplay-inputs/sector-post.json',import.meta.url))),fresh=()=>restoreGame(raw.state||raw);
test('nested source-read scope restores its prior state after exception and never preserves changed receipt bounds',()=>{
 const a=fresh(),b=fresh(),id=Object.keys(a.planetaryCognition.knowledgeByHolder)[0];assert.ok(id);
 const known=planetaryCognitionKnowledgeAt(a,id);withPlanetaryCognitionSourceRead(a,()=>{assert.deepEqual(planetaryCognitionKnowledgeAt(a,id),known);assert.throws(()=>withPlanetaryCognitionSourceRead(b,()=>{planetaryCognitionKnowledgeAt(b,id);throw Error('diagnostic')}),/diagnostic/);assert.deepEqual(planetaryCognitionKnowledgeAt(a,id),known)});
 // Explicitly authored invalidation probe, never a campaign outcome or saved grant.
 for(const r of a.lifeAccount.sourceRanges){r.startCursor=r.endCursor;r.firstAt=r.lastAt;}
 assert.deepEqual(planetaryCognitionKnowledgeAt(a,id),planetaryCognitionKnowledgeAt(structuredClone(a),id));
});
test('forecast/report exception clears source reads before subsequent native work',()=>{
 const s=fresh();assert.throws(()=>getView(s,{profile:phase=>{if(phase==='forecast')throw Error('read aborted')}}),/read aborted/);
 const before=JSON.stringify(s);assert.deepEqual(getView(s),getView(structuredClone(s)));assert.equal(JSON.stringify(s),before);
 s.paused=false;s.speed=1;const t=s.elapsed;step(s,.25);assert.equal(s.elapsed,t+.25);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
});
