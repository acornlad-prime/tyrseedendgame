import test from 'node:test';
import assert from 'node:assert/strict';
import { createMicrobialOrigin, microbialOriginAction as action, microbialOriginRates as rates, microbialOriginTick as tick, microbialOriginView as view, restoreMicrobialOrigin as restore, microbialAdultEffects } from '../src/microbial-origin.js';
import { createCellularEcology, cellularRates, cellularCost } from '../src/cellular-ecology.js';
const fresh = () => { const s = { elapsed: 0, totalGathered: 0, exposure: 0, stats: { gathered: 0, spent: 0 }, origins: { id: 'hollow' }, sites: [{ id: 'hollow', name: 'Ice', owned: true, health: 1, biomass: 12, feedstock: 2200, baseEnergy: 4, organs: {} }] }; s.microbialOrigin = createMicrobialOrigin(s); /* Explicit authored v3 boundary; v4 has separate earned tests. */ s.microbialOrigin.version=3; delete s.microbialOrigin.physiology; s.microbialOrigin.cellular=createCellularEcology(); return s; };
const step = (s, seconds) => { for (let t=0;t<seconds;t+=.25) { const r=rates(s); s.elapsed+=.25; tick(s,{microbialRates:r},.25); } };
const act = (s,kind,id) => { const result=action(s,`life-microbe-${kind}`,{id}); assert.ok(result.ok,result.message); };
const next = (s,id) => { for(let n=0;view(s).options.find(o=>o.id===id)?.reason;n++) { assert.ok(n<5000,`bounded progress ${id}`); step(s,.25); } act(s,'start',id); while(s.microbialOrigin.jobs.some(j=>j.status==='building')) step(s,.25); };
const colony = () => { const s=fresh(); next(s,'thaw'); act(s,'sense'); step(s,8); next(s,'colony-thaw'); step(s,10); return s; };
const total = s => { const m=s.microbialOrigin,c=m.cellular; return s.sites[0].feedstock+s.sites[0].biomass+m.investedLivingMassKg+c.structuralMassKg+c.wasteKg+m.jobs.filter(j=>j.status==='building').reduce((n,j)=>n+j.cost,0); };
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
test('aggregate oxygen, salt, geometry and light are functional tradeoffs',()=>{
 const m={stage:'habitat',seedLivingMassKg:1e-14,investedLivingMassKg:.001,cellular:createCellularEcology()};
 m.cellular.patch='brine'; const aerobic=cellularRates(m,100);
 m.cellular.metabolism='ferment'; const ferment=cellularRates(m,100); assert.ok(ferment.intakeMultiplier>aerobic.intakeMultiplier); assert.equal(ferment.yield,.72);
 m.cellular.patch='surface';m.cellular.metabolism='photo';const photo=cellularRates(m,100);assert.equal(photo.energyMultiplier,.7);assert.ok(photo.yield<1);
 m.cellular.shift=2;const film=cellularRates(m,100);m.cellular.geometry='cluster';const cluster=cellularRates(m,100);assert.ok(cluster.salt===film.salt);assert.ok(cluster.upkeepKgPerSecond<film.upkeepKgPerSecond);
});
test('movement/refits/fermentation conserve all material and cannot reset pockets',()=>{
 const s=colony(),before=total(s);act(s,'move','brine');act(s,'metabolism','ferment');act(s,'geometry','branch');step(s,30);
 const used=s.microbialOrigin.cellular.consumed.brine;act(s,'move','surface');act(s,'move','brine');assert.equal(s.microbialOrigin.cellular.consumed.brine,used);assert.ok(s.microbialOrigin.cellular.wasteKg>0);close(total(s),before);assert.deepEqual(restore(s.microbialOrigin,s),s.microbialOrigin);
});
test('encounters have exclusive digest, retained-tissue and living-source outcomes',()=>{
 for(const choice of ['digest','incorporate','leave']) { const s=colony();step(s,20);const before=total(s),reserve=s.sites[0].biomass,r=rates(s).intakeKgPerSecond;act(s,'encounter',choice);close(total(s),before);assert.equal(action(s,'life-microbe-encounter',{id:'digest'}).ok,false);
 if(choice==='digest')assert.ok(s.sites[0].biomass>reserve);if(choice==='incorporate')assert.ok(s.microbialOrigin.cellular.adaptedMassKg>0);if(choice==='leave')assert.ok(rates(s).intakeKgPerSecond>r);assert.deepEqual(restore(s.microbialOrigin,s),s.microbialOrigin); }
});
test('earned emergence retains paid adaptation with bounded local maintenance tradeoff',()=>{
 const s=colony();step(s,20);act(s,'encounter','incorporate');next(s,'habitat');next(s,'tissue');next(s,'emerge');const e=microbialAdultEffects(s);assert.ok(e.intakeMultiplier>1&&e.intakeMultiplier<=1.09);assert.ok(e.maintenanceMultiplier>1&&e.maintenanceMultiplier<=1.045);assert.equal(microbialAdultEffects(s,'elsewhere').intakeMultiplier,1);close(total(s),2200+12e-12);assert.deepEqual(restore(s.microbialOrigin,s),s.microbialOrigin);
 s.sites[0].organCosts={feeder:[100]};assert.ok(microbialAdultEffects(s).intakeMultiplier<e.intakeMultiplier);
});
test('v2 adult saves retain exact resource balances and never gain adaptations',()=>{
 const s=fresh();delete s.microbialOrigin.cellular;s.microbialOrigin.version=2;next(s,'thaw');act(s,'sense');step(s,8);next(s,'colony-thaw');next(s,'habitat');next(s,'tissue');next(s,'emerge');const balances=structuredClone(s.sites);const restored=restore(s.microbialOrigin,s);assert.equal(restored.version,2);assert.equal(restored.cellular,undefined);assert.deepEqual(s.sites,balances);assert.equal(microbialAdultEffects(s).intakeMultiplier,1);
});
test('corrupt paid tissue and patch budgets are rejected',()=>{const s=colony();for(const mutate of [c=>c.consumed.brine=100,c=>c.structuralMassKg=1,c=>c.adaptation='photo',c=>c.wasteKg=-1]) {const raw=structuredClone(s.microbialOrigin);mutate(raw.cellular);assert.throws(()=>restore(raw,s),/malformed/);} });
test('microscopic withdrawals are conserved below source floating-point resolution',()=>{
 const s=fresh();next(s,'thaw');step(s,.25);const m=s.microbialOrigin,c=m.cellular;
 assert.ok(c.feedstockDebtKg>0);assert.ok(Math.abs((2200-s.sites[0].feedstock+c.feedstockDebtKg)-m.gatheredKg)<1e-25);
 assert.deepEqual(restore(m,s),m);
});
test('each patch resolves separately but incorporation replaces one functional slot',()=>{
 const s=colony();step(s,20);act(s,'encounter','incorporate');const c=s.microbialOrigin.cellular;assert.equal(c.adaptation,'membrane');act(s,'move','brine');act(s,'encounter','incorporate');assert.equal(c.adaptation,'ferment');assert.equal(c.encounters.shelter,'incorporate');assert.equal(c.encounters.brine,'incorporate');assert.deepEqual(restore(s.microbialOrigin,s),s.microbialOrigin);
 const bad=structuredClone(s.microbialOrigin);bad.cellular.adaptedMassKg=bad.cellular.structuralMassKg+bad.investedLivingMassKg;assert.throws(()=>restore(bad,s),/malformed/);
});
test('short upkeep slows committed adaptation without shutting down feeding recovery',()=>{
 const s=colony();next(s,'habitat');act(s,'allocation','growth');step(s,200);act(s,'allocation','reserve');for(let n=0;view(s).options.find(o=>o.id==='tissue').reason;n++){assert.ok(n<4000);step(s,.25);}act(s,'start','tissue');s.sites[0].biomass=0;s.sites[0].feedstock=0;
 const r=rates(s),job=s.microbialOrigin.jobs.at(-1),before=job.progress;assert.equal(r.upkeepSupport,0);assert.equal(r.adaptationSpeed,.25);step(s,1);assert.equal(job.progress-before,.25);
 s.sites[0].feedstock=1;assert.ok(rates(s).intakeKgPerSecond>0);assert.ok(rates(s).upkeepSupport>0);
});
test('access changes effort not location; invalid options never consume food',()=>{
 const s=colony();const patch=s.microbialOrigin.cellular.patch;act(s,'access','rich');assert.equal(s.microbialOrigin.cellular.patch,patch);const reserve=s.sites[0].biomass;assert.equal(action(s,'life-microbe-access',{id:'nonsense'}).ok,false);assert.equal(s.sites[0].biomass,reserve);
});

test('hunger never traps a body beside untouched food: leaving an eaten patch takes at most what is stored',()=>{
 const s={elapsed:0,totalGathered:0,exposure:0,stats:{gathered:0,spent:0},origins:{id:'hollow'},sites:[{id:'hollow',name:'Ice',owned:true,health:1,biomass:12,feedstock:2200,baseEnergy:4,organs:{}}]};s.microbialOrigin=createMicrobialOrigin(s);
 next(s,'thaw');act(s,'sense');step(s,8);const m=s.microbialOrigin,site=s.sites[0],normal=cellularCost(m,'move');
 const patch=id=>view(s).cellular.patches.find(p=>p.id===id);
 // A patch that still feeds keeps the full price, however little is stored.
 {const poor=structuredClone(s);poor.sites[0].biomass=normal*.25;const quoted=view(poor).cellular.patches.find(p=>p.id==='surface');assert.equal(quoted.costKg,normal);assert.ok(quoted.reason);assert.equal(action(poor,'life-microbe-move',{id:'surface'}).ok,false);}
 act(s,'allocation','growth');for(let i=0;view(s).foodSource.accessibleKg>0;i++){assert.ok(i<400,'the patch runs out');step(s,10);}
 // Upkeep then eats the reserve, down to less than a crossing costs.
 for(let i=0;site.biomass>=normal;i++){assert.ok(i<40000,'the reserve runs down');step(s,.25);}
 assert.ok(patch('surface').accessibleKg>0);assert.equal(patch('surface').reason,'');
 const before=total(s),spent=s.stats.spent,cost=site.biomass;assert.equal(patch('surface').costKg,cost);act(s,'move','surface');
 assert.equal(site.biomass,0);assert.equal(s.stats.spent,spent+cost);assert.ok(Math.abs(total(s)-before)<1e-9);assert.equal(m.cellular.actions.at(-1).cost,cost);
 const saved=structuredClone(m);assert.deepEqual(restore(structuredClone(saved),s),saved);
 step(s,20);assert.ok(site.biomass>0,'it eats again');assert.deepEqual(restore(structuredClone(m),s),m);
 // Rewrite only the price of that move, with every ledger it touches kept in agreement.
 const priced=cost=>{const t=structuredClone(s),c=t.microbialOrigin.cellular,a=c.actions.at(-1),more=cost-a.cost;a.cost=cost;c.spentKg+=more;t.stats.spent+=more;return ()=>restore(t.microbialOrigin,t);};
 assert.doesNotThrow(priced(normal));for(const cost of [normal*1.01,normal*2,-normal*.1,NaN])assert.throws(priced(cost),undefined,String(cost));
});
