/** Authored bounded final-body contracts, not an earned whole-campaign run.
 * Unit boundaries author two bounded native fronts and explicit network service.
 * Integration uses the archived native planetary state, without replaying it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {createGame,restoreGame,getView,act,step} from '../src/engine.js';
import {physicalScaleView} from '../src/physical-scale.js';
import {earthDomainForState} from '../src/earth-setting.js';
import {hungerDomainStockDensity,hungerDomainsBiomassDemand} from '../src/hunger-domains.js';
import {hungerPlanetaryOutcome} from '../src/hunger-outcomes.js';
import {PREDATORY_FINALES,predatoryFinaleTerms,predatoryFinalePhysicalCoverage,createPredatoryFinale,predatoryFinaleQuote,predatoryFinaleAction,predatoryFinaleTick,predatoryFinaleHeldMaterial,predatoryFinaleMaintenance,predatoryFinaleProjectComplete,predatoryFinaleProjectCancel,predatoryFinaleLoseSite,restorePredatoryFinale} from '../src/predatory-finale.js';
const at=(s,id)=>s.sites.find(t=>t.id===id),clone=x=>structuredClone(x);
function boundary(kind='departure'){
 const s=createGame('hollow',{initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.campaign.act=4;s.discoveries.push('planetary_metabolism');s.hungerSovereignty.strategy='conversion';s.elapsed=1000;
 for(const id of ['hollow','quarry','marsh','reservoir']){const t=at(s,id);Object.assign(t,{owned:true,discovered:true,owner:null,ruined:false,health:1,biomass:kind==='rooted'?7000000:10000,population:0,reserve:0});t.organs.heart=1;}
 s.selectedSite='hollow';
 // Explicit authored physical tissue boundary, not earned area or a population grant.
 s.planetaryScale.districts=[{id:'authored-district',regionId:'site:hollow',domainId:'antarctica',sourceSiteId:'hollow',mode:'conversion',role:'cultivation',areaKm2:1000,capitalKg:500000000,health:1,operating:true,operatingFactor:1,rightsValid:true,commissioningUntil:0}];
 const domains=['europe','africa'];s.hungerDomains.jobs=domains.map((domainId,i)=>{const d=s.hungerDomains.domains[domainId];d.stock-=1000;d.consumedArea+=500;return {id:`authored-front-${i}`,domainId,siteId:'hollow',ownerAtStart:null,mode:'harvest',status:'completed',frontCapital:25000,affectedArea:500,materialConsumed:1000,effective:true,maintainedSeconds:120,upkeep:1};});
 const f={siteRates:Object.fromEntries(['hollow','quarry','marsh','reservoir'].map(id=>[id,{maintenanceFactor:1,service:1,hungerDomainsUpkeep:2,gather:10,regen:10}]))};
 const blocked=new Set();const api={planetaryCivilizationOperatingRights:()=>({allowed:true}),forecast:()=>f,authorityReason:()=>'',projectReason:()=>'',route:(_s,a,b)=>!blocked.has(b)&&!blocked.has(a)?[a,b]:null,note:()=>{},start:(s,k,target,name,cost,duration,t,attention,energy)=>{t.biomass-=cost;s.stats.spent+=cost;s.projects.push({id:`p${++s.serial}`,kind:k,target,name,cost,duration,progress:0,siteId:t.id,attention,energy,blockedReason:''});return {ok:true};}};
 return {s,f,api,blocked,kind};
}
function begin(b){const r=predatoryFinaleAction(b.s,'predatory-finale-start',{kind:b.kind},b.api);assert.equal(r.ok,true,r.message);return b.s.predatoryFinale.current;}
function ready(b){const r=begin(b),p=b.s.projects.find(p=>p.id===r.projectId);predatoryFinaleProjectComplete(b.s,p,b.api);b.s.projects=b.s.projects.filter(j=>j!==p);return r;}
function commit(b){const r=ready(b),amount=PREDATORY_FINALES.find(d=>d.id===b.kind).provision;assert.equal(predatoryFinaleAction(b.s,'predatory-finale-load',{amount},b.api).ok,true);assert.equal(predatoryFinaleAction(b.s,'predatory-finale-commit',{confirm:true},b.api).ok,true);return r;}
function tick(b,seconds){for(let i=0;i<seconds*4;i++){b.s.elapsed+=.25;predatoryFinaleTick(b.s,b.f,.25,b.api);}}
function valid(b){assert.deepEqual(restorePredatoryFinale(clone(b.s.predatoryFinale),b.s),b.s.predatoryFinale);}

test('A40 bounded maintained fronts enable a paid finale below universal 80% harvest',()=>{const b=boundary();assert.equal(hungerPlanetaryOutcome(b.s).harvest,false);const q=predatoryFinaleQuote(b.s,{kind:'departure'},b.api,b.f);assert.equal(q.ok,true,q.reason);const bank=at(b.s,'hollow').biomass,r=begin(b),p=b.s.projects.at(-1);assert.equal(bank-at(b.s,'hollow').biomass,3600);assert.equal(r.capital,0);assert.deepEqual([p.duration,p.attention,p.energy],[180,2,6]);valid(b);b.s.hungerDomains.jobs[1].effective=false;const alternate=boundary();alternate.s.hungerDomains.jobs[1].effective=false;assert.match(predatoryFinaleQuote(alternate.s,{kind:'departure'},alternate.api).reason,/two different/);});

test('A40 the exact source pays and reserves survive; other banks do not teleport',()=>{const b=boundary(),r=ready(b),t=at(b.s,'hollow');t.biomass=125;assert.equal(predatoryFinaleAction(b.s,'predatory-finale-load',{amount:6},b.api).ok,false);assert.equal(r.provisions,0);assert.equal(predatoryFinaleAction(b.s,'predatory-finale-load',{amount:5},b.api).ok,true);assert.equal(t.biomass,120);assert.equal(r.provisions,5);assert.equal(predatoryFinaleAction(b.s,'predatory-finale-commit',{confirm:true},b.api).ok,false);valid(b);});

test('A40 anchor severance consumes preservation food and decays progress; paid relinking recovers',()=>{const b=boundary(),r=commit(b);tick(b,1);const progress=r.progress,food=r.provisions,old=r.anchorIds[0];b.blocked.add(old);tick(b,1);assert(r.progress<progress);assert(r.provisions<food);assert.equal(r.stableSeconds,0);assert.match(r.reason,/severed/);const bank=at(b.s,'hollow').biomass;assert.equal(predatoryFinaleAction(b.s,'predatory-finale-relink',{},b.api).ok,true);assert.equal(bank-at(b.s,'hollow').biomass,120);assert(!r.anchorIds.includes(old));tick(b,1);assert(r.progress>progress);valid(b);});

test('A40 maturation pace spends native provisions rather than skipping simulation',()=>{const b=boundary(),r=commit(b);assert.equal(predatoryFinaleAction(b.s,'predatory-finale-pace',{pace:'surge'},b.api).ok,true);assert.equal(predatoryFinaleMaintenance(b.s,at(b.s,'hollow')),12);tick(b,1);assert.equal(r.progress,1.5);assert.equal(r.spentProvisions,6);assert.equal(r.provisions,714);});

test('A40 departure completes with surviving Earth and without creating human armies',()=>{const b=boundary(),forces=clone(b.s.forces),r=commit(b);tick(b,240);assert.equal(r.status,'complete');assert.equal(b.s.ending.kind,'predatory-departure');assert.equal(r.departedKg,3600);assert.equal(r.capital,0);assert.equal(r.provisions,0);assert.equal(hungerPlanetaryOutcome(b.s).harvest,false);assert.match(b.s.ending.body,/not required/);assert.deepEqual(b.s.forces,forces);valid(b);});

test('A40 rooted ending needs renewable service and keeps physical capital after completion',()=>{const b=boundary('rooted'),r=commit(b);b.f.siteRates.quarry.fuel=11;tick(b,1);assert.equal(r.progress,0);assert.match(r.reason,/renewable/);b.f.siteRates.quarry.fuel=0;assert.equal(predatoryFinaleAction(b.s,'predatory-finale-load',{amount:2000},b.api).ok,true);tick(b,240);assert.equal(b.s.ending.kind,'predatory-rooted');assert.equal(r.capital,5000000);assert.equal(predatoryFinaleHeldMaterial(b.s).capital,5000000);const withBody=physicalScaleView(b.s);const saved=b.s.predatoryFinale;delete b.s.predatoryFinale;const without=physicalScaleView(b.s);b.s.predatoryFinale=saved;assert.equal(withBody.livingMassKg-without.livingMassKg,5000000);valid(b);});

test('A40 abandonment refunds once and destruction cannot mint a second refund',()=>{const b=boundary(),r=ready(b),t=at(b.s,'hollow');assert.equal(predatoryFinaleAction(b.s,'predatory-finale-load',{amount:100},b.api).ok,true);const bank=t.biomass,lost=b.s.stats.lost;assert.equal(predatoryFinaleAction(b.s,'predatory-finale-abandon',{confirm:true},b.api).ok,true);assert.equal(t.biomass-bank,2260);assert.equal(b.s.stats.lost-lost,1440);assert.equal(predatoryFinaleAction(b.s,'predatory-finale-abandon',{confirm:true},b.api).ok,false);predatoryFinaleLoseSite(b.s,t.id,b.api);assert.equal(b.s.stats.lost-lost,1440);valid(b);});

test('A40 source loss destroys paid completed anatomy and provisions once',()=>{const b=boundary(),r=commit(b),lost=b.s.stats.lost;predatoryFinaleLoseSite(b.s,'hollow',b.api);assert.equal(r.status,'failed');assert.equal(b.s.stats.lost-lost,4320);predatoryFinaleLoseSite(b.s,'hollow',b.api);assert.equal(b.s.stats.lost-lost,4320);valid(b);});

test('A40 strict owner restore rejects missing, forged and orphan construction',()=>{const b=boundary(),r=begin(b);assert.throws(()=>restorePredatoryFinale(undefined,b.s));for(const mutate of [x=>x.current.capital=3600,x=>x.current.projectId='missing',x=>x.current.anchorIds[1]=x.current.anchorIds[0],x=>x.current.duration=1]){const raw=clone(b.s.predatoryFinale);mutate(raw);assert.throws(()=>restorePredatoryFinale(raw,b.s));}const p=b.s.projects[0];predatoryFinaleProjectCancel(b.s,p);b.s.projects=[];valid(b);assert.equal(r.status,'cancelled');});

function archived(){return restoreGame(JSON.parse(gunzipSync(Buffer.from(readFileSync(new URL('./fixtures/devouring-planetary-v1/before.json.gz.b64',import.meta.url),'utf8').trim(),'base64'))));}
function nativeBuild(){const s=archived(),kind='departure',d=PREDATORY_FINALES.find(d=>d.id===kind),t=at(s,'cinderbelt');s.selectedSite=t.id;s.event=null;s.lifeStory.pending=null;s.predatoryFinale=createPredatoryFinale();s.predatoryFinale.serial=1;const p={id:`p${++s.serial}`,kind:'predatory-finale',target:kind,name:d.name,cost:d.cost,duration:d.duration,progress:0,siteId:t.id,attention:d.attention,energy:d.energy,blockedReason:''};t.biomass-=d.cost;s.biomass-=d.cost;s.stats.spent+=d.cost;s.projects.push(p);s.predatoryFinale.current={id:'predatory-finale-1',kind,broodSize:'seed',status:'building',siteId:t.id,anchorIds:['archipelago','lunar_refuge'],ownerAtStart:t.owner||null,projectId:p.id,capital:0,provisions:0,loadedProvisions:0,refundedKg:0,spentProvisions:0,lostKg:0,departedKg:0,progress:0,duration:d.commitDuration,pace:'steady',startedAt:s.elapsed,committedAt:null,endedAt:null,interruptedSeconds:0,stableSeconds:0,reason:'Authored final-body construction boundary.'};return {s,p};}

test('A40 native engine forecasts paid construction and exactly restores its ownership',()=>{const {s,p}=nativeBuild();assert.deepEqual(restoreGame(clone(s)),s);const v=getView(s,{includePlanning:false});assert(v.projectRates[p.id]);assert.equal(v.projectRates[p.id].rate,1,v.projectRates[p.id].reason);if(s.paused)act(s,'pause');const before=p.progress;step(s,.25);assert.equal(p.progress-before,.25);assert.deepEqual(restoreGame(clone(s)),s);const bank=at(s,p.siteId).biomass;assert.equal(act(s,'cancel',{id:p.id}).ok,true);assert.equal(s.predatoryFinale.current.status,'cancelled');assert(at(s,p.siteId).biomass>bank);assert.deepEqual(restoreGame(clone(s)),s);});

test('A40 native completion moves paid construction into anatomy exactly once',()=>{const {s,p}=nativeBuild();p.progress=p.duration-.25;const before=physicalScaleView(s);if(s.paused)act(s,'pause');step(s,.25);assert.equal(s.predatoryFinale.current.status,'ready');assert.equal(s.projects.some(j=>j.id===p.id),false);assert.equal(s.predatoryFinale.current.capital,3600);const after=physicalScaleView(s);assert.equal(after.constructionMassKg,before.constructionMassKg-3600);assert.equal(after.livingMassKg,before.livingMassKg+3600);assert.deepEqual(restoreGame(clone(s)),s);});

test('A40 native engine energy shortage stalls the exact final-body project',()=>{const {s,p}=nativeBuild(),t=at(s,p.siteId);for(const id of Object.keys(t.organs)){t.organs[id]=0;t.organCosts[id]=[];}t.organs.heart=1;t.organCosts.heart=[120];t.baseEnergy=0;const v=getView(s,{includePlanning:false});assert(v.projectRates[p.id].rate<1);assert.match(v.projectRates[p.id].reason,/energy/);const before=p.progress;if(s.paused)act(s,'pause');step(s,.25);assert(p.progress-before<.25);});

test('A40 forged native project effort cannot bypass the paid construction contract',()=>{const b=boundary();begin(b);for(const key of ['duration','energy','attention']){const original=b.s.projects[0][key];b.s.projects[0][key]=1;assert.throws(()=>restorePredatoryFinale(clone(b.s.predatoryFinale),b.s),`forged ${key} must reject`);b.s.projects[0][key]=original;}});

test('A40 forged ready progress and completion timestamps must reject',()=>{const b=boundary();ready(b);for(const mutate of [x=>x.current.progress=x.current.duration,x=>x.current.committedAt=b.s.elapsed]){const raw=clone(b.s.predatoryFinale);mutate(raw);assert.throws(()=>restorePredatoryFinale(raw,b.s));}});

test('A40 final construction competes with earlier native attention commitments',()=>{const {s,p}=nativeBuild(),slots=getView(s,{includePlanning:false}).attentionCapacity;s.projects.unshift({id:`p${++s.serial}`,kind:'build',target:'feeder',name:'Authored competing native job',cost:18,duration:14,progress:0,siteId:p.siteId,attention:slots,energy:2,blockedReason:''});const v=getView(s,{includePlanning:false});assert.equal(v.projectRates[p.id].rate,0);assert.match(v.projectRates[p.id].reason,/attention/);});

test('A40 completed receipts reject invented capital, provisions and lost mass',()=>{for(const kind of ['departure','rooted']){const b=boundary(kind);commit(b);tick(b,240);for(const key of ['capital','provisions','departedKg','spentProvisions','lostKg']){const raw=clone(b.s.predatoryFinale);raw.current[key]+=1;assert.throws(()=>restorePredatoryFinale(raw,b.s),`${kind} forged ${key}`);}}});

test('A40 orphan second native final-body construction rejects',()=>{const b=boundary();begin(b);b.s.projects.push({...b.s.projects[0],id:'p9999'});assert.throws(()=>restorePredatoryFinale(clone(b.s.predatoryFinale),b.s));});

test('A40 final-body UI uses explicit commitments and escapes place names',async()=>{const {predatoryFinalePanel}=await import('../src/predatory-finale-ui.js');const {predatoryFinaleView}=await import('../src/predatory-finale.js');assert.equal(predatoryFinalePanel({visible:false}), '');const b=boundary();at(b.s,'hollow').name='<script>bad</script>';const r=ready(b);predatoryFinaleAction(b.s,'predatory-finale-load',{amount:720},b.api);const html=predatoryFinalePanel(predatoryFinaleView(b.s,b.api,b.f));assert.match(html,/data-pressure-confirm=/);assert.match(html,/predatory-finale-commit/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>/);assert.match(html,/Local usable reserve/);});

test('A40 tiny survey footholds cannot qualify and colony brood pays 150-fold capital and requires actual physical coverage',()=>{const b=boundary();for(const j of b.s.hungerDomains.jobs){j.affectedArea=.1;j.frontCapital=200;}assert.match(predatoryFinaleQuote(b.s,{kind:'departure'},b.api).reason,/Tiny survey|Maintain 100/);const large=boundary();at(large.s,'hollow').biomass=700000;const seed=predatoryFinaleQuote(large.s,{kind:'departure',broodSize:'seed'},large.api),colony=predatoryFinaleQuote(large.s,{kind:'departure',broodSize:'colony'},large.api);assert.equal(seed.ok,true);assert.equal(colony.ok,true,colony.reason);assert.equal(colony.cost,seed.cost*150);assert.equal(colony.provision,seed.provision*150);assert.equal(predatoryFinaleAction(large.s,'predatory-finale-start',{kind:'departure',broodSize:'colony'},large.api).ok,true);assert.equal(large.s.projects.at(-1).cost,540000);valid(large);});

test('A40 chosen supporting hearts are exact, connected and distinct',()=>{const b=boundary();const q=predatoryFinaleQuote(b.s,{kind:'departure',anchorIds:['marsh','reservoir']},b.api);assert.equal(q.ok,true,q.reason);assert.deepEqual(q.anchorIds,['marsh','reservoir']);for(const ids of [['hollow','quarry'],['quarry','quarry'],['missing','marsh']])assert.equal(predatoryFinaleQuote(b.s,{kind:'departure',anchorIds:ids},b.api).ok,false);assert.equal(predatoryFinaleAction(b.s,'predatory-finale-start',{kind:'departure',anchorIds:['marsh','reservoir']},b.api).ok,true);assert.deepEqual(b.s.predatoryFinale.current.anchorIds,['marsh','reservoir']);});

test('A40 immutable prepared network retains checksum, native passages and unpaid finale',()=>{const root=new URL('./fixtures/predatory-finale-v040/',import.meta.url),m=JSON.parse(readFileSync(new URL('manifest.json',root))),bytes=readFileSync(new URL('network-ready.json',root));assert.equal(m.earnedWholeCampaign,false);assert.equal(createHash('sha256').update(bytes).digest('hex'),m.archiveSha256);assert.equal(m.nativeSetupSeconds,405);const s=restoreGame(JSON.parse(bytes));assert.equal(s.hungerMarine.passages.length,2);assert(s.hungerMarine.passages.every(j=>j.status==='unloaded'&&j.departedAt!==null&&j.deliveredAt!==null));assert.equal(s.predatoryFinale,undefined);assert.equal(s.ending,null);const v=getView(s,{includePlanning:false});const seed=v.predatoryFinale.options.find(q=>q.kind==='departure'&&q.broodSize==='seed');assert(seed.ok,seed.reason);assert(v.predatoryFinale.options.filter(q=>q.minimumPhysicalArea>0).every(q=>!q.ok));assert.equal(typeof hungerPlanetaryOutcome(s).harvest,'boolean');});

test('A40 colony maturation spends 150-fold provisions, departs 150-fold capital and strictly restores',()=>{
 const b=boundary(),t=at(b.s,'hollow'),anchors=['reservoir','marsh'];t.biomass=700000;const bank=t.biomass;
 assert.equal(predatoryFinaleAction(b.s,'predatory-finale-start',{kind:'departure',broodSize:'colony',anchorIds:anchors},b.api).ok,true);
 const r=b.s.predatoryFinale.current,p=b.s.projects.find(p=>p.id===r.projectId);
 assert.equal(p.cost,540000);assert.deepEqual(r.anchorIds,anchors);valid(b);
 predatoryFinaleProjectComplete(b.s,p,b.api);b.s.projects=b.s.projects.filter(j=>j!==p);
 assert.equal(r.capital,540000);assert.equal(predatoryFinaleAction(b.s,'predatory-finale-load',{amount:108000},b.api).ok,true);
 assert.equal(bank-t.biomass,648000);assert.equal(r.loadedProvisions,108000);
 assert.equal(predatoryFinaleAction(b.s,'predatory-finale-commit',{confirm:true},b.api).ok,true);
 tick(b,120);assert.equal(r.status,'committed');assert.equal(r.progress,120);assert.equal(r.spentProvisions,54000);assert.equal(r.provisions,54000);valid(b);
 tick(b,120);assert.equal(r.status,'complete');assert.equal(b.s.ending.kind,'predatory-departure');assert.equal(r.broodSize,'colony');assert.equal(r.departedKg,540000);assert.equal(r.capital,0);assert.equal(r.spentProvisions,108000);assert.equal(r.provisions,0);assert.deepEqual(r.anchorIds,anchors);valid(b);
 const duplicate=clone(b.s.predatoryFinale);duplicate.current.anchorIds=[anchors[0],anchors[0]];assert.throws(()=>restorePredatoryFinale(duplicate,b.s));
 const forged=clone(b.s.predatoryFinale);forged.current.departedKg=3600;assert.throws(()=>restorePredatoryFinale(forged,b.s));
});

test('A42 physical coverage rechecks current command and native rights instead of cached district flags',()=>{
 const b=boundary(),d=b.s.planetaryScale.districts[0];d.sourceSiteId='reservoir';d.regionId='site:reservoir';d.rightsValid=false;
 assert.equal(predatoryFinalePhysicalCoverage(b.s,b.api,b.f).areaKm2,1000,'fresh current rights, not a stale false cache, determine authority');
 d.rightsValid=true;b.api.planetaryCivilizationOperatingRights=()=>({allowed:false,reason:'The regional agreement was withdrawn.'});
 assert.equal(predatoryFinalePhysicalCoverage(b.s,b.api,b.f).areaKm2,0,'stale true cache cannot preserve revoked regional rights');
 b.api.planetaryCivilizationOperatingRights=()=>({allowed:true});at(b.s,'reservoir').owned=false;at(b.s,'reservoir').owner='cities';
 assert.equal(predatoryFinalePhysicalCoverage(b.s,b.api,b.f).areaKm2,0,'captured foreign source cannot be counted as player anatomy');
 at(b.s,'reservoir').owned=true;at(b.s,'reservoir').owner='mother';assert.equal(predatoryFinalePhysicalCoverage(b.s,b.api,b.f).areaKm2,0);
 at(b.s,'reservoir').owner=null;b.api.authorityReason=(_s,t)=>t.id==='reservoir'?'Locally autonomous body.':'';assert.equal(predatoryFinalePhysicalCoverage(b.s,b.api,b.f).areaKm2,0);
 b.api.authorityReason=()=>'';b.api.planetaryCommandPolicyReason=()=> 'This exact district is not under permitted direction.';assert.equal(predatoryFinalePhysicalCoverage(b.s,b.api,b.f).areaKm2,0);
 delete b.api.planetaryCivilizationOperatingRights;delete b.api.planetaryCommandPolicyReason;d.regionId='missing-region';assert.equal(predatoryFinalePhysicalCoverage(b.s,b.api,b.f).areaKm2,0,'fallback consults the real regional-rights owner, not rightsValid');
});

test('A42 quote and continuous maturation share identical physical health and operating thresholds',()=>{
 const b=boundary('rooted'),d=b.s.planetaryScale.districts[0];
 for(const [health,operatingFactor,area] of [[1,1,1000],[.5,1,0],[1,.5,0],[.6,.8,480]]){d.health=health;d.operatingFactor=operatingFactor;assert.equal(predatoryFinalePhysicalCoverage(b.s,b.api,b.f).areaKm2,area);const q=predatoryFinaleQuote(b.s,{kind:'rooted'},b.api,b.f);assert.equal(q.physicalArea,area);assert.equal(q.ok,area>=1000,q.reason);}
 d.health=d.operatingFactor=1;const r=commit(b);tick(b,1);const progress=r.progress,food=r.provisions;d.health=.5;tick(b,1);assert(r.progress<progress);assert(r.provisions<food);assert.equal(r.stableSeconds,0);assert.match(r.reason,/supplied living coverage/);d.health=1;tick(b,1);assert(r.progress>progress);valid(b);
});

test('A42 captured non-anchor district support cannot finish a continental commitment',()=>{
 const b=boundary('rooted'),d=b.s.planetaryScale.districts[0];d.sourceSiteId='reservoir';d.regionId='site:reservoir';const r=commit(b);assert(!r.anchorIds.includes('reservoir'));tick(b,1);const progress=r.progress;at(b.s,'reservoir').owned=false;at(b.s,'reservoir').owner='cities';tick(b,1);assert(r.progress<progress);assert.equal(r.stableSeconds,0);assert.match(r.reason,/supplied living coverage/);assert.equal(b.s.ending,null);assert.equal(d.rightsValid,true,'cached district approval deliberately remains stale');valid(b);
});

test('A42 regional permission withdrawal interrupts support immediately without waiting for district tick',()=>{
 const b=boundary('rooted'),r=commit(b);tick(b,1);const progress=r.progress;b.api.planetaryCivilizationOperatingRights=()=>({allowed:false,lifeSupportAllowed:true,reason:'Withdrawn'});tick(b,.25);assert(r.progress<progress);assert.match(r.reason,/supplied living coverage/);assert.equal(r.stableSeconds,0);assert.equal(b.s.ending,null);valid(b);
});

test('A42 dispersal seed remains honest and attainable without continental physical tissue',()=>{
 const b=boundary();b.s.planetaryScale.districts=[];const seed=predatoryFinaleQuote(b.s,{kind:'departure',broodSize:'seed'},b.api,b.f);assert.equal(seed.ok,true,seed.reason);assert.equal(seed.cost,3600);assert.equal(seed.provision,720);assert.equal(seed.minimumPhysicalArea,0);assert.equal(seed.physicalArea,0);const colony=predatoryFinaleQuote(b.s,{kind:'departure',broodSize:'colony'},b.api,b.f);assert.equal(colony.ok,false);assert.match(colony.reason,/100 km² of actual supplied living tissue/);assert.equal(predatoryFinaleTerms('rooted').minimumPhysicalArea,1000);
});


test('A42 only supplied dense mass-front tissue adds physical coverage; legacy reach never does',()=>{
 const b=boundary();assert.equal(predatoryFinalePhysicalCoverage(b.s,b.api,b.f).frontAreaKm2,0,'Legacy affected terrain is not physical tissue');
 for(const j of b.s.hungerDomains.jobs){const domain=b.s.hungerDomains.domains[j.domainId];Object.assign(j,{balanceProfile:'mass-front-v042',seedEstablished:true,seed:500,targetArea:j.affectedArea,materialConsumed:j.affectedArea*earthDomainForState(b.s,j.domainId).nativeFraction*hungerDomainStockDensity(b.s)});j.frontCapital=j.seed+j.materialConsumed*.4;j.remoteFuel=j.frontCapital*.001;domain.stock=domain.initialStock-j.materialConsumed;}
 b.api.hungerMarineAccess=()=>({passage:true});b.f.siteRates.hollow.hungerDomainsUpkeep=hungerDomainsBiomassDemand(b.s,at(b.s,'hollow'));
 const expected=b.s.hungerDomains.jobs.reduce((n,j)=>n+Math.min(j.affectedArea,j.frontCapital/500000),0),coverage=predatoryFinalePhysicalCoverage(b.s,b.api,b.f);assert.equal(coverage.frontAreaKm2,expected);assert.equal(coverage.areaKm2,1000+expected);assert.equal(coverage.frontIds.length,2);assert(coverage.frontAreaKm2<=b.s.hungerDomains.jobs.reduce((n,j)=>n+j.affectedArea,0),'excess retained tissue is thickness, never extra geographic coverage');
 b.s.planetaryScale.districts=[];at(b.s,'hollow').biomass=700000;const colony=predatoryFinaleQuote(b.s,{kind:'departure',broodSize:'colony'},b.api,b.f);assert.equal(colony.physicalArea,expected);assert.equal(colony.ok,true,colony.reason);
 const old=clone(b.s);old.hungerDomains.stockProfile='compressed-v040';for(const j of old.hungerDomains.jobs){const d=old.hungerDomains.domains[j.domainId];d.initialStock/=2000;j.materialConsumed=j.affectedArea*earthDomainForState(old,j.domainId).nativeFraction*hungerDomainStockDensity(old);j.frontCapital=j.seed+j.materialConsumed*.4;d.stock=d.initialStock-j.materialConsumed;}
 assert(predatoryFinalePhysicalCoverage(old,b.api,b.f).frontAreaKm2<1,'old compressed source budgets cannot be promoted to continuous terrain cover');
 assert.equal(predatoryFinaleAction(b.s,'predatory-finale-start',{kind:'departure',broodSize:'colony'},b.api).ok,true);const r=b.s.predatoryFinale.current,p=b.s.projects.find(p=>p.id===r.projectId);predatoryFinaleProjectComplete(b.s,p,b.api);b.s.projects=b.s.projects.filter(j=>j!==p);assert.equal(predatoryFinaleAction(b.s,'predatory-finale-load',{amount:108000},b.api).ok,true);assert.equal(predatoryFinaleAction(b.s,'predatory-finale-commit',{confirm:true},b.api).ok,true);tick(b,1);const progress=r.progress;
 b.s.hungerDomains.jobs[0].remoteFuel=0;assert.equal(predatoryFinalePhysicalCoverage(b.s,b.api,b.f).frontIds.length,1,'remote fuel is a current physical obligation');b.s.hungerDomains.jobs[1].remoteFuel=0;tick(b,1);assert(r.progress<progress);assert.match(r.reason,/supplied living coverage/);valid(b);b.s.hungerDomains.jobs[0].remoteFuel=1e8;b.api.authorityReason=()=> 'This gateway is now autonomous.';assert.equal(predatoryFinalePhysicalCoverage(b.s,b.api,b.f).frontAreaKm2,0);
});
