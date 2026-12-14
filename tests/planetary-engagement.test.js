import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame,act,step,getView} from '../src/engine.js';
import {createPlanetaryEngagement,planetaryEngagementAction as action,planetaryEngagementQuote as quote,planetaryEngagementTick as tick,planetaryEngagementView as view,planetaryEngagementAttention as attention,planetaryEngagementModifiers as modifiers,restorePlanetaryEngagement} from '../src/planetary-engagement.js';
import {planetaryScaleRegions,planetaryScaleAction,planetaryScaleTick,planetaryScaleWorkCapacity,restorePlanetaryScale} from '../src/planetary-scale.js';
import {planetaryCivilizationQuote,planetaryCivilizationAction,planetaryCivilizationTick} from '../src/civilization-scale.js';
function fixture(){
 const s=createGame('hollow',{initializeMicrobial:false});s.campaign.act=4;s.event=null;s.hungerSovereignty.strategy='cultivation';
 const t=s.sites.find(t=>t.id==='granary');Object.assign(t,{owned:true,discovered:true,health:1,biomass:100000,population:1000});s.selectedSite=t.id;
 const api={planetaryScaleRegions,attention:()=>20,usedAttention:()=>attention(s),authorityReason:()=>'',note:()=>{}};
 api.planetaryCivilizationQuote=(s,a,p)=>planetaryCivilizationQuote(s,a,p,api);api.planetaryCivilizationAction=(s,a,p)=>planetaryCivilizationAction(s,a,p,api);
 return {s,t,api};
}
function open(f,kind='cooperation'){const r=action(f.s,'life-engagement-start',{regionId:'site:granary',sourceSiteId:'granary',kind},f.api);assert.equal(r.ok,true,r.message);f.s.elapsed+=20;tick(f.s,20,f.api);return f.s.planetaryEngagement.operations.at(-1);}
function accept(f,o,proposal='pilot',settlement='supply'){const proposed=action(f.s,'life-engagement-choose',{id:o.id,choice:proposal},f.api);if(!proposed.ok)return proposed;assert.equal(o.status,'counteroffer');return action(f.s,'life-engagement-choose',{id:o.id,choice:settlement},f.api);}
test('delegation terms debit native treasury, confer no instant rights and expose an actual policy tradeoff',()=>{
 const f=fixture(),o=open(f),before=f.t.biomass;
 assert.equal(o.status,'terms');assert.equal(f.s.paused,true);assert.equal(attention(f.s),1);
 const choices=view(f.s,f.api).operations.find(x=>x.id===o.id).choices;
 assert.ok(choices.filter(c=>c.action==='life-engagement-choose').every(c=>c.ok&&c.consequence&&c.costLabel));
 assert.equal(accept(f,o,'commit').ok,true);
 assert.equal(before-f.t.biomass,80);assert.equal(f.s.planetaryCivilization.agreements[0].status,'negotiating');assert.equal(o.targetPeople,100);
 assert.equal(modifiers(f.s,'site:granary').growth,.5);assert.equal(modifiers(f.s,'site:granary').service,1.15);
 assert.equal(f.t.population,1000);assert.equal(o.status,'implementation');assert.equal(f.s.paused,false);
 f.s.elapsed+=120;planetaryCivilizationTick(f.s,120,f.api);assert.equal(f.s.planetaryCivilization.agreements[0].status,'active');
 assert.deepEqual(restorePlanetaryEngagement(f.s.planetaryEngagement,f.s,f.api),f.s.planetaryEngagement);
});
test('pilot preserves more growth with a smaller real consenting cohort, without inventing incorporation',()=>{
 const f=fixture(),o=open(f,'conversion'),before=f.t.population;
 assert.equal(accept(f,o).ok,true);
 assert.equal(o.targetPeople,50);assert.equal(f.s.planetaryCivilization.agreements[0].people,50);assert.equal(modifiers(f.s,'site:granary').growth,1);assert.equal(f.t.population,before);assert.equal(f.s.planetaryScale.transfers.length,0);
 assert.match(view(f.s,f.api).operations.find(x=>x.id===o.id).description,/Full assimilation ends autonomous political identity/);
});
test('only demonstrated service completes a promise, future failure has recoverable real work consequences',()=>{
 const f=fixture(),o=open(f);accept(f,o);
 f.s.elapsed+=120;planetaryCivilizationTick(f.s,120,f.api);
 let supplied=0;const realRegions=f.api.planetaryScaleRegions;f.api.planetaryScaleRegions=s=>realRegions(s).map(r=>r.id===o.regionId?{...r,servedPopulation:supplied}:r);
 f.s.elapsed+=180;tick(f.s,180,f.api);assert.equal(o.status,'review');assert.equal(quote(f.s,'life-engagement-choose',{id:o.id,choice:'honor'},f.api).ok,false);
 action(f.s,'life-engagement-choose',{id:o.id,choice:'extend'},f.api);supplied=o.targetPeople;f.s.elapsed+=60;tick(f.s,60,f.api);
 assert.equal(action(f.s,'life-engagement-choose',{id:o.id,choice:'honor'},f.api).ok,true);assert.equal(attention(f.s),0);
 supplied=0;f.s.elapsed+=60;tick(f.s,60,f.api);assert.equal(modifiers(f.s,o.regionId).work,.85);
 assert.equal(action(f.s,'life-engagement-repair',{id:o.id},f.api).ok,false);supplied=o.targetPeople;
 assert.equal(action(f.s,'life-engagement-repair',{id:o.id},f.api).ok,true);assert.equal(modifiers(f.s,o.regionId).work,1);
 assert.ok(f.s.planetaryEngagement.institutions[0].history.some(h=>h.text.includes('failed for a full minute')));
});
test('two shared attention slots, source authority and native refusal cannot be bypassed',()=>{
 const f=fixture();for(const kind of ['cooperation','migration'])assert.equal(action(f.s,'life-engagement-start',{regionId:'site:granary',sourceSiteId:'granary',kind},f.api).ok,true);
 assert.equal(action(f.s,'life-engagement-start',{regionId:'site:granary',sourceSiteId:'granary',kind:'conversion'},f.api).ok,false);
 f.s.elapsed+=20;tick(f.s,20,f.api);action(f.s,'life-engagement-choose',{id:f.s.planetaryEngagement.operations[0].id,choice:'commit'},f.api);f.api.planetaryCivilizationAction=()=>({ok:false,message:'Native refusal'});const before=structuredClone(f.s.planetaryEngagement);
 assert.equal(action(f.s,'life-engagement-choose',{id:before.operations[0].id,choice:'supply'},f.api).ok,false);assert.deepEqual(f.s.planetaryEngagement,before);
});
function network(){const f=fixture();for(const role of ['cultivation','circulation','cognition','industry']){const q=planetaryScaleAction(f.s,'planetary-scale-seed',{regionId:'site:granary',sourceSiteId:'granary',role,mode:'service'});assert.equal(q.ok,true,q.message);const d=f.s.planetaryScale.districts.at(-1);assert.equal(planetaryScaleAction(f.s,'planetary-scale-grow',{districtId:d.id,targetAreaKm2:.1}).ok,true);d.operatingFactor=1;d.rightsValid=true;}return f;}
test('policy changes alter actual paid growth, work and upkeep without breaking regional material ledger',()=>{
 const base=network(),growth={s:structuredClone(base.s),api:base.api},care={s:structuredClone(base.s),api:base.api};
 growth.s.planetaryEngagement.policies['site:granary']='expansion';care.s.planetaryEngagement.policies['site:granary']='continuity';
 for(const f of [growth,care]){f.s.elapsed++;planetaryScaleTick(f.s,1);assert.doesNotThrow(()=>restorePlanetaryScale(f.s.planetaryScale,f.s));}
 const total=(s,k)=>s.planetaryScale.districts.reduce((n,d)=>n+d[k],0);
 assert.ok(total(growth.s,'growthKg')>total(care.s,'growthKg'));assert.ok(total(care.s,'upkeepKg')>total(growth.s,'upkeepKg'));
 const industry=base.s.planetaryScale.districts.find(d=>d.role==='industry');industry.operatingFactor=1;
 const normal=planetaryScaleWorkCapacity(base.s,'site:granary');base.s.planetaryEngagement.policies['site:granary']='expansion';assert.ok(Math.abs(planetaryScaleWorkCapacity(base.s,'site:granary')-normal*.85)<1e-8);
 assert.ok(planetaryScaleRegions(care.s).find(r=>r.id==='site:granary').serviceCapacity>planetaryScaleRegions(growth.s).find(r=>r.id==='site:granary').serviceCapacity);
});
test('new saves roundtrip exactly; old saves get empty optional module and malformed new state is rejected',()=>{
 const s=createGame();assert.deepEqual(restoreGame(s),s);const legacy=structuredClone(s);delete legacy.planetaryEngagement;assert.deepEqual(restoreGame(legacy).planetaryEngagement,createPlanetaryEngagement());
 const f=fixture(),o=open(f);for(const edit of [s=>s.planetaryEngagement.operations.push({...o}),s=>s.planetaryEngagement.operations[0].targetPeople=NaN,s=>s.planetaryEngagement.policies['fake']='balanced',s=>s.planetaryEngagement.operations[0].secret=1]){const x=structuredClone(f.s);edit(x);assert.throws(()=>restorePlanetaryEngagement(x.planetaryEngagement,x,f.api));}
});
test('pending engagement decisions block native speed stepping and resume, but remain answerable',()=>{
 const f=fixture(),o=open(f);const before=f.s.elapsed;f.s.paused=false;step(f.s,300);assert.equal(f.s.elapsed,before);assert.equal(act(f.s,'pause').ok,false);
 // This exact engine command still checks the existing native political owner.
 const result=act(f.s,'life-engagement-abandon',{id:o.id});assert.equal(result.ok,true,result.message);assert.equal(o.status,'declined');
});
test('cargo does not count as migrants and fully assimilated populations do not sustain political opposition',()=>{
 const f=fixture(),o=open(f,'migration');accept(f,o);
 f.s.regionalTransport.orders.push({fromId:o.regionId,kind:'cargo',delivered:999999});assert.match(view(f.s,f.api).operations.find(x=>x.id===o.id).description,/0 people actually delivered/);
 const i=f.s.planetaryEngagement.institutions[0];i.promises.push({operationId:o.id,status:'broken',text:'fixture',failedSeconds:60});assert.equal(modifiers(f.s,o.regionId).work,.85);f.t.population=0;assert.equal(modifiers(f.s,o.regionId).work,1);
});
test('delivery mode avoids repeated timer interruptions while retaining manual review and successful delivery decisions',()=>{
 const f=fixture(),o=open(f);accept(f,o);
 f.s.elapsed+=120;planetaryCivilizationTick(f.s,120,f.api);f.s.elapsed+=180;tick(f.s,180,f.api);assert.equal(o.status,'review');
 assert.equal(action(f.s,'life-engagement-choose',{id:o.id,choice:'extend'},f.api).ok,true);assert.equal(o.reviewMode,'delivery');
 f.s.elapsed+=1800;tick(f.s,1800,f.api);assert.equal(o.status,'implementation');assert.equal(f.s.paused,false);
 assert.deepEqual(restorePlanetaryEngagement(f.s.planetaryEngagement,f.s,f.api),f.s.planetaryEngagement);
 assert.equal(action(f.s,'life-engagement-review',{id:o.id},f.api).ok,true);assert.equal(f.s.paused,true);
 action(f.s,'life-engagement-choose',{id:o.id,choice:'extend'},f.api);
 const rs=f.api.planetaryScaleRegions;f.api.planetaryScaleRegions=s=>rs(s).map(r=>r.id===o.regionId?{...r,servedPopulation:o.targetPeople}:r);
 f.s.elapsed+=60;tick(f.s,60,f.api);assert.equal(o.status,'review');assert.equal(f.s.paused,true);
});
test('completed promises can renegotiate priority or retire without erasing native duties or history',()=>{
 const f=fixture(),o=open(f);accept(f,o);f.s.elapsed+=120;planetaryCivilizationTick(f.s,120,f.api);
 let supply=o.targetPeople;const rs=f.api.planetaryScaleRegions;f.api.planetaryScaleRegions=s=>rs(s).map(r=>r.id===o.regionId?{...r,servedPopulation:supply}:r);
 f.s.elapsed+=60;tick(f.s,60,f.api);action(f.s,'life-engagement-choose',{id:o.id,choice:'honor'},f.api);
 const native=structuredClone(f.s.planetaryCivilization),people=f.t.population;
 f.s.planetaryEngagement.policies[o.regionId]='expansion';f.s.elapsed+=60;tick(f.s,60,f.api);const promise=f.s.planetaryEngagement.institutions[0].promises[0];assert.equal(promise.status,'broken');
 supply=0;assert.equal(action(f.s,'life-engagement-renegotiate',{id:o.id},f.api).ok,false);
 supply=o.targetPeople;assert.equal(action(f.s,'life-engagement-renegotiate',{id:o.id},f.api).ok,true);assert.equal(o.policy,'expansion');assert.equal(promise.status,'kept');assert.equal(modifiers(f.s,o.regionId).work,.85);
 supply=0;f.s.elapsed+=60;tick(f.s,60,f.api);assert.equal(promise.status,'broken');assert.equal(action(f.s,'life-engagement-retire',{id:o.id},f.api).ok,true);assert.equal(promise.status,'retired');assert.equal(modifiers(f.s,o.regionId).work,.85);
 assert.deepEqual(f.s.planetaryCivilization,native);assert.equal(f.t.population,people);assert.equal(f.s.planetaryEngagement.institutions[0].broken,2);assert.deepEqual(restorePlanetaryEngagement(f.s.planetaryEngagement,f.s,f.api),f.s.planetaryEngagement);
 assert.equal(action(f.s,'life-engagement-retire',{id:o.id},f.api).ok,false);
});
test('legacy review mode migrates without mutating input and invalid values are rejected',()=>{
 const f=fixture(),o=open(f),old=structuredClone(f.s.planetaryEngagement);delete old.operations[0].reviewMode;
 const restored=restorePlanetaryEngagement(old,f.s,f.api);assert.equal(restored.operations[0].reviewMode,'timed');assert.equal(Object.hasOwn(old.operations[0],'reviewMode'),false);
 const bad=structuredClone(restored);bad.operations[0].reviewMode='skip';assert.throws(()=>restorePlanetaryEngagement(bad,f.s,f.api));
 f.api.authorityReason=()=> 'Independent owner refuses';assert.equal(accept(f,o,'commit').ok,false);assert.equal(o.status,'terms');
});
test('remaining consenting charter capacity is enforced before reusing an existing conversion undertaking',()=>{
 const f=fixture();assert.equal(planetaryCivilizationAction(f.s,'civilization-negotiate',{regionId:'site:granary',sourceSiteId:'granary',kind:'conversion',people:100,inspection:true,withdrawal:true},f.api).ok,true);
 const a=f.s.planetaryCivilization.agreements[0];f.s.planetaryScale.transfers.push({agreementId:a.id,outcome:'voluntary',delta:-80,livingPopulation:80,regionId:'site:granary'});
 const o=open(f,'conversion');assert.equal(action(f.s,'life-engagement-choose',{id:o.id,choice:'pilot'},f.api).ok,true);assert.equal(quote(f.s,'life-engagement-choose',{id:o.id,choice:'supply'},f.api).ok,false);assert.equal(o.status,'counteroffer');assert.equal(f.t.population,1000);
});

test('proposal terms are immediate; both proposal stages can be declined and reopened without a breach',()=>{
 for(const counteroffer of [false,true]){
  const f=fixture(),before=f.t.biomass;
  const started=action(f.s,'life-engagement-start',{regionId:'site:granary',sourceSiteId:'granary',kind:'migration'},f.api),o=f.s.planetaryEngagement.operations[0];
  assert.equal(started.ok,true);assert.equal(o.status,'terms');assert.equal(f.s.elapsed,0);assert.equal(f.s.paused,true);
  if(counteroffer)assert.equal(action(f.s,'life-engagement-choose',{id:o.id,choice:'commit'},f.api).ok,true);
  assert.equal(view(f.s,f.api).operations[0].choices.at(-1).label,'Decline this proposal');
  assert.equal(action(f.s,'life-engagement-abandon',{id:o.id},f.api).ok,true);
  assert.equal(o.status,'declined');assert.equal(f.s.planetaryEngagement.institutions[0].broken,0);assert.equal(attention(f.s),0);assert.equal(f.s.paused,false);
  assert.equal(f.t.biomass,before);assert.equal(f.s.planetaryCivilization.agreements.length,0);
  assert.equal(action(f.s,'life-engagement-start',{regionId:o.regionId,sourceSiteId:o.sourceSiteId,kind:o.kind},f.api).ok,true);
  assert.equal(f.s.planetaryEngagement.operations.length,2);assert.deepEqual(restorePlanetaryEngagement(f.s.planetaryEngagement,f.s,f.api),f.s.planetaryEngagement);
 }
});
test('an accepted undertaking still records abandonment, and reserve settlement has real smaller scope and upkeep',()=>{
 const f=fixture(),o=open(f,'conversion'),before=f.t.biomass;
 assert.equal(accept(f,o,'commit','reserve').ok,true);assert.equal(o.targetPeople,50);assert.equal(o.policy,'resilience');
 assert.equal(modifiers(f.s,o.regionId).growth,.75);assert.equal(modifiers(f.s,o.regionId).upkeep,1.2);assert.equal(modifiers(f.s,o.regionId).reserve,2);
 assert.equal(f.t.biomass,before-180);assert.equal(f.s.planetaryCivilization.agreements[0].people,50);assert.equal(f.t.population,1000);
 assert.equal(action(f.s,'life-engagement-abandon',{id:o.id},f.api).ok,true);assert.equal(o.status,'abandoned');assert.equal(f.s.planetaryEngagement.institutions[0].broken,1);
 assert.deepEqual(restorePlanetaryEngagement(f.s.planetaryEngagement,f.s,f.api),f.s.planetaryEngagement);
});
test('spent departure cohort opens a fresh paid negotiation, without resetting old receipts or adding people',()=>{
 const f=fixture();const old=planetaryCivilizationAction(f.s,'civilization-negotiate',{regionId:'site:granary',sourceSiteId:'granary',kind:'evacuation',people:100,inspection:true,withdrawal:true},f.api);
 f.s.elapsed+=120;planetaryCivilizationTick(f.s,120,f.api);const a=f.s.planetaryCivilization.agreements[0];a.departed=100;f.t.population-=100;
 f.s.planetaryCivilization.migrationReceipts.push({receiptId:'old:consent',agreementId:old.id,count:100});
 const original=structuredClone(a),o=open(f,'migration'),before=f.t.biomass;
 assert.equal(accept(f,o,'commit').ok,true);assert.notEqual(o.agreementId,old.id);assert.equal(f.t.biomass,before-120);
 const fresh=f.s.planetaryCivilization.agreements.at(-1);assert.equal(fresh.people,90);assert.equal(fresh.status,'negotiating');assert.equal(f.t.population,900);assert.deepEqual(a,original);assert.equal(f.s.planetaryCivilization.migrationReceipts.length,1);
 assert.equal(quote(f.s,'life-engagement-choose',{id:o.id,choice:'honor'},f.api).ok,false);
 assert.deepEqual(restorePlanetaryEngagement(f.s.planetaryEngagement,f.s,f.api),f.s.planetaryEngagement);
});
test('fresh departure promise counts only its own post-acceptance departures and actual arrivals, not older voyages',()=>{
 const f=fixture();const charter=planetaryCivilizationAction(f.s,'civilization-negotiate',{regionId:'site:granary',kind:'evacuation',people:200,inspection:true,withdrawal:true},f.api);f.s.elapsed+=120;planetaryCivilizationTick(f.s,120,f.api);
 f.s.planetaryCivilization.agreements[0].departed=50;
 f.s.planetaryCivilization.migrationReceipts.push({receiptId:'regional-voyage-1:consent',agreementId:charter.id,count:50});
 f.s.planetaryScale.transfers.push({id:'regional-voyage-1:departure',regionId:'site:granary',delta:-50,at:f.s.elapsed});
 const o=open(f,'migration');assert.equal(accept(f,o).ok,true);
 f.s.planetaryScale.transfers.push({id:'regional-voyage-1:arrival',regionId:'site:haven',delta:50,at:f.s.elapsed});
 assert.match(view(f.s,f.api).operations.find(x=>x.id===o.id).description,/0 people actually delivered/);
 f.s.planetaryCivilization.migrationReceipts.push({receiptId:'regional-voyage-2:consent',agreementId:charter.id,count:50});
 f.s.planetaryScale.transfers.push({id:'regional-voyage-2:departure',regionId:'site:granary',delta:-50,at:f.s.elapsed});
 assert.match(view(f.s,f.api).operations.find(x=>x.id===o.id).description,/0 people actually delivered/);
 f.s.planetaryScale.transfers.push({id:'regional-voyage-2:arrival',regionId:'site:haven',delta:49,at:f.s.elapsed});
 assert.match(view(f.s,f.api).operations.find(x=>x.id===o.id).description,/49 people actually delivered/);
});
test('legacy false abandonment migrates once to decline without rewriting accepted failures or input',()=>{
 const f=fixture(),o=open(f);action(f.s,'life-engagement-abandon',{id:o.id},f.api);
 const raw=structuredClone(f.s.planetaryEngagement);raw.operations[0].status='abandoned';delete raw.operations[0].negotiation;raw.institutions[0].broken=1;const input=structuredClone(raw);
 const restored=restorePlanetaryEngagement(raw,f.s,f.api);assert.equal(restored.operations[0].status,'declined');assert.equal(restored.institutions[0].broken,0);assert.deepEqual(raw,input);
 assert.deepEqual(restorePlanetaryEngagement(restored,f.s,f.api),restored);
});
test('counteroffers recheck population, native refusal and memory before accepting and views stay pure',()=>{
 const f=fixture(),o=open(f,'conversion');assert.equal(action(f.s,'life-engagement-choose',{id:o.id,choice:'commit'},f.api).ok,true);
 const before=structuredClone(f.s);view(f.s,f.api);assert.deepEqual(f.s,before);
 f.t.population=0;assert.equal(action(f.s,'life-engagement-choose',{id:o.id,choice:'reserve'},f.api).ok,false);assert.equal(o.status,'counteroffer');assert.equal(f.s.planetaryCivilization.agreements.length,0);
 const g=fixture(),service=open(g);g.s.planetaryEngagement.institutions[0].promises.push({status:'broken'});action(g.s,'life-engagement-choose',{id:service.id,choice:'commit'},g.api);
 assert.equal(quote(g.s,'life-engagement-choose',{id:service.id,choice:'supply'},g.api).ok,false);assert.equal(quote(g.s,'life-engagement-choose',{id:service.id,choice:'reserve'},g.api).ok,true);
});
