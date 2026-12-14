import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SITES } from '../src/content.js';
import { WORLD_SITES } from '../src/world-content.js';
import { EARTH_SITES } from '../src/earth-setting.js';
import { livingAreaView } from '../src/living-area.js';
import { livingAreaPanel } from '../src/living-area-ui.js';
import { REGIONAL_SCENES, regionalSceneId, livingRegionalEvidence, livingRegionalScene, livingInteriorView, livingInteriorSvg } from '../src/living-regional-scenes.js';
const ready=(id='coast')=>({selectedSite:id,elapsed:0,paused:false,campaign:{act:5,daughters:[],factions:{}},sites:[...SITES,...WORLD_SITES].map(s=>({...structuredClone(s),discovered:true,owned:true,core:false,health:1,organs:{},structures:[]})),hungerSwarm:{territories:[],losses:[]},forces:{groups:[],occupations:[]},projects:[],mobility:{stripped:{}}});
const at=s=>s.sites.find(t=>t.id===s.selectedSite);
const picture=s=>livingRegionalScene(livingAreaView(s),'region');
const ids=['city','coast','foundry','floodplain','saltfront','archipelago'];
const keyset=html=>[...html.matchAll(/data-key="(landmark-[^"]+)"/g)].map(m=>m[1]);

test('six authored places match the real atlas; industrial route remains inland',()=>{
 assert.equal(Object.keys(REGIONAL_SCENES).length,6);
 for(const id of ids){const s=ready(id),html=picture(s);assert.ok(EARTH_SITES[id]);assert.ok(regionalSceneId(id));assert.match(html,new RegExp(`data-regional-scene="${regionalSceneId(id)}"`));assert.match(html,/landmark-horizon/);assert.match(livingAreaPanel(s),/data-regional-scene/);}
 assert.match(picture(ready('foundry')),/landmark-rail-bridge/);assert.doesNotMatch(picture(ready('foundry')),/harbor-cranes|coastal-outfall/);
 assert.equal(regionalSceneId('forest'),null);assert.equal(livingRegionalScene(livingAreaView(ready('forest'))),null);
 assert.match(livingAreaPanel(ready('forest')),/living-terrain-native/);
});

test('native, stripped and converted variants keep landmarks and measured footprint semantics',()=>{
 for(const id of ids){const s=ready(id),native=livingAreaView(s),before=picture(s),keys=keyset(before);
  s.mobility.stripped[id]={consumed:at(s).feedstock,lostStock:0};const stripped=livingAreaView(s);assert.equal(stripped.fractions.native,0);assert.equal(stripped.fractions.alien,0);assert.ok(stripped.fractions.depleted>0);assert.equal(stripped.fractions.bare,native.fractions.bare);assert.deepEqual(keyset(picture(s)),keys);assert.match(picture(s),/depleted-habitat/);
  delete s.mobility.stripped[id];s.hungerSwarm.territories=[{siteId:id,converted:EARTH_SITES[id].nativeFraction,convertedStock:at(s).feedstock,consumedStock:at(s).feedstock,status:'active'}];const alien=livingAreaView(s);
  assert.ok(alien.fractions.alien>0);assert.equal(alien.fractions.bare,native.fractions.bare);assert.deepEqual(keyset(picture(s)),keys);assert.notEqual(picture(s),before);assert.match(picture(s),/clip-alien/);
 }
 const s=ready();s.hungerSwarm.territories=[{siteId:'coast',converted:.3,convertedStock:11000,consumedStock:11000,status:'active'}];assert.equal(livingAreaView(s).fractions.alien,.3);assert.equal(livingAreaView(s).fractions.bare,.7);assert.match(picture(s),/landmark-harbor-cranes/);assert.match(picture(s),/living-windows/);
});

test('evacuated Indonesian utility parcels have neither invented village nor people',()=>{
 const s=ready('archipelago'),html=picture(s);assert.equal(at(s).population,0);assert.equal(at(s).industry,0);assert.doesNotMatch(html,/living-settlement|living-windows|data-key="human-|island-utility|island-pier/);assert.match(html,/landmark-horizon/);
 at(s).owned=true;at(s).organs={heart:1};assert.doesNotMatch(picture(s),/living-settlement|living-windows|data-key="human-/);assert.match(picture(s),/asset-organ-heart/);
});

test('people and inhabited windows vanish at zero census while actual industry persists',()=>{
 const s=ready('coast');assert.match(picture(s),/data-key="human-0"/);assert.match(picture(s),/living-windows/);at(s).population=0;
 const html=picture(s);assert.doesNotMatch(html,/data-key="human-|living-windows/);assert.match(html,/landmark-harbor-cranes/);assert.match(html,/harbor-freight/);
 at(s).industry=0;assert.doesNotMatch(picture(s),/living-settlement|landmark-harbor-cranes/);
});

test('real lost settlements retain recognizable ruins without people, lit windows or productive activity',()=>{
 for(const id of ids.filter(id=>id!=='archipelago')) {const s=ready(id),keys=keyset(picture(s));at(s).population=0;at(s).industry=0;s.hungerSwarm.losses=[{siteId:id,population:100,industry:10}];const html=picture(s);assert.equal(livingAreaView(s).ruined,true);assert.deepEqual(keyset(html),keys);assert.match(html,/living-ruins/);assert.doesNotMatch(html,/living-windows|data-key="human-|living-mist|harbor-freight|river-barge/);}
});

test('occupation, garrison and ownership never stand in for converted habitat or agreement',()=>{
 const s=ready('coast'),masks=livingAreaView(s).masks;s.forces.occupations=[{siteId:'coast',actorId:'player'}];s.forces.groups=[{id:'g',actorId:'player',formId:'warden',capital:[1,2],location:{kind:'site',siteId:'coast'},readiness:1}];const m=livingAreaView(s);assert.deepEqual(m.masks,masks);assert.deepEqual(m.cooperative,[]);assert.equal(m.fractions.alien,0);const html=picture(s);assert.match(html,/data-key="occupation" opacity="1"/);assert.match(html,/data-key="group-g"/);assert.doesNotMatch(html,/data-key="cooperative-[^"]+" transform=/);
});

test('cooperation requires a matching currently effective joint installation, no inferred consent',()=>{
 const s=ready('coast');s.institutions={projects:[{id:'joint',siteId:'coast',actorId:'cities',kind:'civic_utilities',joint:true,status:'active',arrears:0}]};const view={institutions:{factions:[{projects:[{id:'joint',siteId:'coast',effective:true}]}]}};
 assert.deepEqual(livingRegionalEvidence(s).cooperative,[]);assert.equal(livingAreaView(s,view).cooperative.length,1);assert.match(livingRegionalScene(livingAreaView(s,view),'r'),/cooperative-joint/);
 for(const patch of [{joint:false},{status:'suspended'},{arrears:1},{actorId:'combine'},{siteId:'city'}]){const copy=structuredClone(s);Object.assign(copy.institutions.projects[0],patch);assert.deepEqual(livingRegionalEvidence(copy,view).cooperative,[]);}
 const wrong=structuredClone(view);wrong.institutions.factions[0].projects[0].siteId='city';assert.deepEqual(livingRegionalEvidence(s,wrong).cooperative,[]);
 s.forces.occupations=[{siteId:'coast',actorId:'player'}];assert.deepEqual(livingRegionalEvidence(s,view).cooperative,[]);s.forces.occupations=[];at(s).administration='rule';assert.deepEqual(livingRegionalEvidence(s,view).cooperative,[]);
});

test('support-only residents are not duplicated as a surface community',()=>{
 const s=ready('archipelago');at(s).population=4;at(s).core=true;s.hungerMinds={people:[{id:'m',siteId:'archipelago',status:'suspended'}]};s.hungerIncorporation={batches:[{id:'b',siteId:'archipelago',status:'supported',count:3},{id:'b',siteId:'archipelago',status:'supported',count:3}]};const m=livingAreaView(s);assert.equal(m.surfacePopulation,0);assert.doesNotMatch(picture(s),/data-key="human-|living-windows|island-utility/);assert.equal(livingInteriorView(s).cohortPeople,3);
});

test('producer loss and recovery change surviving habitat without rewriting irreversible scars',()=>{
 const s=ready('coast');s.livingPlanet={regions:{coast:{pools:{producers:.1}}}};const depleted=livingAreaView(s),low=picture(s);s.livingPlanet.regions.coast.pools.producers=1;const recovered=livingAreaView(s),high=picture(s);assert.ok(recovered.habitatVitality>depleted.habitatVitality);assert.notEqual(low,high);assert.deepEqual(depleted.fractions,recovered.fractions);assert.deepEqual(depleted.masks,recovered.masks);
 s.mobility.stripped.coast={consumed:at(s).feedstock,lostStock:0};assert.equal(livingAreaView(s).fractions.native,0);assert.ok(livingAreaView(s).fractions.depleted>0);
});

test('interior scene availability follows installed local anatomy and actual survivors',()=>{
 const s=ready('foundry');assert.equal(livingInteriorView(s),null);at(s).core=true;assert.equal(livingInteriorView(s),null);s.projects=[{kind:'build',siteId:'foundry',target:'cortex'}];assert.equal(livingInteriorView(s),null);
 at(s).organs={feeder:1,conduit:1,cortex:1};assert.deepEqual(livingInteriorView(s).scenes.map(x=>x.id),['feeding-gallery','transit-gallery','nerve-chamber']);
 assert.equal(livingInteriorSvg(livingInteriorView(s),'continuing-lives'),'');at(s).population=9000;assert.equal(livingInteriorSvg(livingInteriorView(s),'continuing-lives'),'');
 s.hungerIncorporation={batches:[{id:'a',siteId:'foundry',status:'supported',count:4},{id:'b',siteId:'foundry',status:'suspended',count:3},{id:'lost',siteId:'foundry',status:'lost',count:500},{id:'elsewhere',siteId:'city',status:'supported',count:200}]};
 const m=livingInteriorView(s);assert.equal(m.scenes[0].id,'continuing-lives');assert.equal(m.activeCohortPeople,4);assert.equal(m.suspendedPeople,3);const html=livingInteriorSvg(m,'continuing-lives');assert.match(html,/data-support="active"/);assert.match(html,/data-support="suspended"/);assert.match(html,/4 people have active support; 3 survivors/);
});

test('interior support preserves coercion, suspension and local loss without resurrecting anyone',()=>{
 const s=ready('foundry');at(s).core=true;s.hungerMinds={people:[{id:'m',siteId:'foundry',status:'active',mode:'compelled'}]};let m=livingInteriorView(s);assert.equal(m.compelled,true);assert.match(livingInteriorSvg(m),/interior-custody/);s.hungerMinds.people[0].status='suspended';m=livingInteriorView(s);assert.match(livingInteriorSvg(m),/data-support="suspended"/);assert.doesNotMatch(livingInteriorSvg(m),/data-support="active"/);s.hungerMinds.people[0].status='lost';assert.equal(livingInteriorView(s),null);
});

test('hidden, future and microscopic interior sites do not leak',()=>{
 const s=ready('foundry');at(s).organs={feeder:1};at(s).discovered=false;assert.equal(livingInteriorView(s),null);at(s).discovered=true;at(s).act=5;s.campaign.act=4;assert.equal(livingInteriorView(s),null);s.campaign.act=5;s.microbialOrigin={stage:'cell'};assert.equal(livingInteriorView(s),null);
});

test('all scenes are pure, escaped, bounded SVG with no clocks, scripts, asset loads or checkerboard',()=>{
 for(const id of ids){const s=ready(id);at(s).organs={feeder:20,conduit:20,cortex:20};s.hungerSwarm.territories=[{siteId:id,converted:.3,convertedStock:200,status:'active',footholdJobId:'paid'}];s.hungerServices={jobs:[{id:'x"><img>',kind:'<script>',siteId:id,status:'active'}]};const before=structuredClone(s),html=picture(s);assert.deepEqual(s,before);assert.equal(html,picture(s));assert.doesNotMatch(html,/<script|<img|<pattern|<image|foreignObject|https?:|setInterval|requestAnimationFrame|NaN|Infinity/);assert.match(html,/&lt;script&gt;/);assert.ok((html.match(/<[a-z][^>]*>/g)||[]).length<330);
  const m=livingInteriorView(s);for(const scene of m.scenes){const svg=livingInteriorSvg(m,scene.id);assert.match(svg,/role="img" aria-labelledby=/);assert.doesNotMatch(svg,/<script|<pattern|<image|NaN|Infinity/);assert.ok((svg.match(/<[a-z][^>]*>/g)||[]).length<125);assert.equal(svg,livingInteriorSvg(m,scene.id));}
 }
 const css=readFileSync(new URL('../src/living-area.css',import.meta.url),'utf8');assert.match(css,/data-paused=true/);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/data-motion=reduce/);
});


test('recorded release opens the threshold without granting operating consent or erasing earlier coercion',()=>{
 const s=ready('foundry');at(s).core=true;s.hungerMinds={people:[{id:'m',siteId:'foundry',status:'active',mode:'compelled'}]};assert.match(livingInteriorSvg(livingInteriorView(s)),/interior-custody/);s.hungerMinds.people[0].mode='released';const m=livingInteriorView(s),html=livingInteriorSvg(m);assert.equal(m.compelled,false);assert.equal(m.released,true);assert.match(html,/interior-released-passage/);assert.doesNotMatch(html,/interior-custody/);assert.match(html,/Support does not imply permission to work/);
 s.hungerMinds.people[0].mode=undefined;assert.doesNotMatch(livingInteriorSvg(livingInteriorView(s)),/interior-released-passage|interior-voluntary-passage|interior-custody/);
 s.hungerMinds.people=[];s.hungerIncorporation={batches:[{id:'b',siteId:'foundry',status:'supported',count:3,coercive:true,releasedAt:null}]};assert.match(livingInteriorSvg(livingInteriorView(s)),/interior-custody/);s.hungerIncorporation.batches[0].coercive=false;s.hungerIncorporation.batches[0].releasedAt=0;assert.match(livingInteriorSvg(livingInteriorView(s)),/interior-released-passage/);
});
