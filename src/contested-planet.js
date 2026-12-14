// Shared lifecycle registry. Domain owners retain their native ledgers and proofs.
import * as freight from './contested-freight.js';
import * as body from './contested-body.js';
import * as politics from './contested-politics.js';
import * as strategy from './contested-strategy.js';
export * from './contested-freight.js';
export * from './contested-body.js';
export * from './contested-politics.js';
export * from './contested-strategy.js';
const owners=Object.freeze([{key:'contestedFreight',name:'Freight',owner:freight},{key:'contestedBody',name:'Body',owner:body},{key:'contestedPolitics',name:'Politics',owner:politics},{key:'contestedStrategy',name:'Strategy',owner:strategy}]);
export const CONTESTED_OWNER_KEYS=Object.freeze(owners.map(o=>o.key));
export function createContestedPlanet(s){for(const {key,name,owner} of owners)s[key]=owner[`createContested${name}`](s);}
export function restoreContestedPlanet(raw,s){for(const {key,name,owner} of owners){if(raw.version>=30&&!raw[key])throw new Error('This memory is missing its contested planet record.');s[key]=raw.version<30?owner[`createContested${name}`](s):owner[`restoreContested${name}`](raw[key],s);}}
export function contestedPlanetView(s,api){return Object.fromEntries(owners.map(({key,name,owner})=>{
 const view=owner[`contested${name}View`](s,api);
 // A pending optional finale is still a living campaign. Only the existing
 // engine decision/finished-aftermath boundary disables these new commitments.
 for(const row of view.sites||[])for(const action of row.actions||[]){const reason=api?.contestedPlanetCommitmentReason?.(s,action.action);if(reason){action.ok=false;action.reason=reason;}}
 return [key,view];
}));}
export function contestedPlanetAction(s,action,p,api){if(!action.startsWith('contested-'))return null;const item=owners.find(({name})=>action.startsWith(`contested-${name.toLowerCase()}-`));return item?item.owner[`contested${item.name}Action`](s,action,p,api):null;}
