import test from 'node:test';
import assert from 'node:assert/strict';
import {migrationOffworldCounts,advanceMigrationOffworld,MIGRATION_OFFWORLD_PLAN} from '../scripts/helpers/migration-offworld-player.mjs';
test('operational counts distinguish present linked residents, aboard and legacy passengers',()=>{
 const state={fleet:{selectedVesselId:'vessel-1'},settlements:{cohorts:[
  {id:'old',count:30000,location:'site',siteId:'cinderbelt'},
  {id:'landed',count:600000,regionalArrivalId:'arrival-1',regionalPortId:'orbital',location:'site',siteId:'cinderbelt'},
  {id:'aboard',count:100000,regionalArrivalId:'arrival-2',regionalPortId:'orbital',location:'ark',vesselId:'vessel-1'},
  {id:'earth',count:200000,regionalArrivalId:'arrival-3',regionalPortId:'orbital',location:'site',siteId:'orbital'},
  {id:'other',count:100000,regionalArrivalId:'arrival-4',regionalPortId:'orbital',location:'ark',vesselId:'vessel-2'}]}};
 assert.deepEqual(migrationOffworldCounts(state),{landed:600000,aboard:100000});
 assert.equal(MIGRATION_OFFWORLD_PLAN.waves,2);assert.equal(MIGRATION_OFFWORLD_PLAN.wavePeople,500000);
});
test('refuses the original broken native handoff before any player command or time advance',()=>{
 const state={elapsed:27404.75,regionalTransport:{}},before=structuredClone(state),calls=[];
 const d={row:{id:'migratory-unified'},state,record:{progress:{}},command:(...args)=>calls.push(args)};
 assert.match(advanceMigrationOffworld(d).blocked,/receipt bridge/);
 assert.deepEqual(state,before);assert.deepEqual(calls,[]);
});
test('does not intervene in the other three original campaigns',()=>{
 const d={row:{id:'cultivation-partnership'}};assert.equal(advanceMigrationOffworld(d),null);
});

test('an actually fulfilled native voyage avoids re-embarking settled residents for the old Separate player sequence',async()=>{
 const {advanceFreshUnifiedMigratoryPassage}=await import('../scripts/helpers/fresh-unified-adapter.mjs');
 const state={experienceFinales:{resolution:{kind:'separate',status:'active'}},hungerPaths:{journeys:[{pairId:'migratory-unified',receipt:{system:'voyage',cohorts:['settled']},fulfilledAt:120}]},settlements:{cohorts:[{id:'settled',count:500000,location:'site',siteId:'cinderbelt'}]}};
 const calls=[],before=structuredClone(state),d={row:{id:'migratory-unified',strategy:'migratory'},state,command:(...args)=>calls.push(args)};
 assert.equal(advanceFreshUnifiedMigratoryPassage(d),null);assert.deepEqual(calls,[]);assert.deepEqual(state,before);
});

test('owned port can seed its own continent in parallel without replacing existing geography',async()=>{
 const {migrationRegionalSource}=await import('../scripts/helpers/planetary-campaign-planner.mjs');
 const route={launchPortId:'site:orbital'},regions=[{id:'site:orbital',domainId:'south_america',discovered:true}],sites=[{id:'orbital',owned:true,health:1}];
 for(const id of ['site:orbital','domain:south_america'])assert.equal(migrationRegionalSource('migratory-unified',id,route,regions,sites,'granary'),'orbital');
 for(const id of ['domain:africa','domain:europe'])assert.equal(migrationRegionalSource('migratory-unified',id,route,regions,sites,'granary'),'granary');
 assert.equal(migrationRegionalSource('cultivation-partnership','site:orbital',route,regions,sites,'granary'),'granary');
 assert.equal(migrationRegionalSource('migratory-unified','site:orbital',route,regions,[{id:'orbital',owned:false,health:1}],'granary'),'granary');
});
