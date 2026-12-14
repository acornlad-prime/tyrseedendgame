/** Strict-current AUTHORED diagnostic, never an earned campaign checkpoint.
 * Starting holdings reuse the explicitly authored biological-choices fixture.
 * Colony growth, shedding, human travel and current response then use actual
 * public commands and quarter-second full-engine steps, without completing jobs
 * by hand, fabricating a shell, granting people or clearing later decisions. */
import assert from 'node:assert/strict';
import {armored} from '../../tests/helpers/biological-choices-v057.mjs';
import {act,step,restoreGame,quoteColonyHuman} from '../../src/engine.js';
import {addGroup,launchOperation} from '../../src/forces.js';
export function createColonyHumanBrowserFixture(){
 const {s,g}=armored(),startAt=s.elapsed;
 const found=act(s,'colony-found',{siteId:'hollow',family:'absorptive',tissueKg:10,reserveKg:30});assert(found.ok,found.reason||found.message);
 assert(act(s,'group-molt',{groupId:g.id}).ok);s.paused=false;
 const advance=seconds=>{for(let i=0;i<seconds*4;i++){assert(!s.event&&!s.ending,'Diagnostic stopped at a real decision or ending.');step(s,.25);}};
 advance(110);assert.equal(s.colonyFields.patches[0].job,null);assert.equal(s.forces.molting.shells.length,1);
 // Authored local military capacity, not spawned by the response module.
 // No population is added: the existing marsh census is left untouched.
 const source=s.sites.find(t=>t.id==='marsh'),sourcePopulation=source.population;
 Object.assign(source,{owner:'directorate',owned:false,industry:10,health:1});
 s.campaign.factions.directorate.biomass=1000;
 for(const id of ['hollow','marsh'])if(!s.campaign.factions.directorate.knownSites.includes(id))s.campaign.factions.directorate.knownSites.push(id);
 const human=addGroup(s,{actorId:'directorate',formId:'warden',siteId:'marsh',capital:[70,70,70],biomass:30});
 const op=launchOperation(s,{actorId:'directorate',kind:'secure',sourceId:'marsh',siteId:'hollow',groupIds:[human.id],support:100},{note:()=>{},attention:()=>100,usedAttention:()=>0,militaryStrategy:()=>null});assert(op.ok,op.message);
 advance(40);s.paused=true;s.selectedSite='hollow';assert.equal(source.population,sourcePopulation);
 const shell=s.forces.molting.shells[0],selected={siteId:'hollow',fieldId:found.patchId,groupId:g.id,humanGroupId:human.id,operationId:op.operationId,shellId:shell.id};
 assert(s.colonyHumanResponse.responses.some(r=>r.status==='preparing'));
 assert(quoteColonyHuman(s,'colony-objective',{...selected,kind:'observation',targetId:null}).ok);
 assert(quoteColonyHuman(s,'colony-decoy',selected).ok);
 const state=restoreGame(JSON.parse(JSON.stringify(s)));
 return {state,selected,provenance:{kind:'authored-current-native-diagnostic',earned:false,description:'Authored starting body, bank, cortex/nursery/collector and armored mobile group; actual public colony founding and molting; 150 seconds of full current-engine quarter steps; authored existing human formation and finite carried/treasury supply followed by actual launched travel and response.',authoredInputs:['tests/helpers/biological-choices-v057.mjs armored() starting holdings','marsh civic authority/industry=10, unchanged census','directorate treasury=1000, three existing 70 kg human bodies with 30 carried supply'],nativeActions:['colony-found 10 kg tissue +30 kg reserve','group-molt actual surviving paid armor','human secure operation spends 100 native support','full-engine .25 second steps'],startAt,endAt:s.elapsed,nativeSeconds:s.elapsed-startAt,populationGranted:0,sourcePopulation,strictCurrentRestore:true,limitations:['Not a campaign-earned checkpoint','No evacuation convoy is invented here','No targeted human outcome is declared before its native preparation finishes']}};
}
