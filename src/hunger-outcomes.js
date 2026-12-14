import {civicPassengersInTransit} from './institutions.js';
import {earthSiteForState,earthSiteOperationalBaseline,earthDomainForState} from './earth-setting.js';
import {hungerBiosphereEvidence} from './hunger-biosphere.js';
import {hungerDomainsQualification} from './hunger-domains.js';
/** Ecology and people have independent, nonoverlapping partitions. Paid domain
 * fronts never replace the named local receipts or make displaced people vanish. */
export function hungerPlanetaryOutcome(s,api={},forecast={}){
 const domains=hungerDomainsQualification(s,api),sites=s.sites.filter(t=>earthSiteForState(s,t.id));
 const inTransitPopulation=civicPassengersInTransit(s),namedIds=new Set(sites.map(t=>t.id));
 // Capture already removed these living people from their origin census. Their
 // current holder/travel location does not change that geographic scope. The
 // first visitor has no located native origin and is deliberately excluded.
 const raidCustodyPopulation=(s.swarmRaids?.records||[]).reduce((n,r)=>n+(namedIds.has(r.targetId)?r.remaining:0),0);
 const communityCustodyPopulation=(s.communityHuntLedger?.records||[]).reduce((n,r)=>n+(namedIds.has(r.communityId)?r.remaining:0),0);
 const custodyPopulation=raidCustodyPopulation+communityCustodyPopulation;
 let nativeArea=0,lostArea=0,namedPopulation=0,subjectPopulation=0;
 const named=sites.map(t=>{const meta=earthSiteForState(s,t.id),e=hungerBiosphereEvidence(s,t.id,{includeUndiscovered:true}),areaKm2=earthSiteOperationalBaseline(s,t.id)?.operationalAreaKm2??meta.areaKm2,weight=areaKm2*meta.nativeFraction;
  nativeArea+=weight;lostArea+=weight*(1-(e?.nativeIntegrity??1));namedPopulation+=t.population||0;
  const occupied=s.forces?.occupations?.some(o=>o.actorId==='player'&&o.siteId===t.id),supplied=(forecast.siteRates?.[t.id]?.service||0)>=.999&&t.health>0;
  if(occupied&&supplied)subjectPopulation+=t.population||0;
  return {siteId:t.id,areaKm2,regionalAreaKm2:meta.areaKm2,nativeIntegrity:e?.nativeIntegrity??1,population:t.population||0,occupied:!!occupied,supplied};
 });
 const population=namedPopulation+inTransitPopulation+custodyPopulation;
 const nativeLossFraction=nativeArea?lostArea/nativeArea:0,subjectFraction=population?subjectPopulation/population:0;
 // The ecology partition is exact even when an administrative population region
 // is much larger than its local operating grounds. Keep both threshold proofs.
 let planetaryNativeAreaKm2=nativeArea,planetaryNativeAreaLostKm2=lostArea;
 for(const d of domains.domains){const baseline=d.areaKm2*earthDomainForState(s,d.id).nativeFraction;planetaryNativeAreaKm2+=baseline;planetaryNativeAreaLostKm2+=baseline*d.harvestFraction;}
 const planetaryNativeLossFraction=planetaryNativeAreaKm2?planetaryNativeAreaLostKm2/planetaryNativeAreaKm2:0;
 const preserved=named.every(t=>t.nativeIntegrity>=.8&&!t.occupied),harvest=domains.planetaryHarvest&&nativeLossFraction+1e-10>=.8&&planetaryNativeLossFraction+1e-10>=.8;
 const dominion=domains.planetaryDominion&&population>0&&subjectFraction+1e-10>=.8;
 const coexistence=domains.planetaryCoexistence&&preserved&&population>0;
 const name=harvest?'A world remade by hunger':dominion?'A tributary Earth':coexistence?'An inhabited planetary compact':null;
 const description=harvest?'At least four fifths of every continental and ocean remainder was harvested or converted, and at least four fifths of native habitat on the separately counted local operating grounds was lost. Surviving residents remain explicitly counted.':dominion?'Maintained tribute covers at least four fifths of every populated remainder and four fifths of living named-region residents, including civic passengers in transit and captives from those regions in that denominator. Captivity does not count as maintained tribute. The inhabitants remain subjects with their own surviving bodies.':coexistence?'Maintained custodial agreements cover at least four fifths of every remainder. Named native habitats and living populations remain, without player occupations.':'';
 return {harvest,dominion,coexistence,name,description,domains,named,nativeLossFraction,planetaryNativeLossFraction,planetaryNativeAreaKm2,planetaryNativeAreaLostKm2,subjectFraction,population,namedPopulation,inTransitPopulation,custodyPopulation,raidCustodyPopulation,communityCustodyPopulation,subjectPopulation};
}
