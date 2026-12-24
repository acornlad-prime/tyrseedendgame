import test,{before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {act,step,restoreGame,getView} from '../src/engine.js';
import {hungerPlanetaryOutcome} from '../src/hunger-outcomes.js';
import {communityHuntLivingPopulation} from '../src/community-hunt-ledger.js';
import {physicalScaleView} from '../src/physical-scale.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`),plain=s=>JSON.parse(JSON.stringify(s));
const exact=s=>assert.deepEqual(restoreGame(plain(s)),plain(s));
const command=(s,a,p)=>{const r=act(s,a,p);assert.ok(r.ok,r.message);return r;};
let held;
before(()=>{
 // Earned-derived public-command continuation. No stock, people, time, anatomy
 // or consent grants. The third feeder is bought and finishes natively.
 const s=restoreGame(JSON.parse(readFileSync('tests/fixtures/early-organism/earned-hunt-v2-targeted/aftermath.json')));
 command(s,'build',{id:'feeder',siteId:'hollow'});let prepared=false,exposed=false;
 for(let i=0;i<1600&&!s.event;i++){
  if(s.lifeStory?.pending)command(s,'life-story-defer');if(s.paused)command(s,'pause');
  const c=s.communityHunting?.cases.find(c=>!c.external&&c.status==='opportunity');
  if(c&&!prepared){const r=act(s,'community-hunt',{id:'direct',caseId:c.id});if(r.ok)prepared=true;}
  if(c?.method&&!exposed){command(s,'stance',{id:'balanced'});exposed=true;}
  step(s,.25);
 }
 assert.equal(s.event?.id,'community-hunt');exact(s);
 const beforeView=plain(s),preview=getView(s,{includePlanning:false});
 assert.equal(preview.currentEvent.id,'community-hunt');assert.equal(preview.currentEvent.choices.find(c=>c.id==='capture').disabledReason,'');
 {const meal=preview.currentEvent.choices.find(c=>c.id==='attack').description;assert.match(meal,/\b90 kg/);assert.match(meal,/gut holds \d+ kg/,'the overfull gut is announced before the choice');}assert.deepEqual(plain(s),beforeView,'live action availability is a read-only view, never saved choice metadata');
 command(s,'choice',{id:'capture'});exact(s);held=plain(s);
});
const fixture=()=>restoreGame(structuredClone(held));
const current=s=>s.communityHunting.cases.find(c=>!c.external&&c.outcome==='captured');
const nativeStep=(s,n)=>{for(let i=0;i<n*4;i++){if(s.lifeStory?.pending)command(s,'life-story-defer');assert.equal(s.event,null);const before=s.elapsed;step(s,.25);assert.ok(s.elapsed>before);}};

test('A04/A32 native paid hunt capture, in-transit save and arrival conserve both living census scopes',()=>{
 const s=fixture(),c=current(s),source=s.sites.find(t=>t.id===c.communityId),population=source.population,scope=hungerPlanetaryOutcome(s).population,receipts=s.lifeAccount.receipts.length;
 const result=command(s,'community-hunt',{id:'release',caseId:c.id});assert.equal(result.pending,true);assert.equal(c.outcome,'captured');assert.equal(source.population,population);exact(s);
 nativeStep(s,30);assert.equal(communityHuntLivingPopulation(s),c.count);assert.equal(hungerPlanetaryOutcome(s).population,scope);exact(s);
 const next=restoreGame(plain(s));nativeStep(next,30);const resolved=next.communityHunting.cases.find(x=>x.id===c.id);assert.equal(resolved.outcome,'released');assert.equal(next.sites.find(t=>t.id===source.id).population,population+c.count);assert.equal(communityHuntLivingPopulation(next),0);assert.equal(hungerPlanetaryOutcome(next).population,scope);assert.equal(next.lifeAccount.receipts.length,receipts);exact(next);
 assert.equal(act(next,'community-hunt',{id:'release',caseId:c.id}).ok,false);
});
test('A05 native processing credits one death/input, then existing local digestion gradually credits usable material',()=>{
 const s=fixture(),c=current(s),body=s.sites.find(t=>t.id===c.bodySiteId),reserve=body.biomass,gut=s.localHabitat.gutKg,scope=hungerPlanetaryOutcome(s).population,prior=s.lifeAccount.receipts.length;
 command(s,'community-hunt',{id:'process',caseId:c.id});assert.equal(c.outcome,'processed');close(body.biomass,reserve);close(s.localHabitat.gutKg,gut+c.count*45);assert.equal(s.lifeAccount.receipts.length,prior+1);assert.equal(hungerPlanetaryOutcome(s).population,scope-c.count);exact(s);
 nativeStep(s,1);assert.ok(s.localHabitat.gutKg<gut+c.count*45);close(s.localHabitat.extractedKg+s.localHabitat.externalInputKg+s.localHabitat.communityInputKg,s.localHabitat.gutKg+s.localHabitat.assimilatedKg+s.localHabitat.wasteKg);exact(s);assert.equal(act(s,'community-hunt',{id:'process',caseId:c.id}).ok,false);
});
function authoredAssault(s,siteId){
 // Explicit authored defeat boundary, not an earned military deployment.
 s.event={id:'assault',siteId,strength:1e9,eyebrow:'Owner-boundary test',title:'Authored loss',body:'Exercise the native loss transaction.',choices:[{id:'withdraw',label:'Withdraw',description:'Lose this body.'}]};s.paused=true;command(s,'choice',{id:'withdraw'});
}
test('A37 native last-body loss releases real community survivors locally before extinction and restores exactly',()=>{
 const s=fixture(),c=current(s),body=s.sites.find(t=>t.id===c.bodySiteId),source=s.sites.find(t=>t.id===c.communityId),population=body.population,origin=source.population,scope=hungerPlanetaryOutcome(s).population,receipts=s.lifeAccount.receipts.length;
 authoredAssault(s,body.id);assert.equal(s.ending.kind,'extinction');assert.equal(c.outcome,'released');assert.equal(communityHuntLivingPopulation(s),0);assert.equal(body.population,population+c.count);assert.equal(source.population,origin);assert.equal(hungerPlanetaryOutcome(s).population,scope);assert.equal(s.lifeAccount.receipts.length,receipts);assert.equal(s.localHabitat.gutKg,0);assert.equal(physicalScaleView(s).heldFoodKg,0);exact(s);
});
test('A24 native body loss partitions pending raw input without replaying its consumption receipt',()=>{
 const s=fixture(),c=current(s);command(s,'community-hunt',{id:'process',caseId:c.id});const receipts=s.lifeAccount.receipts.length,raw=s.localHabitat.gutKg,priorLost=s.localHabitat.lostInputKg||0;
 authoredAssault(s,c.bodySiteId);assert.equal(s.localHabitat.gutKg,0);close(s.localHabitat.lostInputKg,priorLost+raw);assert.equal(s.lifeAccount.receipts.length,receipts);assert.equal(s.communityHuntLedger.records.find(r=>r.caseId===c.id).rawInputKg,c.count*45);exact(s);
});
test('A09/A05 authored non-origin holder uses real engine power allocation and does not consume terrain twice',()=>{
 const s=fixture(),c=current(s),r=s.communityHuntLedger.records.find(r=>r.caseId===c.id),t=s.sites.find(t=>t.id==='quarry');
 // Explicit authored other-body custody boundary. No claim of earned relocation.
 t.owned=true;t.discovered=true;t.health=1;t.organs.feeder=1;t.organCosts.feeder=[12];t.biomass=10;t.feedstock=0;c.bodySiteId=t.id;c.routePath=[t.id,'city'];r.bodySiteId=t.id;command(s,'stance',{id:s.stance});
 exact(s);const originGut=s.localHabitat.gutKg;command(s,'community-hunt',{id:'process',caseId:c.id});const h=s.communityHuntLedger.digestion[0];assert.equal(h.siteId,t.id);assert.equal(h.gutKg,c.count*45);assert.equal(t.biomass,10);assert.equal(s.localHabitat.gutKg,originGut);exact(s);
 const before=h.gutKg;nativeStep(s,.25);assert.ok(h.gutKg<before);close(h.inputKg,h.gutKg+h.assimilatedKg+h.wasteKg+h.lostKg);assert.equal(t.feedstock,0);assert.ok(t.biomass>10);exact(s);
});
