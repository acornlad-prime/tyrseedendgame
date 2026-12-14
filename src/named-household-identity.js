import {earthSiteForState} from './earth-setting.js';
import { planetaryNamedGarrison } from './planetary-metabolism.js';
import { PLANETARY_NAMED_SITE_THEATERS } from './planetary-theater-content.js';
import { passengerPortraitReceipt } from './passenger-portrait-identity.js';
/** Named portraits are subsets of the existing census, never extra residents. */
export const householdUnifiedMembers = h => (h?.unifications || []).flatMap(r => r.members);
export const householdIndependentMembers = h => ['elder','younger'].filter(m => !householdUnifiedMembers(h).includes(m) && !(h?.planetaryCapture?.memberIds || []).includes(m));
/** Legacy body loss cleared organism anatomy, not the separate human census.
 * Only an untouched, post-conquest original resident census can correct that
 * old label. Passenger losses, withdrawn populations and explicit outcomes do
 * not qualify; this never creates a person or restores military control. */
export function householdSurvivingCensusAfterBodyLoss(s,h){
 if(h?.status!=='lost'||h.cohortId||h.journey||h.planetaryCapture||h.unifications?.length||h.originId!==h.siteId)return false;
 const t=s.sites?.find(t=>t.id===h.siteId),r=s.planetaryTheaters?.namedSites?.[h.siteId],original=earthSiteForState(s,h.siteId)?.population;
 if(!t?.ruined||!r||r.contactAt<h.formedAt||r.populationWithdrawn||r.personEvents||!Number.isSafeInteger(original)||original<2||t.population<original)return false;
 if((s.hungerSwarm?.losses||[]).some(x=>x.siteId===h.siteId&&x.time>=h.formedAt&&x.population>0))return false;
 if((s.lifeAccount?.receipts||[]).some(x=>x.siteId===h.siteId&&x.at>=h.formedAt&&['destroyed','consumed','unified-living','captured-living'].includes(x.outcome)&&x.people>0))return false;
 return true;
}
export const nativeNamedHouseholdPopulation = (s,t) => (s.evolutionSociety?.households || []).filter(h => h.siteId === (t?.id || t) && (['home','divided'].includes(h.status)||householdSurvivingCensusAfterBodyLoss(s,h)) && !h.cohortId && !h.journey).reduce((n,h) => n + householdIndependentMembers(h).length,0);
export function namedHouseholdIdentityReceipt(s,h,r) {
 if(r.cohortId){const hs=(s.evolutionSociety?.households||[]).filter(x=>x.cohortId===r.cohortId),seat=h.cohortSeat??hs.findIndex(x=>x.id===h.id)*2;return h.cohortId===r.cohortId&&r.members.every(m=>passengerPortraitReceipt(s,{...r,seat:seat+(m==='younger'?1:0)}));}
 const e=(s.lifeAccount?.receipts||[]).find(e=>e.sourceSystem==='unification'&&e.sourceId===r.jobId&&e.eventId==='identity');
 const j=(s.hungerUnification?.jobs||[]).find(j=>j.id===r.jobId);
 const exact=Array.isArray(j?.sourceMembers)&&j.sourceMembers.length===r.members.length&&j.sourceMembers.every(m=>r.members.includes(m));
 return !!j && j.kind==='unify' && j.sourceHouseholdId===h.id && exact && j.siteId===h.siteId && j.coercive===(r.mode==='forced') && !!e && e.outcome==='unified-living' && e.siteId===h.siteId && e.at===r.time && e.people===r.members.length && e.coercive===(r.mode==='forced');
}
export function validateNamedHouseholdIdentity(s,h,{deferCrossOwnerValidation=false}={}) {
 if(!captureValid(s,h,{deferCrossOwnerValidation}))return false;
 if(!Object.hasOwn(h,'unifications'))return !['divided','unified'].includes(h.status);
 if(!Array.isArray(h.unifications)||!h.unifications.length||h.unifications.length>2||h.journey)return false;
 const members=new Set();let last=h.formedAt;
 for(const r of h.unifications){
  if(!r||Object.keys(r).sort().join()!==(r.cohortId?'capitalMoved,cohortId,eventId,jobId,members,mode,siteId,time':'capitalMoved,jobId,members,mode,time')||!Array.isArray(r.members)||!r.members.length||r.members.length>2||!['voluntary','forced'].includes(r.mode)||!Number.isFinite(r.time)||r.time<last||r.time>s.elapsed||!Number.isFinite(r.capitalMoved)||r.capitalMoved<0||!!r.cohortId!==!!h.cohortId||r.cohortId&&(r.cohortId!==h.cohortId||typeof r.eventId!=='string'||!s.sites.some(t=>t.id===r.siteId)||r.capitalMoved!==0)||!r.members.includes('elder')&&r.capitalMoved!==0||!deferCrossOwnerValidation&&!namedHouseholdIdentityReceipt(s,h,r))return false;
  for(const m of r.members){if(!['elder','younger'].includes(m)||members.has(m))return false;members.add(m);}last=r.time;
 }
 return h.planetaryCapture ? members.size<2 && h.unifications.every(r=>r.time<=h.planetaryCapture.capturedAt) : h.status===(members.size===2?'unified':'divided') || members.size===1&&['lost','unlocated'].includes(h.status);
}

/** A named household is not an extra population pool. This disposition releases
 * its exact existing census seats into the geographic owner's paid custody.
 * Capture is a whole selected household batch; processing may finish one member
 * at a time. Neither operation grants food, kills people or debits census here. */
const rows=x=>Array.isArray(x)?x:[];
const no=reason=>({ok:false,reason,message:reason});
const yes=extra=>({ok:true,reason:'',message:'',...extra});
const safeInt=n=>Number.isSafeInteger(n)&&n>=0;
const nativeMembers=['elder','younger'];
const siteAt=(s,id)=>rows(s.sites).find(t=>t.id===id);
const captureHistory=(s,h,text,referenceId)=>{const x=s.evolutionSociety;x.history.push({time:s.elapsed,kind:'whereabouts',subjectId:h.id,text,referenceId});x.history=x.history.slice(-160);};
const capturedDepartures=r=>Object.values(r?.flows?.captured||{}).reduce((n,v)=>n+v,0);
const exactKeys=(r,keys)=>r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).sort().join()===keys.split(' ').sort().join();
const householdCaptureStatus=c=>c.dispositions.length<c.memberIds.length?'captured':c.dispositions.every(d=>d.kind==='consume')?'consumed':c.dispositions.some(d=>d.kind==='incorporate')&&!c.dispositions.some(d=>d.kind==='evacuate')?'melded':c.dispositions.every(d=>['consume','kill'].includes(d.kind))?'lost':'unlocated';
export function namedHouseholdPlanetaryCaptureLocation(h){
 const c=h?.planetaryCapture;if(!c)return null;
 const remaining=c.memberIds.length-c.dispositions.length,status=householdCaptureStatus(c),consumed=c.dispositions.filter(d=>d.kind==='consume').length;
 return {status,siteId:h.siteId,reason:remaining?`${remaining} exact household member${remaining===1?' remains':'s remain'} alive in the named geographic custody pool. ${consumed} consumed; this identity archive is not an additional living pool.`:status==='consumed'?`All ${c.memberIds.length} captured household ${c.memberIds.length===1?'identity was':'identities were'} consumed through actual paid custody processing. Their retained words are history, not independent speakers; any previously unified member remains recorded separately.`:status==='melded'?'The exact retained members are living neural meld tissue without independent identity. Any consumed or killed members retain their separate native outcomes; this archive is not another living population.':status==='lost'?'Every captured household member has an exact native death disposition. Destruction and consumption remain distinct.':'The exact captured members left through native evacuation or release. Their real destination or displaced census owns the living count; this historical household is not another population pool.'};
}
export function namedHouseholdPlanetaryCaptureQuote(s,{householdId,siteId,memberIds}={}){
 const h=rows(s.evolutionSociety?.households).find(h=>h.id===householdId),t=siteAt(s,siteId),r=s.planetaryTheaters?.namedSites?.[siteId],theaterId=PLANETARY_NAMED_SITE_THEATERS[siteId];
 if(!h||h.siteId!==siteId||!(['home','divided'].includes(h.status)||householdSurvivingCensusAfterBodyLoss(s,h))||h.cohortId||h.journey||h.planetaryCapture||!validateNamedHouseholdIdentity(s,h))return no('Choose one exact independently resident native household, not transit, a passenger portrait, prior custody or an incorporated identity.');
 const remaining=householdIndependentMembers(h);
 if(!remaining.length||!Array.isArray(memberIds)||memberIds.length!==remaining.length||new Set(memberIds).size!==remaining.length||remaining.some(m=>!memberIds.includes(m)))return no('Select the exact whole remaining independent household membership as one paid capture batch; previously unified identities are excluded.');
 if(!t?.discovered||(t.act||1)>=5||!theaterId||!r?.controlled||r.theaterId!==theaterId||(r.controlOrigin!=='planetary'&&(!t.owned||t.ruined||!(t.health>0)||!['player',null,undefined].includes(t.owner)))||rows(s.campaign?.daughters).some(d=>['entrusted','independent'].includes(d.status)&&rows(d.holdings||[d.siteId]).includes(siteId)))return no('Establish actual control of this living named Earth site before capturing its resident household.');
 const g=planetaryNamedGarrison(s,siteId);if(!g.arrived||!g.supplied||g.theaterId!==theaterId)return no('The exact named site needs its arrived, supplied paid planetary garrison.');
 if(!Number.isSafeInteger(t.population)||t.population<nativeNamedHouseholdPopulation(s,t))return no('The real local census does not support its protected household identities.');
 if(rows(s.hungerMinds?.people).some(r=>r.householdId===h.id&&!['lost','unified'].includes(r.status))||rows(s.hungerMinds?.jobs).some(j=>j.status==='building'&&rows(s.hungerMinds?.people).some(r=>r.id===j.personId&&r.householdId===h.id)))return no('Resolve the existing living-incorporation support first. This capture cannot take an incorporated person.');
 if(rows(s.hungerUnification?.jobs).some(j=>j.sourceHouseholdId===h.id&&j.status==='building'))return no('Finish or cancel the household’s existing exact identity commitment before capture.');
 if(rows(s.regionalTransport?.orders).some(o=>o.fromId===`site:${siteId}`&&o.loading)||rows(s.lifeRhythm?.orders).some(o=>o.enabled&&o.kind==='evacuation'&&o.siteId===siteId&&!rows(o.cohortIds).length))return no('Resolve the current local departure reservation before capturing the household.');
 return yes({householdId,siteId,theaterId,memberIds:[...remaining],people:remaining.length});
}
export function namedHouseholdPlanetaryCaptureCommit(s,p={}){
 const q=namedHouseholdPlanetaryCaptureQuote(s,p);if(!q.ok)return q;
 const r=s.planetaryTheaters.namedSites[p.siteId],range=rows(s.lifeAccount?.sourceRanges).find(a=>a.sourceSystem==='planetary-named'&&a.sourceId===`${p.siteId}.capture`),end=p.captureTotal,start=end-q.people;
 if(!safeInt(end)||start<0||!range||range.outcome!=='captured-living'||range.people!==end||range.lastPeople!==q.people||range.lastAt!==s.elapsed||r.outcomes.capture!==end||r.captureTotal!==end||r.captured<q.people||r.flows.population.capture<q.people)return no('Record the exact whole-household geographic capture before archiving these identities.');
 const captures=rows(s.evolutionSociety.households).filter(h=>h.planetaryCapture?.siteId===p.siteId).map(h=>h.planetaryCapture);
 if(captures.some(c=>c.captureStart<end&&c.captureEnd>start))return no('These exact geographic custody positions already belong to another household disposition.');
 const other=sumCaptureClaims(s,p.siteId),claimed=captures.reduce((n,c)=>n+c.memberIds.length,0);
 if(other+claimed+q.people>r.flows.population.capture)return no('Passenger and household dispositions exceed the one actual geographic capture.');
 const h=s.evolutionSociety.households.find(h=>h.id===p.householdId);
 h.planetaryCapture={siteId:p.siteId,theaterId:q.theaterId,memberIds:[...q.memberIds],capturedAt:s.elapsed,captureStart:start,captureEnd:end,dispositions:[]};h.status='captured';h.last=null;
 captureHistory(s,h,'The exact remaining independent household members entered living geographic custody after a paid hostile roundup. Capture itself killed nobody and yielded no food; all previous identity history remains.',`capture-${end}`);
 return yes({householdId:h.id,siteId:p.siteId,people:q.people,captureStart:start,captureEnd:end});
}
function sumCaptureClaims(s,siteId){return rows(s.settlements?.planetaryCaptures).filter(c=>c.siteId===siteId).reduce((n,c)=>n+c.count,0)+(s.regionalTransport?.planetaryCaptures?.[`site:${siteId}`]?.count||0);}
/** Called on the atomic geographic candidate after its source receipt. The FIFO
 * cursor is ALL captured departures, not a consume-only total, so prior deaths
 * and releases cannot shift a named person into another person's outcome. */
export function namedHouseholdPlanetaryCustodyOutcome(s,{siteId,kind,source='captured',count,targetSiteId=null}={}){
 if(source!=='captured'||!rows(s.evolutionSociety?.households).some(h=>h.planetaryCapture?.siteId===siteId))return yes({people:0,households:[]});
 const r=s.planetaryTheaters?.namedSites?.[siteId],end=capturedDepartures(r),start=end-count;
 if(!r||!['consume','kill','evacuate','incorporate'].includes(kind)||!safeInt(count)||!count||!safeInt(end)||start<0)return no('Choose an exact current native captured-person departure.');
 const range=rows(s.lifeAccount?.sourceRanges).find(a=>a.sourceSystem==='planetary-named'&&a.sourceId===`${siteId}.${kind}`),cursor=r.outcomes[kind];
 if(!range||range.people!==cursor||range.lastAt!==s.elapsed||range.lastPeople!==count||range.outcome!==({consume:'consumed',kill:'destroyed',evacuate:'evacuated',incorporate:'unified-living'})[kind]||kind!=='evacuate'&&targetSiteId!==null||kind==='evacuate'&&targetSiteId!==null&&!siteAt(s,targetSiteId))return no('The household custody outcome needs the exact current geographic source receipt.');
 const affected=[];
 for(const h of rows(s.evolutionSociety?.households)){
  const c=h.planetaryCapture;if(c?.siteId!==siteId)continue;
  const slots=c.memberIds.map((memberId,index)=>({memberId,position:c.captureStart+index+1})).filter(x=>x.position>start&&x.position<=end);
  if(slots.some(x=>c.dispositions.some(d=>d.memberId===x.memberId)))return no('An exact household custody member already has a terminal disposition.');
  if(slots.length)affected.push({h,c,slots});
 }
 for(const {h,c,slots}of affected){for(const x of slots)c.dispositions.push({memberId:x.memberId,kind,at:s.elapsed,exitCursor:x.position,sourceCursor:cursor,eventId:`${kind}-${cursor}`,targetSiteId});h.status=householdCaptureStatus(c);h.last=null;captureHistory(s,h,`${slots.map(x=>x.memberId).join(' and ')}: ${kind==='consume'?'consumed through actual native processing':kind==='kill'?'killed without food credit':kind==='incorporate'?'retained as living neural meld tissue with independent identity dissolved, without food credit':`evacuated into the actual ${targetSiteId||'displaced'} census`}. The geographic source receipt owns this outcome; no person is counted again.`,`${kind}-${cursor}`);}
 return yes({people:affected.reduce((n,a)=>n+a.slots.length,0),households:affected.map(a=>a.h.id)});
}
function captureValid(s,h,{deferCrossOwnerValidation=false}={}){
 const c=h.planetaryCapture;if(!c)return !['captured','consumed','melded'].includes(h.status);
 if(!exactKeys(c,'siteId theaterId memberIds capturedAt captureStart captureEnd dispositions')||h.cohortId||h.journey||c.siteId!==h.siteId||PLANETARY_NAMED_SITE_THEATERS[c.siteId]!==c.theaterId||!Array.isArray(c.memberIds)||!c.memberIds.length||JSON.stringify(c.memberIds)!==JSON.stringify(nativeMembers.filter(m=>!householdUnifiedMembers(h).includes(m)))||!Number.isFinite(c.capturedAt)||c.capturedAt<h.formedAt||c.capturedAt>s.elapsed||!safeInt(c.captureStart)||!safeInt(c.captureEnd)||c.captureEnd-c.captureStart!==c.memberIds.length||!Array.isArray(c.dispositions)||c.dispositions.length>c.memberIds.length||h.status!==householdCaptureStatus(c))return false;
 const seen=new Set();let last=c.capturedAt;
 for(const d of c.dispositions){if(!exactKeys(d,'memberId kind at exitCursor sourceCursor eventId targetSiteId')||!c.memberIds.includes(d.memberId)||seen.has(d.memberId)||!['consume','kill','evacuate','incorporate'].includes(d.kind)||!Number.isFinite(d.at)||d.at<last||d.at>s.elapsed||d.exitCursor!==c.captureStart+c.memberIds.indexOf(d.memberId)+1||!safeInt(d.sourceCursor)||d.sourceCursor<1||d.eventId!==`${d.kind}-${d.sourceCursor}`||d.kind!=='evacuate'&&d.targetSiteId!==null||d.targetSiteId!==null&&!siteAt(s,d.targetSiteId))return false;seen.add(d.memberId);last=d.at;}
 if(deferCrossOwnerValidation)return true;
 const r=s.planetaryTheaters?.namedSites?.[c.siteId],range=rows(s.lifeAccount?.sourceRanges).find(a=>a.sourceSystem==='planetary-named'&&a.sourceId===`${c.siteId}.capture`);
 if(!r||!range||range.outcome!=='captured-living'||c.captureEnd>r.captureTotal||c.captureEnd>range.people||c.capturedAt<range.firstAt||c.capturedAt>range.lastAt)return false;
 const exited=capturedDepartures(r);
 for(const [i,memberId]of c.memberIds.entries()){const position=c.captureStart+i+1,d=c.dispositions.find(x=>x.memberId===memberId);if((position<=exited)!==!!d)return false;if(d){const proof=rows(s.lifeAccount?.sourceRanges).find(a=>a.sourceSystem==='planetary-named'&&a.sourceId===`${c.siteId}.${d.kind}`);if(!proof||proof.outcome!==({consume:'consumed',kill:'destroyed',evacuate:'evacuated',incorporate:'unified-living'})[d.kind]||d.sourceCursor>proof.people||d.sourceCursor>r.outcomes[d.kind]||d.at<proof.firstAt||d.at>proof.lastAt)return false;}}
 return true;
}
export function validateNamedHouseholdPlanetaryCaptures(s){
 const bySite=new Map();
 for(const h of rows(s.evolutionSociety?.households)){if(!validateNamedHouseholdIdentity(s,h))throw Error('Named household custody lacks its exact native geographic disposition.');const c=h.planetaryCapture;if(c){const rs=bySite.get(c.siteId)||[];rs.push(c);bySite.set(c.siteId,rs);}}
 for(const [siteId,cs]of bySite){const sorted=cs.sort((a,b)=>a.captureStart-b.captureStart),r=s.planetaryTheaters.namedSites[siteId];for(let i=1;i<sorted.length;i++)if(sorted[i].captureStart<sorted[i-1].captureEnd)throw Error('Named household custody intervals overlap.');const claimed=cs.reduce((n,c)=>n+c.memberIds.length,0),remaining=cs.reduce((n,c)=>n+c.memberIds.length-c.dispositions.length,0);if(claimed+sumCaptureClaims(s,siteId)>r.flows.population.capture||remaining>r.captured)throw Error('Named household custody exceeds its actual geographic owner.');}
 return true;
}
