/** A paid terminal commitment on the existing map. Native projects own building
 * work; this owner holds only the resulting unique anatomy and delivered food.
 * It neither grants population/territory nor creates an opposing force. */
import {daughterAt,territorialAccess} from './governance.js';
import {mindContinuityControlReason} from './mind-continuity.js';
import {planetaryCivilizationOperatingRights} from './civilization-scale.js';
import {planetaryScaleJurisdictions} from './planetary-scale.js';
import {hungerDomainsPhysicalCoverage} from './hunger-domains.js';
import {distributedBodyOperatingCount} from './distributed-body.js';
import {hungerPlanetaryOutcome} from './hunger-outcomes.js';
import {devouringCampaignSelected,devouringCampaignProof} from './devouring-campaign.js';

export const PREDATORY_FINALES=Object.freeze([
 {id:'departure',name:'Fallback: leave this unfinished invasion',cost:3600,duration:180,energy:6,attention:2,commitDuration:240,provision:720,description:'Build a reproductive body at a real gateway, deliver its provisions, then protect its supplied maturation. Departure does not claim that Earth was completely eaten.'},
 {id:'rooted',name:'Fallback: settle for a terrestrial enclave',cost:5000000,duration:180,energy:50,attention:2,commitDuration:240,provision:1000000,description:'Build a central metabolic organ and sustain three connected hearts with renewable maintenance. Surviving humanity and unconsumed ground remain outside you.'},
]);
export const FINALE_PACES=Object.freeze({steady:{name:'Steady maturation',energy:6,food:3,rate:1},surge:{name:'Accelerated brood growth',energy:12,food:6,rate:1.5},shelter:{name:'Sheltered maturation',energy:3,food:1.5,rate:.5}});
const rows=x=>Array.isArray(x)?x:[],at=(s,id)=>rows(s.sites).find(t=>t.id===id),def=id=>PREDATORY_FINALES.find(d=>d.id===id),current=s=>s.predatoryFinale?.current;
const owned=(s,t)=>!!t?.owned&&!t.ruined&&t.health>0&&!['sibling','mother'].includes(t.owner)&&!daughterAt(s,t);
const heart=(s,t)=>owned(s,t)&&(t.core||distributedBodyOperatingCount(s,t,'heart')>0||distributedBodyOperatingCount(s,t,'stellar_heart')>0);
export function predatoryFinaleTerms(kind,broodSize='seed'){const d=def(kind);if(!d||!['seed','colony'].includes(broodSize)||kind==='rooted'&&broodSize!=='seed')return null;const m=broodSize==='colony'?150:1;return {...d,cost:d.cost*m,provision:d.provision*m,energy:d.energy*Math.sqrt(m),duration:d.duration,commitDuration:d.commitDuration,minimumArea:kind==='rooted'?1000:broodSize==='colony'?300:100,minimumDomainArea:kind==='rooted'?100:broodSize==='colony'?30:10,minimumFrontCapital:kind==='rooted'?50000:broodSize==='colony'?15000:5000,minimumPhysicalArea:kind==='rooted'?1000:broodSize==='colony'?100:0,broodSize};}
const live=r=>r&&['building','ready','committed'].includes(r.status);
const ok=(message='',extra={})=>({ok:true,message,...extra}),no=message=>({ok:false,message,reason:message});
const num=(x,min=0,max=1e12)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const note=(s,api,message,tone='story')=>api.note?.(s,message,tone);
export const createPredatoryFinale=()=>({version:1,serial:0,current:null,archive:[]});
function state(s){return s.predatoryFinale||(s.predatoryFinale=createPredatoryFinale());}
function sourceReason(s,t,api){return !heart(s,t)?'Choose a living, commanded heart for this final body.':api.authorityReason?.(s,t)||'';}
// Only current feeding evidence is needed here. Re-evaluating the independent
// optional whole-world ending on every maturation microstep adds no proof.
function fronts(s,f,api){return devouringCampaignProof(s,{...api,legacyPlanetaryOutcome:{harvest:false}},f).fronts;}
/** Re-read present command and legal operation, never cached rightsValid.
 * A district kept alive for residents after consent withdrawal is not a player
 * finale asset. Quote and ongoing maturation use this exact effective area. */
export function predatoryFinalePhysicalCoverage(s,api={},forecast={}){
 const commanded=t=>owned(s,t)&&t.discovered&&!mindContinuityControlReason(s,t)&&!api.authorityReason?.(s,t)&&(!t.owner||t.administration==='rule'||territorialAccess(s,t));
 const districts=rows(s.planetaryScale?.districts).filter(d=>{
  if(!d.operating||!(d.health>.5)||!(d.operatingFactor>.5)||!num(d.health,0,1)||!num(d.operatingFactor,0,1)||!num(d.areaKm2)||!commanded(at(s,d.sourceSiteId)))return false;
  if(num(d.commissioningUntil)&&d.commissioningUntil>s.elapsed)return false;
  const rights=api.planetaryCivilizationOperatingRights?api.planetaryCivilizationOperatingRights(s,d.regionId,d.mode):planetaryCivilizationOperatingRights(s,d.regionId,d.mode,{...api,planetaryScaleJurisdictions});
  return rights?.allowed===true&&!api.planetaryCommandPolicyReason?.(s,'planetary-scale-grow',{districtId:d.id});
 });
 const districtAreaKm2=districts.reduce((n,d)=>n+d.areaKm2*d.health*d.operatingFactor,0);
 // Native tract reservations already exclude district footprints. This adds
 // placed tissue inside those distinct tracts, never sparse affected reach.
 const fronts=hungerDomainsPhysicalCoverage(s,api,forecast).fronts.filter(j=>commanded(at(s,j.siteId))),frontAreaKm2=fronts.reduce((n,j)=>n+j.areaKm2,0);
 return {areaKm2:districtAreaKm2+frontAreaKm2,districtAreaKm2,frontAreaKm2,districtIds:districts.map(d=>d.id),frontIds:fronts.map(j=>j.id)};
}

function candidates(s,source,api,f){return rows(s.sites).filter(t=>heart(s,t)&&t.id!==source.id&&api.route?.(s,source.id,t.id)&&(f.siteRates?.[t.id]?.maintenanceFactor||0)>=.999).sort((a,b)=>b.biomass-a.biomass).map(t=>t.id);}
function anchors(s,source,api,f,chosen){const available=candidates(s,source,api,f);return chosen===undefined?available.slice(0,2):Array.isArray(chosen)&&chosen.length===2&&new Set(chosen).size===2&&chosen.every(id=>available.includes(id))?[...chosen]:[];}
/** The expedition network is a current operating commitment, not an unlock
 * bought once before construction. Replacement fronts may supply the same
 * proof; no specific historical job is permanently bound to the final body. */
const meetsThreshold=(actual,required)=>actual+Math.max(1e-8,Math.abs(required)*Number.EPSILON*32)>=required;
export function predatoryFinaleFeedingSupport(s,d,siteId,api={},f={},proofFronts=null){
 const fs=proofFronts||fronts(s,f,api),domainAreas=new Map();
 for(const j of fs)domainAreas.set(j.domainId,(domainAreas.get(j.domainId)||0)+j.areaKm2);
 const area=fs.reduce((n,j)=>n+j.areaKm2,0),capital=fs.reduce((n,j)=>n+j.capital,0);
 const reason=domainAreas.size<2?'Maintain actual feeding fronts in two different continental or ocean domains for 120 seconds. Whole-world harvest is not required.':
  !meetsThreshold(area,d.minimumArea)||!meetsThreshold(capital,d.minimumFrontCapital)||[...domainAreas.values()].filter(a=>meetsThreshold(a,d.minimumDomainArea)).length<2?`Maintain ${d.minimumArea} km² of real feeding fronts with ${d.minimumFrontCapital} kg retained front anatomy, including ${d.minimumDomainArea} km² in each of two domains. Tiny survey footholds do not establish this capability.`:
  !fs.some(j=>j.siteId===siteId||api.route?.(s,siteId,j.siteId))?'Connect this final body to an actual maintained continental feeding gateway.':'';
 return {fronts:fs,areaKm2:area,capital,reason};
}
export function predatoryFinaleQuote(s,p={},api={},f=api.forecast?.(s)||{},proofFronts=null){
 const d=predatoryFinaleTerms(p.kind,p.broodSize),t=at(s,p.siteId||s.selectedSite),r=current(s),fs=proofFronts||fronts(s,f,api),ids=t?anchors(s,t,api,f,p.anchorIds):[];
 let reason=!d?'Choose departure or an enduring terrestrial body.':s.ending?'This life has already ended.':live(r)?'A final body is already committed; finish or abandon that exact undertaking.':!devouringCampaignSelected(s)?'Choose an explicitly devouring metabolism before this destructive campaign finale.':s.campaign?.act<4||!s.discoveries?.includes('planetary_metabolism')?'Reach planetary metabolism in Act IV.':sourceReason(s,t,api);
 const feeding=predatoryFinaleFeedingSupport(s,d||predatoryFinaleTerms('departure'),t?.id,api,f,fs),area=feeding.areaKm2,capital=feeding.capital;
 if(!reason)reason=feeding.reason;
 const physicalArea=predatoryFinalePhysicalCoverage(s,api,f).areaKm2;
 if(!reason&&!meetsThreshold(physicalArea,d.minimumPhysicalArea))reason=`Maintain ${d.minimumPhysicalArea} km² of actual supplied living tissue, not merely affected feeding reach. Current effective physical coverage: ${physicalArea.toFixed(2)} km².`;
 if(!reason&&ids.length<2)reason='Connect two other living hearts to the final body through actual supply routes.';
 if(!reason&&t.population>0)reason='This irreversible anatomy needs uninhabited ground. Occupation does not silently consent or process residents.';
 if(!reason)reason=api.projectReason?.(s,d.cost,t,d.attention)||'';
 if(!reason&&t.biomass<d.cost+Math.max(120,t.reserve||0))reason=`Keep ${Math.max(120,t.reserve||0)} kg local survival reserve after the ${d.cost} kg construction payment.`;
 return {ok:!reason,reason,disabledReason:reason,kind:d?.id,broodSize:d?.broodSize,areaKm2:area,frontCapital:capital,minimumArea:d?.minimumArea,minimumFrontCapital:d?.minimumFrontCapital,minimumPhysicalArea:d?.minimumPhysicalArea,physicalArea,siteId:t?.id,cost:d?.cost||0,energy:d?.energy||0,attention:d?.attention||0,duration:d?.duration||0,provision:d?.provision||0,anchorIds:ids,frontIds:fs.map(j=>j.id),description:d?.description||''};
}
function provisionRate(r){return (r.kind==='rooted'?1000000/240:FINALE_PACES[r.pace].food)*(r.broodSize==='colony'?150:1);}
export function predatoryFinaleMaintenance(s,site){const r=current(s);return live(r)&&r.siteId===site.id&&r.status!=='building'?(r.status==='committed'?(r.kind==='rooted'?50:FINALE_PACES[r.pace].energy*Math.sqrt(r.broodSize==='colony'?150:1)):1):0;}
export function predatoryFinaleHeldMaterial(s){const r=current(s);return live(r)||r?.status==='complete'&&r.kind==='rooted'?{siteId:r.siteId,capital:r.capital,provisions:r.provisions}:{siteId:null,capital:0,provisions:0};}
export function predatoryFinaleProjectReason(s,p,api){if(p.kind!=='predatory-finale')return '';const r=current(s);return r?.status!=='building'||r.projectId!==p.id?'This final body no longer owns this construction.':sourceReason(s,at(s,r.siteId),api);}
export function predatoryFinaleProjectComplete(s,p,api){if(p.kind!=='predatory-finale')return;const r=current(s);if(r?.projectId!==p.id||r.status!=='building')throw new Error('Final body construction owner mismatch');r.capital=p.cost;r.status='ready';r.projectId=null;r.reason='Deliver the maturation provisions and review the irreversible commitment.';note(s,api,`The final body at ${at(s,r.siteId).name} is built. Its material is anatomy, not spendable food.`);}
export function predatoryFinaleProjectCancel(s,p){const r=current(s);if(p.kind==='predatory-finale'&&r?.projectId===p.id){r.refundedKg=p.cost*(1-p.progress/p.duration);r.lostKg=p.cost-r.refundedKg;r.status='cancelled';r.projectId=null;r.endedAt=s.elapsed;r.reason='Construction cancelled through its ordinary paid project.';}}
export function predatoryFinaleLoseSite(s,id,api={}){const r=current(s);if(!live(r)||r.siteId!==id)return;const loss=r.capital+r.provisions;s.stats.lost+=loss;r.lostKg+=loss+(r.status==='building'?predatoryFinaleTerms(r.kind,r.broodSize).cost:0);r.capital=0;r.provisions=0;r.status='failed';r.projectId=null;r.endedAt=s.elapsed;r.reason='The physical final body was destroyed. Earlier losses and surviving places remain.';note(s,api,r.reason,'warning');}
function networkReason(s,r,f,api){const t=at(s,r.siteId),reason=sourceReason(s,t,api);if(reason)return reason;
 for(const id of r.anchorIds){const a=at(s,id),q=f.siteRates?.[id];if(!heart(s,a)||!api.route?.(s,r.siteId,id))return `The supporting heart at ${a?.name||'a lost location'} is severed. Restore the route or pay to rebind a surviving heart.`;if((q?.maintenanceFactor||0)<.999||(q?.service??1)<.999||a.biomass<Math.max(60,a.reserve||0))return `Restore power, service and survival reserve at ${a.name}.`;}
 const terms=predatoryFinaleTerms(r.kind,r.broodSize),feeding=predatoryFinaleFeedingSupport(s,terms,r.siteId,api,f);if(feeding.reason)return feeding.reason;
 const coverage=predatoryFinalePhysicalCoverage(s,api,f).areaKm2;
 if(!meetsThreshold(coverage,terms.minimumPhysicalArea))return `The final commitment needs ${terms.minimumPhysicalArea} km² of supplied living coverage throughout maturation. Repair or restore the actual regional organs.`;
 if((f.siteRates?.[t.id]?.maintenanceFactor||0)<.999)return `The final body at ${t.name} lacks operating energy.`;
 if(r.kind==='rooted')for(const id of [r.siteId,...r.anchorIds]){const q=f.siteRates?.[id],a=at(s,id),upkeep=['fuel','arkSupply','healing','settlementUpkeep','dominionUpkeep','lifeWorldUpkeep','experienceWorldUpkeep','campaignFrontiersUpkeep','evolutionRegionsUpkeep','coexistenceOccupationUpkeep','hungerUpkeepTotal','lifePoliticsUpkeep','civicPowersUpkeep'].reduce((n,k)=>n+(q?.[k]||0),0);if(!q||q.gather+1e-8<upkeep||q.regen+1e-8<upkeep||a.biomass<Math.max(120,a.reserve||0))return `The enduring body needs renewable maintenance and 120 kg reserve at ${a.name}; burning stored food is not sustainable.`;}
 return '';
}
function ending(s,r,api){const planet=hungerPlanetaryOutcome(s,api),kept=s.sites.filter(t=>owned(s,t)).length;
 r.status='complete';r.endedAt=s.elapsed;r.reason='The paid final undertaking is complete; its scale is recorded, not universal ownership.';
 const departure=r.kind==='departure',capital=r.capital,unspent=r.provisions;
 // The departed body leaves the local physical account. The rooted body remains
 // retained anatomy and is counted by the completed finale receipt.
 r.departedKg=departure?capital+unspent:0;
 s.ending={kind:departure?'predatory-departure':'predatory-rooted',title:departure?'A fragment leaves an unfinished invasion.':'An enclave remains on an unconquered Earth.',body:departure?`The reproductive body at ${at(s,r.siteId).name} completes its supplied maturation and departs. ${Math.round(capital)} kg of living anatomy and ${Math.round(unspent)} kg of remaining provision leave with it. This is a ${r.broodSize==='colony'?'larger founding colony':'small dispersal seed'}, not a claim that the planet was stripped bare.`:`The central organ at ${at(s,r.siteId).name} and its two supporting hearts complete a sustained interval of connected, renewable maintenance. The organism remains on Earth. Independent people and unconsumed regions have not become yours by declaration.`};
 s.ending.body+=`\n\n${kept} living terrestrial sites remain under your command. The recorded local and regional account retains ${Math.round(planet.population).toLocaleString()} living residents, passengers and captives. Continental populations retain their separate native accounts. ${planet.harvest?'Your earlier total-harvest proof also stands.':'The optional total-harvest ambition was not required for this ending.'}\n\n${api.endingAccount?.(s)?.body||''}`;
 r.capital=departure?0:capital;r.provisions=departure?0:unspent;s.paused=true;s._carry=0;note(s,api,s.ending.title);
}
export function predatoryFinaleTick(s,f,dt,api={}){const r=current(s);if(!live(r))return;
 const t=at(s,r.siteId);if(!owned(s,t)||(t.owner||null)!==r.ownerAtStart){if(r.status==='building'){const p=s.projects.find(p=>p.id===r.projectId);if(p){s.stats.lost+=p.cost;s.projects=s.projects.filter(j=>j.id!==p.id);}}predatoryFinaleLoseSite(s,r.siteId,api);return;}
 if(r.status!=='committed')return;
 let reason=networkReason(s,r,f,api),food=provisionRate(r)*dt;if(!reason&&r.provisions+1e-9<food)reason='Maturation provisions are exhausted. Deliver actual biomass to this body, then load it. No distant reserve is teleported.';
 if(reason){if(reason!==r.reason)note(s,api,reason,'warning');r.reason=reason;r.interruptedSeconds+=dt;r.stableSeconds=0;const spoil=Math.min(r.provisions,provisionRate(r)*dt*.25);r.provisions-=spoil;r.spentProvisions+=spoil;s.stats.spent+=spoil;r.progress=Math.max(0,r.progress-dt*.25);return;}
 r.reason='';const paid=Math.min(food,r.provisions);r.provisions-=paid;r.spentProvisions+=paid;s.stats.spent+=paid;r.progress=Math.min(r.duration,r.progress+dt*(r.kind==='rooted'?1:FINALE_PACES[r.pace].rate));r.stableSeconds+=dt;
 if(r.progress>=r.duration&&(r.kind!=='rooted'||r.stableSeconds>=120))ending(s,r,api);
}
export function predatoryFinaleAction(s,action,p={},api={}){
 if(!action.startsWith('predatory-finale-'))return null;const owner=state(s),r=owner.current;
 if(action==='predatory-finale-start'){
  const q=predatoryFinaleQuote(s,p,api),d=predatoryFinaleTerms(p.kind,p.broodSize);if(!q.ok)return no(q.reason);const t=at(s,q.siteId),result=api.start(s,'predatory-finale',d.id,d.name,d.cost,d.duration,t,d.attention,d.energy);if(!result.ok)return result;
  if(r){owner.archive.push({id:r.id,kind:r.kind,status:r.status,siteId:r.siteId,endedAt:r.endedAt,spentProvisions:r.spentProvisions,lostKg:r.lostKg});if(owner.archive.length>8)owner.archive.shift();}
  owner.current={id:`predatory-finale-${++owner.serial}`,kind:d.id,broodSize:d.broodSize,status:'building',siteId:t.id,anchorIds:q.anchorIds,ownerAtStart:t.owner||null,projectId:s.projects.at(-1).id,capital:0,provisions:0,loadedProvisions:0,refundedKg:0,spentProvisions:0,lostKg:0,departedKg:0,progress:0,duration:d.commitDuration,pace:'steady',startedAt:s.elapsed,committedAt:null,endedAt:null,interruptedSeconds:0,stableSeconds:0,reason:'Constructing the physical final body through ordinary work.'};return ok('The final body is paid for. Construction competes for actual local energy and attention.');
 }
 if(!live(r))return no('There is no active final body.');const t=at(s,r.siteId),source=sourceReason(s,t,api);if(source)return no(source);
 if(action==='predatory-finale-load'){
  if(r.status==='building')return no('Finish the body before loading provisions.');const amount=p.amount;if(!num(amount,1,1000000))return no('Choose a finite provision load of at least 1 kg.');const floor=Math.max(120,t.reserve||0);if(t.biomass-amount<floor-1e-8)return no(`Keep ${floor} kg survival reserve at this body. Carry remote supplies here using actual transport first.`);t.biomass-=amount;r.provisions+=amount;r.loadedProvisions+=amount;return ok(`${amount} kg moved from this body's reserve into maturation provisions.`);
 }
 if(action==='predatory-finale-commit'){
  if(r.status!=='ready')return no('Finish construction and review this exact ready body.');if(p.confirm!==true)return no('Confirm the irreversible maturation commitment. You can withdraw before commitment; afterward the anatomy is at risk.');const f=api.forecast(s),why=networkReason(s,r,f,api);if(why)return no(why);if(r.provisions<predatoryFinaleTerms(r.kind,r.broodSize).provision)return no(`Deliver ${predatoryFinaleTerms(r.kind,r.broodSize).provision} kg of provisions before commitment.`);
  r.status='committed';r.committedAt=s.elapsed;r.reason='Maturation has begun. Protect the real body and its connections.';s.exposure=Math.min(100,s.exposure+25);const d=s.actors?.directorate;if(d&&!d.defeated){d.awareness=true;if(!d.knownSites.includes(t.id))d.knownSites.push(t.id);}for(const a of Object.values(s.campaign?.factions||{}))if(a.knownSites&&!a.defeated&&!a.knownSites.includes(t.id))a.knownSites.push(t.id);
  note(s,api,`The final body at ${t.name} can no longer be concealed. Its exact location is exposed, not your hidden reserves. Surviving humans must still pay for any response.`,'warning');return ok(r.reason);
 }
 if(action==='predatory-finale-pace'){
  if(r.kind!=='departure'||r.status!=='committed'||!FINALE_PACES[p.pace])return no('Choose a maturation pace for the committed departing brood.');r.pace=p.pace;return ok(`${FINALE_PACES[p.pace].name}: ${FINALE_PACES[p.pace].energy} operating energy and ${FINALE_PACES[p.pace].food} kg/s provisions.`);
 }
 if(action==='predatory-finale-relink'){
  if(r.status==='building')return no('Finish constructing the final body first.');const f=api.forecast(s),ids=anchors(s,t,api,f,p.anchorIds);if(ids.length!==2)return no('Restore two connected, powered hearts first.');if(ids.every(id=>r.anchorIds.includes(id)))return no('These supporting hearts are already bound.');if(t.biomass-120<Math.max(120,t.reserve||0))return no('Rebinding circulation costs 120 kg beyond the survival reserve.');t.biomass-=120;s.stats.spent+=120;r.anchorIds=ids;r.stableSeconds=0;return ok('New circulation bindings paid for; continuous stability must be established again.');
 }
 if(action==='predatory-finale-abandon'){
  if(r.status==='building')return api.command(s,'cancel',{id:r.projectId});if(p.confirm!==true)return no('Confirm abandoning this exact final body. Only 60% of its paid anatomy can be reclaimed; unspent provisions return locally.');const refund=r.capital*.6+r.provisions,loss=r.capital*.4;t.biomass+=refund;s.stats.recovered+=refund;s.stats.lost+=loss;r.lostKg+=loss;r.refundedKg+=refund;r.capital=0;r.provisions=0;r.status='cancelled';r.endedAt=s.elapsed;r.reason='The final undertaking was abandoned. Earlier destruction and human knowledge remain.';return ok(r.reason);
 }
 return no('Unknown final-body command.');
}
export function predatoryFinaleView(s,api={},f={}){
 const r=current(s),t=r&&at(s,r.siteId),visible=s.campaign?.act>=3&&devouringCampaignSelected(s),proofFronts=visible?fronts(s,f,api):[];
 return {visible,anchorCandidates:at(s,live(r)?r.siteId:s.selectedSite)?candidates(s,at(s,live(r)?r.siteId:s.selectedSite),api,f).map(id=>({id,name:at(s,id).name})):[],options:visible?PREDATORY_FINALES.flatMap(d=>(d.id==='departure'?['seed','colony']:['seed']).map(broodSize=>({...d,name:d.id==='departure'?broodSize==='colony'?'Grow a founding colony':'Grow a dispersal seed':d.name,...predatoryFinaleQuote(s,{kind:d.id,broodSize,siteId:s.selectedSite},api,f,proofFronts)}))):[],current:r?{...r,siteName:t?.name||r.siteId,anchors:r.anchorIds.map(id=>({id,name:at(s,id)?.name||id,connected:!!api.route?.(s,r.siteId,id)})),reason:live(r)&&r.status==='committed'?networkReason(s,r,f,api)||r.reason:r.reason,progressFraction:r.progress/r.duration,provisionsSeconds:r.provisions/(provisionRate(r)||1),energy:predatoryFinaleMaintenance(s,t||{}),localReserve:t?.biomass||0,minimumProvision:predatoryFinaleTerms(r.kind,r.broodSize).provision,paces:Object.fromEntries(Object.entries(FINALE_PACES).map(([id,p])=>[id,{...p,food:p.food*(r.broodSize==='colony'?150:1),energy:p.energy*Math.sqrt(r.broodSize==='colony'?150:1)}]))}:null,explanation:'These are smaller fallback outcomes. They end this life without completing the main devouring invasion. Continue in Planetary invasion to overcome Earth and consume its biosphere before launching the next invasion. Interrupted fallback maturation still loses progress and consumes provisions.'};
}
export function restorePredatoryFinale(raw,s){
 const fail=()=>{throw new Error('Invalid predatory finale save');};if(raw===undefined){if(s.projects.some(p=>p.kind==='predatory-finale')||s.ending?.kind?.startsWith('predatory-'))fail();return undefined;}if(!raw||raw.version!==1||!Number.isSafeInteger(raw.serial)||raw.serial<0||!Array.isArray(raw.archive)||raw.archive.length>8)fail();const out=structuredClone(raw),r=out.current;
 if(Object.keys(out).some(k=>!['version','serial','current','archive'].includes(k)))fail();
 for(const a of out.archive)if(!a||!def(a.kind)||!['cancelled','failed','complete'].includes(a.status)||!at(s,a.siteId)||!num(a.endedAt,0,s.elapsed)||!num(a.spentProvisions)||!num(a.lostKg))fail();
 if(r!==null){const fields=['id','kind','broodSize','status','siteId','anchorIds','ownerAtStart','projectId','capital','provisions','loadedProvisions','refundedKg','spentProvisions','lostKg','departedKg','progress','duration','pace','startedAt','committedAt','endedAt','interruptedSeconds','stableSeconds','reason'];if(!r||Object.keys(r).length!==fields.length||fields.some(k=>!Object.hasOwn(r,k))||!/^predatory-finale-[1-9]\d*$/.test(r.id)||Number(r.id.split('-').at(-1))>out.serial||!predatoryFinaleTerms(r.kind,r.broodSize)||!['building','ready','committed','complete','cancelled','failed'].includes(r.status)||!at(s,r.siteId)||!Array.isArray(r.anchorIds)||r.anchorIds.length!==2||new Set([r.siteId,...r.anchorIds]).size!==3||r.anchorIds.some(id=>!at(s,id))||!FINALE_PACES[r.pace]||r.duration!==def(r.kind).commitDuration||typeof r.reason!=='string'||r.reason.length>2000||!num(r.startedAt,0,s.elapsed))fail();
  for(const k of ['capital','provisions','loadedProvisions','refundedKg','spentProvisions','lostKg','departedKg','interruptedSeconds','stableSeconds'])if(!num(r[k]))fail();if(!num(r.progress,0,r.duration)||r.capital>predatoryFinaleTerms(r.kind,r.broodSize).cost||r.ownerAtStart!==null&&typeof r.ownerAtStart!=='string')fail();for(const k of ['committedAt','endedAt'])if(r[k]!==null&&!num(r[k],r.startedAt,s.elapsed))fail();
  if(r.status==='building'){const p=s.projects.find(p=>p.id===r.projectId);if(!p||p.kind!=='predatory-finale'||p.target!==r.kind||p.siteId!==r.siteId||p.cost!==predatoryFinaleTerms(r.kind,r.broodSize).cost||p.duration!==predatoryFinaleTerms(r.kind,r.broodSize).duration||p.energy!==predatoryFinaleTerms(r.kind,r.broodSize).energy||p.attention!==def(r.kind).attention||r.capital!==0||r.provisions!==0)fail();}else if(r.projectId!==null)fail();
  if(['ready','committed'].includes(r.status)&&r.capital!==predatoryFinaleTerms(r.kind,r.broodSize).cost)fail();if(['failed','cancelled'].includes(r.status)&&(r.capital||r.provisions))fail();if(live(r)&&!owned(s,at(s,r.siteId)))fail();
  if(r.status==='complete'&&(r.progress!==r.duration||!s.ending||s.ending.kind!==`predatory-${r.kind}`))fail();
  if(r.status!=='building'&&Math.abs(r.capital+r.provisions+r.spentProvisions+r.lostKg+r.departedKg+r.refundedKg-predatoryFinaleTerms(r.kind,r.broodSize).cost-r.loadedProvisions)>1e-5)fail();
  if(live(r)&&r.endedAt!==null||['failed','cancelled','complete'].includes(r.status)&&r.endedAt===null||r.status==='committed'&&r.committedAt===null)fail();
  if(['building','ready'].includes(r.status)&&(r.progress||r.spentProvisions||r.stableSeconds||r.interruptedSeconds||r.departedKg||r.committedAt!==null))fail();
  if(r.status==='building'&&(r.loadedProvisions||r.refundedKg||r.lostKg))fail();
  if(r.status==='complete'&&(r.committedAt===null||r.kind==='departure'&&(r.capital||r.provisions)||r.kind==='rooted'&&(r.capital!==predatoryFinaleTerms(r.kind,r.broodSize).cost||r.departedKg||r.stableSeconds<120)))fail();
 }
 if(s.ending?.kind?.startsWith('predatory-')&&r?.status!=='complete')fail();
 if(s.projects.some(p=>p.kind==='predatory-finale'&&(!r||r.status!=='building'||r.projectId!==p.id)))fail();return out;
}
