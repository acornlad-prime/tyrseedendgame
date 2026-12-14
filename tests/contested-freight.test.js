import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreGame} from '../src/engine.js';
import {preparedFreightGame} from './helpers/contested-freight-fixtures.js';
import {institutionResidentProject,institutionsTick} from '../src/institutions.js';
import {restoreLivingPlanet} from '../src/living-planet.js';
import {createContestedFreight,restoreContestedFreight,contestedFreightAction,contestedFreightActionQuote,contestedFreightForecast,contestedFreightTick,contestedFreightView,contestedFreightEffects,contestedFreightServiceDemand} from '../src/contested-freight.js';
const at=(s,id='granary')=>s.sites.find(t=>t.id===id);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
function fixture(){
 const s=preparedFreightGame(),api={contestedFreightConnected:true,contestedFreightEffectsConnected:true,nativeTargetVisible:()=>true,authorityReason:()=>'',industryAt:(s,t)=>({civic:1,civicId:t.owner}),home:()=>at(s,'hollow'),route:(s,from,to)=>{const q=[[from]],seen=new Set();while(q.length){const p=q.shift(),last=at(s,p.at(-1));if(last.id===to)return p;if(seen.has(last.id))continue;seen.add(last.id);for(const n of last.neighbors){const t=at(s,n);if(t?.owned&&!s.livingConflict.cuts.some(c=>c.status==='severed'&&[c.fromId,c.toId].includes(last.id)&&[c.fromId,c.toId].includes(n)))q.push([...p,n]);}}return null;},note:()=>{}};
 api.institutionResidentProject=(s,a,k,id)=>institutionResidentProject(s,a,k,id,api);
 const rates=()=>Object.fromEntries(s.sites.filter(t=>t.owned).map(t=>[t.id,{service:1,maintenanceFactor:1,openingBiomass:t.biomass}]));
 const run=(kind,p={})=>{const r=contestedFreightAction(s,`contested-freight-${kind}`,{siteId:'granary',...p},api);assert.equal(r?.ok,true,r?.reason||r?.message);return r;};
 const tick=(dt=.25,options={})=>{const siteRates=options.siteRates||rates(),budgets=options.budgets||new Map(),f={siteRates,contestedFreight:contestedFreightForecast(s,budgets,()=>options.capacity??10,siteRates,dt,api)};s.elapsed+=dt;contestedFreightTick(s,f,dt,api);return {f,budgets};};
 return {s,api,run,tick,rates};
}
const agreement=x=>x.s.contestedFreight.agreements[0];
const workshop=x=>x.s.contestedFreight.markets[0];
function opened(kind='provisions',extra={}){const x=fixture();x.run('agree',{targetId:'metropolis',kind,passage:'inspected',rate:.5,buffer:60,...extra});return x;}
const restored=x=>assert.deepEqual(restoreContestedFreight(structuredClone(x.s.contestedFreight),x.s),x.s.contestedFreight);
const nativeMaterial=s=>s.sites.reduce((n,t)=>n+t.biomass,0)+Object.values(s.campaign.factions).reduce((n,f)=>n+f.biomass,0)+Object.values(s.livingPlanet.settlements).reduce((n,c)=>n+c.provisionStock,0);

test('neutral legacy migration, pure projections and exact native source funding',()=>{
 const x=fixture(),{s,api,run,tick}=x,before=structuredClone(s);assert.deepEqual(restoreContestedFreight(undefined,s),createContestedFreight(s));
 contestedFreightView(s,api);const q=contestedFreightActionQuote(s,'contested-freight-agree',{siteId:'granary',targetId:'metropolis',kind:'provisions',passage:'inspected',rate:.5,buffer:60},api);assert.equal(q.ok,true,q.reason);assert.deepEqual(s,before);
 run('agree',{targetId:'metropolis'});const total=nativeMaterial(s),bank=s.campaign.factions.cities.biomass;tick();near(agreement(x).delivered,.125);near(agreement(x).funded,.125);near(s.campaign.factions.cities.biomass,bank-.125);near(nativeMaterial(s),total);near(s.livingPlanet.settlements.granary.exported,.125);near(s.livingPlanet.settlements.metropolis.imported,.125);restored(x);assert.deepEqual(restoreLivingPlanet(s.livingPlanet,s),s.livingPlanet);
});

test('same shared edge capacity is consumed, source output is reserved once across promises',()=>{
 const x=opened(),{s,api,rates}=x;const budgets=new Map([['granary:metropolis',.1]]),f=contestedFreightForecast(s,budgets,()=>10,rates(),.25,api);near(f.moves[0].amount,.1*.25*.85);near(budgets.get('granary:metropolis'),0);
 const before=structuredClone(s);const second=contestedFreightForecast(s,new Map(),()=>10,rates(),.25,{...api,industryAt:(s,t)=>({civic:.1,civicId:t.owner})});near(second.moves[0].funded,.025);assert.deepEqual(s,before);
});

test('paid passage transfers a real toll and changes effective capacity without inventing income',()=>{
 const x=opened('provisions',{passage:'levy'}),{s,tick}=x,total=nativeMaterial(s),body=at(s).biomass,bank=s.campaign.factions.cities.biomass;tick();near(agreement(x).delivered,.125);near(agreement(x).tollPaid,.01);near(at(s).biomass,body-.01);near(s.campaign.factions.cities.biomass,bank-.125+.01);near(nativeMaterial(s),total);restored(x);
});

test('buffer targets halt surplus shipments and existing source provisions survive own reserve',()=>{
 const x=opened(),{s,tick}=x,from=s.livingPlanet.settlements.granary,to=s.livingPlanet.settlements.metropolis;from.civicId='cities';from.provisionStock=10;from.provisionFunded=10;to.civicId='cities';to.provisionStock=60;to.provisionFunded=60;
 tick();near(agreement(x).delivered,0);near(agreement(x).shortageSeconds,0);near(from.provisionStock,10);to.provisionStock-=1;to.provisionSpent+=1;tick();near(agreement(x).delivered,.125);near(from.provisionStock,10);restored(x);
});

test('current source clamping prevents stale budgets, duplicate ticks and overdraw',()=>{
 const x=opened(),{s,api,rates}=x,siteRates=rates(),forecast=contestedFreightForecast(s,new Map(),()=>10,siteRates,.25,api);s.campaign.factions.cities.biomass=160;s.elapsed+=.25;contestedFreightTick(s,{siteRates,contestedFreight:forecast},.25,api);near(agreement(x).delivered,0);assert.equal(agreement(x).status,'held');const before=structuredClone(s);contestedFreightTick(s,{siteRates,contestedFreight:forecast},.25,api);assert.deepEqual(s,before);s.elapsed+=.25;contestedFreightTick(s,{siteRates,contestedFreight:forecast},.25,api);near(agreement(x).delivered,0);restored(x);
});

test('closed passage holds, sustained shortage defaults, paid reopening retains missed deliveries',()=>{
 const x=opened(),{s,run,tick}=x,a=agreement(x);assert.equal(contestedFreightAction(s,'contested-freight-corridor',{siteId:'granary',id:a.id,passage:'closed'},x.api).ok,false);
 run('corridor',{id:a.id,passage:'closed',confirm:true});for(let i=0;i<360;i++)tick();assert.equal(a.status,'defaulted');assert.equal(a.defaults,1);near(a.delivered,0);assert.ok(a.missed>0);restored(x);
 run('corridor',{id:a.id,passage:'inspected'});const missed=a.missed;run('resume',{id:a.id});tick();assert.equal(a.status,'active');assert.ok(a.delivered>0);near(a.missed,missed);restored(x);
});

test('ending freezes accounts and remote current-report gates reveal no customer balances',()=>{
 const x=opened();x.tick();const v=contestedFreightView(x.s,{...x.api,nativeTargetVisible:()=>false}),row=v.sites.find(r=>r.siteId==='granary');assert.equal(row.current,false);assert.deepEqual(row.metrics,[]);assert.equal(row.agreements,undefined);assert.equal(v.history.length,0);
 x.s.ending={id:'final'};const before=structuredClone(x.s);contestedFreightTick(x.s,{},100,x.api);assert.equal(contestedFreightAction(x.s,'contested-freight-priority',{siteId:'granary',policy:'reliability'},x.api).ok,false);assert.deepEqual(x.s,before);restored(x);
});

test('markets require paid build time, real energy, customer money and ongoing upkeep',()=>{
 const x=fixture(),{s,run,tick}=x;run('market',{product:'water',standard:'compatible'});assert.equal(contestedFreightServiceDemand(s,at(s)),1);assert.equal(contestedFreightEffects(s,at(s),x.api).industryMultiplier,1);
 tick(40);assert.equal(workshop(x).status,'active');near(workshop(x).customerPaid,0);const total=nativeMaterial(s),bank=s.campaign.factions.cities.biomass;tick();near(workshop(x).customerPaid,.055*.25);near(s.campaign.factions.cities.biomass,bank-.055*.25);near(nativeMaterial(s),total-.025*.25);assert.ok(contestedFreightEffects(s,at(s),x.api).industryMultiplier>1);restored(x);
 tick(.25,{siteRates:{granary:{maintenanceFactor:1,service:.5}}});assert.equal(workshop(x).status,'held');assert.equal(contestedFreightEffects(s,at(s),x.api).industryMultiplier,1);restored(x);
});

test('dependent production really strands displaced native industry until paid compatible conversion',()=>{
 const x=fixture(),{s,run,tick}=x;run('market',{product:'materials',standard:'dependent',confirm:true});tick(30);tick();const m=workshop(x);assert.ok(m.dependentSeconds>0);
 tick(.25,{siteRates:{granary:{maintenanceFactor:1,service:0}}});near(contestedFreightEffects(s,at(s),x.api).industryMultiplier,.91);assert.equal(contestedFreightAction(s,'contested-freight-market-end',{siteId:'granary',id:m.id,confirm:true},x.api).ok,false);
 run('convert',{id:m.id});tick(45);assert.equal(m.standard,'compatible');assert.equal(m.conversion.completedAt,s.elapsed);tick(.25,{siteRates:{granary:{maintenanceFactor:1,service:0}}});near(contestedFreightEffects(s,at(s),x.api).industryMultiplier,1);run('market-end',{id:m.id,confirm:true});assert.equal(m.status,'ended');restored(x);
});

test('independent substitute dispatch records native funding/build receipts rather than a free alternative',()=>{
 const x=fixture(),{s,run,tick,api}=x;run('market',{product:'water',standard:'dependent',confirm:true});tick(30);tick();const m=workshop(x),bank=s.campaign.factions.cities.biomass;run('alternative',{id:m.id});const project=s.institutions.projects.find(p=>p.id===m.alternativeId);assert.equal(project.kind,'civic_utilities');near(s.campaign.factions.cities.biomass,bank-120);assert.equal(project.status,'building');assert.equal(contestedFreightActionQuote(s,'contested-freight-market-end',{siteId:'granary',id:m.id},api).ok,false);restored(x);
 s.elapsed+=120;institutionsTick(s,{siteRates:x.rates()},120,api);contestedFreightTick(s,{siteRates:x.rates()},120,api);s.elapsed+=.25;institutionsTick(s,{siteRates:x.rates()},.25,api);contestedFreightTick(s,{siteRates:x.rates()},.25,api);assert.equal(project.status,'active');assert.ok(project.upkeepPaid>0);assert.equal(contestedFreightActionQuote(s,'contested-freight-market-end',{siteId:'granary',id:m.id},api).ok,true);restored(x);
});

test('strict restore rejects fabricated deliveries, missing native receipts, malformed timelines and unknown keys',()=>{
 const x=opened();x.tick();const base=x.s.contestedFreight;
 for(const mutate of [r=>r.extra=true,r=>r.agreements[0].delivered++,r=>r.agreements[0].path=['granary','hollow','metropolis'],r=>r.agreements[0].setupPaid=0,r=>r.agreements[0].receipts[0].amount=NaN,r=>r.lastTickAt=-1,r=>r.agreements.push(structuredClone(r.agreements[0])),r=>r.agreements[0].sourceOwner='invented']){const raw=structuredClone(base);mutate(raw);assert.throws(()=>restoreContestedFreight(raw,x.s),/malformed/);}
 const raw=structuredClone(base),source=x.s.livingPlanet.settlements.granary;source.exported=0;assert.throws(()=>restoreContestedFreight(raw,x.s),/malformed/);
});

test('new political assent and standing strategy limits narrow authority without cancelling protected old promises',()=>{
 const x=fixture(),{s,api,run,tick}=x;api.contestedPoliticsCorridorReason=()=> 'The local commercial mandate needs review.';assert.equal(contestedFreightActionQuote(s,'contested-freight-agree',{siteId:'granary',targetId:'metropolis'},api).ok,false);delete api.contestedPoliticsCorridorReason;run('agree',{targetId:'metropolis'});api.contestedPoliticsCorridorReason=()=> 'The mandate changed.';tick();assert.ok(agreement(x).delivered>0);api.contestedStrategyAccessReason=()=> 'The named trade corridor is closed by its treaty.';tick();assert.equal(agreement(x).status,'held');restored(x);
});

test('empty-body recovery debits actual stock, reserves ordinary-export biomass and has no civic victim',()=>{
 const x=fixture(),{s,run,tick,api,rates}=x;at(s,'hollow').biomass=80;at(s,'marsh').biomass=500;
 run('agree',{siteId:'marsh',targetId:'hollow',kind:'recovery',passage:'inspected',rate:1,buffer:60});const a=agreement(x),before=nativeMaterial(s),source=at(s,'marsh').biomass;
 const f=contestedFreightForecast(s,new Map(),()=>10,rates(),.25,api);near(f.biomassReserved.marsh,1);tick();near(a.delivered,.25);near(at(s,'marsh').biomass,source-.25);near(at(s,'hollow').biomass,80.25);near(nativeMaterial(s),before);near(a.funded,0);restored(x);
 const invalid=contestedFreightActionQuote(s,'contested-freight-agree',{siteId:'granary',targetId:'metropolis',kind:'recovery'},api);assert.equal(invalid.ok,false);assert.match(invalid.reason,/civic claim/);
});

test('a severed route can be replaced only by paid dispatch over a real surviving detour',()=>{
 const x=fixture(),{s,run,tick,api}=x;
 for(const id of ['quarry','reservoir','ridge']){const t=at(s,id);Object.assign(t,{owned:true,discovered:true,health:1,biomass:80,reserve:80});Object.assign(t.organs,{heart:1,collector:4,senses:1,conduit:2});}
 run('agree',{siteId:'marsh',targetId:'quarry',kind:'recovery',rate:1});const a=agreement(x);assert.deepEqual(a.path,['marsh','hollow','quarry']);
 s.livingConflict.cuts.push({fromId:'marsh',toId:'hollow',status:'severed'});tick();assert.equal(a.status,'held');near(a.delivered,0);
 const before=at(s,'marsh').biomass;run('reroute',{siteId:'marsh',id:a.id});near(at(s,'marsh').biomass,before-4);assert.deepEqual(a.path,['marsh','reservoir','ridge','quarry']);assert.equal(a.reroutes,1);
 tick();assert.ok(a.delivered>0);assert.equal(a.status,'active');restored(x);
 const invalid=contestedFreightActionQuote(s,'contested-freight-reroute',{siteId:'marsh',id:a.id,viaId:'granary'},api);assert.equal(invalid.ok,false);
});

test('oldest-first and need-first choose different real promises on one shared connection',()=>{
 const x=fixture(),{s,run,api,rates}=x;
 run('agree',{targetId:'metropolis',rate:1});run('agree',{siteId:'metropolis',targetId:'granary',rate:1});
 s.livingPlanet.settlements.granary.lastCycle={shortage:1};
 let plan=contestedFreightForecast(s,new Map(),()=>.2,rates(),.25,api);assert.equal(plan.moves[0].toId,'granary');near(plan.moves[0].amount,.2*.25*.85);near(plan.moves[1].amount,0);
 run('priority',{policy:'reliability'});plan=contestedFreightForecast(s,new Map(),()=>.2,rates(),.25,api);assert.equal(plan.moves[0].toId,'metropolis');near(plan.moves[0].amount,.2*.25*.85);near(plan.moves[1].amount,0);
});

test('prepared scenario passes the strict native game restore before new actions',()=>{const s=preparedFreightGame();assert.doesNotThrow(()=>restoreGame(structuredClone(s)));});

test('foreign account and changed customer authority cannot spend or claim another contract',()=>{
 const x=opened(),{s,api}=x,a=agreement(x),before=structuredClone(s);
 assert.equal(contestedFreightAction(s,'contested-freight-end',{siteId:'metropolis',id:a.id,confirm:true},api).ok,false);assert.deepEqual(s,before);
 at(s,'metropolis').owner='combine';x.tick();assert.equal(a.status,'held');near(a.delivered,0);assert.match(a.reason,/authority changed/);restored(x);
});

test('failed replacement construction can be funded again and links the exact new council receipt',()=>{
 const x=fixture(),{s,run,tick}=x;run('market',{product:'water',standard:'compatible'});tick(40);tick();const m=workshop(x);
 run('alternative',{id:m.id});const first=s.institutions.projects.find(p=>p.id===m.alternativeId);first.status='disrupted';first.endedAt=s.elapsed;const bank=s.campaign.factions.cities.biomass;
 run('alternative',{id:m.id});assert.notEqual(m.alternativeId,first.id);const second=s.institutions.projects.find(p=>p.id===m.alternativeId);assert.equal(second.status,'building');near(s.campaign.factions.cities.biomass,bank-120);restored(x);
});

test('ordinary offers fit real source output and warn explicitly about a deliberate overpromise',()=>{
 const x=fixture(),{s,api}=x;api.industryAt=(s,t)=>({civic:.0648,civicId:t.owner});
 const q=contestedFreightActionQuote(s,'contested-freight-agree',{siteId:'granary',targetId:'metropolis'},api);assert.equal(q.ok,true,q.reason);assert.equal(q.terms.rate,.05);assert.equal(q.payload.rate,.05);assert.match(q.capacity,/0.065/);
 const over=contestedFreightActionQuote(s,'contested-freight-agree',{siteId:'granary',targetId:'metropolis',rate:.5},api);assert.equal(over.ok,true);assert.match(over.description,/exceeds current/);
 const offer=contestedFreightView(s,api).sites.find(t=>t.siteId==='granary').actions.find(a=>a.action==='contested-freight-agree'&&a.payload.targetId==='metropolis');assert.equal(offer.payload.rate,.05);
 const result=contestedFreightAction(s,q.action,q.payload,api);assert.equal(result.ok,true);for(let i=0;i<400;i++)x.tick();assert.equal(agreement(x).defaults,0);assert.equal(agreement(x).status,'active');near(agreement(x).delivered,5);restored(x);
});

test('a quoted local grant recovers empty civic accounts using conserved body capital and retains defaults',()=>{
 const x=fixture(),{s,api,run,tick}=x;api.industryAt=(s,t)=>({civic:.0648,civicId:t.owner});s.campaign.factions.cities.biomass=0;
 const q=contestedFreightActionQuote(s,'contested-freight-market',{siteId:'granary',product:'water',standard:'compatible'},api);assert.match(q.description,/no spendable funds/);assert.match(q.description,/160 kg/);const offers=contestedFreightView(s,api).sites.find(t=>t.siteId==='granary').actions.filter(a=>a.action==='contested-freight-grant');assert.deepEqual(offers.map(a=>a.payload.amount),[475,1000]);
 run('market',{product:'water',standard:'compatible'});run('agree',{targetId:'metropolis',rate:.05});for(let i=0;i<400;i++)tick();const a=agreement(x),m=workshop(x);assert.equal(a.status,'defaulted');assert.equal(m.status,'held');near(a.delivered,0);near(m.customerPaid,0);
 const snapshot=structuredClone(s),grant=contestedFreightActionQuote(s,'contested-freight-grant',{siteId:'granary'},api);assert.equal(grant.ok,true,grant.reason);assert.equal(grant.cost,475);assert.deepEqual(s,snapshot);
 const total=nativeMaterial(s),body=at(s).biomass,spent=s.stats.spent,earned=s.campaign.factions.cities.earned,missed=a.missed;
 run('grant',grant.payload);near(at(s).biomass,body-grant.cost);near(s.campaign.factions.cities.biomass,grant.cost);near(s.stats.spent,spent+grant.cost);near(s.campaign.factions.cities.earned,earned+grant.cost);near(nativeMaterial(s),total);near(a.missed,missed);assert.equal(a.status,'defaulted');restored(x);
 run('resume',{id:a.id});for(let i=0;i<240;i++)tick();assert.ok(a.delivered>2.9);assert.ok(m.customerPaid>3);assert.equal(m.status,'active');assert.equal(a.defaults,1);near(a.missed,missed);restored(x);
});

test('grant denials are atomic and strict migration never invents historical grants',()=>{
 const x=fixture(),{s,api,run}=x;const old=structuredClone(s.contestedFreight);old.version=1;delete old.grants;const migrated=restoreContestedFreight(old,s);assert.equal(migrated.version,2);assert.deepEqual(migrated.grants,[]);
 for(const p of [{siteId:'hollow',amount:200},{siteId:'granary',amount:-5},{siteId:'granary',amount:1001},{siteId:'granary',amount:Infinity}]){const before=structuredClone(s);assert.equal(contestedFreightAction(s,'contested-freight-grant',p,api).ok,false);assert.deepEqual(s,before);}
 const before=structuredClone(s);assert.equal(contestedFreightAction(s,'contested-freight-grant',{siteId:'granary',amount:100},{...api,nativeTargetVisible:()=>false}).ok,false);assert.deepEqual(s,before);
 run('grant',{amount:200});restored(x);for(const mutate of [r=>r.grants[0].amount++,r=>r.grants[0].bankAfter++,r=>r.grants.push(structuredClone(r.grants[0])),r=>r.grants[0].civicId='unknown',r=>r.grants[0].sourceAfter=0]){const raw=structuredClone(s.contestedFreight);mutate(raw);assert.throws(()=>restoreContestedFreight(raw,s),/malformed/);}
 at(s).biomass=80;const noCapital=structuredClone(s);assert.equal(contestedFreightAction(s,'contested-freight-grant',{siteId:'granary',amount:1},api).ok,false);assert.deepEqual(s,noCapital);
});

test('held-route impacts name only currently observed receiving communities and linked relief forces',()=>{
 const x=opened(),{s,run,tick,api}=x,a=agreement(x);run('corridor',{id:a.id,passage:'closed',confirm:true});tick();
 s.contestedStrategy={operations:[{id:'test-plan',sourceId:'granary',targetId:'metropolis',objective:'relief',status:'objective',receiptId:a.id,receiptBaseline:0,receiptGoal:6}]};
 const v=contestedFreightView(s,api),row=v.sites.find(t=>t.siteId==='granary');assert.ok(row.impacts.some(i=>i.urgent&&i.siteId==='metropolis'&&i.section==='territory-contested-freight'&&i.description.includes('provision store')));assert.ok(row.impacts.some(i=>i.section==='operations-contested-strategy'&&i.description.includes('6.00 kg')));
 const hidden=contestedFreightView(s,{...api,nativeTargetVisible:(s,id)=>id!=='metropolis'}).sites.find(t=>t.siteId==='granary');assert.equal(hidden.impacts.some(i=>i.siteId==='metropolis'||i.section==='operations-contested-strategy'),false);
});
