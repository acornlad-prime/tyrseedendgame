import {step,resolveSupplementalStory} from './helpers/story-driver.js';
import {fundInstitution} from './helpers/mobility-fixture.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, getView, restoreGame } from '../src/engine.js';
import { playStellarJourney, resourceInvariants } from './helpers/campaign-player.js';

test('fresh earned campaign transports consenting residents and sustains a funded collective settlement', {timeout:120000}, t => {
  const journey=playStellarJourney({withCommissioning:true,withPassengers:true});
  let s=journey.state;
  const initialPopulation=s.sites.reduce((n,x)=>n+x.population,0)+s.late.ark.passengers;
  assert.equal(s.late.ark.passengers,100000);
  assert.equal(s.settlements.cohorts[0].originId,'orbital');
  assert.equal(s.settlements.cohorts[0].civicId,'directorate');
  fundInstitution(s,'directorate',200);
  const partnerBefore=s.campaign.factions.directorate.biomass, shipBefore=s.late.ark.biomass;
  let result=act(s,'settlement-start',{partnerId:'directorate',siteId:'cinderbelt'});
  assert.equal(result.ok,true,result.message);
  assert.equal(s.campaign.factions.directorate.biomass,partnerBefore-200);
  assert.equal(s.late.ark.biomass,shipBefore-300);
  assert.equal(s.sites.find(x=>x.id==='cinderbelt').owner,null,'joint civic rights do not fabricate conquest');
  for(let i=0;i<1600;i++){
    resolveSupplementalStory(s);
    if(s.event)act(s,'choice',{id:s.event.choices.find(x=>['listen','consider'].includes(x.id))?.id||s.event.choices[0].id});
    step(s,.25);
    if(i===200||i===800){const clone=restoreGame(structuredClone(s));assert.deepEqual(clone,s);s=clone;}
    if(getView(s).settlements.programs.some(p=>p.qualified))break;
  }
  const program=getView(s).settlements.programs[0];
  assert.equal(program.qualified,true,JSON.stringify({program,rates:getView(s).siteRates.cinderbelt}));
  assert.equal(s.sites.reduce((n,x)=>n+x.population,0)+s.late.ark.passengers,initialPopulation);
  assert.deepEqual(restoreGame(structuredClone(s)),s);
  resourceInvariants(s);
  t.diagnostic(JSON.stringify({elapsed:s.elapsed,origin:s.settlements.cohorts[0].originId,population:program.population,status:program.status,serviceSeconds:program.serviceSeconds}));
});
