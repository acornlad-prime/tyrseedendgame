import test from 'node:test';
import assert from 'node:assert/strict';
import { createLifeAccount } from '../src/life-account.js';
import { createDominion, dominionAction, dominionTick, dominionIndustry, dominionQualification, dominionLostSite, restoreDominion, dominionReservedFeedstock } from '../src/dominion.js';
import { createConfigurations, configurationsView, restoreConfigurations } from '../src/configurations.js';
function fixture() {
 const sites=['a','b','c'].map(id=>({id,name:id,owned:true,discovered:true,owner:'cities',population:100000,industry:10,feedstock:500,biomass:2000,health:1,organs:{},neighbors:[],act:3}));
 return {lifeAccount:createLifeAccount(),elapsed:0,ending:null,sites,selectedSite:'a',projects:[],discoveries:[],stats:{spent:0,lost:0,gathered:0,recovered:0},totalGathered:0,dominion:createDominion(),configurations:createConfigurations(),campaign:{act:5,policies:{authority:'rule',mind:'commonwealth'},daughters:[],factions:{cities:{biomass:50,relation:50,treaty:true}}},governance:{agreements:[{id:'access',kind:'access',status:'active',participants:['player','cities'],siteIds:['a','b','c'],history:[]}]},forces:{groups:sites.map(t=>({id:t.id,actorId:'player',formId:'colossus',capital:[100],readiness:1,biomass:100,location:{kind:'site',siteId:t.id},operationId:null,adaptation:null})),occupations:[],operations:[],reservations:[],refits:[]},settlements:{programs:[],cohorts:[]},descendants:{records:[]},late:{ark:{launched:false},commissioning:{records:{}}}};
}
function work(s,seconds,rate=1) {
 s.elapsed+=seconds;
 const f={dominionRates:Object.fromEntries(s.dominion.jobs.map(j=>[j.id,{rate}])),siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{service:1,maintenanceFactor:1,dominionUpkeep:.1}]))};
 dominionTick(s,f,seconds);return f;
}
function action(s,kind,p={}) { const result=dominionAction(s,`dominion-${kind}`,{siteId:'a',...p});assert.equal(result.ok,true,result.message); }
function occupy(s,id='a') { action(s,'appropriate',{siteId:id,confirm:true});work(s,120); }
test('appropriation is confirmed, local, paid, timed and breaches actual agreements',()=>{
 const s=fixture();assert.equal(dominionAction(s,'dominion-appropriate',{siteId:'a'}).ok,false);
 s.forces.groups[0].biomass=0;assert.equal(dominionAction(s,'dominion-appropriate',{siteId:'a',confirm:true}).ok,false);s.forces.groups[0].biomass=100;
 action(s,'appropriate',{confirm:true});assert.equal(s.sites[0].biomass,1820);assert.equal(s.forces.occupations.length,0);work(s,119);assert.equal(s.forces.occupations.length,0);work(s,1);
 assert.equal(s.forces.occupations[0].previousOwner,'cities');assert.equal(s.governance.agreements[0].status,'breached');assert.equal(s.sites[0].industry,10);
});
test('terms redistribute one actual production pool and take time',()=>{
 const s=fixture();occupy(s);action(s,'terms',{service:'generous',extraction:65,autonomy:'local'});assert.equal(s.dominion.regions.a.extraction,35);work(s,45);
 const pool=dominionIndustry(s,s.sites[0]);assert.equal(pool.total,.06);assert.equal(pool.player,pool.total*.65);assert.equal(pool.civic+pool.player,pool.total);
});
test('reconciliation uses paid local escrow and restores prior civic control',()=>{
 const s=fixture();occupy(s);const bank=s.campaign.factions.cities.biomass;action(s,'reconcile');work(s,60);assert.equal(s.campaign.factions.cities.biomass,bank);work(s,60);
 assert.equal(s.campaign.factions.cities.biomass,bank+100);assert.equal(s.sites[0].owner,'cities');assert.equal(s.sites[0].administration,undefined);assert.equal(s.forces.occupations.length,0);
});
test('consumption reserves finite ground, yields during work, cancellation preserves permanent scars',()=>{
 const s=fixture();occupy(s);const t=s.sites[0],opening=t.biomass;action(s,'consume',{confirm:true});assert.equal(t.feedstock,0);assert.equal(dominionReservedFeedstock(s,t),500);work(s,90);
 assert.equal(t.biomass,opening-80+200);assert.equal(t.population,100000);assert.equal(s.dominion.regions.a.consumed,250);
 action(s,'cancel',{id:s.dominion.jobs[0].id});assert.equal(t.feedstock,250);assert.equal(t.biomass,opening-40+200);assert.equal(s.dominion.regions.a.consumed,250);
});
test('finished consumption destroys remaining people and industry without creating human biomass',()=>{
 const s=fixture();occupy(s);s.settlements.cohorts.push({id:'people',location:'site',siteId:'a',count:5000});const before=s.stats.gathered;
 action(s,'consume',{confirm:true});work(s,180);assert.equal(s.stats.gathered-before,400);assert.equal(s.sites[0].population,0);assert.equal(s.sites[0].industry,0);assert.equal(s.settlements.cohorts[0].location,'lost');assert.equal(s.settlements.cohorts[0].siteId,'a');
});
test('lost sites destroy outstanding escrow instead of remote refund',()=>{
 const s=fixture();occupy(s);action(s,'consume',{confirm:true});work(s,90);const bank=s.sites[1].biomass;dominionLostSite(s,'a');assert.equal(s.sites[1].biomass,bank);assert.equal(s.dominion.jobs.length,0);assert.equal(s.dominion.regions.a.consumed,500);assert.equal(s.stats.lost,290);
});
test('qualification requires three live supplied actual occupations and a contained challenge; authority changes reset it',()=>{
 const s=fixture();for(const id of ['a','b','c'])occupy(s,id);let f=work(s,180);assert.equal(dominionQualification(s,f).qualified,true);
 s.forces.groups[0].biomass=0;assert.equal(dominionQualification(s,f).qualified,false);s.forces.groups[0].biomass=100;
 s.sites[0].administration=undefined;work(s,1);assert.equal(s.dominion.regions.a.challenged,false);assert.equal(dominionQualification(s,f).qualified,false);
});
test('strict reconstructed ledger rejects unknown fields, impossible stock and forged timings; legacy grants no proof',()=>{
 const s=fixture();occupy(s);action(s,'consume',{confirm:true});work(s,30);
 assert.deepEqual(restoreDominion(s.dominion,s),s.dominion);
 for(const mutate of [x=>x.free=true,x=>x.jobs[0].processed=999,x=>x.jobs[0].progress=180,x=>x.jobs[0].stock=Infinity]){const raw=structuredClone(s.dominion);mutate(raw);assert.throws(()=>restoreDominion(raw,s));}
 assert.deepEqual(restoreDominion(null,s,true),createDominion());
});
test('policy labels never qualify strategic configurations, and migration grants no badges',()=>{
 const s=fixture();assert.deepEqual(configurationsView(s).qualified,[]);assert.deepEqual(restoreConfigurations(null,s,true),createConfigurations());assert.throws(()=>restoreConfigurations({version:1,qualified:['host']},s));
});
function stellar(s) {
 const t={...s.sites[0],id:'star',name:'Independent star',act:5,owner:null,population:100000,organs:{heart:1,stellar_heart:0,cortex:1,deepcortex:0,archive:0,nursery:1,mobile_nursery:0,void_nursery:0}};s.sites.push(t);s.late.ark.launched=true;s.late.commissioning.records.star={progress:240,produced:120,qualifiedAt:240};s.elapsed=500;
 return {siteRates:{star:{openingBiomass:2000,gather:1,fuel:0,arkSupply:0,healing:0,settlementUpkeep:.1,service:1,fuelFactor:1,maintenanceFactor:1,maintenanceDeficit:0}}};
}
function harvestedMigration(s) { s.mobility={stripped:{a:{consumed:600,yielded:480,lostStock:0}}};s.configurations.hostDeliveries=[{sourceId:'a',targetId:'star',vesselId:'vessel-1',amount:300,time:s.elapsed}]; }
test('Host requires depleted material delivered to a currently independent home',()=>{
 const s=fixture(),f=stellar(s);assert.deepEqual(configurationsView(s,{},f).qualified,[]);harvestedMigration(s);assert.deepEqual(configurationsView(s,{},f).qualified,['host']);
 const amount=s.configurations.hostDeliveries[0].amount;s.configurations.hostDeliveries[0].amount=0;assert.deepEqual(configurationsView(s,{},f).qualified,[]);s.configurations.hostDeliveries[0].amount=amount;
 f.siteRates.star.importRate=.1;assert.deepEqual(configurationsView(s,{},f).qualified,[]);f.siteRates.star.importRate=0;
 s.sites.find(t=>t.id==='star').health=.3;assert.deepEqual(configurationsView(s,{},f).qualified,[]);
});
test('Host and willing funded Partnership coexist, and local service failure lapses the partnership',()=>{
 const s=fixture(),f=stellar(s);harvestedMigration(s);s.campaign.policies.authority='partner';
 s.settlements.cohorts.push({id:'settled',count:100000,location:'site',siteId:'star',civicId:'cities',consent:'voluntary',originId:'a'});
 s.settlements.programs.push({id:'program',siteId:'star',partnerId:'cities',status:'active',progress:180,cohortIds:['settled'],sustained:120,arrears:0});
 assert.deepEqual(configurationsView(s,{},f).qualified,['host','partnership']);assert.equal(configurationsView(s,{},f).hybrid,true);
 s.campaign.factions.cities.treaty=false;assert.deepEqual(configurationsView(s,{},f).qualified,['host']);
});
test('paid work never progresses without opening forecast allocation and authority switching invalidates work',()=>{
 const s=fixture();action(s,'appropriate',{confirm:true});work(s,30,0);assert.equal(s.dominion.jobs[0].progress,0);
 s.sites[0].owner=null;work(s,30);assert.equal(s.dominion.jobs[0].progress,0);assert.equal(s.forces.occupations.length,0);
});
test('unrelated engine actions pass through without mutation',()=>{
 const s=fixture();delete s.dominion;const before=structuredClone(s);assert.equal(dominionAction(s,'feed',{siteId:'a'}),null);assert.deepEqual(s,before);
});
test('merely funding civic terms grants neither extraction nor industrial multiplier before completion',()=>{
 const s=fixture();const before=dominionIndustry(s,s.sites[0]);action(s,'terms',{terms:{service:'generous',extraction:65,autonomy:'independent'}});
 assert.equal(dominionIndustry(s,s.sites[0]).player,0);assert.equal(dominionIndustry(s,s.sites[0]).total,before.total);action(s,'accept',{id:s.dominion.offers[0].id});work(s,44);assert.equal(dominionIndustry(s,s.sites[0]).player,0);work(s,1);assert.ok(dominionIndustry(s,s.sites[0]).player>0);
});
