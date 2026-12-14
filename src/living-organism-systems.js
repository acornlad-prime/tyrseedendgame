import * as body from './living-body-network.js';
import * as fronts from './feeding-fronts.js';
import {feedingOperationAction,feedingOperationView} from './feeding-operations.js';
import * as paths from './organism-paths.js';
import * as response from './planetary-response-network.js';
import {livingOrganismCrisesView,livingOrganismCrisesEndingText} from './living-organism-crises.js';
/** Composition only. Every material, identity, authority and work ledger keeps
 * its native owner. New save owners are optional, neutral and strictly parsed. */
export const LIVING_ORGANISM_OWNER_KEYS=Object.freeze(['livingBodyNetwork','feedingFronts','organismPaths','planetaryResponseNetwork']);
export function createLivingOrganismSystems(s){
 s.livingBodyNetwork=body.createLivingBodyNetwork(s);
 s.feedingFronts=fronts.createFeedingFronts(s);
 s.organismPaths=paths.createOrganismPaths(s);
 s.planetaryResponseNetwork=response.createPlanetaryResponseNetwork(s);
}
export function prepareLivingOrganismRestore(s){for(const key of LIVING_ORGANISM_OWNER_KEYS)delete s[key];}
export function restoreLivingOrganismSystems(raw,s,api){
 // Phase one restores structure only, after every historical native owner.
 s.livingBodyNetwork=body.restoreLivingBodyNetwork(raw.livingBodyNetwork,s,api);
 s.feedingFronts=fronts.restoreFeedingFronts(raw.feedingFronts,s,api);
 s.organismPaths=paths.restoreOrganismPaths(raw.organismPaths,s,api);
 s.planetaryResponseNetwork=response.restorePlanetaryResponseNetwork(raw.planetaryResponseNetwork,s,api);
 // Phase two cannot observe a half-restored peer or provisional create state.
 // Native organ-cost and active work links were validated by restoreLivingBodyNetwork above.
 // Feeding-front native job/project links were validated by restoreFeedingFronts above.
 paths.validateOrganismPathsLinks(s,api);
 response.validatePlanetaryResponseNetworkReceipts(s,api);
}
export function livingOrganismGuard(s,a,p,api){return body.livingBodyGuard(s,a,p,api)||paths.organismPathsGuard(s,a,p,api)||'';}
export function livingOrganismAction(s,a,p,api){
 if(a.startsWith('living-body-'))return body.livingBodyAction(s,a,p,api);
 if(a.startsWith('feeding-front-'))return feedingOperationAction(s,a,p,api)||fronts.feedingFrontsAction(s,a,p,api);
 if(a.startsWith('organism-path-'))return paths.organismPathsAction(s,a,p,api);
 if(a.startsWith('planetary-response-'))return response.planetaryResponseNetworkAction(s,a,p,api);
 return null;
}
export function livingOrganismTick(s,f,dt,api){
 body.livingBodyTick(s,f,dt,api);
 fronts.feedingFrontsTick(s,f,dt,api);
 paths.organismPathsTick(s,f,dt,api);
 response.planetaryResponseNetworkTick(s,f,dt,api);
}
export function livingOrganismView(s,api,f){
 const models={livingBodyNetwork:body.livingBodyNetworkView(s,f,api),feedingFronts:feedingOperationView(s,fronts.feedingFrontsView(s,f,api),f,api),organismPaths:paths.organismPathsView(s,api,f),planetaryResponseNetwork:response.planetaryResponseNetworkView(s,api,f)};
 return {...models,livingOrganismCrises:livingOrganismCrisesView(models)};
}
export function livingOrganismEndingText(s,api,f){
 // Ending summaries use native status, never upgrade a selected plan to success.
 const models=livingOrganismView(s,api,f||api.forecast?.(s)||{});
 return livingOrganismCrisesEndingText(models);
}
