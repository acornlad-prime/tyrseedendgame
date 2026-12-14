import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {restoreGame,act} from '../src/engine.js';
// Authored affordance variants of the earned connected-body checkpoint.
function fixture(){const s=restoreGame(JSON.parse(readFileSync(new URL('./fixtures/early-organism/earned-v1/connected-mixed-body.json',import.meta.url))));s.sites.find(t=>t.id===s.localHabitat.siteId).biomass+=100;return s;}
test('Next stops at paid local work completion rather than skipping five minutes',()=>{const s=fixture(),at=s.elapsed;assert.ok(act(s,'local-habitat',{kind:'organ',id:'digestion'}).ok);assert.ok(act(s,'next').ok);assert.equal(s.localHabitat.organs.digestion,1);assert.equal(s.localHabitat.job,null);assert.equal(s.elapsed-at,20);});
test('selected wait uses native steps and finishes only its local project',()=>{const s=fixture(),at=s.elapsed;assert.ok(act(s,'local-habitat',{kind:'survey',id:'brine'}).ok);const r=act(s,'wait-project',{id:'local-habitat:survey-brine'});assert.ok(r.ok);assert.equal(s.localHabitat.nodes.find(n=>n.id==='brine').known,true);assert.equal(s.elapsed-at,20);});
test('Next stops at hunt preparation completion',()=>{const s=fixture(),t=s.sites.find(t=>t.id===s.localHabitat.siteId);t.organs.feeder=2;s.organs.feeder=2;const at=s.elapsed;assert.ok(act(s,'life-contact-action',{id:'direct'}).ok);assert.ok(act(s,'next').ok);assert.equal(s.firstContact.hunt.method,'direct');assert.equal(s.elapsed-at,30);});
