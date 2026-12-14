import test from 'node:test';
import assert from 'node:assert/strict';
import {lazyDetails} from '../src/lazy-details-ui.js';
import {engagementPanel} from '../src/engagement-ui.js';
import {lifeRhythmPanel} from '../src/life-rhythm-ui.js';
import {progressiveLivingWorldSection} from '../src/living-world-guidance-ui.js';

test('closed disclosures do not evaluate their bodies and open/close preserves stable identity',()=>{
 const expanded=new Set();let calls=0;
 const render=()=>{calls++;return '<button data-action="actual-action">Real action</button>';};
 const closed=lazyDetails('world','World · 12 current',render,{expanded,className:'life-section'});
 assert.equal(calls,0);assert.match(closed,/data-key="world" data-lazy-disclosure="world"/);assert.match(closed,/World · 12 current/);assert.doesNotMatch(closed,/actual-action/);
 expanded.add('world');const open=lazyDetails('world','World · 12 current',render,{expanded});
 assert.equal(calls,1);assert.match(open,/ open>/);assert.match(open,/data-action="actual-action"/);
 expanded.delete('world');assert.doesNotMatch(lazyDetails('world','World',render,{expanded}),/actual-action/);assert.equal(calls,1);
 assert.match(lazyDetails('world','World',render),/actual-action/);assert.equal(calls,2);
});

test('lazy details escape identity and class attributes',()=>{
 const html=lazyDetails('x"<y','Safe',()=>'',{expanded:new Set(),className:'a"<b'});
 assert.match(html,/data-key="x&quot;&lt;y"/);assert.match(html,/class="a&quot;&lt;b"/);
});

test('guidance summaries and urgent notices remain outside the deferred body',()=>{
 let calls=0;const expanded=new Set(),view={uiDisclosures:expanded,livingWorldGuidance:{sections:[{system:'minds',label:'People within',count:2,notice:{title:'Support failing',status:'blocked',detail:'Restore power now.'}}],pressures:[]}};
 const render=()=>{calls++;return '<button data-action="support">Support</button>';};
 const closed=progressiveLivingWorldSection({},view,'minds',render);
 assert.equal(calls,0);assert.match(closed,/Support failing/);assert(closed.indexOf('Restore power now.')<closed.indexOf('<details'));
 assert.match(closed,/People within · 2 current/);assert.doesNotMatch(closed,/data-action="support"/);
 expanded.add('living-world-details-minds');assert.match(progressiveLivingWorldSection({},view,'minds',render),/data-action="support"/);assert.equal(calls,1);
});

test('engagement keeps pending decisions and first work visible but defers passive bulk',()=>{
 const blocked=()=>{throw Error('Collapsed body was evaluated');};
 const operations=[{id:'one',title:'First work',description:'Visible work',choices:[]},{id:'two',title:'Second work',description:'Other work',choices:[]},{id:'three',title:'Passive work',get description(){return blocked();},choices:[]},{id:'decision',title:'Pending answer',awaitingDecision:true,description:'Answer me now',choices:[]}];
 const view={uiDisclosures:new Set(),engagement:{visible:true,operations,policies:[{id:'p',get title(){return blocked();}}],institutions:[{id:'i',get name(){return blocked();}}]}};
 // Pending work sorts first; only the first passive operation stays expanded.
 operations[1]={...operations[1],get description(){return blocked();}};
 const html=engagementPanel({},view);
 assert.match(html,/Answer me now/);assert.match(html,/Visible work/);assert.match(html,/Second work/);assert.match(html,/Passive work/);
 assert.match(html,/data-lazy-disclosure="engagement-policies"/);assert.match(html,/data-lazy-disclosure="engagement-institutions"/);
 assert.match(html,/Time will not choose an answer/);
});

test('standing-order and history bodies defer work while commitment notices remain visible',()=>{
 const expanded=new Set(),view={uiDisclosures:expanded,lifeRhythm:{orders:[{id:'order',name:'Supply route',status:'Off',get description(){throw Error('Closed order was generated');}}],history:[{get detail(){throw Error('Closed history was generated');}}],commitments:[{title:'Paid transport',detail:'Waiting on real delivery'}],opportunities:[],situations:[],interval:10}};
 let html=lifeRhythmPanel({},view);assert.match(html,/Waiting on real delivery/);assert.match(html,/1 available standing order/);assert.doesNotMatch(html,/Supply route/);
 expanded.add('life-rhythm-orders');html=lifeRhythmPanel({},view);assert.match(html,/Supply route · Off/);assert.doesNotMatch(html,/data-life-form=/);
});
