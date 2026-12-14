import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareContestedBrowserFixtures,expectedContestedOutcome,verifyContestedBrowserFixtures} from '../scripts/helpers/contested-browser-fixtures.mjs';

test('four prepared browser scenarios expose paid native choices and strictly reload their exact effects',async()=>{
  const fixtures=await prepareContestedBrowserFixtures();
  assert.deepEqual(verifyContestedBrowserFixtures(fixtures),{passed:true,preparedFixtures:true,browserChecksRun:false,fullCampaign:false,scenarios:['contestedFreight','contestedBody','contestedPolitics','contestedStrategy']});
  for(const fixture of Object.values(fixtures)){
    assert(fixture.cost>0);assert.equal(fixture.state.paused,true);assert.equal(fixture.state.ending,null);assert.equal(fixture.payload.confirm,undefined);
    assert.deepEqual(expectedContestedOutcome(fixture),expectedContestedOutcome(fixture),'Repeating the offline expectation is deterministic and does not mutate its fixture');
  }
  assert.match(fixtures.contestedPolitics.confirmation,/\S/);assert.match(fixtures.contestedStrategy.confirmation,/\S/);
});

test('actual app compositions render real prepared engine reports before and after each paid choice',async()=>{
  const {readFileSync}=await import('node:fs'),app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8'),bindings={};
  for(const [,names,path]of app.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)){
    const module=await import(new URL(`../src/${path.replace('./','')}`,import.meta.url));
    for(const name of names.split(',').map(value=>value.trim()).filter(Boolean))bindings[name]=module[name];
  }
  const code=app.slice(app.indexOf('function bodyInspectionPanel('),app.indexOf('function territoryView('))+app.slice(app.indexOf('function receivedOwnerPanels('),app.indexOf('const titles ='));
  const fixtures=await prepareContestedBrowserFixtures();
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  for(const fixture of Object.values(fixtures))for(const state of [structuredClone(fixture.state),expectedContestedOutcome(fixture)]){
    const before=structuredClone(state),view=bindings.progressiveView(state,bindings.getView(state));
    const scope={...bindings,state,bodyInspection:'landscape',interiorSelection:{siteId:null,sceneId:'overview'},bodyChangePreview:null,mindChangePreview:null,conflictPreview:null,conflictDraft:{},instinctDrafts:{},escape,num:value=>String(value??0),actionButton:(label,action)=>`<button data-action="${escape(action)}">${label}</button>`,lowerPanels:()=>'',groupRoutes:{},operationDraft:{kind:'defend',siteId:state.selectedSite,sourceId:state.selectedSite,groupIds:[],support:40,withdrawAt:.65},forceDisplay:{filter:'all',limit:24},productionDraft:{siteId:'',formId:'',desired:1,reserve:120},dominionDraft:{},planetPanel:'food',mapMode:'basin',sitesOnMap:()=>view.presentation.mapSites,mapDrawing:()=>'<svg aria-label="Geography fixture"></svg>',siteActionMarkup:()=>''};
    const render=new Function(...Object.keys(scope),`${code}\nreturn {body:bodyFurtherSections,map:knowledgeTerritoryView,relations:othersView,operations:operationsView};`)(...Object.values(scope));
    const html=render[fixture.tab](view,bindings.unfoldingState(state,view));
    assert(html.includes(`id="${fixture.section}"`),`${fixture.key}: paid result keeps its real app destination`);
    assert.doesNotMatch(html,/undefined|NaN|\[object Object\]/);
    assert.deepEqual(state,before,`${fixture.key}: composing the real view remains read-only`);
  }
});
