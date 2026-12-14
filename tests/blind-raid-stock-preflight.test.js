import test from 'node:test';import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';import {paidGroup} from './helpers/force-fixtures.js';
import {swarmRaidQuote} from '../src/swarm-raids.js';import {operationPreview} from '../src/forces.js';
import {combatPreflightMarkup} from '../src/campaign-command-ui.js';import {hungerSwarmQuote,hungerSwarmView,hungerSwarmNurseryForecast} from '../src/hunger-swarm.js';import {hungerSwarmPanel} from '../src/hunger-swarm-ui.js';
// Authored quote boundary, not a played campaign or altered original export.
test('raid preflight uses native estimated resistance and paid supply without a state change',()=>{
 const s=createGame('hollow',{initializeMicrobial:false});s.sites[0].biomass=1000;const t=s.sites.find(t=>t.id==='marsh');t.discovered=true;t.owner='cities';t.population=100;t.industry=12;
 const g=paidGroup(s,'warden','hollow'),p={sourceId:'hollow',siteId:'marsh',groupIds:[g.id],support:40,withdrawAt:.35,count:1},before=JSON.stringify(s),q=swarmRaidQuote(s,p),expected=operationPreview(s,{...p,kind:'raid'});
 assert.equal(q.combat.attack,expected.attack);assert.equal(q.combat.opposition,2.2);assert.equal(q.combat.oppositionIsEstimate,true);assert.equal(q.cost,40);assert.equal(JSON.stringify(s),before);
 const html=combatPreflightMarkup(q.combat);assert.match(html,/estimated opposition 2.2/);assert.match(html,/weaker/);assert.match(html,/35%/);assert.match(html,/Readiness can fall before a body is lost/);
});
test('finite conversion previews downstream nursery shortfall and harvest tradeoff',()=>{
 const s=createGame('hollow',{initializeMicrobial:false});s.discoveries.push('rooting');s.sites[0].feedstock=173.9421002202837;const warning=hungerSwarmNurseryForecast(s,'convert','hollow');assert.match(warning,/300 kg/);assert.match(warning,/cannot meet/);assert.doesNotMatch(warning,/173.9421002202837/);
 assert.match(hungerSwarmNurseryForecast(s,'harvest','hollow'),/Harvest does not add converted/);
 const m=hungerSwarmView(s);assert.match(hungerSwarmPanel(s,{hungerSwarm:m}),/nursery-stock-forecast/);
});
