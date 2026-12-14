import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {restoreGame,getDisplayView} from '../src/engine.js';
import {planetaryInvasionPanel} from '../src/planetary-invasion-ui.js';
import {displayRequestSignature} from '../src/display-request.js';
const keys=['invasion-theater-account','invasion-material-account','planetary-invasion-reports'];
function disclosure(html,key){
 const marker=`data-key="${key}"`,at=html.indexOf(marker);assert(at>=0,key);
 const start=html.lastIndexOf('<details',at),tags=/<\/?details\b[^>]*>/g;tags.lastIndex=start;let depth=0,match;
 while((match=tags.exec(html))){depth+=match[0].startsWith('</')?-1:1;if(!depth)return html.slice(start,tags.lastIndex);}
 throw Error(`Unclosed disclosure ${key}`);
}
const body=html=>html.slice(html.indexOf('</summary>')+10,-10);
const normalize=html=>html.replace(/ data-lazy-disclosure="[^"]*"/g,'').replace(/(<details\b[^>]*?) open(?=>)/g,'$1');
const state=restoreGame(JSON.parse(readFileSync(new URL('../docs/qa/gameplay-v061/input-sector-post.json',import.meta.url))));
const view=getDisplayView(state,{displayRequest:{version:1,tab:'operations',siteId:state.selectedSite,theaterId:'oc_australia',openSections:[],expandedDisclosures:[],foodManagementPreview:false,selection:{planningSelection:null}}}).planetaryInvasion;
test('closed account disclosures omit hidden markup while exact native summaries remain',()=>{
 const before=JSON.stringify(state),eager=planetaryInvasionPanel(view,{selectedId:'oc_australia'}),closed=planetaryInvasionPanel(view,{selectedId:'oc_australia',expanded:new Set()});
 for(const key of keys){const full=disclosure(eager,key),small=disclosure(closed,key);assert.equal(body(small),'');assert.equal(small.match(/<summary>[\s\S]*?<\/summary>/)[0],full.match(/<summary>[\s\S]*?<\/summary>/)[0]);assert(small.includes(`data-lazy-disclosure="${key}"`));}
 assert.equal(JSON.stringify(state),before);
});
test('each reopened account contains the exact eager body and signature distinguishes expansion',()=>{
 const eager=planetaryInvasionPanel(view,{selectedId:'oc_australia'});
 for(const key of keys){const options={selectedId:'oc_australia',expanded:new Set([key])},open=planetaryInvasionPanel(view,options),reopen=planetaryInvasionPanel(view,options);assert.equal(normalize(disclosure(open,key)),disclosure(eager,key));assert.equal(disclosure(reopen,key),disclosure(open,key));assert.notEqual(displayRequestSignature({openSections:[]}),displayRequestSignature({openSections:[key]}));}
});
test('closed reports do not construct historical rows; selected front and paid work stay visible',()=>{
 const reportless={...view};Object.defineProperty(reportless,'news',{get(){throw Error('Closed reports should not read history rows');}});
 const html=planetaryInvasionPanel(reportless,{selectedId:'oc_australia',expanded:new Set(['manual-front-oc_australia'])});
 assert(html.includes('Selected front'));assert(html.includes('data-invasion-form-id="sector-post-oc_australia"'));assert(html.includes('Commitments at this front'));assert(html.includes('Local anatomy, ground and ongoing work'));
});
