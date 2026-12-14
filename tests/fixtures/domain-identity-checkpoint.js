/** Reusable authored pre-petition checkpoint. Not earned or pacing evidence.
 * Existing regional material/anatomy and a ratified charter are fixture premises.
 * Their native schemas/ledger balances are preserved for whole-game restore. */
import assert from 'node:assert/strict';
import {createGame} from '../../src/engine.js';
import {createDomainUnification} from '../../src/domain-unification.js';
import {planetaryScaleAction,planetaryScaleRegions,planetaryScaleBank} from '../../src/planetary-scale.js';
import {planetaryCivilizationAction} from '../../src/civilization-scale.js';
export function domainIdentityCheckpoint(count=10000){
 const s=createGame('hollow',{initializeMicrobial:false});s.domainUnification=createDomainUnification(s);s.elapsed=100;s.campaign.act=4;s.hungerSovereignty.strategy='conversion';s.hungerSovereignty.strategyOrigin='legacy';s.campaign.policies.feed='consume';s.event=null;s.lifeStory.pending=null;
 const t=s.sites.find(t=>t.id==='granary');Object.assign(t,{owned:true,discovered:true,biomass:1e12,health:1});
 for(const role of ['habitation','cognition','circulation','industry','defense']){
  const r=planetaryScaleAction(s,'planetary-scale-seed',{regionId:'site:granary',sourceSiteId:t.id,role,mode:'service'});assert.equal(r.ok,true,r.reason);
  const d=s.planetaryScale.districts.at(-1),area=Math.max(1,count/10000);Object.assign(d,{regionId:'domain:asia',domainId:'asia',areaKm2:area,targetAreaKm2:area,capitalKg:area*500000,growthKg:area*500000,biomass:1e12,importedKg:1e12+area*500000,health:1,operating:true,operatingFactor:1,rightsValid:true,coordinationFactor:1,circulationFactor:1,energySupply:100,energyDemand:1,commissioningUntil:0,status:'active'});
 }
 assert(planetaryScaleAction(s,'planetary-scale-seed',{regionId:'site:granary',sourceSiteId:t.id,role:'cultivation',mode:'service'}).ok);
 const source=s.planetaryScale.districts.at(-1);source.biomass=100000;source.importedKg=100500;
 assert(planetaryScaleAction(s,'planetary-scale-link',{fromId:'site:granary',toId:'domain:asia',sourceSiteId:t.id}).ok);
 const nativeApi={planetaryScaleRegions,planetaryScaleBank};
 const negotiated=planetaryCivilizationAction(s,'civilization-negotiate',{regionId:'domain:asia',sourceSiteId:t.id,kind:'service',inspection:true,withdrawal:true},nativeApi);assert(negotiated.ok,negotiated.reason);
 const charter=s.planetaryCivilization.agreements.at(-1);charter.status='active';charter.progress=charter.duration;
 // Authored pre-existing charter, not earned ratification in this short branch.
 charter.startedAt=0;

 return s;
}
