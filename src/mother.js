import {loseFoodSourceCondition} from './food-vulnerability.js';
import {residencePopulation} from './migration-residence.js';
import { bodyEnergyBalance } from './body-operation.js';
import {EARTH_SITES} from './earth-setting.js';
import {hungerIdentitySummary} from './hunger-narrative.js';
import {motherBerthAccess,motherBerthAction,motherBerthTick,motherBerthView} from './mother-berths.js';
import { territorialAccess, daughterAt, agreementAccess } from './governance.js';
import { dominionIndustry } from './dominion.js';
import { mobilityCapacity } from './mobility.js';
import { commissioningView } from './continuation.js';
import { groupModifiers } from './adaptations.js';
import { LATE_CREATURES } from './late-content.js';
import { createMotherStrategy, motherStrategyAction, motherStrategyTick, planMotherStrategy, motherStrategyView, restoreMotherStrategy } from './mother-strategy.js';

// Mother has no second treasury. Every asset and formation draws on late.mother;
// every harvest consumes the feedstock of the actual place where it is grown.
export const MOTHER_ASSETS = [
  { id:'habitat', name:'Independent receiving chambers', cost:400, duration:140, energy:4, upkeep:.04, supply:0, production:0, support:false, defense:0 },
  { id:'anchor', name:'Paid lineage landing anchor', cost:200, duration:0, energy:0, upkeep:.02, supply:0, production:0, support:false, defense:1 },
  { id:'collector', name:'Lineage collecting crown', cost:180, duration:90, energy:0, upkeep:.025, supply:22, production:0, support:false, defense:0 },
  { id:'digester', name:'Ancestral feeding bed', cost:420, duration:150, energy:6, upkeep:.06, supply:0, production:2.8, support:false, defense:0 },
  { id:'relay', name:'Choir supply nursery', cost:500, duration:180, energy:4, upkeep:.055, supply:0, production:0, support:true, defense:4 },
  { id:'stronghold', name:'First brood command heart', cost:800, duration:240, energy:8, upkeep:.09, supply:0, production:0, support:true, defense:12 },
];
const definition=id=>MOTHER_ASSETS.find(x=>x.id===id);
const at=(s,id)=>s.sites.find(x=>x.id===id);
const active=o=>['moving','fighting','holding'].includes(o.status);
const held=(s,site)=>!!site&&!site.owned&&!site.ruined&&!site.owner&&!daughterAt(s,site)&&(site.lineage||s.lineage?.strategy?.holdings.includes(site.id)&&s.lineage.sites.some(row=>row.siteId===site.id&&row.assets.some(a=>a.kind==='anchor'&&a.status==='held'&&a.health>EPS)));
const registeredSites=s=>s.sites.filter(t=>t.lineage||s.lineage?.strategy?.holdings.includes(t.id));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const good=(message='')=>({ok:true,message});
const bad=message=>({ok:false,message});
const sum=xs=>xs.reduce((n,x)=>n+x,0);
const EPS=1e-8;
const arkCargo=s=>sum((s.forces?.groups||[]).filter(g=>g.location.kind==='ark').map(g=>g.biomass+sum(g.capital)))+mobilityCapacity(s);
const message=(s,api,text,tone='normal')=>api.note?.(s,text,tone);
const entries=(s,id)=>s.lineage?.sites.find(x=>x.siteId===id)?.assets||[];
const live=(s,id)=>entries(s,id).filter(a=>a.status==='held'&&a.health>EPS&&held(s,at(s,id)));
const workAt=(s,id)=>s.lineage?.jobs.find(j=>j.siteId===id);
const rights='Existing daughters and independent minds keep their own territories, reserves, and right to refuse. Only your own future seed instructions are offered.';

export function createMotherEconomy(){return {version:3,strategy:createMotherStrategy(),initialized:false,serial:0,clock:0,sites:[],jobs:[],knowledge:[],history:[],invested:0,upkeep:0,harvested:0,received:0,lost:0,negotiation:null,compact:null,legacyBerths:[],legacyFinale:null,legacyOperations:[],legacyClauses:[]};}
function record(s,text,siteId=null){s.lineage.history.push({time:s.elapsed,siteId,text});if(s.lineage.history.length>40)s.lineage.history.shift();}
function locationBudget(s,site,api={}){
  const assets=live(s,site.id),passive=Math.min(4,Math.max(0,site.energy||0)*.05);
  const supply=passive+Math.min(Math.max(0,site.energy||0),sum(assets.map(a=>definition(a.kind).supply*a.health)));
  const residents=residencePopulation(s,site.id),demand=sum(assets.map(a=>definition(a.kind).energy))+residents/100000*2,maintenance=sum(assets.map(a=>definition(a.kind).upkeep))+residents/100000*.1;
  const energy = bodyEnergyBalance(supply, demand), factor = energy.maintenanceFactor;
  const free=energy.available,fleetFactors={};let available=free-(workAt(s,site.id)?Math.min(2,free):0),attention=assets.filter(a=>definition(a.kind).support&&a.health>=.5).length*2;
  for(const j of (api.fleetConstructionWork?.(s)||[]).filter(j=>j.actorId==='mother'&&j.siteId===site.id)){const rate=attention>=j.attention?Math.min(1,available/Math.max(1,j.energy)):0;fleetFactors[j.id]=rate;available-=rate*j.energy;attention=Math.max(0,attention-j.attention);}
  return {supply,demand,maintenance,factor,free,fleetFactors,production:sum(assets.map(a=>definition(a.kind).production*a.health))*factor};
}
export function motherHasSupport(s,siteId){
  const site=at(s,siteId);if(!held(s,site)||!s.lineage?.initialized)return false;
  const budget=locationBudget(s,site);
  return budget.factor>=.999&&live(s,siteId).some(a=>definition(a.kind).support&&a.health>=.5);
}
export function motherFleetBuildFactor(s,job,work,dt,api={}){return motherHasSupport(s,job.siteId)?locationBudget(s,at(s,job.siteId),api).fleetFactors[job.id]||0:0;}
export function motherOperationSupport(s,o){return motherHasSupport(s,o.sourceId)||!!s.lineage?.legacyOperations.includes(o.id)&&o.actorId==='mother'&&active(o)&&held(s,at(s,o.sourceId));}
export function motherKnows(s,siteId){return !!s.lineage?.knowledge.includes(siteId);}
export function motherDefense(s,siteId){const site=at(s,siteId);return held(s,site)?sum(live(s,siteId).map(a=>definition(a.kind).defense*a.health))*locationBudget(s,site).factor:0;}
export function motherCanBerth(s,siteId){return motherBerthAccess(s,siteId)||(s.lineage?.legacyBerths||[]).includes(siteId)&&!s.late.mother.opposed&&held(s,at(s,siteId))||!!s.lineage?.compact&&s.lineage.compact.status==='active'&&s.lineage.compact.recipientId===siteId&&!s.late.mother.opposed&&held(s,at(s,siteId));}
export function motherCapability(s){
  const sites=registeredSites(s),productive=sites.filter(x=>live(s,x.id).some(a=>definition(a.kind).production>0)),supports=sites.filter(x=>motherHasSupport(s,x.id));
  const groups=(s.forces?.groups||[]).filter(g=>g.actorId==='mother'&&g.capital.length&&['warden','colossus'].includes(g.formId));
  const projects=(s.lineage?.jobs||[]).filter(j=>held(s,at(s,j.siteId)));
  const stronghold=at(s,'cradle'),controlled=!!stronghold?.owned&&!daughterAt(s,stronghold)&&stronghold.administration==='rule';
  return {productiveSites:productive.map(x=>x.id),supportSites:supports.map(x=>x.id),groups:groups.length,projects:projects.length,strongholdControlled:controlled,defeated:!!s.lineage?.initialized&&controlled&&!productive.length&&!supports.length&&!projects.length&&!groups.length};
}
function paymentSource(s,p={},amount=500){
  const a=s.late.ark,selected=at(s,p.siteId||s.selectedSite),candidates=[];
  if(p.sourceKind!=='ark'&&selected?.owned&&!daughterAt(s,selected)&&selected.owner!=='sibling'&&selected.act===5)candidates.push({kind:'site',site:selected,bank:selected});
  if(p.sourceKind!=='site'&&a.built&&!a.voyage&&at(s,a.location)?.act===5)candidates.push({kind:'ark',site:at(s,a.location),bank:a});
  candidates.sort((a,b)=>Number(b.bank.biomass+EPS>=amount)-Number(a.bank.biomass+EPS>=amount));
  for(const source of candidates){
    const receiver=s.sites.find(x=>held(s,x)&&(!p.recipientId||p.recipientId===x.id)&&(source.site.id===x.id||source.site.neighbors.includes(x.id)));
    if(receiver)return {...source,receiver};
  }
  return null;
}
function transferReason(s,p={},amount=500){
  if(s.late.mother.stage==='distant')return 'Wait until Mother makes contact.';
  const source=paymentSource(s,p,amount);
  if(!source)return 'Bring a landed ark or a directly controlled stellar reserve beside a Mother-held lineage port. Earth cannot transfer material across an absent route.';
  if(source.bank.biomass+EPS<amount)return `Keep ${amount} biomass in ${source.kind==='ark'?'the ark at': 'your reserve at'} ${source.site.name}.`;
  return '';
}
const legacyTerms=()=>({id:'legacy',earthSiteId:null,amount:0,period:0,grace:0});
const provisionTerms=amount=>({id:'provision',earthSiteId:null,amount,period:600,grace:120});
const stewardshipTerms=earthSiteId=>({id:'stewardship',earthSiteId,amount:0,period:0,grace:120});
const earth=s=>s.sites.filter(t=>EARTH_SITES[t.id]);
function stewardshipReason(s,id,f=null){
  const t=at(s,id),r=s.dominion?.regions[id];
  if(!t||!EARTH_SITES[t.id]||!t.owned||t.ruined||t.owner==='sibling'||daughterAt(s,t))return 'Offer only an Earth region you actually direct. An independent mind cannot inherit this promise without consent.';
  if(t.population<=0||t.industry<=0||!t.owner||!s.campaign.factions[t.owner])return 'This clause needs a living civic population and actual productive industry.';
  if((s.forces?.occupations||[]).some(o=>o.siteId===id)||t.administration==='rule'||!territorialAccess(s,t))return 'Mother refuses a protection pledge over occupied industry or a partner that has not consented. Offer routed provision instead, or reconcile the region first.';
  if(!r||r.termsAt===null||r.autonomy!=='independent'||r.extraction>35||!['steady','generous'].includes(r.service))return 'First establish paid local terms: independent civic authority, at least steady services, and no more than 35% extraction.';
  if(r.serviceBreached)return 'The named civic partner has suspended its terms. Complete its actual service-recovery period before pledging them again.';
  if(dominionIndustry(s,t).civic<=EPS)return 'The named partner must retain a real share of functioning production.';
  const rate=f?.siteRates?.[id];
  if(t.health<.5||rate&&(rate.service<.999||rate.maintenanceFactor<.999||(rate.dominionUpkeep??rate.dominionSupport??0)<(r.service==='generous'?.1:.05)-EPS))return 'Restore the named Earth partner’s paid services and local operating power.';
  return '';
}
function recordedEarthIdentityCoercion(s){return [...(s.lifeAccount?.receipts||[]),...(s.lifeAccount?.sourceRanges||[])].filter(r=>r.people>0&&r.coercive===true&&(r.outcome==='unified-living'&&['unification','domain-unification'].includes(r.sourceSystem)||r.outcome==='consumed'&&['incorporation','feeding-series'].includes(r.sourceSystem))&&(r.siteId?!!EARTH_SITES[r.siteId]:r.domainId&&Object.hasOwn(s.hungerDomains?.domains||{},r.domainId)));}
function coerciveEarth(s){return [...recordedEarthIdentityCoercion(s),...earth(s).filter(t=>{
  const r=s.dominion?.regions[t.id];
  return r?.destroyed||(s.hungerSwarm?.losses||[]).some(l=>l.siteId===t.id&&l.population>0)||(s.hungerDomains?.jobs||[]).some(j=>j.siteId===t.id&&j.affectedArea>0&&['harvest','convert','tribute'].includes(j.mode))||t.owned&&!daughterAt(s,t)&&((s.forces?.occupations||[]).some(o=>o.siteId===t.id&&o.actorId==='player')||t.administration==='rule'||r?.termsAt!=null&&(r.extraction>35||r.autonomy==='command'));
})];}
function clauseDescription(s,t){
  if(t.id==='legacy')return 'Previously ratified terms are preserved. No new recurring duty is imposed by loading this memory.';
  if(t.id==='stewardship')return `Keep ${at(s,t.earthSiteId)?.name||'the named Earth partner'} productive under its consenting independent civic authority, with at least steady paid services and no more than 35% extraction. A lapse allows ${t.grace} seconds to repair or negotiate another clause; no successor mind inherits the obligation.`;
  return `Deliver ${t.amount} biomass every ${t.period} seconds to the agreed lineage port from an adjacent commanded stellar reserve or a landed ark. A missed deadline allows ${t.grace} seconds of grace. Earth reserves never transfer across an absent route.`;
}
// Only future, explicitly accepted provision clauses use these bounded prices.
// Existing talks and compacts retain their exact accepted amount.
function compactContext(s,api={},f=null){
  const reasons=[],daughters=s.campaign.daughters.filter(d=>['entrusted','independent'].includes(d.status)),agreements=s.governance?.agreements||[];
  const independentHome=s.sites.some(t=>t.act===5&&s.late.commissioning.records[t.id]?.qualifiedAt!=null&&(api.commissioning?api.commissioning(s,t,f||undefined):commissioningView(s,t,f)).qualified);
  const breached=daughters.some(d=>d.grievance>=60||agreements.some(a=>a.status==='breached'&&a.participants.includes(d.id)));
  const honored=!breached&&daughters.some(d=>d.grievance<=20&&agreements.some(a=>a.kind==='joint-project'&&a.status==='active'&&a.participants.includes(d.id)&&a.arrears===0&&a.elapsed>=120&&a.asset&&!a.asset.lost&&a.asset.capital>0&&daughterAt(s,a.asset.siteId)?.id===d.id&&at(s,a.asset.siteId)?.health>=.9&&a.contributions.some(c=>c.actorId==='player'&&c.amount-c.refunded>0)&&a.contributions.some(c=>c.actorId===d.id&&c.amount-c.refunded>0)));
  const force=actor=>sum((s.forces?.groups||[]).filter(g=>g.actorId===actor&&g.location.kind==='site'&&at(s,g.location.siteId)?.act===5&&g.readiness>=.5&&g.capital.length&&g.biomass>=g.capital.length*3).map(g=>(LATE_CREATURES.find(d=>d.id===g.formId)?.defense||(g.formId==='warden'?2:0))*g.capital.length*g.readiness*groupModifiers(g).strength));
  const playerStrength=force('player'),motherStrength=force('mother');
  const military=playerStrength>=20&&playerStrength>=2*Math.max(1,motherStrength)?-25:motherStrength>=20&&motherStrength>=2*Math.max(1,playerStrength)?25:0;
  const adjustment=(independentHome?-25:0)+(breached?50:honored?-25:0)+military;
  if(recordedEarthIdentityCoercion(s).length)reasons.push('Exact recorded forced identity changes or civilian consumption on Earth increase only this new provision quote; voluntary unity is not treated as coercion and accepted terms remain unchanged.');
  const currentIdentity=hungerIdentitySummary(s);if(currentIdentity)reasons.push(currentIdentity);
  reasons.push(independentHome?'A currently qualified, self-sustaining stellar home reduces new provision by 25 biomass.':'A landing or imported reserve alone earns no independence discount.');
  reasons.push(breached?'Unresolved daughter grievances or breached agreements add 50 biomass to new provision.':honored?'Paid, completed shared infrastructure with a daughter under honored terms reduces new provision by 25 biomass.':'Daughter presence or policy labels alone earn no treatment discount.');
  reasons.push(military<0?'Your ready, provisioned stellar combat strength has at least a two-to-one advantage: new provision is reduced by 25 biomass.':military>0?'Mother’s ready, provisioned stellar combat strength has at least a two-to-one advantage: new provision increases by 25 biomass.':'Neither side has a qualifying two-to-one advantage in ready, provisioned stellar combat bodies.');
  reasons.push('These adjustments apply only to a new routed clause, bounded at 50–300 biomass per delivery. Already accepted terms stay fixed.');
  return {independentHome,daughterTreatment:breached?'breached':honored?'honored':'unproven',playerStrength,motherStrength,military,adjustment,reasons};
}
export function motherCompactOffers(s,api={},f=null){
  const candidates=earth(s).filter(t=>t.owned&&t.owner&&t.population>0&&t.industry>0&&!daughterAt(s,t));
  const protectedSite=candidates.find(t=>!stewardshipReason(s,t.id)),coercive=coerciveEarth(s),context=compactContext(s,api,f),amount=clamp((coercive.length?200:100)+context.adjustment,50,300);
  const stewardship=stewardshipTerms(protectedSite?.id||candidates[0]?.id||null),provision=provisionTerms(amount);
  return {context,defaultId:protectedSite?'stewardship':'provision',rationale:(protectedSite?`Your recorded accord at ${protectedSite.name} makes a protected productive partnership credible. Mother offers to accept its continued service instead of a recurring levy.`:coercive.length?'Your recorded Earth occupations, extraction, destruction, forced identity changes or civilian consumption do not support a protection pledge. Mother demands a larger, physically delivered provision commitment.':'No qualifying productive Earth accord is available to pledge. Mother offers a physically delivered provision commitment.')+' '+context.reasons.join(' '),offers:[
    {...stewardship,name:'Preserve a productive Earth accord',description:clauseDescription(s,stewardship),reason:stewardshipReason(s,stewardship.earthSiteId)},
    {...provision,name:protectedSite?'Counteroffer: routed provision':'Routed provision',description:clauseDescription(s,provision),reason:''},
  ]};
}
function selectedTerms(s,p={},api={},quotedOffers=null){
  const id=p.kind;if(!id)return null;
  const offers=quotedOffers||motherCompactOffers(s,api);
  if(id==='provision')return provisionTerms(offers.offers.find(o=>o.id==='provision').amount);
  if(id==='stewardship')return stewardshipTerms(p.targetId||offers.offers.find(o=>o.id==='stewardship').earthSiteId);
  return null;
}
function negotiationReason(s,kind,p={},api={},quotedOffers=null){
  if(!['join','autonomy'].includes(kind))return 'Choose belonging or an autonomy compact.';
  if(s.lineage.negotiation)return 'Finish or cancel the material negotiation already underway.';
  if(!s.discoveries.includes('lineage_memory'))return 'Discover the lineage’s instructions before proposing terms.';
  if(s.late.mother.paid<(kind==='join'?1000:500))return `Deliver ${kind==='join'?1000:500} biomass to an actual lineage port before requesting these terms.`;
  const terms=selectedTerms(s,p,api,quotedOffers);if(!terms)return 'Choose a concrete Earth-accord or routed-provision clause. Existing independent minds and their reserves cannot be offered.';
  if(terms.id==='stewardship'){const reason=stewardshipReason(s,terms.earthSiteId);if(reason)return reason;}
  const c=s.lineage.compact;
  if(c?.status==='active'&&c.kind===kind&&!s.late.mother.opposed&&(!p.kind||c.terms.id===terms.id&&c.terms.earthSiteId===terms.earthSiteId&&c.terms.amount===terms.amount))return 'These terms are already ratified. A different counteroffer still needs paid negotiations.';
  return transferReason(s,p,150);
}
function negotiationBody(s,n,api={}){return n.sourceKind==='ark'?(api.vesselBodyFor?.(s,n.sourceVesselId||'vessel-1')||(!api.vesselBodyFor&&(n.sourceVesselId||'vessel-1')==='vessel-1'?s.late.ark:null)):at(s,n.siteId);}
function negotiationLiveReason(s,n,f=null,api={}){
  const source=at(s,n.siteId),receiver=at(s,n.recipientId);
  if(!held(s,receiver))return 'The receiving lineage port has been lost.';
  if(n.sourceKind==='site'&&(!source?.owned||daughterAt(s,source)||source.owner==='sibling'))return 'The funding body is no longer under your authority. Its new mind has not consented.';
  const body=negotiationBody(s,n,api);
  if(n.sourceKind==='ark'&&(!body?.built||body.voyage||body.location!==n.siteId))return 'Return the ark to the agreed negotiating berth.';
  if(source.id!==receiver.id&&!source.neighbors.includes(receiver.id))return 'The agreed material route is unavailable.';
  if(n.terms.id==='stewardship')return stewardshipReason(s,n.terms.earthSiteId,f);
  return '';
}
function compactReason(s,c,f=null){
  if(!c||c.terms.id==='legacy')return '';
  if(c.terms.id==='stewardship')return stewardshipReason(s,c.terms.earthSiteId,f);
  return s.elapsed>c.nextDueAt+EPS?`Deliver the overdue ${c.terms.amount} biomass to ${at(s,c.recipientId).name} through an actual supported route.`:'';
}
function clausePaymentReason(s,p={}){
  const c=s.lineage.compact;
  if(!c||c.status!=='active'||c.terms.id!=='provision')return 'There is no active provision clause to pay. A breached compact requires fresh negotiations.';
  if(s.elapsed+EPS<c.nextDueAt-c.terms.period)return 'One installment is already paid ahead. The next delivery window has not opened.';
  return transferReason(s,{...p,recipientId:c.recipientId},c.terms.amount);
}
function breachCompact(s,text,api,hostile=true){
  const c=s.lineage.compact;if(!c||c.status!=='active')return;
  c.status='breached';c.breach=text;s.late.mother.parley=false;if(hostile)s.late.mother.opposed=true;
  const consequence=`${text} The diplomatic berth and peaceful compact cease. Only Mother’s surviving, funded nurseries can organize an intervention; no reserve or independent mind is confiscated.`;
  record(s,consequence,c.recipientId);message(s,api,consequence,'warning');
}
function enforceCompact(s,f,dt,api){
  const c=s.lineage.compact;if(!c||c.status!=='active'||c.terms.id==='legacy')return;
  const reason=compactReason(s,c,f),previous=c.arrears;
  c.arrears=reason?Math.min(c.terms.grace,c.terms.id==='provision'?Math.max(0,s.elapsed-c.nextDueAt):c.arrears+dt):0;
  if(reason&&previous===0)message(s,api,`${reason} You have ${Math.ceil(c.terms.grace-c.arrears)} seconds to honor the clause or complete a different paid counteroffer before Mother revokes the compact.`, 'warning');
  if(reason&&c.arrears>=c.terms.grace-EPS)breachCompact(s,reason,api);
}
export function motherResolutionReason(s,id){
  const m=s.late.mother,c=s.lineage?.compact;
  const legacy=s.lineage?.legacyFinale;if(legacy?.target===id&&s.projects.some(p=>p.id===legacy.projectId&&p.kind==='finale'&&p.target===id))return '';
  if(id==='join'&&(!c||c.status!=='active'||c.kind!=='join'||!held(s,at(s,c.recipientId))||m.opposed||m.paid<1000))return 'Ratify a paid belonging compact at a lineage port after delivering 1,000 biomass. Existing independent minds retain their own rights.';
  if(id==='bargain'&&(!c||c.status!=='active'||c.kind!=='autonomy'||!held(s,at(s,c.recipientId))||m.opposed||m.paid<500))return 'Ratify an autonomy compact through paid, sustained negotiations at a lineage port after delivering 500 biomass.';
  if(['join','bargain'].includes(id)&&c?.status==='active'){const reason=compactReason(s,c);if(reason||c.arrears>0)return `Honor the compact clause before committing an inheritance: ${reason||'restore the promised local service.'}`;}
  if(id==='replace'){
    const capacity=motherCapability(s);
    if(!m.opposed)return 'Declare opposition before attempting to replace Mother.';
    if(!capacity.strongholdControlled)return 'Secure the actual First Appetite stronghold under your own authority.';
    if(!capacity.defeated)return 'Take or destroy Mother’s remaining productive sites and supply nurseries, stop her committed construction, and defeat her surviving intervention formations.';
  }
  return '';
}
export function motherAction(s,action,p={},api={}){
  const berthAction=motherBerthAction(s,action,p,{...api,motherHasSupport,motherMaterialBank});if(berthAction)return berthAction;
  const strategyAction=motherStrategyAction(s,action,p,{...api,motherHasSupport},{paymentSource,transferReason});if(strategyAction)return strategyAction;
  if(!['mother-pay','mother-clause-pay','mother-oppose','mother-parley','mother-compact','mother-cancel-talks','mother-abandon-talks','mother-destroy-asset'].includes(action))return null;
  s.lineage ||= createMotherEconomy();const m=s.late.mother;
  if(action==='mother-pay'){
    if(m.paid>=2000)return bad('The agreed material contribution is already fully delivered.');
    const reason=transferReason(s,p);if(reason)return bad(reason);const source=paymentSource(s,p);if(!s.lineage.initialized)initialize(s,api);
    source.bank.biomass-=500;s.stats.spent+=500;m.biomass+=500;m.paid+=500;if(!s.lineage.knowledge.includes(source.site.id))s.lineage.knowledge.push(source.site.id);m.relation=clamp(m.relation+15,-100,100);
    const text=`500 biomass travels from ${source.kind==='ark'?'the ark at ':''}${source.site.name} to ${source.receiver.name}. Mother’s reserve receives exactly what yours surrendered.`;
    record(s,text,source.receiver.id);message(s,api,text,'story');return good(text);
  }
  if(action==='mother-clause-pay'){
    const reason=clausePaymentReason(s,p);if(reason)return bad(reason);
    const c=s.lineage.compact,amount=c.terms.amount,source=paymentSource(s,{...p,recipientId:c.recipientId},amount);
    source.bank.biomass-=amount;s.stats.spent+=amount;m.biomass+=amount;m.earned+=amount;s.lineage.received+=amount;
    c.deliveries++;c.nextDueAt=c.ratifiedAt+(c.deliveries+1)*c.terms.period;c.arrears=0;
    const text=`${amount} biomass is delivered from ${source.kind==='ark'?'the ark at ':''}${source.site.name} to ${source.receiver.name} under the provision clause. The next installment is due at ${Math.round(c.nextDueAt)} seconds.`;
    record(s,text,c.recipientId);message(s,api,text,'story');return good(text);
  }
  if(action==='mother-oppose'){
    if(m.stage==='distant')return bad('Wait until Mother makes contact.');
    if(!s.lineage.initialized)initialize(s,api);
    if(!m.opposed){m.opposed=true;m.parley=false;m.relation=clamp(m.relation-25,-100,100);breachCompact(s,'You explicitly refuse the negotiated clause.',api);message(s,api,'You refuse Mother’s authority. Existing material contributions stay delivered; ratified terms are breached, and her surviving nurseries can organize interventions.','story');}
    return good();
  }
  if(action==='mother-parley'||action==='mother-compact'){
    const kind=action==='mother-parley'?'autonomy':p.id,reason=negotiationReason(s,kind,p,api);if(reason)return bad(reason);
    const source=paymentSource(s,p,150),acceptedTerms=selectedTerms(s,p,api);if(!s.lineage.initialized)initialize(s,api);source.bank.biomass-=150;s.stats.spent+=150;
    s.lineage.legacyClauses=s.lineage.legacyClauses.filter(id=>!id.startsWith('talk:'));
    s.lineage.negotiation={kind,siteId:source.site.id,recipientId:source.receiver.id,sourceKind:source.kind,sourceVesselId:source.kind==='ark'?(api.currentVesselId?.(s)||'vessel-1'):null,cost:150,duration:120,progress:0,startedAt:s.elapsed,terms:acceptedTerms};
    message(s,api,`150 biomass is committed to 120 seconds of ${kind==='join'?'belonging':'autonomy'} negotiations between ${source.site.name} and ${source.receiver.name}. Opposition continues until both sides ratify. ${clauseDescription(s,s.lineage.negotiation.terms)} ${rights}`,'story');return good();
  }
  if(action==='mother-abandon-talks'){
    const n=s.lineage.negotiation;if(!n)return bad('There are no funded talks to abandon.');
    const lost=n.cost*(1-n.progress/n.duration);s.stats.lost+=lost;s.lineage.negotiation=null;s.lineage.legacyClauses=s.lineage.legacyClauses.filter(id=>!id.startsWith('talk:'));
    message(s,api,`The talks are abandoned. ${lost.toFixed(1)} unspent committed biomass is lost at the original negotiating route; no reserve or mind is appropriated.`,'warning');return good();
  }
  if(action==='mother-cancel-talks'){
    const n=s.lineage.negotiation;if(!n)return bad('There are no funded talks to cancel.');
    const reason=negotiationLiveReason(s,n,null,api);if(reason)return bad(`${reason} The committed material cannot be returned to another place or mind.`);
    const refund=n.cost*(1-n.progress/n.duration),bank=negotiationBody(s,n,api);
    if(n.sourceKind==='ark'&&bank.biomass+refund+(api.vesselCargoCapacityUsed?.(s,n.sourceVesselId)??arkCargo(s))>bank.capacity+EPS)return bad('Make room in the ark before recovering the unspent commitment.');
    bank.biomass+=refund;s.stats.recovered+=refund;s.lineage.negotiation=null;s.lineage.legacyClauses=s.lineage.legacyClauses.filter(id=>!id.startsWith('talk:'));message(s,api,`${refund.toFixed(1)} unspent negotiating biomass returns to the original reserve. No compact is ratified.`);return good();
  }
  const site=at(s,p.siteId||s.selectedSite),asset=entries(s,site?.id).find(a=>a.id===p.id);
  if(!asset||asset.status!=='captured')return bad('Choose an actual captured lineage asset.');
  if(!site?.owned||daughterAt(s,site))return bad('Only the mind controlling this captured place can decide its anatomy’s fate.');
  asset.status='destroyed';asset.health=0;record(s,`${definition(asset.kind).name} at ${site.name} is deliberately destroyed. No biomass is recovered.`,site.id);message(s,api,s.lineage.history.at(-1).text,'warning');return good();
}
function initialize(s,api){
  const l=s.lineage;l.initialized=true;
  for(const site of registeredSites(s)){l.sites.push({siteId:site.id,assets:[]});l.knowledge.push(site.id);}
  record(s,'Mother’s visible lineage economy uses only her remaining recorded reserve. Construction must be funded before anything can produce or support an intervention.');
  message(s,api,'The older lineage has actual places to sustain: collecting crowns, feeding beds, and nurseries at its held ports. Its construction spends the reserve it already possesses.','story');
}
/** Common fleet founding consumes its carried 200 only after this hook succeeds. */
export function motherFleetFoundReason(s,actorId,target){
  const site=typeof target==='string'?at(s,target):target;
  if(actorId!=='mother')return 'This founding hook belongs to Mother.';
  if(!site||site.act!==5||site.ruined)return 'Choose a viable stellar shore.';
  if(site.owned||site.owner||site.population>0||site.industry>0||site.lineage||daughterAt(s,site)||s.lineage?.strategy?.holdings.includes(site.id))return 'Mother can found only on genuinely unclaimed, uninhabited ground; existing minds and recorded territorial commitments cannot be overwritten.';
  if(!motherKnows(s,site.id))return 'Mother must complete an actual survey before founding here.';
  return '';
}
export function motherFleetFound(s,vessel,target,commitment={},api={}){
  const site=typeof target==='string'?at(s,target):target;
  const reason=motherFleetFoundReason(s,vessel?.ownerId,site);if(reason)return bad(reason);
  const body=vessel.body;
  if(commitment.capital!==200||vessel.controllerId!=='mother'||!body?.built||body.voyage||body.location!==site.id||(body.biomass??0)<200-EPS)return bad('A Mother-controlled vessel must be landed here with the actual 200-biomass founding commitment.');
  if(!s.lineage.initialized)initialize(s,api);
  site.discovered=true;s.lineage.strategy.holdings.push(site.id);s.lineage.invested+=200;
  s.lineage.sites.push({siteId:site.id,assets:[{id:`lineage-${++s.lineage.serial}`,kind:'anchor',capital:200,health:1,status:'held'}]});
  const text=`Mother’s vessel establishes a paid 200-biomass landing anchor at ${site.name}. It grants no free feeding bed, collector or support nursery; those must still be funded and grown here.`;
  record(s,text,site.id);message(s,api,text,'story');return good(text);
}
export function motherOwnsPort(s,siteId){return held(s,at(s,siteId));}
export function motherMaterialBank(s,site){const t=typeof site==='string'?at(s,site):site;return t&&!t.lineage&&s.lineage?.strategy?.holdings.includes(t.id)?t:s.late.mother;}
function startProject(s,site,kind,api){
  const d=definition(kind),m=s.late.mother,bank=motherMaterialBank(s,site);if(!held(s,site)||bank.biomass+EPS<d.cost||workAt(s,site.id))return false;
  if(entries(s,site.id).some(a=>a.kind===kind))return false; // Lost anatomy never returns for free, or silently respawns.
  bank.biomass-=d.cost;if(bank===m)m.spent+=d.cost;s.lineage.invested+=d.cost;
  const j={id:`lineage-${++s.lineage.serial}`,siteId:site.id,kind,cost:d.cost,duration:d.duration,progress:0,startedAt:s.elapsed};s.lineage.jobs.push(j);
  const text=`Mother commits ${d.cost} biomass to ${d.name.toLowerCase()} at ${site.name}. ${d.duration} seconds of local construction remain.`;record(s,text,site.id);if(site.discovered||m.stage!=='distant')message(s,api,text);return true;
}
function detectLosses(s,api){
  for(const row of s.lineage.sites){
    const site=at(s,row.siteId);if(held(s,site))continue;
    if(row.assets.some(a=>a.status==='held')||s.lineage.jobs.some(j=>j.siteId===site.id))api.fleetLostSite?.(s,site.id,api);
    for(const asset of row.assets.filter(a=>a.status==='held')){
      asset.status=site.owned?'captured':'destroyed';if(asset.status==='destroyed')asset.health=0;
      s.lineage.lost+=asset.capital;s.late.mother.lost+=asset.capital;
      const text=`Mother loses ${definition(asset.kind).name.toLowerCase()} at ${site.name}: ${asset.capital} paid biomass ${asset.status==='captured'?'is held by the new controller and no longer serves her':'is destroyed'}.`;
      record(s,text,site.id);message(s,api,text,'warning');
    }
    for(const job of s.lineage.jobs.filter(j=>j.siteId===site.id)){
      if(!job.repairAssetId){s.lineage.lost+=job.cost;s.late.mother.lost+=job.cost;}record(s,`The ${job.cost}-biomass ${definition(job.kind).name.toLowerCase()} commitment at ${site.name} is lost with its construction site.`,site.id);message(s,api,s.lineage.history.at(-1).text,'warning');
    }
    s.lineage.jobs=s.lineage.jobs.filter(j=>j.siteId!==site.id);
    if(s.lineage.compact?.recipientId===site.id)breachCompact(s,'The compact’s actual receiving lineage port has been lost.',api,false);
  }
}
/** Contest operations keep the exact funded identity, rather than an actor-wide target. */
export function motherProjectAt(s,siteId,projectId=null){return (s.lineage?.jobs||[]).find(j=>j.siteId===siteId&&(!projectId||j.id===projectId))||null;}
export function motherDisrupt(s,projectId,api={}){
  const job=(s.lineage?.jobs||[]).find(j=>j.id===projectId);if(!job)return false;
  s.lineage.jobs=s.lineage.jobs.filter(j=>j!==job);if(!job.repairAssetId){s.lineage.lost+=job.cost;s.late.mother.lost+=job.cost;}
  record(s,`A supplied operation destroys the specific ${job.cost}-biomass ${definition(job.kind).name.toLowerCase()} commitment at ${at(s,job.siteId).name}.`,job.siteId);message(s,api,s.lineage.history.at(-1).text,'warning');return true;
}
function observe(s){
  const sources=s.sites.filter(x=>held(s,x)),visible=new Set(s.lineage.knowledge),a=s.late.ark;
  const near=id=>sources.some(x=>x.id===id||x.neighbors.includes(id));
  if(a.built&&a.launched&&!a.voyage&&near(a.location))visible.add(a.location);
  for(const g of s.forces?.groups||[])if(g.actorId==='player'&&g.location.kind==='site'&&near(g.location.siteId))visible.add(g.location.siteId);
  s.lineage.knowledge=[...visible];
}
function plan(s,api){
  const m=s.late.mother;
  planMotherStrategy(s,{...api,motherHasSupport});
  for(const site of s.sites.filter(x=>held(s,x))){
    if(workAt(s,site.id))continue;
    const wanted=['collector','digester',site.id==='cradle'?'stronghold':'relay'].find(kind=>!entries(s,site.id).some(a=>a.kind===kind));
    if(wanted)startProject(s,site,wanted,api);
  }
  if(!m.opposed||!['demands','intervention'].includes(m.stage)||m.elapsed<420||m.parley&&!m.opposed)return;
  if((s.forces?.operations||[]).some(o=>o.actorId==='mother'&&active(o)))return;
  const sources=s.sites.filter(x=>motherHasSupport(s,x.id));
  const pair=sources.flatMap(source=>source.neighbors.map(id=>({source,target:at(s,id)}))).find(({target})=>target?.owned&&!daughterAt(s,target)&&motherKnows(s,target.id));
  if(!pair)return;
  const groups=(s.forces?.groups||[]).filter(g=>g.actorId==='mother'&&g.location.kind==='site'&&g.location.siteId===pair.source.id&&!g.operationId&&['warden','colossus'].includes(g.formId)&&g.capital.length);
  if(groups.length<2&&m.biomass>=510){api.recruit?.(s,'mother',pair.source,'colossus',api);return;}
  const ready=groups.filter(g=>g.readiness>=.35);if(!ready.length||m.biomass<60)return;
  const result=api.launchOperation?.(s,{actorId:'mother',kind:'secure',sourceId:pair.source.id,siteId:pair.target.id,groupIds:ready.map(g=>g.id),support:60,withdrawAt:.35},api);
  if(result?.ok){m.interventions++;m.stage='intervention';record(s,`The ${pair.source.name} nursery supplies an intervention against observed anatomy at ${pair.target.name}.`,pair.source.id);}
}
export function motherTick(s,f,dt,api={}){
  if(!s.late||s.ending||!Number.isFinite(dt)||dt<=0||s.campaign.act<5)return;
  s.lineage ||= createMotherEconomy();if(!s.lineage.initialized)initialize(s,api);
  const l=s.lineage,m=s.late.mother;detectLosses(s,api);observe(s);
  for(const row of l.sites){
    const site=at(s,row.siteId);if(!held(s,site))continue;
    const b=locationBudget(s,site),bank=motherMaterialBank(s,site),maintenance=b.maintenance*dt,paid=Math.min(bank.biomass,maintenance),funded=maintenance>0?paid/maintenance:1;
    bank.biomass-=paid;if(bank===m)m.spent+=paid;l.upkeep+=paid;
    if(s.migrationCampaign&&residencePopulation(s,site.id)>0)s.migrationCampaign.hostService[site.id]={at:s.elapsed,factor:Math.min(funded,b.factor),population:residencePopulation(s,site.id),paidBiomassPerSecond:residencePopulation(s,site.id)/100000*.1*funded};
    for(const asset of live(s,site.id)){
      if(funded<.999||b.factor<.999)asset.health=Math.max(0,asset.health-(1-Math.min(funded,b.factor))*.001*dt);
      if(asset.health<=EPS){asset.status='destroyed';asset.health=0;l.lost+=asset.capital;m.lost+=asset.capital;record(s,`${definition(asset.kind).name} at ${site.name} dies without its paid maintenance or local energy.`,site.id);message(s,api,l.history.at(-1).text,'warning');}
    }
    const harvest=Math.min(site.feedstock,b.production*funded*dt);loseFoodSourceCondition(s,`site:${site.id}:ecology`,harvest,site.feedstock);site.feedstock-=harvest;bank.biomass+=harvest;m.earned+=harvest;if(bank!==m)m.spent+=harvest;l.harvested+=harvest;
    const job=workAt(s,site.id);if(job){
      job.progress=Math.min(job.duration,job.progress+Math.min(1,b.free/2)*(job.repairAssetId?Math.min(funded,b.factor):1)*dt);
      if(job.progress>=job.duration&&job.repairAssetId){const target=row.assets.find(a=>a.id===job.repairAssetId);if(target?.status==='held')target.health=1;l.jobs=l.jobs.filter(j=>j!==job);record(s,target?.status==='held'?`Paid receiving chamber repairs finish at ${site.name}; no new capital or residence title is created.`:`Receiving chamber repair at ${site.name} ends without restoring the destroyed or captured home; the paid work creates no replacement.`,site.id);}else if(job.progress>=job.duration){row.assets.push({id:job.id,kind:job.kind,capital:job.cost,health:1,status:'held'});l.jobs=l.jobs.filter(j=>j!==job);record(s,`${definition(job.kind).name} begins actual service at ${site.name}; all ${job.cost} biomass was previously reserved.`,site.id);if(site.discovered||m.stage!=='distant')message(s,api,l.history.at(-1).text);}
    }
  }
  motherStrategyTick(s,f,dt,{...api,motherHasSupport});
  motherBerthTick(s,f,dt,{...api,motherHasSupport,motherMaterialBank});
  enforceCompact(s,f,dt,api);
  const n=l.negotiation;if(n&&!negotiationLiveReason(s,n,f,api)){
    const service=n.sourceKind==='ark'?negotiationBody(s,n,api)?.biomass>0:(f?.siteRates?.[n.siteId]?.maintenanceFactor??0)>=.999;
    if(service){n.progress=Math.min(n.duration,n.progress+dt);if(n.progress>=n.duration){l.legacyClauses=n.terms.id==='legacy'?[`compact:${n.kind}:${s.elapsed}`]:[];l.compact={kind:n.kind,siteId:n.siteId,recipientId:n.recipientId,status:'active',cost:n.cost,ratifiedAt:s.elapsed,terms:{...n.terms},nextDueAt:n.terms.id==='provision'?s.elapsed+n.terms.period:null,deliveries:0,arrears:0,breach:''};l.negotiation=null;m.parley=true;m.opposed=false;m.relation=Math.max(n.kind==='join'?30:20,m.relation);const text=`The ${n.kind==='join'?'belonging':'autonomy'} compact is ratified at ${at(s,n.recipientId).name}. ${clauseDescription(s,n.terms)} ${rights}`;record(s,text,n.recipientId);message(s,api,text,'story');}}
  }
  l.clock+=dt;if(l.clock>=30){l.clock%=30;plan(s,api);}
}
export function motherView(s,api={},f={}){
  const l=s.lineage||createMotherEconomy(),m=s.late.mother,capability=motherCapability(s),source=paymentSource(s),n=l.negotiation,offers=motherCompactOffers(s,api,f);
  return {berths:motherBerthView(s,{...api,motherHasSupport,motherMaterialBank},f),strategy:motherStrategyView(s,{...api,motherHasSupport},f,{paymentSource,transferReason}),initialized:l.initialized,biomass:m.biomass,earned:m.earned||0,spent:m.spent,lost:m.lost||0,invested:l.invested,upkeep:l.upkeep,harvested:l.harvested,received:l.received,rights,capability,offers,clausePayReason:clausePaymentReason(s),
    sites:l.sites.filter(row=>at(s,row.siteId).discovered).map(row=>{const site=at(s,row.siteId),b=locationBudget(s,site);return {siteId:site.id,name:site.name,held:held(s,site),localReserve:motherMaterialBank(s,site)===s.late.mother?null:site.biomass,feedstock:site.feedstock,...b,reason:held(s,site)?site.feedstock<=EPS&&b.production>0?'The finite feeding ground is exhausted.':b.factor<.999?'Local energy cannot run all installed anatomy.':motherMaterialBank(s,site).biomass+EPS<b.maintenance?'The reserve cannot pay a full second of asset upkeep.':'':'This place no longer supplies Mother.',support:motherHasSupport(s,site.id),defense:motherDefense(s,site.id),assets:row.assets.map(a=>({...a,name:definition(a.kind).name,destroyReason:a.status!=='captured'?'Only captured anatomy can be deliberately destroyed.':!site.owned||daughterAt(s,site)?'This anatomy belongs to its present controller.':''})),project:workAt(s,site.id)?{...workAt(s,site.id),name:definition(workAt(s,site.id).kind).name,rate:Math.min(1,b.free/2),reason:b.free<2?'Local energy slows construction.':''}:null};}),
    history:l.history.filter(h=>!h.siteId||at(s,h.siteId).discovered).slice(-8),compact:l.compact?{...structuredClone(l.compact),recipientName:at(s,l.compact.recipientId).name,description:clauseDescription(s,l.compact.terms),clauseReason:compactReason(s,l.compact,f),remainingGrace:Math.max(0,l.compact.terms.grace-l.compact.arrears),dueIn:l.compact.nextDueAt===null?null:Math.max(0,l.compact.nextDueAt-s.elapsed)}:null,negotiation:n?{...structuredClone(n),description:clauseDescription(s,n.terms),siteName:at(s,n.siteId).name,recipientName:at(s,n.recipientId).name,reason:negotiationLiveReason(s,n,f,api)||(n.sourceKind==='ark'&&negotiationBody(s,n,api)?.biomass<=0?'The negotiating ark has no operating reserve.':n.sourceKind==='site'&&f.siteRates?.[n.siteId]?.maintenanceFactor<.999?'Restore the funding body’s local operating power to continue talks.':'')}:null,
    paymentSource:source?`${source.kind==='ark'?'Ark at ':''}${source.site.name} → ${source.receiver.name}`:'No supported material route',payReason:m.paid>=2000?'The full contribution is delivered.':transferReason(s),parleyReason:negotiationReason(s,'autonomy',{},api,offers),joinReason:negotiationReason(s,'join',{},api,offers),offerReasons:offers.offers.map(o=>({id:o.id,earthSiteId:o.earthSiteId,autonomy:negotiationReason(s,'autonomy',{kind:o.id,targetId:o.earthSiteId},api,offers),join:negotiationReason(s,'join',{kind:o.id,targetId:o.earthSiteId},api,offers)})),opposeReason:m.stage==='distant'?'Wait for contact.':m.opposed?'Your opposition is already explicit.':''};
}

/** Serialized actors never acquire assets, income or rights merely by loading. */
export function restoreMotherEconomy(raw,s,legacy=false,api={},options={}){
  if(legacy){
    const l=createMotherEconomy(),a=s.late.ark,m=s.late.mother;
    l.legacyOperations=(s.forces?.operations||[]).filter(o=>o.actorId==='mother'&&active(o)).map(o=>o.id);
    if(m.parley){for(const id of [a.built?a.location:null,a.voyage?.to])if(at(s,id)?.lineage&&!l.legacyBerths.includes(id))l.legacyBerths.push(id);}
    const finale=s.projects.find(p=>p.kind==='finale'&&['join','bargain'].includes(p.target));
    if(finale)l.legacyFinale={projectId:finale.id,target:finale.target};
    if(!s.ending&&!finale)m.parley=false;
    return l;
  }
  const fail=()=>{throw new Error('Invalid lineage economy memory.');},shape=(v,keys)=>{if(!v||typeof v!=='object'||Array.isArray(v)||![Object.prototype,null].includes(Object.getPrototypeOf(v))||Object.keys(v).length!==keys.length||keys.some(k=>!Object.hasOwn(v,k)))fail();};
  const number=(v,min=0,max=1e12)=>{if(!Number.isFinite(v)||v<min||v>max)fail();return v;},integer=(v,min=0,max=1e9)=>{number(v,min,max);if(!Number.isSafeInteger(v))fail();return v;},choice=(v,allowed)=>{if(!allowed.includes(v))fail();return v;},bool=v=>{if(typeof v!=='boolean')fail();return v;};
  const siteId=v=>{if(typeof v!=='string'||!at(s,v))fail();return v;},lineageId=v=>{siteId(v);if(!at(s,v).lineage&&!l.strategy.holdings.includes(v))fail();return v;},text=v=>{if(typeof v!=='string'||v.length>1000)fail();return v;};
  const oldTerms=raw?.version===1&&options.legacyTerms===true;
  const l=createMotherEconomy(),oldStrategy=raw?.version<3&&!Object.hasOwn(raw,'strategy');shape(raw,Object.keys(l).filter(k=>(!oldTerms||!['received','legacyClauses'].includes(k))&&(!oldStrategy||k!=='strategy')));choice(raw.version,oldTerms?[1]:[2,3]);if(!oldStrategy&&raw.strategy===undefined)fail();l.strategy=restoreMotherStrategy(oldStrategy?undefined:raw.strategy,s);l.initialized=bool(raw.initialized);l.serial=integer(raw.serial);l.clock=number(raw.clock,0,30);
  for(const key of ['invested','upkeep','harvested','lost'])l[key]=number(raw[key]);
  l.received=oldTerms?0:number(raw.received);if(l.received%25!==0)fail();
  if(!Array.isArray(raw.sites)||raw.sites.length>s.sites.filter(x=>x.lineage||l.strategy.holdings.includes(x.id)).length||new Set(raw.sites.map(x=>x.siteId)).size!==raw.sites.length)fail();
  if(!Array.isArray(raw.legacyBerths)||raw.legacyBerths.length>2||new Set(raw.legacyBerths).size!==raw.legacyBerths.length)fail();l.legacyBerths=raw.legacyBerths.map(lineageId);
  if(raw.legacyFinale!==null){shape(raw.legacyFinale,['projectId','target']);l.legacyFinale={projectId:text(raw.legacyFinale.projectId),target:choice(raw.legacyFinale.target,['join','bargain'])};}
  if(!Array.isArray(raw.legacyOperations)||raw.legacyOperations.length>40||new Set(raw.legacyOperations).size!==raw.legacyOperations.length)fail();l.legacyOperations=raw.legacyOperations.map(id=>{if(typeof id!=='string'||!/^o[1-9]\d*$/.test(id))fail();const op=s.forces?.operations.find(o=>o.id===id);if(op&&op.actorId!=='mother')fail();return id;});
  const ids=new Set();let embodied=0,loss=0;
  l.sites=raw.sites.map(row=>{shape(row,['siteId','assets']);const id=lineageId(row.siteId);if(!Array.isArray(row.assets)||row.assets.length>MOTHER_ASSETS.length||new Set(row.assets.map(a=>a.kind)).size!==row.assets.length)fail();return {siteId:id,assets:row.assets.map(a=>{shape(a,['id','kind','capital','health','status']);const kind=choice(a.kind,MOTHER_ASSETS.map(x=>x.id)),d=definition(kind);if(typeof a.id!=='string'||!/^lineage-[1-9]\d*$/.test(a.id)||+a.id.slice(8)>l.serial||ids.has(a.id))fail();ids.add(a.id);choice(a.capital,[d.cost]);const status=choice(a.status,['held','captured','destroyed']),health=number(a.health,0,1);if(status==='held'&&health<=0||status==='destroyed'&&health!==0)fail();embodied+=a.capital;if(status!=='held')loss+=a.capital;return {id:a.id,kind,capital:a.capital,health,status};})};});
  for(const id of l.strategy.holdings)if(!l.initialized||!l.sites.find(row=>row.siteId===id)?.assets.some(a=>a.kind==='anchor'&&a.capital===200))fail();
  if(!Array.isArray(raw.jobs)||raw.jobs.length>l.sites.length||new Set(raw.jobs.map(j=>j.siteId)).size!==raw.jobs.length)fail();
  l.jobs=raw.jobs.map(j=>{const repair=Object.hasOwn(j,'repairAssetId');shape(j,['id','siteId','kind','cost','duration','progress','startedAt',...(repair?['repairAssetId']:[])]);const id=lineageId(j.siteId),kind=choice(j.kind,MOTHER_ASSETS.map(x=>x.id)),d=definition(kind),row=l.sites.find(x=>x.siteId===id),target=row?.assets.find(a=>a.id===j.repairAssetId);if(!row||(!repair&&row.assets.some(a=>a.kind===kind))||repair&&(kind!=='habitat'||!target||target.kind!=='habitat')||typeof j.id!=='string'||!/^lineage-[1-9]\d*$/.test(j.id)||+j.id.slice(8)>l.serial||ids.has(j.id))fail();ids.add(j.id);choice(j.cost,[repair?200:d.cost]);choice(j.duration,[repair?70:d.duration]);if(!repair)embodied+=j.cost;return {id:j.id,siteId:id,kind,cost:j.cost,duration:j.duration,progress:number(j.progress,0,j.duration),startedAt:number(j.startedAt,0,s.elapsed),...(repair?{repairAssetId:j.repairAssetId}:{})};});
  if(l.jobs.filter(j=>j.repairAssetId).reduce((n,j)=>n+j.cost,0)>l.upkeep+EPS)fail();
  if(!Array.isArray(raw.knowledge)||raw.knowledge.length>s.sites.length||new Set(raw.knowledge).size!==raw.knowledge.length)fail();l.knowledge=raw.knowledge.map(siteId);
  if(!Array.isArray(raw.history)||raw.history.length>40)fail();l.history=raw.history.map(h=>{shape(h,['time','siteId','text']);return {time:number(h.time,0,s.elapsed),siteId:h.siteId===null?null:siteId(h.siteId),text:text(h.text)};});
  const terms=v=>{
    shape(v,['id','earthSiteId','amount','period','grace']);const id=choice(v.id,['legacy','provision','stewardship']);
    if(id==='legacy'){if(v.earthSiteId!==null||v.amount!==0||v.period!==0||v.grace!==0)fail();return legacyTerms();}
    if(id==='provision'){if(v.earthSiteId!==null||v.period!==600||v.grace!==120)fail();return provisionTerms(choice(v.amount,[50,75,100,125,150,175,200,225,250,275,300]));}
    const earthId=siteId(v.earthSiteId);if(!EARTH_SITES[earthId]||v.amount!==0||v.period!==0||v.grace!==120)fail();return stewardshipTerms(earthId);
  };
  if(raw.negotiation!==null){const n=raw.negotiation;shape(n,['kind','siteId','recipientId','sourceKind','cost','duration','progress','startedAt',...(!oldTerms?['terms']:[]),...(raw.version>=3||Object.hasOwn(n,'sourceVesselId')?['sourceVesselId']:[])]);const vesselId=n.sourceVesselId??(n.sourceKind==='ark'?'vessel-1':null);if(n.sourceKind==='ark'&&(typeof vesselId!=='string'||!/^vessel-[1-9]\d*$/.test(vesselId))||n.sourceKind==='site'&&vesselId!==null)fail();l.negotiation={kind:choice(n.kind,['join','autonomy']),siteId:siteId(n.siteId),recipientId:lineageId(n.recipientId),sourceKind:choice(n.sourceKind,['site','ark']),sourceVesselId:vesselId,cost:choice(n.cost,[150]),duration:choice(n.duration,[120]),progress:number(n.progress,0,120),startedAt:number(n.startedAt,0,s.elapsed),terms:oldTerms?legacyTerms():terms(n.terms)};if(at(s,n.siteId).act!==5||n.siteId!==n.recipientId&&!at(s,n.siteId).neighbors.includes(n.recipientId))fail();}
  if(raw.compact!==null){
    const c=raw.compact;shape(c,['kind','siteId','recipientId','status','cost','ratifiedAt',...(!oldTerms?['terms','nextDueAt','deliveries','arrears','breach']:[])]);
    l.compact={kind:choice(c.kind,['join','autonomy']),siteId:siteId(c.siteId),recipientId:lineageId(c.recipientId),status:choice(c.status,['active','breached']),cost:choice(c.cost,[150]),ratifiedAt:number(c.ratifiedAt,0,s.elapsed),terms:oldTerms?legacyTerms():terms(c.terms),nextDueAt:oldTerms?null:c.nextDueAt===null?null:number(c.nextDueAt,0,1e12),deliveries:oldTerms?0:integer(c.deliveries),arrears:oldTerms?0:number(c.arrears,0,120),breach:oldTerms?c.status==='breached'?'The historical compact was already breached.':'':text(c.breach)};
    const restored=l.compact,t=restored.terms;
    if(t.id==='provision'){if(restored.nextDueAt!==restored.ratifiedAt+(restored.deliveries+1)*t.period||restored.deliveries*t.amount>l.received+EPS||restored.nextDueAt>s.elapsed+2*t.period+EPS)fail();if(restored.status==='active'&&(Math.abs(restored.arrears-Math.max(0,s.elapsed-restored.nextDueAt))>EPS||restored.arrears>=t.grace))fail();}
    else if(restored.nextDueAt!==null||restored.deliveries!==0||t.id==='legacy'&&restored.arrears!==0)fail();
    if(restored.status==='active'&&restored.breach||restored.status==='breached'&&!restored.breach)fail();
    if(at(s,c.siteId).act!==5||c.siteId!==c.recipientId&&!at(s,c.siteId).neighbors.includes(c.recipientId)||s.late.mother.paid<(c.kind==='join'?1000:500))fail();
  }
  const expectedLegacy=[...(l.negotiation?.terms.id==='legacy'?[`talk:${l.negotiation.kind}:${l.negotiation.startedAt}`]:[]),...(l.compact?.terms.id==='legacy'?[`compact:${l.compact.kind}:${l.compact.ratifiedAt}`]:[])];
  if(oldTerms)l.legacyClauses=expectedLegacy;
  else{if(!Array.isArray(raw.legacyClauses)||raw.legacyClauses.length!==expectedLegacy.length||new Set(raw.legacyClauses).size!==raw.legacyClauses.length||raw.legacyClauses.some(id=>!expectedLegacy.includes(id)))fail();l.legacyClauses=[...raw.legacyClauses];}
  if(!l.initialized&&(l.serial||l.clock||l.sites.length||l.jobs.length||l.knowledge.length||l.history.length||l.invested||l.upkeep||l.harvested||l.received||l.lost||l.negotiation||l.compact))fail();
  if(l.initialized&&l.sites.length!==s.sites.filter(x=>x.lineage||l.strategy.holdings.includes(x.id)).length||l.invested+EPS<embodied||Math.abs(l.lost-(l.invested-embodied+loss))>1e-6||l.lost>l.invested+EPS||l.invested+l.upkeep+l.strategy.spent+l.strategy.access.spent>s.late.mother.spent+1e-6||Math.abs(l.harvested+l.received+l.strategy.harvested+l.strategy.received-(s.late.mother.earned||0))>1e-6||l.lost+l.strategy.lost+l.strategy.access.lost>(s.late.mother.lost||0)+EPS)fail();
  if(l.compact?.status==='active'&&(s.late.mother.opposed||!s.late.mother.parley)||s.late.mother.parley&&l.initialized&&l.compact?.status!=='active'&&!l.legacyFinale)fail();
  return l;
}

/** A host's voluntary offer commits her own existing bank and native work slot. */
export function motherResidenceBuildQuote(s,id){
 const t=at(s,id),bank=t&&motherMaterialBank(s,t);
 let reason=!t?.discovered||t.act!==5||!held(s,t)?'Choose an actual known Mother-held stellar shore.':s.late.mother.opposed||s.late.mother.stage==='distant'?'Mother is not offering peaceful residence.':!motherHasSupport(s,id)?'Restore her paid receiving nursery before proposing homes.':workAt(s,id)?'Her local construction work is already committed.':entries(s,id).some(a=>a.kind==='habitat')?'Receiving chambers already exist here; lost chambers cannot be recreated for free.':bank.biomass<400?'Mother cannot fund the 400-biomass receiving chambers from her own reserve.':'';
 return {ok:!reason,reason,cost:400,duration:140,capacity:100000};
}
export function motherResidenceBuild(s,id,api={}){
 const q=motherResidenceBuildQuote(s,id);if(!q.ok)return bad(q.reason);
 return startProject(s,at(s,id),'habitat',api)?good('Mother commits her own 400 biomass and construction slot to independent receiving chambers. No people, berth or completed homes were granted.'):bad('Her construction space or reserve has changed.');
}

/** Repairs consume operational material, never create another capital asset. */
export function motherResidenceRepairQuote(s,id){
 const t=at(s,id),target=entries(s,id).find(a=>a.kind==='habitat'),bank=t&&motherMaterialBank(s,t);
 const reason=!t?.discovered||t.act!==5||!held(s,t)?'Choose an actual Mother-held receiving shore.':s.late.mother.opposed||s.late.mother.stage==='distant'?'Mother declines repair negotiations while contact is hostile or absent.':!target||target.status!=='held'||target.health<=0?'Destroyed or captured homes cannot be repaired; negotiate another actual home.':target.health>=.999?'These receiving homes do not need structural repairs.':!motherHasSupport(s,id)?'Restore the host nursery and power before structural work.':workAt(s,id)?'The host’s real local construction slot is occupied.':bank.biomass<200?'Mother needs 200 of her own biomass for repair materials.':'';
 return {ok:!reason,reason,cost:200,duration:70,repairAssetId:target?.id};
}
export function motherResidenceRepair(s,id,api={}){
 const q=motherResidenceRepairQuote(s,id);if(!q.ok)return bad(q.reason);const bank=motherMaterialBank(s,id);bank.biomass-=q.cost;if(bank===s.late.mother)s.late.mother.spent+=q.cost;s.lineage.upkeep+=q.cost;
 s.lineage.jobs.push({id:`lineage-${++s.lineage.serial}`,siteId:id,kind:'habitat',cost:q.cost,duration:q.duration,progress:0,startedAt:s.elapsed,repairAssetId:q.repairAssetId});record(s,'Mother pays 200 operational biomass and commits her local work slot to repairing existing receiving homes. No healing occurs before powered work completes.',id);message(s,api,s.lineage.history.at(-1).text);return good();
}
