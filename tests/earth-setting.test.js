import test from 'node:test';
import assert from 'node:assert/strict';
import { SITES } from '../src/content.js';
import { WORLD_SITES, STAR_SYSTEMS, BLOCS } from '../src/world-content.js';
import { EARTH_SETTING, EARTH_SITES, EARTH_DOMAINS, EARTH_LAND_BUDGET_KM2, EARTH_OCEAN_BUDGET_KM2, earthText, earthRoute, earthSettingView } from '../src/earth-setting.js';
import { earthSettingPanel, earthGeographyMap, earthSiteContextPanel } from '../src/earth-ui.js';
import { ORIGINS } from '../src/origins.js';
import { EVOLUTION_REGIONS } from '../src/evolution-regions-content.js';

const all=[...SITES,...WORLD_SITES];
const state=()=>({sites:all.map(s=>({...s,discovered:s.id==='hollow',owned:s.id==='hollow'})),selectedSite:'hollow',campaign:{act:1},discoveries:[]});
test('all stable Earth sites have real geographic anchors and explicit represented footprints',()=>{
 assert.equal(all.length,24);assert.equal(new Set(all.map(s=>s.id)).size,24);
 for(const s of all){assert.equal(s.name,EARTH_SITES[s.id].name);assert.ok(s.latitude>=-90&&s.latitude<=90);assert.ok(s.longitude>=-180&&s.longitude<=180);assert.ok(s.areaKm2>0);assert.ok(s.jurisdiction);assert.ok(s.localAuthority);}
 assert.equal(SITES.find(s=>s.id==='city').name,'Frei–Escudero research hub');assert.match(WORLD_SITES.find(s=>s.id==='metropolis').jurisdiction,/India/);
 assert.equal(EARTH_SITES.abyss.terrestrial,false);assert.equal(EARTH_SITES.orbital.terrestrial,true);
 assert.deepEqual([...new Set(all.filter(s=>s.terrestrial).map(s=>s.continent))].sort(),['Africa','Antarctica','Asia','Europe','North America','Oceania','South America']);
});
test('local Antarctic routes and global transport corridors have meaningfully different costs',()=>{
 const local=earthRoute('hollow','marsh'),regional=earthRoute('coast','uplands'),global=earthRoute('coast','archipelago');
 assert.equal(local.kind,'local');assert.ok(local.distanceKm<50);assert.equal(local.durationFactor,1);
 assert.equal(regional.kind,'regional');assert.ok(regional.durationFactor>local.durationFactor);
 assert.equal(global.kind,'long-distance');assert.ok(global.distanceKm>10000);assert.ok(global.durationFactor>regional.durationFactor);assert.ok(global.capacityFactor<regional.capacityFactor);
 assert.deepEqual(earthRoute('archipelago','coast'),global);assert.equal(earthRoute('orbital','lunar_refuge').kind,'offworld');
});
test('domain remainders plus site footprints exactly cover separate land/ocean budgets',()=>{
 for(const [terrestrial,budget] of [[true,EARTH_LAND_BUDGET_KM2],[false,EARTH_OCEAN_BUDGET_KM2]]){
 const sites=Object.values(EARTH_SITES).filter(s=>s.terrestrial===terrestrial).reduce((n,s)=>n+s.operationalAreaKm2,0);
 const domains=EARTH_DOMAINS.filter(d=>d.terrestrial===terrestrial);assert.ok(Math.abs(domains.reduce((n,d)=>n+d.areaKm2,0)+sites-budget)<1e-6);
 for(const d of domains){assert.ok(d.gatewaySiteIds.every(id=>EARTH_SITES[id]));assert.ok(d.nativeFraction>=0&&d.nativeFraction<=1);assert.ok(d.minAct>=4);assert.match(d.areaScope,/remainder|excluding/i);}
 }
 assert.equal(EARTH_DOMAINS.filter(d=>d.terrestrial).reduce((n,d)=>n+d.scenarioPopulation,0),9200000000);
});
test('polities are grounded institutional mandates, not five replacement world empires',()=>{
 assert.equal(BLOCS.length,4);assert.match(BLOCS.find(b=>b.id==='directorate').name,/UK–EU/);assert.match(BLOCS.find(b=>b.id==='cities').description,/national sovereignty/);assert.match(EARTH_SETTING.speculation,/fictional/);
 assert.match(EARTH_SETTING.politics,/not four empires/);assert.match(EARTH_SITES.forest.jurisdiction,/Congo/);assert.match(EARTH_SITES.meridian.jurisdiction,/China/);
});
test('presentation aliases leave historical state alone and are idempotent',()=>{
 const history={text:'Saint Orison asks the Free Cities to inspect Glasswater marsh. Leth waits.'},before=structuredClone(history);
 const shown=earthText(history.text);assert.match(shown,/Frei–Escudero/);assert.match(shown,/Municipal|Metropolitan/);assert.match(shown,/Fildes/);assert.match(shown,/Delhi/);assert.equal(earthText(shown),shown);assert.deepEqual(history,before);
 assert.equal(earthText('northwater_silt_screens'),'northwater_silt_screens');
});
test('setting unfolds with language and scale without exposing unobserved sites',()=>{
 const s=state();assert.equal(earthSettingView(s).polities.length,0);assert.equal(earthSettingView(s).politics,null);assert.doesNotMatch(earthGeographyMap(s),/Pearl River|Congo Basin|Canadian Shield/);
 const before=structuredClone(s);earthSettingPanel(s);assert.deepEqual(s,before);
 s.discoveries.push('language');assert.equal(earthSettingView(s).polities.length,2);s.campaign.act=3;assert.equal(earthSettingView(s).polities.length,4);assert.match(earthSettingPanel(s),/Earth geographic locator/);
 assert.equal(earthSiteContextPanel(s.sites.find(x=>x.id==='metropolis'),s),'');
});
test('interactive Earth locator groups labelled keyboard-accessible region controls',()=>{
 const s=state();s.sites.find(site=>site.id==='coast').discovered=true;
 const before=structuredClone(s),html=earthGeographyMap(s);
 assert.match(html,/<svg[^>]*role="group"[^>]*aria-label="Earth geographic locator/);
 assert.doesNotMatch(html,/<svg[^>]*role="img"/);
 const controls=[...html.matchAll(/<g role="button" tabindex="0" data-site="([^"]+)" aria-label="Select [^"]+">/g)];
 assert.deepEqual(controls.map(match=>match[1]),['hollow','coast']);
 assert.deepEqual(s,before,'Map presentation does not change the selected site or world');
});
test('ecological dependencies no longer claim runoff or storm waves cross continents',()=>{
 const forest=EVOLUTION_REGIONS.find(x=>x.sourceId==='forest'),islands=EVOLUTION_REGIONS.find(x=>x.sourceId==='archipelago'),marsh=EVOLUTION_REGIONS.find(x=>x.sourceId==='marsh');
 assert.match(forest.linkKind,/trade/);assert.match(forest.description,/not one.*watershed/);assert.match(islands.linkKind,/equipment/);assert.match(islands.description,/No Indonesian island physically blocks/);assert.match(marsh.description,/not brine flowing/);
 for(const chain of EVOLUTION_REGIONS)for(let i=1;i<chain.path.length;i++)assert.ok(all.find(s=>s.id===chain.path[i-1]).connections.includes(chain.path[i]) || all.find(s=>s.id===chain.path[i]).connections.includes(chain.path[i-1]));
});

test('2040 begins with Antarctic microhabitats and no preexisting human exoplanet colony',()=>{
 assert.equal(EARTH_SETTING.year,2040);assert.match(EARTH_SETTING.premise,/microscopic.*Antarctic ice/);
 assert.equal(SITES.find(s=>s.id==='city').population,180);
 assert.ok(SITES.every(s=>s.continent==='Antarctica'));
 assert.ok(Math.abs(SITES.reduce((n,s)=>n+s.areaKm2,0)-13.05)<1e-9);
 assert.equal(earthRoute('ridge','uplands').kind,'long-distance');assert.equal(earthRoute('city','coast').kind,'long-distance');
 assert.equal(WORLD_SITES.find(s=>s.id==='uplands').owner,'renewal');
 assert.deepEqual(ORIGINS.map(o=>o.id),['hollow','marsh','quarry','reservoir']);
 assert.ok(ORIGINS.every(o=>/microscopic|dormant/.test(o.description)));
 const moon=STAR_SYSTEMS.find(s=>s.id==='lunar_refuge'),vesper=STAR_SYSTEMS.find(s=>s.id==='vesper');
 assert.equal(moon.population,24);assert.match(moon.description,/2040/);
 assert.equal(vesper.population,0);assert.equal(vesper.owner,null);assert.equal(vesper.industry,0);assert.match(vesper.description,/actual supplied vessel/);
 assert.ok(STAR_SYSTEMS.filter(s=>s.id!=='lunar_refuge').every(s=>s.population===0));
});
