/** Add planetary evidence to a fresh driver without rewriting historical completion. */
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';
import {planetaryScaleRegions} from '../../src/planetary-scale.js';
import {capturePlanetaryEvidence,assessPlanetaryProfile,assessCooperativeReliance,captureMigrationLandingWitnesses,assessCurrentPlanetaryProfile} from './planetary-goal-evidence.mjs';
const defaultOffworldAdapter=async d=>(await import('./migration-offworld-player.mjs')).advanceMigrationOffworld(d);
const defaultOffworldPreparation=async d=>(await import('./migration-offworld-player.mjs')).advanceMigrationPreparation(d);
const HOLD='Planetary outcome evidence is still being earned before the ending.';
export function currentPlanetaryEndingAssessment(d){
 const p=d.record.progress.planetaryAcceptance,sample=capturePlanetaryEvidence(d.state,planetaryScaleRegions(d.state));
 return {sample,assessment:assessCurrentPlanetaryProfile(d.row.id,p.samples||[],sample,{provenance:d.record.provenance,validationMode:d.record.validationMode,assistanceParent:d.record.assistance?.parent,fixtureParent:d.record.assistance?.fixtureBoundary,relianceEvidence:p.relianceDemonstrated?.assessment,migrationLandingEvidence:p.migrationLandingEvidence||[]})};
}
export function planetaryCampaignCompleted(acceptance,historicalComplete,currentAssessment=null){
 if(acceptance?.demonstrated?.assessment?.rowId==='migratory-unified'&&(currentAssessment?.final?.offworld?.met!==true||currentAssessment?.migrationSupport?.ready!==true))return false;
 return historicalComplete===true&&acceptance?.demonstrated?.assessment?.ready===true&&acceptance?.programmeReady===true&&acceptance?.endingAdmission?.accepted===true&&acceptance.endingAdmission.assessment?.ready===true;
}
// Migration's final proof is current, not only the first successful window.
// Keep its full source frames while the native ending/aftermath proceeds too.
export function retainPlanetarySource(rowId,p,reliance,newLandingWitness=false){
 return p.sourceFiles.length===0||newLandingWitness||
  (rowId==='migratory-unified'&&p.assessment.final?.offworld?.met===true)||
  (p.assessment.final?.met&&p.assessment.sustainedOutcomeSeconds<=120)||
  (reliance.final?.essentialDependentPopulation>=10000000&&reliance.final?.dependentIndependentRegions>=2&&reliance.sustainedSeconds<=120);
}
export function createPlanetaryCampaignAdapter(baseAdapter,planner,{endingAssessment=currentPlanetaryEndingAssessment,offworldAdapter=defaultOffworldAdapter,offworldPreparation=defaultOffworldPreparation}={}){
 if(typeof baseAdapter!=='function'||typeof planner!=='function')throw new Error('Both public-command adapters are required.');
 return async function advance(d){
  const p=d.record.progress.planetaryAcceptance??={sampleAt:-1,samples:[],sourceFiles:[],heldFinale:false};
  if(d.state.planetaryScale?.districts.length&&d.state.elapsed>=p.sampleAt+30){
   const sample=capturePlanetaryEvidence(d.state,planetaryScaleRegions(d.state));
   let newLandingWitness=false;
   if(d.row.id==='migratory-unified'){
    const witnessed=captureMigrationLandingWitnesses(sample),known=new Map((p.migrationLandingEvidence||[]).map(w=>[w.id,w]));
    for(const w of witnessed)if(!known.has(w.id)){newLandingWitness=true;known.set(w.id,w);d.log('offworld-native-landing-witness',w);}
    p.migrationLandingEvidence=[...known.values()];
   }
   p.samples.push(sample);p.sampleAt=d.state.elapsed;d.log('planetary-native-sample',sample);
   const reliance=assessCooperativeReliance(p.samples);
   if(reliance.ready&&!p.relianceDemonstrated){p.relianceDemonstrated={elapsed:d.state.elapsed,assessment:structuredClone(reliance)};d.log('planetary-reliance-demonstrated',p.relianceDemonstrated);}
   p.assessment=assessPlanetaryProfile(d.row.id,p.samples,{provenance:d.record.provenance,validationMode:d.record.validationMode,assistanceParent:d.record.assistance?.parent,fixtureParent:d.record.assistance?.fixtureBoundary,relianceEvidence:p.relianceDemonstrated?.assessment,migrationLandingEvidence:p.migrationLandingEvidence||[]});
   if(p.assessment.ready&&!p.demonstrated){p.demonstrated={elapsed:d.state.elapsed,assessment:structuredClone(p.assessment)};d.log('planetary-profile-demonstrated',p.demonstrated);}
   // Retain full native source states at first tissue and during the final proof
   // window; every other sample remains in the immutable journal with its hash.
   if(retainPlanetarySource(d.row.id,p,reliance,newLandingWitness)){
    const dir=join(d.output,'planetary-sources');mkdirSync(dir,{recursive:true});
    const name=`native-${d.state.elapsed}.json.gz`;writeFileSync(join(dir,name),gzipSync(JSON.stringify(d.state)));
    p.sourceFiles.push({file:`planetary-sources/${name}`,elapsed:d.state.elapsed,sha256:sample.sourceStateSha256});
   }
   // The journal preserves the entire observation history. Keep recent live
   // checkpoints small while retaining enough continuous proof for the gate.
   if(p.samples.length>12)p.samples=p.samples.slice(-12);
  }
  const transitioned=p.endingAdmission?.accepted===true&&(d.state.projects?.some(j=>j.kind==='finale'&&j.target===p.endingAdmission.payload.id)||d.state.late?.outcome?.resolution===p.endingAdmission.payload.id);
  const ready=p.demonstrated?.assessment?.ready===true&&p.programmeReady===true&&(transitioned||p.assessment?.ready===true&&p.assessment?.final?.met===true);
  const guarded=Object.create(d);
  guarded.command=function(action,payload={}){
   if(action==='finale'){
    const checked=ready?endingAssessment(d):null;
    if(!checked?.assessment?.ready||checked.assessment.final?.met!==true){if(checked){p.assessment=checked.assessment;if(d.row.id==='migratory-unified')p.samples=[...(p.samples||[]).filter(s=>s.elapsed<checked.sample.elapsed),checked.sample].slice(-12);}if(!p.heldFinale){d.log('planetary-ending-held',{reason:HOLD});p.heldFinale=true;}return{ok:false,message:HOLD};}
    const admission={elapsed:d.state.elapsed,action,payload:structuredClone(payload),sourceStateSha256:checked.sample.sourceStateSha256,assessment:structuredClone(checked.assessment),accepted:false};
    if(d.output){const dir=join(d.output,'planetary-sources');mkdirSync(dir,{recursive:true});const file=`native-ending-${d.state.elapsed}.json.gz`;writeFileSync(join(dir,file),gzipSync(JSON.stringify(d.state)));admission.sourceFile=`planetary-sources/${file}`;}
    const result=d.command(action,payload);
    if(result.ok){admission.accepted=true;p.endingAdmission=admission;d.log('planetary-ending-admitted',admission);}
    return result;
   }
   const funding=d.record.progress.planetaryProgramme?.bootstrapFunding;
   if(!ready&&action==='reserve'&&funding?.active===true&&(payload.siteId||d.state.selectedSite)===funding.sourceId&&Number.isFinite(payload.value)&&Number.isFinite(funding.reserveFloor)&&payload.value<funding.reserveFloor){
    const replacement={...payload,value:funding.reserveFloor};
    d.log('planetary-bootstrap-reserve',{requested:payload,issued:replacement});
    return d.command(action,replacement);
   }
   return d.command(action,payload);
  };
  const pendingStory=!!(d.state.event||d.state.lifeStory?.pending||d.state.livingEarthStory?.pending||d.state.earthPressureStory?.pending);
  // Earth readiness unlocks the actual evacuation, not the ending. Waiting for
  // full-ready here would deadlock: landed residents are part of that proof.
  if(d.row.id==='migratory-unified'&&p.programmeReady===true&&!ready&&!pendingStory){
   const result=await offworldAdapter(guarded);
   return result||{working:true,phase:'offworld-sustained-outcome'};
  }
  const programmeOwnsDevelopment=!ready&&(d.state.campaign?.act||1)>=4&&d.record.progress.planetaryProgramme?.ownsDevelopment===true;
  // One development controller at a time. Native prompts still belong to the
  // established story adapter; original journeys/stances/endings resume later.
  const base=programmeOwnsDevelopment&&!pendingStory?{working:true,phase:'planetary-programme'}:await baseAdapter(guarded);
  if(d.state.ending)return base;
  if(d.state.event||d.state.lifeStory?.pending||d.state.livingEarthStory?.pending||d.state.earthPressureStory?.pending)return base;
  if((d.state.campaign?.act||1)>=4&&!ready){
   const result=await planner(d);
   if(result?.programmeReady===true&&!p.programmeReady){p.programmeReady=true;d.log('planetary-programme-ready',{phase:result.phase,elapsed:d.state.elapsed});}
   if(result?.blocked)return result;
   if(d.row.id==='migratory-unified'&&['resource-assisted-functional-not-earned','fixture-assisted-functional-not-earned'].includes(d.record.validationMode)&&!p.programmeReady){
    const arrived=(d.state.regionalTransport?.orders||[]).filter(o=>o.kind==='evacuate'&&o.toId==='site:orbital').reduce((n,o)=>n+o.delivered,0);
    // Real first-wave arrivals can leave the port while the second regional
    // wave is still travelling; no population or completion is awarded here.
    const streaming=arrived>=500000||!!d.record.progress.migrationOffworld;
    const preparation=await (streaming?offworldAdapter(guarded):offworldPreparation(guarded));
    if(preparation?.blocked)return preparation;
   }
   if(programmeOwnsDevelopment&&result)return result;
   // A held finale is intentional. Other failures must remain visible.
   const pendingEarthDuty=base?.evidence?.phase==='final-eligibility'&&typeof base.blocked==='string'&&base.blocked.startsWith('Earth still depends on you:')&&result?.working===true;
   if(base?.blocked&&(JSON.stringify(base).includes(HOLD)||pendingEarthDuty))return{working:true,phase:result?.phase||'planetary-outcome'};
  }
  return base;
 };
}
