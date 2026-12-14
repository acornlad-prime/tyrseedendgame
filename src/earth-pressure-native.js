import {earthPressureProofRefs} from './earth-pressure-retention.js';
/** Pure adapters to existing owners. No game state, cloned execution, alternate
 * resource accounts, or retained mutable-phase quote caches live here. */
import {validateOperation,validateGroupMove} from './forces.js';
import {livingConflictQuote} from './living-conflict.js';
import {hungerIncorporationActionQuote} from './hunger-incorporation.js';
import {hungerMindsActionQuote} from './hunger-minds.js';
import {coexistenceOccupationActionQuote} from './coexistence-occupation.js';
import {dominionTermsActionQuote} from './dominion.js';
import {hungerSovereigntyReason} from './hunger-sovereignty.js';
import {humanAgendasActionReason} from './human-agendas.js';
import {institutionsActionQuote} from './institutions.js';
const fail=reason=>({ok:false,reason,message:reason,cost:0});
export function earthPressureNativeActionAllowed(action){return typeof action==='string'&&(['operation','group-move','dominion-terms','dominion-accept','dominion-reconcile','dominion-consume','dominion-appropriate','dominion-repair'].includes(action)||['life-coexistence-occupation-','life-conflict-','life-incorporation-','life-world-mind-','life-human-','institution-'].some(prefix=>action.startsWith(prefix))||['quota','relief','enforce','end-quota','breach-quota'].some(kind=>action===`life-hunger-policy-${kind}`));}
export function earthPressureNativeQuote(s,action,p={},api={}){
 if(typeof action!=='string'||!earthPressureNativeActionAllowed(action))return fail('This campaign has no native adapter for that command.');
 const guard=api.earthPressureNativeGuard?.(s,action,p);if(guard)return fail(guard);
 let quote;
 if(action==='operation')quote={...validateOperation(s,p,api),cost:p.support??40,support:p.support??40,duration:p.kind==='defend'?180:120};
 else if(action==='group-move')quote={...validateGroupMove(s,p.id,p.siteId,api),cost:0};
 else if(action.startsWith('life-coexistence-occupation-'))quote=coexistenceOccupationActionQuote(s,action,p,api);
 else if(action.startsWith('life-conflict-'))quote=livingConflictQuote(s,action.slice('life-conflict-'.length),p,api);
 else if(action.startsWith('life-incorporation-'))quote=hungerIncorporationActionQuote(s,action,p,api);
 else if(action.startsWith('life-world-mind-'))quote=hungerMindsActionQuote(s,action,p,api);
 else if(action.startsWith('dominion-'))quote=dominionTermsActionQuote(s,action,p,api);
 else if(action.startsWith('institution-'))quote=institutionsActionQuote(s,action,p,api);
 else if(action.startsWith('life-human-')){const reason=humanAgendasActionReason(s,action,p,api);quote={ok:!reason,reason,message:reason};}
 else if(action.startsWith('life-hunger-policy-')){const reason=hungerSovereigntyReason(s,action,p,api),kind=action.slice('life-hunger-policy-'.length);quote={ok:!reason,reason,message:reason,cost:({quota:30,enforce:40,'breach-quota':60})[kind]||0,duration:kind==='quota'?45:0};}
 return quote?{...quote,reason:quote.reason||(!quote.ok?quote.message:'')||'',message:quote.message||quote.reason||''}:fail('The cost of this commitment is unavailable.');
}
/** Keep source operations referenced by bounded campaign owners. */
export function pinnedEarthPressureOperations(s){
 const ids=new Set((s.predatoryCampaign?.campaigns||[]).flatMap(c=>c.assaultIds||[c.assaultId]).filter(Boolean));
 for(const c of s.coexistenceCities?.cities||[])for(const o of c.obstructions||[])if(o.operationId)ids.add(o.operationId);
 for(const c of s.predatoryCampaign?.campaigns||[])for(const objectiveId of c.isolationIds||[c.isolationId]){const objective=(s.livingConflict?.objectives||[]).find(o=>o.id===objectiveId);for(const id of objective?.operationIds||[])ids.add(id);}
 for(const r of s.earthPressureStory?.records||[]){const receipt=r.receipt;if(['operation','defense'].includes(receipt?.family)&&receipt.id)ids.add(receipt.id);}
 for(const e of earthPressureProofRefs(s))if(['resistance','force-loss'].includes(e.kind))ids.add(e.id);
 return [...ids];
}
