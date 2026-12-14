import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,copyFileSync,cpSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {prepareExperienceBrowserFixtures,verifyExperienceBrowserContracts,verifyPublishedExperienceMigration,renderExperienceBodyPreview,EXPERIENCE_STORY_CHOICE,EXPERIENCE_BROWSER_SCENARIOS} from '../scripts/helpers/experience-browser-fixtures.mjs';
import {act,getView,restoreGame} from '../src/engine.js';
import {STORY_EVENT_CHOICES} from '../src/story.js';
import {experienceBodySpecimen} from '../src/experience-body-ui.js';
import {experienceBondsPanel} from '../src/experience-bonds-ui.js';
import {lifeStoryPanel} from '../src/life-story-ui.js';
import {patchDOM} from '../src/dom-patch.js';
let prepared;
const fixture=()=>structuredClone(prepared||=(prepareExperienceBrowserFixtures()));
test('body CSS loads directly from source and content-addressed builds at nested deployment paths',()=>{
 const root=new URL('../',import.meta.url),index=readFileSync(new URL('index.html',root),'utf8');
 const styles=html=>[...html.matchAll(/<link\s+rel="stylesheet"\s+href="([^"]+)"/g)].map(m=>m[1]);
 const sourceStyles=styles(index);assert.equal(sourceStyles.filter(h=>h.endsWith('/experience-body.css')).length,1,'Embodiment CSS has one direct stylesheet link');
 assert(sourceStyles.indexOf('./src/experience-body.css')<sourceStyles.indexOf('./src/life-body.css'),'Keep the original imported stylesheet order');
 assert.doesNotMatch(readFileSync(new URL('src/life-body.css',root),'utf8'),/@import\b/,'An inlined or audited atlas stylesheet must not request a document-relative CSS import');
 const directory=mkdtempSync(join(tmpdir(),'long-hunger-body-assets-'));
 try{
  mkdirSync(join(directory,'scripts'));copyFileSync(new URL('scripts/build.mjs',root),join(directory,'scripts/build.mjs'));
  for(const file of ['index.html','favicon.svg'])copyFileSync(new URL(file,root),join(directory,file));
  cpSync(new URL('src',root),join(directory,'src'),{recursive:true});
  execFileSync(process.execPath,['scripts/build.mjs'],{cwd:directory,stdio:'pipe'});
  const builtStyles=styles(readFileSync(join(directory,'dist/index.html'),'utf8'));
  assert.equal(builtStyles.length,sourceStyles.length);
  for(const [i,href]of builtStyles.entries()){
   assert.match(href,/^\.\/assets\/[a-f0-9]{16}\/[a-z-]+\.css$/);
   const resolved=new URL(href,'https://example.test/games/the-long-hunger/index.html');
   assert.match(resolved.pathname,/^\/games\/the-long-hunger\/assets\/[a-f0-9]{16}\//,'CSS stays beneath the deployed game path');
   assert.equal(readFileSync(join(directory,'dist',href),'utf8'),readFileSync(new URL(sourceStyles[i],root),'utf8'),'The served stylesheet is the exact source asset');
  }
  assert.equal(builtStyles.filter(h=>h.endsWith('/experience-body.css')).length,1);
 }finally{rmSync(directory,{recursive:true,force:true});}
});
test('prepared v0.20 UI actions pass native contracts without claiming browser or campaign acceptance',()=>{
 const f=fixture(),result=verifyExperienceBrowserContracts(f);
 assert.equal(result.passed,true);assert.equal(result.browserChecksRun,false);assert.equal(result.campaignAcceptance,false);assert.deepEqual(result.scenarios,EXPERIENCE_BROWSER_SCENARIOS);
});
test('seven prepared native body shapes preserve distinct physical surfaces and the same healed scar',()=>{
 const f=fixture();assert.equal(f.bodies.length,7);
 const drawings=f.bodies.map(b=>{assert.deepEqual(restoreGame(structuredClone(b.state)),b.state);const html=experienceBodySpecimen(b.state,getView(b.state,{includePlanning:false}));assert.match(html,new RegExp(`data-surface="${b.surface}"`));assert.match(html,/data-memory="first-heart"/);return html;});
 assert.equal(new Set(drawings).size,7);
 const wounded=f.bodies.find(b=>b.id==='wounded'),healed=f.bodies.find(b=>b.id==='healed');assert.deepEqual(wounded.state.lifeBody.scars,healed.state.lifeBody.scars);assert(wounded.state.lifeBody.scars.length>0);
 assert.match(drawings[5],/is-hurt/);assert.doesNotMatch(drawings[6],/is-hurt/);
 const preview=renderExperienceBodyPreview(f.bodies,'./assets/0123456789abcdef/');
 assert.equal((preview.match(/<figure /g)||[]).length,7);assert.match(preview,/href="\.\/assets\/0123456789abcdef\/experience-body.css"/);
 const ids=[...preview.matchAll(/\sid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length,'Gallery IDs, gradients and accessible labels are unique');
 assert.doesNotMatch(preview,/<script|http:\/\/localhost|src\/experience-body/);
});
test('published v0.19 schema-18 save preserves paid work and gains no earned v0.20 content',()=>{
 const raw=JSON.parse(readFileSync(new URL('./fixtures/published-v19-paid-growth.json',import.meta.url),'utf8'));
 const result=verifyPublishedExperienceMigration(raw);assert.equal(result.fromSchema,18);assert.equal(result.toSchema,21);assert.equal(result.browserChecksRun,false);
});
test('browser gate retains prepared-evidence boundaries and never injects engine state into the page',()=>{
 const source=readFileSync(new URL('../scripts/browser-smoke.mjs',import.meta.url),'utf8');
 assert.match(source,/prepareExperienceBrowserFixtures/);assert.match(source,/verifyExperienceBrowserContracts/);
 assert.match(source,/experience-browser-fixtures/);assert.doesNotMatch(source,/page\.evaluate\([\s\S]{0,100}(?:restoreGame|createGame|window\.state|localStorage\.setItem)/);
});

test('old-letter browser history uses the exact canonical authored choice ID',()=>{
 assert.equal(EXPERIENCE_STORY_CHOICE,'story_returned_bottle_witness');
 assert(STORY_EVENT_CHOICES.story_returned_bottle.includes(EXPERIENCE_STORY_CHOICE));
 assert(!STORY_EVENT_CHOICES.story_returned_bottle.includes('witness'),'Bare choice shorthand is not a native story identity');
 const source=readFileSync(new URL('../scripts/browser-smoke.mjs',import.meta.url),'utf8');
 assert.match(source,/answered\.story\.records\[0\]\.choiceId,EXPERIENCE_STORY_CHOICE/);
});

// Browser-free tree adapter for the real renderer and patchDOM. This covers
// disclosure identity and attributes, not browser layout or interaction.
class PatchNode {
 constructor(name,attrs={},data=''){this.nodeName=name;this.nodeType=name==='#text'?3:1;this.attrs=attrs;this.data=data;this.childNodes=[];}
 get attributes(){return Object.entries(this.attrs).map(([name,value])=>({name,value}));}
 getAttribute(name){return this.attrs[name]??null;}hasAttribute(name){return Object.hasOwn(this.attrs,name);}setAttribute(name,value){this.attrs[name]=value;}removeAttribute(name){delete this.attrs[name];}
 appendChild(node){node.parent=this;this.childNodes.push(node);}get lastChild(){return this.childNodes.at(-1);}
 remove(){this.parent.childNodes.splice(this.parent.childNodes.indexOf(this),1);}
 replaceWith(node){this.parent.childNodes[this.parent.childNodes.indexOf(this)]=node;node.parent=this.parent;}
 get textContent(){return this.nodeType===3?this.data:this.childNodes.map(n=>n.textContent).join('');}
}
function panelTree(html){
 const root=new PatchNode('DIV'),stack=[root];
 for(const token of html.match(/<[^>]+>|[^<]+/g)||[]){
  if(token.startsWith('</')){stack.pop();continue;}
  if(!token.startsWith('<')){stack.at(-1).appendChild(new PatchNode('#text',{},token));continue;}
  const [,tag,attributes]=token.match(/^<([\w-]+)([^>]*)>$/),attrs={};
  for(const [,key,value]of attributes.matchAll(/([^\s=]+)(?:="([^"]*)")?/g))attrs[key]=value??'';
  const node=new PatchNode(tag.toUpperCase(),attrs);stack.at(-1).appendChild(node);stack.push(node);
 }
 assert.equal(stack.length,1,'The generated panel has balanced non-void elements');return root;
}
const bondTree=state=>panelTree(experienceBondsPanel(state,getView(state,{includePlanning:false})));
function findPatchNode(root,predicate){if(predicate(root))return root;for(const child of root.childNodes){const found=findPatchNode(child,predicate);if(found)return found;}return null;}
test('reciprocal visits preserve each disclosure identity and user state through open, close, reopen and payment',()=>{
 for(const [peopleOpen,returnsOpen]of [[false,true],[true,false]]){
  const state=fixture().reciprocal,root=bondTree(state);
  const disclosure=label=>findPatchNode(root,n=>n.nodeName==='DETAILS'&&n.childNodes.some(c=>c.nodeName==='SUMMARY'&&c.textContent===label));
  const people=disclosure('People with a moment to spare'),returns=disclosure('Earlier choices, later possibilities');
  for(const [node,open]of [[people,peopleOpen],[returns,returnsOpen]])open?node.setAttribute('open',''):node.removeAttribute('open');
  const render=()=>{
   patchDOM(root,bondTree(state));
   assert.equal(disclosure('People with a moment to spare').hasAttribute('open'),peopleOpen,'People keeps its own disclosure state');
   assert.equal(disclosure('Earlier choices, later possibilities').hasAttribute('open'),returnsOpen,'Earlier choices keeps its own disclosure state');
   assert.equal(disclosure('People with a moment to spare'),people);assert.equal(disclosure('Earlier choices, later possibilities'),returns);
  };
  for(const [action,payload]of [['life-bond-open',{id:'water-precedent'}],['life-bond-close',{}],['life-bond-open',{id:'water-precedent'}],['life-bond-choice',{id:'water-precedent:repair'}]]){
   assert.equal(act(state,action,payload).ok,true,action);render();
  }
  assert.equal(people.getAttribute('data-key'),'bond-visits');assert.equal(returns.getAttribute('data-key'),'bond-connections');
  const records=disclosure('The small things that stayed');assert.equal(records.getAttribute('data-key'),'bond-records');assert.equal(records.hasAttribute('open'),false);
  records.setAttribute('open','');render();assert.equal(disclosure('The small things that stayed'),records);assert(records.hasAttribute('open'));
  assert.equal(state.experienceBonds.records.length,1);assert.equal(state.experienceBonds.records[0].receipt.partnerPaid,32);
 }
});

test('every read control has one stable reader target before opening and after closing correspondence',()=>{
 const state=fixture().reciprocal,render=()=>lifeStoryPanel(state,getView(state,{includePlanning:false}));
 const checkRelation=html=>{
  assert.match(html,/aria-controls="life-story-reader"/,'The prepared contact has an actual Read control');
  assert.equal((html.match(/\sid="life-story-reader"/g)||[]).length,1,'Read controls always resolve to exactly one target');
 };
 const initial=render();checkRelation(initial);const root=panelTree(initial);
 const reader=()=>findPatchNode(root,n=>n.getAttribute?.('id')==='life-story-reader'),target=reader();
 assert(target.hasAttribute('hidden'),'The unopened target has no visible empty panel');assert.equal(target.textContent,'');
 for(const [action,hidden]of [['life-story-read',false],['life-story-close-reader',true],['life-story-read',false],['life-story-defer',true]]){
  assert.equal(act(state,action,action==='life-story-read'?{id:'contact'}:{}).ok,true,action);
  const html=render();checkRelation(html);patchDOM(root,panelTree(html));
  assert.equal(reader(),target,'The reader keeps the same DOM identity when opening or closing');
  assert.equal(target.hasAttribute('hidden'),hidden);
  if(hidden)assert.equal(target.textContent,'');else assert.match(target.textContent,/Pause to consider this decision/);
  assert.equal(state.experienceBonds.records.length,0);assert.equal(state.lifeStory.records.length,0,'Reading or closing never answers the encounter');
 }
});
