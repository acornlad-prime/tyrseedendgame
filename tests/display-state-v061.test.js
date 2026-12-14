import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {displayStateFor,displayCanAdvanceUnpaused} from '../src/display-state.js';
import {getView,canAdvanceRealtime} from '../src/engine.js';
import {knownPlanningState} from '../src/knowledge-presentation-ui.js';
import {progressiveView,unfoldingState} from '../src/progressive-ui.js';
import {planningPanel} from '../src/planning-ui.js';
import {detectionStrip,openingResourceAccount} from '../src/opening-guidance-ui.js';
import {createBiologicalCueTracker} from '../src/biological-cues.js';
const request={tab:'operations',expandedDisclosures:[],foodManagementPreview:false};
const source=()=>JSON.parse(readFileSync(new URL('../docs/qa/gameplay-v061/input-sector-post.json',import.meta.url)));
test('compact planetary display preserves audited shell, navigation, planning and feedback without changing authority',()=>{
 const state=source(),before=JSON.stringify(state),view=getView(state),out=displayStateFor(state,view,request);
 assert.equal(out.mode,'compact');const compact=structuredClone(out.state);
 assert.deepEqual(progressiveView(knownPlanningState(compact,view),view),progressiveView(knownPlanningState(state,view),view));
 assert.deepEqual(unfoldingState(knownPlanningState(compact,view),view),unfoldingState(knownPlanningState(state,view),view));
 for(const expanded of [false,true])assert.equal(planningPanel(compact,view,null,{expanded}),planningPanel(state,view,null,{expanded}));
 assert.equal(detectionStrip(compact,view),detectionStrip(state,view));assert.equal(openingResourceAccount(compact,view),openingResourceAccount(state,view));
 assert.equal(displayCanAdvanceUnpaused(compact),canAdvanceRealtime({...state,paused:false}));
 assert.deepEqual(createBiologicalCueTracker().update(compact,null),createBiologicalCueTracker().update(state,null));
 assert.equal(JSON.stringify(state),before);assert.equal(compact.planetaryInvasion,undefined);assert.equal(compact.cognition,undefined);
 assert(JSON.stringify(compact).length<before.length*.5,'compact payload is less than half of this actual native state');
});
test('unaudited screens, regional fallback, native quote reviews and pending decisions retain full state',()=>{
 const state=source(),view=getView(state);
 for(const r of [{...request,tab:'body'},{...request,expandedDisclosures:['planetary-local-controls']},{...request,foodManagementPreview:true},{...request,foodManagementPreview:undefined},{...request,expandedDisclosures:undefined}])assert.equal(displayStateFor(state,view,r).state,state);
 for(const mutation of [{event:{id:'decision'}},{ending:{kind:'end'}},{lifeStory:{pending:{id:'choice'}}},{planetaryEngagement:{operations:[{status:'terms'}]}}]){const s={...state,...mutation};assert.equal(displayStateFor(s,view,request).state,s);}
 assert.equal(displayStateFor(state,{...view,presentation:null},request).state,state);
 assert.equal(displayStateFor(state,{...view,presentation:{...view.presentation,partial:true}},request).state,state);
 const legacy={...state,deprecatedPathsEnabled:true};assert.equal(displayStateFor(legacy,view,request).state,legacy);
 const noNavState={...state,discoveries:[],organs:{}};const noNavView={planetaryInvasion:{active:true},presentation:{known:{organs:{}},mapSites:[],projects:[]}};assert.equal(displayStateFor(noNavState,noNavView,request).state,noNavState);
});
