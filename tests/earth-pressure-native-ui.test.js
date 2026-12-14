// Prepared native view/action proof only; no fresh campaign and no browser launch.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getView,act,restoreGame} from '../src/engine.js';
import {prepareEarthPressureBrowserFixtures,expectedEarthPressureOutcome} from '../scripts/helpers/earth-pressure-browser-fixtures.mjs';
import {earthPoliticsResponseSources} from '../src/earth-politics.js';
import {humanAgendasPanel} from '../src/human-agendas-ui.js';
import {earthPoliticsPanel,earthPoliticsTerritoryPanel} from '../src/earth-politics-ui.js';
import {predatoryCampaignPanel,predatoryCommunityPanel,predatoryCampaignRecordPanel} from '../src/predatory-campaign-ui.js';
import {earthPressureStoryPanel,earthPressureStoryMoment,earthPressureStoryRecordPanel} from '../src/earth-pressure-story-ui.js';
const fixtures=prepareEarthPressureBrowserFixtures();
const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
const start=app.indexOf("if(action.startsWith('life-')||action.startsWith('story-')||target.dataset.lifePayload)"),end=app.indexOf("if(action.startsWith('federation-'))",start),dispatch=app.slice(start,end);
const decode=s=>s.replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
function button(html,action,payload){const candidates=[...html.matchAll(/<button\b[^>]*>/g)].map(m=>m[0]).filter(tag=>tag.includes(`data-action="${action}"`)).filter(tag=>{const raw=tag.match(/data-life-payload="([^"]+)"/)?.[1];return raw&&JSON.stringify(JSON.parse(decode(raw)))===JSON.stringify(payload);});assert.equal(candidates.length,1,`Exact ${action} control`);return candidates[0];}
function invoke(s,tag,action,answer=true){const target={dataset:{lifePayload:decode(tag.match(/data-life-payload="([^"]+)"/)[1])}},confirm=tag.match(/data-pressure-confirm="([^"]+)"/);if(confirm)target.dataset.pressureConfirm=decode(confirm[1]);new Function('target','action','command','window','toast',dispatch)(target,action,(a,p)=>{const r=act(s,a,p);assert(r.ok,r.message||r.reason);},{confirm:()=>answer},text=>assert.fail(text));}
test('real current campaign projection renders exact paid public command; decline and reload are lossless',()=>{
 const f=fixtures.pressureCampaign,s=structuredClone(f.state),v=getView(s,{includePlanning:false}),before=structuredClone([s,v]);
 const html=predatoryCampaignPanel(s,v),tag=button(html,f.action,f.payload);assert.doesNotMatch(tag,/disabled/);assert.match(html,/Cost: 80/);assert.match(html,/data-pressure-confirm=/);assert.deepEqual([s,v],before);
 invoke(s,tag,f.action,false);assert.deepEqual(s,f.state);invoke(s,tag,f.action,true);assert.deepEqual(s,expectedEarthPressureOutcome(f));assert.deepEqual(restoreGame(structuredClone(s)),s);const after=predatoryCampaignPanel(s,getView(s,{includePlanning:false}));assert.match(after,/Cut an approach/);assert.doesNotMatch(after,/data-action="life-predatory-feed"/);
});
test('real witnessed constituent projection preserves demand, exact civic payment and source-owned history',()=>{
 const f=fixtures.pressurePolitics,s=structuredClone(f.state),v=getView(s,{includePlanning:false}),before=structuredClone([s,v]);const html=earthPoliticsPanel(s,v),tag=button(html,f.action,f.payload);assert(html.includes(f.groupName));assert.match(html,/Cost: 18/);assert.doesNotMatch(html,/undefined|NaN|\[object Object\]/);assert.match(earthPoliticsTerritoryPanel(s,v),/data-section="governance-earth-politics"/);assert.deepEqual([s,v],before);
 invoke(s,tag,f.action,true);assert.deepEqual(s,expectedEarthPressureOutcome(f));assert.deepEqual(restoreGame(structuredClone(s)),s);const afterView=getView(s,{includePlanning:false}),after=earthPoliticsPanel(s,afterView);assert.match(after,/Civic resources committed: 18 kg/);
 const response=afterView.earthPolitics.responses.at(-1);assert.equal(earthPoliticsResponseSources(s).find(r=>r.id===response.id).reason,'','An existing paid plan with no blocker is not unavailable');assert(!afterView.humanAgendas.plans.some(p=>p.id===response.nativePlanId));
 assert.match(after,/Progress not received/);assert.match(after,/The civic payment is recorded/);assert.doesNotMatch(after,/native response is unavailable|· preparing/);
 const plans=humanAgendasPanel(s,afterView);assert.match(plans,/Paid civic commitments are recorded under Human groups and demands/);assert.doesNotMatch(plans,/No known funded human plan/);
});
test('real paid interior cohort renders refusal and actual rescue blocker; release preserves native census and records',()=>{
 const f=fixtures.pressureInterior,s=structuredClone(f.state),v=getView(s,{includePlanning:false}),before=structuredClone([s,v]);const html=predatoryCommunityPanel(s,v),tag=button(html,f.action,f.payload);assert.match(html,/4 alive/);assert.match(html,/Refusing forced labor/);assert(html.includes(f.rescueReason));assert.doesNotMatch(html,/undefined|NaN|\[object Object\]/);assert.deepEqual([s,v],before);
 invoke(s,tag,f.action);assert.deepEqual(s,expectedEarthPressureOutcome(f));assert.deepEqual(restoreGame(structuredClone(s)),s);assert.match(predatoryCommunityPanel(s,getView(s,{includePlanning:false})),/Free of compulsory custody/);assert.equal(predatoryCampaignRecordPanel(s,getView(s,{includePlanning:false})),'');
});

test('first projected render retains a saved foreign inspection instead of replacing it before getView',()=>{
 const s=structuredClone(fixtures.pressurePolitics.state);assert.equal(s.selectedSite,'marsh');assert.equal(s.sites.find(t=>t.id==='marsh').owned,false);
 const prefix=app.slice(app.indexOf('function render() {'),app.indexOf('  const nativeView=getView(state,{operationDraft,strategicDraft,fleetRouteDraft});'));
 const scope={state:s,currentView:undefined,tab:'body',mapMode:'basin',selectedSite:()=>s.sites.find(t=>t.id===s.selectedSite),interiorSelection:{siteId:null},operationDraft:{groupIds:[]},previewSite:null,conflictPreview:null,planetaryChangePreview:null,mindChangePreview:null,bodyChangePreview:null};
 const render=new Function(...Object.keys(scope),`${prefix}return state.selectedSite;}return render;`)(...Object.values(scope));assert.equal(render(),'marsh');assert.equal(s.selectedSite,'marsh');
});


test('real ecological encounter opens through the modal gateway and pays exact care before recording its promise',()=>{
 const f=fixtures.pressureRegional,s=structuredClone(f.state),v=getView(s,{includePlanning:false}),before=structuredClone([s,v]);
 const panel=earthPressureStoryPanel(s,v),open=button(panel,'earth-pressure-story-open',{id:f.openingId});assert.doesNotMatch(open,/disabled/);assert(panel.includes(f.title));assert.deepEqual([s,v],before);
 invoke(s,open,'earth-pressure-story-open');assert.equal(s.paused,true);assert.equal(act(s,'pause').ok,false);
 const opened=getView(s,{includePlanning:false}),snapshot=structuredClone([s,opened]),moment=earthPressureStoryMoment(s,opened),choice=button(moment,f.action,f.payload);
 assert.match(moment,/Cost: 30 kg/);assert.match(moment,/Ongoing cost: 0.02 kg per second/);assert.match(moment,/Required work: 2 min/);assert.doesNotMatch(moment,/data-action="life-planet-care"/);assert.doesNotMatch(choice,/disabled|data-pressure-confirm/);assert.deepEqual([s,opened],snapshot);
 invoke(s,choice,f.action);assert.deepEqual(s,expectedEarthPressureOutcome(f));assert.deepEqual(restoreGame(structuredClone(s)),s);
 const committed=earthPressureStoryPanel(s,getView(s,{includePlanning:false}));assert.match(committed,/Paid so far: 0 kg of 2.4 kg required/);assert.match(committed,/Ongoing cost: 0.02 kg per second/);assert.match(committed,/Required duration: 2 min/);
 assert.match(earthPressureStoryRecordPanel(s,getView(s,{includePlanning:false})),/A sample with a heating bill/);
 const withdraw=button(committed,'earth-pressure-story-withdraw',{id:s.earthPressureStory.commitments[0].id});invoke(s,withdraw,'earth-pressure-story-withdraw');assert.equal(s.earthPressureStory.commitments[0].status,'withdrawn');assert.deepEqual(restoreGame(structuredClone(s)),s);assert.doesNotMatch(earthPressureStoryPanel(s,getView(s,{includePlanning:false})),/Promises still in force/);
});
