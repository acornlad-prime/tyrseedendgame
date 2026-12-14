import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {restoreGame,getView,quoteColonyField} from '../src/engine.js';
import {colonyFieldsPanel} from '../src/colony-fields-ui.js';
import {COLONY_CHECKS,replayColonyCommands} from '../scripts/verify-colony-browser-v058.mjs';
const load=id=>JSON.parse(readFileSync(`docs/qa/v058-colony-inputs/${id}.json`));
test('earned browser input has reachable current adult patch controls and paid offers',()=>{
 const s=load('earned-colony');assert.deepEqual(restoreGame(structuredClone(s)),s);const v=getView(s,{includePlanning:false});
 assert.equal(v.microbialOrigin.stage,'emerged');assert(v.presentation.selectedSite.information.current&&v.presentation.selectedSite.owned);
 const html=colonyFieldsPanel(v.colonyFields,{site:v.presentation.selectedSite,allowFounding:true});
 for(const action of ['colony-found','colony-supply','colony-harvest','colony-repair','colony-link'])assert(html.includes(`data-colony-form="${action}"`));
 assert(quoteColonyField(s,'colony-found',{siteId:'hollow',parentId:s.colonyFields.patches[0].id,family:'transport',habitat:'sheltered',density:'dense',tissueKg:4,reserveKg:3}).ok);
 assert(quoteColonyField(s,'colony-harvest',{patchId:s.colonyFields.patches[0].id,limitKg:1,mode:'destructive'}).ok);
});
test('injury diagnostic keeps lost material and admits only funded partial replacement',()=>{
 const s=load('authored-injury');assert.deepEqual(restoreGame(structuredClone(s)),s);assert.equal(s.colonyFields.patches[0].lostKg,.8);
 assert.equal(s.colonyFields.patches[0].anatomy.transport,0);
 assert(quoteColonyField(s,'colony-repair',{patchId:s.colonyFields.patches[0].id,system:'transport',tissueKg:.3}).ok);
 assert.equal(quoteColonyField(s,'colony-repair',{patchId:s.colonyFields.patches[0].id,system:'transport',tissueKg:1e10}).ok,false);
});
test('browser recipe declares twelve distinct grouped checks and replay rejects a free debit',()=>{
 assert.equal(COLONY_CHECKS.length,12);assert.equal(new Set(COLONY_CHECKS).size,12);
 const s=load('earned-colony'),other=structuredClone(s);other.sites.find(t=>t.id==='hollow').biomass+=1;
 assert.throws(()=>replayColonyCommands(s,{commands:[]},other));
});

test('bounded resume preserves eleven exact unaffected checks and rejects source/input drift',async()=>{
 const {loadColonyInputs,colonyIdentity,loadColonyPrior}=await import('../scripts/verify-colony-browser-v058.mjs');
 const {identity:inputs}=await loadColonyInputs(),identity=await colonyIdentity(),prior=await loadColonyPrior({identity,inputs});
 assert.deepEqual(prior.report.checks.map(c=>c.name),COLONY_CHECKS.filter(n=>n!=='hunt-survey-choice-jettison'));
 await assert.rejects(loadColonyPrior({identity:{...identity,sourceSha256:'forged'},inputs}));
 await assert.rejects(loadColonyPrior({identity,inputs:{...inputs,manifestSha256:'forged'}}));
 const recipe=readFileSync('scripts/colony-browser-v058.mjs','utf8'),app=readFileSync('src/app.js','utf8');
 assert.match(recipe,/\.saved\[data-ui="save"\].*\.click\(\)/);
 assert.match(recipe,/waitForTimeout\(250\)/);
 assert.match(recipe,/failure-state\.json/);
 assert.match(app,/case 'save':saveGame\(true\);break;/);
 assert.match(app,/now-lastSave>5000/);
});
