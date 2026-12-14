import {projectPre16Evidence} from './helpers/legacy-evidence-projection.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createIdentity, identityTick, identityAction, identityView, restoreIdentity, motherAddress, INHERITED_DESIGNATION } from '../src/identity.js';
import { identityNamingForm } from '../src/identity-ui.js';
import { lateTick } from '../src/late.js';

const clone = s => structuredClone(s);
function life() {
  return { identity: createIdentity(), name: 'The unnamed', elapsed: 0, paused: false, event: null, ending: null,
    discoveries: ['language'], flags: { encounter: true }, motherContact: false,
    campaign: { act: 1, daughters: [] }, actors: { cities: { pact: false } },
    sites: [{ id: 'hollow', owned: true, health: 1, organs: { cortex: 1 }, biomass: 72 }],
    stats: { spent: 12 }, trust: 8, exposure: 3 };
}
const forecast = () => ({ siteRates: { hollow: { maintenanceFactor: 1 } } });
function advance(s, seconds = 60, f = forecast(), api = {}) {
  for (let n = 0; n < seconds; n++) { s.elapsed++; identityTick(s, f, 1, api); }
}
const restore = s => restoreIdentity(clone(s.identity), s);

test('naming requires language, actual contact and a maintained commanded nerve chamber', () => {
  for (const alter of [s => s.discoveries = [], s => s.flags = {}, s => s.sites[0].organs = {}, s => s.sites[0].ruined = true,
    s => s.sites[0].health = 0, s => s.sites[0].owned = false, s => s.sites[0].owner = 'sibling',
    s => s.campaign.daughters = [{status: 'independent',holdings: ['hollow']}], s => s.event = {id:'encounter'}]) {
    const s = life(); alter(s); advance(s); assert.equal(s.identity.communication, 0); assert.equal(identityAction(s,'name',{name:'Root'}).ok,false);
  }
  const s = life(); advance(s,60,{siteRates:{hollow:{maintenanceFactor:.99}}}); assert.equal(s.identity.communication,0);
  advance(s,60,forecast(),{authorityReason:()=> 'Other authority'}); assert.equal(s.identity.communication,0);
  advance(s,60,{}); assert.equal(s.identity.communication,0);
});

test('sixty executed seconds open one naming event without economic awards', () => {
  const s = life(), before = clone(s); advance(s,59);
  assert.equal(s.event,null); assert.equal(s.identity.communication,59); advance(s,1);
  assert.equal(s.event.id,'identity_name'); assert.equal(s.paused,true); assert.equal(s.identity.unlockedAt,60);
  assert.deepEqual(s.sites,before.sites); assert.deepEqual(s.stats,before.stats); assert.equal(s.trust,before.trust); assert.equal(s.exposure,before.exposure);
  assert.equal(identityAction(s,'choice',{id:'claim'}).ok,true); advance(s,200); assert.equal(s.event,null); assert.equal(s.identity.moment,'claimed');
});

test('paused time, endings and another event neither advance nor replace a scene', () => {
  for (const field of ['paused','ending','event']) {
    const s = life(); s[field] = field === 'paused' ? true : {id:'story_other'}; const old = s[field];
    advance(s); assert.equal(s.identity.communication,0); assert.equal(s[field],old);
  }
  const s=life(); s.identity.communication=60; s.identity.unlockedAt=60; s.identity.moment='ready'; s.elapsed=60;
  s.event={id:'assault'}; advance(s,1); assert.equal(s.event.id,'assault');
  s.event=null; advance(s,1); assert.equal(s.event.id,'identity_name');
});

test('custom naming directly resolves only its own event and retains the inherited identity', () => {
  const s=life(); advance(s); const designation=s.identity.designation;
  assert.equal(identityAction(s,'name',{name:'  The Patient Root  '}).ok,true);
  assert.equal(s.name,'The Patient Root'); assert.equal(s.event,null); assert.equal(s.paused,false);
  assert.equal(s.identity.chosenAt,60); assert.equal(s.identity.designation,designation); assert.deepEqual(restore(s),s.identity);
  s.event={id:'assault'}; assert.equal(identityAction(s,'name',{name:'Other'}).ok,false); assert.equal(s.name,'The Patient Root');
});

test('deferring preserves naming access and claiming does not impose a name', () => {
  for(const id of ['claim','wait']) {
    const s=life(); advance(s); assert.equal(identityAction(s,'choice',{id}).ok,true);
    assert.equal(s.name,'The unnamed'); assert.equal(identityView(s).canName,true); assert.deepEqual(restore(s),s.identity);
    s.elapsed++; assert.equal(identityAction(s,'name',{name:'Brine'}).ok,true); assert.deepEqual(restore(s),s.identity);
  }
});

test('invalid names, unexpected actions and replayed choices are harmless', () => {
  const s=life(); advance(s); const before=clone(s);
  for(const name of ['', '   ', 'x'.repeat(31), 'a\nb', 123, null]) { assert.equal(identityAction(s,'name',{name}).ok,false); assert.deepEqual(s,before); }
  assert.equal(identityAction(s,'choice',{id:'invented'}).ok,false); assert.deepEqual(s,before);
  assert.equal(identityAction(s,'build',{}),null);
  identityAction(s,'choice',{id:'wait'}); assert.equal(identityAction(s,'choice',{id:'wait'}),null);
  s.ending={kind:'extinction'}; assert.equal(identityAction(s,'name',{name:'After'}).ok,false);
});

test('legacy migration preserves every previously selected custom name exactly and grants no retroactive economy', () => {
  for (const name of ['Rootsong','  Old name  ','<b>Root</b>','']) {
    const s=life(); s.discoveries=[]; s.name=name; const before=clone(s);
    s.identity=restoreIdentity(undefined,s,true);
    assert.equal(s.name,name); assert.equal(s.identity.moment,'legacy'); assert.equal(identityView(s).canName,true);
    assert.deepEqual(s.sites,before.sites); assert.deepEqual(s.stats,before.stats); assert.deepEqual(restore(s),s.identity);
    advance(s); assert.equal(s.event,null);
  }
  const s=life(); s.elapsed=1000; s.identity=restoreIdentity(undefined,s,true);
  assert.equal(s.identity.moment,'locked'); assert.equal(s.identity.communication,0);
});

test('native memory requires exact schema, earned chronology and matching names', () => {
  const valid=life(); advance(valid); identityAction(valid,'name',{name:'Root'});
  const mutations=[i=>delete i.version,i=>i.extra=true,i=>i.version=2,i=>i.designation='Different',i=>i.communication=Infinity,
    i=>i.communication=-1,i=>i.communication=59,i=>i.unlockedAt=61,i=>i.unlockedAt=1,i=>i.chosenAt=59,i=>i.moment='unknown',i=>i.chosenAt=null];
  for(const mutate of mutations){const s=clone(valid); mutate(s.identity); assert.throws(()=>restore(s));}
  assert.throws(()=>restoreIdentity(undefined,valid));
  const locked=life(); locked.name='Unearned'; assert.throws(()=>restore(locked));
  const partial=life(); partial.elapsed=10; partial.identity.communication=11; assert.throws(()=>restore(partial));
  const noLanguage=clone(valid); noLanguage.discoveries=[]; assert.throws(()=>restore(noLanguage));
});

test('pending event restores authored prose and refuses missing, mismatched or terminal context', () => {
  const s=life(); advance(s); s.event.body='Untrusted prose'; const restored=restore(s);
  assert.equal(restored.moment,'pending'); assert.match(s.event.body,/What should I call you/);
  assert.doesNotMatch(s.event.body,/Untrusted/);
  for(const alter of [x=>x.event=null,x=>x.event.id='assault',x=>x.paused=false,x=>x.ending={},x=>x.event.choices.reverse()]) {
    const bad=clone(s); alter(bad); assert.throws(()=>restore(bad));
  }
  const bad=life(); bad.event=clone(s.event); assert.throws(()=>restore(bad)); assert.throws(()=>restoreIdentity(null,bad,true));
});

test('Mother actually speaks the stable inherited designation, distinct from the chosen name', () => {
  const s=life(); advance(s); identityAction(s,'name',{name:'The Patient Root'});
  assert.match(motherAddress(s),new RegExp(INHERITED_DESIGNATION)); assert.match(motherAddress(s),/The Patient Root/);
  assert.equal(identityView(s).designation,null);
  s.deprecatedPathsEnabled=true;s.campaign.act=5; s.late={ark:{built:false},mother:{stage:'distant',elapsed:119}};
  lateTick(s,{},1,{event:(state,id,eyebrow,title,body,choices)=>state.event={id,eyebrow,title,body,choices}});
  assert.equal(s.event.id,'late_contact'); assert.match(s.event.body,/“Provisioner-Seven\. Have you prepared the world\?”/);
  assert.equal(identityView(s).designation,INHERITED_DESIGNATION);
});

test('identity renderer hides premature naming and escapes remembered names', () => {
  const s=life(); assert.doesNotMatch(identityNamingForm(identityView(s)),/<form/);
  advance(s); identityAction(s,'name',{name:'<img src=x onerror=alert(1)>'});
  const html=identityNamingForm(identityView(s)); assert.match(html,/id="name-form"/); assert.doesNotMatch(html,/<img/); assert.match(html,/&lt;img/);
  s.motherContact=true; assert.match(identityNamingForm(identityView(s)),/Provisioner-Seven/);
});

 test('visitor-loss naming uses communication voices without inventing a replacement visitor', () => {
  const s=life(); s.flags.visitorLost=true; advance(s);
  assert.doesNotMatch(s.event.body,/Sora|Ilya|returned/);
  assert.match(s.event.body,/first visitor died/);assert.match(s.event.body,/turn inward/);
});

test('public engine integrates locked naming, earned event, and schema13 round trips', async () => {
  const { createGame, act, getView, restoreGame, step, ORGANS } = await import('../src/engine.js');
  const s=createGame(); assert.equal(s.version,19); assert.equal(act(s,'name',{name:'Too early'}).ok,false);
  assert.deepEqual(restoreGame(clone(s)).identity,s.identity);
  const home=s.sites.find(x=>x.core); home.organs.cortex=1; home.organCosts.cortex=[ORGANS.find(x=>x.id==='cortex').cost];
  s.discoveries.push('language'); s.flags.encounter=true;
  for(let i=0;i<240&&!s.event;i++)step(s,.25);
  assert.equal(s.event?.id,'identity_name'); assert.equal(getView(s).identity.pending,true);
  const loaded=restoreGame(clone(s)); assert.equal(loaded.event.id,'identity_name');
  assert.equal(act(loaded,'name',{name:'Rootsong'}).ok,true); assert.equal(loaded.event,null);
  assert.equal(restoreGame(clone(loaded)).name,'Rootsong');
  const old=createGame(); old.version=12; delete old.identity; old.name='A prior life';
  old.coordination={version:1,attentionOrder:old.coordination.attentionOrder.filter(id=>id!=='concealment'),workOrder:old.coordination.workOrder};
  const migrated=restoreGame(projectPre16Evidence(old)); assert.equal(migrated.name,'A prior life'); assert.equal(migrated.identity.moment,'legacy');
  assert.equal(act(migrated,'name',{name:'A continued life'}).ok,true);
  assert.equal(restoreGame(clone(migrated)).name,'A continued life');
});
