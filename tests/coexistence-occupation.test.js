import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {paidGroup} from './helpers/force-fixtures.js';
import * as dominion from '../src/dominion.js';
import * as sovereignty from '../src/hunger-sovereignty.js';
import * as incorporation from '../src/hunger-incorporation.js';
import {recordLifeAccountOutcome} from '../src/life-account.js';
import {createCoexistenceOccupation as create,restoreCoexistenceOccupation as restore,coexistenceOccupationAction as action,coexistenceOccupationActionQuote as quote,coexistenceOccupationTick as tick,coexistenceOccupationView as view,coexistenceOccupationEffects as effects,coexistenceOccupationGuard as guard,coexistenceOccupationNativeCompleted as completed} from '../src/coexistence-occupation.js';
const at=(s,id='marsh')=>s.sites.find(t=>t.id===id);
const clone=structuredClone;
const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
const act=(s,kind,p={},a=api())=>action(s,`life-coexistence-occupation-${kind}`,{siteId:'marsh',...p},a);
function api(overrides={}){
 const a={attention:()=>100,usedAttention:()=>0,authorityReason:()=>'',nativeTargetVisible:()=>true,coexistenceOccupationNativeReady:true,recordLifeAccountOutcome,coexistenceOccupationNativeCompleted:completed,...overrides};
 a.nativeQuote=(s,action,p)=>{
   if(['dominion-terms','dominion-accept'].includes(action))return dominion.dominionTermsActionQuote(s,action,p,a);
   if(['dominion-reconcile','dominion-consume'].includes(action)){
     const kind=action.slice(9),t=at(s,p.siteId),d=dominion.DOMINION_TERMS[kind],row=dominion.dominionView(s,a).regions.find(r=>r.siteId===t.id),reason=row?.actions[kind]|| (t.biomass<d.cost?'Insufficient local biomass.':'');return {ok:!reason,reason,cost:d.cost,duration:d.duration};
   }
   if(action.startsWith('life-hunger-policy-')){const reason=sovereignty.hungerSovereigntyReason(s,action,p,a),kind=action.slice('life-hunger-policy-'.length);return {ok:!reason,reason,cost:({quota:30,enforce:40,'breach-quota':60})[kind]||0,duration:kind==='quota'?45:0};}
   if(action.startsWith('life-incorporation-'))return incorporation.hungerIncorporationActionQuote(s,action,p,a);
   return {ok:false,reason:'No native adapter.'};
 };
 a.nativeAction=(s,action,p)=>action.startsWith('dominion-')?dominion.dominionAction(s,action,p,a):action.startsWith('life-incorporation-')?incorporation.hungerIncorporationAction(s,action,p,a):sovereignty.hungerSovereigntyAction(s,action,p,a);
 return a;
}
function fixture(){
 const s=createGame();s.elapsed=1;s.campaign.act=3;s.discoveries.push('rooting','sovereignty','language');s.campaign.policies.authority='rule';
 Object.assign(s.hungerSovereignty,{strategy:'conversion',government:'dominion'});
 const t=at(s);Object.assign(t,{owned:true,discovered:true,owner:'cities',health:1,ruined:false,biomass:50000,feedstock:10000,population:100,industry:10,organs:{feeder:1,cortex:1},organCosts:{feeder:[15],cortex:[45]}});
 const g=paidGroup(s,'warden','marsh',{fundingSiteId:'marsh',count:10,biomass:500});s.testGarrison=g.id;
 s.campaign.factions.cities.biomass=5000;s.campaign.factions.cities.relation=60;s.campaign.factions.cities.treaty=true;
 const a=api();assert(dominion.dominionAction(s,'dominion-appropriate',{siteId:t.id,confirm:true},a).ok);
 s.elapsed+=120;const f={dominionRates:Object.fromEntries(s.dominion.jobs.map(j=>[j.id,{rate:1}]))};dominion.dominionTick(s,f,120,a);
 assert(dominion.dominionOccupation(s,t));s.coexistenceOccupation=create(s);return s;
}
function step(s,seconds=1,a=api(),supplied=true){
 const jobs=[...s.dominion.jobs];const expected=effects(s,'marsh').biomassDemand,old=at(s).biomass;s.elapsed+=seconds;
 const f={siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{service:supplied?1:0,maintenanceFactor:supplied?1:0,dominionUpkeep:supplied?dominion.dominionBiomassDemand(s,t):0,dominionUpkeepDemand:dominion.dominionBiomassDemand(s,t),hungerIncorporationUpkeep:supplied?incorporation.hungerIncorporationBiomassDemand(s,t):0,coexistenceOccupationUpkeep:supplied&&t.id==='marsh'?expected:0}])),dominionRates:Object.fromEntries(s.dominion.jobs.map(j=>[j.id,{rate:supplied?1:0}])),hungerRates:Object.fromEntries(s.hungerIncorporation.jobs.map(j=>[j.id,{rate:supplied?1:0}]))};
 // This harness supplies the forecast's actual admin debit, just as engine's
 // local biomassRate does. The occupation module itself must never pay it twice.
 if(supplied){at(s).biomass-=expected*seconds;s.stats.spent+=expected*seconds;}
 dominion.dominionTick(s,f,seconds,a);
 // The integration patch installs this exact native completion callback. The
 // focused module tests emulate the callback using the original native job.
 for(const j of jobs)if(j.progress>=j.duration&&!s.dominion.jobs.includes(j))completed(s,j);
 incorporation.hungerIncorporationTick(s,f,seconds,a);sovereignty.hungerSovereigntyTick(s,f,seconds,a);tick(s,f,seconds,a);return {f,old};
}
function inspect(s,a=api()){const r=act(s,'inspect',{},a);assert(r.ok,r.reason||r.message);step(s,45,a);const record=s.coexistenceOccupation.sites.at(-1);assert.equal(record.inspections.length,1);return record;}

test('old-save migration is neutral, detached and rejects malformed schema',()=>{
 const s=fixture(),before=clone(s),m=restore(undefined,s);assert.deepEqual(m,create(s));assert.deepEqual(s,before);assert.deepEqual(restore(clone(m),s),m);
 for(const change of [r=>r.version=4,r=>r.serial=1,r=>r.extra=0,r=>r.sites={},r=>r.createdAt=-1,r=>r.lastTickAt=Infinity]){const r=clone(m);change(r);assert.throws(()=>restore(r,s));}
});

test('preview is pure and a real paid native inspection reveals no shortage until completion',()=>{
 const s=fixture(),a=api(),before=clone(s),v=view(freeze(clone(s)),a);assert.deepEqual(s,before);assert.equal(v.sites[0].actions.length,1);assert.equal(v.sites[0].narrative.some(n=>n.id==='concealed'),true);
 const t=at(s),cash=t.biomass;assert(act(s,'inspect',{},a).ok);assert.equal(t.biomass,cash-30);assert.equal(t.population,100);assert.equal(s.coexistenceOccupation.sites[0].inspections.length,0);
 step(s,44,a);assert.equal(s.coexistenceOccupation.sites[0].inspections.length,0);step(s,1,a);assert.equal(s.coexistenceOccupation.sites[0].inspections.length,1);assert.equal(view(s,a).sites[0].narrative.some(n=>n.id==='sound'),true);assert.deepEqual(restore(clone(s.coexistenceOccupation),s),s.coexistenceOccupation);
});

test('cancelled inspection cannot earn a report from later identical native terms',()=>{
 const s=fixture(),a=api();assert(act(s,'inspect',{},a).ok);const original=s.dominion.jobs[0];assert(dominion.dominionAction(s,'dominion-cancel',{id:original.id},a).ok);
 assert(dominion.dominionAction(s,'dominion-terms',{siteId:'marsh',terms:original.terms},a).ok);step(s,45,a);
 const r=s.coexistenceOccupation.sites[0];assert.equal(r.inspections.length,0);assert.equal(r.bindings[0].status,'interrupted');assert.deepEqual(restore(clone(s.coexistenceOccupation),s),s.coexistenceOccupation);
});

test('paid protection has native cost and upkeep, restores output, and grants no civic consent',()=>{
 const s=fixture(),a=api(),r=inspect(s,a),t=at(s),before=t.biomass;assert.equal(effects(s,t).industryMultiplier,.78);assert(act(s,'protect',{},a).ok);assert.equal(t.biomass,before-30);step(s,45,a);
 assert.equal(s.dominion.regions.marsh.service,'generous');assert.equal(s.dominion.regions.marsh.extraction,15);assert.equal(effects(s,t).industryMultiplier,1);assert.equal(dominion.dominionBiomassDemand(s,t),.1);assert.equal(dominion.dominionServiceDemand(s,t),3);assert.equal(effects(s,t).biomassDemand,.04);assert.equal(t.population,100);assert(dominion.dominionOccupation(s,t));
 const beforeQuote=dominion.dominionIndustry(s,t,{institutionsEffects:()=>({industryMultiplier:1}),regionalDevelopmentEffects:()=>({industryMultiplier:1})});
 s.forces.groups.find(g=>g.id===s.testGarrison).biomass=0;step(s,60,a);assert.equal(effects(s,t).industryMultiplier,.6);
 const afterQuote=dominion.dominionIndustry(s,t,{institutionsEffects:()=>({industryMultiplier:effects(s,t).industryMultiplier}),regionalDevelopmentEffects:()=>({industryMultiplier:1})});assert.equal(afterQuote.total,beforeQuote.total*.6);assert(view(s,a).sites[0].narrative.some(n=>n.id==='protectionLost'));assert.deepEqual(restore(clone(s.coexistenceOccupation),s),s.coexistenceOccupation);
});

test('supply failure creates concealed shortage; reinspection reveals a dated real deficit',()=>{
 const s=fixture(),a=api();inspect(s,a);step(s,120,a,false);assert.equal(effects(s,'marsh').industryMultiplier,.6);assert(act(s,'inspect',{},a).ok);step(s,45,a,true);
 const r=s.coexistenceOccupation.sites[0],report=r.inspections.at(-1);assert(report.neglectSeconds>=60);assert(view(s,a).sites[0].narrative.some(n=>n.id==='shortage'));assert.equal(report.population,100);assert.deepEqual(restore(clone(s.coexistenceOccupation),s),s.coexistenceOccupation);
});

test('stable ruthless administration sustains paid native services with a real 65 percent claim',()=>{
 const s=fixture(),a=api(),r=inspect(s,a);assert(act(s,'administer',{},a).ok);step(s,45,a);step(s,90,a);
 assert.equal(s.dominion.regions.marsh.extraction,65);assert.equal(s.dominion.regions.marsh.autonomy,'command');assert.equal(r.stableSeconds,90);assert.equal(effects(s,'marsh').industryMultiplier,.9);assert(view(s,a).sites[0].narrative.some(n=>n.id==='stable'));assert(dominion.dominionOccupation(s,'marsh'));assert.deepEqual(restore(clone(s.coexistenceOccupation),s),s.coexistenceOccupation);
});

test('restrained quota transfers actual civic funds without inventing income or people',()=>{
 const s=fixture(),a=api();inspect(s,a);const t=at(s),industry=t.industry,pop=t.population,bank=s.campaign.factions.cities.biomass;
 assert(act(s,'quota',{amount:5},a).ok);assert.equal(s.hungerSovereignty.tributes.marsh.paid,0);step(s,45,a);step(s,420,a);
 assert.equal(s.hungerSovereignty.tributes.marsh.paid,5);assert.equal(s.campaign.factions.cities.biomass,bank-5);assert.equal(t.industry,industry);assert.equal(t.population,pop);assert.deepEqual(restore(clone(s.coexistenceOccupation),s),s.coexistenceOccupation);
});

test('excess quotas damage productive industry; enforcement takes only real arrears',()=>{
 const s=fixture(),a=api();inspect(s,a);const t=at(s);s.campaign.factions.cities.biomass=100;assert(act(s,'quota',{amount:100},a).ok);step(s,45,a);step(s,420,a);
 const q=s.hungerSovereignty.tributes.marsh;assert(q.arrears>0);assert(t.industry<10);const before=t.industry,bank=s.campaign.factions.cities.biomass,paid=q.paid,arrears=q.arrears;
 assert(act(s,'enforce',{confirm:true},a).ok);assert.equal(t.industry,before*.97);assert.equal(q.paid-paid,Math.min(bank,arrears));assert(view(s,a).sites[0].narrative.some(n=>n.id==='pressure'));assert.deepEqual(restore(clone(s.coexistenceOccupation),s),s.coexistenceOccupation);
});

test('limited feeding removes one native census slice and cannot repeat within a cycle',()=>{
 const s=fixture(),a=api();inspect(s,a);const t=at(s),cash=t.biomass;assert.equal(act(s,'feed-sparing',{count:11,confirm:true},a).ok,false);assert(act(s,'feed-sparing',{count:10,confirm:true},a).ok);assert.equal(t.population,100);assert.equal(t.biomass,cash-80);step(s,65,a);
 assert.equal(t.population,90);assert.equal(t.industry,9);assert.equal(s.lifeAccount.receipts.filter(e=>e.outcome==='consumed').reduce((n,e)=>n+e.people,0),10);assert.equal(act(s,'feed-sparing',{count:9,confirm:true},a).ok,false);assert(view(s,a).sites[0].narrative.some(n=>n.id==='sparing'));assert.deepEqual(restore(clone(s.coexistenceOccupation),s),s.coexistenceOccupation);
});

test('large feeding makes a one-time meal and ruins the same productive basis',()=>{
 const s=fixture(),a=api();inspect(s,a);assert(act(s,'feed-ruin',{count:50,confirm:true},a).ok);step(s,85,a);
 assert.equal(at(s).population,50);assert.equal(at(s).industry,5);assert.equal(s.hungerIncorporation.jobs.at(-1).yielded,1250);assert(view(s,a).sites[0].narrative.some(n=>n.id==='ruin'));const before=clone(s.sites);step(s,200,a);assert.equal(at(s).population,50);assert.equal(at(s).industry,5);assert.deepEqual(restore(clone(s.coexistenceOccupation),s),s.coexistenceOccupation);
});

test('living incorporation keeps existing residents and adds only native support obligations',()=>{
 const s=fixture(),a=api();inspect(s,a);assert(act(s,'incorporate',{count:10,confirm:true},a).ok);step(s,90,a);
 assert.equal(at(s).population,100);assert.equal(s.hungerIncorporation.batches[0].count,10);assert.equal(s.hungerIncorporation.batches[0].coercive,true);assert.equal(incorporation.hungerIncorporationBiomassDemand(s,at(s)),.1);assert(view(s,a).sites[0].narrative.some(n=>n.id==='incorporation'));assert.deepEqual(restore(clone(s.coexistenceOccupation),s),s.coexistenceOccupation);
});

test('finite district consumption is grounded in native finite stock and life-account destruction',()=>{
 const s=fixture(),a=api();inspect(s,a);const ground=at(s).feedstock;assert(act(s,'consume',{confirm:true},a).ok);assert.equal(at(s).feedstock,ground-1200);step(s,180,a);
 assert.equal(at(s).population,0);assert.equal(at(s).industry,0);assert.equal(s.dominion.regions.marsh.consumed,1200);assert.equal(s.lifeAccount.receipts.find(e=>e.outcome==='destroyed').people,100);assert.deepEqual(effects(s,'marsh'),{industryMultiplier:1,biomassDemand:0,serviceDemand:0});assert(view(s,a).sites[0].narrative.some(n=>n.id==='consumed'));assert.deepEqual(restore(clone(s.coexistenceOccupation),s),s.coexistenceOccupation);
});

test('reconciliation must restore real civic authority before negotiated compensation and production',()=>{
 const s=fixture(),a=api();inspect(s,a);assert.equal(act(s,'negotiate',{},a).ok,false);assert(act(s,'reconcile',{},a).ok);step(s,120,a);assert.equal(dominion.dominionOccupation(s,'marsh'),null);assert.equal(at(s).owner,'cities');
 s.campaign.factions.cities.relation=60;s.campaign.factions.cities.treaty=true;s.governance.agreements.push({kind:'access',status:'active',participants:['player','cities'],siteIds:['marsh']});
 assert(act(s,'negotiate',{},a).ok);const offer=s.dominion.offers.find(o=>o.siteId==='marsh'),bank=s.campaign.factions.cities.biomass;
 assert(act(s,'accept',{offerId:offer.id},a).ok);step(s,offer.duration,a);assert.equal(offer.status,'completed');assert.equal(s.campaign.factions.cities.biomass,bank+offer.compensation);assert.equal(s.dominion.regions.marsh.autonomy,'independent');assert.equal(s.dominion.regions.marsh.extraction,15);assert(view(s,a).sites[0].narrative.some(n=>n.id==='negotiated'));assert.deepEqual(restore(clone(s.coexistenceOccupation),s),s.coexistenceOccupation);
});

test('invisible and separated authority leaks neither live conditions nor commands',()=>{
 const s=fixture(),a=api();inspect(s,a);const hidden=api({nativeTargetVisible:()=>false}),before=clone(s),v=view(freeze(clone(s)),hidden);assert.equal(v.sites[0].current,false);assert.equal(v.sites[0].actions.length,0);assert.equal(v.sites[0].metrics.length,0);assert.equal(v.sites[0].narrative.length,0);assert.equal(v.history.length,0);assert(v.sites[0].history.every(h=>h.kind.endsWith('-funded')));assert.equal(act(s,'protect',{},hidden).ok,false);
 const separated=api({authorityReason:()=> 'This body has separate authority.'});assert.equal(act(s,'protect',{},separated).ok,false);assert.deepEqual(s,before);
});

test('denied native calls, missing hooks and unsupported commands have no side effects',()=>{
 const s=fixture(),before=clone(s);for(const a of [api({coexistenceOccupationNativeReady:false}),{nativeTargetVisible:()=>true}, {...api(),nativeAction:()=>({ok:false,message:'Denied'})}])assert.equal(act(s,'inspect',{},a).ok,false);
 assert.equal(action(s,'unrelated',{},api()),null);assert.equal(guard(s,'unrelated',{},api()),'');assert.equal(act(s,'unknown',{},api()).ok,false);assert.deepEqual(s,before);
});

test('strict restore rejects fabricated completions, census, dates, native references and snapshots',()=>{
 const s=fixture(),a=api();inspect(s,a);const model=s.coexistenceOccupation;
 for(const change of [r=>r.sites[0].population=100,r=>r.sites[0].bindings[0].nativeId='dominion-99999',r=>r.sites[0].bindings[0].cost=0,r=>r.sites[0].inspections[0].at--,r=>r.sites[0].inspections[0].industry++,r=>r.sites[0].bindings[0].startedAt++,r=>r.sites.push(clone(r.sites[0])),r=>r.sites[0].history.push({kind:'consume-completed',at:s.elapsed,bindingId:r.sites[0].bindings[0].id}),r=>r.sites[0].upkeepPaid=1e6]){const raw=clone(model);change(raw);assert.throws(()=>restore(raw,s));}
});

test('ending freezes module, native callbacks and repeated elapsed ticks',()=>{
 const s=fixture(),a=api();assert(act(s,'inspect',{},a).ok);s.ending={id:'test'};const before=clone(s);tick(s,{},999,a);completed(s,{...s.dominion.jobs[0],progress:45});assert.equal(act(s,'protect',{},a).ok,false);assert.deepEqual(s,before);
 delete s.ending;step(s,45,a);const after=clone(s.coexistenceOccupation);tick(s,{},45,a);assert.deepEqual(s.coexistenceOccupation,after);
});

test('a reconquest cannot inherit the old occupation’s inspection or protection',()=>{
 const s=fixture(),a=api();inspect(s,a);assert(act(s,'protect',{},a).ok);step(s,45,a);s.elapsed++;
 s.forces.occupations[0].establishedAt=s.elapsed;s.dominion.regions.marsh.epoch=s.elapsed;
 assert.deepEqual(effects(s,'marsh'),{industryMultiplier:1,biomassDemand:0,serviceDemand:0});assert.equal(act(s,'feed-sparing',{count:5,confirm:true},a).ok,false);assert.equal(view(s,a).sites[0].actions.length,1);
 inspect(s,a);assert.equal(s.coexistenceOccupation.sites.length,2);assert.equal(effects(s,'marsh').industryMultiplier,.78);assert.deepEqual(restore(clone(s.coexistenceOccupation),s),s.coexistenceOccupation);
});

test('quota funding, same-frame cancellation and refiling retain exact separate work proof',()=>{
 const s=fixture(),a=api();inspect(s,a);assert(act(s,'quota',{amount:5},a).ok);let r=s.coexistenceOccupation.sites[0];assert.equal(r.bindings.at(-1).status,'funded');assert.deepEqual(restore(clone(s.coexistenceOccupation),s),s.coexistenceOccupation);
 const first=r.bindings.at(-1);assert(act(s,'end-quota',{},a).ok);assert(act(s,'quota',{amount:5},a).ok);const second=r.bindings.at(-1);assert.notEqual(first.nativeId,second.nativeId);step(s,45,a);assert.equal(first.status,'interrupted');assert.equal(second.status,'completed');assert.equal(s.hungerSovereignty.tributes.marsh.paid,0);assert.deepEqual(restore(clone(s.coexistenceOccupation),s),s.coexistenceOccupation);
});

test('unrelated or premature native callback cannot mint an inspection',()=>{
 const s=fixture(),a=api();assert(act(s,'inspect',{},a).ok);const j=s.dominion.jobs[0],before=clone(s.coexistenceOccupation);completed(s,j);completed(s,{...j,id:'dominion-9999',progress:j.duration});completed(s,{...j,progress:j.duration});assert.deepEqual(s.coexistenceOccupation,before);
});

test('clerks require their promised civic upkeep as well as the occupation office fee',()=>{
 const s=fixture(),a=api(),r=inspect(s,a);assert(act(s,'protect',{},a).ok);step(s,45,a);s.elapsed+=60;
 tick(s,{siteRates:{marsh:{service:1,maintenanceFactor:1,coexistenceOccupationUpkeep:.04,dominionUpkeep:0,dominionUpkeepDemand:.1}}},60,a);
 assert.equal(r.neglectSeconds,60);assert.equal(effects(s,'marsh').industryMultiplier,.6);assert(view(s,a).sites[0].narrative.some(n=>n.id==='protectionLost'));
});

test('save immediately after external native cancellation remains valid without inventing completion',()=>{
 const s=fixture(),a=api();assert(act(s,'inspect',{},a).ok);assert(dominion.dominionAction(s,'dominion-cancel',{id:s.dominion.jobs[0].id},a).ok);
 s.coexistenceOccupation=restore(clone(s.coexistenceOccupation),s);assert.equal(s.coexistenceOccupation.sites[0].inspections.length,0);step(s,1,a);assert.equal(s.coexistenceOccupation.sites[0].bindings[0].status,'interrupted');
 inspect(s,a);assert(act(s,'quota',{amount:5},a).ok);assert(sovereignty.hungerSovereigntyAction(s,'life-hunger-policy-end-quota',{siteId:'marsh'},a).ok);s.coexistenceOccupation=restore(clone(s.coexistenceOccupation),s);step(s,1,a);assert.equal(s.coexistenceOccupation.sites[0].bindings.at(-1).status,'interrupted');
});
