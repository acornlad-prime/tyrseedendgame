import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import { SITES } from '../src/content.js';
import { WORLD_SITES } from '../src/world-content.js';
import { EARTH_SITES } from '../src/earth-setting.js';
import { livingAreaView, livingAreaMasks } from '../src/living-area.js';
import { livingAreaPanel } from '../src/living-area-ui.js';
const ready = (id='hollow') => ({selectedSite:id,campaign:{act:5,daughters:[],factions:{}},sites:[...SITES,...WORLD_SITES].map(s=>({...structuredClone(s),discovered:true,organs:{},structures:[]})),mobility:{stripped:{}},forces:{groups:[],occupations:[]},hungerSwarm:{territories:[]},projects:[]});
const at = s => s.sites.find(x=>x.id===s.selectedSite);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);

test('intact Antarctic landscape distinguishes baseline ice from new damage and is pure',()=>{
 const s=ready(),before=structuredClone(s),m=livingAreaView(s),html=livingAreaPanel(s);
 assert.deepEqual(s,before);assert.equal(m.motif,'antarctic');near(m.fractions.native,.22);near(m.fractions.bare,.78);assert.equal(m.fractions.depleted,0);assert.equal(m.areaKm2,.2);
 assert.match(html,/Ice \/ rock/);assert.match(html,/0 kg destructively removed/);assert.equal(html,livingAreaPanel(s));
});
test('destructive harvesting leaves visible barren cracks, not full-country claims',()=>{
 const s=ready('forest'),intact=livingAreaView(s);s.mobility.stripped.forest={consumed:at(s).feedstock,lostStock:0};const m=livingAreaView(s),html=livingAreaPanel(s);
 assert.equal(m.fractions.native,0);near(m.fractions.depleted,.96);assert.equal(m.fractions.alien,0);assert.notEqual(m.masks.depleted,intact.masks.depleted);assert.equal(m.destructiveStock,at(s).feedstock);assert.match(html,/newly depleted/);assert.match(html,/The scene shows this catchment/);
});
test('conversion makes alien tissue visible only from actual receipts, never ownership',()=>{
 const s=ready('forest');at(s).owned=true;assert.equal(livingAreaView(s).fractions.alien,0);
 s.hungerSwarm.territories=[{siteId:'forest',converted:.4,convertedStock:1000,consumedStock:1000,harvestStock:0,footholdJobId:'paid',nurseryJobId:'paid-nursery',status:'active'}];const m=livingAreaView(s);
 near(m.fractions.alien,.4);near(m.fractions.native,.56);near(m.fractions.depleted,0);assert.ok(m.masks.alien);assert.equal(m.nursery,true);assert.match(livingAreaPanel(s),/Alien tissue <strong>40.0%/);
});
test('cooperative inhabited industry, services and structures remain separate from ecological conversion',()=>{
 const s=ready('foundry');at(s).owned=true;at(s).structures=[{id:'watershed',cost:300}];at(s).organs={heart:2,conduit:3};s.hungerServices={jobs:[{id:'water-1',siteId:'foundry',kind:'water',status:'active'},{id:'remote',siteId:'forest',kind:'carbon',status:'active'}]};
 const m=livingAreaView(s),html=livingAreaPanel(s);assert.equal(m.motif,'urban');assert.equal(m.fractions.alien,0);assert.equal(m.services.length,1);assert.equal(m.structures.length,1);assert.match(html,/asset-structure-watershed/);assert.match(html,/living-operating/);assert.match(html,/functioning industry/);
});
test('occupation banner and real local garrison do not recolor native terrain; daughter stays separate',()=>{
 const s=ready('foundry'),before=livingAreaView(s).masks;s.forces.occupations=[{siteId:'foundry',actorId:'player'}];s.forces.groups=[{id:'g1',actorId:'player',formId:'warden',capital:[20,20],location:{kind:'site',siteId:'foundry'},readiness:1},{id:'g2',capital:[20],location:{kind:'travel',to:'foundry'}}];s.campaign.daughters=[{id:'d1',name:'Iris',status:'independent',holdings:['foundry']}];
 const m=livingAreaView(s),html=livingAreaPanel(s);assert.deepEqual(m.masks,before);assert.equal(m.groups.length,1);assert.equal(m.daughter.name,'Iris');assert.match(html,/data-key="occupation" opacity="1"/);assert.match(html,/Iris has her own mind/);
});
test('deep marine scene has no sun, reads actual structures and dims suspended services',()=>{
 const s=ready('abyss');s.hungerMarine={structures:[{id:'m1',siteId:'abyss',kind:'abyss-mantle',status:'suspended'}]};s.hungerServices={jobs:[{id:'s1',siteId:'abyss',kind:'remediation',status:'suspended'}]};const m=livingAreaView(s),html=livingAreaPanel(s);
 assert.equal(m.deep,true);assert.equal(m.marine.length,1);assert.match(html,/Deep ocean · no sunlight/);assert.match(html,/living-service living-suspended/);assert.doesNotMatch(html,/class="[^"]*sun[^"]*"/);
});
test('pause and reduced motion are CSS-controlled and never affect state; rendering stays bounded',()=>{
 const s=ready('foundry');s.paused=true;at(s).organs=Object.fromEntries(Array.from({length:50},(_,i)=>['organ'+i,99]));s.projects=[{siteId:'foundry',kind:'build'}];const html=livingAreaPanel(s),css=readFileSync(new URL('../src/living-area.css',import.meta.url),'utf8');
 assert.match(html,/data-paused="true"/);assert.match(css,/data-paused=true/);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/data-motion=reduce/);assert.ok((html.match(/<[a-z][^>]*>/g)||[]).length<330);assert.equal(livingAreaView(s).growth,1);assert.doesNotMatch(html,/<script|setInterval|requestAnimationFrame/);
});
test('offworld coverage remains explicitly unmeasured; hidden and future sites never leak',()=>{
 const s=ready();s.sites.push({id:'lunar_refuge',name:'Lunar refuge',act:5,discovered:true,organs:{heart:1},structures:[],feedstock:400});s.selectedSite='lunar_refuge';let m=livingAreaView(s);assert.equal(m.motif,'offworld');assert.equal(m.fractions,null);assert.match(livingAreaPanel(s),/coverage unmeasured/);s.campaign.act=4;assert.equal(livingAreaView(s),null);s.campaign.act=5;at(s).discovered=false;assert.equal(livingAreaPanel(s),'');
});
test('contiguous perspective fronts preserve empty states, stable keys and accessible escaping',()=>{
 const f={native:.2213,depleted:.1234,alien:.2111,bare:.4442};const masks=livingAreaMasks(f);
 for(const path of Object.values(masks)){assert.equal((path.match(/M/g)||[]).length,1);assert.match(path,/C/);assert.doesNotMatch(path,/h[\d.]+v38/);}
 assert.equal(livingAreaMasks({native:1,depleted:0,alien:0,bare:0}).alien,'');
 assert.notEqual(masks.alien,livingAreaMasks({...f,native:.2,alien:.2324}).alien);
 assert.deepEqual(masks,livingAreaMasks(f));const s=ready('foundry');s.campaign.daughters=[{name:'<img onerror="x">',holdings:['foundry'],status:'independent'}];const html=livingAreaPanel(s);assert.match(html,/role="img" aria-labelledby=/);assert.match(html,/&lt;img/);assert.doesNotMatch(html,/<img/);
});
test('destroyed communities leave ruins from real loss receipts even without the generic ruined flag',()=>{
 const s=ready('metropolis');at(s).population=0;at(s).industry=0;s.hungerSwarm.losses=[{siteId:'metropolis',population:100,industry:12}];
 const m=livingAreaView(s),html=livingAreaPanel(s);assert.equal(m.ruined,true);assert.match(html,/class="living-ruins"/);assert.match(html,/0 residents/);assert.equal(m.fractions.alien,0);
});

test('landscapes have coherent coast, connected scarring and tissue without tiled patterns',()=>{
 const s=ready('coast');
 let html=livingAreaPanel(s);assert.doesNotMatch(html,/<pattern/);assert.match(html,/stylized perspective/);assert.match(html,/clip-native/);assert.match(html,/clip-depleted/);assert.match(html,/clip-alien/);
 const forest=ready('forest');const intact=livingAreaPanel(forest);forest.mobility.stripped.forest={consumed:at(forest).feedstock};const stripped=livingAreaPanel(forest);assert.notEqual(stripped,intact);assert.equal(livingAreaView(forest).ruined,false);
});

test('absent footholds cannot be made visible by suspended-state styling',()=>{
 const html=livingAreaPanel(ready('coast'));
 assert.match(html,/data-key="foothold" opacity="0" style="display:none"/);
});
