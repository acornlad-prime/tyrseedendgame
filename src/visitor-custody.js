import {localHabitatRawFoodPreview} from './local-habitat.js';
import {recordLifeAccountOutcome} from './life-account.js';
import {consumeEncounterVisitor} from './encounter-consumption.js';
import {firstContactAttackReason} from './first-hunt.js';
const person='first-visitor';
const target=s=>s.sites?.find(t=>t.id===s.visitorCustody?.siteId);
const consumptionReceipts=s=>(s.lifeAccount?.receipts||[]).filter(r=>r.sourceSystem==='encounter'&&r.sourceId===person&&r.eventId==='consumed');
const failure=message=>({ok:false,message});
/** One external visitor, never an invented resident or a fabricated raid cohort.
 * This custody record owns the living person; the existing life account owns death. */
export function captureEncounterVisitor(s,site){
 if(s.visitorCustody||s.encounterConsumption||s.flags?.visitorLost||consumptionReceipts(s).length)return failure('This visitor already has an outcome.');
 if(s.firstContact?.version!==2||s.firstContact.hunt?.method!=='ambush')return failure('A completed concealed restraint is required to take the visitor alive.');
 const why=firstContactAttackReason(s);if(why)return failure(why);
 if(!site||!s.sites.includes(site)||site.id!==s.firstContact.siteId||!site.owned||site.ruined||!(site.health>0))return failure('The prepared living body must hold the visitor.');
 s.visitorCustody={version:1,sourceId:person,siteId:site.id,people:1,method:'ambush',state:'held',capturedAt:s.elapsed,resolvedAt:null};
 return {ok:true,message:'One visitor is restrained alive. No death or food has been recorded. Decide whether to process or release them.',custody:{...s.visitorCustody}};
}
export function visitorNeuralRetentionReason(s){const c=s.visitorCustody,t=target(s);return !c||c.state!=='held'?'There is no living visitor in custody.':!t||!t.owned||t.ruined||!(t.health>0)?'The actual holding body must survive to retain this person.':'';}
export function incorporateEncounterVisitor(s){
 const reason=visitorNeuralRetentionReason(s);if(reason)return failure(reason);const c=s.visitorCustody,event={sourceSystem:'encounter',sourceId:person,eventId:'incorporated',at:s.elapsed,siteId:c.siteId,domainId:null,outcome:'unified-living',people:1,coercive:true,legacyLossRef:null},candidate={...s};
 const recorded=recordLifeAccountOutcome(candidate,event);if(!recorded.ok||recorded.duplicate)return failure(recorded.message||'This visitor already has an identity outcome.');
 s.lifeAccount=candidate.lifeAccount;c.state='incorporated';c.resolvedAt=s.elapsed;return {ok:true,people:1,siteId:c.siteId,receipt:event,message:'The visitor’s identity ends in retained living neural tissue. No food or death is credited.'};
}
export function visitorCustodyReason(s,id,api={}){
 const c=s.visitorCustody,t=target(s);
 if(!c||c.state!=='held')return 'There is no living visitor in custody.';
 if(id==='retain')return api.neuralHarvestQuote?.(s,'planetary-neural-harvest-local',{source:'visitor'})?.reason||visitorNeuralRetentionReason(s);
 if(!['process','release'].includes(id))return 'Choose processing, neural retention or release.';
 if(id==='process'&&(!t||!t.owned||t.ruined||!(t.health>0)))return 'The holding body must survive to process the captive. Release remains possible.';
 if(id==='process'&&(!s.localHabitat?.started||s.localHabitat.siteId!==c.siteId))return 'The holding body needs its local digestive system.';
 return '';
}
export function visitorCustodyAction(s,action,p={},api={}){
 if(action!=='visitor-custody')return null;
 const why=visitorCustodyReason(s,p.id,api);if(why)return failure(why);
 const c=s.visitorCustody;
 if(p.id==='retain')return api.neuralHarvestAction?.(s,'planetary-neural-harvest-local',{source:'visitor',confirm:p.confirm===true},api)||failure('The living neural tissue owner is unavailable.');
 if(p.id==='process'){
  const result=consumeEncounterVisitor(s,target(s),{fromCustody:true});if(!result.ok)return result;
  c.state='consumed';c.resolvedAt=s.elapsed;
  api.onOutcome?.(s,'consumed');
  api.note?.(s,'The restrained visitor dies during processing. Their 45 kg of recoverable material enters the gut once. Digestion, not capture, produces usable biomass.','story');
  return {ok:true,message:'One captive consumed. 45 kg entered digestion; the death remains recorded.'};
 }
 return releaseVisitor(s,api);
}
function releaseVisitor(s,api,bodyLost=false){
 const c=s.visitorCustody;c.state='released';c.resolvedAt=s.elapsed;
 // This external person's home was never part of a native site census. Rescue
 // resolves custody, not a resident refund, death receipt or digestive input.
 api.onOutcome?.(s,'released');
 api.note?.(s,bodyLost?'The holding body is lost and its restraint fails. The visitor escapes alive, remembering where they were held. No resident census, food or death balance changes.':'The visitor leaves alive. No biomass is gained. They can describe where they were held; releasing them does not erase the capture.','story');
 return {ok:true,message:bodyLost?'The visitor escaped the lost body alive. No food or death was recorded.':'The visitor was released alive. No food or death was recorded.'};
}
/** Called by the native body-loss owner, including last-heart extinction.
 * Repeated loss notifications and unrelated sites have no effects. */
export function visitorCustodyBodyLost(s,siteId,api={}){
 const c=s.visitorCustody;if(c?.state!=='held'||c.siteId!==siteId)return null;
 const capital=s.firstContact?.hunt?.actions?.find(a=>a.id==='ambush')?.costKg||0;
 if(s.stats&&Number.isFinite(capital)&&capital>0)s.stats.lost=(s.stats.lost||0)+capital;
 return releaseVisitor(s,api,true);
}
export function visitorCustodyView(s,api={}){
 const c=s.visitorCustody;if(!c)return null;
 return {...c,heldPeople:c.state==='held'?1:0,consumedPeople:c.state==='consumed'?1:0,releasedPeople:c.state==='released'?1:0,incorporatedPeople:c.state==='incorporated'?1:0,
  label:c.state==='incorporated'?'Visitor retained as living neural tissue':c.state==='held'?'One visitor held alive':c.state==='released'?'Visitor released alive':'Restrained visitor consumed',
  detail:c.state==='incorporated'?'The former identity ended. Living neural and support tissue remains with the meld owner; no food or independent citizen remains.':c.state==='held'?'The restraint holds a living person, not food. Their missed check-in can start a search while you decide. Processing kills them; release returns them alive with knowledge of this body.':c.state==='released'?'One external visitor survived release. No local resident, death or food balance changed.':'One external visitor died only when processing was chosen. Their material is accounted for in the gut and the existing consumption receipt.',
  actions:c.state==='held'?[{action:'planetary-neural-harvest-local',id:'retain',payload:{source:'visitor',confirm:true},name:'Retain the visitor as a neural meld',description:'Keep all 45 kg as living neural tissue, not food. Identity ends permanently; development and upkeep use paid local energy.',reason:visitorCustodyReason(s,'retain',api),quote:api.neuralHarvestQuote?.(s,'planetary-neural-harvest-local',{source:'visitor'})},{action:'visitor-custody',id:'process',name:'Kill and process the captive',description:`One person dies. 45 kg of raw material enters digestion; it is not an instant usable-food reward. ${localHabitatRawFoodPreview(s,45,c.siteId)?.warning||''}`,reason:visitorCustodyReason(s,'process')},{action:'visitor-custody',id:'release',name:'Release the visitor alive',description:'Gain no food. The released witness knows this body’s location.',reason:visitorCustodyReason(s,'release')}]:[]};
}
export function restoreVisitorCustody(raw,s){
 if(raw===undefined)return undefined;
 const fail=()=>{throw Error('The first visitor custody and outcome do not reconcile.');};
 const keys=['version','sourceId','siteId','people','method','state','capturedAt','resolvedAt'];
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==keys.length||keys.some(k=>!Object.hasOwn(raw,k))||raw.version!==1||raw.sourceId!==person||raw.people!==1||raw.method!=='ambush'||!['held','released','consumed','incorporated'].includes(raw.state)||!s.sites?.some(t=>t.id===raw.siteId)||!Number.isFinite(raw.capturedAt)||raw.capturedAt<0||raw.capturedAt>s.elapsed)fail();
 if(raw.state==='held'?raw.resolvedAt!==null:!Number.isFinite(raw.resolvedAt)||raw.resolvedAt<raw.capturedAt||raw.resolvedAt>s.elapsed)fail();
 const contact=s.firstContact,h=contact?.hunt,preparation=h?.actions?.find(a=>a.id==='ambush');
 if(contact?.version!==2||contact.siteId!==raw.siteId||h?.method!=='ambush'||!h.observed||!preparation||preparation.at+25>raw.capturedAt||!s.flags?.encounter)fail();
 const receipts=consumptionReceipts(s),r=s.encounterConsumption;
 if(raw.state==='consumed'){
  if(!s.flags.visitorLost||!r||r.legacy||r.version!==2||r.siteId!==raw.siteId||r.at!==raw.resolvedAt||r.people!==1||r.deaths!==1||r.yieldedKg!==45||receipts.length!==1||receipts[0].at!==raw.resolvedAt||receipts[0].siteId!==raw.siteId||receipts[0].outcome!=='consumed'||receipts[0].people!==1||s.localHabitat?.externalInputKg!==45)fail();
 }else if(s.flags?.visitorLost||r||receipts.length||s.localHabitat?.externalInputKg>0)fail();
 const retained=(s.lifeAccount?.receipts||[]).filter(e=>e.sourceSystem==='encounter'&&e.sourceId===person&&e.eventId==='incorporated');if(raw.state==='incorporated'){if(retained.length!==1||retained[0].outcome!=='unified-living'||retained[0].people!==1||retained[0].siteId!==raw.siteId||retained[0].at!==raw.resolvedAt||!retained[0].coercive)fail();}else if(retained.length)fail();
 return structuredClone(raw);
}
