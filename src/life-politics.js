import { territorialAccess, activeDaughters, daughterAt, agreementAccess } from './governance.js';
import { federationRoute } from './federation.js';
import { withVessel, vesselUpkeep } from './fleet-state.js';
import { LIFE_PATHS, LIFE_POLICIES, LIFE_DILEMMAS } from './life-politics-content.js';
export { LIFE_PATHS, LIFE_POLICIES, LIFE_DILEMMAS } from './life-politics-content.js';

const at=(s,id)=>s.sites.find(x=>x.id===id), mind=(s,id)=>s.campaign.daughters.find(x=>x.id===id);
const good=(message='',extra={})=>({ok:true,message,...extra}), bad=message=>({ok:false,message});
const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
const finite=(n,max=1e12)=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=max;
const state=s=>s.lifePolitics;
const policyChoice=p=>Object.hasOwn(LIFE_POLICIES,p.id)?LIFE_POLICIES[p.id].choices.find(c=>c.id===p.choice):null;
const reserve=site=>Math.max(80,site?.reserve||0);
const occupation=(s,id)=>(s.forces?.occupations||[]).find(o=>o.siteId===id&&o.actorId==='player');
const civicId=(s,site)=>occupation(s,site?.id)?.previousOwner||site?.owner||null;
const own=(s,site,api={})=>!!site?.owned&&site.health>0&&!daughterAt(s,site)&&site.owner!=='sibling'&&!api.authorityReason?.(s,site)&&(!s.campaign.factions[site.owner]||site.administration==='rule'||!!territorialAccess(s,site));
const supplied=(f,id)=>(f.siteRates?.[id]?.service||0)>=.999&&(f.siteRates?.[id]?.maintenanceFactor??1)>=.999;
const groupAt=(s,id,actor='player')=>(s.forces?.groups||[]).filter(g=>g.actorId===actor&&g.location.kind==='site'&&g.location.siteId===id&&g.capital?.length&&g.biomass>0);
const watchAlive=(s,r)=>['player',r.daughterId].every(actor=>(r.groupIds||[]).some(id=>groupAt(s,actor==='player'?r.sourceId:r.siteId,actor).some(g=>g.id===id)));
const record=(s,path,text,extra={})=>{const row={time:s.elapsed,path,text,...extra};state(s).history.push(row);state(s).history=state(s).history.slice(-120);};
const blankPolicy=id=>({id,choice:'off',sourceId:null,targetId:null,daughterId:null,funded:false,paid:0,clock:0,changedAt:0,reason:''});
export function createLifePolitics(){return {version:1,policies:Object.fromEntries(Object.keys(LIFE_POLICIES).map(id=>[id,blankPolicy(id)])),projects:{},dilemmas:{},claims:[],history:[]};}
function claim(s,path,kind,sourceId,targetId,parties,amount,note){
  state(s).claims.push({time:s.elapsed,path,kind,sourceId,targetId,parties:[...new Set(parties.filter(Boolean))],amount,note});
  // This ledger retains the latest transitions; the actual ownership ledgers are never rewritten.
  if(state(s).claims.length>500)state(s).claims.shift();
}
function policyReason(s,p,api={},f=null){
  const d=LIFE_POLICIES[p.id],choice=policyChoice(p),source=at(s,p.sourceId),target=at(s,p.targetId);
  if(!choice)return p.choice==='off'?'This policy is paused.':'Choose a known policy.';
  if(!own(s,source,api))return 'Restore lawful command of the named paying source. Its commitment remains recorded.';
  if(!target?.owned||target.health<=0)return 'The named beneficiary no longer has a functioning body.';
  if(d.path!=='commonwealth'&&source.id!==target.id)return 'This local policy must be funded where its work happens.';
  if(d.path!=='commonwealth'&&!own(s,target,api))return 'A change of authority suspended this policy; it did not transfer the new owner’s reserves.';
  if(['ecology','measured','pulse','infrastructure'].includes(choice.effect)&&!s.regionalDevelopment?.regions[target.id])return 'Choose a region with an actual ecological and infrastructure ledger for this policy.';
  if(d.path==='dominion'&&(!occupation(s,target.id)||target.population<=0||!s.campaign.factions[civicId(s,target)]))return 'Choose an inhabited occupied region with its original civic treasury.';
  if(d.path==='partnership'&&(!target.owner||target.population<=0||target.administration==='rule'||!territorialAccess(s,target)))return 'Restore this inhabited civic owner’s actual access and service agreement.';
  if(d.path==='commonwealth'){
    const daughter=mind(s,p.daughterId);
    if(!daughter||!activeDaughters(s).includes(daughter)||daughterAt(s,target)?.id!==daughter.id)return 'The named daughter must still control her own participating body.';
    if(!federationRoute(s,source.id,target.id,{daughterId:daughter.id}))return 'Restore the real consenting route between the named parent and daughter bodies.';
    if(choice.effect==='council'&&!(s.governance?.agreements||[]).some(a=>a.kind==='daughter-compact'&&a.status==='active'&&a.participants.includes(daughter.id))&&!(s.federation?.records||[]).some(r=>r.kind==='trade'&&r.status==='active'&&r.arrears===0&&r.daughterId===daughter.id&&r.sourceId===source.id&&r.siteId===target.id&&r.consents.player&&r.consents.daughter))return 'Negotiate a real daughter compact or complete reciprocal exchange before funding its continuing council.';
    if(choice.effect!=='grant'&&(daughter.loyalty<60||daughter.grievance>35))return 'She withholds continuing council and defense assent until loyalty reaches 60 and grievance is at most 35.';
    if(p.id==='defense'&&!(s.federation?.records||[]).some(r=>r.kind==='security'&&r.status==='completed'&&r.arrears===0&&r.daughterId===daughter.id&&r.sourceId===source.id&&r.siteId===target.id&&r.consents.player&&r.consents.daughter&&watchAlive(s,r)))return 'Fund and maintain a real shared border watch at these two bodies first.';
  }
  if(['readiness','shared-watch'].includes(choice.effect)&&!groupAt(s,source.id).length)return 'Keep an existing paid, provisioned player formation at the named source.';
  if(f&&(!supplied(f,source.id)||!supplied(f,target.id)))return 'Restore the promised local power and maintenance before this extra policy can operate.';
  return '';
}
function changePolicy(s,id,choice,p,api,f){
  const def=LIFE_POLICIES[id],old=state(s).policies[id];if(!Object.hasOwn(LIFE_POLICIES,id)||!old)return bad('Choose a known continuing policy.');
  if(choice==='off'){
    if(old.choice!=='off')claim(s,def.path,'policy-paused',old.sourceId,old.targetId,['player',old.daughterId,civicId(s,at(s,old.targetId))],old.paid,`Paused ${def.name}; existing construction, ships, population and civic shares remain where they are.`);
    old.choice='off';old.funded=false;old.clock=0;old.reason='This policy is paused.';old.changedAt=s.elapsed;return good('Policy paused. Already funded undertakings and other promises continue.');
  }
  const targetId=p.targetId||p.siteId||s.selectedSite,sourceId=def.path==='commonwealth'?(p.sourceId||api.home?.(s)?.id):targetId;
  const next={...old,choice,sourceId,targetId,daughterId:def.path==='commonwealth'?(p.daughterId||daughterAt(s,targetId)?.id||null):null,funded:false,clock:0,changedAt:s.elapsed,reason:''};
  const reason=policyReason(s,next,api,f);if(reason)return bad(reason);
  if(old.choice!=='off')claim(s,def.path,'policy-revised',old.sourceId,old.targetId,['player',old.daughterId,civicId(s,at(s,old.targetId))],old.paid,`${def.name} changed from ${old.choice}; no title or funded operation was cancelled.`);
  state(s).policies[id]=next;record(s,def.path,`${def.name}: ${choice} at ${at(s,targetId).name}.`);
  return good('The continuing local cost is now authorized. Revise or pause it at any time; underlying contracts remain separate.');
}
function pay(s,site,amount,recipient=null){
  if(site.biomass+1e-8<reserve(site)+amount)return false;
  site.biomass-=amount;s.stats.spent+=amount;
  if(recipient){recipient.biomass+=amount;recipient.earned=(recipient.earned||0)+amount;}
  return true;
}
function effect(s,p,choice,dt){
  const source=at(s,p.sourceId),target=at(s,p.targetId),region=s.regionalDevelopment?.regions[target.id],daughter=mind(s,p.daughterId);
  if(choice.effect==='ecology'&&region)region.ecology=clamp(region.ecology+.0003*dt);
  if(choice.effect==='repair')target.health=clamp(target.health+(choice.id==='shelter'?.0008:.0005)*dt);
  if(choice.effect==='measured'&&region)region.ecology=clamp(region.ecology+.0002*dt);
  if(choice.effect==='pulse'&&region)region.ecology=clamp(region.ecology-.0002*dt);
  if(choice.effect==='councils'){const o=occupation(s,target.id);if(o)o.resistance=clamp(o.resistance-.035*dt,0,100);}
  if(choice.effect==='infrastructure'&&region)region.infrastructure=clamp(region.infrastructure+.0003*dt);
  if(['readiness','shared-watch'].includes(choice.effect))for(const g of groupAt(s,source.id))g.readiness=clamp(g.readiness+.002*dt);
  if(['council','assurance'].includes(choice.effect)&&daughter)daughter.grievance=clamp(daughter.grievance-(choice.effect==='council'?.015:.01)*dt,0,100);
}
function seedGrant(s,p,api){
  if((s.federation?.records||[]).some(r=>r.kind==='aid'&&r.daughterId===p.daughterId&&r.sourceId===p.sourceId&&r.siteId===p.targetId&&['offered','funding','building','returning'].includes(r.status)))return bad('The previous named grant is still offered, travelling or returning.');
  if(!api.command)return bad('The ordinary paid aid command is unavailable.');
  const proposed=api.command(s,'federation-propose',{kind:'aid',direction:'out',daughterId:p.daughterId,sourceId:p.sourceId,siteId:p.targetId});
  if(!proposed?.ok)return proposed||bad('The daughter cannot accept a grant now.');
  const accepted=api.command(s,'federation-accept',{id:proposed.proposalId});
  if(!accepted?.ok){api.command(s,'federation-decline',{id:proposed.proposalId});return accepted||bad('The actual named source could not fund the grant.');}
  p.paid+=80;claim(s,'commonwealth','seed-grant',p.sourceId,p.targetId,['player',p.daughterId],80,'Paid aid remains in its actual federation freight ledger until delivered or returned.');return accepted;
}
export function lifePoliticsHarvestFactor(s,site){
  const p=s.lifePolitics?.policies.harvest,id=typeof site==='string'?site:site?.id,t=at(s,id);
  if(!p?.funded||p.targetId!==id||!own(s,t)||t.biomass<reserve(t)+(policyChoice(p)?.rate||0)*.25)return 1;
  return p.choice==='measured'?.8:p.choice==='pulse'?1.2:1;
}
function projectContext(s,path,p,api){
  const source=at(s,p.sourceId||p.siteId||s.selectedSite);if(!own(s,source,api))return {reason:'Choose a living, lawful parent source for the planning cost.'};
  if(source.biomass<reserve(source)+40)return {reason:'Keep 40 local biomass above the protected reserve for the planning assembly.'};
  let sites=[source.id],daughterId=null,targetId=p.targetId||null;
  if(path==='dominion'){
    sites=p.siteIds||s.sites.filter(t=>occupation(s,t.id)&&t.population>0&&own(s,t,api)).map(t=>t.id).slice(0,3);
    if(!Array.isArray(sites)||sites.length!==3||new Set(sites).size!==3||sites.some(id=>!occupation(s,id)||!(at(s,id)?.population>0)||!own(s,at(s,id),api)))return {reason:'Name three different inhabited regions actually under your supplied occupation.'};
  }
  if(path==='commonwealth'){
    const d=mind(s,p.daughterId)||activeDaughters(s).find(d=>d.status==='independent');
    if(!d||d.status!=='independent')return {reason:'The diaspora requires an actually independent daughter.'};
    daughterId=d.id;sites=[source.id,p.daughterSiteId||d.siteId];if(daughterAt(s,sites[1])?.id!==d.id)return {reason:'Choose a real holding of the named independent daughter.'};
  }
  if(targetId&&!at(s,targetId))return {reason:'Choose a real destination.'};
  return {source,sites,daughterId,targetId};
}
const hasPaidShares=r=>r&&r.consents?.player&&r.consents?.daughter&&r.contributions?.some(c=>c.actorId==='player'&&c.consumed>0)&&r.contributions?.some(c=>c.actorId===r.daughterId&&c.consumed>0);
function projectEvidence(s,path,j,api={},f={}){
  const fail=reason=>({ready:false,reason,evidence:[]}),pass=evidence=>({ready:true,reason:'',evidence});
  if(path==='host'){
    const vessels=(s.fleet?.vessels||[]).filter(v=>v.ownerId==='player'&&v.controllerId==='player'&&v.body.built&&v.body.capital>0);
    if(j.stage===0){const here=vessels.filter(v=>!v.body.voyage&&v.body.location===j.sourceId);return here.length>=2&&here.some(v=>v.role==='carrier')&&here.some(v=>v.role!=='carrier')?pass(here.map(v=>v.id)):fail('Bring at least two paid owned vessels to the planning shore, including a harvest carrier and an inhabited ark or brood vessel.');}
    const ids=j.milestones[0]?.evidence||[],fleet=ids.map(id=>vessels.find(v=>v.id===id));
    if(fleet.some(v=>!v))return fail('Restore the original independently paid fleet; lost or differently controlled ships cannot be replaced by a policy label.');
    if(j.stage===1){const cargo=(s.mobility?.cargo||[]).filter(c=>ids.includes(c.vesselId)&&c.sourceId===j.sourceId&&c.capital>0);return cargo.length?pass(cargo.map(c=>c.id)):fail('Pack at least one real installed organ into this fleet using the paid anatomy-packing operation. Its shore benefit disappears while packed.');}
    if(j.stage>=2&&!(s.mobility?.cargo||[]).some(c=>j.milestones[1].evidence.includes(c.id)&&ids.includes(c.vesselId)&&c.capital>0))return fail('Keep the named preserved paid anatomy aboard this fleet until the new shore is reached.');
    if(j.stage===2){const convoy=s.fleet.convoys.find(c=>ids.every(id=>c.vesselIds.includes(id))&&c.actorId==='player');return convoy&&fleet.every(v=>!v.body.voyage&&v.body.location===j.sourceId&&v.body.biomass>=300+240*vesselUpkeep(s,v.id))?pass([convoy.id,...ids]):fail('Form a real co-located convoy containing the named fleet and load each hold with at least 300 biomass plus 240 seconds of its own upkeep.');}
    const destination=at(s,j.targetId),moved=fleet.every(v=>!v.body.voyage&&v.body.location===j.targetId&&v.totals.passageSpent>(j.departureBaseline[v.id]||0));
    return destination&&destination.id!==j.sourceId&&destination.owned&&(destination.core||destination.organs.heart||destination.organs.stellar_heart)&&moved?pass([destination.id,...ids]):fail('Choose a different destination, sail the actual fleet there, and maintain or found a paid living shore. Packed anatomy and people retain their own manifests.');
  }
  if(path==='dominion'){
    const sites=j.siteIds.map(id=>at(s,id));
    if(sites.some(t=>!t||!occupation(s,t.id)||!own(s,t,api)||t.population<=0))return fail('All three named regions must retain inhabited local government and actual player occupation. Historic claims remain recorded.');
    if(j.stage===0)return sites.every(t=>s.dominion.regions[t.id]?.termsAt!==null&&s.dominion.regions[t.id]?.termsAt!==undefined)?pass(sites.map(t=>t.id)):fail('Fund and complete explicit service, extraction and autonomy terms in all three named regions.');
    if(j.stage===1)return sites.every(t=>supplied(f,t.id)&&groupAt(s,t.id).length&&occupation(s,t.id).resistance<=60)?pass(sites.flatMap(t=>groupAt(s,t.id).map(g=>g.id))):fail('Station real provisioned, paid formations in every named region, supply services and contain resistance below 60.');
    if(j.stage===2){const r=(s.strategicOperations?.jobs||[]).find(r=>r.kind==='connection'&&r.operationIds?.length===2&&r.operationIds.every(id=>(s.forces?.operations||[]).some(o=>o.id===id&&['moving','holding','fighting'].includes(o.status)))&&j.siteIds.includes(r.sourceId)&&j.siteIds.includes(r.targetId));return r?pass([r.id]):fail('Use the paid strategic connection-defense operation between two of these regions; each end needs its own stationed force and support.');}
    return j.uptime>=120?pass([...j.siteIds]):fail(`Maintain all three supplied, connected, garrisoned administrations for 120 seconds (${Math.floor(j.uptime)} served).`);
  }
  if(path==='partnership'){
    const groups=[['granary_canals','granary_commons'],['saltfront_refit','civic_catchments'],['meridian_rail','living_corridor']];
    const projects=(s.regionalDevelopment?.projects||[]).filter(r=>r.status==='active'&&r.arrears===0&&r.paid.player>0&&r.paid.institution>0&&territorialAccess(s,at(s,r.siteId))&&r.path.every(id=>at(s,id)?.administration!=='rule'&&(!at(s,id)?.owner||!!territorialAccess(s,at(s,id)))));
    if(j.stage<3){const r=projects.find(r=>groups[j.stage].includes(r.kind));return r?pass([r.id,...r.path]):fail(`Complete and maintain a jointly paid ${['food','water','transport'][j.stage]} project, with the actual civic contribution and continuing consent at every corridor node.`);}
    const named=j.milestones.flatMap(m=>m.evidence).filter(id=>id.startsWith('regional-')),chosen=projects.filter(r=>named.includes(r.id)),nodes=[...new Set(chosen.flatMap(r=>r.path))];
    return chosen.length===3&&nodes.length>=3&&chosen.every(r=>r.serviceSeconds>=120)&&nodes.filter(id=>at(s,id)?.owned).every(id=>supplied(f,id))?pass(nodes):fail('Keep all three named joint services active for 120 supplied seconds each across at least three actual regions. Withdrawal or damage suspends integration.');
  }
  const daughter=mind(s,j.daughterId),pair=r=>r.daughterId===j.daughterId&&r.sourceId===j.sourceId&&r.siteId===j.siteIds[1];
  if(daughter?.status!=='independent')return fail('The named daughter must retain independent decision rights. Earlier sponsorship and ownership claims persist.');
  if(j.stage<2){const kind=j.stage===0?'trade':'security',r=(s.federation?.records||[]).find(r=>r.kind===kind&&pair(r)&&r.status===(kind==='security'?'completed':'active')&&r.arrears===0&&hasPaidShares(r)&&(kind!=='security'||watchAlive(s,r)));return r?pass([r.id,...(r.groupIds||[])]):fail(`Fund and finish ${kind==='trade'?'reciprocal exchange stations':'a shared border watch'} at the named bodies. Both real contributions and her continuing consent are required.`);}
  const voyages=(s.federation?.voyages||[]).filter(r=>r.daughterId===j.daughterId&&r.playerOriginId===j.sourceId&&(!j.targetId||r.targetId===j.targetId)&&r.consents.player&&r.consents.daughter);
  if(j.stage===2){const r=voyages.find(r=>['sailing','landing','completed'].includes(r.status)&&r.paid.playerPassage>0&&r.paid.daughterPassage>0);return r?pass([r.id,r.playerVesselId,r.daughterVesselId,r.targetId]):fail('Negotiate and accept a real joint fleet voyage: your own ship, her own inhabited ship, separately funded passages and an unclaimed destination.');}
  const id=j.milestones[2]?.evidence[0],r=voyages.find(r=>r.id===id);
  return r?.status==='completed'&&r.paid.foundation===200&&r.paid.delivered>=80&&daughter.holdings.includes(r.targetId)?pass([r.id,r.targetId]):fail('Complete her actual 200-biomass landing and your delivered 80-biomass gift. Neither fleet consent nor a progress label transfers ownership.');
}
const OPERATIONS={
  host:['fleet-build','fleet-mobilize','fleet-load','fleet-convoy','fleet-voyage','fleet-found','mobility-pack','mobility-unpack','mobility-strip'],
  dominion:['dominion-terms','strategic-connection','creature','group-supply','group-move'],
  partnership:['regional-development-start','civic-pledge'],
  commonwealth:['federation-propose','federation-accept','federation-voyage-propose','federation-voyage-accept','fleet-build','fleet-load'],
};
export function lifePoliticsAction(s,action,p={},api={}){
  if(!action.startsWith('life-politics-'))return null;
  if(s.ending)return bad('This life has ended.');
  if(s.campaign.act<4)return bad('Continuing political lives open with the living world.');
  s.lifePolitics||=createLifePolitics();const f=api.forecast?.(s)||{};
  if(action==='life-politics-policy')return changePolicy(s,p.id,p.choice,p,api,null);
  const path=p.path;if(!Object.hasOwn(LIFE_PATHS,path))return bad('Choose Host, Dominion, Partnership or Commonwealth.');
  if(action==='life-politics-start'){
    if(state(s).projects[path])return bad('This signature undertaking is already recorded. Continue it; ownership and obligations survive transitions.');
    const c=projectContext(s,path,p,api);if(c.reason)return bad(c.reason);pay(s,c.source,40);
    state(s).projects[path]={path,sourceId:c.source.id,siteIds:c.sites,targetId:c.targetId,daughterId:c.daughterId,startedAt:s.elapsed,stage:0,status:'active',milestones:[],uptime:0,departureBaseline:{}};
    claim(s,path,'planning',c.source.id,c.targetId,['player',c.daughterId,...c.sites.map(id=>civicId(s,at(s,id)))],40,'The planning assembly is paid. Ships, regional treasuries and daughter holdings keep their existing titles.');
    record(s,path,`${LIFE_PATHS[path].project} begins at ${c.source.name}.`);return good('The planning assembly is paid. Each next milestone needs its own actual operation and evidence.');
  }
  if(action==='life-politics-dilemma'){
    if(state(s).dilemmas[path])return bad('This political dilemma has already been resolved; its continuing policy can still be revised.');
    const def=LIFE_DILEMMAS[path],choice=def.choices.find(c=>c.id===p.choice);if(!choice)return bad('Choose one of this dilemma’s actual alternatives.');
    const targetId=p.targetId||p.siteId||s.selectedSite,sourceId=path==='commonwealth'?(p.sourceId||api.home?.(s)?.id):targetId;
    const temp={...blankPolicy(choice.policy),choice:choice.choice,sourceId,targetId,daughterId:path==='commonwealth'?(p.daughterId||daughterAt(s,targetId)?.id||null):null};
    const reason=policyReason(s,temp,api,f);if(reason)return bad(reason);
    const source=at(s,sourceId),target=at(s,targetId),recipient=choice.transfer?s.campaign.factions[civicId(s,target)]:null;
    if(!pay(s,source,choice.cost,recipient))return bad(`Keep ${choice.cost} biomass above the protected reserve at the named paying body.`);
    const revised=changePolicy(s,choice.policy,choice.choice,{...p,targetId,sourceId,daughterId:temp.daughterId},api,null);if(!revised.ok)throw new Error('Political terms changed during an atomic decision.');
    if(!recipient)effect(s,temp,policyChoice(temp),30);
    state(s).dilemmas[path]={choice:choice.id,sourceId,targetId,daughterId:temp.daughterId,cost:choice.cost,time:s.elapsed};
    claim(s,path,'dilemma',sourceId,targetId,['player',temp.daughterId,civicId(s,target)],choice.cost,choice.text);record(s,path,`${def.title}: ${choice.text}`);
    return good(choice.text);
  }
  const j=state(s).projects[path];if(!j)return bad('Start the named signature undertaking first.');
  if(action==='life-politics-destination'){
    const target=at(s,p.targetId);if(!target?.discovered||target.id===j.sourceId)return bad('Choose a different discovered destination.');
    if(j.status==='completed'||j.stage>=3&&path==='commonwealth')return bad('This accepted or completed landing retains its named destination. Negotiate a different ordinary voyage separately.');
    j.targetId=target.id;return good('Destination recorded; passage and ownership still require the ordinary operations.');
  }
  if(action==='life-politics-checkpoint'){
    if(j.status==='completed')return bad('All physical milestones are recorded. Continuing promises remain active.');
    const proof=projectEvidence(s,path,j,api,f);if(!proof.ready)return bad(proof.reason);
    j.milestones.push({index:j.stage,time:s.elapsed,evidence:proof.evidence});
    if(path==='host'&&j.stage===0)j.departureBaseline=Object.fromEntries(proof.evidence.map(id=>[id,s.fleet.vessels.find(v=>v.id===id).totals.passageSpent]));
    if(path==='commonwealth'&&j.stage===2)j.targetId=proof.evidence.at(-1);
    claim(s,path,'milestone',j.sourceId,j.targetId,['player',j.daughterId,...j.siteIds.map(id=>civicId(s,at(s,id)))],0,`${LIFE_PATHS[path].milestones[j.stage]}: ${proof.evidence.join(', ')}. Original ownership and contribution ledgers remain binding.`);
    j.stage++;if(j.stage===4)j.status='completed';
    record(s,path,`${LIFE_PATHS[path].project}: ${LIFE_PATHS[path].milestones[j.stage-1]} recorded.`);
    return good(j.stage===4?'All four distinct material milestones are complete. Your continuing obligations and independent owners remain.':'Physical milestone verified.');
  }
  if(action==='life-politics-operation'){
    if(!OPERATIONS[path].includes(p.operation)||typeof api.command!=='function')return bad('Choose a supported ordinary operation for this way of life.');
    const args={...(p.args||{})};for(const key of ['siteId','sourceId','targetId','vesselId','role','organId','cargoId','id','daughterId','playerVesselId','daughterVesselId','kind','direction','amount','reserve','service','extraction','autonomy'])if(p[key]!==undefined)args[key]=p[key];
    for(const key of ['amount','reserve','extraction'])if(typeof args[key]==='string'&&args[key].trim()!=='')args[key]=Number(args[key]);
    for(const key of Object.keys(args))if(args[key]==='')delete args[key];
    if(args.actorId&&args.actorId!=='player')return bad('This project cannot impersonate another mind or command her assets.');
    args.actorId='player';args.siteId||=j.sourceId;
    if(['fleet-voyage','fleet-found'].includes(p.operation))args.targetId||=j.targetId;
    if(p.operation==='strategic-connection'){args.sourceId||=args.siteId;args.targetId||=j.siteIds.find(id=>id!==args.sourceId&&at(s,args.sourceId)?.neighbors.includes(id));args.groupIds||=groupAt(s,args.sourceId).filter(g=>!g.operationId).map(g=>g.id);args.targetGroupIds||=groupAt(s,args.targetId).filter(g=>!g.operationId).map(g=>g.id);args.support??=40;}
    if(p.operation==='fleet-convoy')args.vesselIds=p.vesselIds||j.milestones[0]?.evidence||[];
    if(p.operation==='federation-propose'){args.daughterId||=j.daughterId;args.sourceId||=j.sourceId;args.siteId=p.siteId||j.siteIds[1];}
    if(p.operation==='federation-voyage-propose'){args.daughterId||=j.daughterId;args.targetId||=j.targetId;}
    const run=()=>api.command(s,p.operation,args);
    return p.operation.startsWith('mobility-')&&args.vesselId?withVessel(s,args.vesselId,run)||bad('Choose an actual vessel.'):run();
  }
  return bad('Unknown continuing political instruction.');
}
/** Forecast rates are selected once against opening, local reserves. `available`
 * is biomass/s remaining after the engine's other scheduled local costs.
 * The engine subtracts sum(rate) * dt at each named source and adds stats.spent.
 * Pass the returned rows in f.lifePoliticsFunding to acknowledge that payment.
 */
export function lifePoliticsFunding(s,site,f={},api={},available=0,dt=.25){
  const target=typeof site==='string'?at(s,site):site;
  if(!s.lifePolitics||s.ending||!target||!finite(dt,3600)||dt<=0||!finite(available))return [];
  let remaining=Math.min(available,target.biomass/dt);const rows=[];
  for(const p of Object.values(state(s).policies)){
    const c=policyChoice(p);if(p.sourceId!==target.id||!c||c.effect==='grant'||policyReason(s,p,api,f))continue;
    const floor=c.effect==='assurance'?Math.max(160,reserve(target)):reserve(target);
    if(c.effect==='rebate'&&!s.campaign.factions[civicId(s,at(s,p.targetId))])continue;
    if(remaining+1e-8<floor/dt+c.rate)continue;
    rows.push({id:p.id,sourceId:p.sourceId,choice:p.choice,rate:c.rate});remaining-=c.rate;
  }
  return rows;
}
export function lifePoliticsTick(s,f,dt,api={}){
  if(!s.lifePolitics||s.ending||!finite(dt,3600)||dt<=0)return;
  const prepaid=Object.hasOwn(f,'lifePoliticsFunding'),payments=Array.isArray(f.lifePoliticsFunding)?f.lifePoliticsFunding:[];
  for(const p of Object.values(state(s).policies)){
    p.funded=false;if(p.choice==='off')continue;
    const c=policyChoice(p),matching=payments.filter(r=>r.id===p.id&&r.sourceId===p.sourceId&&r.choice===p.choice&&r.rate===c.rate);
    const paid=prepaid&&c.effect!=='grant'&&matching.length===1;
    if(paid)p.paid+=c.rate*dt;
    const reason=policyReason(s,p,api,f);p.reason=reason;if(reason)continue;
    const source=at(s,p.sourceId);
    if(c.effect==='grant'){
      p.clock=Math.min(120,p.clock+dt);if(p.clock>=120){const outcome=seedGrant(s,p,api);p.reason=outcome?.ok?'':outcome?.message||'The actual aid shipment could not be funded.';if(outcome?.ok)p.clock=0;}continue;
    }
    const recipient=c.effect==='rebate'?s.campaign.factions[civicId(s,at(s,p.targetId))]:null;
    if(c.effect==='rebate'&&!recipient){p.reason='Restore the actual recipient civic treasury.';continue;}
    if(prepaid){
      if(!paid){p.reason='No payment was allocated in the local forecast; this policy provides no unfunded advantage.';continue;}
      if(recipient){recipient.biomass+=c.rate*dt;recipient.earned=(recipient.earned||0)+c.rate*dt;}
    }else{
      const protectedAmount=c.effect==='assurance'?Math.max(160,reserve(source)):reserve(source),amount=c.rate*dt;
      if(source.biomass+1e-8<protectedAmount+amount){p.reason='The protected local reserve takes priority; this policy provides no unfunded advantage.';continue;}
      if(!pay(s,source,amount,recipient))continue;p.paid+=amount;
    }
    p.funded=true;effect(s,p,c,dt);
  }
  const j=state(s).projects.dominion;
  if(j?.status==='active'&&j.stage===3){const valid=j.siteIds.every(id=>own(s,at(s,id),api)&&occupation(s,id)&&at(s,id).population>0&&occupation(s,id).resistance<=60&&supplied(f,id)&&groupAt(s,id).length)&&j.siteIds.every(id=>id===j.siteIds[0]||!!api.route?.(s,j.siteIds[0],id));j.uptime=valid?Math.min(120,j.uptime+dt):0;}
}
export function lifePoliticsView(s,api={},f={}){
  const st=s.lifePolitics||createLifePolitics();
  return {available:s.campaign.act>=4,paths:Object.entries(LIFE_PATHS).map(([id,d])=>{
    const project=st.projects[id],proof=project&&project.status!=='completed'?projectEvidence(s,id,project,api,f):null;
    return {id,...d,policies:Object.entries(LIFE_POLICIES).filter(([,p])=>p.path===id).map(([key,p])=>({...p,...structuredClone(st.policies[key]),id:key,sourceName:at(s,st.policies[key].sourceId)?.name,targetName:at(s,st.policies[key].targetId)?.name,affected:[at(s,st.policies[key].targetId)?.population>0?`${Math.floor(at(s,st.policies[key].targetId).population).toLocaleString('en-US')} residents at ${at(s,st.policies[key].targetId).name}`:null,mind(s,st.policies[key].daughterId)?.name,s.campaign.factions[civicId(s,at(s,st.policies[key].targetId))]?.name].filter(Boolean),reason:st.policies[key].choice==='off'?'Paused':policyReason(s,st.policies[key],api,f)||st.policies[key].reason,choices:p.choices.map(c=>({...c}))})),project:project?{...structuredClone(project),next:project.stage<4?d.milestones[project.stage]:null,ready:!!proof?.ready,reason:proof?.reason||'',evidence:proof?.evidence||[]}:null,dilemma:{...LIFE_DILEMMAS[id],resolved:st.dilemmas[id]?structuredClone(st.dilemmas[id]):null},operations:[...OPERATIONS[id]]};}),claims:structuredClone(st.claims),history:structuredClone(st.history),sites:s.sites.filter(t=>t.discovered).map(t=>({id:t.id,name:t.name,controller:daughterAt(s,t)?.id||'player'})),daughters:activeDaughters(s).map(d=>({id:d.id,name:d.name,siteId:d.siteId})),vessels:(s.fleet?.vessels||[]).filter(v=>v.body.built).map(v=>({id:v.id,ownerId:v.ownerId,role:v.role,location:v.body.location})),commitments:'Every policy and paid undertaking remains separately binding across a mixed path or a change of government. Revising a label never transfers a city, daughter, vessel, population or paid share.'};
}

/** Native saves are strict. Legacy saves gain no policies, claims or milestones. */
export function restoreLifePolitics(raw,s,legacy=false){
  if(legacy)return createLifePolitics();
  const fail=()=>{throw new Error('Invalid continuing political-life ledger.');};
  const shape=(v,keys)=>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==keys.length||keys.some(k=>!Object.hasOwn(v,k)))fail();};
  const number=(v,max=1e12)=>{if(!finite(v,max))fail();};
  const time=v=>number(v,s.elapsed);
  const text=(v,max=2000)=>{if(typeof v!=='string'||v.length>max)fail();};
  const site=(id,nullable=false)=>{if(id===null&&nullable)return;if(typeof id!=='string'||!at(s,id))fail();};
  const actor=(id,nullable=false)=>{if(id===null&&nullable)return;if(id!=='player'&&!s.campaign.factions[id]&&!mind(s,id))fail();};
  const path=id=>{if(!Object.hasOwn(LIFE_PATHS,id))fail();};
  shape(raw,['version','policies','projects','dilemmas','claims','history']);if(raw.version!==1)fail();
  shape(raw.policies,Object.keys(LIFE_POLICIES));
  for(const [id,p]of Object.entries(raw.policies)){
    shape(p,Object.keys(blankPolicy(id)));if(p.id!==id||typeof p.funded!=='boolean'||!['off',...LIFE_POLICIES[id].choices.map(c=>c.id)].includes(p.choice))fail();
    number(p.paid,s.stats.spent+1e-6);number(p.clock,120);time(p.changedAt);text(p.reason);site(p.sourceId,true);site(p.targetId,true);actor(p.daughterId,true);
    if(p.choice!=='off'&&(!p.sourceId||!p.targetId)||p.funded&&(p.choice==='off'||p.paid<=0)||p.daughterId!==null&&!mind(s,p.daughterId))fail();
    if(LIFE_POLICIES[id].path!=='commonwealth'&&(p.daughterId!==null||p.sourceId!==p.targetId))fail();
    if(LIFE_POLICIES[id].path==='commonwealth'&&p.choice!=='off'&&!p.daughterId)fail();
    if(p.choice!=='grants'&&p.clock!==0)fail();
  }
  for(const map of [raw.projects,raw.dilemmas])if(!map||typeof map!=='object'||Array.isArray(map)||Object.keys(map).some(id=>!Object.hasOwn(LIFE_PATHS,id)))fail();
  for(const [id,j]of Object.entries(raw.projects)){
    shape(j,['path','sourceId','siteIds','targetId','daughterId','startedAt','stage','status','milestones','uptime','departureBaseline']);if(j.path!==id)fail();
    site(j.sourceId);site(j.targetId,true);actor(j.daughterId,true);time(j.startedAt);number(j.uptime,120);
    if(!Number.isInteger(j.stage)||j.stage<0||j.stage>4||!['active','completed'].includes(j.status)||j.status==='completed'!==(j.stage===4))fail();
    if(!Array.isArray(j.siteIds)||new Set(j.siteIds).size!==j.siteIds.length||j.siteIds.length!==({host:1,dominion:3,partnership:1,commonwealth:2}[id]))fail();j.siteIds.forEach(x=>site(x));
    if(id==='commonwealth'?!mind(s,j.daughterId):j.daughterId!==null)fail();
    if(!Array.isArray(j.milestones)||j.milestones.length!==j.stage)fail();
    let previous=j.startedAt;
    for(const [index,m]of j.milestones.entries()){
      shape(m,['index','time','evidence']);if(m.index!==index)fail();time(m.time);if(m.time<previous)fail();previous=m.time;
      if(!Array.isArray(m.evidence)||!m.evidence.length||m.evidence.length>100||new Set(m.evidence).size!==m.evidence.length)fail();for(const e of m.evidence){text(e,100);if(!/^[a-z0-9:_-]+$/.test(e))fail();}
    }
    if(!j.departureBaseline||typeof j.departureBaseline!=='object'||Array.isArray(j.departureBaseline))fail();
    if(id!=='host'||j.stage===0){if(Object.keys(j.departureBaseline).length)fail();}
    else{
      if(Object.keys(j.departureBaseline).length!==j.milestones[0].evidence.length||j.milestones[0].evidence.length<2)fail();
      for(const key of Object.keys(j.departureBaseline)){if(!j.milestones[0].evidence.includes(key)||!s.fleet?.vessels.some(v=>v.id===key))fail();number(j.departureBaseline[key]);}
    }
    if(j.uptime&&!(id==='dominion'&&j.stage>=3))fail();
    if(j.status==='completed'&&['host','commonwealth'].includes(id)&&!j.targetId)fail();
    if(id==='host'&&j.stage===4&&(j.milestones[3].evidence[0]!==j.targetId||!j.milestones[0].evidence.every(v=>j.milestones[3].evidence.includes(v))))fail();
    if(id==='commonwealth'&&j.stage>=3){const e=j.milestones[2].evidence,r=s.federation?.voyages.find(r=>r.id===e[0]);if(!r||r.daughterId!==j.daughterId||e[1]!==r.playerVesselId||e[2]!==r.daughterVesselId||e[3]!==j.targetId||r.targetId!==j.targetId)fail();if(j.stage===4&&(j.milestones[3].evidence[0]!==r.id||j.milestones[3].evidence[1]!==j.targetId))fail();}
  }
  for(const [id,d]of Object.entries(raw.dilemmas)){
    shape(d,['choice','sourceId','targetId','daughterId','cost','time']);const c=LIFE_DILEMMAS[id].choices.find(c=>c.id===d.choice);if(!c||d.cost!==c.cost)fail();site(d.sourceId);site(d.targetId);actor(d.daughterId,true);time(d.time);
    if(id==='commonwealth'?!mind(s,d.daughterId):d.daughterId!==null)fail();
  }
  if(!Array.isArray(raw.claims)||raw.claims.length>500||!Array.isArray(raw.history)||raw.history.length>120)fail();
  for(const c of raw.claims){shape(c,['time','path','kind','sourceId','targetId','parties','amount','note']);time(c.time);path(c.path);if(!['policy-paused','policy-revised','seed-grant','planning','dilemma','milestone'].includes(c.kind))fail();site(c.sourceId);site(c.targetId,true);number(c.amount);text(c.note);if(!Array.isArray(c.parties)||!c.parties.length||c.parties.length>10||new Set(c.parties).size!==c.parties.length)fail();c.parties.forEach(a=>actor(a));}
  for(const h of raw.history){shape(h,['time','path','text']);time(h.time);path(h.path);text(h.text);}
  // A milestone never creates capital. Its matching assembly/ownership record is mandatory.
  for(const [id,j]of Object.entries(raw.projects))if(!raw.claims.some(c=>c.path===id&&c.kind==='planning'&&c.amount===40&&c.time===j.startedAt)&&raw.claims.length<500)fail();
  return structuredClone(raw);
}
