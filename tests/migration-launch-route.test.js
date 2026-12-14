import test from 'node:test';
import assert from 'node:assert/strict';
import {migrationLaunchRoute,eligibleMigrationEndpoints} from '../scripts/helpers/planetary-campaign-planner.mjs';
const regions=[
 {id:'domain:asia',population:10000000,neighborIds:['domain:europe','domain:africa']},
 {id:'domain:europe',neighborIds:['domain:asia']},
 {id:'domain:africa',neighborIds:['domain:asia','domain:south_america']},
 {id:'domain:south_america',neighborIds:['domain:africa','site:orbital']},
 {id:'site:orbital',population:0,neighborIds:['domain:south_america']}];
const route={regionIds:['site:granary','domain:asia','domain:europe'],domainIds:['domain:asia','domain:europe'],edges:[['site:granary','domain:asia'],['domain:asia','domain:europe']]};
test('extends the existing paid programme without deleting Europe or inventing geographic edges',()=>{
 const next=migrationLaunchRoute(route,regions);
 assert(next.regionIds.includes('domain:europe'));assert.equal(route.regionIds.length,3);
 assert.deepEqual(next.launchPath,['domain:asia','domain:africa','domain:south_america','site:orbital']);
 assert.deepEqual(next.launchCorridorIds,['domain:africa','domain:south_america','site:orbital']);
 assert.deepEqual(eligibleMigrationEndpoints(next,regions),{fromId:'domain:asia',toId:'site:orbital'});
 assert.equal(migrationLaunchRoute(next,regions),next);
});
test('does not silently reroute an existing passenger commitment',()=>{
 assert.throws(()=>migrationLaunchRoute(route,regions,[{kind:'evacuate'}]),/Review existing/);
});
