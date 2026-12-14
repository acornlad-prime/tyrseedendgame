/** Authored reusable continuity boundaries, not an earned affordability run.
 * Native owner commands build/load/commit the final body. Explicitly authored
 * fronts isolate current two-domain proof, replacement recovery and loss. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {predatoryFinaleAction,predatoryFinaleProjectComplete,predatoryFinaleTick,predatoryFinaleQuote,predatoryFinaleTerms,predatoryFinaleFeedingSupport,restorePredatoryFinale} from '../src/predatory-finale.js';

const at=(s,id)=>s.sites.find(t=>t.id===id);
function boundary(){
 const s=createGame('hollow',{initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.campaign.act=4;s.discoveries.push('planetary_metabolism');s.hungerSovereignty.strategy='conversion';s.elapsed=1000;s.selectedSite='hollow';
 for(const id of ['hollow','quarry','marsh','reservoir']){const t=at(s,id);Object.assign(t,{owned:true,discovered:true,owner:null,ruined:false,health:1,biomass:10000,population:0,reserve:0});t.organs.heart=1;}
 s.hungerDomains.jobs=['europe','africa'].map((domainId,i)=>{const d=s.hungerDomains.domains[domainId];d.stock-=1000;d.consumedArea+=50;return {id:`authored-front-${i}`,domainId,siteId:'reservoir',ownerAtStart:null,mode:'harvest',status:'completed',frontCapital:2500,affectedArea:50,materialConsumed:1000,effective:true,maintainedSeconds:120,upkeep:1};});
 const f={siteRates:Object.fromEntries(['hollow','quarry','marsh','reservoir'].map(id=>[id,{maintenanceFactor:1,service:1,hungerDomainsUpkeep:2,gather:10,regen:10}]))},blocked=new Set();
 const api={forecast:()=>f,authorityReason:()=>'',projectReason:()=>'',route:(_s,a,b)=>blocked.has(a)||blocked.has(b)?null:[a,b],note:()=>{},start:(s,kind,target,name,cost,duration,t,attention,energy)=>{t.biomass-=cost;s.stats.spent+=cost;s.projects.push({id:`p${++s.serial}`,kind,target,name,cost,duration,progress:0,siteId:t.id,attention,energy});return {ok:true};}};
 return {s,f,api,blocked};
}
function ready(b){
 const result=predatoryFinaleAction(b.s,'predatory-finale-start',{kind:'departure',anchorIds:['quarry','marsh']},b.api);assert.equal(result.ok,true,result.message);
 const r=b.s.predatoryFinale.current,p=b.s.projects.find(p=>p.id===r.projectId);predatoryFinaleProjectComplete(b.s,p,b.api);b.s.projects=b.s.projects.filter(j=>j!==p);
 assert.equal(predatoryFinaleAction(b.s,'predatory-finale-load',{amount:720},b.api).ok,true);return r;
}
function commit(b){const r=ready(b),result=predatoryFinaleAction(b.s,'predatory-finale-commit',{confirm:true},b.api);assert.equal(result.ok,true,result.message);return r;}
function tick(b,seconds){for(let i=0;i<seconds*4;i++){b.s.elapsed+=.25;predatoryFinaleTick(b.s,b.f,.25,b.api);}}
const checkSave=b=>assert.deepEqual(restorePredatoryFinale(structuredClone(b.s.predatoryFinale),b.s),b.s.predatoryFinale);

test('A43 ready seed cannot commit after abandoning one of its qualifying fronts',()=>{
 const b=boundary(),r=ready(b);b.s.hungerDomains.jobs[1].status='abandoned';
 const result=predatoryFinaleAction(b.s,'predatory-finale-commit',{confirm:true},b.api);
 assert.equal(result.ok,false);assert.match(result.message,/two different/);assert.equal(r.status,'ready');assert.equal(r.provisions,720);assert.equal(r.committedAt,null);checkSave(b);
});

test('A43 retracted network interrupts even the small seed without claiming physical coverage',()=>{
 const b=boundary();assert.equal(predatoryFinaleQuote(b.s,{kind:'departure'},b.api).minimumPhysicalArea,0);const r=commit(b);tick(b,1);
 for(const j of b.s.hungerDomains.jobs){j.status='retracted';j.frontCapital=0;j.effective=false;}
 const progress=r.progress,food=r.provisions;tick(b,1);assert.equal(r.progress,progress-.25);assert.equal(r.provisions,food-.75);assert.equal(r.stableSeconds,0);assert.match(r.reason,/two different/);assert.equal(b.s.ending,null);checkSave(b);
});

test('A43 area and capital remain live requirements, not historical construction unlocks',()=>{
 for(const [key,value]of [['affectedArea',5],['frontCapital',1]]){
  const b=boundary(),r=commit(b);tick(b,1);b.s.hungerDomains.jobs[1][key]=value;const progress=r.progress;tick(b,.25);
  assert(r.progress<progress);assert.match(r.reason,/Maintain 100 km²/);assert.equal(b.s.ending,null);checkSave(b);
 }
});

test('A43 paid present support and the actual gateway connection remain necessary',()=>{
 const b=boundary(),r=commit(b);tick(b,1);b.f.siteRates.reservoir.hungerDomainsUpkeep=1;tick(b,.25);assert.match(r.reason,/two different/);
 b.f.siteRates.reservoir.hungerDomainsUpkeep=2;b.blocked.add('reservoir');tick(b,.25);assert.match(r.reason,/feeding gateway/);assert.deepEqual(r.anchorIds,['quarry','marsh']);
 b.blocked.clear();const progress=r.progress;tick(b,.25);assert(r.progress>progress);assert.equal(r.reason,'');checkSave(b);
});

test('A43 newly maintained replacement fronts recover the same commitment without rebuying it',()=>{
 const b=boundary(),r=commit(b);tick(b,1);const old=b.s.hungerDomains.jobs[1];old.status='abandoned';tick(b,.25);
 const replacement={...old,id:'authored-replacement',status:'completed',maintainedSeconds:119};b.s.hungerDomains.jobs.push(replacement);
 assert.match(predatoryFinaleFeedingSupport(b.s,predatoryFinaleTerms('departure'),'hollow',b.api,b.f).reason,/two different/);
 replacement.maintainedSeconds=120;assert.equal(predatoryFinaleFeedingSupport(b.s,predatoryFinaleTerms('departure'),'hollow',b.api,b.f).reason,'');
 const progress=r.progress,capital=r.capital;tick(b,.25);assert(r.progress>progress);assert.equal(r.capital,capital);assert.equal(r.reason,'');assert.equal(r.status,'committed');checkSave(b);
});

test('A43 fractional front sums meet exact goals without rounding material receipts',()=>{
 const d=predatoryFinaleTerms('departure','colony'),fs=[{domainId:'ocean',siteId:'ridge',areaKm2:270-5e-13,capital:15000},{domainId:'south_america',siteId:'ridge',areaKm2:30-5e-13,capital:15000}];
 const before=structuredClone(fs),q=predatoryFinaleFeedingSupport({},d,'ridge',{}, {},fs);assert.equal(q.reason,'');assert.deepEqual(fs,before);fs[1].areaKm2=29.999;assert.match(predatoryFinaleFeedingSupport({},d,'ridge',{}, {},fs).reason,/Maintain 300/);
});
