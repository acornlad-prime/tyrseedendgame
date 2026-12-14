import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,getView,act} from '../src/engine.js';
import {mindContinuityForcesProjection} from '../src/mind-continuity.js';
import {contextualMovementPanel} from '../src/contextual-movement-ui.js';
import {travelProvisionAdvice} from '../src/travel-provision-ui.js';
import {hungerMarineTransportPanel,marineActivationNote} from '../src/hunger-marine-ui.js';
import {knowledgeForcesPanel,knowledgeWorkPanel} from '../src/knowledge-presentation-ui.js';
import {fleetRequirementText} from '../src/fleet-ui.js';
import {paidGroup} from './helpers/force-fixtures.js';
import {anatomy} from './helpers/mobility-fixture.js';
const site=(s,id)=>s.sites.find(t=>t.id===id);
test('own walking scout remains in received command projection and contextual movement after departure',()=>{
 const s=createGame();s.microbialOrigin.stage='emerged';site(s,'hollow').biomass=500;site(s,'marsh').discovered=true;anatomy(s,'hollow',{senses:1,cortex:1});s.flags={encounter:true,echo:true};
 const g=paidGroup(s,'scout','hollow');assert(act(s,'group-move',{groupId:g.id,siteId:'marsh'}).ok);
 const before=JSON.stringify(s),p=mindContinuityForcesProjection(s);const own=p.find(x=>x.id===g.id);assert(own?.information.current);assert.equal(own.location.kind,'travel');assert.equal(own.location.to,'marsh');
 const v=getView(s);assert(v.presentation.forces.some(x=>x.id===g.id&&x.information.current));assert.match(contextualMovementPanel(s,v),/travelling reserve/);assert.match(knowledgeForcesPanel(v),/travelling from/);assert.match(knowledgeWorkPanel(s,v),/data-section="marine-transport"/);assert.equal(JSON.stringify(s),before);
 const foreign=structuredClone(g);foreign.id='foreign-traveller';foreign.actorId='cities';s.forces.groups.push(foreign);assert(!mindContinuityForcesProjection(s).some(x=>x.id===foreign.id));
});
test('one-way quote explicitly warns about return without auto-purchasing more food',()=>{
 const g={biomass:0,movementQuote:{reserve:3,automaticProvision:3,duration:30,upkeep:.04}},before=structuredClone(g);const html=travelProvisionAdvice(g);
 assert.match(html,/One-way provisions only/);assert.match(html,/arrival reserve: 1.8 kg/);assert.match(html,/at least 4.2 kg/);assert.match(html,/unowned or depleted destination/);assert.deepEqual(g,before);assert.equal(travelProvisionAdvice({...g,location:{kind:'travel'}}),'');
 assert.match(travelProvisionAdvice({...g,biomass:30,movementQuote:{...g.movementQuote,automaticProvision:0}}),/Return provisions at current travel rates/);
});
test('primary marine transport leads with actual passages and distinguishes preparation from travel',()=>{
 const m={visible:true,siteName:'Launch root',siteId:'a',offers:[],structures:[],destinations:[],landingOffers:[],passages:[{id:'marine-1',sourceName:'Launch root',targetName:'Distant shore',status:'preparing',groupId:'g1',cargo:110,progress:10,duration:45,travelDuration:270}]};
 const html=hungerMarineTransportPanel({}, {hungerMarine:m});assert.match(html,/id="marine-transport"/);assert(html.indexOf('Launch root → Distant shore')<html.indexOf('Grow marine anatomy'));assert.match(html,/Finishing preparation starts travel; it is not arrival/);assert.match(html,/ready Envoy/);
 m.passages[0]={...m.passages[0],status:'travelling',travelProgress:20};assert.match(hungerMarineTransportPanel({}, {hungerMarine:m}),/250.0 game seconds of passage remain/);
 m.passages[0].status='delivered';const landed=hungerMarineTransportPanel({}, {hungerMarine:m});assert.match(landed,/Disembark this group/);assert.doesNotMatch(landed,/Disembark for local diplomacy/);
});
test('fleet prerequisites use actual discoverable pattern names',()=>{const text=fleetRequirementText('Recover closed_ecologies, ark_design and void_adaptation.');assert.match(text,/A small world, kept alive/);assert.match(text,/Room for what you carry/);assert.match(text,/Life without a surrounding world/);assert.doesNotMatch(text,/_/);});

test('new marine anatomy explains its first upkeep check without replacing genuine blockers',()=>{
 assert.match(marineActivationNote({status:'suspended',completedAt:100,serviceSeconds:0,reason:'Awaiting funded upkeep and service power.'}),/Resume time for the next upkeep/);
 assert.equal(marineActivationNote({status:'suspended',completedAt:100,serviceSeconds:0,reason:'Restore supporting marine anatomy.'}),'');
 assert.equal(marineActivationNote({status:'building',completedAt:null,reason:''}),'');
});
