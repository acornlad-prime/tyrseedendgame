import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {planetaryScaleAction as act,planetaryScaleQuote as quote,planetaryScaleTick as tick,planetaryScaleView,planetaryScaleExportBudget,restorePlanetaryScale} from '../src/planetary-scale.js';
import {planetaryWorldPanel} from '../src/planetary-world-ui.js';
const regionId='site:granary';
function ready(){
 const s=createGame('hollow',{initializeMicrobial:false});s.campaign.act=4;s.event=null;s.hungerSovereignty.strategy='cultivation';
 const native=s.sites.find(t=>t.id==='granary');Object.assign(native,{owned:true,discovered:true,health:1,biomass:20000});
 for(const role of ['cultivation','circulation','cognition','industry'])assert.equal(act(s,'planetary-scale-seed',{regionId,sourceSiteId:native.id,role,mode:'service'}).ok,true);
 s.elapsed++;tick(s,1);return {s,native,d:s.planetaryScale.districts[0]};
}
test('actual regional surplus returns to its exact local reserve without new material',()=>{
 const {s,native,d}=ready();native.reserve=native.biomass+35;
 const scale=planetaryScaleView(s),topup=scale.controls.find(c=>c.action==='planetary-scale-export'&&c.payload.amount===35);
 assert(topup);assert(topup.quote.ok);const before=d.biomass+native.biomass,exported=d.exportedKg;
 assert.equal(act(s,topup.action,topup.payload).ok,true);
 assert.equal(native.biomass,native.reserve);assert.equal(d.biomass+native.biomass,before);assert.equal(d.exportedKg,exported+35);
 assert.doesNotThrow(()=>restorePlanetaryScale(s.planetaryScale,s));
 const surplus=planetaryScaleExportBudget(s,d);assert.equal(act(s,'planetary-scale-export',{districtId:d.id,amount:surplus.availableKg}).ok,true);
 assert(d.biomass>=surplus.reserveKg-1e-8);assert.equal(act(s,'planetary-scale-export',{districtId:d.id,amount:1}).ok,false);
 assert.doesNotThrow(()=>restorePlanetaryScale(s.planetaryScale,s));
});
test('live demand, local dependents and stale reserve quotes cannot be bypassed',()=>{
 const {s,d}=ready(),initial=planetaryScaleExportBudget(s,d),payload={districtId:d.id,amount:initial.availableKg,reserveKg:initial.reserveKg};
 d.serviceRate=10;assert(planetaryScaleExportBudget(s,d).reserveKg>=200);
 const before=d.biomass;assert.equal(act(s,'planetary-scale-export',payload).ok,false);assert.equal(d.biomass,before);
 assert.equal(quote(s,'planetary-scale-export',{...payload,reserveKg:0}).ok,false);
 assert.equal(quote(s,'planetary-scale-export',{...payload,reserveKg:NaN}).ok,false);
 const other=s.planetaryScale.districts[1],old=planetaryScaleExportBudget(s,d).reserveKg;other.serviceRate=100;
 assert(planetaryScaleExportBudget(s,d).reserveKg>old);
});
test('commissioned essential-food continuity remains in the region across exports',()=>{
 const {s,d}=ready();
 s.livingPlanet.humanServices.substitutions.push({regionId,people:50000,restoredPeople:0});
 const before=planetaryScaleExportBudget(s,d);assert.equal(before.availableKg,0);
 s.planetaryCivilization.transitions.push({regionId,remaining:6000});
 const funded=planetaryScaleExportBudget(s,d);assert(funded.availableKg>0);
 assert.equal(act(s,'planetary-scale-export',{districtId:d.id,amount:funded.availableKg}).ok,true);
 const stock=s.planetaryScale.districts.filter(x=>x.regionId===regionId).reduce((n,x)=>n+x.biomass,0);
 assert(stock+6000>=50000*.001*180-1e-8);
});
test('export never teleports, bypasses rights, or uses independent local authority',()=>{
 const {s,d}=ready(),p={districtId:d.id,amount:1};
 assert.equal(quote(s,'planetary-scale-export',p,{planetaryCivilizationOperatingRights:()=>({canExtract:false,reason:'Withdrawn consent'})}).message,'Withdrawn consent');
 assert.equal(quote(s,'planetary-scale-export',p,{authorityReason:()=> 'Independent body'}).message,'Independent body');
 d.regionId='domain:asia';assert.match(quote(s,'planetary-scale-export',p).message,/timed regional freight/);
});
test('holding growth keeps services and capital while giving up actual expansion',()=>{
 const a=ready(),b=ready();for(const f of [a,b])act(f.s,'planetary-scale-grow',{districtId:f.d.id,targetAreaKm2:.01});
 const control=planetaryScaleView(b.s).controls.find(c=>c.payload.districtId===b.d.id&&c.payload.growthEnabled===false);assert(control);assert.match(control.description,/delays new housing/);
 const capital=b.d.capitalKg;assert.equal(act(b.s,control.action,control.payload).ok,true);
 for(const f of [a,b]){f.s.elapsed++;tick(f.s,1);}
 assert(a.d.capitalKg>capital);assert.equal(b.d.capitalKg,capital);assert(b.d.operating);assert(b.d.operatingFactor>0);assert(b.d.biomass>a.d.biomass);
 assert.equal(act(b.s,'planetary-scale-toggle',{districtId:b.d.id,growthEnabled:true}).ok,true);b.s.elapsed++;tick(b.s,1);assert(b.d.capitalKg>capital);
 assert.doesNotThrow(()=>restorePlanetaryScale(b.s.planetaryScale,b.s));
});
test('wait-time choices and reserve accounting are presented without hidden disclosures',()=>{
 const {s,d}=ready();act(s,'planetary-scale-grow',{districtId:d.id,targetAreaKm2:.01});
 const html=planetaryWorldPanel({planetaryScale:planetaryScaleView(s)},{selectedRegionId:regionId});
 assert.match(html,/While construction continues/);assert.match(html,/Hold expansion; keep services operating/);assert.match(html,/Withdraw all available surplus/);assert.match(html,/protected for essential services/);assert.match(html,/moved, not created/);assert.match(html,/data-pressure-confirm=/);assert.match(html,/finite buffer/);
});
