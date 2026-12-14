// Authored native-owner unit boundary. NOT earned play or a full campaign.
// No helper drives prior campaigns or supplies a population during a segment.
import {createGame} from '../../src/engine.js';
import {anatomy} from './mobility-fixture.js';
import {createMigrationCampaign,migrationCampaignAction} from '../../src/migration-campaign.js';
import {planetaryCivilizationRecordMigration} from '../../src/civilization-scale.js';
export function migrationCampaignCheckpoint(){
 const s=createGame('marsh',{initializeMicrobial:false});s.campaign.act=5;s.elapsed=10;s.event=null;s.lifeStory.pending=null;s.migrationCampaign=createMigrationCampaign();
 const at=id=>s.sites.find(t=>t.id===id),source=at('granary'),port=at('orbital'),home=at('cinderbelt');
 for(const t of [source,port,home]){Object.assign(t,{owned:true,discovered:true,owner:null,health:1,biomass:10000});anatomy(s,t.id,{heart:1,solar:2,cortex:3,canopy_organ:1});}
 at('lunar_refuge').discovered=true;
 const regionRows=[source,port].map(t=>({id:`site:${t.id}`,siteId:t.id,name:t.name,discovered:true,population:t.population,housingCapacity:100000,defenseCapacity:100000,industryCapacity:10000,sourceSiteId:t.id}));
 s.planetaryCivilization.agreements.push({id:'consent-one',kind:'evacuation',regionId:'site:granary',status:'active',people:100000,departed:0});
 s.regionalTransport.batches.push({id:'regional-batch-1',count:1,health:1,capitalKg:20000,workRemainingKg:0,location:'site:granary'});s.regionalTransport.serial=1;
 const api={note(){},forecast:()=>({siteRates:{cinderbelt:{service:1,maintenanceFactor:1,settlementUpkeep:1}}}),nativeTargetVisible:()=>true,
  planetaryScaleRegions:()=>regionRows.map(r=>({...r,population:at(r.siteId).population})),planetaryScalePopulation:(_,id)=>at(id.slice(5)).population,planetaryScaleBank:(_,id)=>at(id.slice(5)),planetaryScaleHousingCapacity:()=>100000,planetaryScaleRoute:(_,a,b)=>[a,b],planetaryScaleTakeTransport:(_,a,b,amount)=>amount,planetaryScaleWorkCapacity:()=>1e9,planetaryScaleTakeWork:(_,id,amount)=>amount,
  planetaryCivilizationAccess:()=>'',planetaryCivilizationMigrationConsent:()=>({allowed:true,remainingPeople:100000-s.planetaryCivilization.agreements[0].departed,agreementId:'consent-one'}),planetaryCivilizationRecordMigration,
  planetaryScaleMovePopulation:(_,id,delta,receipt)=>{at(id.slice(5)).population+=delta;s.planetaryScale.transfers.push({id:receipt,regionId:id,delta,at:s.elapsed});return {ok:true};},planetaryCivilizationDepartureObligation:()=>({people:0,regions:[],reason:''})};
 const plan={fromId:'site:granary',portId:'site:orbital',destinationId:'cinderbelt',people:1000,reserveKg:100};
 return {s,api,plan,at,command:(action,p)=>migrationCampaignAction(s,action,p,api),provenance:{kind:'authored',claim:'Prepared native-owner unit checkpoint. Populations and paid assets are setup, not grants during segment or earned-campaign evidence.'}};
}
