import {knownPlanningState,currentPlace} from './knowledge-presentation-ui.js';
import {earthSettingPanel} from './earth-ui.js';
import {livingAreaPanel} from './living-area-ui.js';
import {hungerBiospherePanel} from './hunger-biosphere-ui.js';
import {hungerResponsePanel} from './hunger-response-ui.js';
import {contextualMovementPanel} from './contextual-movement-ui.js';
/** Read received models only. Static geography can use known map identities. */
export function knowledgeEarthContext(state,view,helpers){return earthSettingPanel(knownPlanningState(state,view),helpers);}
export function knowledgeEnvironmentPanel(state,view,helpers){
 const p=view.presentation;if(!p)return livingAreaPanel(state,view,helpers)+hungerBiospherePanel(state,view,helpers);
 const ecology=Object.hasOwn(p,'hungerBiosphere')?p.hungerBiosphere:currentPlace(view)?{...view.hungerBiosphere,earth:null,domains:[],regions:[]}:null;
 const landscape=Object.hasOwn(p,'livingArea')?p.livingArea:currentPlace(view)?view.livingArea:null;
 const reports=(ecology?.receivedReports||[]).map(r=>{const e=helpers.escape,n=x=>Number.isFinite(x)?helpers.num(x,1):'Not received',percent=x=>Number.isFinite(x)?`${n(x*100)}%`:'Not received',evidence=r.evidence||{};return `<article class="knowledge-panel"><h3>${e(r.siteName)} · ${e(r.actorName)}</h3><p>Received ecological report · observed ${n(r.observedAt)}s · ${n(r.age)} seconds ago</p><p>Native habitat function: ${percent(evidence.nativeIntegrity)}. Alien cover: ${percent(evidence.alienFraction)}. Permanent native loss: ${percent(evidence.permanentLoss)}.</p><p>Recorded destructive withdrawal: ${n(evidence.destructiveStock)} kg.</p></article>`;}).join('');
 return (landscape?livingAreaPanel(state,{livingArea:landscape},helpers):'')+(ecology?hungerBiospherePanel(state,{hungerBiosphere:ecology},helpers):'')+(reports?`<section class="panel" aria-label="Received ecological reports">${reports}</section>`:'');
}
export function knowledgeResponsePanel(state,view){
 const p=view.presentation;if(!p)return hungerResponsePanel(state,view);
 return p.hungerResponse?hungerResponsePanel(state,{hungerResponse:p.hungerResponse}):'';
}
export function knowledgeMovementPanel(state,view,routes){
 const p=view.presentation;if(!p)return contextualMovementPanel(state,view,routes);
 const known=new Set((p.forces||[]).filter(g=>g.actorId==='player'&&g.information?.current===true).map(g=>g.id));
 return contextualMovementPanel(knownPlanningState(state,view),{...view,forces:{...view.forces,groups:(view.forces?.groups||[]).filter(g=>known.has(g.id))}},routes);
}
