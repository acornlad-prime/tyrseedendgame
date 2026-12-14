import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getView} from '../src/engine.js';
import {displayStateFor} from '../src/display-state.js';
import {compactOperationsView,OPERATIONS_DEFERRED_SECTIONS} from '../src/display-projection.js';
import {knownPlanningState} from '../src/knowledge-presentation-ui.js';
import {progressiveView,unfoldingState,availableCampaignIds} from '../src/progressive-ui.js';
import {contestedNavigation} from '../src/contested-ui.js';
import {planningPanel} from '../src/planning-ui.js';
import {detectionStrip,openingResourceAccount} from '../src/opening-guidance-ui.js';
import {planetaryInvasionPanel,planetaryNuclearWarnings} from '../src/planetary-invasion-ui.js';
import {campaignCommandOverview} from '../src/campaign-command-overview.js';
import {campaignCommandOverviewPanel} from '../src/campaign-command-overview-ui.js';
import {foodVulnerabilityPanel} from '../src/food-vulnerability-ui.js';
import {createBiologicalCueTracker} from '../src/biological-cues.js';
const request={version:1,tab:'operations',theaterId:'oc_australia',openSections:[],expandedDisclosures:[],foodManagementPreview:false};
test('audited Operations payload trimming preserves rendered controls, global shell and navigation',()=>{
 for(const path of ['gameplay-v061/input-sector-post.json','performance-v061-trace/trace-input.json']){
 const state=JSON.parse(readFileSync(new URL('../docs/qa/'+path,import.meta.url))),view=getView(state,{displayRequest:request}),before=JSON.stringify(view),out=displayStateFor(state,view,request);
 assert.equal(out.mode,'compact');const trimmed=compactOperationsView(view),known=knownPlanningState(out.state,view),shortKnown=knownPlanningState(out.state,trimmed);
 assert.deepEqual(shortKnown,known);
 const fullProgress=progressiveView(known,view),shortProgress=progressiveView(shortKnown,trimmed);
 for(const key of Object.keys(shortProgress))if(key!=='displayProjection')assert.deepEqual(shortProgress[key],fullProgress[key],key);
 for(const fn of [unfoldingState,availableCampaignIds])assert.deepEqual(fn(shortKnown,shortProgress),fn(known,fullProgress));
 assert.deepEqual(contestedNavigation(shortProgress),contestedNavigation(fullProgress));
 for(const expanded of [false,true])assert.equal(planningPanel(out.state,trimmed,null,{expanded}),planningPanel(state,view,null,{expanded}));
 for(const fn of [detectionStrip,openingResourceAccount])assert.equal(fn(out.state,trimmed),fn(state,view));
 for(const expanded of [new Set(),new Set(['campaign-command-overview','manual-front-oc_australia','invasion-map-overview'])])assert.equal(planetaryInvasionPanel(trimmed.planetaryInvasion,{selectedId:request.theaterId,expanded}),planetaryInvasionPanel(view.planetaryInvasion,{selectedId:request.theaterId,expanded}));
 assert.equal(planetaryNuclearWarnings(trimmed.planetaryInvasion),planetaryNuclearWarnings(view.planetaryInvasion));
 assert.deepEqual(campaignCommandOverview(trimmed),campaignCommandOverview(view));
 assert.equal(campaignCommandOverviewPanel(campaignCommandOverview(trimmed)),campaignCommandOverviewPanel(campaignCommandOverview(view)));
 assert.equal(foodVulnerabilityPanel(trimmed.foodVulnerability),foodVulnerabilityPanel(view.foodVulnerability));
 assert.deepEqual(createBiologicalCueTracker().update(out.state,null),createBiologicalCueTracker().update(state,null));
 for(const key of Object.keys(view))if(!OPERATIONS_DEFERRED_SECTIONS.includes(key)&&key!=='displayProjection')assert.strictEqual(trimmed[key],view[key]);
 assert.equal(JSON.stringify(view),before);assert.deepEqual(trimmed.displayProjection.deferredSections,OPERATIONS_DEFERRED_SECTIONS);
 console.log(path,'view bytes',before.length,'trimmed',JSON.stringify(trimmed).length);
 }
});
