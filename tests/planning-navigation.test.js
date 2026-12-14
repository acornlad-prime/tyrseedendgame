import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,getView,act,ORGANS,DISCOVERIES} from '../src/engine.js';
import {deferredPlanningControl,revealPlanningTarget} from '../src/planning-navigation.js';

test('an opening life exposes the full disabled action catalogue and promotes the selected future dependency',()=>{
 const s=createGame(),before=structuredClone(s),view=getView(s);
 assert.deepEqual(s,before);assert.equal(view.organs.length,ORGANS.length);assert.equal(view.discoveries.length,DISCOVERIES.length);
 const carrier=view.organs.find(o=>o.id==='carrier_gate'),ark=view.organs.find(o=>o.id==='ark');
 assert(carrier);assert.match(carrier.disabledReason,/Act 4/);
 assert.equal(deferredPlanningControl(carrier,'build:carrier_gate','build:carrier_gate',1),false);
 assert.equal(deferredPlanningControl(ark,'build:ark','build:carrier_gate',1),true);
 const star=view.discoveries.find(d=>d.id==='stellar_navigation');assert(star.routes.length);assert(star.routes.every(r=>/Act 4/.test(r.disabledReason)));
 assert.equal(deferredPlanningControl(star,'research:stellar_navigation','research:stellar_navigation',1),false);
 assert.equal(deferredPlanningControl(star,'research:stellar_navigation','build:carrier_gate',1),true);
 assert.equal(act(s,'build',{id:'carrier_gate'}).ok,false);assert.equal(act(s,'research',{id:'stellar_navigation'}).ok,false);assert.deepEqual(s,before);
});
function node(tag,attrs={},parent=null){return {tagName:tag,parentElement:parent,open:false,attributes:{...attrs},getAttribute(k){return this.attributes[k]??null;},hasAttribute(k){return Object.hasOwn(this.attributes,k);},setAttribute(k,v){this.attributes[k]=v;},scrollIntoView(){this.scrolled=true;},focus(){this.focused=true;}};}
function root(nodes){return {querySelectorAll(selector){return nodes.filter(n=>n.hasAttribute(selector==='[data-key]'?'data-key':'data-action'));},getElementById(id){return nodes.find(n=>n.getAttribute('id')===id);}};}
test('action navigation reveals nested known research without opening its unrelated quote or sibling groups',()=>{
 const outer=node('DETAILS',{'data-key':'known-patterns'}),inner=node('DETAILS',{},outer),card=node('ARTICLE',{'data-key':'discovery:unused'},inner);card.attributes['data-key']='discovery-stellar_navigation';const quote=node('DETAILS',{'data-key':'quote-research:stellar_navigation'},card),unrelated=node('DETAILS',{'data-key':'future-patterns'});
 assert.equal(revealPlanningTarget(root([outer,inner,card,quote,unrelated]),{key:'research:stellar_navigation'}),card);
 assert(outer.open&&inner.open&&card.scrolled&&card.focused);assert.equal(quote.open,false);assert.equal(unrelated.open,false);
});
test('fleet and federation sections open themselves and every enclosing disclosure',()=>{
 for(const id of ['fleet-construction','federation-options','federation-voyage-options']){const outer=node('DETAILS'),section=node('DETAILS',{id},outer);assert.equal(revealPlanningTarget(root([outer,section]),{key:'domain:preview',section:id}),section);assert(outer.open&&section.open&&section.scrolled);}
});
test('organ links target the real card rather than its planner quote; absent destinations safely fall back',()=>{
 const card=node('ARTICLE',{'data-key':'organ-carrier_gate'}),quote=node('DETAILS',{'data-key':'quote-build:carrier_gate'});assert.equal(revealPlanningTarget(root([quote,card]),{key:'build:carrier_gate'}),card);assert(card.scrolled&&card.focused);assert.equal(quote.open,false);assert.equal(revealPlanningTarget(root([]),{key:'build:missing'}),null);
});
test('a federation preview preserves the daughter holding selected for the terms',()=>{
 const s=createGame();s.campaign.act=4;for(const id of ['marsh','quarry'])Object.assign(s.sites.find(p=>p.id===id),{owned:true,discovered:true});s.campaign.daughters.push({id:'daughter-1',name:'Aster',siteId:'marsh',holdings:['marsh','quarry'],status:'independent',mandate:'expand',loyalty:80,discoveries:[],history:[],project:null,grievance:0});s.selectedSite='quarry';
 const first=getView(s),quote=first.planning.plans.find(p=>p.key==='federation:trade:daughter-1:hollow:quarry::out');assert(quote);assert.equal(quote.navigation.siteId,'quarry');s.selectedSite=quote.navigation.siteId;assert(getView(s).planning.plans.some(p=>p.key===quote.key));
});

test('creature use links reveal named card and quote rather than an anonymous Grow button',()=>{
 const outer=node('DETAILS'),card=node('ARTICLE',{},outer),action=node('BUTTON',{'data-action':'creature','data-id':'envoy'},card);action.closest=()=>card;
 assert.equal(revealPlanningTarget(root([card,action]),{key:'creature:envoy'}),card);assert(outer.open&&card.scrolled&&card.focused);assert.equal(action.focused,undefined);
});
