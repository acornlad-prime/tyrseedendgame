/** v0.20 integration. Ordinary simulation commands retain material and consent authority. */
import { createExperiencePlans, restoreExperiencePlans, experiencePlansAction, experiencePlansTick, experiencePlansView } from './experience-plans.js';
import { createExperienceWorld, restoreExperienceWorld, experienceWorldAction, experienceWorldTick, experienceWorldView } from './experience-world.js';
import { createExperienceBonds, restoreExperienceBonds, experienceBondsAction, experienceBondsTick, experienceBondsView } from './experience-bonds.js';
import { createExperienceFinales, restoreExperienceFinales, experienceFinalesAction, experienceFinalesTick, experienceFinalesView } from './experience-finales.js';
export function createExperienceExpansion(s){
 s.experiencePlans=createExperiencePlans(s);s.experienceWorld=createExperienceWorld(s);
 s.experienceBonds=createExperienceBonds(s);s.experienceFinales=createExperienceFinales(s);
}
export function restoreExperienceExpansion(raw,s,legacy){
 s.experiencePlans=restoreExperiencePlans(raw.experiencePlans,s,legacy);
 s.experienceWorld=restoreExperienceWorld(raw.experienceWorld,s,legacy);
 s.experienceBonds=restoreExperienceBonds(raw.experienceBonds,s,legacy);
 s.experienceFinales=restoreExperienceFinales(raw.experienceFinales,s,legacy);
}
export function experienceExpansionView(s,api,f){return {
 experiencePlans:experiencePlansView(s,api,f),experienceWorld:experienceWorldView(s,api,f),
 experienceBonds:experienceBondsView(s,api,f),experienceFinales:experienceFinalesView(s,api,f),
};}
export function experienceExpansionAction(s,action,p,api){
 for(const [prefix,handler] of [['life-plan-',experiencePlansAction],['life-explore-',experienceWorldAction],['life-bond-',experienceBondsAction],['life-finale-',experienceFinalesAction]])
  if(action.startsWith(prefix))return handler(s,action,p,api)||{ok:false,message:'This opportunity is not available.'};
 return null;
}
export function experienceExpansionTick(s,f,dt,api){
 experienceWorldTick(s,f,dt,api);experienceBondsTick(s,f,dt,api);experienceFinalesTick(s,f,dt,api);
 // New approved commitments run last and cannot consume work in their creation quantum.
 if(!s.event&&!s.lifeStory?.pending&&!s.ending)experiencePlansTick(s,f,dt,api);
}
