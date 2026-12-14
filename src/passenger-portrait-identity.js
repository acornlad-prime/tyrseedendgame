/** Passenger identity positions remain historical. Conversion consumes a pinned
 * prefix of the original manifest, not an arbitrary named survivor. */
export const cohortIdentityDisposed = c => (c?.unificationDispositions||[]).reduce((n,d)=>n+d.count,0);
export const cohortIdentityCountMatches = (c,original) => !!c && c.count+cohortIdentityDisposed(c)===original;
const sameRef=(a,b)=>a?.sourceSystem===b?.sourceSystem&&a?.sourceId===b?.sourceId&&a?.eventId===b?.eventId;
export function cohortIdentityDisposition(c,ref){let after=0;for(const d of c?.unificationDispositions||[]){if(sameRef(d.receiptRef,ref))return {...d,after};after+=d.count;}return null;}
export function cohortIdentityKnownOther(c,seat,receipt){const d=cohortIdentityDisposition(c,receipt);return !!d&&(seat<d.after||seat>=d.after+d.count);}
const homes=(s,id)=>(s.evolutionSociety?.households||[]).filter(h=>h.cohortId===id);
export function cohortIdentityPortraits(s,id){return [...homes(s,id).flatMap((h,i)=>['elder','younger'].map((member,n)=>({kind:'household',id:h.id,member,seat:(h.cohortSeat??i*2)+n}))),...(s.earthObservers?.people||[]).filter(r=>r.cohort?.id===id).map(r=>({kind:'observer',id:r.id,seat:r.cohort.seat}))];}
export function cohortPortraitUnificationQuote(s,p={}){
 const bad=reason=>({ok:false,reason,message:reason}),c=(s.settlements?.cohorts||[]).find(c=>c.id===p.cohortId);
 if(!c||c.location!=='site'||c.siteId!==p.siteId||!Number.isSafeInteger(p.count)||p.count<1||p.count>c.count)return bad('Choose an exact landed passenger source.');
 const offset=cohortIdentityDisposed(c),selected=cohortIdentityPortraits(s,c.id).filter(r=>r.seat>=offset&&r.seat<offset+p.count);
 if(new Set(selected.map(x=>x.seat)).size!==selected.length)return bad('Named passenger identities overlap in the original manifest.');
 for(const x of selected){
  if(x.kind==='household'){const h=homes(s,c.id).find(h=>h.id===x.id);if(!['home','divided'].includes(h.status)||h.siteId!==c.siteId||h.journey||(h.unifications||[]).some(u=>u.members.includes(x.member)))return bad('The selected passenger household identity is not independently located.');}
  else {const r=s.earthObservers.people.find(r=>r.id===x.id);if(r.status!=='corresponding'||r.siteId!==c.siteId||r.cohort.uncertainAt!==null||!cohortIdentityCountMatches(c,r.cohort.count)||(s.lifeAccount?.receipts||[]).slice(r.receiptCursor).some(e=>e.siteId===c.siteId&&e.people>0&&e.at>=Math.max(r.checkedAt,c.settledAt)&&!sameRef(e,p.receiptRef)&&!cohortIdentityKnownOther(c,r.cohort.seat,e)))return bad('The selected named passenger’s whereabouts are unconfirmed. An archive cannot supply a living identity.');}
 }
 return {ok:true,reason:'',message:'',siteId:c.siteId,count:p.count,offset,portraits:selected};
}
export function cohortPortraitUnificationCommit(s,p={}){
 const q=cohortPortraitUnificationQuote(s,p);if(!q.ok)return q;if(!q.portraits.length)return {ok:true,count:p.count,capitalMoved:0,portraits:[]};
 const ref=p.receiptRef,e=(s.lifeAccount?.receipts||[]).find(e=>sameRef(e,ref)),j=(s.hungerUnification?.jobs||[]).find(j=>j.id===ref?.sourceId);
 if(!e||ref.sourceSystem!=='unification'||e.outcome!=='unified-living'||e.siteId!==p.siteId||e.people!==p.count||e.at!==s.elapsed||!j||j.kind!=='unify'||j.sourceCohortId!==p.cohortId||j.siteId!==p.siteId||j.coercive!==e.coercive||j.sourceCohortOffset+j.processed!==q.offset)return {ok:false,reason:'An exact pinned passenger identity receipt is required.',message:'An exact pinned passenger identity receipt is required.'};
 if(!j.coercive&&!((s.hungerUnification?.decisions||[]).some(d=>d.id===j.decisionId&&d.jobId===j.id&&d.sourceCohortId===p.cohortId&&d.siteId===p.siteId&&d.sourceCohortOffset===j.sourceCohortOffset&&d.count===j.count)))return {ok:false,reason:'The exact passenger identity decision is missing.',message:'The exact passenger identity decision is missing.'};
 const mode=e.coercive?'forced':'voluntary';
 for(const h of homes(s,p.cohortId)){const members=q.portraits.filter(x=>x.kind==='household'&&x.id===h.id).map(x=>x.member);if(!members.length)continue;(h.unifications??=[]).push({jobId:j.id,eventId:ref.eventId,cohortId:p.cohortId,siteId:p.siteId,members,mode,time:s.elapsed,capitalMoved:0});h.status=h.unifications.flatMap(u=>u.members).length===2?'unified':'divided';h.last=null;}
 for(const x of q.portraits.filter(x=>x.kind==='observer')){const r=s.earthObservers.people.find(r=>r.id===x.id);r.status='unified';r.unification={jobId:j.id,eventId:ref.eventId,cohortId:p.cohortId,time:s.elapsed,mode,seat:x.seat};r.entries.push({kind:'unified',at:s.elapsed,siteId:p.siteId,sourceSystem:'unification',sourceId:j.id,eventId:ref.eventId,reason:'Independent identity ended in living unification. Earlier correspondence remains historical testimony, not a surviving speaker.'});}
 return {ok:true,count:p.count,capitalMoved:0,portraits:q.portraits};
}
export function passengerPortraitReceipt(s,{cohortId,jobId,eventId,time,mode,seat,siteId}){
 const c=(s.settlements?.cohorts||[]).find(c=>c.id===cohortId),d=cohortIdentityDisposition(c,{sourceSystem:'unification',sourceId:jobId,eventId}),j=(s.hungerUnification?.jobs||[]).find(j=>j.id===jobId),e=(s.lifeAccount?.receipts||[]).find(e=>e.sourceSystem==='unification'&&e.sourceId===jobId&&e.eventId===eventId);
 return !!d&&!!j&&j.sourceCohortId===cohortId&&j.kind==='unify'&&j.siteId===siteId&&d.siteId===siteId&&d.at===time&&seat>=d.after&&seat<d.after+d.count&&!!e&&e.outcome==='unified-living'&&e.people===d.count&&e.at===time&&e.siteId===siteId&&e.coercive===(mode==='forced')&&j.coercive===e.coercive;
}
/** Reverse links prevent deleting an archive to resurrect a consumed portrait. */
export function validatePassengerPortraitArchives(s){
 for(const c of s.settlements?.cohorts||[]){let after=0;for(const d of c.unificationDispositions||[]){for(const x of cohortIdentityPortraits(s,c.id).filter(x=>x.seat>=after&&x.seat<after+d.count)){
  const matched=x.kind==='household'?(homes(s,c.id).find(h=>h.id===x.id)?.unifications||[]).some(u=>u.cohortId===c.id&&u.jobId===d.receiptRef.sourceId&&u.eventId===d.receiptRef.eventId&&u.members.includes(x.member)):(s.earthObservers?.people||[]).some(r=>r.id===x.id&&r.status==='unified'&&r.unification?.jobId===d.receiptRef.sourceId&&r.unification?.eventId===d.receiptRef.eventId);
  if(!matched)throw Error('A consumed named passenger lacks its irreversible identity archive.');
 }after+=d.count;}}
 return true;
}
