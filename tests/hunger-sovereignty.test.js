import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {createAccessAgreement,createDaughterCompact} from '../src/governance.js';
import {createHungerSovereignty,restoreHungerSovereignty,hungerSovereigntyAction,hungerSovereigntyReason,hungerSovereigntyTick,hungerSovereigntyView,hungerSovereigntyEffects,hungerSovereigntyHistory,hungerSovereigntyEvidence,HUNGER_PAIRINGS,HUNGER_FEEDING_CYCLE} from '../src/hunger-sovereignty.js';
import {hungerSovereigntyPanel} from '../src/hunger-sovereignty-ui.js';
const at=(s,id)=>s.sites.find(t=>t.id===id);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} versus ${b}`);
const f=s=>({siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{service:1,maintenanceFactor:1}]))});
const api={note(){},route:(s,a,b)=>a===b||at(s,a)?.neighbors.includes(b)?[a,b]:null};
function fixture(){const s=createGame();s.campaign.act=4;s.hungerSovereignty=createHungerSovereignty();s.selectedSite='hollow';for(const id of ['hollow','marsh'])Object.assign(at(s,id),{owned:true,discovered:true,health:1,biomass:10000,reserve:80});return s;}
function command(s,suffix,p={}){const r=hungerSovereigntyAction(s,`life-hunger-policy-${suffix}`,p,api);assert.equal(r.ok,true,r.message);return r;}
function tick(s,dt=1,forecast=f(s)){s.elapsed+=dt;hungerSovereigntyTick(s,forecast,dt,api);}
function choose(s,kind,id,sourceId='hollow'){command(s,kind,{id,sourceId});tick(s,s.hungerSovereignty.pending.duration);}
function subject(s,id='granary'){const t=at(s,id);Object.assign(t,{owned:true,discovered:true,health:1,biomass:10000,administration:'rule',population:100000,industry:100});s.forces.occupations.push({siteId:id,actorId:'player',previousOwner:t.owner,resistance:20,establishedAt:s.elapsed});s.forces.groups.push({id:`fixture-${id}`,actorId:'player',location:{kind:'site',siteId:id},biomass:100,readiness:1,capital:[100]});return t;}
function partner(s,id='metropolis'){const t=at(s,id);Object.assign(t,{owned:true,discovered:true,health:1,biomass:10000});createAccessAgreement(s,t.owner);return t;}
function daughter(s){const d={id:'daughter-1',name:'Aster',siteId:'marsh',status:'independent',holdings:['marsh'],loyalty:90,grievance:0,history:[],discoveries:[]};s.campaign.daughters.push(d);createDaughterCompact(s,d);return d;}
function ship(s){s.fleet.vessels.push({id:'fixture-ark',ownerId:'player',controllerId:'player',role:'ark',body:{built:true,capital:200,location:'hollow'}});}
const restore=s=>assert.deepEqual(restoreHungerSovereignty(structuredClone(s.hungerSovereignty),s),s.hungerSovereignty);

test('initial policy is uncommitted and all guard/view helpers are pure',()=>{const s=fixture(),before=structuredClone(s);assert.equal(s.hungerSovereignty.strategy,null);assert.equal(s.hungerSovereignty.government,null);assert.equal(hungerSovereigntyReason(s,'life-hunger-policy-strategy',{id:'cultivation'},api),'');const v=hungerSovereigntyView(s,api,f(s));hungerSovereigntyEffects(s,'hollow');hungerSovereigntyEvidence(s);hungerSovereigntyHistory(s);assert.equal(v.strategies.length,4);assert.equal(v.governments.length,4);assert.deepEqual(s,before);restore(s);});

test('transitions pay real local capital and time, retain prior policy and refund only unused work',()=>{const s=fixture(),t=at(s,'hollow'),before=t.biomass;command(s,'strategy',{id:'cultivation'});near(t.biomass,before-90);assert.equal(s.hungerSovereignty.strategy,null);assert.equal(hungerSovereigntyEffects(s,t).serviceDemand,1);tick(s,20);restore(s);assert.equal(s.hungerSovereignty.pending.progress,20);tick(s,20,{siteRates:{hollow:{service:0,maintenanceFactor:1}}});assert.equal(s.hungerSovereignty.pending.progress,20);command(s,'cancel');near(t.biomass,before-30);near(s.stats.recovered,60);assert.equal(s.hungerSovereignty.strategy,null);restore(s);choose(s,'strategy','cultivation');assert.equal(s.campaign.policies.feed,'cultivate');command(s,'strategy',{id:'conversion'});assert.equal(s.hungerSovereignty.strategy,'cultivation');assert.equal(hungerSovereigntyEffects(s,t).feedPolicy,'cultivate');assert.match(hungerSovereigntyReason(s,'policy-feed',{id:'consume'}),/paid strategy/);tick(s,120);assert.equal(s.hungerSovereignty.strategy,'conversion');assert.equal(s.hungerSovereignty.history.filter(h=>h.outcome==='completed').length,2);restore(s);});

test('a changed source or vanished prerequisite suspends paid work without stealing reserves',()=>{const s=fixture();ship(s);command(s,'strategy',{id:'migratory'});const before=at(s,'hollow').biomass;s.fleet.vessels=[];tick(s,90);assert.equal(s.hungerSovereignty.pending.progress,0);assert.equal(at(s,'hollow').biomass,before);ship(s);tick(s,30);const d=daughter(s);d.holdings.push('hollow');tick(s,90);assert.equal(s.hungerSovereignty.pending.progress,30);assert.match(hungerSovereigntyReason(s,'life-hunger-policy-cancel'),/command/);command(s,'abandon');assert.equal(at(s,'hollow').biomass,before);restore(s);});

test('Unified Mind never absorbs independent minds and Commonwealth depends on actual consent',()=>{const s=fixture(),d=daughter(s),before=structuredClone(d);assert.match(hungerSovereigntyReason(s,'life-hunger-policy-government',{id:'unified'}),/separate minds/);choose(s,'government','commonwealth');assert.deepEqual(d,before);assert.match(hungerSovereigntyReason(s,'life-hunger-swarm-assimilate',{siteId:'marsh'}),/member/);assert.equal(hungerSovereigntyEffects(s,'marsh').serviceDemand,0);s.governance.agreements[0].status='ended';assert.match(hungerSovereigntyView(s,api,f(s)).government.reason,/compact/);choose(s,'government','unified');assert.equal(d.status,'independent');assert.deepEqual(d.holdings,['marsh']);restore(s);});

test('Partnership protects its actual members but permits conflict with unrelated external targets',()=>{const s=fixture(),p=partner(s);choose(s,'government','partnership');assert.match(hungerSovereigntyReason(s,'life-hunger-swarm-assimilate',{siteId:p.id}),/Partnership member/);assert.equal(hungerSovereigntyReason(s,'life-hunger-swarm-assimilate',{siteId:'saltfront'}),'');choose(s,'strategy','conversion');assert.equal(hungerSovereigntyEffects(s,p).feedPolicy,'mixed');assert.equal(hungerSovereigntyEffects(s,'hollow').feedPolicy,'consume');restore(s);});

test('Dominion requires living subjects, permits conversion and forbids devouring its last subject',()=>{const s=fixture();assert.match(hungerSovereigntyReason(s,'life-hunger-policy-government',{id:'dominion'}),/surviving/);const t=subject(s);choose(s,'government','dominion');choose(s,'strategy','conversion');assert.equal(hungerSovereigntyEffects(s,t).feedPolicy,'mixed');assert.equal(hungerSovereigntyEffects(s,'hollow').feedPolicy,'consume');assert.match(hungerSovereigntyReason(s,'life-hunger-swarm-assimilate',{siteId:t.id}),/last surviving/);subject(s,'saltfront');assert.equal(hungerSovereigntyReason(s,'life-hunger-swarm-assimilate',{siteId:t.id}),'');assert.equal(s.hungerSovereignty.government,'dominion');restore(s);});

test('parasitism uses existing productive flow, has distinct costs and never mints biomass',()=>{const s=fixture(),t=subject(s);choose(s,'strategy','parasitism');const before=structuredClone(s),e=hungerSovereigntyEffects(s,t);assert.equal(e.gatherMultiplier,.55);assert.equal(e.industryTransferShare,.15);assert.equal(e.regenMultiplier,1.5);assert.deepEqual(s,before);tick(s,10,{...f(s),controlledIncome:{[t.id]:.2}});near(t.biomass,before.sites.find(x=>x.id===t.id).biomass);assert.equal(hungerSovereigntyEvidence(s).hosts[0].received,2);s.stats.gathered+=2;restore(s);t.population=0;assert.equal(hungerSovereigntyEffects(s,t).industryTransferShare,0);assert.equal(hungerSovereigntyEvidence(s).hosts.length,0);});

test('all 16 pairings have distinct identities and two paid, concrete operating alternatives',()=>{assert.equal(Object.keys(HUNGER_PAIRINGS).length,16);assert.equal(new Set(Object.values(HUNGER_PAIRINGS).map(p=>p.name)).size,16);for(const d of Object.values(HUNGER_PAIRINGS)){assert.equal(d.choices.length,2);assert.notDeepEqual(d.choices[0].effects,d.choices[1].effects);assert.match(d.id,/^(cultivation|parasitism|migratory|conversion)-(unified|dominion|partnership|commonwealth)$/);}const s=fixture();choose(s,'strategy','cultivation');choose(s,'government','unified');const before=at(s,'hollow').biomass;command(s,'pairing',{id:'cultivation-unified',choice:'deep-roots'});near(at(s,'hollow').biomass,before-25);const first=hungerSovereigntyEffects(s,'hollow');command(s,'pairing',{choice:'rapid-crops'});const second=hungerSovereigntyEffects(s,'hollow');assert.ok(first.regenMultiplier>second.regenMultiplier);assert.ok(second.gatherMultiplier>first.gatherMultiplier);assert.equal(s.hungerSovereignty.pairingPaid,50);restore(s);});

test('weekly quotas require paid supplied administration and debit actual host treasuries',()=>{const s=fixture(),t=subject(s);choose(s,'government','dominion');choose(s,'strategy','conversion');const b=s.campaign.factions[t.owner];b.biomass=500;const material=t.biomass+b.biomass;command(s,'quota',{siteId:t.id,amount:100});assert.equal(s.hungerSovereignty.tributes[t.id].amount,0);near(t.biomass+b.biomass,material-30);tick(s,45);const q=s.hungerSovereignty.tributes[t.id];assert.equal(q.amount,100);assert.equal(q.paid,0);restore(s);tick(s,HUNGER_FEEDING_CYCLE-1);assert.equal(q.paid,0);tick(s,1);assert.equal(q.paid,100);assert.equal(b.biomass,400);near(t.biomass+b.biomass,material-30);assert.equal(q.cycles,1);assert.equal(q.arrears,0);assert.equal(t.population,100000);restore(s);});

test('arrears, enforcement and relief preserve balances and make overextraction damage the host',()=>{const s=fixture(),t=subject(s);choose(s,'government','dominion');const b=s.campaign.factions[t.owner];b.biomass=110;command(s,'quota',{siteId:t.id,amount:500});tick(s,45);tick(s,HUNGER_FEEDING_CYCLE);const q=s.hungerSovereignty.tributes[t.id];assert.equal(q.paid,30);assert.equal(q.arrears,470);assert.equal(q.missed,1);const industry=t.industry,before=t.biomass+b.biomass;command(s,'enforce',{siteId:t.id});near(t.biomass+b.biomass,before-40);near(t.industry,industry*.97);assert.equal(b.biomass,0);assert.equal(q.paid,110);assert.equal(q.arrears,390);command(s,'relief',{siteId:t.id,amount:150});assert.equal(q.arrears,240);assert.equal(q.forgiven,150);near(q.invoiced,q.paid+q.arrears+q.forgiven);restore(s);command(s,'end-quota',{siteId:t.id});tick(s,HUNGER_FEEDING_CYCLE);assert.equal(q.cycles,1);assert.equal(q.arrears,240);restore(s);});

test('tribute collection suspends without its actual garrison, services or current Dominion',()=>{const s=fixture(),t=subject(s);choose(s,'government','dominion');command(s,'quota',{siteId:t.id,amount:100});tick(s,45);const q=s.hungerSovereignty.tributes[t.id];s.forces.groups[0].biomass=0;tick(s,420);assert.equal(q.clock,0);s.forces.groups[0].biomass=100;tick(s,420,{siteRates:{[t.id]:{service:0,maintenanceFactor:1}}});assert.equal(q.clock,0);choose(s,'government','unified');const clock=q.clock;tick(s,420);assert.equal(q.clock,clock);assert.equal(q.active,true);assert.match(hungerSovereigntyView(s,api,f(s)).tributes.records[0].reason,/suspended/);restore(s);});

test('quota revision preserves prior receipts and returns only unused paid administration',()=>{const s=fixture(),t=subject(s);choose(s,'government','dominion');command(s,'quota',{siteId:t.id,amount:100});tick(s,45);tick(s,420);const q=s.hungerSovereignty.tributes[t.id],paid=q.paid;command(s,'quota',{siteId:t.id,amount:50});tick(s,15);assert.equal(q.amount,100);const stock=t.biomass;command(s,'end-quota',{siteId:t.id});near(t.biomass,stock+20);assert.equal(q.paid,paid);near(q.workRecovered,20);restore(s);});

test('legacy adoption creates no payment, invented date, achievement or current government from labels alone',()=>{const s=fixture();s.campaign.policies={feed:'consume',authority:'rule',mind:'central'};const r=restoreHungerSovereignty(undefined,s,true);assert.equal(r.strategy,'conversion');assert.equal(r.strategyOrigin,'legacy');assert.equal(r.strategyAt,null);assert.equal(r.government,null);assert.deepEqual(r.history,[]);assert.equal(r.committed,0);subject(s);assert.equal(restoreHungerSovereignty(undefined,s,true).government,'dominion');s.campaign.policies.feed='mixed';assert.equal(restoreHungerSovereignty(undefined,s,true).strategy,null);});

test('native restoration rejects forged choices, payments, phantom political history and quota imbalance',()=>{const s=fixture();subject(s);choose(s,'government','dominion');command(s,'quota',{siteId:'granary',amount:100});tick(s,45);tick(s,420);restore(s);for(const mutate of [x=>x.strategy='magic',x=>x.committed=0,x=>x.pending={},x=>x.history[0].cost=0,x=>x.history[0].from='dominion',x=>x.tributes.granary.amount=-1,x=>x.tributes.granary.paid+=1,x=>x.tributes.granary.civicId='phantom',x=>x.tributes.granary.clock=420,x=>x.pairingPaid=3,x=>x.extra=true]){const raw=structuredClone(s.hungerSovereignty);mutate(raw);assert.throws(()=>restoreHungerSovereignty(raw,s));}});

test('UI progressively reveals policies and escapes names without mutating evidence',()=>{const s=fixture();s.campaign.act=1;assert.equal(hungerSovereigntyPanel(s,{hungerSovereignty:hungerSovereigntyView(s,api,f(s))}),'');s.campaign.act=4;at(s,'hollow').name='<img src=x>';choose(s,'strategy','cultivation');choose(s,'government','unified');const before=structuredClone(s),v=hungerSovereigntyView(s,api,f(s)),html=hungerSovereigntyPanel(s,{hungerSovereignty:v});assert.match(html,/&lt;img src=x&gt;/);assert.doesNotMatch(html,/<img src=x>/);assert.match(html,/life-hunger-policy-strategy/);assert.match(html,/life-hunger-policy-pairing/);assert.match(html,/The Root Garden/);assert.match(html,/Paid policy history/);assert.deepEqual(s,before);});

test('ending blocks every mutating command and does not create a missing ledger',()=>{const s=fixture();delete s.hungerSovereignty;s.ending={kind:'extinction'};assert.equal(hungerSovereigntyAction(s,'life-hunger-policy-strategy',{id:'cultivation'},api).ok,false);assert.equal(s.hungerSovereignty,undefined);});

test('every sensible combination can be actually funded and its two modes change situated operations',()=>{
  for(const def of Object.values(HUNGER_PAIRINGS)){
    const s=fixture();ship(s);let sourceId='hollow';
    if(def.government==='dominion'){subject(s);sourceId='granary';}
    if(def.government==='partnership'){partner(s,'granary');s.dominion.regions.granary={extraction:15,serviceBreached:false};sourceId='granary';}
    if(def.government==='commonwealth'){
      const d=daughter(s);s.federation.records.push({id:'test-reciprocal',kind:'trade',daughterId:d.id,status:'active',consents:{player:true,daughter:true},arrears:0,sourceId:'hollow'});
      if(def.strategy==='parasitism')subject(s);
    }
    if(def.government==='unified'&&def.strategy==='parasitism'){subject(s);sourceId='granary';}
    choose(s,'government',def.government,sourceId);choose(s,'strategy',def.strategy,sourceId);
    command(s,'pairing',{id:def.id,choice:def.choices[0].id,sourceId});const first=hungerSovereigntyEffects(s,sourceId);
    command(s,'pairing',{id:def.id,choice:def.choices[1].id,sourceId});const second=hungerSovereigntyEffects(s,sourceId);
    assert.notDeepEqual(first,second,`${def.id} modes must produce different real forecast effects`);
    assert.equal(hungerSovereigntyView(s,api,f(s)).pairing.id,def.id);restore(s);
  }
});

test('bounded policy and collection histories retain exact cumulative financial balances',()=>{
  const s=fixture();at(s,'hollow').biomass=100000;
  for(let i=0;i<90;i++){command(s,'strategy',{id:i%2?'conversion':'cultivation'});tick(s,s.hungerSovereignty.pending.duration);}
  assert.equal(s.hungerSovereignty.history.length,80);assert.equal(s.hungerSovereignty.serial,90);restore(s);
  const t=subject(s);choose(s,'government','dominion');s.campaign.factions[t.owner].biomass=10000;
  command(s,'quota',{siteId:t.id,amount:1});tick(s,45);for(let i=0;i<30;i++)tick(s,420);
  const q=s.hungerSovereignty.tributes[t.id];assert.equal(q.history.length,24);assert.equal(q.cycles,30);assert.equal(q.invoiced,30);assert.equal(q.paid,30);restore(s);
});

test('a licensed parasitic partnership never takes more than its actual negotiated share',()=>{
  const s=fixture(),t=partner(s,'granary'),owner=t.owner;s.dominion.regions.granary={extraction:15,serviceBreached:false};choose(s,'government','partnership');choose(s,'strategy','parasitism');
  for(const choice of HUNGER_PAIRINGS['parasitism-partnership'].choices){command(s,'pairing',{choice:choice.id,sourceId:t.id});assert.equal(hungerSovereigntyEffects(s,t).industryTransferShare,0);assert.equal(s.dominion.regions.granary.extraction,15);}
  assert.equal(t.owner,owner);restore(s);
});

test('a compliant quota promises survival through its paid cycle and betrayal has an explicit material cost',()=>{
  const s=fixture(),t=subject(s);subject(s,'saltfront');choose(s,'government','dominion');choose(s,'strategy','conversion');
  s.campaign.factions[t.owner].biomass=1000;command(s,'quota',{siteId:t.id,amount:100});tick(s,45);tick(s,420);
  assert.match(hungerSovereigntyReason(s,'life-hunger-swarm-assimilate',{siteId:t.id}),/promise to live/);
  command(s,'end-quota',{siteId:t.id});assert.match(hungerSovereigntyReason(s,'life-hunger-swarm-assimilate',{siteId:t.id}),/promise to live/);
  const before=t.biomass,o=s.forces.occupations.find(o=>o.siteId===t.id),resistance=o.resistance,bank=s.campaign.factions[t.owner],relation=bank.relation;
  command(s,'breach-quota',{siteId:t.id});near(t.biomass,before-60);near(o.resistance,Math.min(100,resistance+20));near(bank.relation,Math.max(-100,relation-25));
  assert.equal(hungerSovereigntyReason(s,'life-hunger-swarm-assimilate',{siteId:t.id}),'');assert.equal(s.hungerSovereignty.tributes[t.id].history.at(-1).kind,'breached');restore(s);
});

test('invalid and inherited object keys fail preflight atomically',()=>{const s=fixture(),before=structuredClone(s);for(const id of ['__proto__','constructor','unknown'])assert.equal(hungerSovereigntyAction(s,'life-hunger-policy-strategy',{id},api).ok,false);assert.deepEqual(s,before);});
