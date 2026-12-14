import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,getView,act} from '../src/engine.js';
import {contextualMovementPanel} from '../src/contextual-movement-ui.js';
import {paidGroup} from './helpers/force-fixtures.js';
import {anatomy} from './helpers/mobility-fixture.js';
const at=(s,id='hollow')=>s.sites.find(x=>x.id===id);
function ready(){const s=createGame();s.microbialOrigin.stage='emerged';at(s).biomass=500;anatomy(s,'hollow',{senses:1,cortex:1});s.flags={encounter:true,echo:true};return s;}

test('movement offers only actual connected discovered destinations and quotes actual provision',()=>{
 const s=ready(),g=paidGroup(s,'scout','hollow');for(const site of s.sites)site.discovered=true;
 const view=getView(s),group=view.forces.groups.find(x=>x.id===g.id);
 assert.deepEqual(group.destinations.map(d=>d.id),['marsh','quarry']);
 const before=at(s).biomass,quote=group.movementQuote;
 assert.equal(act(s,'group-move',{groupId:g.id,siteId:'marsh'}).ok,true);
 assert.equal(before-at(s).biomass,quote.automaticProvision);assert.equal(g.biomass,quote.reserve);assert.equal(g.location.duration,quote.duration);
});

test('an unexplored region surfaces its adjacent scout, paid exploration and source provision together',()=>{
 const s=ready(),g=paidGroup(s,'scout','hollow');s.selectedSite='marsh';const view=getView(s),before=JSON.stringify(s),html=contextualMovementPanel(s,view);
 assert.match(html,/data-action="explore" data-site="marsh"/);assert.match(html,new RegExp(`data-action="group-supply" data-group="${g.id}"`));assert.ok(html.includes(at(s).name));assert.match(html,/15 kg/);assert.equal(JSON.stringify(s),before);
 const balance=at(s).biomass;assert.equal(act(s,'explore',{siteId:'marsh'}).ok,true);assert.equal(balance-at(s).biomass,15);assert.equal(s.projects[0].groupId,g.id);
});

test('explicit contextual supply uses the displayed source and exact available amount',()=>{
 const s=ready(),g=paidGroup(s,'scout','hollow');at(s).biomass=11;
 const quoted=getView(s).forces.groups.find(x=>x.id===g.id).supplyQuote;assert.equal(quoted.amount,11);
 assert.equal(act(s,'group-supply',{groupId:g.id,amount:30}).ok,true);assert.equal(g.biomass,11);assert.equal(at(s).biomass,0);
});
