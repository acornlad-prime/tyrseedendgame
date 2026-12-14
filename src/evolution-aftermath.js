/** Three bounded decisions after a real ending. The world clock stays stopped.
 * Only exact existing debts have material handlers; no new project or journey
 * can be smuggled through this continuation. The original outcome is immutable. */
import { daughterAt } from './governance.js';
import { motherAction, motherOwnsPort } from './mother.js';
import { settlementAction, settlementView } from './settlement.js';
import { evolutionMotherRepay, evolutionMotherRepaymentReason } from './evolution-mother.js';
const PREFIX='life-aftermath-',EPS=1e-8;
const ACTIONS=['start','visit','obligation','legacy','leave'].map(x=>PREFIX+x);
const at=(s,id)=>(s.sites||[]).find(t=>t.id===id),clone=x=>structuredClone(x);
const own=(s,t)=>!!t?.owned&&!t.ruined&&t.owner!=='sibling'&&!daughterAt(s,t);
const good=(message='')=>({ok:true,message}),bad=message=>({ok:false,message});
const label=(s,id)=>at(s,id)?.name||id;
const ROUTES={
 migration:{title:'An address after departure',body:"Ordinary needs have begun to arrive from the place you reached. There is still an account at the place you left. Turn to either one and decide what remains to be recorded about your departure.",choices:[['address','Leave the actual arrival address','You leave the name of the place actually reached, without promising another voyage.'],['route','Keep the cost of the crossing','The provision and the people actually carried remain in the crossing’s account.']]},
 commonwealth:{title:'A room with several answers',body:"The independent minds will wake to work of their own. You can return to the record of a place and answer for your commitment there. Unless they agree to it, that obligation remains yours.",choices:[['question','Leave a question for your descendants','The question is recorded as yours. No descendant has accepted a command or a debt.'],['disagreement','Keep the different answers','Their recorded choices remain distinct, including the choices you would not have made.']]},
 consumption:{title:'What the cargo came from',body:"The carried reserve can be traced back to ground now depleted. You can attend to that source or to the life sustained by taking from it. Whatever the reserve made possible, the consumption remains entered in the account.",choices:[['source','Name the ground that supplied you','The source remains named beside what it yielded. Its depletion is not reversed.'],['absence','Keep the missing lives in the account','You do not turn the absence into absolution or invent a surviving witness.']]},
 partnership:{title:'Tomorrow’s ordinary work',body:"The ceremony has ended, and the shelter's residents return to their work. Compensation may still be owed. Maintenance may still be due. Your promise continues among those ordinary tasks.",choices:[['people','Keep the people beside the promise','The actual residents remain in the account with their institutions and rights.'],['limits','Leave the limits of the promise visible','The account retains what was funded, what was completed, and what remains unfinished.']]},
 dominion:{title:'The day after an order',body:"People remain in the defended places after the ending you chose. Some had no part in choosing it. Visit the record of one place and consider which of its unfinished matters you will acknowledge.",choices:[['voices','Keep the other voices','Your account preserves their separate claims without inventing new consent.'],['burden','Name the cost of being obeyed','The remaining obligations stay attached to the authority that accepted them.']]},
 lineage:{title:'After the family gathering',body:"After the family ceremony, a smaller request waits. It names a place and an amount. Someone has already contributed part of the cost, leaving you to answer for your share.",choices:[['reciprocity','Remember what each side gave','Paid help and actual returns remain distinguishable from affection.'],['boundary','Keep the boundary in the family story','The boundary remains a personal account. Existing agreements and independent minds retain their real terms.']]},
 extinction:{title:'What can still be said',body:"You can make a final visit through the record, with no living body restored by it. What could not be finished remains there to be named.",choices:[['witness','Keep the surviving record','You preserve only what this life actually recorded. Nobody absent speaks a new reply.'],['unfinished','Let the unfinished remain unfinished','The last account names its limits without manufacturing a repair.']]},
};
export function createEvolutionAftermath(){return {version:1,status:'unstarted',route:null,archive:null,places:[],obligations:[],visit:null,response:null,legacy:null};}
export const evolutionAftermathAllowsEndedAction=action=>ACTIONS.includes(action);
export function evolutionAftermathBlocksOtherEndingAction(s,action){const status=s.evolutionAftermath?.status||'unstarted';return status!=='unstarted'&&(['life-finale-aftermath','life-finale-visit','life-finale-personal','life-finale-end'].includes(action)||action==='life-rhythm-coda');}
const alreadyClosed=s=>!!s.experienceFinales?.aftermath?.choice||!!s.lifeRhythm?.coda;
export const evolutionAftermathReplacesLegacyPanels=s=>!!s.ending&&((s.evolutionAftermath?.status||'unstarted')!=='unstarted'||!alreadyClosed(s));
function routeFor(s,legacy=false){
 if(s.ending?.kind==='extinction')return 'extinction';
 const o=s.late?.outcome,qs=o?.configurations||[];
 // A newly opened Devouring Dominion keeps its living subjects in view even
 // when its digestive fronts also qualified for the broad Host configuration.
 if(!legacy&&s.hungerSovereignty?.government==='dominion'&&qs.includes('dominion'))return 'dominion';
 if(qs.includes('commonwealth'))return 'commonwealth';
 if(qs.includes('host')||Object.values(s.mobility?.stripped||{}).some(x=>x.consumed>0))return 'consumption';
 if(s.ending?.kind==='exodus'||o?.resolution==='separate')return 'migration';
 if(qs.includes('partnership')||s.ending?.kind==='partnership')return 'partnership';
 if(qs.includes('dominion')||s.ending?.kind==='dominion')return 'dominion';
 return 'lineage';
}
function placeSnapshot(s,t){
 const d=daughterAt(s,t),owner=d?`${d.name}, an ${d.status} mind`:s.campaign?.factions?.[t.owner]?.name||(t.owner==='sibling'?'Bracken':t.owned?'your own body':'no commanded body');
 return {siteId:t.id,name:t.name,owner,population:t.population||0,biomass:t.biomass||0,health:t.health||0,ruined:!!t.ruined,consumed:s.mobility?.stripped?.[t.id]?.consumed||0};
}
function obligations(s){
 const rows=[],add=(kind,refId,siteId,amount,title,detail,baseline=0)=>{if(at(s,siteId))rows.push({id:`${kind}:${refId}`,kind,refId,siteId,amount,title,detail,baseline});};
 const a=s.evolutionMother?.advance;
 if(a?.repaidAt===null)add('advance','personal',a.siteId,a.repayment,'The advance that has not come home',`Mother supplied ${a.amount} biomass. One ${a.repayment}-biomass return is still owed to ${label(s,a.sourceId)}. Only you accepted it.`);
 for(const p of s.settlements?.programs||[])if(p.status==='breached')add('settlement',p.id,p.siteId,100,'A civic promise is still suspended',`The actual shared program at ${label(s,p.siteId)} has a recorded breach. Existing compensation rules require 100 local biomass and the institution’s present consent.`);
 for(const p of s.settlements?.programs||[])if(['active','building'].includes(p.status))add('service',p.id,p.siteId,0,'The shelter still needs tomorrow’s service',`The actual shared program at ${label(s,p.siteId)} remains ${p.status}. Its residents still depend on continuing local power and 0.1 biomass per second; an earned ending does not discharge that commitment.`);
 const c=s.lineage?.compact;
 if(c?.status==='active'&&c.terms?.id==='provision')add('provision',`${c.ratifiedAt}`,c.recipientId,c.terms.amount,'The next agreed delivery',`The existing compact asks for ${c.terms.amount} biomass at ${label(s,c.recipientId)}. Its next due time is ${Math.round(c.nextDueAt)} game seconds; this continuation does not advance that clock.`,c.deliveries);
 for(const p of s.projects||[])if(p.kind!=='finale')add('project',p.id,p.siteId,0,'Work was paid for and left unfinished',`${p.name||p.kind} at ${label(s,p.siteId)} has reached ${Math.floor(p.progress||0)} of ${p.duration} work seconds. The paid project keeps its real progress; a final answer cannot finish it.`);
 for(const p of s.federation?.records||[])if(['active','offered','building'].includes(p.status))add('federation',p.id,p.sourceId||p.siteId,0,'A promise between independent minds',`The ${p.kind} agreement ${p.id} remains ${p.status}. Each participant retains its own assent, body and continuing responsibilities.`);
 for(const c of s.settlements?.cohorts||[])if(c.location==='ark')add('passengers',c.id,c.originId||s.late?.ark?.location,0,'An arrival still owed to passengers',`${c.count.toLocaleString('en-US')} recorded passengers remain aboard. No landing or civic resettlement is invented by this final visit.`);
 for(const [id,r] of Object.entries(s.mobility?.stripped||{}))if(r.consumed>0)add('scar',id,id,0,'A source cannot be made whole by an ending',`${label(s,id)} supplied ${Math.floor(r.consumed)} finite feedstock. Its real depletion remains in the ledger; naming it is not ecological restoration.`);
 for(const t of s.sites||[])if(own(s,t)&&t.health<.9)add('repair',t.id,t.id,0,'A living body still needs care',`${t.name} remains at ${Math.round(t.health*100)}% health. Neither the ending nor this reply repairs it.`);
 return rows.slice(0,12);
}
function sameRecord(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(key=>Object.hasOwn(b,key)&&sameRecord(a[key],b[key]));
}
function archiveOkay(s,q){return !!s.ending&&q.archive&&sameRecord(s.ending,q.archive.ending)&&sameRecord(s.late?.outcome||null,q.archive.outcome)&&s.elapsed===q.archive.elapsed;}
function paymentOptions(s,o,api={},f={}){
 if(s.ending?.kind==='extinction')return [];
 if(o.kind==='advance')return s.sites.filter(t=>own(s,t)&&t.act===5).map(t=>({siteId:t.id,name:t.name,reason:evolutionMotherRepaymentReason(s,t.id)}));
 if(o.kind==='provision'){
  const c=s.lineage?.compact,port=at(s,o.siteId);
  return s.sites.filter(t=>own(s,t)&&t.act===5&&(t.id===port?.id||t.neighbors.includes(port?.id))).map(t=>({siteId:t.id,name:t.name,reason:c?.status!=='active'||c.terms?.id!=='provision'||String(c.ratifiedAt)!==o.refId||c.deliveries!==o.baseline||c.terms.amount!==o.amount?'The exact captured provision installment is no longer available.':!motherOwnsPort(s,port.id)?'The receiving port no longer belongs to Mother.':s.elapsed+EPS<c.nextDueAt-c.terms.period?'This installment is already paid ahead; the next delivery window has not opened.':t.biomass+EPS<o.amount?`Keep ${o.amount} biomass in this exact reserve.`:''}));
 }
 if(o.kind==='settlement'){
  const p=(s.settlements?.programs||[]).find(p=>p.id===o.refId);
  const v=p&&settlementView(s,api,f).programs.find(p=>p.id===o.refId);
  return [{siteId:o.siteId,name:label(s,o.siteId),reason:v?.compensateReason||(!p?'The exact shared program is no longer present.':'')}];
 }
 return [];
}
function pay(s,q,o,p,api){
 const options=paymentOptions(s,o,api,api.forecast?.(s)||{}),source=options.find(x=>x.siteId===p.siteId);
 if(!source)return bad('Choose the exact paying reserve offered for this existing obligation.');
 if(source.reason)return bad(source.reason);
 const before=s.stats.spent;let result;
 if(o.kind==='advance')result=evolutionMotherRepay(s,source.siteId,api);
 else if(o.kind==='provision')result=motherAction(s,'mother-clause-pay',{siteId:source.siteId,sourceKind:'site',recipientId:o.siteId},api);
 else if(o.kind==='settlement')result=settlementAction(s,'settlement-compensate',{id:o.refId},api);
 else return bad('This unfinished obligation cannot be completed by a final payment.');
 if(!result?.ok)return result||bad('This existing obligation cannot be paid here.');
 const amount=s.stats.spent-before;
 q.response={obligationId:o.id,choice:'pay',siteId:source.siteId,amount,detail:o.kind==='settlement'?'The existing institution accepted its actual compensation. Its program still needs ordinary sustained service; the archived ending gains no new qualification.':o.kind==='provision'?'One exact installment was actually delivered. Later installments remain the same continuing commitment.':'The exact personal advance was repaid from a real adjacent reserve.'};
 return good(q.response.detail);
}
export function evolutionAftermathAction(s,action,p={},api={}){
 if(!action.startsWith(PREFIX))return null;
 if(!evolutionAftermathAllowsEndedAction(action))return bad('Only the five bounded aftermath decisions are available.');
 if(!s.ending)return bad('Keep or earn the original ending before opening its aftermath.');
 s.evolutionAftermath||=createEvolutionAftermath(s);const q=s.evolutionAftermath;
 if(action===PREFIX+'start'){
  if(alreadyClosed(s))return bad('The earlier personal ending has already been answered. Its recorded choice is preserved instead of opening another aftermath.');
  if(q.status!=='unstarted')return bad('This life has only one bounded aftermath; its choices and payments cannot be replayed.');
  const account=api.endingAccount?.(s)??null;
  if(account!==null&&(!account||typeof account.body!=='string'||typeof account.ledger!=='string'||account.body.length>200000||account.ledger.length>200000))return bad('The original ending account could not be retained safely.');
  q.route=routeFor(s);q.status='active';q.archive={ending:clone(s.ending),outcome:clone(s.late?.outcome||null),elapsed:s.elapsed,account:account===null?null:{body:account.body,ledger:account.ledger}};q.obligations=obligations(s);
  const ids=[s.late?.outcome?.siteId,...q.obligations.map(o=>o.siteId),...(s.campaign?.daughters||[]).filter(d=>d.status==='independent').map(d=>d.siteId||d.holdings?.[0]),s.origins?.id||'hollow',...s.sites.filter(t=>t.discovered).map(t=>t.id)];
  q.places=[...new Set(ids)].map(id=>at(s,id)).filter(t=>t?.discovered).slice(0,6).map(t=>placeSnapshot(s,t));
  if(!q.places.length){q.status='unstarted';q.route=null;q.archive=null;q.obligations=[];return bad('No known place is retained for this final visit.');}
  s.paused=true;s._carry=0;return good('A short aftermath begins: visit one real place, address one remaining obligation, then leave a legacy choice.');
 }
 if(q.status!=='active'||!archiveOkay(s,q))return bad('The recorded aftermath is closed or its original outcome no longer matches.');
 if(action===PREFIX+'leave'){q.status='left';return good('You leave the aftermath here. Earlier payments remain paid, and unfinished choices remain unanswered.');}
 if(action===PREFIX+'visit'){
  if(q.visit)return bad('This short continuation has already made its one visit.');
  if(!q.places.some(t=>t.siteId===p.siteId))return bad('Choose one of the actual recorded places.');
  q.visit={siteId:p.siteId};s.selectedSite=p.siteId;return good('You attend to the place’s actual ending record. No body or population has moved.');
 }
 if(!q.visit)return bad('Visit one actual place before addressing what remains.');
 if(action===PREFIX+'obligation'){
  if(q.response)return bad('This continuation already answered one obligation. It cannot make another payment.');
  if(!['pay','retain'].includes(p.choice))return bad('Choose an actual payment or explicitly retain the unfinished obligation.');
  const o=q.obligations.find(o=>o.id===p.id);
  if(!o){if(q.obligations.length||p.id!=='none'||p.choice!=='retain')return bad('Choose one of the exact obligations captured at the ending.');q.response={obligationId:null,choice:'retain',siteId:null,amount:0,detail:'The retained record contains no eligible unfinished obligation. No new debt or suffering is invented for this ending.'};return good(q.response.detail);}
  if(p.choice==='pay')return pay(s,q,o,p,api);
  q.response={obligationId:o.id,choice:'retain',siteId:null,amount:0,detail:`You keep this exact obligation visible and unfinished: ${o.title.toLowerCase()}. Nobody else inherits it by implication.`};return good(q.response.detail);
 }
 if(action===PREFIX+'legacy'){
  if(!q.response)return bad('Address the recorded obligation before leaving your legacy choice.');
  const choice=ROUTES[q.route].choices.find(c=>c[0]===p.choice);if(!choice)return bad('Choose one of the legacy answers belonging to this actual route.');
  q.legacy={choice:p.choice,detail:choice[2]};q.status='completed';return good('The short aftermath is complete. Your original ending and its recorded qualifications are preserved.');
 }
 return bad('This step is unavailable.');
}
/** Deliberately no clock or background simulation after an ending. */
export function evolutionAftermathTick(){ }
export function evolutionAftermathView(s,api={},f={}){
 const q=s.evolutionAftermath||createEvolutionAftermath(s),r=q.route?ROUTES[q.route]:null;
 return {...clone(q),available:evolutionAftermathReplacesLegacyPanels(s),replacesLegacyPanels:evolutionAftermathReplacesLegacyPanels(s),canStart:!!s.ending&&q.status==='unstarted'&&!alreadyClosed(s),title:r?.title||'A few things after the ending',body:r?.body||"Continue briefly, if you choose: visit one place, address one remaining obligation and decide what personal account to leave.",step:!q.visit?1:!q.response?2:3,choices:r?.choices.map(([id,label,detail])=>({id,label,detail}))||[],obligations:q.obligations.map(o=>({...clone(o),payments:paymentOptions(s,o,api,f)}))};
}
export function evolutionAftermathHistory(s){
 const q=s.evolutionAftermath;if(!q||q.status==='unstarted')return [];
 const lines=[];if(q.visit)lines.push(`After the ending, attention returned to ${label(s,q.visit.siteId)} without moving a body or restoring a lost place.`);
 if(q.response)lines.push(q.response.detail);
 if(q.legacy)lines.push(q.legacy.detail);
 if(q.status==='left')lines.push('The remaining aftermath was left unanswered.');return lines;
}
export function restoreEvolutionAftermath(raw,s,legacy=false){
 const fresh=createEvolutionAftermath(s);if(legacy)return fresh;
 const fail=()=>{throw new Error('Invalid bounded aftermath record.');};
 const shape=(v,keys)=>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==keys.length||keys.some(k=>!Object.hasOwn(v,k)))fail();};
 const num=(v,max=1e12)=>{if(!Number.isFinite(v)||v<0||v>max)fail();};
 const text=(v,max=3000)=>{if(typeof v!=='string'||v.length>max)fail();};
 const site=id=>{if(typeof id!=='string'||!at(s,id))fail();};
 shape(raw,Object.keys(fresh));if(raw.version!==1||!['unstarted','active','completed','left'].includes(raw.status)||!Array.isArray(raw.places)||raw.places.length>6||!Array.isArray(raw.obligations)||raw.obligations.length>12)fail();
 if(raw.status==='unstarted'){if(raw.route!==null||raw.archive!==null||raw.places.length||raw.obligations.length||raw.visit!==null||raw.response!==null||raw.legacy!==null)fail();return fresh;}
 // Version-one continuations may already have made valid choices under the old
 // precedence. Preserve that exact route and its choices rather than rerouting it.
 // Native restore reaches aftermath before the hunger ledger. The completed
 // outcome already froze both achieved Dominion and its actual authority mirror.
 const recordedDominion=raw.route==='dominion'&&s.late?.outcome?.configurations?.includes('dominion')&&s.late.outcome.configuration?.authority==='rule';
 if(!Object.hasOwn(ROUTES,raw.route)||(raw.route!==routeFor(s)&&raw.route!==routeFor(s,true)&&!recordedDominion)||!archiveOkay(s,raw)||!raw.places.length)fail();shape(raw.archive,['ending','outcome','elapsed','account']);if(raw.archive.account!==null){shape(raw.archive.account,['body','ledger']);text(raw.archive.account.body,200000);text(raw.archive.account.ledger,200000);}
 if(new Set(raw.places.map(p=>p.siteId)).size!==raw.places.length)fail();
 for(const p of raw.places){shape(p,['siteId','name','owner','population','biomass','health','ruined','consumed']);site(p.siteId);text(p.name,200);text(p.owner,400);for(const k of ['population','biomass','consumed'])num(p[k]);num(p.health,1);if(typeof p.ruined!=='boolean')fail();}
 const kinds=['advance','settlement','provision','project','federation','passengers','scar','repair','service'];
 if(new Set(raw.obligations.map(o=>o.id)).size!==raw.obligations.length)fail();
 for(const o of raw.obligations){shape(o,['id','kind','refId','siteId','amount','title','detail','baseline']);if(!kinds.includes(o.kind))fail();text(o.refId,200);if(o.id!==`${o.kind}:${o.refId}`)fail();site(o.siteId);num(o.amount,300);num(o.baseline);text(o.title,200);text(o.detail);if(o.kind==='advance'&&(o.amount!==150||!s.evolutionMother?.advance)||o.kind==='settlement'&&(o.amount!==100||!s.settlements?.programs.some(p=>p.id===o.refId))||o.kind==='provision'&&(o.amount<=0||o.amount%25!==0||String(s.lineage?.compact?.ratifiedAt)!==o.refId)||!['advance','settlement','provision'].includes(o.kind)&&o.amount!==0)fail();}
 if(raw.visit!==null){shape(raw.visit,['siteId']);if(!raw.places.some(p=>p.siteId===raw.visit.siteId))fail();}
 if(raw.response!==null){const r=raw.response;shape(r,['obligationId','choice','siteId','amount','detail']);if(!raw.visit||!['pay','retain'].includes(r.choice))fail();const o=raw.obligations.find(o=>o.id===r.obligationId);if(!o&&(r.obligationId!==null||raw.obligations.length))fail();text(r.detail);num(r.amount,300);if(r.choice==='retain'){if(r.siteId!==null||r.amount!==0)fail();}else{site(r.siteId);if(!o||r.amount!==o.amount||!['advance','provision','settlement'].includes(o.kind))fail();if(o.kind==='advance'&&(s.evolutionMother.advance.repaidAt!==s.elapsed||s.evolutionMother.advance.repaidFrom!==r.siteId)||o.kind==='provision'&&s.lineage.compact.deliveries!==o.baseline+1||o.kind==='settlement'&&!['active','building'].includes(s.settlements.programs.find(p=>p.id===o.refId).status))fail();}}
 if(raw.legacy!==null){shape(raw.legacy,['choice','detail']);const choice=ROUTES[raw.route].choices.find(c=>c[0]===raw.legacy.choice);if(!raw.response||!choice||choice[2]!==raw.legacy.detail||raw.status!=='completed')fail();}
 if(raw.status==='completed'&&!raw.legacy||raw.status==='active'&&raw.legacy)fail();return clone(raw);
}
