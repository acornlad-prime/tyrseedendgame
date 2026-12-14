import {PLANETARY_COGNITION,PLANETARY_COGNITION_FOCUS} from './planetary-cognition-content.js';
import {planetaryTheaterDefinition} from './planetary-theater-content.js';
import {planetaryNeuralSupportStatus} from './planetary-neural-support.js';
export const PLANETARY_CONTINUITY_ATTENTION=PLANETARY_COGNITION_FOCUS.instinct.demand;
const rows=x=>Array.isArray(x)?x:[],n=x=>Number.isFinite(x)&&x>0?x:0;
/** Existing player anatomy only. A surviving daughter is not silently annexed.
 * Engine callers provide their exact legacy ownership/authority predicate. */
export function legacyCommandSurvives(s,api={}){
 if(api.planetaryLegacyCommandAlive)return api.planetaryLegacyCommandAlive(s)===true;
 return rows(s.sites).some(t=>t.owned&&!t.ruined&&t.health>0&&(t.core||n(t.organs?.heart)||n(t.organs?.stellar_heart)))||rows(s.fleet?.vessels).some(v=>v.controllerId==='player'&&v.body?.built&&n(v.body.biomass)>0);
}
/** A change of command viewpoint, never a new physical link or a new person.
 * Mature retained/grown computation must have actual paid local support/fuel.
 * At least the existing simple-instinct attention budget must remain; fractional
 * residual tissue below that budget is not a viable command anchor.
 * Site tissue remains governed by named-body continuity; only the established
 * planetary organism's field or explicitly autonomous external holders qualify. */
export function planetaryCommandSurvivor(s,api={}){
 if(!s.planetaryInvasion||legacyCommandSurvives(s,api))return null;
 const ids=new Set([...Object.keys(s.planetaryMetabolism?.nodes||{}),...Object.keys(s.planetaryNeuralSupport?.holders||{})]);let best=null;
 for(const id of ids){if(id.startsWith('site:'))continue;const q=planetaryNeuralSupportStatus(s,id,api),p=q.physical;
  if(!p.available||!(p.kind==='theater'||p.autonomous===true)||!(q.operatingFactor>0)||!(q.effectiveEquivalentMinds*PLANETARY_COGNITION.attentionPerEquivalent>=PLANETARY_CONTINUITY_ATTENTION))continue;
  if(!best||q.effectiveEquivalentMinds>best.effectiveEquivalentMinds||q.effectiveEquivalentMinds===best.effectiveEquivalentMinds&&id<best.holderId)best={holderId:id,kind:p.kind,name:planetaryTheaterDefinition(id)?.name||(p.kind==='lunar'?'Surviving lunar neural body':'Surviving expedition neural body'),effectiveEquivalentMinds:q.effectiveEquivalentMinds,minimumAttention:PLANETARY_CONTINUITY_ATTENTION};
 }
 return best;
}
