/** Explicit test setup authorized by the owner, not a game mechanic or earned outcome. */
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';
import {restoreGame} from '../../src/engine.js';
import {resourceInvariants} from '../../tests/helpers/campaign-player.js';
import {digest} from './fresh-path-driver.mjs';
export const FIXTURE_MODE='fixture-assisted-functional-not-earned';
const allowed=new Set(['domain:africa','domain:south_america','site:orbital']);
export function prepareReceivingInfrastructure(d,{reason,boundary}){
 assert(['resource-assisted-functional-not-earned',FIXTURE_MODE].includes(d.record.validationMode));
 assert(reason&&d.record.assistance);
 const prepared=new Set((d.record.assistance.fixtureSetups||[]).flatMap(x=>x.changes.map(y=>y.districtId)));
 if(!d.state.planetaryScale.districts.some(x=>allowed.has(x.regionId)&&!prepared.has(x.id)&&x.rightsValid&&x.operating&&d.state.elapsed>=x.commissioningUntil))return null;
 const before=digest(JSON.stringify(d.state)),candidate=structuredClone(d.state),changes=[];
 for(const x of candidate.planetaryScale.districts){
  if(prepared.has(x.id))continue;
  if(!allowed.has(x.regionId)||!x.rightsValid||!x.operating||candidate.elapsed<x.commissioningUntil)continue;
  const target={cultivation:10,circulation:12,cognition:2,habitation:x.regionId==='site:orbital'?12:1,industry:10,defense:1}[x.role];
  if(!target)continue;
  const area=Math.max(x.areaKm2,target),reserve=Math.max(x.biomass,area*10000);
  const capital=area*500000,embodied=capital-x.capitalKg,material=reserve-x.biomass;
  if(embodied<1e-7&&material<1e-7)continue;
  changes.push({districtId:x.id,regionId:x.regionId,role:x.role,beforeAreaKm2:x.areaKm2,afterAreaKm2:area,externalEmbodiedKg:embodied,externalReserveKg:material,beforeBiomass:x.biomass,afterBiomass:reserve});
  x.areaKm2=area;x.targetAreaKm2=Math.max(x.targetAreaKm2,area);x.capitalKg=capital;x.growthKg=capital;x.biomass=reserve;x.importedKg+=embodied+material;
 }
 if(!changes.length)return null;
 resourceInvariants(candidate);assert.deepEqual(restoreGame(structuredClone(candidate)),candidate,'Prepared receiving infrastructure must round-trip exactly.');
 if(!d.record.assistance.fixtureBoundary){assert(boundary);d.record.assistance.fixtureBoundary=structuredClone(boundary);}
 const setups=d.record.assistance.fixtureSetups??=[];
 const entry={id:setups.length+1,elapsed:d.state.elapsed,reason,beforeStateSha256:before,afterStateSha256:digest(JSON.stringify(candidate)),changes,totalExternalEmbodiedKg:changes.reduce((n,x)=>n+x.externalEmbodiedKg,0),totalExternalReserveKg:changes.reduce((n,x)=>n+x.externalReserveKg,0),accounting:'External prepared test tissue and reserves, balanced as imported material; not native earned growth, production, work or transport. No time, people, rights, story completion, transport completion, ending completion, voyages or arrival receipts were awarded.'};
 const dir=join(d.output,'fixture-sources');mkdirSync(dir,{recursive:true});
 for(const [label,state] of [['before',d.state],['after',candidate]]){const file=`fixture-sources/setup-${entry.id}-${label}.json.gz`,bytes=gzipSync(JSON.stringify(state));writeFileSync(join(d.output,file),bytes,{flag:'wx'});entry[label+'Snapshot']={file,sha256:digest(bytes),stateSha256:digest(JSON.stringify(state))};}
 d.state=candidate;d.record.state=candidate;d.record.validationMode=FIXTURE_MODE;setups.push(entry);
 d.record.assistance.limitations=['Receiving/corridor tissue was prepared as test setup, not earned.','Does not validate earned affordability, growth pacing or construction time.','Population, consent, rights, time, voyages, actual arrivals and ending remain native.'];
 d.log('external-test-infrastructure-fixture',entry);d.save();return entry;
}
