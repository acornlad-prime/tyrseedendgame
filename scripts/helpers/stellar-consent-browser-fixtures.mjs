// Bounded, explicitly prepared UI acceptance. Not fresh life or uninterrupted play.
// Only the initial launch geography is constructed; later stages use native commands/time.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {LIVING_ORGANISM_NEUTRAL_OWNERS,OPENING_NEUTRAL_OWNERS,PREDATORY_NEUTRAL_OWNERS} from './interlocking-checkpoint-compatibility.mjs';
import {createGame,act,step,getView,restoreGame,ORGANS} from '../../src/engine.js';
import {createAccessAgreement,territorialAccess} from '../../src/governance.js';
import {nativeHungerSnapshot,hungerCommand} from './hunger-browser-fixtures.mjs';
export const stellarSite=(s,id='lunar_refuge')=>s.sites.find(t=>t.id===id);
export const STELLAR_CONSENT_BROWSER_SCENARIO='Prepared stellar consent: visible service entry, paid voyage and restricted root, funded inspection, exact extension and native export/reload';
const run=(s,seconds)=>{for(let i=0;i<seconds;i++){
  if(s.event)hungerCommand(s,'choice',{id:s.event.choices.some(c=>c.id==='wait')?'wait':s.event.choices[0].id});
  if(s.lifeStory.pending)hungerCommand(s,'life-story-defer');s.paused=false;step(s,1);
}if(s.lifeStory.pending)hungerCommand(s,'life-story-defer');if(s.event)hungerCommand(s,'choice',{id:s.event.choices.some(c=>c.id==='wait')?'wait':s.event.choices[0].id});};
export function expectedStellarAction(f,action=f.action,payload=f.payload){const s=restoreGame(structuredClone(f.state));hungerCommand(s,action,payload);return nativeHungerSnapshot(s);}
/** An archived successor imported on its own initializes optional owners later
 * than a continuous visible action. Derive the latter history, while retaining
 * exact equality for every original field and every present/live owner. */
export function stellarContinuationFixture(previous,successor,compatibility){
 const expected=expectedStellarAction(previous),state=structuredClone(successor.state),hash=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
 if(compatibility){
  assert.equal(hash(state),compatibility.restoredStateSha256,'Successor compatibility must match its complete imported state');
  assert(Array.isArray(compatibility.owners)&&new Set(compatibility.owners).size===compatibility.owners.length,'Exact absent-owner provenance required');
  for(const key of compatibility.owners){
   if(Object.hasOwn(OPENING_NEUTRAL_OWNERS,key)||Object.hasOwn(PREDATORY_NEUTRAL_OWNERS,key)){
    const create=OPENING_NEUTRAL_OWNERS[key]||PREDATORY_NEUTRAL_OWNERS[key];
    assert.deepEqual(state[key],create(successor.state), 'Opening additions must remain their exact neutral import default');
    assert.deepEqual(state[key],expected[key], 'Opening additions cannot adopt action-continuation history');
    continue;
   }
   assert(Object.hasOwn(LIVING_ORGANISM_NEUTRAL_OWNERS,key),'Only explicitly absent expansion owners can adopt action-continuation history');const create=LIVING_ORGANISM_NEUTRAL_OWNERS[key];
   assert.deepEqual(state[key],create(successor.state),`Successor ${key} must still be its verified neutral import default`);
   state[key]=structuredClone(expected[key]);
  }
 }
 assert.deepEqual(state,expected,'Archived successor differs from the same native action beyond validated absent-owner initialization');
 return {...successor,state};
}
export function assertStellarTitle(s){const t=stellarSite(s);assert.equal(t.owner,'directorate');assert.equal(t.population,24);assert.equal(t.industry,2);}
export function assertRestrictedStellar(s){assertStellarTitle(s);assert.equal(territorialAccess(s,stellarSite(s)),null);assert.deepEqual(s.governance.agreements[0].siteIds,['orbital']);if(stellarSite(s).owned)assert.equal(getView(s,{includePlanning:false}).siteRates.lunar_refuge.gather,0);}
export function prepareStellarConsentBrowserFixtures(){
  const s=createGame('marsh',{initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.campaign.act=5;s.campaign.path='partnership';s.discoveries=['rooting','language','symbiosis','stellar_navigation'];s.flags.encounter=true;
  const port=stellarSite(s,'cinderbelt');Object.assign(port,{owned:true,discovered:true,biomass:10000,health:1});
  for(const [id,n]of Object.entries({heart:1,solar:2,cortex:4})){port.organs[id]=n;port.organCosts[id]=Array.from({length:n},(_,i)=>Math.ceil(ORGANS.find(o=>o.id===id).cost*1.25**i));}
  s.selectedSite=port.id;Object.assign(s.campaign.factions.directorate,{relation:60,biomass:10000,cooldown:10000});
  const cp=s.civicPowers;delete s.civicPowers;const agreement=createAccessAgreement(s,'directorate');agreement.siteIds=['orbital'];s.civicPowers=cp;
  Object.assign(s.late.ark,{built:true,capital:2200,siteId:port.id,location:port.id,biomass:0,launched:true});stellarSite(s).discovered=false;s.selectedSite='cinderbelt';
  // Canonicalization is confined to the prepared initial seed.
  let current=restoreGame(JSON.parse(JSON.stringify(s)));const stages={};
  const save=(name,action,payload)=>stages[name]={state:nativeHungerSnapshot(current),action,payload,preparedFixture:true,fullCampaign:false};
  const entryPayload={id:agreement.id,siteId:'lunar_refuge'};
  save('stellarEntry','agreement-request-entry',entryPayload);hungerCommand(current,'agreement-request-entry',entryPayload);assertRestrictedStellar(current);assert.equal(stellarSite(current).discovered,false,'Contact alone does not survey the destination');
  // Prepared berth checkpoint: 2,300 kg loaded natively, then UI pays the final 200.
  current.selectedSite='cinderbelt';hungerCommand(current,'ark-load',{id:'biomass',amount:2300});save('stellarBerth','ark-load',{id:'biomass'});
  hungerCommand(current,'ark-load',{id:'biomass'});assert.equal(current.late.ark.biomass,2500);hungerCommand(current,'voyage',{id:'lunar_refuge'});run(current,240);
  assert.equal(current.late.ark.location,'lunar_refuge');assert.equal(stellarSite(current).owned,true);assert.equal(stellarSite(current).discovered,true);assert(current.fleet.history.some(e=>e.kind==='founded'&&e.siteId==='lunar_refuge'&&e.amount===200));current.selectedSite='lunar_refuge';
  save('stellarRoot');assertRestrictedStellar(current);assert.equal(act(current,'ark-load',{id:'people'}).ok,false);assert.equal(act(current,'land-permission',{siteId:'lunar_refuge',purpose:'ark'}).ok,false);
  hungerCommand(current,'fleet-unload',{vesselId:current.fleet.selectedVesselId,amount:1200,reserve:300});
  for(let i=0;i<400&&current.institutions.projects.some(p=>p.actorId==='directorate'&&p.status==='building');i++)run(current,1);
  let asset=current.institutions.projects.find(p=>p.siteId==='lunar_refuge'&&p.kind==='orbital_guard'&&p.status==='active');
  if(!asset){hungerCommand(current,'institution-pledge',{siteId:'lunar_refuge',id:'orbital_guard'});hungerCommand(current,'institution-sponsor',{siteId:'lunar_refuge',id:'orbital_guard'});run(current,185);asset=current.institutions.projects.find(p=>p.siteId==='lunar_refuge'&&p.kind==='orbital_guard');}
  assert.equal(asset.status,'active');assert(asset.upkeepPaid>0);
  const open={actorId:'directorate',siteId:'lunar_refuge',sourceId:'lunar_refuge',institutionId:asset.id};save('stellarSafeguard','life-human-contract-open',open);
  const result=hungerCommand(current,'life-human-contract-open',open),contract=current.humanAgendas.contracts.find(c=>c.id===result.contractId);assert.equal(contract.playerPaid,45);assert.equal(contract.inspectionPaid,18);assert.equal(contract.verifiedSeconds,0);assertRestrictedStellar(current);
  save('stellarProbation','life-human-contract-cooperate',{id:contract.id});assert.equal(act(current,'life-human-contract-cooperate',{id:contract.id}).ok,false);run(current,365);
  assert(contract.verifiedSeconds>=360);save('stellarInspected','life-human-contract-cooperate',{id:contract.id});hungerCommand(current,'life-human-contract-cooperate',{id:contract.id});assertRestrictedStellar(current);
  const extension={...entryPayload,sourceId:'lunar_refuge'};save('stellarExtension','agreement-extend',extension);const before=stellarSite(current).biomass;hungerCommand(current,'agreement-extend',extension);assert.equal(before-stellarSite(current).biomass,100);assert.deepEqual(current.governance.agreements[0].siteIds,['orbital','lunar_refuge']);assertStellarTitle(current);
  const paid=nativeHungerSnapshot(current);assert.equal(act(current,'agreement-extend',extension).ok,false);assert.deepEqual(nativeHungerSnapshot(current),paid,'Duplicate extension is not a second charge');
  return stages;
}
