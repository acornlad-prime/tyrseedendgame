import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openingLesson,detectionStatus} from '../src/opening-guidance.js';
import {neuralAttentionPotentialPreview} from '../src/neural-retention-ui.js';
import {earthObserversPanel} from '../src/earth-observers-ui.js';

function visible(html){let depth=0,out='';for(const piece of html.split(/(<\/?details\b[^>]*>)/)){if(/^<details\b/.test(piece)){depth++;continue;}if(/^<\/details/.test(piece)){depth--;continue;}if(!depth)out+=piece;}return out;}
test('opening guidance carries a physical voice while lethal choices remain explicit',()=>{
 const s={sites:[{id:'hollow',name:'First hollow'}],selectedSite:'hollow'};
 assert.match(openingLesson(s,'awakening').body,/Everything you grow must come from somewhere/);
 assert.match(openingLesson(s,'first-contact').body,/Someone has met you/);
 const contact=detectionStatus({...s,event:{id:'community-hunt'}},{});
 assert.match(contact.detail,/Capture keeps them alive. Processing kills them/);assert.match(contact.detail,/Time is paused/);
});
test('attention default gives current, already paid and proposed figures; technical assumptions stay in details',()=>{
 const quote={attentionPotential:{currentAttentionSupply:2,queuedPotentialAttentionSupply:4,potentialAttentionSupply:8,marginalAttention:4,connectedNow:false,suppliedNow:false,conditions:['Conditional component calculation and a long source-account caveat.']}};
 const before=structuredClone(quote),html=neuralAttentionPotentialPreview(quote),shown=visible(html);
 for(const phrase of ['Working now: 2','Already paid, once mature and supplied: 4','can add 4','body to 8','Disconnected','needs supply'])assert(shown.includes(phrase),phrase);
 assert.doesNotMatch(shown,/Conditional component|source-account caveat|not an immediate gain/);
 assert.match(html,/<details><summary>How this forecast works/);assert.match(html,/Conditional component calculation/);assert.deepEqual(quote,before);
});
test('body consequences keep source limits available without repeating them in the primary paragraph',()=>{
 const html=earthObserversPanel({visible:true,records:[],bodyRecords:[{id:'causal-1',current:true,title:'A familiar trail',body:'The remembered habits now shape your infiltration.',evidence:'Exact source and limits.'}]});
 assert.match(html,/data-key="causal-1" open/);assert.match(html,/<details><summary>Source and limits/);assert.match(html,/What your body did/);
 assert.doesNotMatch(html,/not human broadcasts|None is a judgment of innocence/);
});
test('reviewed phase entrypoints retain their concrete revised voice',()=>{
 const anchors={
  'origins-ui.js':'Something long frozen is waking',
  'microbial-origin-ui.js':'Changing now:',
  'local-organism-ui.js':'Every mouth shares',
  'biological-process-ui.js':'The rear body softens',
  'body-workspace-ui.js':'Reordering projects will not free that power',
  'campaign-command-ui.js':'Set a standing order',
  'regional-development-ui.js':'People need food, water and a way through',
  'hunger-swarm-ui.js':'Find a place. Send a supplied force.',
  'hunger-domains-ui.js':'This order kills inhabitants',
  'planetary-cognition-content.js':'Lay a misleading trail',
  'fleet-ui.js':'The current passage continues',
  'mother-ui.js':'Mother rebuilds ancestral forms',
  'experience-finales-ui.js':'Choosing one does not erase promises',
  'world-news-ui.js':'The human world keeps its own news',
 };
 for(const [file,phrase]of Object.entries(anchors))assert(readFileSync(new URL('../src/'+file,import.meta.url),'utf8').includes(phrase),file);
});
