import test from 'node:test';import assert from 'node:assert/strict';
import{createGame}from'../src/engine.js';
import{planetaryScaleTotals}from'../src/planetary-scale.js';
import{hungerBiosphereGlobalEcology}from'../src/hunger-biosphere.js';
import{earthDomainForState,earthSiteForState,earthSiteOperationalBaseline}from'../src/earth-setting.js';
import{planetaryWorldPanel}from'../src/planetary-world-ui.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
test('global ecology is finite and pure with an honest recorded-habitat label',()=>{
 const s=createGame(),before=structuredClone(s),t=planetaryScaleTotals(s);assert.equal(t.ecologicalAlteredKm2,0);assert.equal(t.nativeHabitatLostKm2,0);assert.match(t.ecologyMetricLabel,/Recorded native habitat loss/);assert.match(t.ecologyMetricScope,/Unknown ground/);assert.deepEqual(s,before);
 const html=planetaryWorldPanel({planetaryScale:{available:true,regions:[],districts:[],links:[],controls:[],totals:t}});assert.match(html,/Recorded native habitat loss/);assert.doesNotMatch(html,/Ecosystem altered/);
});
test('local scars, shared legacy domain receipts and regional tissue occupy disjoint accounting scopes',()=>{
 const s=createGame();s.campaign.act=4;const t=s.sites.find(t=>t.id==='granary');t.discovered=true;
 const m=earthSiteForState(s,t.id),a=earthSiteOperationalBaseline(s,t.id).operationalAreaKm2;
 s.hungerBiosphere.regions.granary.overharvestScar=.25;
 const d=earthDomainForState(s,'asia'),b=s.hungerBiosphere.domains.asia,r=s.hungerDomains.domains.asia;
 b.surveyedAt=0;b.consumedArea=100;r.consumedArea=100;
 // Prepared canonical projection receipts: the named regional district occupies
 // domain remainder, not its separate original local operating grounds.
 s.planetaryScale.districts.push({domainId:'asia',regionId:'site:granary',areaKm2:10,wasteKg:0});
 s.planetaryScale.domains.asia.withdrawnKg=20*d.nativeFraction*1000;
 const before=structuredClone(s),out=hungerBiosphereGlobalEcology(s);
 near(out.nativeHabitatLostKm2,.25*m.nativeFraction*a+120*d.nativeFraction);assert.deepEqual(s,before);
 b.consumedArea=200;r.consumedArea=200;near(hungerBiosphereGlobalEcology(s).nativeHabitatLostKm2-out.nativeHabitatLostKm2,100*d.nativeFraction);
});
test('unobserved local damage is not leaked and observed loss never exceeds its native baseline',()=>{
 const s=createGame();s.campaign.act=4;const t=s.sites.find(t=>t.id==='granary');t.discovered=false;s.hungerBiosphere.regions.granary.overharvestScar=1;
 const before=hungerBiosphereGlobalEcology(s);t.discovered=true;const after=hungerBiosphereGlobalEcology(s);
 assert.ok(after.nativeHabitatLostKm2>before.nativeHabitatLostKm2);assert.ok(after.nativeHabitatLostKm2<=after.observedNativeBaselineKm2);
});
