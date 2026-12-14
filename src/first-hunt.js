import {distributedBodyOperatingCount} from './distributed-body.js';
import {LOCAL_PATCHES} from './local-habitat.js';
/** Local evidence and paid preparation extend first contact. They never own
 * population, food receipts or a second human-response clock. */
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const site=s=>s.sites.find(t=>t.id===s.firstContact?.siteId);
const count=(s,id)=>distributedBodyOperatingCount(s,s.firstContact.siteId,id);
const noticed=s=>s.actors.directorate.knownSites.includes(s.firstContact.siteId);
const notes=(api,s,text,type='story')=>api.note?.(s,text,type);
export function createFirstHunt(){return {version:1,evidence:{feeding:0,residue:0,missing:0,witness:0},locationEvidence:{},observed:false,returnSeconds:0,preparation:null,method:null,decoy:false,spentKg:0,actions:[]};}
const selectedEvidenceId=s=>s.localHabitat?.selectedId||'sediment';
function syncPhysicalEvidence(h){for(const k of ['feeding','residue'])h.evidence[k]=clamp(Object.values(h.locationEvidence).reduce((n,r)=>n+r[k],0),0,20);}
function evidenceAt(s,id=selectedEvidenceId(s)){
 const h=s.firstContact.hunt;
 // Lazily attribute old aggregate evidence to its then-current outlet. Old
 // untouched saves retain their exact prior schema until physical activity.
 if(!h.locationEvidence)h.locationEvidence={[selectedEvidenceId(s)]:{feeding:h.evidence.feeding,residue:h.evidence.residue}};
 return h.locationEvidence[id]??=( {feeding:0,residue:0} );
}
const definitions={
 observe:{label:'Study the visitor’s route',costKg:0,duration:20,description:'Listening tissue follows footsteps for 20 seconds; nobody is harmed. A later concealed restraint still needs one operating feeding tendril, 6 kg from this body and 25 more seconds: 45 seconds total before contact.'},
 ambush:{label:'Prepare a concealed restraint',costKg:6,duration:25,description:'Commit 6 kg to a one-use restraint at the observed narrow passage. Needs one feeding tendril and 25 seconds.'},
 direct:{label:'Brace both feeding tendrils',costKg:10,duration:30,description:'Commit 10 kg and 30 seconds to a direct strike. Needs two feeding tendrils, not an observation. Leaves a stronger trail.'},
 purge:{label:'Bury the feeding residue',costKg:3,duration:0,description:'Spend 3 kg on sealing material. Remove 8 residue and 4 feeding-trail strength here. A missing person or witness is not erased.'},
 decoy:{label:'Lay a false feeding trail',costKg:5,duration:0,description:'Spend 5 kg once to divert an unlocated search for 60 additional seconds. Its original supplies remain spent.'},
};
export function firstHuntReason(s,id,nodeId=selectedEvidenceId(s)){
 const c=s.firstContact,h=c?.hunt,t=site(s),d=definitions[id];
 if(c?.version!==2||!h||!d)return 'This action is unavailable in this life.';
 if(!t?.owned||t.ruined||!(t.health>0))return 'The body at the trail must still be alive.';
 if(!['quiet','approach','contact','report','search'].includes(c.phase))return 'This first encounter has concluded.';
 if(['observe','ambush','direct'].includes(id)){
  if(!['quiet','approach'].includes(c.phase))return 'Prepare before the visitor reaches your roots. You can still let this visitor leave.';
  if(h.preparation)return 'Finish the committed preparation first.';
  if(h.method)return 'A strike is already prepared; food committed to it cannot be recovered.';
  if(id==='observe'&&h.observed)return 'This route is already understood.';
  if(id==='observe'&&count(s,'senses')<1)return 'Grow listening tissue to distinguish the visitor’s route.';
  if(id==='ambush'&&!h.observed)return 'Study the route before preparing its narrow passage.';
  if(id==='ambush'&&count(s,'feeder')<1)return 'Grow one feeding tendril to operate the restraint.';
  if(id==='direct'&&count(s,'feeder')<2)return 'A direct strike needs two operating feeding tendrils.';
 }
 if(id==='purge'){const e=h.locationEvidence?.[nodeId]||(!h.locationEvidence?h.evidence:null);if(!LOCAL_PATCHES.some(p=>p.id===nodeId)||!e||e.feeding<=0&&e.residue<=0)return 'There is no physical evidence at this selected outlet to bury.';}
 if(id==='decoy'&&(c.phase!=='search'||noticed(s)))return 'A false trail can divert only an active search that has not located this body.';
 if(id==='decoy'&&h.decoy)return 'This search has already followed your false trail.';
 if((t.biomass||0)+1e-9<d.costKg)return `Store ${d.costKg} kg at this body first.`;
 return '';
}
export function firstHuntAction(s,action,p={},api={}){
 if(action!=='life-contact-action')return null;
 const id=p.id,nodeId=p.nodeId||selectedEvidenceId(s),reason=firstHuntReason(s,id,nodeId);if(reason)return {ok:false,message:reason};
 const c=s.firstContact,h=c.hunt,t=site(s),d=definitions[id];
 t.biomass-=d.costKg;s.stats.spent+=d.costKg;s.biomass=Math.max(0,(s.biomass||0)-d.costKg);h.spentKg+=d.costKg;
 h.actions.push({id,at:s.elapsed,costKg:d.costKg});
 if(d.duration){h.preparation={id,startedAt:s.elapsed,remaining:d.duration};notes(api,s,`${d.label}: ${d.costKg} kg committed; ${d.duration} seconds of preparation. This does not capture or kill anyone.`);}
 if(id==='purge'){const e=evidenceAt(s,nodeId);e.residue=Math.max(0,e.residue-8);e.feeding=Math.max(0,e.feeding-4);syncPhysicalEvidence(h);notes(api,s,`Sealing tissue buries residue at ${LOCAL_PATCHES.find(p=>p.id===nodeId).name}. Other outlets, human reports and missing-person records remain.`);}
 if(id==='decoy'){h.decoy=true;s.actors.directorate.investigation+=60;notes(api,s,'The search follows the false branch. You bought 60 seconds, not the disappearance of the missing person.');}
 return {ok:true,message:d.duration?'Preparation committed.':'Local evidence changed.'};
}
export function tickFirstHunt(s,dt,api={}){
 const c=s.firstContact,h=c?.hunt;if(c?.version!==2||!h)return;
 h.returnSeconds=Math.max(0,h.returnSeconds-dt);
 const p=h.preparation;
 if(p){
  const t=site(s),functional=t?.owned&&!t.ruined&&t.health>0&&(p.id==='observe'?count(s,'senses')>0:count(s,'feeder')>=(p.id==='direct'?2:1));
  if(functional)p.remaining=Math.max(0,p.remaining-dt);
  if(p.remaining===0){if(p.id==='observe')h.observed=true;else h.method=p.id;h.preparation=null;notes(api,s,p.id==='observe'?'The lone visitor follows a narrow passage, then checks back with the station. You can prepare an ambush there.':`${p.id==='ambush'?'The concealed restraint':'The braced feeding tendrils'} is ready. The visitor remains alive until you commit to attack.`);}
 }
 if(s.stance==='conceal'&&!noticed(s)){if(h.locationEvidence){for(const e of Object.values(h.locationEvidence))e.feeding=Math.max(0,e.feeding-dt*.06);syncPhysicalEvidence(h);}else h.evidence.feeding=Math.max(0,h.evidence.feeding-dt*.06);}
}
// A trace rate of 0.04 is the ordinary exposed-film reference. Shelter,
// insulation and heat change physical evidence even at equal food intake.
export const firstHuntTraceStrength=traceRate=>clamp(traceRate/.04,0,3);
export function firstHuntTrace(s,{dt,harvest,traceRate,sources}){
 const h=s.firstContact?.hunt;if(!h||!(traceRate>0))return;
 const sourceRows=Array.isArray(sources)?sources:[{id:selectedEvidenceId(s),extractionKgPerSecond:harvest,traceRate}];
 for(const source of sourceRows){
  if(!LOCAL_PATCHES.some(p=>p.id===source.id)||!(source.extractionKgPerSecond>0)||!(source.traceRate>0))continue;
  const e=evidenceAt(s,source.id),strength=firstHuntTraceStrength(source.traceRate),intake=source.extractionKgPerSecond;
  e.feeding=clamp(e.feeding+dt*Math.min(.16,intake*.03)*strength,0,20);
  e.residue=clamp(e.residue+dt*Math.min(.05,intake*.008)*strength,0,20);
 }
 if(h.locationEvidence)syncPhysicalEvidence(h);
}
export function firstContactAttackReason(s){
 const c=s.firstContact;if(c?.version!==2)return '';
 const h=c.hunt;if(c.phase!=='contact')return 'The visitor has not reached the prepared site.';
 if(!h.method)return 'You have not prepared a restraint or direct strike. Let this visitor leave, then prepare before their next approach.';
 if(count(s,'feeder')<(h.method==='direct'?2:1))return 'The prepared strike lacks its operating feeding tendrils.';
 if(!site(s)?.owned||site(s).ruined||!(site(s).health>0))return 'The prepared body no longer survives.';
 return '';
}
export const firstContactAttackReady=s=>!firstContactAttackReason(s);
export function firstHuntOutcome(s,id){const h=s.firstContact?.hunt;if(!h)return;if(id==='attack'){h.evidence.missing=1;const e=evidenceAt(s);e.residue=clamp(e.residue+(h.method==='direct'?12:5),0,20);syncPhysicalEvidence(h);}if(id==='capture'){h.evidence.missing=1;const e=evidenceAt(s);e.residue=clamp(e.residue+2,0,20);syncPhysicalEvidence(h);}if(id==='display')h.evidence.witness=1;}
export function firstHuntEscaped(s,traceRate){const h=s.firstContact.hunt;return !noticed(s)&&h.evidence.witness===0&&h.evidence.feeding<=2&&h.evidence.residue<=2&&traceRate<=0;}
export function firstHuntView(s){
 const c=s.firstContact,h=c?.hunt;if(!h)return {};
 const names={feeding:'Disturbed feeding trail',residue:'Organic residue at the outlet',missing:'Missing visitor',witness:'Witnessed body location'};
 return {locationEvidence:Object.entries(h.locationEvidence||{}).map(([id,e])=>({id,name:LOCAL_PATCHES.find(p=>p.id===id)?.name||id,...e,purgeReason:firstHuntReason(s,'purge',id)})),evidence:Object.entries(h.evidence).map(([id,amount])=>({id,label:names[id],amount,discovered:id==='witness'?amount>0:id==='missing'?c.phase!=='report'&&amount>0:['search','located'].includes(c.phase),detail:id==='missing'?'A missing-person record persists even if the search loses your trail.':id==='witness'?'A witness knows the location. Concealment cannot erase it.':'Local physical evidence can be reduced before investigators identify the body.'})),actions:Object.entries(definitions).map(([id,d])=>({id,...d,reason:firstHuntReason(s,id)})),preparation:h.preparation?{kind:h.preparation.id,status:'preparing',remaining:h.preparation.remaining}:h.method?{kind:h.method,status:'ready',remaining:0}:null,returnSeconds:h.returnSeconds,observed:h.observed,huntReady:!firstContactAttackReason(s),huntReason:firstContactAttackReason(s),evidenceGoal:'Reduce both the local feeding trail and residue to 2 or less while shedding traces. Missing-person records remain.',spentKg:h.spentKg};
}
export function restoreFirstHunt(raw,s,c){
 const fail=()=>{throw Error('The first hunt preparation and evidence do not reconcile.');};
 const keys=Object.keys(createFirstHunt()).filter(k=>k!=='locationEvidence'||Object.hasOwn(raw||{},k)).sort().join();
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).sort().join()!==keys||raw.version!==1||typeof raw.observed!=='boolean'||typeof raw.decoy!=='boolean'||!Number.isFinite(raw.returnSeconds)||raw.returnSeconds<0||raw.returnSeconds>90||![null,'ambush','direct'].includes(raw.method)||!Number.isFinite(raw.spentKg)||raw.spentKg<0)fail();
 if(!raw.evidence||Object.keys(raw.evidence).sort().join()!=='feeding,missing,residue,witness')fail();
 for(const [k,v]of Object.entries(raw.evidence))if(!Number.isFinite(v)||v<0||v>(['missing','witness'].includes(k)?1:20)||(['missing','witness'].includes(k)&&!Number.isInteger(v)))fail();
 if(Object.hasOwn(raw,'locationEvidence')){if(!raw.locationEvidence||typeof raw.locationEvidence!=='object'||Array.isArray(raw.locationEvidence))fail();for(const [id,e]of Object.entries(raw.locationEvidence)){if(!LOCAL_PATCHES.some(p=>p.id===id)||!e||Object.keys(e).sort().join()!=='feeding,residue'||Object.values(e).some(v=>!Number.isFinite(v)||v<0||v>20))fail();}for(const k of ['feeding','residue'])if(Math.abs(raw.evidence[k]-clamp(Object.values(raw.locationEvidence).reduce((n,e)=>n+e[k],0),0,20))>1e-8)fail();}
 if(!Array.isArray(raw.actions))fail();let paid=0,last=c.startedAt;const counts={};
 for(const a of raw.actions){if(!a||Object.keys(a).sort().join()!=='at,costKg,id'||!definitions[a.id]||!Number.isFinite(a.at)||a.at<last||a.at>s.elapsed||a.costKg!==definitions[a.id].costKg)fail();last=a.at;paid+=a.costKg;counts[a.id]=(counts[a.id]||0)+1;}
 if(Math.abs(paid-raw.spentKg)>1e-8||paid>(s.stats?.spent||0)+1e-8||(counts.observe||0)>1||(counts.ambush||0)+(counts.direct||0)>1||(counts.decoy||0)>1||raw.decoy!==!!counts.decoy)fail();
 if(raw.observed&&!counts.observe||raw.method&&!counts[raw.method]||raw.method==='ambush'&&!raw.observed)fail();
 if(raw.method){const committed=raw.actions.find(a=>a.id===raw.method);if(committed.at+definitions[raw.method].duration>s.elapsed+1e-8)fail();}
 const p=raw.preparation;if(p!==null){if(!p||Object.keys(p).sort().join()!=='id,remaining,startedAt'||!['observe','ambush','direct'].includes(p.id)||!Number.isFinite(p.startedAt)||p.startedAt<c.startedAt||p.startedAt>s.elapsed||!Number.isFinite(p.remaining)||p.remaining<=0||p.remaining>definitions[p.id].duration||raw.method||!raw.actions.some(a=>a.id===p.id&&a.at===p.startedAt)||p.remaining+1e-8<definitions[p.id].duration-(s.elapsed-p.startedAt))fail();}
 if(raw.evidence.missing!==(['attack','capture'].includes(c.choice)?1:0)||raw.evidence.witness!==(c.choice==='display'?1:0))fail();
 if(['attack','capture'].includes(c.choice)&&!raw.method)fail();
 return structuredClone(raw);
}

/** Explicit local disposal creates evidence even with global exposure at zero.
 * The caller owns disposal and material accounting; this only records its trail. */
export function firstHuntLocalEvidence(s,{kind,nodeId,kg=0},api={}){
 const c=s.firstContact,h=c?.hunt,local=s.localHabitat;
 if(c?.version!==2||!h||local?.siteId!==c.siteId||!['flush','sever','reclaim'].includes(kind)||!Number.isFinite(kg)||kg<0)return false;
 const patch=LOCAL_PATCHES.find(p=>p.id===nodeId);if(!patch)return false;
 const strength=kind==='flush'?Math.min(8,1+kg*.25):Math.min(8,2+kg*.15);
 const e=evidenceAt(s,nodeId);e.residue=clamp(e.residue+strength,0,20);syncPhysicalEvidence(h);
 const text=kind==='flush'?`${patch.name}: flushed waste leaves a downstream chemical trail (+${strength.toFixed(1)} local residue).`:`${patch.name}: ${kind==='reclaim'?'reclaiming':'severing'} the branch leaves detached tissue (+${strength.toFixed(1)} local residue).`;
 notes(api,s,`${text} Concealment does not erase this evidence; bury residue before investigators arrive.`,'warning');
 return true;
}
export function firstHuntThreatenedBranch(s){
 const h=s.localHabitat;if(!h?.started||h.siteId!==s.firstContact?.siteId||!Array.isArray(h.nodes))return null;
 const living=id=>{const n=h.nodes.find(n=>n.id===id),d=LOCAL_PATCHES.find(p=>p.id===id);return !!(n?.known&&n.connected&&n.health>0&&d&&(!(n.rerouted?'sediment':d.parent)||living(n.rerouted?'sediment':d.parent)));};
 const evidence=s.firstContact?.hunt?.locationEvidence;
 const strength=id=>evidence?(evidence[id]?.feeding||0)+(evidence[id]?.residue||0):LOCAL_PATCHES.find(p=>p.id===id).trace;
 return LOCAL_PATCHES.filter(p=>p.parent&&living(p.id)&&strength(p.id)>0).sort((a,b)=>strength(b.id)-strength(a.id))[0]||null;
}
export function firstHuntSearchDamage(s,api={}){
 const branch=firstHuntThreatenedBranch(s);if(!branch)return false;
 const h=s.localHabitat,n=h.nodes.find(n=>n.id===branch.id);
 n.health=0;
 const text=`Investigators follow the local evidence to ${branch.name} and seal its feeding connection. It and downstream branches stop extracting food. Repair the connection or feed along another intact route. Stored food and the gut remain; no additional person died.`;
 if(Array.isArray(h.recent)){h.recent.push({at:s.elapsed,text});h.recent=h.recent.slice(-8);}
 notes(api,s,text,'warning');return true;
}
export function firstHuntSearchWarning(s){const p=firstHuntThreatenedBranch(s);return p?`If they find the body, they will seal its evidenced connected outer branch (currently ${p.name}), cutting its downstream intake. Repair will cost biomass and time.`:'No connected outer branch currently carries a physical trail. New feeding or disposal can give investigators an outlet to seal.';}
