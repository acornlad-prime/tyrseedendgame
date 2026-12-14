import {loseFoodSourceCondition} from './food-vulnerability.js';
import {createMotherAccess,restoreMotherAccess} from './mother-berths.js';
import { DISCOVERIES } from './content.js';
import { LATE_DISCOVERIES } from './late-content.js';
import { daughterAt } from './governance.js';

// Ancestral reconstruction is Mother's own curriculum, not the player's research
// tree or a free copy of its discoveries. A paid, functioning lineage nursery is
// its laboratory; every recovered pattern pays the ordinary pattern price.
const patterns = [...DISCOVERIES, ...LATE_DISCOVERIES];
export const MOTHER_RECOVERY = ['mobility','closed_ecologies','ark_design','void_adaptation','stellar_navigation','independent_broods','seedcraft'].map(id => {
  const d = patterns.find(x => x.id === id);
  return { id, name:d.name, cost:d.cost, duration:d.duration };
});
const EPS = 1e-8;
const at = (s,id) => s.sites.find(x => x.id === id);
const controlled = (s,t) => !!t?.owned && !t.ruined && t.owner !== 'sibling' && !daughterAt(s,t);
const held = (s,t) => !!t && !t.owned && !t.ruined && !t.owner && !daughterAt(s,t) && (t.lineage || s.lineage?.strategy?.holdings.includes(t.id) && s.lineage.sites.some(row=>row.siteId===t.id&&row.assets.some(a=>a.kind==='anchor'&&a.status==='held'&&a.health>EPS)));
const good = message => ({ok:true,message});
const bad = message => ({ok:false,message});
const actions = ['mother-supply-access','mother-supply-deliver','mother-boundary','mother-decline-supply','mother-withdraw-access'];

export function createMotherStrategy(){
  return {version:2,access:createMotherAccess(),serial:0,nextPlanAt:600,nextProposalAt:600,holdings:[],discoveries:[],project:null,proposal:null,contract:null,boundaries:[],history:[],spent:0,received:0,harvested:0,lost:0,completed:0,failed:0};
}
function remember(s,text,siteId=null,api={},tone='normal'){
  const q=s.lineage.strategy;
  q.history.push({time:s.elapsed,siteId,text});if(q.history.length>24)q.history.shift();
  if(s.late.mother.stage!=='distant')api.note?.(s,text,tone);
}
function pay(s,amount){
  if(s.late.mother.biomass+EPS<amount)return false;
  s.late.mother.biomass-=amount;s.late.mother.spent+=amount;s.lineage.strategy.spent+=amount;return true;
}
function supported(s,id,api){return held(s,at(s,id)) && !!api.motherHasSupport?.(s,id);}
function proposalReason(s){
  const q=s.lineage?.strategy,p=q?.proposal;
  if(!p)return 'There is no current, funded supply proposal.';
  if(s.elapsed>=p.expiresAt)return 'This proposal has expired; Mother must fund another approach.';
  if(s.late.mother.opposed)return 'Resolve the open opposition through a compact before negotiating peaceful supply access.';
  if(!held(s,at(s,p.sourceId)))return 'The actual receiving lineage port is no longer Mother’s.';
  if(!controlled(s,at(s,p.siteId)))return 'Only the mind controlling the named home can accept this proposal; a successor has not consented.';
  if(!at(s,p.sourceId).neighbors.includes(p.siteId))return 'The proposed supply route is no longer adjacent.';
  if(q.contract)return 'Finish or withdraw the already accepted supply commitment first.';
  return '';
}
function paymentReason(s,p,ports,amount){
  const proposal=s.lineage.strategy.proposal;
  return ports.transferReason(s,{siteId:proposal?.siteId,...p,recipientId:proposal?.sourceId},amount);
}
function closeContract(s,status,api,text){
  const q=s.lineage.strategy,c=q.contract;if(!c)return;
  // Unpaid compensation was earmarked, never gifted. It returns only to the
  // treasury that funded it, even if a different mind now controls the shore.
  if(c.escrow>0){s.late.mother.biomass+=c.escrow;s.late.mother.spent-=c.escrow;q.spent-=c.escrow;c.escrow=0;}
  if(status==='completed')q.completed++;else q.failed++;
  remember(s,text,c.siteId,api,status==='completed'?'story':'warning');
  q.nextProposalAt=Math.max(q.nextProposalAt,s.elapsed+600);q.contract=null;
}
export function motherStrategyAction(s,action,p={},api={},ports={}){
  if(!actions.includes(action))return null;
  const q=s.lineage?.strategy;if(!q)return bad('Mother has not funded a supply strategy yet.');
  if(action==='mother-withdraw-access'){
    const c=q.contract;if(!c)return bad('There is no accepted supply commitment to withdraw.');
    closeContract(s,'withdrawn',api,`You withdraw the ${c.kind==='harvest'?'finite-feedstock concession':'boundary negotiations'} at ${at(s,c.siteId).name}. Unpaid compensation returns to Mother; completed work and negotiating fees are not refunded. No territory, successor mind or compact is changed.`);
    return good('The separate supply commitment is withdrawn without declaring war.');
  }
  const why=proposalReason(s);if(why)return bad(why);
  const offer=q.proposal,t=at(s,offer.siteId);
  if(action==='mother-decline-supply'){
    remember(s,`You decline Mother’s supply proposal at ${t.name}. Her ${offer.cost}-biomass approach is spent, and she must seek another source. Refusal alone does not authorize an intervention.`,t.id,api,'story');
    q.failed++;q.proposal=null;q.nextProposalAt=s.elapsed+900;return good('The proposal is declined; existing compacts and territorial rights remain unchanged.');
  }
  if(!supported(s,offer.sourceId,api))return bad('Restore the actual lineage supply nursery before accepting a material agreement.');
  if(action==='mother-supply-access'){
    if(t.owner||t.population>0||t.industry>0)return bad('This concession cannot offer civic industry or inhabitants without their own consent. Choose routed provision or a boundary agreement.');
    if(t.feedstock+EPS<600)return bad('The named home needs 600 actual remaining feedstock to quote this concession.');
    if(!pay(s,200))return bad('Mother needs 200 available biomass: 80 for the feeding extension and 120 earmarked as your compensation.');
    q.contract={id:offer.id,kind:'harvest',sourceId:offer.sourceId,siteId:t.id,fundingId:t.id,sourceKind:'site',sourceVesselId:null,startedAt:s.elapsed,duration:600,progress:0,capital:80,escrow:120,paid:0,harvested:0,upkeep:0};
    q.proposal=null;q.completed++;
    remember(s,`A finite concession at ${t.name} is accepted. Mother pays 80 biomass for a temporary feeding extension and earmarks 120 more. Up to 600 local feedstock now competes with your own production: each unit harvested pays you 0.2 biomass, and Mother must also fund 0.08 biomass/s of support. It expires after 600 seconds and cannot follow a change of mind or ownership.`,t.id,api,'story');
    return good('The capped feedstock concession is funded; compensation is paid only as actual feedstock moves.');
  }
  const amount=action==='mother-supply-deliver'?250:150,reason=paymentReason(s,p,ports,amount);if(reason)return bad(reason);
  const source=ports.paymentSource(s,{siteId:offer.siteId,...p,recipientId:offer.sourceId},amount);
  if(action==='mother-boundary'&&s.late.mother.biomass+EPS<150)return bad('Mother must also be able to fund her 150-biomass share of the boundary negotiations.');
  source.bank.biomass-=amount;s.stats.spent+=amount;
  if(action==='mother-supply-deliver'){
    s.late.mother.biomass+=amount;s.late.mother.earned+=amount;q.received+=amount;q.completed++;
    q.boundaries.push({siteId:t.id,until:s.elapsed+900,kind:'provision'});q.proposal=null;q.nextProposalAt=s.elapsed+900;
    remember(s,`250 biomass travels from ${source.kind==='ark'?'the ark at ':''}${source.site.name} to ${at(s,offer.sourceId).name}. Mother leaves ${t.name}’s feedstock untouched and defers supply requests there for 900 seconds. This delivery does not silently buy or rewrite a lineage compact.`,t.id,api,'story');
    return good('The supplied alternative preserves the named home’s local feedstock.');
  }
  pay(s,150);
  q.contract={id:offer.id,kind:'boundary',sourceId:offer.sourceId,siteId:t.id,fundingId:source.site.id,sourceKind:source.kind,sourceVesselId:source.kind==='ark'?(api.currentVesselId?.(s)||'vessel-1'):null,startedAt:s.elapsed,duration:120,progress:0,capital:150,escrow:0,paid:0,harvested:0,upkeep:0};q.proposal=null;
  remember(s,`Each side commits 150 biomass to 120 seconds of supported boundary negotiations for ${t.name}. Completion bars new supply claims there for 1,800 seconds. Keep the funding ${source.kind==='ark'?'ark at its agreed berth':'body under your authority'} and both ports operating; these fees are spent on the work, not transferred as tribute.`,t.id,api,'story');
  return good('Both shares are funded; the negotiated boundary now needs supported work.');
}
function projectReason(s,j,api){
  if(!held(s,at(s,j.sourceId)))return 'The paid project has lost its actual lineage source.';
  if(!supported(s,j.sourceId,api))return 'The lineage nursery has no functioning, paid local support.';
  if(j.kind==='survey'&&!at(s,j.sourceId).neighbors.includes(j.targetId))return 'The paid survey no longer has an adjacent path.';
  return '';
}
function contractReason(s,c,api,f){
  if(s.late.mother.opposed)return 'Open opposition suspends the separate supply commitment.';
  if(!controlled(s,at(s,c.siteId)))return 'The named home is no longer controlled by the consenting mind.';
  if(!supported(s,c.sourceId,api))return 'The actual lineage support nursery is unavailable.';
  if(!at(s,c.sourceId).neighbors.includes(c.siteId))return 'The agreed local route is unavailable.';
  if(c.kind==='boundary'){
    const ark=api.vesselBodyFor?.(s,c.sourceVesselId)||(!api.vesselBodyFor&&c.sourceVesselId==='vessel-1'?s.late.ark:null);
    if(c.sourceKind==='ark'&&(!ark?.built||ark.voyage||ark.location!==c.fundingId||ark.biomass<=0))return 'Return the funded ark to its negotiating berth with an operating reserve.';
    if(c.sourceKind==='site'&&(!controlled(s,at(s,c.fundingId))||(f?.siteRates?.[c.fundingId]?.maintenanceFactor??0)<.999))return 'Restore the funding body’s authority and paid operating service.';
  }
  return '';
}
function beginProject(s,source,kind,target,api){
  const d=kind==='research'?MOTHER_RECOVERY.find(x=>x.id===target):{cost:90,duration:90};
  if(!pay(s,d.cost))return false;
  const q=s.lineage.strategy;
  q.project={id:`mother-goal-${++q.serial}`,kind,sourceId:source.id,targetId:kind==='survey'?target:null,patternId:kind==='research'?target:null,cost:d.cost,duration:d.duration,progress:0,startedAt:s.elapsed};
  remember(s,kind==='research'?`Mother commits ${d.cost} biomass and ${d.duration} seconds of supported ancestral reconstruction at ${source.name} to ${d.name}. Your discoveries confer no knowledge on her.`:`Mother pays 90 biomass for a 90-second survey from ${source.name} toward ${at(s,target).name}. Knowledge arrives only if its supported work completes.`,source.id,api);
  return true;
}
export function motherStrategyTick(s,f,dt,api={}){
  const q=s.lineage.strategy,m=s.late.mother;if(!q)return;
  q.boundaries=q.boundaries.filter(x=>x.until>s.elapsed);
  const j=q.project;
  if(j){
    if(!held(s,at(s,j.sourceId))){q.lost+=j.cost;m.lost+=j.cost;q.failed++;q.project=null;q.nextPlanAt=s.elapsed+90;remember(s,`Mother loses the ${j.cost}-biomass ${j.kind} commitment with its source at ${at(s,j.sourceId).name}. No knowledge is recovered.`,j.sourceId,api,'warning');}
    else if(!projectReason(s,j,api)){
      j.progress=Math.min(j.duration,j.progress+dt);
      if(j.progress>=j.duration){
        if(j.kind==='research')q.discoveries.push(j.patternId);
        else if(!s.lineage.knowledge.includes(j.targetId))s.lineage.knowledge.push(j.targetId);
        q.completed++;q.project=null;q.nextPlanAt=s.elapsed+30;
        remember(s,j.kind==='research'?`Mother completes paid reconstruction of ${MOTHER_RECOVERY.find(x=>x.id===j.patternId).name}. Her next material goal must be funded separately.`:`Mother’s paid survey establishes an actual route to ${at(s,j.targetId).name}. It grants knowledge, not ownership or permission.`,j.sourceId,api);
      }
    }
  }
  const c=q.contract;
  if(c){
    const why=contractReason(s,c,api,f);
    if(!controlled(s,at(s,c.siteId))||!held(s,at(s,c.sourceId))||m.opposed){closeContract(s,'interrupted',api,`${why} The commitment ends; it does not transfer to another mind and no promised resource is confiscated.`);}
    else if(c.kind==='boundary'){
      if(!why)c.progress=Math.min(c.duration,c.progress+dt);
      if(c.progress>=c.duration){q.boundaries.push({siteId:c.siteId,until:s.elapsed+1800,kind:'boundary'});closeContract(s,'completed',api,`The paid boundary at ${at(s,c.siteId).name} is ratified for 1,800 seconds. Mother seeks supply elsewhere; neither side has surrendered its territory or changed its compact.`);}
    }else{
      const remaining=Math.min(dt,c.duration-c.progress);c.progress+=remaining;
      if(!why){
        const upkeep=Math.min(m.biomass,.08*remaining),factor=remaining>0?upkeep/(.08*remaining):0;
        if(upkeep>0){pay(s,upkeep);c.upkeep+=upkeep;}
        const t=at(s,c.siteId),harvest=Math.min(t.feedstock,600-c.harvested,c.escrow/.2,remaining*factor),fee=harvest*.2;
        loseFoodSourceCondition(s,`site:${t.id}:ecology`,harvest,t.feedstock);t.feedstock-=harvest;m.biomass+=harvest;m.earned+=harvest;q.harvested+=harvest;c.harvested+=harvest;
        c.escrow=Math.max(0,c.escrow-fee);c.paid+=fee;t.biomass+=fee;s.stats.gathered+=fee;s.totalGathered+=fee;
      }
      if(c.progress>=c.duration||c.harvested>=600-EPS)closeContract(s,'completed',api,`The finite concession at ${at(s,c.siteId).name} ends after ${c.harvested.toFixed(1)} actual feedstock and ${c.paid.toFixed(1)} compensation. Unpaid escrow returns to Mother; the local depletion remains real.`);
    }
  }
  const p=q.proposal;
  if(p&&(s.elapsed>=p.expiresAt||!controlled(s,at(s,p.siteId))||!held(s,at(s,p.sourceId))||m.opposed||s.lineage.compact?.status==='active')){
    q.proposal=null;q.failed++;q.nextProposalAt=s.elapsed+600;
    remember(s,`Mother withdraws the funded supply proposal at ${at(s,p.siteId).name} and must revise her next approach. No permission, tribute or declaration of war is inferred from silence.`,p.siteId,api);
  }
}
function planFleet(s,api,sources){
  if(!api.fleetAction||!api.fleetQuote||!api.fleetVessels)return;
  const q=s.lineage.strategy;
  const vessels=api.fleetVessels(s,'mother').filter(v=>v.lostAt===null);
  const empty=t=>!!t&&t.act===5&&!t.owned&&!t.owner&&!t.population&&!t.industry&&!t.ruined&&!t.lineage&&!daughterAt(s,t)&&!q.holdings.includes(t.id)&&s.lineage.knowledge.includes(t.id);
  const run=(action,p,text,siteId)=>{
    const quote=api.fleetQuote(s,action,p,api);if(!quote||quote.reason)return false;
    const result=api.fleetAction(s,action,p,api);if(!result?.ok)return false;
    remember(s,text,siteId,api);return true;
  };
  if(!vessels.length){
    if(!['mobility','closed_ecologies','ark_design','void_adaptation','stellar_navigation'].every(id=>q.discoveries.includes(id)))return;
    const source=sources.find(t=>t.neighbors.some(id=>empty(at(s,id))));if(!source)return;
    run('fleet-build',{actorId:'mother',siteId:source.id,role:'ark',reserve:400},`Mother commissions a paid inhabited ark at ${source.name}, using the same hull, construction and upkeep ledger as every other owner.`,source.id);return;
  }
  const vessel=vessels.find(v=>v.controllerId==='mother'&&v.body.built&&!v.body.voyage);if(!vessel)return;
  const body=vessel.body,here=at(s,body.location),p={actorId:'mother',vesselId:vessel.id};
  if(empty(here)&&body.biomass>=200){run('fleet-found',p,`Mother commits 200 carried biomass from ${vessel.id} to an actual landing at ${here.name}. Its future productive anatomy still has to be paid for.`,here.id);return;}
  const localPort=q.holdings.includes(here?.id),ready=sources.some(t=>t.id===here?.id);
  const unload=()=>run('fleet-unload',{...p,amount:body.biomass-200,reserve:200},`Mother unloads actual carried construction material at ${here.name}. The new port must pay for its own anatomy and upkeep from this local reserve.`,here.id);
  if(localPort&&!ready){if(body.biomass>200)unload();return;}
  if(!ready)return;
  const target=here.neighbors.map(id=>at(s,id)).filter(empty).sort((a,b)=>b.feedstock-a.feedstock)[0];if(!target){if(localPort&&body.biomass>400)unload();return;}
  if(body.biomass<1800-EPS){run('fleet-load',{...p,amount:1800-body.biomass,reserve:400},`Mother provisions ${vessel.id} at ${here.name} from her existing reserve for a paid continuation toward ${target.name}.`,here.id);return;}
  run('fleet-voyage',{...p,targetId:target.id},`Mother sends ${vessel.id} on a supplied passage from ${here.name} toward the surveyed, unclaimed shore at ${target.name}. Arrival grants no free founding capital.`,target.id);
}
export function planMotherStrategy(s,api={}){
  const q=s.lineage.strategy,m=s.late.mother;if(!q||m.stage==='distant'||s.elapsed<600)return;
  const sources=s.sites.filter(t=>supported(s,t.id,api));
  if(!sources.length)return;
  if(!q.project&&s.elapsed>=q.nextPlanAt){
    const pair=sources.flatMap(source=>source.neighbors.map(id=>({source,target:at(s,id)}))).find(x=>x.target?.act===5&&!s.lineage.knowledge.includes(x.target.id));
    if(pair)beginProject(s,pair.source,'survey',pair.target.id,api);
    else{
      const pattern=MOTHER_RECOVERY.find(d=>!q.discoveries.includes(d.id));
      if(pattern)beginProject(s,sources[0],'research',pattern.id,api);
    }
  }
  planFleet(s,api,sources);
  if(!m.opposed&&!s.lineage.compact&&!q.proposal&&!q.contract&&s.elapsed>=q.nextProposalAt){
    const pair=sources.flatMap(source=>source.neighbors.map(id=>({source,target:at(s,id)}))).filter(({target})=>controlled(s,target)&&target.act===5&&s.lineage.knowledge.includes(target.id)&&!q.boundaries.some(b=>b.siteId===target.id)).sort((a,b)=>b.target.feedstock-a.target.feedstock)[0];
    if(pair&&pay(s,60)){
      q.proposal={id:`mother-offer-${++q.serial}`,sourceId:pair.source.id,siteId:pair.target.id,createdAt:s.elapsed,expiresAt:s.elapsed+360,cost:60};
      remember(s,`Mother spends 60 biomass proposing supply access between ${pair.source.name} and ${pair.target.name}. Share a finite feeding ground for paid compensation, deliver 250 biomass instead, or fund a mutual boundary. The proposal lasts 360 seconds; silence is not consent or war.`,pair.target.id,api,'story');
    }
  }
}
export function motherStrategyView(s,api={},f={},ports={}){
  const q=s.lineage?.strategy||createMotherStrategy(),p=q.proposal,c=q.contract,j=q.project;
  const reason=p?proposalReason(s):'',supportedReason=p&&!supported(s,p.sourceId,api)?'The receiving nursery lacks functioning support.':'';
  const proposal=p?{...p,siteName:at(s,p.siteId).name,sourceName:at(s,p.sourceId).name,remaining:Math.max(0,p.expiresAt-s.elapsed),accessReason:reason||supportedReason||(at(s,p.siteId).owner||at(s,p.siteId).population>0||at(s,p.siteId).industry>0?'Civic production and residents cannot be offered without their own consent.':at(s,p.siteId).feedstock<600?'Keep 600 actual local feedstock available.':s.late.mother.biomass<200?'Mother needs 200 biomass for the paid extension and compensation escrow.':''),provisionReason:reason||supportedReason||paymentReason(s,{},ports,250),boundaryReason:reason||supportedReason||paymentReason(s,{},ports,150)||(s.late.mother.biomass<150?'Mother also needs 150 biomass for her share.':''),declineReason:reason}:null;
  return {fleet:(api.fleetVessels?.(s,'mother')||[]).map(v=>({id:v.id,role:v.role,status:v.lostAt!==null?'lost':v.body.voyage?'voyaging':v.body.built?'landed':'building',siteName:at(s,v.body.location)?.name||v.body.location,biomass:v.body.biomass,targetName:v.body.voyage?at(s,v.body.voyage.to)?.name:null})),discoveries:q.discoveries.map(id=>({id,name:MOTHER_RECOVERY.find(x=>x.id===id).name})),spent:q.spent,received:q.received,harvested:q.harvested,completed:q.completed,failed:q.failed,
    intent:motive(s,q),project:j?{...j,name:j.kind==='research'?MOTHER_RECOVERY.find(x=>x.id===j.patternId).name:`Survey ${at(s,j.targetId).name}`,sourceName:at(s,j.sourceId).name,reason:projectReason(s,j,api)}:null,proposal,contract:c?{...c,siteName:at(s,c.siteId).name,sourceName:at(s,c.sourceId).name,reason:contractReason(s,c,api,f)}:null,
    boundaries:q.boundaries.map(b=>({...b,siteName:at(s,b.siteId).name,remaining:Math.max(0,b.until-s.elapsed)})),history:q.history.slice(-6)};
}
function motive(s,q){
  if(s.late.mother.opposed)return 'Fund surviving support and recover the capacity to project force; hostility still requires paid bodies and a supplied route.';
  if(q.contract)return 'Honor the accepted material commitment while developing other paid sources; another mind cannot inherit this consent.';
  if(s.lineage?.compact?.status==='active')return 'Honor the exact existing compact while paying for independent research and supply capacity.';
  if(q.proposal)return 'Buy finite supply access without granting you control of the lineage, or negotiate a paid alternative.';
  return 'Survey actual neighboring routes, reconstruct inherited transport knowledge, and finance a continuing supply network.';
}

export function restoreMotherStrategy(raw,s){
  if(raw===undefined)return createMotherStrategy();
  const fail=()=>{throw new Error('Invalid Mother strategy memory.');};
  const shape=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||![Object.prototype,null].includes(Object.getPrototypeOf(o))||Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))fail();};
  const num=(n,min=0,max=1e12)=>{if(!Number.isFinite(n)||n<min||n>max)fail();return n;};
  const integer=(n,min=0,max=1e9)=>{num(n,min,max);if(!Number.isSafeInteger(n))fail();return n;};
  const one=(v,values)=>{if(!values.includes(v))fail();return v;};
  const site=v=>{if(typeof v!=='string'||!at(s,v)||at(s,v).act!==5)fail();return v;};
  const text=v=>{if(typeof v!=='string'||v.length>1000)fail();return v;};
  const q=createMotherStrategy(),legacy=raw.version===1;shape(raw,Object.keys(q).filter(k=>!legacy||k!=='access'));one(raw.version,[1,2]);if(!legacy&&raw.access===undefined)fail();q.access=restoreMotherAccess(legacy?undefined:raw.access,s);
  for(const k of ['nextPlanAt','nextProposalAt','spent','received','harvested','lost'])q[k]=num(raw[k]);
  for(const k of ['serial','completed','failed'])q[k]=integer(raw[k]);
  if(!Array.isArray(raw.discoveries)||raw.discoveries.length>MOTHER_RECOVERY.length||raw.discoveries.some((id,i)=>id!==MOTHER_RECOVERY[i].id))fail();q.discoveries=[...raw.discoveries];
  if(!Array.isArray(raw.holdings)||raw.holdings.length>s.sites.length||new Set(raw.holdings).size!==raw.holdings.length)fail();q.holdings=raw.holdings.map(id=>{site(id);if(at(s,id).lineage)fail();return id;});
  let accounted=q.discoveries.reduce((n,id)=>n+MOTHER_RECOVERY.find(d=>d.id===id).cost,0);
  const serial=(id,prefix)=>{if(typeof id!=='string'||!new RegExp(`^${prefix}[1-9]\\d*$`).test(id)||Number(id.slice(prefix.length))>q.serial)fail();return id;};
  if(raw.project!==null){
    const j=raw.project;shape(j,['id','kind','sourceId','targetId','patternId','cost','duration','progress','startedAt']);one(j.kind,['research','survey']);site(j.sourceId);
    const d=j.kind==='research'?MOTHER_RECOVERY.find(x=>x.id===j.patternId):{cost:90,duration:90};
    if(!d||j.kind==='research'&&(j.patternId!==MOTHER_RECOVERY[q.discoveries.length]?.id||j.targetId!==null)||j.kind==='survey'&&(j.patternId!==null||!at(s,j.sourceId).neighbors.includes(site(j.targetId))))fail();
    q.project={id:serial(j.id,'mother-goal-'),kind:j.kind,sourceId:j.sourceId,targetId:j.targetId,patternId:j.patternId,cost:one(j.cost,[d.cost]),duration:one(j.duration,[d.duration]),progress:num(j.progress,0,d.duration),startedAt:num(j.startedAt,0,s.elapsed)};accounted+=d.cost;
  }
  if(raw.proposal!==null){
    const p=raw.proposal;shape(p,['id','sourceId','siteId','createdAt','expiresAt','cost']);q.proposal={id:serial(p.id,'mother-offer-'),sourceId:site(p.sourceId),siteId:site(p.siteId),createdAt:num(p.createdAt,0,s.elapsed),expiresAt:num(p.expiresAt),cost:one(p.cost,[60])};
    if(p.expiresAt!==p.createdAt+360||!at(s,p.sourceId).neighbors.includes(p.siteId))fail();accounted+=p.cost;
  }
  if(raw.contract!==null){
    const c=raw.contract;shape(c,['id','kind','sourceId','siteId','fundingId','sourceKind','sourceVesselId','startedAt','duration','progress','capital','escrow','paid','harvested','upkeep']);one(c.kind,['harvest','boundary']);
    q.contract={id:serial(c.id,'mother-offer-'),kind:c.kind,sourceId:site(c.sourceId),siteId:site(c.siteId),fundingId:site(c.fundingId),sourceKind:one(c.sourceKind,['site','ark']),sourceVesselId:c.sourceVesselId,startedAt:num(c.startedAt,0,s.elapsed),duration:one(c.duration,[c.kind==='harvest'?600:120]),progress:num(c.progress,0,c.duration),capital:one(c.capital,[c.kind==='harvest'?80:150]),escrow:num(c.escrow,0,120),paid:num(c.paid,0,120),harvested:num(c.harvested,0,600),upkeep:num(c.upkeep)};
    if(c.sourceKind==='ark'&&(typeof c.sourceVesselId!=='string'||!/^vessel-[1-9]\d*$/.test(c.sourceVesselId))||c.sourceKind==='site'&&c.sourceVesselId!==null||!at(s,c.sourceId).neighbors.includes(c.siteId)||c.fundingId!==c.sourceId&&!at(s,c.sourceId).neighbors.includes(c.fundingId)||c.kind==='harvest'&&(c.sourceKind!=='site'||c.fundingId!==c.siteId||Math.abs(c.escrow+c.paid-120)>1e-6||Math.abs(c.harvested*.2-c.paid)>1e-6||c.harvested>c.progress+EPS||c.upkeep>.08*c.progress+EPS)||c.kind==='boundary'&&(c.escrow||c.paid||c.harvested||c.upkeep)||q.proposal)fail();
    accounted+=c.capital+c.escrow+c.paid+c.upkeep;
    if(c.harvested>q.harvested+EPS)fail();
  }
  if(!Array.isArray(raw.boundaries)||raw.boundaries.length>s.sites.length||new Set(raw.boundaries.map(b=>b.siteId)).size!==raw.boundaries.length)fail();
  q.boundaries=raw.boundaries.map(b=>{shape(b,['siteId','until','kind']);return {siteId:site(b.siteId),until:num(b.until,0,s.elapsed+1800),kind:one(b.kind,['boundary','provision'])};});
  if(!Array.isArray(raw.history)||raw.history.length>24)fail();q.history=raw.history.map(h=>{shape(h,['time','siteId','text']);return {time:num(h.time,0,s.elapsed),siteId:h.siteId===null?null:site(h.siteId),text:text(h.text)};});
  if(q.spent+EPS<accounted||q.received%250||q.lost>q.spent+EPS||q.spent>s.late.mother.spent+EPS||q.harvested+q.received>s.late.mother.earned+EPS||q.lost>s.late.mother.lost+EPS)fail();
  return q;
}
