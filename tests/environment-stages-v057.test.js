import test from 'node:test';
import assert from 'node:assert/strict';
import {environmentStage,environmentSoundContext,ENVIRONMENT_BIOMES} from '../src/environment-stages.js';
import {environmentStagePanel} from '../src/environment-stages-ui.js';
import {SOUNDSCAPE_MOTIFS,BIOLOGICAL_CUES,selectSoundscapeMotifs,normalizePreferences} from '../src/preferences.js';
const site={id:'forest',name:'Forest',discovered:true,population:20,owned:false,organs:{},information:{current:true,status:'direct'}};
test('all five stages arise from actual matching place owners without mutation',()=>{
 const input={site:structuredClone(site),source:{id:'forest',initialStockKg:100,stockKg:100},paused:false};const before=JSON.stringify(input);
 assert.equal(environmentStage(input).stage,'intact');assert.equal(JSON.stringify(input),before);
 assert.equal(environmentStage({...input,hiddenBodies:[{locationSiteId:'forest',liveHosts:1,status:'concealed'}]}).stage,'infiltrated');
 assert.equal(environmentStage({...input,site:{...site,owned:true,organs:{feeder:1}}}).stage,'overgrown');
 assert.equal(environmentStage({...input,rate:2}).stage,'digesting');
 assert.equal(environmentStage({...input,source:{...input.source,stockKg:0}}).stage,'exhausted');
 assert.equal(environmentStage({...input,source:{...input.source,id:'other',stockKg:0}}).stage,'intact');
});
test('stale/unknown sites never produce scenery or sound; absent source is not exhaustion',()=>{
 assert.equal(environmentStage({site:{...site,information:{current:false,status:'stale'}}}),null);
 assert.equal(environmentStage({site:{...site,discovered:false}}),null);
 assert.equal(environmentStage({site}).stage,'intact');
 assert.equal(environmentSoundContext(null),null);
 assert.deepEqual(selectSoundscapeMotifs({known:false,biome:'forest',stage:'intact'}),[]);
});
test('regional partial depletion remains a partial regional schematic, not dead-city inference',()=>{
 const v=environmentStage({node:{theaterId:'af_central',tissueKg:100,maintainedAreaKm2:2},source:{id:'af_central',initialAreaKm2:100,consumedAreaKm2:60,convertedAreaKm2:0,population:100},paused:false});
 assert.equal(v.stage,'overgrown');assert.equal(v.depletedFraction,.6);assert.equal(v.maintainedFraction,.02);assert.equal(v.inhabited,true);
 const html=environmentStagePanel(v);assert.match(html,/60.0%/);assert.match(html,/regional schematic/);assert.doesNotMatch(html,/dead|no survivors/);
});
test('pause stops physical motion while maintaining actual last reported rate',()=>{
 const v=environmentStage({site,rate:8,paused:true});assert.equal(v.active,false);assert.equal(v.processingRate,8);
 assert.match(environmentStagePanel(v),/data-active="false"/);assert.match(environmentStagePanel(v),/Time paused/);
});
test('one ready matching asset is lazy and raw text escaped; concealed scene uses intact art',()=>{
 const v=environmentStage({site:{...site,owned:true,organs:{feeder:1}}});
 const assets=[{id:'V03',status:'ready',biome:'forest',stage:'overgrown',src:'art.webp',alt:'Alien <forest>',width:1536,height:1024},{id:'V04',status:'ready',biome:'forest',stage:'exhausted',src:'scar.webp'}];
 const html=environmentStagePanel(v,{assets});assert.equal((html.match(/<img /g)||[]).length,1);assert.match(html,/loading="lazy"/);assert.match(html,/Alien &lt;forest&gt;/);assert.doesNotMatch(html,/scar.webp/);
 const hidden=environmentStage({site,hiddenBodies:[{locationSiteId:'forest',liveHosts:1,status:'concealed'}]});assert.match(environmentStagePanel(hidden,{assets,intactMarkup:'INTACT'}),/INTACT/);assert.doesNotMatch(environmentStagePanel(hidden,{assets}),/art.webp/);
});
test('twelve distinct motifs and six separate cues; actual work beats replace general bed',()=>{
 assert.equal(Object.keys(SOUNDSCAPE_MOTIFS).length,12);assert.equal(new Set(Object.values(SOUNDSCAPE_MOTIFS).map(x=>JSON.stringify(x))).size,12);assert.equal(BIOLOGICAL_CUES.length,6);
 for(const biome of ENVIRONMENT_BIOMES)assert.deepEqual(selectSoundscapeMotifs({known:true,biome,stage:'intact'}),[biome]);
 assert.deepEqual(selectSoundscapeMotifs({known:true,biome:'forest',stage:'exhausted'}),[]);
 assert.deepEqual(selectSoundscapeMotifs({known:true,biome:'forest',stage:'digesting',processing:true}),['forest','digestion']);
 assert.deepEqual(selectSoundscapeMotifs({known:true,biome:'forest',stage:'overgrown',growing:true}),['forest','growth']);
 assert.deepEqual(selectSoundscapeMotifs({known:true,biome:'forest',stage:'overgrown',strain:1}),['forest','strain']);
 assert.deepEqual(selectSoundscapeMotifs({known:true,biome:'perfusion',stage:'intact'}),[]);
});
test('independent mix levels clamp and do not opt into sound',()=>{
 const p=normalizePreferences({ambienceVolume:-1,biologyVolume:2,alertVolume:.4});assert.equal(p.ambienceVolume,0);assert.equal(p.biologyVolume,1);assert.equal(p.alertVolume,.4);assert.equal(p.sound,false);assert.equal(p.ambience,false);
});
