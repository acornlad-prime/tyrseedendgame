import {canAdvanceRealtime} from './engine.js';
import {knownPlanningState} from './knowledge-presentation-ui.js';
import {progressiveView,unfoldingState} from './progressive-ui.js';
import {contestedNavigation} from './contested-ui.js';
import {microbialOriginAdult} from './microbial-origin.js';

// Versioned DISPLAY input for the audited planetary Operations surface only.
// It must never be adopted by the simulation, exported as a save, or used for
// native quotes. All other surfaces retain the complete immutable snapshot.
const pick=(source,keys)=>Object.fromEntries(keys.filter(key=>Object.hasOwn(source||{},key)).map(key=>[key,source[key]]));
const subset=(target,source,key,keys)=>{if(source[key]!=null)target[key]=pick(source[key],keys);else if(Object.hasOwn(source,key))target[key]=source[key];};
export function displayCanAdvanceUnpaused(state){
 return state?.__displayOnly===1?state._displayCanAdvanceUnpaused===true:canAdvanceRealtime({...state,paused:false});
}
export function canCompactOperationsState(state,view,request){
 const disclosures=request?.expandedDisclosures;
 if(request?.tab!=='operations'||!Array.isArray(disclosures)||request.foodManagementPreview!==false||
  disclosures.includes('planetary-local-controls')||view?.planetaryInvasion?.active!==true||
  !view.presentation||view.presentation.partial===true||!microbialOriginAdult(state)||
  state.deprecatedPathsEnabled===true||!canAdvanceRealtime({...state,paused:false}))return false;
 // renderMarkup can redirect an unavailable tab to Body. A compact Operations
 // input must never cross that renderer boundary after anatomy/knowledge loss.
 const known=knownPlanningState(state,view),projected=progressiveView(known,view);
 return !!(unfoldingState(known,projected).operations||contestedNavigation(projected).operations||
  projected.predatoryCampaign?.targets?.length||projected.predatoryCampaign?.campaigns?.length);
}
export function displayStateFor(state,view,request){
 if(!canCompactOperationsState(state,view,request))return {state,mode:'full'};
 // Exact source values for global shell, progressive navigation/planner,
 // opening account and feedback. No absent native ledger becomes an empty one.
 const out=pick(state,['name','elapsed','serial','selectedSite','paused','speed','stance','exposure',
  'discoveries','organs','biomass','sites','projects','log','event','ending','deprecatedPathsEnabled']);
 subset(out,state,'campaign',['act','daughters']);
 subset(out,state,'microbialOrigin',['stage','version','seedLivingMassKg','investedLivingMassKg']);
 subset(out,state,'flags',['contact','encounter','visitorLost']);
 subset(out,state,'sibling',['awakened']);
 subset(out,state,'lifeBody',['layouts','scars']);
 subset(out,state,'production',['orders']);
 subset(out,state,'lifeStory',['pending']);
 if(state.actors!=null){out.actors={};subset(out.actors,state.actors,'cities',['relation','pact']);subset(out.actors,state.actors,'directorate',['awareness']);}
 if(state.late!=null){out.late={};subset(out.late,state.late,'ark',['voyage']);}
 // The sound tracker reads only these recorded outcomes, never their other
 // native accounts. Keep source timestamps so reload/rollback detection works.
 if(state.hiddenBodies!=null)out.hiddenBodies={bodies:(state.hiddenBodies.bodies||[]).map(b=>({id:b.id,events:(b.events||[]).filter(e=>e.kind==='emergence').map(e=>pick(e,['kind','at']))}))};
 if(state.forces?.molting!=null)out.forces={molting:{shells:(state.forces.molting.shells||[]).map(r=>pick(r,['id','createdAt']))}};
 out.__displayOnly=1;
 out._displayCanAdvanceUnpaused=true;
 return {state:out,mode:'compact'};
}
