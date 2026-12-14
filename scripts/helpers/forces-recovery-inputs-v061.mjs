/** Authored capacities followed by actual public operations. NOT an earned glacier campaign. */
import assert from 'node:assert/strict';
import {createGame,act,step,restoreGame,getView,ORGANS} from '../../src/engine.js';
import {addGroup} from '../../src/forces.js';
import {armored} from '../../tests/helpers/biological-choices-v057.mjs';
import {paidGroup} from '../../tests/helpers/force-fixtures.js';
const json=x=>JSON.parse(JSON.stringify(x));
const exact=s=>{const copy=json(s);assert.deepEqual(json(restoreGame(copy)),copy);return copy;};
function advance(s,predicate,limit,choices){if(s.paused)assert(act(s,'pause').ok);for(let i=0;i<limit*4&&!predicate();i++){
 if(s.event){assert.equal(s.event.id,'echo','Unexpected decision: stop, do not select an arbitrary answer.');const at=s.elapsed;assert(act(s,'choice',{id:'listen'}).ok);choices.push({eventId:'echo',choiceId:'listen',at,meaning:'Remember the voice; keep growing.'});if(s.paused)assert(act(s,'pause').ok);}
 assert(!s.lifeStory?.pending,'Stop at an unexpected story decision.');step(s,.25);
 }assert(predicate(),'Bounded native continuation did not reach its requested state.');}
export function createForceRecoveryInputsV061(){
 const inputs=[];let{s,g}=armored();s=restoreGame(json(s));const split=act(s,'group-split',{id:g.id,count:1});assert(split.ok);if(!s.paused)assert(act(s,'pause').ok);
 inputs.push({id:'reunion',state:exact(s),selected:{action:'brood-reunite',payload:{siteId:'hollow',groupIds:[g.id,split.groupId]}},provenance:{kind:'authored-capacity-native-continuation',description:'Existing authored nursery/armored-body fixture; armor was paid and timed. Public split preserves its exact capital and food. No reunion has occurred.'}});
 ({s}=armored());s.campaign.act=2;s.discoveries.push('sovereignty');s.campaign.policies.authority='rule';
 const source=s.sites.find(t=>t.id==='quarry'),target=s.sites.find(t=>t.id==='city');Object.assign(source,{owned:true,discovered:true,biomass:5000,health:1});
 for(const id of ['nursery','cortex','collector']){source.organs[id]=1;source.organCosts[id]=[ORGANS.find(o=>o.id===id).cost];}target.discovered=true;
 const attacker=paidGroup(s,'warden','quarry',{fundingSiteId:'quarry',count:20,biomass:100});attacker.readiness=.35;
 const collector=paidGroup(s,'hive_porter','quarry',{fundingSiteId:'quarry',count:4,biomass:60}),escort=paidGroup(s,'warden','quarry',{fundingSiteId:'quarry',biomass:60});
 addGroup(s,{actorId:'cities',formId:'warden',capital:Array(5).fill(70),siteId:'city',biomass:50});s.campaign.factions.cities.biomass-=400;s.campaign.factions.cities.spent+=400;
 s=restoreGame(json(s));const initial=exact(s),choices=[],operation=act(s,'operation',{kind:'secure',sourceId:'quarry',siteId:'city',groupIds:[attacker.id],support:300,withdrawAt:.1});assert(operation.ok,operation.message);
 advance(s,()=>['won','lost','withdrawn'].includes(s.forces.operations.find(o=>o.id===operation.operationId).status),250,choices);
 const battle=s.forces.operations.find(o=>o.id===operation.operationId);assert.equal(battle.status,'won');assert(s.forces.recovery.createdKg>0);const afterBattle=exact(s);
 assert(act(s,'group-move',{id:collector.id,siteId:'city'}).ok);assert(act(s,'group-move',{id:escort.id,siteId:'city'}).ok);
 advance(s,()=>[collector.id,escort.id].every(id=>{const g=s.forces.groups.find(g=>g.id===id);return g?.location.kind==='site'&&g.location.siteId==='city';}),60,choices);
 if(!s.paused)assert(act(s,'pause').ok);s.selectedSite='city';const offer=getView(s).forces.recovery.offers.find(o=>o.quote.ok&&o.payload.groupIds[0]===collector.id&&o.payload.groupIds[1]===escort.id&&o.payload.destinationId==='quarry');assert(offer);
 inputs.push({id:'battlefield-recovery',state:exact(s),selected:{action:offer.action,payload:offer.payload},provenance:{kind:'authored-capacity-native-continuation',description:'Authored5000kg moraine bank, nursery/cortex/collector and sovereignty setup. Twenty wardens, four carriers, escort and carried food were debited from that initial bank; five human wardens+50kg supply were debited from their existing420kg account. A public300kg operation physically travelled/fought/won; actual casualties created the only remains. Public group moves delivered recovery bodies. Echo/listen is the single explicitly precommitted narrative choice. No recovery job or yield is pre-completed.',choices,operationId:operation.operationId,grossBattleLossKg:battle.losses,createdRawKg:s.forces.recovery.createdKg,initial,afterBattle}});
 return inputs;
}
export function completeForceRecoveryInputV061(input){const s=restoreGame(json(input.state));assert(act(s,input.selected.action,input.selected.payload).ok);const choices=[];advance(s,()=>s.forces.recovery.jobs.at(-1).status==='completed',250,choices);if(!s.paused)assert(act(s,'pause').ok);return{state:exact(s),choices,receipt:json(s.forces.recovery.jobs.at(-1))};}
