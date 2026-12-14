/** Same-life Act III+ decision preparation. No state edits, grants, elapsed-time
 * jumps or archived packages. Unknown military/logistics choices stop for an
 * actual-state review; a planetary invasion-wave milestone is not the ending. */
import {quotePlanetaryInvasion,getView,LOCAL_RESERVES} from '../../src/engine.js';
import {continuousPlanetaryDecision} from './continuous-planetary-policy-v054.mjs';
const rows=x=>Array.isArray(x)?x:[];
const unfinished=p=>!['completed','complete','cancelled','lost','abandoned','failed','returned'].includes(p.status);
const offers=v=>rows(v.devouringCampaign?.actionGroups).flatMap(g=>rows(g.actions).map(a=>({...a,group:g.id})));
const available=a=>a.available===true&&!a.disabledReason;
export const CONTINUOUS_FIRST_FOUNDER_KG=6000; // Policy margin over1000kg native assault / balanced20% role; not a game unlock.
const transferClear=(s,j)=>!rows(s.hungerDomains?.transports).some(t=>t.jobId===j.id&&t.status==='travelling')&&!rows(s.hungerDomains?.jobs).some(other=>['survey','foothold','working','returning'].includes(other.status)&&rows(other.supportClaims).some(c=>c.id===j.id&&c.kg>0));
const viableFounder=j=>['completed','returned'].includes(j.status)&&j.effective&&j.frontCapital>=CONTINUOUS_FIRST_FOUNDER_KG&&j.remoteFuel>0&&!j.planetaryExport;
const decision=(a,why,desktop=false)=>({action:a.action,payload:structuredClone(a.payload||{}),why,desktop});
export function continuousLateConstraints(s,v){
 return {act:s.campaign?.act,objective:v.devouringCampaign?.objective||v.planetaryInvasion?.objective,
  stage:v.devouringCampaign?.stage,sourceId:v.devouringCampaign?.sourceId,
  genetics:rows(v.hiveMutations?.nodes).filter(r=>['jaws','crawler','porter','interceptor'].includes(r.id)).map(r=>({id:r.id,learned:r.learned,job:r.job,quote:r.quote})),
  blockers:[...new Set([...rows(v.devouringCampaign?.blockers),v.planetaryInvasion?.beginReason,...rows(v.planetaryInvasion?.proof?.blockers)].filter(Boolean))],
  offers:offers(v).map(a=>({action:a.action,payload:a.payload,available:available(a),reason:a.disabledReason,cost:a.cost,group:a.group})),
  fronts:rows(s.hungerDomains?.jobs).map(j=>({id:j.id,siteId:j.siteId,domainId:j.domainId,status:j.status,frontCapital:j.frontCapital,remoteFuel:j.remoteFuel,maintainedSeconds:j.maintainedSeconds})),
  theaters:rows(v.planetaryInvasion?.theaters).filter(t=>t.tissueKg>0).map(t=>({id:t.id,tissueKg:t.tissueKg,reserveKg:t.reserveKg,fuelKg:t.fuelKg,roles:t.roles,reason:t.reason})),
  ending:s.ending?.kind||null};
}
/** The actual 026 lineage observed a rooted marsh with finite food and a real
 * 0.8 kg/s home link. Fund at most one native harvest lot here; inspect again
 * before another source/lot. This is not a bank switch or promised-yield credit. */
export function continuousLateMarshFunding(s,v,{readSiteView=(state,id)=>getView({...structuredClone(state),selectedSite:id})}={}){
 if(!(s.campaign?.act>=3)||s.ending||s.event)return null;
 const home=rows(s.sites).find(t=>t.owned&&t.core),marsh=rows(s.sites).find(t=>t.id==='marsh'&&t.owned&&t.discovered&&!t.ruined&&t.health>0);
 if(!home||!marsh||home.feedstock>0)return null;
 const requirement=Math.max(0,...offers(v).filter(a=>a.group==='prepare'&&a.action==='research').map(a=>Number(a.cost)||0));
 if(!requirement||home.biomass>=requirement+home.reserve)return null;
 const jobs=rows(s.hungerSwarm?.jobs).filter(j=>j.siteId===marsh.id&&j.kind==='harvest');
 if(jobs.length)return null; // Native in-flight work and completed lots remain owned by their ledger.
 if(!(marsh.feedstock>0))return null;
 const remote=readSiteView(s,marsh.id),rate=remote.siteRates?.[marsh.id],organs=rows(remote.organs);
 const pending=id=>rows(s.projects).some(p=>p.kind==='build'&&p.siteId===marsh.id&&p.target===id);
 if(!(marsh.organs?.cortex>0)){
  if(pending('cortex'))return null;
  const q=organs.find(o=>o.id==='cortex');
  if(q&&!q.disabledReason&&rate?.maintenanceFactor>=.999&&rate.supply-rate.demand>q.energy)return {action:'build',payload:{siteId:marsh.id,id:'cortex'},why:'Pay local marsh nerve tissue to coordinate its actual finite food; research still spends the real home bank.'};
  return null;
 }
 const harvest=rows(remote.hungerSwarm?.options).find(o=>o.kind==='harvest');
 if(harvest&&!harvest.disabledReason&&harvest.stock>0&&rate?.maintenanceFactor>=.999&&rate.supply-rate.demand>harvest.energy)return {action:'life-hunger-swarm-harvest',payload:{siteId:marsh.id},why:'Fund one actual finite marsh harvest lot; only later physical surplus transfers may fund home research.'};
 return null;
}
/** Actual Act III cartography needs a situated station. Ridge is already a
 * discovered owned root in this life, but its zero bank cannot build senses.
 * Native priority supply travels through real shared links; it grants nothing. */
export function continuousLateCartographyStation(s,v,{readSiteView=(state,id)=>getView({...structuredClone(state),selectedSite:id})}={}){
 if(!(s.campaign?.act>=3)||s.ending||s.event||rows(s.discoveries).includes('cartography'))return null;
 const discovery=rows(v.discoveries).find(d=>d.id==='cartography'),route=rows(discovery?.routes).find(r=>r.id==='study-field');
 if(!rows(route?.candidateSites).some(t=>t.id==='ridge')||route.available)return null;
 const ridge=rows(s.sites).find(t=>t.id==='ridge'&&t.owned&&t.discovered&&!t.ruined&&t.health>0);
 if(!ridge||ridge.organs?.senses>0||rows(s.projects).some(p=>p.kind==='build'&&p.siteId==='ridge'&&p.target==='senses'))return null;
 const local=readSiteView(s,'ridge'),q=rows(local.organs).find(o=>o.id==='senses');
 if(!q)return null;
 if(!q.disabledReason)return {action:'build',payload:{siteId:'ridge',id:'senses'},why:'Pay listening tissue at the actual eligible ridge field station; maps remain a separate paid home research project.'};
 if(ridge.biomass<q.cost&&!ridge.importPriority&&local.devouringCampaign?.sourceId==='ridge'&&rows(local.logisticsLinks).some(l=>l.ids.includes('ridge')&&l.capacity>0))return {action:'supply',payload:{siteId:'ridge'},why:'Request actual home surplus over the existing bounded native links to fund this real field station; no inventory transfer is immediate.'};
 return null;
}
/** Only the observed home work deficit: one additional quoted crown, not an
 * unbounded power-buying loop. Existing maintenance must leave work to grow it. */
export function continuousLateWorkPower(s,v){
 const home=rows(s.sites).find(t=>t.owned&&t.core),rate=v.siteRates?.[home?.id];
 if(!home||s.selectedSite!==home.id||!(home.organs?.collector<2)||!rate||!(rate.demand>rate.supply)||!(rate.supply>rate.maintenance+rate.serviceDemand)||!rows(s.projects).some(p=>p.siteId===home.id)||rows(s.projects).some(p=>p.kind==='build'&&p.siteId===home.id&&p.target==='collector'))return null;
 const q=rows(v.organs).find(o=>o.id==='collector');
 return q&&!q.disabledReason?{action:'build',payload:{siteId:home.id,id:'collector'},why:'Fund one additional crown for the actual measured home work-power deficit; it must mature through remaining real work power.'}:null;
}
/** Finite first Antarctic gateway package, derived from actual 033 quotes.
 * Home→quarry→ridge is real travel; the existing remote bank is never merged. */
export function continuousLateRidgePackage(s,remote,{minimumArea=0}={}){
 const ridge=rows(s.sites).find(t=>t.id==='ridge'),domain=rows(remote.hungerDomains?.domains).find(d=>d.id==='antarctica');
 if(!ridge?.owned||!ridge.discovered||ridge.ruined||!(ridge.health>0)||remote.devouringCampaign?.sourceId!=='ridge')return null;
 const raw=rows(domain?.offers).find(o=>o.id==='convert'),small=rows(raw?.sizeOffers).filter(o=>o.targetArea>0&&o.targetArea+1e-9>=minimumArea).sort((a,b)=>a.targetArea-b.targetArea)[0];
 if(!small)return null;
 const marine=remote.hungerMarine,structures=rows(marine?.structures).filter(j=>j.siteId==='ridge'&&!['retired','lost','cancelled'].includes(j.status)),pending=id=>rows(s.projects).some(p=>p.siteId==='ridge'&&p.kind==='build'&&p.target===id);
 const collector=rows(remote.organs).find(o=>o.id==='collector'),rate=remote.siteRates?.ridge,installed=ridge.organs?.collector||0,workShortfall=rate?Math.max(0,(rate.maintenance||0)+(rate.serviceDemand||0)+(rate.gather||0)+(small.energy||0)-rate.supply):0,collectorTarget=minimumArea>=.1?Math.min(3,Math.max(2,installed+Math.ceil(workShortfall/5))):1,needCollector=installed<collectorTarget&&!pending('collector');
 const marineCosts=['osmotic-skin','swimming-nursery'].filter(id=>!structures.some(j=>j.kind===id)).reduce((sum,id)=>sum+(rows(marine?.offers).find(o=>o.id===id)?.cost||0),0);
 const required=small.cost+120+(small.fieldSupportEstimate||0)+marineCosts+(needCollector?collector?.cost||0:0);
 // Raise an existing native receiving target, wait for real transit, then
 // restore120 before the dispatch quote. A target is not spendable material.
 if(ridge.biomass<required&&ridge.reserve<required){const value=LOCAL_RESERVES.find(n=>n>=required);if(value&&value<=1000)return {action:'reserve',payload:{siteId:'ridge',value},why:'Set a bounded receiving target for the current first-front package; existing home surplus must physically arrive.'};}
 const wardens=rows(remote.forces?.groups).filter(g=>g.player&&g.formId==='warden').sort((a,b)=>Number(a.id.replace(/\D/g,''))-Number(b.id.replace(/\D/g,''))),chosenWarden=wardens[0];
 const packageReady=(ridge.organs?.collector||0)>=collectorTarget&&['osmotic-skin','swimming-nursery'].every(id=>structures.some(j=>j.kind===id&&j.status==='active'))&&chosenWarden?.location?.kind==='site'&&chosenWarden.location.siteId==='ridge'&&chosenWarden.readiness>=.35&&!chosenWarden.assignment;
 if(packageReady&&ridge.biomass>=required&&ridge.reserve!==120)return {action:'reserve',payload:{siteId:'ridge',value:120},why:'Restore the actual120kg gateway survival floor after the paid package arrived; do not confuse a delivery target with the expedition survival reserve.'};
 if(!ridge.importPriority)return {action:'supply',payload:{siteId:'ridge'},why:'Request the current gateway package through existing real native supply links.'};
 if(needCollector&&collector&&!collector.disabledReason)return {action:'build',payload:{siteId:'ridge',id:'collector'},why:'Pay the bounded ridge crown needed for this actual package: marine service plus the observed continental work-energy demand.'};
 for(const id of ['osmotic-skin','swimming-nursery']){
  if(structures.some(j=>j.kind===id))continue;
  const q=rows(marine?.offers).find(o=>o.id===id);
  if(q&&!q.disabledReason)return {action:'life-hunger-marine-build',payload:{siteId:'ridge',kind:id},why:'Pay the exact local passage anatomy required by this current Antarctic gateway; no atlas route becomes transport.'};
 }
 const warden=chosenWarden&&!chosenWarden.assignment&&chosenWarden.location?.kind==='site'&&['hollow','quarry'].includes(chosenWarden.location.siteId)?chosenWarden:null;
 if(warden){const siteId=warden.location.siteId==='hollow'?'quarry':'ridge',destination=rows(warden.destinations).find(d=>d.id===siteId);if(destination&&!destination.disabledReason)return {action:'group-move',payload:{groupId:warden.id,siteId},why:'Move the existing paid Warden formation (all its actual bodies) one supplied leg toward the first gateway; no new formation or teleport.'};}
 const inbound=rows(remote.transfers).some(t=>t.to==='ridge'&&t.rate>0),working=structures.some(j=>j.status==='building')||pending('collector'),travelling=chosenWarden?.location?.kind==='travel';
 if(working||travelling||ridge.biomass<required&&inbound)return {wait:true,why:'The first gateway package has actual paid anatomy, physical Warden travel or measured native freight in progress.'};
 return null;
}
export function continuousLateDecision(s,v,{quote=quotePlanetaryInvasion}={}){
 if(s.ending)return {stop:`Native ending ${s.ending.kind}; never clear or replace it.`,milestone:s.ending.kind==='planetary-organism'?'primary-planetary-organism-ending':'native-ending-not-primary'};
 if(s.event)return {stop:`Actual ${s.event.id} decision requires a deliberate desktop choice.`,milestone:'late-native-encounter'};
 if(s.lifeStory?.pending)return {action:'life-story-defer',payload:{},why:'Leave optional correspondence undecided.'};
 if(s.paused)return {action:'pause',payload:{},why:'Resume this same actual life.'};
 if(!(s.campaign?.act>=3))return {stop:'Late policy requires the actual Act III transition; retain the opening/regional owner.'};
 const all=offers(v),usable=all.filter(available),pending=(kind,id,siteId)=>rows(s.projects).some(p=>p.kind===kind&&p.target===id&&(!siteId||p.siteId===siteId));
 const invasion=v.planetaryInvasion;
 if(invasion?.active){
  // The final action is only considered when its authoritative current quote
  // proves all actual harvest, anatomy, integration and first-hunt requirements.
  const finish=quote(s,'planetary-awakening-finish',{confirm:true});
  if(finish?.ok)return {action:'planetary-awakening-finish',payload:{confirm:true},quote:finish,desktop:true,why:'Complete the primary organism ending from its actual native proof.'};
  if(!rows(invasion.proof?.body?.nodes).length){
   const rejected=[];
   for(const front of rows(invasion.fronts)){
    const job=rows(s.hungerDomains?.jobs).find(j=>j.id===front.id);if(!job||!viableFounder(job)||!transferClear(s,job))continue;
    for(const theaterId of rows(front.theaterIds)){
     const payload={jobId:job.id,theaterId,capitalKg:job.frontCapital,fuelKg:job.remoteFuel,profile:'balanced'},q=quote(s,'planetary-metabolism-import-front',payload);
     if(q?.ok)return {action:'planetary-metabolism-import-front',payload,quote:q,desktop:true,why:'Transfer this actual completed paid field body into its native local theater; create no anatomy or reserves.'};
     rejected.push(q?.reason||'No actual import quote');
    }
   }
   return {stop:'Inspect the current paid front import constraints before further progression.',milestone:'planetary-import-review',blockers:rejected};
  }
  return continuousPlanetaryDecision(s,v,{quote});
 }
 if(invasion?.visible&&invasion.beginReason===null&&rows(s.hungerDomains?.jobs).some(j=>viableFounder(j)&&transferClear(s,j))){
  const q=quote(s,'planetary-invasion-begin',{});
  if(q?.ok)return {action:'planetary-invasion-begin',payload:{},quote:q,desktop:true,why:'Promote the actual transferable paid front into the main planetary campaign, not a departure ending.'};
 }
 const power=continuousLateWorkPower(s,v);if(power)return power;
 const funding=continuousLateMarshFunding(s,v);if(funding)return funding;
 const station=continuousLateCartographyStation(s,v);if(station)return station;
 // Research offers already recursively expose only the missing real knowledge
 // prerequisites. Anatomy and research remain separately paid native projects.
 for(const action of ['build','research']){
  const a=usable.find(a=>a.group==='prepare'&&a.action===action&&!(action==='build'&&rows(s.discoveries).includes('planetary_metabolism'))&&a.payload.id!=='living_transit'&&!pending(action,a.payload.id,action==='build'?a.payload.siteId:null));
  if(a)return decision(a,'Pay the current main-campaign prerequisite quote; no technology or anatomy is granted.');
 }
 // Initial planetary profiles all need these four learned native roles. The
 // quote includes real genetic evidence; biomass is never substituted for it.
 for(const id of ['jaws','crawler','porter','interceptor']){
  const r=rows(v.hiveMutations?.nodes).find(r=>r.id===id),q=r?.quote;
  if(r&&!r.learned&&!r.job&&q&&q.kind==='learn'&&q.id===id&&q.siteId&&!q.reason)return {action:'hive-mutation',payload:{kind:'learn',id,siteId:q.siteId},why:'Study this required role from the current paid native genetic-evidence quote; expression remains separately paid.'};
 }
 const domains=rows(s.hungerDomains?.jobs).filter(unfinished);
 const completed=rows(s.hungerDomains?.jobs).filter(j=>['completed','returned'].includes(j.status)&&j.effective&&j.frontCapital>0);
 if(!domains.length&&completed.length===1&&!completed.some(viableFounder)&&rows(s.discoveries).includes('planetary_metabolism')){
  const ridge=rows(s.sites).find(t=>t.id==='ridge'&&t.owned&&t.discovered&&!t.ruined&&t.health>0);
  if(ridge){
   const remote=getView({...structuredClone(s),selectedSite:'ridge'}),domain=rows(remote.hungerDomains?.domains).find(d=>d.id==='antarctica'),tracts=offers(remote).filter(a=>a.group==='continental'&&a.payload.domainId==='antarctica'&&a.payload.mode==='convert'&&a.payload.fraction*domain.areaKm2>=.1-1e-9);
   const packageDecision=continuousLateRidgePackage(s,remote,{minimumArea:.1});if(packageDecision)return packageDecision;
   const ready=tracts.filter(available).sort((a,b)=>a.payload.fraction-b.payload.fraction)[0];
   if(ready)return decision(ready,'Pay one actual0.1km² expansion beyond the completed small regional starter. Projected founder tissue is not earned until its real native receipt completes.',false);
   return {stop:'Inspect the actual larger-front quote and local supply; the completed starter remains in this same life.',milestone:'continental-founder-growth-review',constraints:continuousLateConstraints(s,remote)};
  }
 }
 if(!domains.length&&invasion?.visible&&invasion.beginReason===null&&!rows(s.hungerDomains?.jobs).some(viableFounder))return {stop:'The current paid regional front is legally transferable, but lacks the chosen6000kg founder margin for a1000kg first assault. Inspect its actual larger paid tract constraints before promotion; this is a policy safety gate, not proof of an absolute game softlock.',milestone:'continental-founder-growth-review',constraints:continuousLateConstraints(s,v)};
 if(rows(s.discoveries).includes('planetary_metabolism')&&!rows(s.hungerDomains?.jobs).some(j=>unfinished(j)||j.frontCapital>0)){
  const ridge=rows(s.sites).find(t=>t.id==='ridge'&&t.owned&&t.discovered&&!t.ruined&&t.health>0);
  if(ridge){
   const remote=getView({...structuredClone(s),selectedSite:'ridge'}),tracts=offers(remote).filter(a=>a.group==='continental'&&a.payload.domainId==='antarctica'&&a.payload.mode==='convert');
   const packageDecision=continuousLateRidgePackage(s,remote);if(packageDecision)return packageDecision;
   const ready=tracts.filter(available).sort((a,b)=>a.payload.fraction-b.payload.fraction)[0];
   if(ready)return decision(ready,'Commit the smallest currently quoted available bounded tract at the actual owned ridge gateway.',true);
   if(tracts.length)return {stop:'Inspect the now-current Antarctic gateway passage, force and funding quotes before committing its first paid front.',milestone:'continental-gateway-review',constraints:continuousLateConstraints(s,remote)};
  }
 }
 if(!rows(s.hungerDomains?.jobs).some(j=>unfinished(j)||j.frontCapital>0)){
  const tract=usable.find(a=>a.group==='continental'&&a.action==='life-hunger-domain-start'&&a.payload.mode==='convert');
  if(tract)return decision(tract,'Commit the first currently quoted bounded conversion tract at its actual supplied gateway.',true);
 }
 if(rows(s.projects).length||rows(s.hiveMutations?.jobs).length||rows(s.hungerSwarm?.jobs).some(j=>j.status==='building')||domains.some(j=>['survey','foothold','working','returning'].includes(j.status)))return {wait:true,why:'Actual already-paid prerequisite or field work remains in progress; inspect native stall diagnostics if it cannot advance.'};
 if(rows(v.transfers).some(t=>t.to==='ridge'&&t.rate>0)&&!rows(s.discoveries).includes('cartography'))return {wait:true,why:'Actual paid reserve is travelling into the known ridge station before its listening tissue can spend it.'};
 if(rows(v.transfers).some(t=>t.to===rows(s.sites).find(x=>x.owned&&x.core)?.id&&t.rate>0)&&all.some(a=>a.action==='research'&&/^Needs [\d,.]+ biomass/.test(a.disabledReason||'')))return {wait:true,why:'Real remote surplus is crossing the current bounded native supply links into the home payer; no promised harvest is spendable.'};
 return {stop:'Current late-stage offers require source, formation, regional feeding or support decisions not yet reviewed in this lineage.',milestone:'late-current-constraints-review',constraints:continuousLateConstraints(s,v)};
}
