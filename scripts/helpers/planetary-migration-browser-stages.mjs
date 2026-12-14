/** Real native journey stages prepared outside the browser. Not fresh campaign evidence. */
import assert from 'node:assert/strict';
import {getView,restoreGame} from '../../src/engine.js';
import {nativeHungerSnapshot} from './hunger-browser-fixtures.mjs';
import {preparedPlanetaryCommand as command} from './planetary-mature-fixtures.mjs';
import {prepareNativeMigrationFleet,migrationOrderPayload,migrationCensus,advanceNativeMigration,MIGRATION_SOURCE,MIGRATION_RECEIVER,MIGRATION_GOAL} from './planetary-migration-fixtures.mjs';
let cached;
export function preparePlanetaryMigrationBrowserStages(){
 if(cached)return structuredClone(cached);
 const s=prepareNativeMigrationFleet(),desired=migrationOrderPayload(s);
 const option=getView(s,{includePlanning:false}).regionalTransport.routeOptions.find(o=>o.payload.batchId===desired.batchId&&o.payload.toId===desired.toId&&o.payload.kind==='evacuate');
 assert(option&&!option.quote.reason,option?.quote.reason);
 const snapshot=(selectedRegionId,action=null,payload=null)=>({preparedFixture:true,fullCampaign:false,setup:'Prepared paid regional infrastructure and actual hull construction, followed by public loading, native voyage and conserved one-million-person arrival.',state:nativeHungerSnapshot(restoreGame(structuredClone(s))),selectedRegionId,action,payload,census:migrationCensus(s)});
 const planetaryMigrationOrder=snapshot(MIGRATION_SOURCE,'regional-order',option.payload);
 command(s,planetaryMigrationOrder.action,planetaryMigrationOrder.payload);
 for(let i=0;i<180&&migrationCensus(s).aboard===0;i++)advanceNativeMigration(s,1);
 assert.equal(migrationCensus(s).aboard,MIGRATION_GOAL);assert.equal(migrationCensus(s).arrived,0);
 const planetaryMigrationTransit=snapshot(MIGRATION_SOURCE,'regional-order-cancel',{orderId:s.regionalTransport.orders[0].id});
 for(let i=0;i<360&&migrationCensus(s).arrived<MIGRATION_GOAL;i++)advanceNativeMigration(s,1);
 assert.equal(migrationCensus(s).arrived,MIGRATION_GOAL);assert.equal(migrationCensus(s).aboard,0);
 const planetaryMigrationArrival=snapshot(MIGRATION_RECEIVER);
 for(const f of [planetaryMigrationTransit,planetaryMigrationArrival])assert.equal(f.census.worldPopulation+f.census.aboard+f.census.deaths,planetaryMigrationOrder.census.worldPopulation,'Actual whole-Earth people remain conserved across native migration.');
 cached={planetaryMigrationOrder,planetaryMigrationTransit,planetaryMigrationArrival};return structuredClone(cached);
}
