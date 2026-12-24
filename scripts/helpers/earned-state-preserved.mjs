import assert from 'node:assert/strict';
/** Loading an older save may add new systems and refresh authored wording. It
 * must never change what the player earned: time, material, people, bodies,
 * forces or history. Names no newer system, so adding one needs no edit here. */
export function assertEarnedStatePreserved(before,after,id='save'){
 for(const key of ['elapsed','biomass','totalGathered','stats','projects','discoveries','log','ending'])
  if(Object.hasOwn(before,key))assert.deepEqual(after[key],before[key],`${id}: ${key} changed during migration`);
 for(const old of before.sites){
  const site=after.sites.find(s=>s.id===old.id);assert(site,`${id}: ${old.id} was lost during migration`);
  for(const key of ['owned','owner','discovered','biomass','reserve','feedstock','organs','organCosts','population','industry'])
   if(Object.hasOwn(old,key))assert.deepEqual(site[key],old[key],`${id}: ${old.id} ${key} changed during migration`);
 }
 if(before.forces?.groups)for(const old of before.forces.groups){
  const group=after.forces.groups.find(g=>g.id===old.id);assert(group,`${id}: force ${old.id} was lost during migration`);
  for(const key of ['actorId','formId','count'])if(Object.hasOwn(old,key))assert.deepEqual(group[key],old[key],`${id}: force ${old.id} ${key} changed during migration`);
 }
}
