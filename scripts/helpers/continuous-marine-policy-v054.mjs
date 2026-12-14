/** Finite bootstrap continuation from this life's actual paid Southern Ocean
 * probe. No departure forecast is genetic evidence and no regional bank is
 * interchangeable with planetary reserves. */
import {getView,quotePlanetaryInvasion} from '../../src/engine.js';
const rows=x=>Array.isArray(x)?x:[];
const stop=(reason,extra={})=>({stop:reason,milestone:'planetary-marine-current-review',...extra});
/** One ordinary paid neighboring crossing after the returned sample, native
 * studies and source-local expression. The probe itself supplied no route. */
export function continuousSouthernCrossing(s,v,{quote=quotePlanetaryInvasion,continueAfterCrossing=false}={}){
 const fromId='an_refuges',toId='ocn_southern',m=s.planetaryMetabolism;
 const command=(action,payload,why,desktop=false)=>{const q=quote(s,action,payload);return q?.ok?{action,payload,quote:q,desktop,why}:stop('Current ordinary marine crossing quote is blocked.',{actionReviewed:action,blockers:[q?.reason||'No native quote']});};
 const destination=m?.nodes?.[toId];
 if(destination){
  if(!(Object.values(destination.roles||{}).reduce((n,x)=>n+x,0)>0))return stop('The actual destination founder has no surviving mature tissue.');
  if(!rows(destination.expressions).some(e=>e.id==='marine-circulation'))return command('planetary-metabolism-adapt',{theaterId:toId,capability:'marine-circulation'},'Pay the arrived ocean body’s own marine expression; the source refit was not copied with its cargo.');
  if(!(destination.operatingFactor>=.999&&destination.maintainedSeconds>0))return {wait:true,why:'The genuinely arrived and locally expressed ocean body needs its native paid supply step.'};
  if(continueAfterCrossing)return null;
  return {stop:'The ordinary paid founder has arrived through its real artery and operates with its own marine expression. Review actual ocean source access, territorial force and shared cognition.',milestone:'planetary-ordinary-marine-crossing'};
 }
 const cargo=rows(m?.shipments).filter(sh=>sh.fromId===fromId&&sh.toId===toId&&sh.kind==='tissue');
 if(cargo.some(sh=>sh.status==='travelling'))return {wait:true,why:'The actual paid founder is loading and traversing its ordinary physical artery; no destination anatomy is credited early.'};
 if(cargo.length)return stop('The existing founder cargo ended without a living destination body; inspect the actual return/loss before any new commitment.');
 const link=rows(m?.links).find(l=>[l.fromId,l.toId].includes(fromId)&&[l.fromId,l.toId].includes(toId)&&(l.passageId||'surface')==='surface');
 if(!link)return command('planetary-metabolism-link',{fromId,toId,capitalKg:100000},'Build one actual100000kg ordinary sea artery: the current native quote gives1527kg/s rather than a tiny repeated loading bottleneck.');
 if(!link.enabled)return stop('The actual ordinary sea artery is held; inspect its supply and threat before resuming.');
 if(rows(link.constructionBroods).length)return {wait:true,why:'The paid sea artery must finish its actual biological development and construction work before the founder is dispatched.'};
 if(!(link.capitalKg>0))return stop('The actual sea artery has no surviving mature carrying tissue.');
 return command('planetary-metabolism-found',{fromId,linkId:link.id,capitalKg:200000,fuelKg:60000,reserveKg:50000,profile:'balanced'},'Move an actual200000kg mature founder with60000kg carried fuel and50000kg reserve through this existing paid artery, retaining the source body.',true);
}
export function continuousMarineStudyDecision(s,v,{quote=quotePlanetaryInvasion,readHome=state=>getView({...structuredClone(state),selectedSite:'hollow'}),continueAfterCrossing=false}={}){
 const mission=rows(s.planetaryWar?.knowledge?.records).find(r=>r.kind==='sample'&&r.sourceTheaterId==='an_refuges'&&r.sourceId==='southern-abyssal-web');
 if(!mission)return null;
 if(['lost','recalled'].includes(mission.status))return stop('The actual paid deep probe did not return a usable sample; inspect its native loss/return receipt.');
 const body=s.planetaryMetabolism?.nodes?.an_refuges;
 if(!body)return stop('The actual probe source body no longer exists.');
 if(rows(body.expressions).some(e=>e.id==='marine-circulation'))return continuousSouthernCrossing(s,v,{quote,continueAfterCrossing});
 const home=rows(s.sites).find(t=>t.id==='hollow'&&t.owned&&!t.ruined&&t.health>0);
 if(!home)return stop('The actual native home study payer is unavailable.');
 const learned=new Set(rows(s.hiveMutations?.learned).map(x=>x.id)),costs={armor:18,abyssal_frames:160,'marine-circulation':2400};
 const outstanding=Object.entries(costs).filter(([id])=>!learned.has(id)&&!rows(s.hiveMutations?.jobs).some(j=>j.id===id)).reduce((n,[,kg])=>n+kg,0);
 const command=(action,payload,why)=>{const q=quote(s,action,payload);return q?.ok?{action,payload,quote:q,desktop:false,why}:null;};
 let fundingWait=false;
 if(home.biomass<outstanding+500){
  const cargo=rows(s.planetaryMetabolism?.shipments).filter(sh=>sh.kind==='native-body-supply'&&sh.fromId==='an_refuges'&&sh.siteId==='hollow');
  const delivered=rows(s.planetaryMetabolism?.exports).some(e=>e.purpose==='native-body-supply'&&e.theaterId==='an_refuges'&&e.siteId==='hollow');
  if(cargo.some(sh=>sh.status==='travelling'))fundingWait=true;
  else if(delivered||cargo.length)return stop('The one paid home cargo no longer covers the actual study costs; inspect the real arrival/loss and local upkeep rather than duplicating a shipment.');
  else {
   const guard=rows(s.planetaryMetabolism?.reservations).find(r=>r.status==='reserved'&&r.sourceTheaterId==='an_refuges'&&r.garrisonSiteId==='hollow');
   if(!guard){const d=command('planetary-invasion-garrison',{theaterId:'an_refuges',siteId:'hollow',defenseKg:1000,fuelKg:1000},'Station a real exclusive boundary body at the actual home receiver before physical study-funding freight.');return d||stop('The exact home garrison quote is unavailable.');}
   const payload={theaterId:'an_refuges',siteId:'hollow',amountKg:3000},q=quote(s,'planetary-metabolism-supply-site',payload);
   if(q?.ok)return {action:'planetary-metabolism-supply-site',payload,quote:q,desktop:false,why:'Send one actual 3000 kg cargo into the native home study payer through paid loading and travel; nothing is spendable before arrival.'};
   if(s.elapsed<guard.garrisonArrivalAt)fundingWait=true;
   else return stop('The arrived home guard does not admit the current physical cargo.',{blockers:[q?.reason||'No cargo quote']});
  }
 }
 const homeView=readHome(s);
 for(const id of Object.keys(costs)){
  if(learned.has(id))continue;
  if(rows(s.hiveMutations?.jobs).some(j=>j.id===id))return {wait:true,why:'The actual paid native genetic study is still doing its work at home.'};
  const node=rows(homeView.hiveMutations?.nodes).find(n=>n.id===id),q=node?.quote;
  if(q?.kind==='learn'&&q.siteId==='hollow'&&!q.reason)return {action:'hive-mutation',payload:{kind:'learn',id,siteId:'hollow'},why:'Study the current quoted genetic evidence using only the actual local home bank.'};
  if(fundingWait||['outbound','survey','returning'].includes(mission.status))return {wait:true,why:fundingWait?'Actual home funding is still crossing its paid guard/cargo route.':'The real pressure probe must return its analyzed specimen before deeper genetics can be studied.'};
  return stop('Current returned evidence or local study prerequisites remain unavailable.',{blockers:[q?.reason||'No current local study quote']});
 }
 const d=command('planetary-metabolism-adapt',{theaterId:'an_refuges',capability:'marine-circulation'},'Express the actually learned marine body plan using this field body’s quoted local fuel; knowledge alone grants no crossing.');
 return d||stop('The learned marine pattern still lacks an affordable actual local expression quote.');
}

/** First continental approach from the actually grown Southern Ocean body.
 * The threshold is this QA strategy's staging budget, not a native unlock. */
export function continuousSouthernLandfall(s,v,{quote=quotePlanetaryInvasion}={}){
 const fromId='ocn_southern',toId='sa_southern',m=s.planetaryMetabolism,r=m?.nodes?.[fromId];
 if(!r)return null;
 const destination=m.nodes?.[toId];
 if(destination){
  if(!(Object.values(destination.roles||{}).reduce((n,x)=>n+x,0)>0))return stop('The real continental founder has no surviving mature anatomy.');
  if(!(destination.operatingFactor>=.999&&destination.maintainedSeconds>0))return {wait:true,why:'The physically arrived continental founder must pay its actual first supply and command step.'};
  return {stop:'The paid Southern Cone founder has actually arrived. Inspect current continental defenders, finite source, anatomical capacity and next native war quote.',milestone:'planetary-first-continental-founder'};
 }
 const link=rows(m.links).find(l=>[l.fromId,l.toId].includes(fromId)&&[l.fromId,l.toId].includes(toId)&&(l.passageId||'surface')==='surface');
 const staged=Object.values(r.roles||{}).reduce((n,x)=>n+x,0)>=10000000&&r.reserveKg>=10000000;
 if(!link&&!staged)return null;
 const command=(action,payload,why)=>{const q=quote(s,action,payload);return q?.ok?{action,payload,quote:q,desktop:false,why}:stop('The actual first continental approach is blocked.',{actionReviewed:action,blockers:[q?.reason||'No native quote']});};
 if(r.commitment!=='hold')return command('planetary-metabolism-hold',{theaterId:fromId},'Hold further ocean absorption while its actual paid broods mature and a bounded continental founder travels; retain all existing matter and local human resistance.');
 const cargo=rows(m.shipments).filter(sh=>sh.fromId===fromId&&sh.toId===toId&&sh.kind==='tissue');
 if(cargo.some(sh=>sh.status==='travelling'))return {wait:true,why:'The actual continental founder is loading and travelling through its paid route; local human resistance is not erased by dispatch.'};
 if(cargo.length)return stop('The continental founder ended without an arrived living body; inspect real loss or return before retrying.');
 if(!link)return command('planetary-metabolism-link',{fromId,toId,capitalKg:2000000},'Pay one2Mkg ordinary continental approach artery from the actual ocean reserve; current quote is6048km and about9920kg/s after maturation, not free geographic reach.');
 if(!link.enabled)return stop('The continental artery is disabled; inspect its actual supply or blockade.');
 if(rows(link.constructionBroods).length||rows(r.broods).length)return {wait:true,why:'Existing paid source broods and the new artery must finish real maturation/work before this deliberate new force commitment.'};
 if(!(link.capitalKg>0))return stop('The actual continental artery has no surviving mature tissue.');
 return command('planetary-metabolism-found',{fromId,linkId:link.id,capitalKg:2000000,fuelKg:500000,reserveKg:500000,profile:'balanced'},'Dispatch an actual2Mkg balanced founder with500kfuel and500kreserve over this current ordinary route; the source keeps its existing neural and defensive body.');
}
