import {localHabitatExternalFood} from './local-habitat.js';
import {recordLifeAccountOutcome} from './life-account.js';
const source = {sourceSystem:'encounter',sourceId:'first-visitor',eventId:'consumed'};
const matching = s => (s.lifeAccount?.receipts || []).filter(e => e.sourceSystem===source.sourceSystem && e.sourceId===source.sourceId && e.eventId===source.eventId);
const fail = () => {throw new Error('The first visitor consumption receipt does not reconcile.');};
/** The visitor is not a resident of the encounter site. No local population,
 * captives, ground stock or certified strip-harvest output is created/debited. */
export function consumeEncounterVisitor(s,site,{fromCustody=false}={}) {
  if(s.visitorCustody&&(!fromCustody||s.visitorCustody.state!=='held'||s.visitorCustody.siteId!==site?.id))return {ok:false,message:'Resolve the living visitor through the custody decision; released people cannot be consumed again.'};
  if(fromCustody&&!s.visitorCustody)return {ok:false,message:'There is no held visitor to process.'};
  if(s.flags?.visitorLost || s.encounterConsumption || matching(s).length)return {ok:false,message:'This visitor has already been consumed.'};
  if(!site || !s.sites.includes(site) || !site.owned || site.ruined || !(site.health>0))return {ok:false,message:'A living local body must receive the visitor.'};
  const event={...source,at:s.elapsed,siteId:site.id,domainId:null,outcome:'consumed',people:1,coercive:true,legacyLossRef:null};
  const result=recordLifeAccountOutcome(s,event);if(!result.ok || result.duplicate)return {ok:false,message:result.message||'This visitor has already been consumed.'};
  const delayed=Boolean(s.localHabitat?.started);
  s.encounterConsumption={version:delayed?2:1,sourceId:'first-visitor',people:1,deaths:1,yieldedKg:45,siteId:site.id,at:s.elapsed,legacy:false};
  s.flags.visitorLost=true;if(delayed)localHabitatExternalFood(s,45);else{site.biomass+=45;s.totalGathered+=45;s.stats.gathered+=45;}
  return {ok:true,receipt:{...s.encounterConsumption}};
}
/** Old visitorLost is direct evidence of the unique attack, not permission to
 * invent an old time/location or to credit its already-awarded food again. */
export function restoreEncounterConsumption(raw,s) {
  const events=matching(s);
  if(raw===undefined || raw===null){
    if(!s.flags?.visitorLost){if(events.length)fail();return null;}
    if(events.length)fail();
    return {version:1,sourceId:'first-visitor',people:1,deaths:1,yieldedKg:45,siteId:null,at:null,legacy:true};
  }
  const keys=['version','sourceId','people','deaths','yieldedKg','siteId','at','legacy'];
  if(!raw || typeof raw!=='object' || Array.isArray(raw) || Object.keys(raw).length!==keys.length || keys.some(k=>!Object.hasOwn(raw,k)) || !s.flags?.visitorLost || ![1,2].includes(raw.version) || raw.sourceId!=='first-visitor' || raw.people!==1 || raw.deaths!==1 || raw.yieldedKg!==45 || typeof raw.legacy!=='boolean')fail();
  if(raw.legacy){if(raw.siteId!==null || raw.at!==null || events.length)fail();}
  else {
    if(!s.sites.some(t=>t.id===raw.siteId) || !Number.isFinite(raw.at) || raw.at<0 || raw.at>s.elapsed || events.length!==1)fail();
    const e=events[0];if(e.at!==raw.at || e.siteId!==raw.siteId || e.outcome!=='consumed' || e.people!==1 || e.domainId!==null || !e.coercive || e.legacyLossRef!==null)fail();
  }
  if(raw.version===2&&(raw.legacy||!s.localHabitat?.started||s.localHabitat.externalInputKg!==45||s.localHabitat.siteId!==raw.siteId))fail();
  return {...raw};
}
export function encounterConsumptionView(s) {
  const r=s.encounterConsumption;
  if(!s.flags?.visitorLost)return null;
  return {...(r||{version:1,sourceId:'first-visitor',people:1,deaths:1,yieldedKg:45,siteId:null,at:null,legacy:true}),label:'First visitor consumed',populationScope:s.visitorCustody?.state==='consumed'?'One external visitor removed from living custody by explicit processing. Local residents are unchanged.':'One visitor; home region unknown. Local residents and captives are unchanged.',materialSource:'The visitor, not local ground feedstock.',historyNote:r?.version===2?'One person died. 45 kg of raw organic material entered digestion once; usable biomass arrives only as the gut processes it, with metabolic waste.':r&&!r.legacy?'One person died. 45 kg of usable food was received once.':'This older life records the visitor’s death and the original 45 kg food award; its exact time and place were not recorded. No food was added during migration.'};
}
