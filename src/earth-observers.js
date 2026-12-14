import {fixedAnatomyRoles} from './planetary-frontier.js';
import {causalBodyNarrative} from './causal-body-narrative.js';
import {neuralTraceNarrative} from './neural-trace-narrative.js';
import {planetaryTheaterDefinition} from './planetary-theater-content.js';
import { cohortIdentityCountMatches, cohortIdentityKnownOther, passengerPortraitReceipt } from './passenger-portrait-identity.js';
import { nativeNamedHouseholdPopulation } from './named-household-identity.js';
import {cohortPortraitSeat,cohortPortraitReservationReason} from './cohort-portrait-reservations.js';
/** Fictional observers report evidence, never award reputation, resources or an
 * achievement. Every entry is bound once to a deed/current observed arrangement;
 * later policy changes cannot rewrite its voice. No retrospective migration log. */
import { EARTH_SITES, EARTH_DOMAINS, earthSiteName } from './earth-setting.js';
import { LIVING_EARTH_CHARACTERS, LIVING_EARTH_STORY_SCENES } from './living-earth-story-content.js';
import { marineRequiresPassage } from './hunger-marine.js';
import { residentPortraitReservationEnd, residentPortraitReservationReason } from './evolution-society.js';
import { ORGANS } from './content.js';
import { daughterAt } from './governance.js';
import { hungerSovereigntyEvidence, HUNGER_PAIRINGS } from './hunger-sovereignty.js';

export const EARTH_OBSERVER_LIMIT = 25;
export const EARTH_DISCLOSURE_LIMIT = 128;
// Initial correspondence addresses. Prospective personal records below prevent
// a repaired address from resurrecting a lost or unlocated correspondent.
export const EARTH_OBSERVER_CHANNELS = Object.freeze({
 'anika-rao':'city', 'ruth-mensah':'floodplain', 'ines-alarcon':'coast',
 'mateo-vera':'coast', 'lukas-adler':'foundry', 'noor-van-dijk':'floodplain',
 'leila-haddad':'saltfront', 'ayu-pranoto':'archipelago',
});
// Older dated Mateo records can retain an upland address. The revised initial
// office is prospective only: it never relocates or revives an existing person.
const recordedOriginAllowed=(id,siteId)=>siteId===EARTH_OBSERVER_CHANNELS[id]||id==='mateo-vera'&&siteId==='uplands';
export const EARTH_CAST_LIMIT = 8;
export const EARTH_STATEMENT_LIMIT = 1024;
const castName=id=>LIVING_EARTH_CHARACTERS.find(c=>c.id===id)?.name||'The correspondent';
const castRow=(s,id)=>(s.earthObservers?.people||[]).find(r=>r.id===id);
const sourceKey=(system,id,observerId)=>`${system}:${id}:${observerId}`;
const liveAddress=(s,id)=>known(s,id)&&at(s,id)&&!at(s,id).ruined&&at(s,id).health>0&&at(s,id).population>0;
function availablePortraits(s,id) {
 const passengers=(s.settlements?.cohorts||[]).filter(c=>c.location==='site'&&c.siteId===id).reduce((n,c)=>n+c.count,0),batches=(s.hungerIncorporation?.batches||[]).filter(b=>b.siteId===id&&['supported','suspended'].includes(b.status)).reduce((n,b)=>n+b.count,0),homes=nativeNamedHouseholdPopulation(s,id);
 return (at(s,id)?.population||0)-passengers-batches-homes-(s.earthObservers?.people||[]).filter(p=>p.siteId===id&&p.status==='corresponding'&&!p.cohort).length;
}
function availableCohort(s,id){return (s.settlements?.cohorts||[]).find(c=>c.location==='site'&&c.siteId===id&&c.consent==='voluntary'&&c.originId&&Number.isFinite(c.settledAt)&&c.settledAt<=s.elapsed&&c.count>0&&!(s.lifeAccount?.receipts||[]).some(e=>e.siteId===id&&e.people>0&&e.at>=c.settledAt)&&cohortPortraitSeat(s,c.id)!==null);}
export function earthObserverCorrespondenceReason(s,id){const r=castRow(s,id);if(r)return earthObserverWhereabouts(s,id).status==='corresponding'?'':'This named correspondent’s present whereabouts are unconfirmed.';const home=EARTH_OBSERVER_CHANNELS[id];if(!home||!liveAddress(s,home))return 'No actual inhabited correspondence address is available.';if((s.lifeAccount?.receipts||[]).some(e=>e.siteId===home&&e.people>0)&&!availableCohort(s,home))return 'Earlier losses do not prove a new named survivor.';return availablePortraits(s,home)>0||availableCohort(s,home)?'':'No unassigned adult identity is available in the actual local census or arrived passenger record.';}
function cohortWhereabouts(s,r){const a=r.cohort,c=s.settlements?.cohorts.find(c=>c.id===a.id),last=a.moves.at(-1),expectedSite=last?.kind==='arrival'?last.siteId:a.archive?.siteId||r.originId;
 if(a.uncertainAt!==null||!c||!cohortIdentityCountMatches(c,a.count)||c.originId!==a.originId||c.consent!=='voluntary'||c.location==='lost')return {status:'unlocated',siteId:r.siteId,reason:'The original complete passenger record no longer proves this individual’s whereabouts.',source:null};
 if(c.location==='ark'){if(last?.kind!=='embark'||last.at!==c.embarkedAt||last.vesselId!==(c.vesselId||'vessel-1'))return {status:'unlocated',siteId:r.siteId,reason:'No exact named embarkation links this person to the current manifest.',source:null};return {status:'aboard',siteId:null,reason:'The same complete passenger cohort carries this person aboard its recorded vessel.',source:{sourceSystem:'settlement',sourceId:c.id,eventId:'embark',at:last.at}};}
 if(c.location!=='site'||c.siteId!==expectedSite||(last?last.kind!=='arrival'||last.at!==c.settledAt:c.settledAt!==a.arrivalAt)||!liveAddress(s,c.siteId))return {status:'unlocated',siteId:r.siteId,reason:'The passenger record has no verified complete arrival at this address.',source:null};
 const loss=(s.lifeAccount?.receipts||[]).slice(r.receiptCursor).find(e=>e.siteId===c.siteId&&e.people>0&&e.at>=Math.max(r.checkedAt,c.settledAt)&&!cohortIdentityKnownOther(c,r.cohort.seat,e));if(loss)return {status:'unlocated',siteId:c.siteId,reason:'A later loss or custody record does not identify this passenger’s fate.',source:loss};
 return {status:'corresponding',siteId:c.siteId,reason:'The original full passenger cohort identifies this person at its actual arrived address.',source:{sourceSystem:'settlement',sourceId:c.id,eventId:'arrival',at:c.settledAt}};
}
function castLoss(s,r) {
 return (s.lifeAccount?.receipts||[]).slice(r.receiptCursor).find(e=>e.siteId===r.siteId&&e.people>0&&e.at>=r.checkedAt)||null;
}
/** A person is not located by the survival of a council or by a healthy census. */
export function earthObserverWhereabouts(s,id) {
 const r=castRow(s,id);if(!r)return {status:'unmet',siteId:null,reason:'No identified correspondence has reached you yet.',source:null};
 if(r.status!=='corresponding')return {status:r.status,siteId:r.siteId,reason:r.entries.at(-1)?.reason||'The last address no longer locates this person.',source:r.entries.at(-1)||null};
 if(r.cohort)return cohortWhereabouts(s,r);
 const loss=castLoss(s,r);if(loss)return {status:'unlocated',siteId:r.siteId,reason:'A later loss or custody record affects this address. It does not identify this person’s fate.',source:{sourceSystem:loss.sourceSystem,sourceId:loss.sourceId,eventId:loss.eventId,at:loss.at}};
 const journey=r.journey&&(s.campaignResidents?.journeys||[]).find(j=>j.id===r.journey.id);
 if(journey&&r.siteId===journey.sourceId&&journey.moved>r.journey.after){if(liveAddress(s,journey.targetId))return {status:'corresponding',siteId:journey.targetId,reason:'The named place arrived through the funded civic journey.',source:{sourceSystem:'residents',sourceId:journey.id,eventId:'arrival',at:s.elapsed}};return {status:'unlocated',siteId:journey.targetId,reason:'The recorded receiving address cannot locate the arriving correspondent.',source:null};}
 const t=at(s,r.siteId);if(!liveAddress(s,r.siteId))return {status:'unlocated',siteId:r.siteId,reason:'The last correspondence address no longer answers. Their fate is unconfirmed.',source:null};
 if(t.population<r.census-(journey&&r.siteId===journey.sourceId?Math.max(0,journey.moved-r.journey.moved):0))return {status:'unlocated',siteId:r.siteId,reason:'People left the last address without a journey identifying this correspondent. Their present whereabouts are unknown.',source:null};
 return {status:'corresponding',siteId:r.siteId,reason:`Last identified reply from ${earthSiteName(r.siteId,s)}.`,source:null};
}
function reconcileCast(s) {
 for(const r of s.earthObservers?.people||[]){if(r.status!=='corresponding')continue;const v=earthObserverWhereabouts(s,r.id);if(v.status==='aboard')continue;if(v.status==='corresponding'&&v.siteId!==r.siteId){r.siteId=v.siteId;if(!r.cohort)r.entries.push({kind:'arrival',at:s.elapsed,siteId:r.siteId,sourceSystem:'residents',sourceId:r.journey.id,eventId:'arrival',reason:v.reason});}
 if(v.status!=='corresponding'){if(r.cohort&&v.siteId)r.siteId=v.siteId;r.status=v.status;r.entries.push({kind:'unlocated',at:s.elapsed,siteId:r.siteId,sourceSystem:v.source?.sourceSystem||'address',sourceId:v.source?.sourceId||r.siteId,eventId:v.source?.eventId||'unconfirmed',reason:v.reason});}if(r.journey)r.journey.moved=(s.campaignResidents?.journeys||[]).find(j=>j.id===r.journey.id)?.moved||r.journey.moved;r.checkedAt=s.elapsed;r.census=at(s,r.siteId)?.population||0;r.receiptCursor=s.lifeAccount?.receipts?.length||0;}
}
function sourceAllowed(system,id,observerId) {
 if(system==='story'){if(LIVING_EARTH_STORY_SCENES.some(d=>d.id===id&&d.characterIds.includes(observerId)))return true;const path=id.match(/^le-path-(.+)-([12])$/);return !!EARTH_OBSERVER_CHANNELS[observerId]&&(path?!!HUNGER_PAIRINGS[path[1]]:/^le-ordinary-(0[1-9]|1[0-9]|20)$/.test(id));}
 if(system==='observation'){const d=definition(id);return !!d&&(observerId==='anika-rao'?d.author.startsWith('Dr Anika Rao'):observerId==='ruth-mensah'&&d.author.startsWith('Ruth Mensah'));}
 return system==='disclosure'&&id.startsWith(`disclosure:${observerId}:`);
}
/** Called only when an evidence-gated chapter/report or chosen disclosure is
 * actually recorded. It identifies an existing adult; it never adds population. */
export function earthObserversRecordCorrespondence(s,observerId,{system,id,siteId}) {
 const m=s.earthObservers;if(s.ending)return null;if(s.microbialOrigin&&!['tissue','emerged'].includes(s.microbialOrigin.stage))return null;
 if(m?.version!==4||!sourceAllowed(system,id,observerId)||!known(s,siteId)||!s.flags?.encounter||!s.discoveries?.includes('language'))return null;
 const key=sourceKey(system,id,observerId),old=m.statements.find(x=>x.id===key);if(old)return {...old};if(m.statements.length>=EARTH_STATEMENT_LIMIT)return null;
 reconcileCast(s);let r=castRow(s,observerId);const home=EARTH_OBSERVER_CHANNELS[observerId];
 if(!r){if(earthObserverCorrespondenceReason(s,observerId))return null;const c=availablePortraits(s,home)>0&&!(s.lifeAccount?.receipts||[]).some(e=>e.siteId===home&&e.people>0)?null:availableCohort(s,home);
  // Earlier deaths cannot be turned into a surviving named correspondent merely
  // by rebuilding the institution. No retrospective personal survival claims.
  if(!c&&(s.lifeAccount?.receipts||[]).some(e=>e.siteId===home&&e.people>0))return null;
  r={id:observerId,originId:home,siteId:home,formedAt:s.elapsed,status:'corresponding',checkedAt:s.elapsed,census:at(s,home).population,receiptCursor:s.lifeAccount?.receipts?.length||0,journey:null,mindId:null,cohort:c?{id:c.id,seat:cohortPortraitSeat(s,c.id),count:c.count,originId:c.originId,arrivalAt:c.settledAt,uncertainAt:null,archive:null,moves:[]}:null,entries:[{kind:'contact',at:s.elapsed,siteId:home,sourceSystem:system,sourceId:id,eventId:key,reason:'Identified correspondence from an adult already counted at this address.'}]};m.people.push(r);
 }
 const status=earthObserverWhereabouts(s,observerId);if(status.status!=='corresponding')return null;
 const row={id:key,observerId,sourceSystem:system,sourceId:id,sourceSiteId:siteId,channelSiteId:status.siteId,time:s.elapsed};m.statements.push(row);return {...row};
}
export function earthObserversCorrespondenceView(s,observerIds,system,id) {
 return observerIds.map(observerId=>{const r=castRow(s,observerId),v=earthObserverWhereabouts(s,observerId),statement=(s.earthObservers?.statements||[]).find(x=>x.id===sourceKey(system,id,observerId));return {id:observerId,name:castName(observerId),status:v.status,siteId:known(s,v.siteId)?v.siteId:null,statement:statement?{...statement}:null,summary:statement?`Received from ${earthSiteName(statement.channelSiteId,s)} at ${Math.floor(statement.time/60)}m.${v.status==='corresponding'?'':` ${v.reason}`}`:v.reason,history:(r?.entries||[]).map(e=>({...e})),followOptions:(s.campaignResidents?.journeys||[]).filter(j=>j.sourceId===v.siteId&&['moving','blocked'].includes(j.status)).map(j=>{const q=earthObserversActionQuote(s,'earth-observer-follow',{observerId,journeyId:j.id});return {journeyId:j.id,label:`Keep ${castName(observerId)}’s place on the journey to ${earthSiteName(j.targetId,s)}`,disabledReason:q.reason};})};});
}

export function earthObserversActionQuote(s,action,p={},api={}) {
 if(action==='earth-observer-follow'){const r=castRow(s,p.observerId),j=(s.campaignResidents?.journeys||[]).find(j=>j.id===p.journeyId),v=earthObserverWhereabouts(s,p.observerId),after=j?residentPortraitReservationEnd(s,j.id):0;const reason=s.earthObservers?.version!==4?'The correspondence register is unavailable.':s.ending?'This life has ended.':!r||v.status!=='corresponding'?'An identified reply from the traveler’s current address is required.':r.cohort?'This person’s identity is reserved inside the actual passenger cohort; use its native vessel movement.':r.journey?'This correspondent already has a dated departure commitment.':!j||j.sourceId!==v.siteId||!['moving','blocked'].includes(j.status)||!(j.playerPaid+j.civicPaid>0)||!known(s,j.targetId)?'Choose an existing funded civic departure from this person’s address.':marineRequiresPassage(at(s,j.sourceId),at(s,j.targetId))?'This named departure needs a passenger vessel; a civic land journey cannot cross the sea.':after>=j.planned?'No unassigned named place remains in this paid journey.':(s.forces?.occupations||[]).some(o=>o.actorId==='player'&&o.siteId===v.siteId)?'This correspondent cannot volunteer a departure under your occupation.':residentPortraitReservationReason(s,j.id);return {ok:!reason,reason,message:reason,cost:0,observerId:p.observerId,journeyId:j?.id,after,siteId:v.siteId,targetId:j?.targetId};}
 if(action!=='earth-observer-disclose')return null;
 const home=(castRow(s,p.observerId)?earthObserverWhereabouts(s,p.observerId).siteId:null)||EARTH_OBSERVER_CHANNELS[p.observerId],channel=at(s,home),source=at(s,p.siteId),organ=ORGANS.find(o=>o.id===p.capabilityId);
 const id=`disclosure:${p.observerId}:${p.siteId}:${p.capabilityId}`;
 let reason='';
 if(!s.earthObservers||s.earthObservers.version!==4)reason='The bounded observer correspondence owner is unavailable.';
 else if(s.ending)reason='The ended life permits dated records, not a new live disclosure.';
 else if(!s.flags?.encounter||!s.discoveries?.includes('language')||s.microbialOrigin&&!['tissue','emerged'].includes(s.microbialOrigin.stage))reason='Establish actual language contact before transmitting a capability.';
 else if(!home||!known(s,home)||!channel||channel.ruined||channel.health<=0||!(channel.population>0))reason='This named correspondence channel has no verified functioning inhabited address. An archive cannot acknowledge a new transmission.';
 else if(castRow(s,p.observerId)&&earthObserverWhereabouts(s,p.observerId).status!=='corresponding')reason='This person’s whereabouts are unconfirmed. Their old recordings cannot acknowledge a new message.';
 else if(!castRow(s,p.observerId)&&earthObserverCorrespondenceReason(s,p.observerId))reason='No identified living correspondent is available at this address.';
 else if(!known(s,p.siteId)||!own(s,source))reason='Disclose only an installed capability in a known body under your own command.';
 else if(!organ||!(source.organs?.[organ.id]>0))reason='Choose an actually installed native organ; a proposal is not a capability.';
 else if(api.authorityReason?.(s,source))reason=api.authorityReason(s,source);
 else if(s.earthObservers.disclosures.some(r=>r.id===id))reason='This named channel already holds the dated disclosure of that capability at this place.';
 else if(s.earthObservers.statements.length>=EARTH_STATEMENT_LIMIT)reason='The correspondence archive is full.';
 else if(s.earthObservers.disclosures.length>=EARTH_DISCLOSURE_LIMIT)reason='The bounded capability disclosure record is full.';
 return {ok:!reason,reason,message:reason,cost:0,id,observerId:p.observerId,channelSiteId:home||null,siteId:p.siteId,capabilityId:p.capabilityId,count:organ?source?.organs?.[organ.id]||0:0,sourceId:`installed:${p.siteId}:${p.capabilityId}`};
}
export function earthObserversAction(s,action,p={},api={}) {
 const q=earthObserversActionQuote(s,action,p,api);if(q===null)return null;if(!q.ok)return {ok:false,message:q.reason};
 if(action==='earth-observer-follow'){reconcileCast(s);const r=castRow(s,q.observerId),j=s.campaignResidents.journeys.find(j=>j.id===q.journeyId);r.journey={id:j.id,after:q.after,moved:j.moved};r.entries.push({kind:'departure',at:s.elapsed,siteId:r.siteId,sourceSystem:'residents',sourceId:j.id,eventId:'named-place',reason:`${castName(r.id)} accepts one place in the funded journey to ${earthSiteName(j.targetId,s)}. Departure waits for that place to move.`});return {ok:true,message:'The named place is recorded. This person stays at the source until the funded journey carries them.'};}
 const statement=earthObserversRecordCorrespondence(s,q.observerId,{system:'disclosure',id:q.id,siteId:q.siteId});if(!statement)return {ok:false,message:'An identified reply could not be established.'};
 s.earthObservers.disclosures.push({id:q.id,observerId:q.observerId,channelSiteId:q.channelSiteId,siteId:q.siteId,capabilityId:q.capabilityId,count:q.count,sourceId:q.sourceId,time:s.elapsed});
 return {ok:true,message:'The named correspondence channel acknowledges this installed capability, with its source, place and date. This moves no person and grants no public awareness, trust or inspection rights.'};
}
const at = (s,id) => (s.sites||[]).find(t=>t.id===id);
const known = (s,id) => !!EARTH_SITES[id] && !!(at(s,id)?.discovered || at(s,id)?.owned);
const own = (s,t) => t?.owned && t.health>0 && !t.ruined && t.owner!=='sibling' && !daughterAt(s,t);
const count = t => Object.values(t.organs||{}).reduce((n,x)=>n+(Number(x)||0),0);
const finite = x => typeof x==='number' && Number.isFinite(x) && x>=0;
const context = (siteId,evidenceId='',amount=0,relatedName='') => ({siteId:siteId||null,evidenceId:String(evidenceId),amount:Number(amount)||0,relatedName:String(relatedName)});
const name = (r,s) => r.siteId ? earthSiteName(r.siteId,s) : r.relatedName || 'the surveyed domain';
const service = (s,kind) => (s.hungerServices?.jobs||[]).find(j=>j.kind===kind && j.status==='active' && j.duration>0 && j.progress>=j.duration && j.processed>0 && j.serviceSeconds>=20 && j.paidUpkeep>0 && known(s,j.siteId));
const habitat = s => (s.lifeWorld?.assets||[]).find(a=>['native_habitat','origin_return','origin_tidal','origin_commons'].includes(a.kind) && a.status==='active' && a.serviceSeconds>=20 && a.upkeepPaid>0 && known(s,a.siteId) && own(s,at(s,a.siteId)));
function strategyProof(s, strategy, evidence) {
  if(strategy==='cultivation') {
    const a=habitat(s),j=service(s,'water')||service(s,'carbon')||service(s,'remediation');
    if(a)return context(a.siteId,a.sourceJobId,a.serviceSeconds,'maintained habitat');
    if(j)return context(j.siteId,j.id,j.processed,'working civic service');
    return null;
  }
  if(strategy==='parasitism') {
    const host=evidence.hosts.find(h=>h.received>0 && known(s,h.id));
    if(host)return context(host.id,`host-output:${host.id}`,host.received,'actual productive-host receipts');
    return null;
  }
  if(strategy==='migratory') {
    const ship=(s.fleet?.vessels||[]).find(v=>v.ownerId==='player'&&v.controllerId==='player'&&v.body?.built&&(v.totals?.passageSpent||0)>0);
    const crossing=(s.hungerMarine?.passages||[]).find(p=>['delivered','landed','used','unloaded'].includes(p.status)&&finite(p.departedAt)&&finite(p.deliveredAt)&&p.travelDuration>0&&p.deliveredAt+1e-7>=p.departedAt+p.travelDuration&&p.initialFuel>0&&p.fuelRemaining===0&&p.initialCapital>0&&known(s,p.sourceId)&&known(s,p.targetId));
    const stripped=Object.entries(s.mobility?.stripped||{}).find(([id,r])=>known(s,id)&&(r.consumed||0)>0);
    const harvested=(s.hungerSwarm?.territories||[]).find(t=>known(s,t.siteId)&&t.harvestStock>0);
    const voyage=ship||crossing;
    if(!voyage)return null;
    if(stripped)return context(stripped[0],voyage.id,stripped[1].consumed,'paid crossing and finite local harvest');
    return harvested ? context(harvested.siteId,voyage.id,harvested.harvestStock,'paid crossing and actual native-material harvest') : null;
  }
  if(strategy==='conversion') {
    const t=(s.hungerSwarm?.territories||[]).find(t=>t.convertedStock>0&&t.converted>0&&known(s,t.siteId));
    return t ? context(t.siteId,t.footholdJobId||'',t.convertedStock,'native matter replaced by alien terrain') : null;
  }
  return null;
}
function governmentProof(s,government,evidence) {
  if(government==='unified')return (s.sites||[]).filter(t=>own(s,t)&&known(s,t.id)&&count(t)>0).length>=2 && !evidence.members.length ? 'multiple bodies under one command' : null;
  if(government==='dominion')return evidence.subjects.length ? `${evidence.subjects[0].name}: surviving occupied subjects` : null;
  if(government==='partnership')return evidence.partners.length ? `${evidence.partners[0].name}: a living civic owner with active access terms` : null;
  if(government==='commonwealth')return evidence.members.length ? `${evidence.members[0].name}: an independent mind in a continuing compact` : null;
  return null;
}
const pairVoices = {
  'cultivation-unified':['scientist','Dr Anika Rao · ecology log','One gardener, many roots','The maintained habitat at {place} is feeding a body that has learned to wait. The other rooted organs still answer the same mind. More living ground can survive this arrangement; every decision about that ground still has one final author.'],
  'cultivation-dominion':['testimony','Ruth Mensah · municipal testimony','A good harvest under an order','The habitat at {place} is being tended, and inhabited districts remain under occupation. People can be fed and still be subjects. The question in the assembly is whether abundance can buy obedience, and who gets to refuse the gardener.'],
  'cultivation-partnership':['news','Public Service Wire · civic bulletin','A utility with another government','Working care at {place} now sits beside an active agreement with a surviving civic authority. Council members distinguish the service from the provider’s sovereignty. They want a reliable growing season and the right to renegotiate its price.'],
  'cultivation-commonwealth':['scientist','Dr Anika Rao · ecology log','An orchard can have several keepers','The parent maintains living habitat at {place}; an independent daughter remains party to a continuing compact. Their separate reserves matter as much as the greener ground. Coordination has become a negotiation between minds that can disagree.'],
  'parasitism-unified':['scientist','Dr Anika Rao · metabolism log','The host is still alive','Actual output receipts at {place} reveal a body feeding through a surviving productive host. Several roots answer one command, but the host’s machinery still needs people, inputs and repair. Consumption has become an ongoing dependency.'],
  'parasitism-dominion':['testimony','Ruth Mensah · municipal testimony','The tax has a pulse','Output has actually left the productive host at {place}, while inhabited districts remain subjects. A quota can be less immediately destructive than a meal and still be coercion. The households ask who lowers it when their own supply fails.'],
  'parasitism-partnership':['news','Public Service Wire · contract desk','Dependence written into the contract','The organism has received productive-host output at {place}; a living civic partner retains active terms. The contract’s fraction is a boundary on appetite. Keeping the host alive is now both a metabolic need and a condition someone else can enforce.'],
  'parasitism-commonwealth':['scientist','Dr Anika Rao · political ecology log','A family supported by separate accounts','The parent has real host receipts at {place}, and an independent member retains a continuing compact. Neither common descent nor shared hunger merges their accounts. If the parent’s income falters, the daughter’s reserves are still hers to withhold.'],
  'migratory-unified':['scientist','Dr Anika Rao · field log','The itinerary is part of the animal','A finite harvest at {place} and a supplied crossing now appear in the same living history. Multiple bodies remain under one command. The organism can leave a feeding ground; its departure cannot make that ground unconsumed.'],
  'migratory-dominion':['testimony','Ruth Mensah · municipal testimony','The ruler leaves, the obligations stay','A supplied crossing follows finite harvesting at {place}, while occupied communities still exist. Their ruler can travel. Water schedules, local garrisons and the people expected to supply them cannot be packed away by declaring a departure.'],
  'migratory-partnership':['news','Public Service Wire · harbor bulletin','Permission to arrive is not ownership','The harvest record at {place} accompanies a completed supplied passage and continuing civic partnership. Ports remain somebody else’s government. Each arrival needs an address and terms; an old welcome is not an unlimited right to feed wherever the ship stops.'],
  'migratory-commonwealth':['scientist','Dr Anika Rao · correspondence log','A diaspora without one captain','The parent has paid to move after harvesting at {place}; an independent member still holds her own compact and property. They can discuss a common destination without acquiring a common owner. A route becomes political when one traveler can say no.'],
  'conversion-unified':['scientist','Dr Anika Rao · invasion log','Green is no longer the same thing as native','At {place}, recorded native matter has become alien living terrain. Multiple rooted bodies answer one command. From a distance the surface can look vigorous. The ledger distinguishes that vigor from the species and habitat it replaced.'],
  'conversion-dominion':['testimony','Ruth Mensah · municipal testimony','An inhabited enclave inside the appetite','An actual conversion front exists at {place}, and surviving communities remain under occupation. This is a dominion with subjects, not an empty world. The boundary around their homes and the feeding quota beyond it are now the terms of daily survival.'],
  'conversion-partnership':['news','Public Service Wire · land-rights desk','Transformation reaches the terms of consent','Alien conversion at {place} coexists with active agreements held by surviving civic partners. The name of this arrangement does not authorize its next expansion. The inhabited partner’s separate ownership makes the permitted footprint a real limit.'],
  'conversion-commonwealth':['scientist','Dr Anika Rao · comparative minds log','Several minds, one dangerous frontier','The parent’s conversion at {place} is real; so is an independent member’s continuing compact. A many-minded civilization can replace native life without becoming one mind. Its internal rights do not erase the claims of the ecosystem outside its membership.'],
};
const pairDefinitions=Object.entries(pairVoices).map(([pairing,[kind,author,title,body]])=>({id:`pair-${pairing}`,pairing,kind,author,title,body,priority:20,
  proof(s){const [strategy,government]=pairing.split('-');if(s.hungerSovereignty?.strategy!==strategy||s.hungerSovereignty?.government!==government)return null;
    const evidence=hungerSovereigntyEvidence(s), ecology=strategyProof(s,strategy,evidence), politics=governmentProof(s,government,evidence);
    return ecology&&politics ? {...ecology,relatedName:politics} : null;}}));
const eventDefinitions=[
 {id:'field-body',kind:'scientist',author:'Dr Anika Rao · first field log',title:'The visitor is becoming an environment',priority:5,
  body:"The station record first describes a microscopic anomaly in material kept cold beneath Antarctica. We cannot yet date its deposition or reconstruct its journey. At {place}, disclosed anatomy shows organized growth; we have no equivalent view into the interior it has withheld. As its decisions take the form of physical places, human assumptions about a mind and its body fit it less well. What further demands its inherited instructions contain remains unknown.",
  proof(s){if(!s.flags?.encounter||!s.discoveries?.includes('language'))return null;const disclosures=(s.earthObservers?.disclosures||[]).filter(r=>r.observerId==='anika-rao'&&r.time<=s.elapsed);const t=(s.sites||[]).find(t=>known(s,t.id)&&own(s,t)&&count(t)>=4&&disclosures.some(r=>r.siteId===t.id));return t?context(t.id,'disclosed-anatomy',disclosures.filter(r=>r.siteId===t.id).reduce((n,r)=>n+r.count,0)):null;}},
 {id:'service-carbon',kind:'scientist',author:'Dr Anika Rao · carbon-accounting log',title:'The carbon has a destination',priority:25,
  body:"Carbon is leaving circulation through the installation at {place}. The operating work has made control of the collector a practical question: who supplies it, and who can order it to stop? Permission for future requests has yet to be decided, separately from the service already received.",proof(s){const j=service(s,'carbon');return j?context(j.siteId,j.id,j.processed):null;}},
 {id:'service-remediation',kind:'testimony',author:'Ruth Mensah · works hearing',title:'A site someone can work beside again',priority:25,
  body:"The works hearing at {place} now has treated contamination to account for. Some of the burden has been reduced. The remainder still needs attention, alongside questions about the organism continuing to live here. Those questions remain open after the completed work.",proof(s){const j=service(s,'remediation');return j?context(j.siteId,j.id,j.processed):null;}},
 {id:'service-water',kind:'news',author:'Public Service Wire · utilities bulletin',title:'The promise now has operating hours',priority:25,
  body:"Meters at {place} record water delivered by the completed installation under paid upkeep. With that record before it, the council hears households who object to water passing through living flesh and others who value the reliable supply. Control of the valves is still unsettled. So is the cost of an alternative people could afford.",proof(s){const j=service(s,'water');return j?context(j.siteId,j.id,j.processed):null;}},
 {id:'invasion-footprint',kind:'scientist',author:'Dr Anika Rao · boundary survey',title:'A feeding ground becomes body',priority:30,
  body:"The conversion ledger at {place} records local matter becoming alien terrain. Native ecological ownership has changed within a finite area; this is not a seasonal return of the old growth. The visible frontier establishes what happened there, without establishing that the whole continent has fallen.",
  proof(s){const j=(s.hungerSwarm?.jobs||[]).find(j=>j.kind==='convert'&&j.status==='complete'&&j.processed>0&&j.endedAt>=s.earthObservers.createdAt&&known(s,j.siteId));return j?context(j.siteId,j.id,j.processed):null;}},
 {id:'resident-loss',kind:'testimony',author:'Public Service Wire · recorded local testimony',title:'The register has missing names',priority:50,
  body:"The resident register at {place} now records losses to the advancing organism. Names once used to locate people also mark those who no longer answer. The new body occupying the ground cannot restore them. The account still leaves the fate of some missing people unresolved.",
  proof(s){const r=(s.hungerSwarm?.losses||[]).find(r=>r.population>0&&r.time>=s.earthObservers.createdAt&&known(s,r.siteId));return r?context(r.siteId,r.jobId,r.population):null;}},
 {id:'paid-evacuation',kind:'testimony',author:'Ruth Mensah · arrival testimony',title:'An arrival list, not a disappearance',priority:40,
  body:"The funded evacuation links departures from {place} to arrivals at {related}. Residents on the same journey have reached a receiving institution with somewhere for them to go. That provision formed part of the work required to keep them alive through departure.",
  proof(s){const c=(s.hungerResponse?.convoys||[]).find(c=>c.status==='completed'&&c.moved>0&&c.endedAt>=s.earthObservers.createdAt&&known(s,c.sourceId)&&known(s,c.targetId));return c?context(c.sourceId,c.id,c.moved,earthSiteName(c.targetId,s)):null;}},
 {id:'invasion-resistance',kind:'news',author:'Public Service Wire · field bulletin',title:'The frontier does not only move outward',priority:35,
  body:"At {place}, the operation's account records losses suffered by the invading body. Resistance has taken paid tissue from it. A defended position, broken supply line or surviving institution can still limit the size of the next advance.",
  proof(s){const o=(s.forces?.operations||[]).find(o=>o.actorId==='player'&&['secure','seize','contest'].includes(o.kind)&&o.losses>0&&o.startedAt>=s.earthObservers.createdAt&&known(s,o.targetId));return o?context(o.targetId,o.id,o.losses):null;}},
 {id:'planetary-frontier',kind:'scientist',author:'Dr Anika Rao · planetary survey',title:'The local map is no longer enough',priority:45,
  body:"Surveyors in {related} record {amount} km² consumed or converted outside the named site footprints. Their planetary-scale account stops at its stated boundary; unsurveyed ground remains unknown. Where residents' support is threatened, deaths may be reported only after losses are actually recorded.",
  proof(s){const pair=Object.entries(s.hungerBiosphere?.domains||{}).find(([id,r])=>EARTH_DOMAINS.some(d=>d.id===id)&&r.surveyedAt!==null&&(r.consumedArea||0)+(r.convertedArea||0)>=1000&&r.lastChangedAt>=s.earthObservers.createdAt);if(!pair)return null;const [id,r]=pair;return context(null,`domain:${id}`,r.consumedArea+r.convertedArea,EARTH_DOMAINS.find(d=>d.id===id).name);}},
];
export const EARTH_OBSERVATIONS=Object.freeze([...pairDefinitions,...eventDefinitions].map(d=>Object.freeze(d)));
const definition=id=>EARTH_OBSERVATIONS.find(d=>d.id===id);
export function createEarthObservers(s={}) { return {version:4,createdAt:finite(s.elapsed)?s.elapsed:0,records:[],disclosures:[],continuitySince:finite(s.elapsed)?s.elapsed:0,people:[],statements:[]}; }
export function earthObserversTick(s, _forecast={}, dt=0, _api={}) {
  if(!s.earthObservers || s.ending || !finite(dt) || dt<=0)return;
  reconcileCast(s);
  if(s.microbialOrigin && !['tissue','emerged'].includes(s.microbialOrigin.stage))return;
  if(!s.flags?.encounter && !s.actors?.directorate?.awareness)return;
  const m=s.earthObservers, last=m.records.at(-1);
  if(m.records.length>=EARTH_OBSERVER_LIMIT || last&&s.elapsed-last.time<20)return;
  const seen=new Set(m.records.map(r=>r.id));
  for(const d of [...EARTH_OBSERVATIONS].sort((a,b)=>b.priority-a.priority)) {
    if(seen.has(d.id))continue;
    const proof=d.proof(s);if(!proof)continue;
    const speaker=d.author.startsWith('Dr Anika Rao')?'anika-rao':d.author.startsWith('Ruth Mensah')?'ruth-mensah':null;
    // A private job or player survey cannot create a received human statement.
    // The capability disclosure is the only observation definition with an
    // actual transmission to its named correspondent.
    if(d.id==='field-body'&&speaker)earthObserversRecordCorrespondence(s,speaker,{system:'observation',id:d.id,siteId:proof.siteId});
    m.records.push({id:d.id,time:s.elapsed,...proof});return;
  }
}
function internalObservationBody(r,s) {
 const place=name(r,s),amount=r.amount.toLocaleString('en-US',{maximumFractionDigits:1});
 if(r.id.startsWith('pair-')) {
  const [strategy,government]=r.id.slice(5).split('-');
  const ecology={cultivation:'Paid habitat or civic service has continued here. Its output sustains your arrangement; it does not grant permission for further growth.',parasitism:'Output has reached your body from a still-productive host. Keeping that source alive is a dependency of your appetite, not proof that its people welcome you.',migratory:'A supplied crossing and finite harvest are both recorded. Moving on does not restore the source you depleted.',conversion:'Native matter has become alien terrain. Living tissue now serves your continuation where another ecology stood.'}[strategy];
  const politics={unified:'Multiple rooted bodies remain under one command.',dominion:'Occupied communities remain subjects, not empty ground.',partnership:'The recorded civic agreement leaves another owner in place; it is not unrestricted permission to feed.',commonwealth:'The recorded compact leaves another mind independent; its property is not a common reserve.'}[government];
  return place+': '+ecology+' '+politics;
 }
 return ({
  'field-body':'The installed anatomy at '+place+' has been disclosed through a recorded channel. No current human reply is established by this body account.',
  'service-carbon':'The paid installation at '+place+' has processed carbon. That measured work does not establish a human endorsement or a right to further expansion.',
  'service-remediation':'The paid work at '+place+' has processed contamination. The remaining burden and the organism remain; no works-hearing testimony is implied.',
  'service-water':'The completed installation at '+place+' has delivered metered service under paid upkeep. This is an operating receipt, not a statement from the households it serves.',
  'invasion-footprint':'At '+place+', finite local matter has become alien terrain. The ground now serves your body rather than the ecology it replaced. Beyond this footprint, the continent remains.',
  'resident-loss':'At '+place+', '+amount+' residents died in the recorded advance. Those lives will not continue where your body expands. Their names and individual circumstances were not recorded.',
  'paid-evacuation':'A funded evacuation carried '+amount+' residents from '+place+' to '+r.relatedName+'. The completed journey records actual arrivals, not merely people missing from the source. They arrived alive. This account follows them no further.',
  'invasion-resistance':'Your operation at '+place+' lost living tissue. The advance did not return whole. This body account measures your loss, not the defenders’ private strength or intentions.',
  'planetary-frontier':'Your surveyed campaign in '+r.relatedName+' records '+amount+' km² consumed or converted beyond named site footprints. That ground is being spent on your continuation. Unsurveyed areas remain unknown; people at risk must not be reported as dead without a loss record.'
 })[r.id]||'';
}
function rendered(r,s) {
 const d=definition(r.id);if(!d)return null;
 const statement=(s.earthObservers.statements||[]).find(x=>x.sourceSystem==='observation'&&x.sourceId===r.id&&x.time===r.time);
 const disclosed=r.id==='field-body'&&statement?.observerId==='anika-rao'&&(s.earthObservers.disclosures||[]).some(x=>x.observerId==='anika-rao'&&x.siteId===r.siteId&&x.time<=r.time);
 // A legacy attributed record stays available as archival history, but an old
 // automatically-created statement is not retroactive evidence of witnessing.
 const channel=disclosed?'human-account':statement||r.time<=s.earthObservers.continuitySince?'archival-unverified':'body-record';
 return {...r,channel,kind:disclosed?d.kind:channel==='archival-unverified'?'archive':'body',author:disclosed?d.author:channel==='archival-unverified'?d.author+' · historical attribution, witness not established':'Organism record · not a human report',title:d.title,pairing:d.pairing?HUNGER_PAIRINGS[d.pairing]?.name||d.pairing:null,
  body:channel==='body-record'?internalObservationBody(r,s):d.body.replaceAll('{place}',name(r,s)).replaceAll('{related}',r.relatedName).replaceAll('{amount}',r.amount.toLocaleString('en-US',{maximumFractionDigits:1})),
  evidence:(channel==='archival-unverified'?'Preserved earlier attribution, not a newly received report. Its source ledger alone does not establish a human witness. ':channel==='body-record'?'Internal source account; no human testimony is implied. ':'Received through the dated disclosed-capability channel. ')+(d.pairing?r.relatedName:r.amount>0?'Recorded quantity: '+r.amount.toLocaleString('en-US',{maximumFractionDigits:1})+(r.id==='planetary-frontier'?' km²':r.id==='resident-loss'||r.id==='paid-evacuation'?' people':r.id==='field-body'?' installed organs':' in the source ledger')+'.':'Observed in the source ledger.')};
}
/** Native receipts are not a human witness. These bounded current accounts do
 * not enter the dated correspondence owner or grant anyone knowledge. */
export function earthObserverBodyRecords(s) {
 const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:1}), result=[];
 const sources=[...(s.lifeAccount?.receipts||[]).slice(-16),...(s.lifeAccount?.sourceRanges||[]).slice(-8)];
 for(const r of sources){
  if(!(r.people>0)||!['consumed','destroyed','conversion-death','unified-living','captured-living'].includes(r.outcome))continue;
  const time=r.at??r.lastAt;if(!finite(time)||time>s.elapsed)continue;
  const place=r.siteId?earthSiteName(r.siteId,s):EARTH_DOMAINS.find(d=>d.id===r.domainId)?.name||'the recorded region';
  const text={consumed:['People consumed', 'Their bodies were consumed by your organism. The material may sustain you; it cannot restore the people it came from.'],destroyed:['Lives ended', 'Their deaths remain separate from food gained. A body destroyed is not automatically a meal.'],'conversion-death':['Conversion killed them', 'They did not survive the transformation. The failure belongs to the transformation you carried out, not to a new population.'],'unified-living':['Independent identities ended', 'Their identities ended in retained living tissue at this point. Their later tissue and memories must be accounted for separately.'],'captured-living':['People held alive', 'They were taken alive. Capture gave them no say in what followed; their later fate is recorded separately.']}[r.outcome];
  result.push({id:'body-life:'+r.sourceSystem+':'+r.sourceId+':'+(r.eventId||r.endCursor),channel:'body-record',time,kind:'body',author:'Organism record · not a human report',title:text[0],body:fmt(r.people)+(r.people===1?' person at ':' people at ')+place+'. '+text[1],evidence:'Source: '+r.sourceSystem+' / '+r.sourceId+'. '+(r.lastAt!==undefined?'Accumulated source account; not a new event at the time of viewing.':'Recorded consequence, not inferred witness testimony.')});
 }
 for(const [id,n] of Object.entries(s.planetaryMetabolism?.nodes||{})){
  const f=n.frontier;if(!f||!(f.processedKg>0)||!f.lastReceiptId)continue;
  const a=(n.fixedAnatomy||[]).find(a=>a.id===f.anatomyId),site=a?.targetKind==='site'?s.sites?.find(t=>t.id===a.targetId&&t.discovered):null,place=site?.name||planetaryTheaterDefinition(id)?.name||'the supplied front',roles=a?fixedAnatomyRoles(a):null;
  const anatomy=a?.capitalKg>0?` ${fmt(a.capitalKg)} kg has matured into ${a.form==='thick'?'layered':'thin'} membrane here: ${fmt(roles.feeding)} kg feeding tissue and ${fmt(roles.defense)} kg boundary tissue. ${n.operatingFactor>0&&n.fuelKg>0?'The new ground can feed and defend the body.':'The new tissue needs supply before it can work.'}`:' The next membrane is still developing.';
  result.push({id:'body-front:'+id+':'+f.id,channel:'body-record',time:s.elapsed,current:true,kind:'body',author:'Organism record · not a human report',title:'The ground is becoming anatomy',body:place+': '+fmt(f.processedKg)+' kg of local source has entered your growth.'+anatomy+" The former ecology's food now sustains the feeding surface replacing it.",evidence:'Current directional front; source receipt '+f.lastReceiptId+'. Source input is not the amount of mature tissue.'});
 }
 return result.sort((a,b)=>b.time-a.time).slice(0,12);
}
export function earthObserversView(s,api={}) {
 const all=(s.earthObservers?.records||[]).map(r=>rendered(r,s)).filter(Boolean),records=all.filter(r=>r.channel==='human-account'),archivedRecords=all.filter(r=>r.channel==='archival-unverified');
 const bodyRecords=[...all.filter(r=>r.channel==='body-record'),...earthObserverBodyRecords(s),...causalBodyNarrative(s,{api})].sort((a,b)=>Number(!!b.causal)-Number(!!a.causal)||b.time-a.time),neuralTraces=neuralTraceNarrative(s,{api});
 return {visible:all.length>0||bodyRecords.length>0||neuralTraces.length>0,records,archivedRecords,bodyRecords,neuralTraces,people:earthObserversCorrespondenceView(s,(s.earthObservers?.people||[]).map(r=>r.id),'',''),disclosures:(s.earthObservers?.disclosures||[]).map(r=>({...r})),fiction:'What people reported. What your body did. Keep both accounts.'};
}
function validateCohortArchive(a,r,s,clock,shape,fail){
 if(a===null)return;shape(a,['pairs','siteId','at','vesselId','arrivals']);
 if(!Number.isSafeInteger(a.pairs)||a.pairs<1||!EARTH_SITES[a.siteId]||!clock(a.at)||a.at<r.formedAt||!s.fleet?.vessels.some(v=>v.id===a.vesselId)||!Array.isArray(a.arrivals)||a.arrivals.length>Object.keys(EARTH_SITES).length)fail();
 const seen=new Set();let count=0;for(const v of a.arrivals){shape(v,['siteId','firstAt','lastAt','count']);if(seen.has(v.siteId)||!EARTH_SITES[v.siteId]||!clock(v.firstAt)||v.firstAt<r.formedAt||!clock(v.lastAt)||v.lastAt<v.firstAt||v.lastAt>a.at||!Number.isSafeInteger(v.count)||v.count<1)fail();seen.add(v.siteId);count+=v.count;}
 if(count!==a.pairs||!a.arrivals.some(v=>v.siteId===a.siteId&&v.lastAt===a.at))fail();
}
function validateCohortLink(r,s,clock,shape,fail){const a=r.cohort;if(a===null)return;shape(a,['id','seat','count','originId','arrivalAt','uncertainAt','archive','moves']);const c=s.settlements?.cohorts.find(c=>c.id===a.id);if(!c||r.journey!==null||!Number.isSafeInteger(a.count)||a.count<1||c.count>a.count||!Number.isSafeInteger(a.seat)||a.seat<0||a.seat>=a.count||a.originId!==c.originId||!EARTH_SITES[a.originId]||!finite(a.arrivalAt)||a.arrivalAt>r.formedAt||a.uncertainAt!==null&&(!clock(a.uncertainAt)||r.status!=='unlocated')||!Array.isArray(a.moves)||a.moves.length>32)fail();validateCohortArchive(a.archive,r,s,clock,shape,fail);let where=a.archive?.siteId||r.originId,aboard=false,vessel=null,prior=a.archive?.at??r.formedAt;const addresses=[r.originId,...(a.archive?.arrivals||[]).map(v=>v.siteId)];for(const m of a.moves){shape(m,['kind','at','siteId','vesselId']);if(!['embark','arrival'].includes(m.kind)||!clock(m.at)||m.at<prior||!EARTH_SITES[m.siteId]||!s.fleet?.vessels.some(v=>v.id===m.vesselId)||m.kind==='embark'&&(aboard||m.siteId!==where)||m.kind==='arrival'&&(!aboard||m.vesselId!==vessel))fail();if(m.kind==='arrival'){where=m.siteId;addresses.push(where);}else vessel=m.vesselId;aboard=m.kind==='embark';prior=m.at;}if(!addresses.includes(r.siteId))fail();if(cohortIdentityCountMatches(c,a.count)&&a.uncertainAt===null&&r.status==='corresponding'){const last=a.moves.at(-1);if(c.location==='site'&&(c.siteId!==where||c.settledAt!==(last?.kind==='arrival'?last.at:a.archive?.at??a.arrivalAt))||c.location==='ark'&&(!aboard||c.embarkedAt!==last?.at||c.vesselId!==last?.vesselId))fail();}}
export function restoreEarthObservers(raw,s={}) {
  if(raw===undefined)return createEarthObservers(s);
  const fail=()=>{throw new Error('The Earth observation memory is malformed.');};
  const shape=(x,keys)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length!==keys.length||keys.some(k=>!Object.hasOwn(x,k)))fail();};
  shape(raw,['version','createdAt','records',...(raw.version>=2?['disclosures']:[]),...(raw.version>=3?['continuitySince','people','statements']:[])]);if(![1,2,3,4].includes(raw.version)||!finite(raw.createdAt)||raw.createdAt>(s.elapsed||0)||!Array.isArray(raw.records)||raw.records.length>EARTH_OBSERVER_LIMIT)fail();
  let previous=raw.createdAt;const seen=new Set();
  const records=raw.records.map(r=>{shape(r,['id','time','siteId','evidenceId','amount','relatedName']);
    if(!definition(r.id)||seen.has(r.id)||!finite(r.time)||r.time<previous||r.time>(s.elapsed||0)||!finite(r.amount)||r.amount>1e12||r.siteId!==null&&!EARTH_SITES[r.siteId])fail();
    if(typeof r.evidenceId!=='string'||r.evidenceId.length>120||typeof r.relatedName!=='string'||r.relatedName.length>500)fail();
    if(r.id==='planetary-frontier' ? r.siteId!==null || !EARTH_DOMAINS.some(d=>`domain:${d.id}`===r.evidenceId) : r.siteId===null)fail();
    seen.add(r.id);previous=r.time;return {...r};});
  const disclosures=raw.version===1?[]:raw.disclosures;
  if(!Array.isArray(disclosures)||disclosures.length>EARTH_DISCLOSURE_LIMIT)fail();
  const disclosed=new Set();let last=raw.createdAt;
  for(const r of disclosures){shape(r,['id','observerId','channelSiteId','siteId','capabilityId','count','sourceId','time']);
   if((raw.version<3?!recordedOriginAllowed(r.observerId,r.channelSiteId):!EARTH_OBSERVER_CHANNELS[r.observerId]||!EARTH_SITES[r.channelSiteId])||!EARTH_SITES[r.siteId]||!ORGANS.some(o=>o.id===r.capabilityId)||r.id!==`disclosure:${r.observerId}:${r.siteId}:${r.capabilityId}`||disclosed.has(r.id)||r.sourceId!==`installed:${r.siteId}:${r.capabilityId}`||!Number.isSafeInteger(r.count)||r.count<=0||r.count>1e9||!finite(r.time)||r.time<last||r.time>(s.elapsed||0))fail();
   disclosed.add(r.id);last=r.time;
  }
  if(raw.version<3)return {...createEarthObservers(s),createdAt:raw.createdAt,records,disclosures:disclosures.map(r=>({...r}))};
  if(!finite(raw.continuitySince)||raw.continuitySince<raw.createdAt||raw.continuitySince>(s.elapsed||0)||!Array.isArray(raw.people)||raw.people.length>EARTH_CAST_LIMIT||!Array.isArray(raw.statements)||raw.statements.length>EARTH_STATEMENT_LIMIT)fail();
  if(raw.version===3){if(raw.people.some(r=>Object.hasOwn(r,'cohort')))fail();raw={...raw,people:raw.people.map(r=>({...r,cohort:null}))};}
  const people=new Map(),statements=new Set(),clock=n=>finite(n)&&n>=raw.continuitySince&&n<=(s.elapsed||0),text=(x,max=500)=>typeof x==='string'&&x.length<=max;
  for(const r of raw.people){shape(r,['id','originId','siteId','formedAt','status','checkedAt','census','receiptCursor','journey','mindId','cohort','entries',...(Object.hasOwn(r,'unification')?['unification']:[])]);
   if(!EARTH_OBSERVER_CHANNELS[r.id]||people.has(r.id)||!recordedOriginAllowed(r.id,r.originId)||!EARTH_SITES[r.siteId]||!clock(r.formedAt)||!clock(r.checkedAt)||r.checkedAt<r.formedAt||!['corresponding','unlocated','unified'].includes(r.status)||!Number.isSafeInteger(r.census)||r.census<0||!Number.isSafeInteger(r.receiptCursor)||r.receiptCursor<0||r.receiptCursor>(s.lifeAccount?.receipts?.length||0)||r.mindId!==null||!Array.isArray(r.entries)||!r.entries.length||r.entries.length>5)fail();people.set(r.id,r);
   if((r.status==='unified')!==!!r.unification)fail();if(r.unification){shape(r.unification,['jobId','eventId','cohortId','time','mode','seat']);const u=r.unification;if(u.cohortId!==r.cohort?.id||u.seat!==r.cohort?.seat||!['forced','voluntary'].includes(u.mode)||!clock(u.time)||!passengerPortraitReceipt(s,{...u,siteId:r.siteId}))fail();}
   const j=r.journey&&(s.campaignResidents?.journeys||[]).find(j=>j.id===r.journey.id);
   if(r.journey!==null){shape(r.journey,['id','after','moved']);if(!j||j.sourceId!==r.originId||marineRequiresPassage(at(s,j.sourceId),at(s,j.targetId))||!(j.playerPaid+j.civicPaid>0)||!Number.isSafeInteger(r.journey.after)||r.journey.after<0||r.journey.after>=j.planned||!Number.isSafeInteger(r.journey.moved)||r.journey.moved<0||r.journey.moved>j.moved||![j.sourceId,j.targetId].includes(r.siteId))fail();}
   else if(!r.cohort&&r.siteId!==r.originId)fail();
   validateCohortLink(r,s,clock,shape,fail);
   let prior=r.formedAt;const events=new Set();
   for(const e of r.entries){shape(e,['kind','at','siteId','sourceSystem','sourceId','eventId','reason']);if(!['contact','departure','arrival','unlocated','unified'].includes(e.kind)||events.has(e.kind)||!clock(e.at)||e.at<prior||!EARTH_SITES[e.siteId]||!text(e.sourceSystem,80)||!text(e.sourceId,160)||!text(e.eventId,300)||!text(e.reason))fail();events.add(e.kind);prior=e.at;
    if(e.kind==='unified'&&(e.sourceSystem!=='unification'||e.sourceId!==r.unification?.jobId||e.eventId!==r.unification?.eventId||e.at!==r.unification?.time||e.siteId!==r.siteId))fail();
    if(e.kind==='contact'&&(e.at!==r.formedAt||e.siteId!==r.originId||!sourceAllowed(e.sourceSystem,e.sourceId,r.id)||e.eventId!==sourceKey(e.sourceSystem,e.sourceId,r.id)))fail();
    if(e.kind==='departure'&&(!j||j.startedAt>e.at||e.siteId!==j.sourceId||e.sourceSystem!=='residents'||e.sourceId!==j.id||e.eventId!=='named-place'))fail();
    if(e.kind==='arrival'&&(!j||!events.has('departure')||j.moved<=r.journey.after||e.siteId!==j.targetId||e.sourceSystem!=='residents'||e.sourceId!==j.id||e.eventId!=='arrival'))fail();
    if(e.kind==='unlocated'&&!(e.sourceSystem==='settlement'&&r.cohort?.id===e.sourceId&&r.cohort.uncertainAt===e.at&&e.eventId==='identity-uncertain')&&e.sourceSystem!=='address'&&!(s.lifeAccount?.receipts||[]).some(x=>x.sourceSystem===e.sourceSystem&&x.sourceId===e.sourceId&&x.eventId===e.eventId&&x.siteId===e.siteId&&x.people>0&&x.at>=r.formedAt&&x.at<=e.at))fail();
   }
   if(!events.has('contact')||!!r.journey!==events.has('departure')||(!r.cohort&&(r.siteId!==r.originId)!==events.has('arrival'))||(r.status==='unlocated')!==events.has('unlocated')||(r.status==='unified')!==events.has('unified'))fail();
  }
  const projected={...s,earthObservers:raw};for(const c of s.settlements?.cohorts||[])if(cohortPortraitReservationReason(projected,c.id))fail();for(const j of s.campaignResidents?.journeys||[])if(residentPortraitReservationReason(projected,j.id))fail();
  for(const r of raw.statements){shape(r,['id','observerId','sourceSystem','sourceId','sourceSiteId','channelSiteId','time']);const p=people.get(r.observerId);if(!p||!sourceAllowed(r.sourceSystem,r.sourceId,r.observerId)||r.id!==sourceKey(r.sourceSystem,r.sourceId,r.observerId)||statements.has(r.id)||!clock(r.time)||r.time<p.formedAt||!EARTH_SITES[r.sourceSiteId]||!EARTH_SITES[r.channelSiteId]||r.channelSiteId!==p.originId&&!p.cohort?.archive?.arrivals.some(e=>e.siteId===r.channelSiteId&&e.firstAt<=r.time)&&!p.cohort?.moves.some(e=>e.kind==='arrival'&&e.siteId===r.channelSiteId&&e.at<=r.time)&&!p.entries.some(e=>e.kind==='arrival'&&e.siteId===r.channelSiteId&&e.at<=r.time)||p.entries.some(e=>['unlocated','unified'].includes(e.kind)&&e.at<r.time))fail();statements.add(r.id);
   if(r.sourceSystem==='observation'&&!records.some(d=>d.id===r.sourceId&&d.time===r.time))fail();
   if(r.sourceSystem==='disclosure'&&!disclosures.some(d=>d.id===r.sourceId&&d.observerId===r.observerId&&d.time===r.time&&d.channelSiteId===r.channelSiteId&&d.siteId===r.sourceSiteId))fail();
  }
  for(const p of raw.people)if(!statements.has(p.entries[0].eventId))fail();
  for(const d of disclosures)if(!raw.statements.some(x=>x.sourceSystem==='disclosure'&&x.sourceId===d.id)&&(d.time>raw.continuitySince||!recordedOriginAllowed(d.observerId,d.channelSiteId)))fail();
  return {version:4,createdAt:raw.createdAt,records,disclosures:disclosures.map(r=>({...r})),continuitySince:raw.continuitySince,people:structuredClone(raw.people),statements:raw.statements.map(r=>({...r}))};
}

/** Final cross-owner check runs once the authored story owner has restored. */
export function earthObserversValidateStorySources(s,catalog) {
 return (s.earthObservers?.statements||[]).filter(r=>r.sourceSystem==='story').every(r=>{const d=catalog.find(d=>d.id===r.sourceId),record=[...(s.livingEarthStory?.arrivals||[]),...(s.livingEarthStory?.records||[])].find(x=>x.sceneId===r.sourceId);return d&&d.characterIds.includes(r.observerId)&&d.siteIds.includes(r.sourceSiteId)&&record&&record.siteId===r.sourceSiteId&&r.time<=(record.time??s.elapsed);});
}
