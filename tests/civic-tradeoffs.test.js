import {regionalDevelopmentEffects} from '../src/regional-development.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame} from '../src/engine.js';
import {createAccessAgreement} from '../src/governance.js';
import {paidGroup} from './helpers/force-fixtures.js';
import {dominionAction,dominionTick,dominionIndustry,dominionProjectReason,dominionView,restoreDominion} from '../src/dominion.js';
import {dominionPanel} from '../src/dominion-ui.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
function fixture(civicId='combine'){
 const s=createGame();s.campaign.act=4;s.selectedSite='metropolis';const t=s.sites.find(x=>x.id==='metropolis');Object.assign(t,{owned:true,discovered:true,owner:civicId,biomass:3000,health:1,population:100000,industry:10});s.sites.find(t=>t.id==='hollow').biomass=3000;s.campaign.factions[civicId].relation=50;createAccessAgreement(s,civicId);s.biomass=6000;return {s,t};
}
function action(x,kind,p={}){const r=dominionAction(x.s,`dominion-${kind}`,{siteId:x.t.id,...p});assert.equal(r.ok,true,r.message);return r;}
function tick(x,seconds){x.s.elapsed+=seconds;dominionTick(x.s,{dominionRates:Object.fromEntries(x.s.dominion.jobs.map(j=>[j.id,{rate:1}])),siteRates:{[x.t.id]:{service:1,maintenanceFactor:1,dominionUpkeep:.1}}},seconds);}
function proposal(x,autonomy='independent'){action(x,'terms',{terms:{service:'steady',extraction:35,autonomy}});return x.s.dominion.offers.at(-1);}
function restore(x){const saved=structuredClone(x.s.dominion);x.s.dominion=restoreDominion(saved,x.s);assert.deepEqual(x.s.dominion,saved);}
function occupy(x){paidGroup(x.s,'colossus',x.t.id,{biomass:100});action(x,'appropriate',{confirm:true});tick(x,120);}
function historicalOffer(x){const o=proposal(x);delete o.rulesVersion;o.terms.extraction=35;o.response='accept';o.compensation=70;restore(x);return o;}

test('new independent concessions exchange a smaller player share for cheaper work and greater civic production',()=>{
 for(const owner of ['combine','directorate']){
  const local=fixture(owner),independent=fixture(owner),lo=proposal(local,'local'),io=proposal(independent);
  assert.equal(lo.terms.extraction,35);assert.equal(io.terms.extraction,15);assert.equal(io.rulesVersion,2);assert.equal(io.response,'counter');assert.equal(lo.compensation+30,120);assert.equal(io.compensation+30,60);
  for(const [x,o] of [[local,lo],[independent,io]]){action(x,'accept',{id:o.id});restore(x);tick(x,45);restore(x);}
  const l=dominionIndustry(local.s,local.t),i=dominionIndustry(independent.s,independent.t);
  const factor=regionalDevelopmentEffects(local.s,local.t).industryMultiplier;near(l.player,.021*factor);near(l.civic,.039*factor);near(i.player,.01035*factor);near(i.civic,.05865*factor);near(i.total,.069*factor);near(l.total,.06*factor);
  assert.ok(l.player>i.player);assert.ok(i.civic>l.civic);near(l.player+l.civic,l.total);near(i.player+i.civic,i.total);
 }
});
test('occupied independent proposal takes no payment and requires reconciliation',()=>{
 const x=fixture();occupy(x);const before=structuredClone(x.s);const r=dominionAction(x.s,'dominion-terms',{siteId:x.t.id,terms:{service:'basic',extraction:65,autonomy:'independent'}});
 assert.equal(r.ok,false);assert.match(r.message,/paid reconciliation first/i);assert.deepEqual(x.s,before);
});
test('historical occupied-independent labels preserve ledger but operate as local, visibly',()=>{
 const x=fixture();occupy(x);action(x,'terms',{terms:{service:'basic',extraction:65,autonomy:'local'}});tick(x,45);
 x.s.dominion.regions[x.t.id].autonomy='independent';restore(x);const before=structuredClone(x.s.dominion),v=dominionView(x.s),pool=dominionIndustry(x.s,x.t);
 const factor=regionalDevelopmentEffects(x.s,x.t).industryMultiplier;near(pool.total,.06*factor);near(pool.player,.039*factor);near(pool.civic,.021*factor);assert.equal(x.s.forces.occupations.length,1);assert.deepEqual(x.s.dominion,before);
 const html=dominionPanel(x.s,{dominion:v},{escape:String,num:n=>String(n),actionButton:()=>''});assert.match(html,/effective local administration has no independent productivity premium/);assert.equal(x.s.dominion.regions[x.t.id].autonomy,'independent');
});
test('old unfinished occupied independent work pauses and refunds only its unused work',()=>{
 const x=fixture();occupy(x);action(x,'terms',{terms:{service:'basic',extraction:65,autonomy:'local'}});tick(x,15);const j=x.s.dominion.jobs[0];j.terms.autonomy='independent';restore(x);
 const live=x.s.dominion.jobs[0];assert.match(dominionProjectReason(x.s,live),/Cancel this unfinished commitment/);tick(x,45);assert.equal(live.progress,15);const before=x.t.biomass;action(x,'cancel',{id:live.id});near(x.t.biomass-before,20);assert.equal(x.s.dominion.jobs.length,0);assert.equal(x.s.dominion.regions[x.t.id].autonomy,'command');restore(x);
});
test('historical offered and funded independent35 terms retain exact cost, complete and roundtrip',()=>{
 for(const elapsed of [0,15]){
  const x=fixture(),o=historicalOffer(x);action(x,'accept',{id:o.id});tick(x,elapsed);restore(x);const job=x.s.dominion.jobs[0];assert.equal(job.cost,100);assert.equal(job.terms.extraction,35);assert.equal(dominionProjectReason(x.s,job),'');tick(x,45-elapsed);restore(x);
  assert.equal(x.s.dominion.regions[x.t.id].extraction,35);near(dominionIndustry(x.s,x.t).player,.02415*regionalDevelopmentEffects(x.s,x.t).industryMultiplier);assert.equal(x.s.dominion.offers[0].rulesVersion,undefined);
  const later=proposal(x);assert.equal(later.terms.extraction,15);assert.equal(x.s.dominion.regions[x.t.id].extraction,35);restore(x);
 }
});
test('strict new-offer restoration rejects above-cap terms and unknown rule versions',()=>{
 const x=fixture();proposal(x);for(const mutate of [o=>{o.terms.extraction=35;o.response='accept';o.compensation=70;},o=>o.rulesVersion=3]){const raw=structuredClone(x.s.dominion);mutate(raw.offers[0]);assert.throws(()=>restoreDominion(raw,x.s));}
 assert.deepEqual(restoreGame(structuredClone(x.s)),x.s);
});

test('paid reconciliation restores the path to real negotiated independent authority',()=>{
 const x=fixture();occupy(x);action(x,'reconcile');tick(x,120);assert.equal(x.s.forces.occupations.length,0);createAccessAgreement(x.s,'combine');
 const o=proposal(x);assert.equal(o.terms.autonomy,'independent');assert.equal(o.terms.extraction,15);action(x,'accept',{id:o.id});tick(x,o.duration);restore(x);
 assert.equal(x.t.administration,undefined);near(dominionIndustry(x.s,x.t).total,.069*regionalDevelopmentEffects(x.s,x.t).industryMultiplier);assert.equal(dominionView(x.s).regions.find(r=>r.siteId===x.t.id).authorityNote,'');
});
test('native snapshots preserve historical and new exact funded offer terms on operational resume',()=>{
 for(const historical of [false,true]){
  const x=fixture(),o=historical?historicalOffer(x):proposal(x);action(x,'accept',{id:o.id});tick(x,15);
  // Synthetic fixture uses the dominion tick directly; synchronize only the engine's derived display total.
  x.s.biomass=x.s.sites.filter(t=>t.owned).reduce((n,t)=>n+t.biomass,0);
  const saved=structuredClone(x.s),resumed=restoreGame(saved);assert.deepEqual(resumed,saved);x.s=resumed;x.t=resumed.sites.find(t=>t.id==='metropolis');
  tick(x,30);assert.equal(x.s.dominion.jobs.length,0);assert.equal(x.s.dominion.regions[x.t.id].extraction,historical?35:15);
 }
});
