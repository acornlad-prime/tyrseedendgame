/** Explicit authored catastrophe on an immutable earned input. No resource,
 * identity, neural support, connection or continuation is granted. */
import assert from 'node:assert/strict';
import{act,getView,restoreGame,step}from'../../src/engine.js';
import{destroyArk}from'../../src/late.js';
import{loseArkGroups}from'../../src/forces.js';
import{mobilityLostArk}from'../../src/mobility.js';
export function derivePlanetaryContinuityInput(earned){
 const s=structuredClone(earned),actions=[],beforeIdentity={name:s.name,origin:s.origin,elapsed:s.elapsed};
 for(const v of s.fleet.vessels.filter(v=>v.controllerId==='player'&&v.body.built&&v.body.biomass>0)){
  assert.equal(act(s,'fleet-select',{vesselId:v.id}).ok,true);
  actions.push({kind:'authored-catastrophe-native-owner',owner:'destroyArk',vesselId:v.id});destroyArk(s,{note:()=>{},loseArkGroups,mobilityLostArk});
 }
 for(const t of s.sites.filter(t=>t.owned&&(t.core||t.organs.heart||t.organs.stellar_heart))){
  actions.push({kind:'authored-assault',siteId:t.id,strength:1e18,choice:'stand'});
  s.event={id:'assault',siteId:t.id,strength:1e18,title:'Authored catastrophic assault',body:'Diagnostic attack against an earned body; not a campaign pacing claim.',choices:[{id:'stand'},{id:'withdraw'}]};s.paused=true;
  assert.equal(act(s,'choice',{id:'stand'}).ok,true);
 }
 assert(!s.ending,'Surviving native cognition must prevent premature ending');
 assert.equal(act(s,'planetary-metabolism-hold',{theaterId:'as_south'}).ok,true);actions.push({action:'planetary-metabolism-hold',payload:{theaterId:'as_south'}});
 if(s.paused)act(s,'pause');step(s,.25);actions.push({nativeSeconds:.25});if(!s.paused)act(s,'pause');
 assert(!s.ending);assert.equal(s.event,null);assert.equal(s.name,beforeIdentity.name);assert.equal(s.origin,beforeIdentity.origin);
 const restored=restoreGame(structuredClone(s));assert.deepEqual(restored,s);const proof=getView(s,{includePlanning:false}).planetaryContinuity;assert(proof?.effectiveEquivalentMinds>0);
 return {state:s,provenance:{kind:'authored-catastrophe-on-earned-checkpoint',resourceGrants:false,identityGrants:false,continuationGranted:false,endingManuallyCleared:false,actions,beforeIdentity,proof,nativeSeconds:.25}};
}
