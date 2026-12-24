import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {restoreGame,getView,createGame,act} from '../src/engine.js';
import {microbialOriginPanel,microbialCurrentWork,microbialRoleFlow} from '../src/microbial-origin-ui.js';
const fixture=name=>restoreGame(JSON.parse(readFileSync(new URL(`./fixtures/cellular-opening/earned-v4-${name}-20261022.json`,import.meta.url))));
const render=s=>{const v=getView(s).microbialOrigin;return {v,h:microbialOriginPanel(s,{microbialOrigin:v})};};
test('earned colony exposes exact next growth blocker ahead of reference accounts without changing native state',()=>{
 const s=fixture('early-colony'),before=JSON.stringify(s),{v,h}=render(s),focus=h.slice(h.indexOf('data-key="micro-next-decision"'),h.indexOf('</aside>'));
 assert.match(focus,/Next growth: Reach the richer film/);
 assert.ok(focus.includes(v.options[0].reason));
 assert.ok(h.indexOf('micro-next-decision')<h.indexOf('micro-condition-details'));
 assert.match(h,/<details class="micro-reference micro-controls" data-key="micro-feeding-controls"><summary>Feeding controls · Store food/);
 assert.equal(JSON.stringify(s),before);
});
test('earned active remodel is visible before pressure advice and names committed food and slowdown',()=>{
 const s=fixture('specialist-mid-remodel'),before=JSON.stringify(s),{v,h}=render(s);
 assert.ok(v.physiology.job,'Fixture must contain actual native remodeling');
 assert.match(microbialCurrentWork(v),/Remodeling tissue .* seconds of work remaining/);
 assert.match(microbialCurrentWork(v),/Old allocation remains active. Rest and shortages slow this refit/);
 assert.ok(h.indexOf('micro-current-work')<h.indexOf('micro-next-decision'));
 assert.match(h,/exposed grown tissue is now at risk/);
 assert.match(h,/Rest lowers your trail but slows this active refit to 10% speed/);
 assert.ok(h.indexOf('micro-current-work')<h.indexOf('<details'));
 assert.equal(JSON.stringify(s),before);
});
test('four real tissue roles and food flow are visible outside disclosures, with native shares',()=>{
 const {v,h}=render(fixture('early-colony')),roles=microbialRoleFlow(v);
 for(const name of ['Digestion','Transport','Protection','Sensing'])assert.ok(roles.includes(name));
 for(const share of v.physiology.shares)assert.ok(roles.includes(`${Math.round(share*100)}%`));
 assert.match(roles,/Habitat food → digestion → upkeep, new tissue or stored food/);
 assert.match(roles,/roles work automatically within one body, not four extra organs/);
 assert.doesNotMatch(roles,/<details/);
 assert.match(roles,/data-micro-open="micro-specialize"/);
 assert.ok(h.indexOf('micro-role-flow')<h.indexOf('micro-viewport'));
});
test('frozen and thaw screens give one actual work account without promising feeding',()=>{
 const s=createGame();assert.equal(microbialCurrentWork(getView(s).microbialOrigin),'');
 assert.equal(act(s,'life-microbe-start',{id:'thaw'}).ok,true);
 const {v,h}=render(s),work=microbialCurrentWork(v);
 assert.match(work,/ice is warming around you/);assert.doesNotMatch(work,/feeding continues/);
 assert.equal((h.match(/data-key="micro-current-work"/g)||[]).length,1);
 assert.equal(microbialRoleFlow(v),'');
});
test('exhausted-reserve advice keeps survival action direct and detailed controls reachable',async()=>{
 const {microbialNextDecision}=await import('../src/microbial-origin-ui.js');
 const {v,h}=render(fixture('recovery-reserve-exhausted')),focus=h.slice(h.indexOf('data-key="micro-next-decision"'),h.indexOf('</aside>'));
 assert.ok(v.storedFoodKg<1e-12,'Fixture must still hold an empty reserve');
 assert.match(focus,/data-action="life-microbe-allocation"[^>]*>(?:<[^>]+>)*Rest and recover/);
 assert.ok(h.indexOf('Rest and recover')<h.indexOf('micro-feeding-controls'));
 // Current upkeep no longer drains this earned body, so state the shortfall explicitly.
 for(const rates of [{...v.rates,biomassRate:-1e-6},{...v.rates,upkeepSupport:.5}]){const advice=microbialNextDecision({...v,rates});assert.match(advice,/Stop losing your reserve/);assert.match(advice,/Rest and recover/);}
 for(const key of ['micro-patches','micro-metabolisms','micro-specialize','micro-flow-details'])assert.ok(h.includes(`data-key="${key}"`));
});


test('next growth shows actual scaled shortfall and honest paused versus running funding advice',async()=>{
 const {microbialNextDecision}=await import('../src/microbial-origin-ui.js');
 const {formatMass}=await import('../src/physical-scale.js');
 const s=fixture('early-colony'),{v}=render(s),before=JSON.stringify(v),missing=v.options[0].cost-v.storedFoodKg;
 const paused=microbialNextDecision(v,{paused:true});
 assert.ok(paused.includes(formatMass(missing,{significantDigits:8})+' more needed.'));
 assert.match(paused,/49.987341 µg more needed/);assert.match(paused,/Resume time to gather food automatically/);
 assert.match(microbialNextDecision(v,{paused:false}),/Food is gathering automatically while time runs/);
 const stalled=structuredClone(v);stalled.rates.biomassRate=0;
 assert.match(microbialNextDecision(stalled,{paused:true}),/Waiting at the current reserve flow will not fund this growth/);
 assert.doesNotMatch(microbialNextDecision(stalled,{paused:true}),/Resume time to gather/);
 assert.equal(JSON.stringify(v),before);
});

test('first lesson puts next interaction and automatic feeding before optional later detail',async()=>{
 const {openingLessonMarkup}=await import('../src/opening-guidance-ui.js');
 const s=createGame(),before=JSON.stringify(s),html=openingLessonMarkup(s,'awakening');
 assert.match(html,/Thaw, then follow the food/);assert.match(html,/no food cost, 12 game seconds/);assert.match(html,/feeding and upkeep run automatically/);
 assert.ok(html.indexOf('data-ui="tutorial-continue"')<html.indexOf('<details'));
 assert.match(html,/<details class="opening-lesson-reference"><summary>Food, tissue and later survival/);
 assert.match(html,/do not order growth or spend food/);assert.equal(JSON.stringify(s),before);
});

test('Territory movement empty state distinguishes travelling formations from a rooted body',async()=>{
 const {contextualMovementPanel}=await import('../src/contextual-movement-ui.js');
 const s={selectedSite:'root',organs:{senses:1},sites:[{id:'root',name:'Root',owned:true,neighbors:[]}]};
 const html=contextualMovementPanel(s,{homeId:'root',forces:{groups:[]}});
 assert.match(html,/No mobile formation/);assert.match(html,/A rooted body is not a travelling formation/);assert.doesNotMatch(html,/No available body/);
});
