import {knownPlanningState} from './knowledge-presentation-ui.js';
import {receivedLateView} from './knowledge-lineage-ui.js';
import {latePanel,settlementsPanel} from './late-ui.js';
import {fleetPanel} from './fleet-ui.js';
/** The app's received/progressive Horizons composition. Never fall back to
 * private native site state when a received presentation is present. */
export function horizonsControls(state,view,helpers){
 const p=view.presentation,projected=receivedLateView(view),known=knownPlanningState(state,view);
 const localState=p?{...known,sites:known.sites.map(t=>({...t,owned:!!t.owned&&t.information?.current===true&&t.information.status==='direct'}))}:state;
 return projected.late?latePanel(localState,projected,helpers)+(projected.late.ark?'':fleetPanel(localState,projected,helpers)):fleetPanel(localState,projected,helpers)+settlementsPanel(localState,projected,helpers);
}
