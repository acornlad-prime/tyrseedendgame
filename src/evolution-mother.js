/** A relationship across a whole life. Existing organs, banks and rights do all
 * material work; remembered counsel is never an extra source of production. */
import { ORGANS } from './content.js';
import { daughterAt } from './governance.js';
import { motherHasSupport, motherOwnsPort } from './mother.js';
import { hungerCallback, motherQuestionCallback } from './narrative-cohesion.js';

const PREFIX='life-mother-presence-',EPS=1e-8;
const at=(s,id)=>(s.sites||[]).find(t=>t.id===id);
const own=(s,t)=>!!t?.owned&&!t.ruined&&t.owner!=='sibling'&&!daughterAt(s,t);
const good=(message='')=>({ok:true,message}),bad=message=>({ok:false,message});
const clone=x=>structuredClone(x);
const home=s=>at(s,s.origins?.id)||s.sites.find(t=>own(s,t)&&t.core);
const originId=s=>home(s)?.id||s.sites[0]?.id;
const IDS=['first-instruction','second-mouth','unreliable-map','the-senders-hands','two-accounts','the-distance-between'];
export function createEvolutionMother(){return {version:1,episodes:[],guidance:[],advance:null,bond:null};}
function evidence(s,siteId){
 const t=at(s,siteId),m=s.late?.mother;
 return {siteId,population:t?.population||0,health:t?.health||0,feedstock:t?.feedstock||0,playerSpent:s.stats?.spent||0,motherSpent:m?.spent||0,motherEarned:m?.earned||0,motherLost:m?.lost||0,interventions:m?.interventions||0,branchesLost:s.stats?.branchesLost||0,visitorLost:!!s.flags?.visitorLost,compact:s.lineage?.compact?.status||'none',supplyCompleted:s.lineage?.strategy?.completed||0};
}
function ready(s,id){
 const episodes=s.evolutionMother?.episodes||[];
 if(id==='first-instruction')return s.elapsed>=30||!!s.flags?.echo||s.discoveries?.includes('language');
 if(!episodes.some(e=>e.id===IDS[IDS.indexOf(id)-1]&&e.choice))return false;
 if(id==='second-mouth')return s.campaign?.act>=2||s.sites.filter(t=>own(s,t)).length>=2;
 if(id==='unreliable-map')return s.campaign?.act>=3;
 if(id==='the-senders-hands')return s.late?.mother?.stage!=='distant'&&s.campaign?.act>=5;
 if(id==='two-accounts')return (s.late?.mother?.spent||0)>0||!!s.evolutionMother?.advance||!!s.lineage?.compact;
 return s.discoveries?.includes('seedcraft')||!!s.late?.outcome||s.campaign?.daughters?.some(d=>d.status==='independent');
}
function location(s,id){
 if(['first-instruction','second-mouth'].includes(id))return originId(s);
 if(id==='unreliable-map')return s.sites.find(t=>t.discovered&&(t.ruined||t.population>0))?.id||originId(s);
 return s.sites.find(t=>own(s,t)&&t.act===5)?.id||originId(s);
}
function account(s,id,e){
 const place=at(s,e.siteId)?.name||'your first chamber';
 const voices=e.visitorLost?'The record preserves the first visitor’s absence.':'The first visitor had a life outside your account of that meeting. This record does not claim a present reply.';
 if(id==='first-instruction')return {title:'Instructions stored in the seed',body:`At ${place}, the growing nerves find an instruction held inside the seed. Extend tendrils into soil, take in organic material, keep a reserve before growing farther.\n\nAnother sequence unfolds the pattern of a collector crown, membranes turned toward light and heat. The tendrils gather biomass; the crown supplies power. Building more of either will not replace the other.\n\nMother left these instructions in the seed. Nobody is transmitting them now. To grow the organs they describe, you must spend material already present in your body.`,evidenceText:'The choices below record your response to these instructions. They do not build organs, spend biomass or change production. Use the separate construction lessons to grow tissue.'};
 if(id==='second-mouth')return {title:'What she taught you to count',body:`With another mouth to feed, the old instruction takes more attending to. ${place} still needs care when your attention reaches elsewhere. The seed's repeated motions once supplied an account of survival. People and places now enter that account without any place in the inherited sequence.\n\n${hungerCallback(s,{time:s.elapsed})} You start to frame a reply, uncertain whether its intended listener will ever ask what taught you to say it.`,evidenceText:`${Math.floor(e.playerSpent)} paid biomass; ${e.branchesLost} branches lost by this moment. These are remembered totals, not a new reward.`};
 if(id==='unreliable-map')return {title:'The map with room missing',body:`The inherited picture of ${place} arranges food, shelter and distance usefully. Your own observations add ${Math.floor(e.population).toLocaleString('en-US')} inhabitants. The two accounts were made without consulting one another.\n\n${voices} You set the observed lives beside the inherited map. Its help in keeping you alive remains real; so do the omissions you can now see in it.`,evidenceText:`At this encounter: ${Math.floor(e.feedstock)} feedstock, ${Math.round(e.health*100)}% body health, ${Math.floor(e.population).toLocaleString('en-US')} inhabitants at ${place}.`};
 if(id==='the-senders-hands')return {title:'Someone else’s exhausted hands',body:`Mother answers at last. You expected an inspection. She asks whether the small feeding reflex worked. For a moment you hear uncertainty in the question.\n\nHer reserve has paid ${Math.floor(e.motherSpent)} biomass by the time of this meeting. You can set that expenditure beside her words, though it cannot establish every claim. A working lineage port could advance a finite supply to an adjacent body under your command. She would expect repayment.`,evidenceText:`Mother’s own ledger records ${Math.floor(e.motherEarned)} earned, ${Math.floor(e.motherSpent)} spent and ${Math.floor(e.motherLost)} lost. An advance is offered separately from diplomatic terms.`};
 if(id==='two-accounts')return {title:'Both versions survive the meeting',body:`Mother speaks of provision passing from one generation to the next. In your own records there are ${e.interventions} of her interventions, ${e.supplyCompleted} completed supply-strategy steps, and ${Math.floor(e.motherLost)} lost biomass. She explains what she hoped to keep alive. The people affected would still have to speak for their own consent.\n\n${voices} You open the paid records beside both accounts. Kind intentions cannot settle a debt, and settlement cannot remove an injury. As you work through the entries together, the conversation slows.`,evidenceText:`The compact was ${e.compact} when this encounter was recorded. Later changes do not rewrite this conversation.`};
 return {title:'The distance between two grown minds',body:`A decision of yours can now pass into someone else's life as an inheritance. Mother asks where that leaves her.\n\n${motherQuestionCallback(s,{time:s.elapsed})||"You remember how completely you once trusted an instruction because it helped you survive."} You consider calling her family in light of what each of you has done. Distance, too, would need a home to sustain it and an account of debts still owed. Neither relationship would place another mind under your authority.`,evidenceText:'A continuing kinship needs paid reciprocal history and an honored compact. A deliberate separation needs a qualified independent home or an already earned separation, with any personal advance repaid.'};
}
export function evolutionMotherTick(s,f,dt,api={}){
 if(!s.evolutionMother||s.ending||!Number.isFinite(dt)||dt<=0||dt>300)return;
 const q=s.evolutionMother;if(q.episodes.some(e=>!e.choice))return;
 const id=IDS.find(id=>!q.episodes.some(e=>e.id===id));if(!id||!ready(s,id))return;
 const facts=evidence(s,location(s,id)),words=account(s,id,facts);
 q.episodes.push({id,time:s.elapsed,act:s.campaign?.act||1,evidence:facts,...words,choice:null});
 api.note?.(s,words.title,'story');
}
function ports(s){return (s.sites||[]).filter(t=>t.lineage&&t.discovered&&motherOwnsPort(s,t.id)&&motherHasSupport(s,t.id));}
function advanceReason(s,sourceId,targetId){
 const source=at(s,sourceId),target=at(s,targetId);
 if(!s.evolutionMother?.episodes.find(e=>e.id==='the-senders-hands')||s.late?.mother?.stage==='distant')return 'Meet the sender before asking for a material advance.';
 if(s.evolutionMother.advance)return 'This life already received its one 120-biomass advance. Its repayment remains in the account.';
 if(s.late.mother.opposed)return 'Mother will not send this voluntary advance during open opposition.';
 if(!ports(s).some(t=>t.id===sourceId))return 'Choose an existing, supported, known lineage port. A remote voice cannot deliver matter.';
 if(!own(s,target)||target.act!==5||!source.neighbors.includes(target.id)||!target.neighbors.includes(source.id))return 'Choose your own adjacent stellar body, connected in both directions to the sending port.';
 if(s.late.mother.biomass+EPS<120)return 'Mother needs 120 actual uncommitted biomass in her own treasury.';
 return '';
}
export function evolutionMotherRepaymentReason(s,siteId){
 const a=s.evolutionMother?.advance,t=at(s,siteId),port=a&&at(s,a.sourceId);
 if(!a||a.repaidAt!==null)return 'There is no unpaid personal advance.';
 if(!port||!motherOwnsPort(s,port.id)||!motherHasSupport(s,port.id))return 'The original receiving port must still belong to Mother and have funded support.';
 if(!own(s,t)||t.act!==5||!t.neighbors.includes(port.id)||!port.neighbors.includes(t.id))return 'Repay from a directly commanded stellar reserve beside the original lineage port. Another mind has not inherited this debt.';
 if(t.biomass+EPS<a.repayment)return `Keep ${a.repayment} local biomass for this exact repayment.`;
 return '';
}
/** Also used by the bounded aftermath. Never changes the earned ending. */
export function evolutionMotherRepay(s,siteId,api={}){
 const reason=evolutionMotherRepaymentReason(s,siteId);if(reason)return bad(reason);
 const a=s.evolutionMother.advance,t=at(s,siteId),m=s.late.mother;
 t.biomass-=a.repayment;s.stats.spent+=a.repayment;m.biomass+=a.repayment;m.earned+=a.repayment;s.lineage.received+=a.repayment;
 a.repaidAt=s.elapsed;a.repaidFrom=siteId;
 api.note?.(s,`The personal advance is settled: ${a.repayment} biomass goes from ${t.name} to ${at(s,a.sourceId).name}. Its original ${a.amount} helped your body; the remaining ${a.repayment-a.amount} pays Mother’s carrying cost. Diplomatic installments remain separate.`,'story');
 return good('The personal advance is repaid in full.');
}
function bondReason(s,kind,api={}){
 const q=s.evolutionMother,c=s.lineage?.compact;
 if(!q?.episodes.find(e=>e.id==='the-distance-between'&&e.choice))return 'Finish the late conversation before choosing the relationship you will keep.';
 if(q.bond)return 'This life already has its considered answer. Later events remain in the factual history.';
 if(q.advance?.repaidAt===null)return 'Repay the personal advance first. Affection or distance cannot erase a material debt.';
 if(kind==='kinship')return c?.status==='active'&&!c.arrears&&!s.late.mother.opposed&&((q.advance?.repaidAt!==null&&!!q.advance)||(s.lineage?.strategy?.completed||0)>0)&&s.late.mother.paid>=500?'':'An honored compact, an actual 500-biomass contribution and a completed supply commitment or repaid personal advance make this kinship earned.';
 if(kind==='separate'){
  const independent=s.sites.some(t=>own(s,t)&&t.act===5&&s.late?.commissioning?.records?.[t.id]?.qualifiedAt!=null&&(!api.commissioning||api.commissioning(s,t).qualified));
  return independent||['separate','resist'].includes(s.late?.outcome?.resolution)?'':'Establish an actually qualified independent stellar home before making this separation. A landing alone is not independence.';
 }
 return 'Choose continuing kinship or deliberate separation.';
}
export function evolutionMotherAction(s,action,p={},api={}){
 if(!action.startsWith(PREFIX))return null;
 if(s.ending)return bad('This life has ended. Only the bounded aftermath can address a remaining personal repayment.');
 s.evolutionMother||=createEvolutionMother(s);const q=s.evolutionMother;
 if(action===PREFIX+'answer'){
  const e=q.episodes.find(e=>e.id===p.id);if(!e||e.choice||!['keep','question','withhold'].includes(p.choice))return bad('Choose an unanswered remembered encounter and your own response.');
  e.choice=p.choice;if(e.id==='first-instruction')return good('Response recorded. No organ was built and no biomass was spent.');return good(p.choice==='keep'?'You keep the useful part of her account beside its limits.':p.choice==='question'?'Your question remains beside the recorded evidence.':'You leave this answer unoffered; the encounter itself remains.');
 }
 if(action===PREFIX+'guidance'){
  const t=at(s,p.siteId||originId(s));if(!q.episodes.length||!own(s,t)||!['feeder','collector','shell'].includes(p.id))return bad('Choose feeding, collecting or protective tissue at one of your own bodies.');
  if(q.guidance.some(g=>g.kind===p.id)||q.guidance.length>=3)return bad('This inherited exercise was already attempted. Its ordinary project keeps its own progress and cost.');
  const before=new Set(s.projects.map(j=>j.id));
  const result=api.command?.(s,'build',{id:p.id,siteId:t.id})||bad('The ordinary construction interface is unavailable.');
  if(result.ok){const j=s.projects.find(j=>!before.has(j.id)&&j.kind==='build'&&j.target===p.id&&j.siteId===t.id);if(j)q.guidance.push({kind:p.id,siteId:t.id,projectId:j.id,cost:j.cost,time:s.elapsed});}
  return result;
 }
 if(action===PREFIX+'advance'){
  const reason=advanceReason(s,p.sourceId,p.siteId);if(reason)return bad(reason);
  s.late.mother.biomass-=120;s.late.mother.spent+=120;at(s,p.siteId).biomass+=120;s.stats.gathered+=120;s.totalGathered+=120;
  q.advance={sourceId:p.sourceId,siteId:p.siteId,amount:120,repayment:150,time:s.elapsed,repaidAt:null,repaidFrom:null};
  api.note?.(s,`Mother sends 120 actual biomass from ${at(s,p.sourceId).name} to ${at(s,p.siteId).name}. You owe one 150-biomass return, without interest growth or confiscation. Only you accepted this debt; descendants inherit none of it.`,'story');
  return good('120 biomass arrived. One 150-biomass repayment is now owed to the same port.');
 }
 if(action===PREFIX+'repay')return evolutionMotherRepay(s,p.siteId,api);
 if(action===PREFIX+'bond'){
  const reason=bondReason(s,p.kind,api);if(reason)return bad(reason);
  q.bond={kind:p.kind,time:s.elapsed,siteId:s.sites.find(t=>own(s,t)&&t.act===5)?.id||originId(s)};
  return good(p.kind==='kinship'?'You choose a continuing family relationship. Its material clauses and every independent mind’s rights remain in force.':'You choose to live at a considered distance. This personal answer does not cancel an existing compact or declare a war.');
 }
 return bad('This part of the Mother conversation is unavailable.');
}
export function evolutionMotherView(s,api={},f={}){
 const q=s.evolutionMother||createEvolutionMother(s),advance=q.advance;
 return {...clone(q),available:q.episodes.length>0,ended:!!s.ending,episodes:q.episodes.map(e=>({...clone(e),...(e.id==='first-instruction'?account(s,e.id,e.evidence):{}),response:e.choice==='keep'?'You kept the useful instruction alongside its limits.':e.choice==='question'?'You left a question with both accounts.':e.choice==='withhold'?'You withheld your answer without erasing the meeting.':''})),guidance:q.guidance.map(g=>({...g,status:s.projects?.some(j=>j.id===g.projectId)?'under construction':(at(s,g.siteId)?.organs?.[g.kind]||0)>0?'tissue survives here':'the original paid attempt remains in the record'})),sites:s.sites.filter(t=>own(s,t)).map(t=>({id:t.id,name:t.name,biomass:t.biomass,guidance:['feeder','collector','shell'].filter(id=>!q.guidance.some(g=>g.kind===id)).map(id=>{const d=ORGANS.find(d=>d.id===id),quote=api.bodyPlanOrganQuote?.(s,id,t.id);return {id,name:d.name,reason:quote?.disabledReason||'',description:id==='feeder'?'Absorbs local feedstock into your biomass reserve.':id==='collector'?'Supplies energy for gathering and construction.':'Protects local organs from damage; requires defense knowledge.',cost:quote?.cost??Math.ceil(d.cost*Math.pow(1.25,(t.organs[id]||0)+(s.projects||[]).filter(j=>j.kind==='build'&&j.target===id&&j.siteId===t.id).length))};})})),offers:q.episodes.some(e=>e.id==='the-senders-hands')&&!advance?ports(s).flatMap(port=>s.sites.filter(t=>own(s,t)&&t.act===5&&t.neighbors.includes(port.id)&&port.neighbors.includes(t.id)).map(t=>({sourceId:port.id,siteId:t.id,source:port.name,target:t.name,reason:advanceReason(s,port.id,t.id)}))):[],repayments:advance?.repaidAt===null?s.sites.filter(t=>own(s,t)&&t.act===5).map(t=>({siteId:t.id,name:t.name,reason:evolutionMotherRepaymentReason(s,t.id)})):[],bonds:q.episodes.some(e=>e.id==='the-distance-between')?['kinship','separate'].map(kind=>({kind,reason:bondReason(s,kind,api)})):[]};
}
export function evolutionMotherHistory(s){
 const q=s.evolutionMother;if(!q)return [];
 const lines=q.episodes.filter(e=>e.choice).map(e=>`${e.title}: ${e.choice==='keep'?'you retained its useful lesson':e.choice==='question'?'you recorded a question':'you withheld an answer'} at ${at(s,e.evidence.siteId)?.name||e.evidence.siteId}.`);
 if(q.advance)lines.push(`Mother’s 120-biomass advance reached ${at(s,q.advance.siteId)?.name}; its 150-biomass return ${q.advance.repaidAt===null?'remains unpaid, without being assigned to another mind':'was actually paid'}.`);
 if(q.bond)lines.push(q.bond.kind==='kinship'?'A continuing kinship was chosen after paid reciprocity.':'A deliberate distance was chosen after establishing a real independent home.');
 return lines;
}
export function restoreEvolutionMother(raw,s,legacy=false){
 const fresh=createEvolutionMother(s);if(legacy)return fresh;
 const fail=()=>{throw new Error('Invalid lifelong Mother record.');};
 const shape=(v,keys)=>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==keys.length||keys.some(k=>!Object.hasOwn(v,k)))fail();};
 const num=(n,max=1e12)=>{if(!Number.isFinite(n)||n<0||n>max)fail();};
 const site=id=>{if(typeof id!=='string'||!at(s,id))fail();};
 const text=(v,max)=>{if(typeof v!=='string'||v.length>max)fail();};
 shape(raw,Object.keys(fresh));if(raw.version!==1||!Array.isArray(raw.episodes)||raw.episodes.length>6||!Array.isArray(raw.guidance)||raw.guidance.length>3)fail();
 for(let i=0;i<raw.episodes.length;i++){
  const e=raw.episodes[i];shape(e,['id','time','act','evidence','title','body','evidenceText','choice']);
  // Evidence is intentionally an immutable snapshot, rather than today's claim.
  if(e.id!==IDS[i]||i>0&&!raw.episodes[i-1].choice||![null,'keep','question','withhold'].includes(e.choice))fail();num(e.time,s.elapsed);if(i&&e.time<raw.episodes[i-1].time)fail();if(!Number.isInteger(e.act)||e.act<1||e.act>5)fail();
  text(e.title,200);text(e.body,6000);text(e.evidenceText,2000);shape(e.evidence,['siteId','population','health','feedstock','playerSpent','motherSpent','motherEarned','motherLost','interventions','branchesLost','visitorLost','compact','supplyCompleted']);site(e.evidence.siteId);for(const key of ['population','feedstock','playerSpent','motherSpent','motherEarned','motherLost','interventions','branchesLost','supplyCompleted'])num(e.evidence[key]);num(e.evidence.health,1);if(typeof e.evidence.visitorLost!=='boolean'||!['none','active','breached'].includes(e.evidence.compact))fail();
 }
 if(new Set(raw.guidance.map(g=>g.kind)).size!==raw.guidance.length||raw.guidance.length&&!raw.episodes.length)fail();
 for(const g of raw.guidance){shape(g,['kind','siteId','projectId','cost','time']);if(!['feeder','collector','shell'].includes(g.kind))fail();site(g.siteId);if(typeof g.projectId!=='string'||!/^p\d+$/.test(g.projectId))fail();num(g.cost);if(g.cost<=0)fail();num(g.time,s.elapsed);}
 if(raw.advance!==null){const a=raw.advance;shape(a,['sourceId','siteId','amount','repayment','time','repaidAt','repaidFrom']);site(a.sourceId);site(a.siteId);if(!at(s,a.sourceId).lineage||!raw.episodes.some(e=>e.id==='the-senders-hands')||a.amount!==120||a.repayment!==150||(s.late.mother.spent||0)+EPS<120)fail();num(a.time,s.elapsed);if(a.repaidAt===null){if(a.repaidFrom!==null)fail();}else{num(a.repaidAt,s.elapsed);site(a.repaidFrom);if(a.repaidAt<a.time||(s.lineage.received||0)+EPS<150)fail();}}
 if(raw.bond!==null){const b=raw.bond;shape(b,['kind','time','siteId']);if(!['kinship','separate'].includes(b.kind)||!raw.episodes.find(e=>e.id==='the-distance-between'&&e.choice)||raw.advance?.repaidAt===null)fail();num(b.time,s.elapsed);site(b.siteId);if(b.time<raw.episodes.at(-1).time)fail();}
 return clone(raw);
}
