import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compactSections, compactWorkNotice, revealSectionTarget, bindPersistentShell} from '../src/compact-navigation-ui.js';

test('compact groups keep real action destinations mounted and notices outside stable disclosures', () => {
  const rows=[{id:'body-shape',title:'Shape <here>',notice:'Paid work: power < 2',html:'<section id="actual-action"><button data-action="build" data-id="heart">Grow</button></section>'},{id:'absent',title:'Future',html:''}];
  const before=structuredClone(rows),html=compactSections(rows,'Organism sections');
  assert.match(html,/aria-label="Organism sections"/);
  assert.match(html,/data-scroll-target="body-shape"/);
  assert.match(html,/Shape &lt;here&gt;/);
  assert.match(html,/Paid work: power &lt; 2/);
  assert.match(html,/data-key="body-shape-notice"/);
  assert(html.indexOf('Paid work:')<html.indexOf('<details'));
  assert.match(html,/<details data-key="body-shape-details">/);
  assert.match(html,/id="actual-action"/);
  assert.match(html,/data-action="build" data-id="heart"/);
  assert.doesNotMatch(html,/Future|hidden|display:none/);
  assert.deepEqual(rows,before);
  const withoutNotice=compactSections([{...rows[0],notice:''}]);
  assert.match(withoutNotice,/<div data-key="body-shape-notice"><\/div><details/);
});

test('compact groups reject duplicate and unsafe destinations, omit empty groups', () => {
  assert.equal(compactSections([]),'');
  assert.throws(()=>compactSections([{id:'bad"',html:'x'}]));
  assert.throws(()=>compactSections([{id:'same',html:'x'},{id:'same',html:'y'}]));
});

test('ongoing paid work and installed failures stay legible without folding their reasons', () => {
  const rows=[{id:'job-1',name:'Root',status:'suspended',reason:'Permission lost',scopeReason:'No local heart'}, {name:'Senses',installed:true,activeReason:'No energy',renewalNeeded:true,renewalReason:'Agreement expired'}, {name:'Done',status:'completed'}, {name:'Stopped',status:'cancelled'}, {name:'Order',status:'blocked',disabledReason:'Keep local reserve'}];
  const before=structuredClone(rows),notice=compactWorkNotice(rows);
  assert.match(notice,/Root · suspended: Permission lost · No local heart/);
  assert.match(notice,/Senses · Installed: No energy · Agreement expired/);
  assert.match(notice,/Order · blocked: Keep local reserve/);
  assert.doesNotMatch(notice,/Done|Stopped/);
  assert.doesNotMatch(compactWorkNotice([{name:'Work',renewalNeeded:false,renewalReason:'Negotiate'}]),/Negotiate/);
  assert.deepEqual(rows,before);
});

const node=(tag,parent=null,disclosure=null)=>({tagName:tag,parentElement:parent,open:false,querySelector:()=>disclosure,scrollIntoView(options){this.scroll=options;},focus(options){this.focused=options;}});
test('jumps open all ancestors and the destination disclosure before scrolling and focus', () => {
  const outer=node('DETAILS'),inner=node('DETAILS'),section=node('SECTION',outer,inner);
  assert.equal(revealSectionTarget({getElementById:()=>section},'paid-work'),section);
  assert(outer.open&&inner.open);
  assert.deepEqual(section.scroll,{behavior:'instant',block:'start'});
  assert.deepEqual(section.focused,{preventScroll:true});
  assert.equal(section.tabIndex,-1);
  const target=node('DETAILS',outer);
  revealSectionTarget({getElementById:()=>target},'own-details');assert(target.open);
  assert.equal(revealSectionTarget({getElementById:()=>null},'unknown'),null);
});

test('persistent offsets follow actual shell heights, mobile navigation, resize and node replacement', () => {
  let mobile=false,measureCallback,resizeCallback,observed=[],disconnects=0;
  let shell={getBoundingClientRect:()=>({height:108.4})},sidebar={getBoundingClientRect:()=>({height:57.2})};
  const values=new Map();
  const root={documentElement:{style:{getPropertyValue:key=>values.get(key),setProperty:(key,value)=>values.set(key,value)}},querySelector:selector=>selector==='.status-shell'?shell:sidebar};
  const windowRef={matchMedia:()=>({matches:mobile}),ResizeObserver:class {constructor(fn){measureCallback=fn;} observe(node){observed.push(node);} disconnect(){disconnects++;}},addEventListener(type,fn){assert.equal(type,'resize');resizeCallback=fn;},removeEventListener(type,fn){assert.equal(type,'resize');assert.equal(fn,resizeCallback);}};
  const binding=bindPersistentShell(root,windowRef);binding.refresh();
  assert.equal(values.get('--status-shell-height'),'109px');assert.equal(values.get('--sticky-ui-height'),'109px');assert.equal(observed.length,2);
  mobile=true;resizeCallback();assert.equal(values.get('--sticky-ui-height'),'167px');
  shell.getBoundingClientRect=()=>({height:151});measureCallback();assert.equal(values.get('--sticky-ui-height'),'209px');
  shell={getBoundingClientRect:()=>({height:60})};binding.refresh();assert.equal(values.get('--sticky-ui-height'),'118px');assert.equal(observed.at(-2),shell);
  binding.destroy();assert.equal(disconnects,3);
});

test('persistent offsets work without ResizeObserver and refresh before navigation', () => {
  const values={};const binding=bindPersistentShell({documentElement:{style:{getPropertyValue:key=>values[key],setProperty:(key,value)=>values[key]=value}},querySelector:()=>null},{matchMedia:()=>({matches:false}),addEventListener(){},removeEventListener(){}});
  binding.refresh();assert.equal(values['--sticky-ui-height'],'0px');binding.destroy();
  const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
  assert.match(app,/renderModal\(\);preferenceControls.refresh\(\);persistentShell.refresh\(\);/);
  assert.match(app,/if\(target.dataset.scrollTarget\).*revealSectionTarget\(document,target.dataset.scrollTarget\)/);
  assert.match(app,/aria-label="\$\{label\}"/);
  assert.match(app,/if\(!microbialOriginAdult\(state\)\)return microbialOriginPanel/);
  assert.equal((app.match(/<section class="resources"/g)||[]).length,1);
  assert(app.indexOf('<section class="resources"')<app.indexOf('<div class="layout">'));
  assert(app.indexOf('<div class="site-immediate-actions">')<app.indexOf('<details class="site-accounting"'));
});

test('actual adult body and operations compositions render safely with progressive current views', async () => {
  // Exercise the actual app functions without starting a browser or its tick.
  const source=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
  const imports=[...source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)];
  const bindings={};
  for (const [,names,path] of imports) {
    const module=await import(new URL(`../src/${path.replace('./','')}`,import.meta.url));
    for(const name of names.split(',').map(value=>value.trim()).filter(Boolean)) bindings[name]=module[name];
  }
  const bodyCode=source.slice(source.indexOf('function bodyInspectionPanel('),source.indexOf('function operationsView('));
  const operationsCode=source.slice(source.indexOf('function operationsView('),source.indexOf('function territoryView('));
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const helperBindings={bodyInspection:'landscape',interiorSelection:{siteId:null,sceneId:'overview'},bodyChangePreview:null,mindChangePreview:null,conflictPreview:null,conflictDraft:{},instinctDrafts:{},escape,num:value=>String(value??0),actionButton:(label,action)=>`<button data-action="${escape(action)}">${label}</button>`,lowerPanels:()=>'',groupRoutes:{},operationDraft:{kind:'defend',siteId:'hollow',sourceId:'hollow',groupIds:[],support:40,withdrawAt:.65},forceDisplay:{filter:'all',limit:24},productionDraft:{siteId:'',formId:'',desired:1,reserve:120}};
  for(const act of [1,3,5]) {
    const state=bindings.createGame('hollow',{initializeMicrobial:false});state.campaign.act=act;
    if(act>1){for(const id of ['feeder','collector','senses','cortex','rooting']){state.organs[id]=1;state.sites.find(row=>row.id==='hollow').organs[id]=1;}}
    const view=bindings.progressiveView(state,bindings.getView(state)),before=structuredClone(state);
    const scope={...bindings,...helperBindings,state};
    const render=new Function(...Object.keys(scope),`${bodyCode}\n${operationsCode}\nreturn [bodyFurtherSections,operationsView];`)(...Object.values(scope));
    const body=render[0](view,bindings.unfoldingState(state,view));
    assert.match(body,/id="body-shape"/);
    assert.doesNotMatch(body,/undefined|null/);
    const operations=render[1](view);
    assert.match(operations,/Operations sections/);
    assert.match(operations,/id="operations-production"/);
    assert.deepEqual(state,before);
    const markupCode=source.slice(source.indexOf('function renderMarkup('),source.indexOf("let lastMarkup='';"));
    const shellScope={...scope,tab:'body',mapMode:'basin',waitingNotice:'',planningSelection:null,saveStatus:'Saved',preferences:{get:()=>({sound:false})},titles:{body:['A body','Grow']},campaignActs:['One','Two','Three','Four','Five'],time:value=>String(value),percent:()=>0,bodyView:()=>'<section id="body-fixture">Actual body composition tested separately</section>'};
    const shell=new Function(...Object.keys(shellScope),`${markupCode}return renderMarkup;`)(...Object.values(shellScope))(view);
    assert.equal((shell.match(/class="resources"/g)||[]).length,1);
    assert(shell.indexOf('class="resources"')<shell.indexOf('class="layout"'));
    assert.match(shell,/aria-label="Organism"/);
    if(act===1){
      const microscopic=bindings.createGame();
      const microScope={...shellScope,state:microscopic};
      const microShell=new Function(...Object.keys(microScope),`${markupCode}return renderMarkup;`)(...Object.values(microScope))(bindings.progressiveView(microscopic,bindings.getView(microscopic)));
      assert.doesNotMatch(microShell,/class="resources"|data-tab="map"|data-tab="operations"|data-action="stance"/);
      assert.match(microShell,/data-tab="chronicle"/);
    }
  }
});
