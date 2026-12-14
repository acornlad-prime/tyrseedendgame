import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryFocusQuotePreview,planetaryInvasionPanel} from '../src/planetary-invasion-ui.js';
import {PLANETARY_COGNITION_FOCUS} from '../src/planetary-cognition-content.js';
const quote={ok:true,theaterId:'as_south',mode:'instinct',costKg:0};
const view={visible:true,active:true,theaters:[{id:'as_south',name:'South Asian body',roles:{},namedSites:[]}],profiles:[],roles:[],links:[],shipments:[],cognition:{nodes:[{theaterId:'as_south',focusMode:'routine'}]}};
test('focus confirmation names quoted mode and its tradeoff before commit',()=>{
 const before=JSON.stringify({quote,view}),html=planetaryFocusQuotePreview(quote,view);
 assert.match(html,/Chosen focus: Simple instincts \(currently Share attention\)/);assert(html.includes(`${PLANETARY_COGNITION_FOCUS.instinct.demand*100}%`));assert.match(html,/coordination and concealment are reduced/);assert.match(html,/neural plans also become less effective/);assert.match(html,/No new attention or tissue/);assert.equal(JSON.stringify({quote,view}),before);
 const full=planetaryInvasionPanel(view,{selectedId:'as_south',preview:{action:'planetary-cognition-focus',payload:{theaterId:'as_south',mode:'instinct'},quote}});
 assert(full.indexOf('Chosen focus: Simple instincts')<full.indexOf('Commit this order'));
 assert.match(full,/data-action="planetary-cognition-focus" data-life-payload="\{&quot;theaterId&quot;:&quot;as_south&quot;,&quot;mode&quot;:&quot;instinct&quot;\}"/);
});
test('only a valid quoted mode gets a confirmation; alternative modes retain real names',()=>{
 assert.equal(planetaryFocusQuotePreview({...quote,ok:false},view),'');assert.equal(planetaryFocusQuotePreview({...quote,mode:'invented'},view),'');
 const html=planetaryFocusQuotePreview({...quote,mode:'focused'},view);assert.match(html,/Chosen focus: Focus here/);assert.match(html,/higher priority/);assert.doesNotMatch(html,/25%|coordination and concealment are reduced/);
});
