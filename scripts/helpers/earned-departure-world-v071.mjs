/** Native remaining-world policy reused from world-tail-v070, adapted to the exact current earned owners. */
import assert from 'node:assert/strict';
import * as T from '../../src/planetary-theaters.js';
import * as M from '../../src/planetary-metabolism.js';
import * as W from '../../src/planetary-war.js';
import * as S from '../../src/planetary-starter-budget.js';
export function createDepartureWorldPolicy(s,{command,emit}){
 const active=o=>['deploying','fighting','custody','returning'].includes(o?.status);
 let launchedOrder=!!s.planetaryInvasion.harvestOrder.enabled;const marked=new Set();
 const marker=id=>{if(!marked.has(id)){marked.add(id);emit('world-milestone',{id});}};
 const available=id=>{const b=s.planetaryMetabolism.nodes[id],hasArtery=s.planetaryMetabolism.links.some(l=>[l.fromId,l.toId].includes(id));return {...b,arteryGuardKg:hasArtery?b.roles.defense*.5:0};};
 return ()=>{
  const named=T.planetaryTheaterNamedSites(s);assert(!named.some(x=>x.discovered&&x.protectedPopulation>0),'Protected identities discovered: explicit decision required');
  if(s.event||s.lifeStory?.pending||s.ending)throw new Error('Native story, life or ending decision requires explicit handling: '+JSON.stringify({event:s.event,lifeStory:s.lifeStory?.pending,ending:s.ending}));
  // Prepare actual new tissue without reallocating existing support bodies.
  for(const id of [...new Set(named.filter(x=>!x.discovered).map(x=>x.theaterId))]){
   const b=s.planetaryMetabolism.nodes[id];assert(b,`No arrived local body in ${id}`);
   if(id==='as_southeast'&&!b.expressions.some(x=>x.id==='marine-circulation'))command('planetary-metabolism-adapt',{theaterId:id,capability:'marine-circulation'},'Pay for the local marine survey adaptation');
   const recon=s.planetaryWar.assaults.find(o=>active(o)&&o.kind==='recon'&&o.targetTheaterId===id);if(recon)continue;
   if(b.roles.infiltration<2000){if(!b.broods.some(o=>o.roles.infiltration>0))command('planetary-metabolism-grow',{theaterId:id,role:'infiltration',amountKg:10000},'Grow paid infiltration while preserving existing body roles');continue;}
   command('planetary-recon',{theaterId:id,infiltrationKg:Math.floor(b.roles.infiltration*.5),fuelKg:Math.floor(b.fuelKg*.1)},'Survey one region’s unknown contact grounds with its native default budget');
  }
  if(named.every(x=>x.discovered))marker('all-six-surveys-discovered');
  // Pay garrisons independently, before control when native travel permits it.
  for(const x of named.filter(x=>x.discovered&&(x.population+x.captured+x.displaced>0||x.feedstockKg>1))){
   const g=M.planetaryNamedGarrison(s,x.siteId);if(g.reservationId||g.supplied)continue;
   const b=available(x.theaterId);command('planetary-invasion-garrison',{theaterId:x.theaterId,siteId:x.siteId,defenseKg:Math.floor((b.roles.defense-b.arteryGuardKg)*.25),fuelKg:Math.floor(b.fuelKg*.05)},'Station an independently paid exact-site garrison');
  }
  for(const id of [...new Set(named.filter(x=>x.discovered&&!x.controlled&&(x.population+x.captured+x.displaced>0||x.feedstockKg>1)).map(x=>x.theaterId))]){
   if(s.planetaryWar.assaults.some(o=>active(o)&&o.kind==='assault'&&o.sourceTheaterId===id))continue;
   const x=named.find(x=>x.theaterId===id&&x.discovered&&!x.controlled&&(x.population+x.captured+x.displaced>0||x.feedstockKg>1));
   command('planetary-assault',{sourceTheaterId:id,targetTheaterId:id,strongholdSiteId:x.siteId,objective:'territory',...S.planetaryAssaultStarter(available(id),{includeArea:false})},x.siteId==='abyss'?'Defeat Bracken’s actual Mid-Atlantic local body':'Conquer the discovered named stronghold through native combat');
  }
  const war=W.planetaryWarDefeatProof(s);
  if(war.namedStrongholds.length===0)marker('all-nine-human-strongholds-secured');
  // Named native defenders are real forces, not swept out by a source policy.
  if(!launchedOrder)for(const id of Object.keys(s.planetaryMetabolism.nodes)){
   if(s.planetaryWar.assaults.some(o=>active(o)&&o.kind==='assault'&&o.sourceTheaterId===id))continue;
   const target=W.planetaryWarNativePursuitTargets(s,id).find(x=>!x.committed);if(!target)continue;
   const b=available(id),assaultKg=Math.min(b.roles.assault*.5,Math.max(1000,target.capitalKg*100)),defenseKg=Math.min(b.roles.defense*.25,assaultKg*.25);
   command('planetary-assault',{sourceTheaterId:id,targetTheaterId:id,objective:'pursuit',targetNativeGroupId:target.id,targetSiteId:target.siteId,assaultKg,infiltrationKg:0,defenseKg,fuelKg:Math.floor(b.fuelKg*.25)},'Clear an actually observed local native defender');
  }
  // The native regional remainder contains one real person, not a rounding error.
  const ant=T.planetaryNativeRemainderView(s,'antarctica'),antOps=s.planetaryWar.assaults.filter(o=>active(o)&&o.sourceDomainId==='antarctica');
  if(ant.population>0&&!antOps.length){const b=available('an_refuges'),defenseKg=Math.floor((b.roles.defense-b.arteryGuardKg)*.5);command('planetary-roundup',{theaterId:'an_refuges',sourceTheaterId:'an_refuges',targetTheaterId:'an_refuges',sourceDomainId:'antarctica',peopleSource:'population',people:ant.availablePopulation,defenseKg,fuelKg:Math.floor(b.fuelKg*.1)},'Capture the explicit one-person Antarctic native remainder');}
  if(ant.captured>0&&antOps.some(o=>o.status==='custody')){const b=s.planetaryMetabolism.nodes.an_refuges;if(!b.processingOrder||b.processingOrder.processedPeople>=b.processingOrder.requestedPeople)command('planetary-metabolism-process',{theaterId:'an_refuges',sourceDomainId:'antarctica',people:ant.captured,confirm:true},'Explicitly process the exact Antarctic native custody remainder');}
  if(ant.population+ant.captured+ant.displaced===0)marker('antarctic-person-resolved');
  if(war.organizedPlanetaryResistanceBroken&&!launchedOrder){command('planetary-invasion-harvest-start',{commitment:'resupply',confirm:true},'Authorize actual world cleanup after organized resistance is broken');launchedOrder=true;marker('world-harvest-started');}
  if(war.defeated)marker('all-human-resistance-defeated');
  const abyss=named.find(x=>x.siteId==='abyss');if(abyss.controlled)marker('bracken-holding-secured');if(abyss.controlled&&abyss.feedstockKg<=1)marker('bracken-source-exhausted');
 };
}

export function departureWorldSourcesResolved(s){
 if(!W.planetaryWarDefeatProof(s).defeated)return false;
 const w=T.planetaryWorldRemainderProof(s);return w.totals.independentEarthAndTransitPeople===0&&w.named.feedstockKg<=1;
}
