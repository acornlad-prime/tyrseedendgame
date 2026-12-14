import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {act,createGame,getView} from '../src/engine.js';
import {microbialOriginPanel} from '../src/microbial-origin-ui.js';
const render=s=>microbialOriginPanel(s,getView(s,{includePlanning:false}));

test('frozen opening uses player-facing warmth copy without zero-cost bookkeeping',()=>{
  const s=createGame(),html=render(s);
  assert.match(html,/Let the surrounding ice warm you/);assert.match(html,/No food needed/);
  assert.match(html,/Growing uses stored food\. Larger bodies unlock new ways to survive/);
  assert.doesNotMatch(html,/no material grant|0 local energy|accelerated fiction|mass ledger|free organs|Paid cells/);
  assert.match(html,/Illustrative view, not a measured anatomical diagram/);assert.match(html,/illustration changes scale/);
  assert.match(html,/10 pg/);assert.match(html,/12 ng/);
});

test('thaw copy does not promise food intake before the cell awakens',()=>{
  const s=createGame();assert.equal(act(s,'life-microbe-start',{id:'thaw'}).ok,true);
  const html=render(s);assert.match(html,/The ice is warming around you\. No food is needed/);
  assert.doesNotMatch(html,/cells keep gathering food|0 kg of/);
});

test('paid adaptations retain real food, time and energy costs',()=>{
  const s=createGame();act(s,'life-microbe-start',{id:'thaw'});act(s,'next');
  const html=render(s);assert.match(html,/4 ng food → living tissue/);assert.match(html,/30s · 0\.15 local energy/);assert.match(html,/35s · 0\.4 local energy/);assert.match(html,/25s · 0\.6 local energy/);
  assert.equal(act(s,'life-microbe-start',{id:'colony-thaw'}).ok,true);
  assert.match(render(s),/4 ng of stored food is set aside for growth/);
});

test('adult metabolic priorities are not offered during the microscopic stage',()=>{
  const s=createGame();assert.equal(act(s,'stance',{id:'growth'}).ok,false);assert.equal(s.stance,'balanced');
  const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
  assert.match(app,/\$\{microbialOriginAdult\(state\)\?`<div class="metabolism">/);
});

