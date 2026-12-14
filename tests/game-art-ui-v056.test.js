import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GAME_ART_MANIFEST} from '../src/game-art-manifest.js';
import {GAME_ART_TAGS,gameArtContext,createGameArtRenderer,gameArtworkFor} from '../src/game-art-ui.js';
import {biologicalProcessAside} from '../src/biological-process-ui.js';
import {microbialOriginPanel} from '../src/microbial-origin-ui.js';
import {createGame,getView,restoreGame} from '../src/engine.js';
import {WORLD_NEWS_INDEX} from '../src/world-news-index.js';

// Explicit renderer projection: stand-in URLs test selection, not generated art
// or a claim that any planned asset has passed pixel review.
const fixture=GAME_ART_MANIFEST.map(a=>({...a,status:'ready',src:`/test-art/${a.id}.webp`}));
const {select,render}=createGameArtRenderer(fixture);
const id=(surface,context)=>select(surface,context)?.id||null;
const site={id:'city',discovered:true,population:100,owned:false,ruined:false,organs:{}};

test('all 72 declarations use finite understood requirements, and production renders reviewed static assets only',()=>{
 assert.equal(GAME_ART_MANIFEST.length,72);assert.equal(new Set(GAME_ART_MANIFEST.map(a=>a.id)).size,72);
 for(const a of GAME_ART_MANIFEST){assert.ok(a.requires.length);for(const t of [...a.requires,...a.excludes])assert.ok(GAME_ART_TAGS.includes(t),`${a.id}: ${t}`);if(a.status!=='ready')assert.ok(!a.src);}
 const code=readFileSync('src/game-art-ui.js','utf8');assert.doesNotMatch(code,/fetch\(|preload|new Image\(/);
});
test('requirements are ALL, exclusions ANY, future tags fail closed and unknown/planned IDs have no fallback',()=>{
 const a=fixture.find(a=>a.id==='O03'),ctx={id:'O03',placement:'organism',tags:['stage:colony','shape:film']};
 assert.match(render(ctx),/data-game-art="O03"/);assert.equal(render({...ctx,tags:['stage:colony']}),'');assert.equal(render({...ctx,tags:null}),'');assert.equal(render({...ctx,id:'unknown'}),'');
 for(const override of [{status:'planned'},{src:null},{requires:['future:wing']},{excludes:['shape:film']},{excludes:['future:wing']},{src:'javascript:alert(1)'}])assert.equal(createGameArtRenderer([{...a,...override}]).render(ctx),'');
});
test('one selected image is lazy, escaped, layout-reserved and permanently labeled conceptual/historical',()=>{
 const r=createGameArtRenderer([{...fixture[0],title:'<body>',alt:'"host"'}]);
 const html=r.render({id:'O01',placement:'organism',tags:['body:rooted'],historical:true,publishedAt:20},{caption:'<unsafe>'});
 assert.equal((html.match(/<img /g)||[]).length,1);assert.match(html,/<a class="game-art-full" href="\/test-art\/O01.webp" target="_blank" rel="noopener noreferrer"/);assert.match(html,/Open full illustration/);assert.match(html,/loading="lazy" decoding="async"/);assert.match(html,/width="1536" height="1024"/);assert.match(html,/&lt;body&gt;/);assert.match(html,/&quot;host&quot;/);assert.match(html,/Historical illustration · not a current scene/);assert.match(html,/published 0h 0m/);assert.match(html,/&lt;unsafe&gt;/);
 const wide=createGameArtRenderer([{...fixture[0],width:1600,height:900}]).render({id:'O01',placement:'organism',tags:['body:rooted']});assert.match(wide,/width="1600" height="900"/);
});
test('actual microscopic stage and geometry select distinct portraits without future anatomy',()=>{
 for(const [stage,geometry,want] of [['frozen','film',null],['cell','film','O02'],['colony','film','O03'],['colony','cluster','O04'],['habitat','branch','O05'],['tissue','branch','O06'],['emerged','film','O01']])assert.equal(id('microbial',{view:{active:true,stage,cellular:{geometry}}}),want);
 assert.equal(id('microbial',{view:{stage:'cell'}}),null);assert.equal(id('microbial',{view:{active:true,legacy:true,stage:'cell'}}),null);
});
test('ordinary environments require known surviving unoccupied place, not just a living continental remainder',()=>{
 assert.equal(id('environment',{site}),'E01');
 assert.equal(id('environment',{site:{...site,information:{current:true,status:'local'}}}),'E01');
 for(const information of [{current:false,status:'stale'},{current:false,status:'unknown'},{current:true,status:'stale'}])assert.equal(id('environment',{site:{...site,information}}),null);
 for(const change of [{discovered:false},{ruined:true},{owned:true},{population:0},{administration:'rule'}])assert.equal(id('environment',{site:{...site,...change}}),null);
 assert.equal(id('environment',{site:{...site,id:'hollow',population:0,owned:true}}),'E02');
});
test('anatomy is installed or explicitly known preview, substrate needs finished works and learned mutation is not installation',()=>{
 const s={...site,owned:true,organs:{feeder:1}};
 assert.equal(id('organ',{site:s,organId:'feeder'}),'A02');assert.equal(id('organ',{site:s,organId:'cortex'}),null);
 const selection=select('organ',{site:s,organId:'cortex',knownOrgans:[{id:'cortex'}]});assert.equal(selection.id,'A05');assert.match(render(selection),/Anatomy study · not installed tissue/);
 assert.equal(id('organ',{organId:'substrate',substrateNode:{organicKg:100}}),null);assert.equal(id('organ',{organId:'substrate',substrateNode:{energyCapacityPerSecond:1}}),'A01');
 assert.equal(id('organ',{mutation:{id:'sieve',learned:false}}),null);assert.equal(id('organ',{mutation:{id:'sieve',learned:true}}),'A10');
});
test('real mobile form and installed ocean expression matter; names and knowledge are not bodies',()=>{
 assert.equal(id('organism',{group:{name:'Crawler',count:10,capitalKg:20}}),null);
 assert.equal(id('organism',{group:{formId:'hive_crawler',count:1,capitalKg:10}}),'O07');
 assert.equal(id('organism',{node:{theaterId:'ocn_n_pacific',tissueKg:10,expressions:['marine-circulation']}}),'O10');
 assert.equal(id('organism',{node:{theaterId:'oc_australia',tissueKg:10,expressions:['marine-circulation']}}),'O11');
 assert.equal(id('organism',{node:{theaterId:'ocn_n_pacific',tissueKg:0,expressions:['marine-circulation']}}),null);
});
test('processes retain paid-work timing and material type; nothing turns empty flow into food or first form into a refit',()=>{
 assert.equal(id('process',{kind:'refit',report:{job:{kind:'form',progress:2,duration:24}}}),null);
 assert.equal(id('process',{kind:'refit',report:{form:'web',job:{kind:'form',progress:2,duration:24}}}),'P02');
 assert.equal(id('process',{kind:'refit',report:{form:'web',job:{kind:'expand',progress:2,duration:24}}}),'P03');
 assert.equal(id('process',{kind:'feeding',report:{account:{processingRate:10},source:'captured people'}}),null);
 assert.equal(id('process',{kind:'perfusion',report:{flow:{cohorts:[],deliveredKg:100}}}),null);
 assert.equal(id('process',{kind:'perfusion',report:{flow:{cohorts:[{amountKg:1}]}}}),'P04');
});
test('hidden host images never resurrect consumed, purged or abandoned people',()=>{
 for(const status of ['purged','abandoned','destroyed','emerged'])assert.equal(id('process',{kind:'hidden',body:{status,liveHosts:1}}),null);
 assert.equal(id('process',{kind:'hidden',body:{status:'concealed',liveHosts:0}}),null);
 assert.equal(id('process',{kind:'hidden',body:{status:'implanting',liveHosts:1}}),'P07');
 assert.equal(id('process',{kind:'hidden',body:{status:'concealed',liveHosts:1}}),'P08');
 assert.equal(id('process',{kind:'hidden',body:{status:'emerging',liveHosts:0,hostFate:'consumed'}}),'P09');
 assert.equal(id('process',{kind:'hidden',body:{status:'emerging',liveHosts:0,deadHosts:1}}),'P09');
 assert.equal(id('process',{kind:'hidden',body:{status:'concealed',liveHosts:2,rooted:true}}),'P10');
});
test('hunt return and final Earth require actual corresponding outcomes, not observed prey or a proposed ending',()=>{
 assert.equal(id('process',{kind:'hunt-return',hunt:{active:{status:'returning',cargo:{}}}}),null);
 assert.equal(id('process',{kind:'hunt-return',hunt:{active:{status:'returning',cargo:{mineralKg:1}}}}),'P12');
 const hunt={sorties:[{status:'returned',intercepted:true,guidanceQuality:1,cargo:{mineralKg:0}}],cargo:{mineralKg:1}};
 assert.equal(id('transition',{kind:'hunt-return',hunt}),'T03');
 assert.equal(id('transition',{kind:'ending',state:{ending:{kind:'other'}}}),null);assert.equal(id('transition',{kind:'ending',state:{ending:{kind:'planetary-organism'}}}),'T04');
});
test('human illustrations require a stored publication and native currentness; archives stay explicitly historical',()=>{
 const a=WORLD_NEWS_INDEX.find(a=>a.trigger==='discovery'&&!a.requiresInhabitedTarget&&!a.theaterIds.length&&!a.publisherTheaterIds?.length);
 assert.ok(a);const p={id:'publication-1',articleId:a.id,publishedAt:10,evidence:{trigger:'discovery',theaterId:'an_refuges',reporterTheaterId:'an_refuges',witness:'city',at:10}};
 const state={elapsed:20,sites:[site],worldNews:{publications:[p]}};
 assert.equal(id('news',{state,publication:p}),'H03');assert.equal(id('news',{state,publication:{id:'invented'}}),null);
 state.sites[0]={...site,population:0};assert.equal(id('news',{state,publication:p}),null);
 const past=select('news',{state,publication:p,archive:true});assert.equal(past.id,'H03');assert.equal(past.historical,true);assert.match(render(past),/Historical illustration/);
 const noReport={...state,worldNews:{publications:[]}};assert.equal(id('news',{state:noReport,publication:p,archive:true}),null);
 for(const [trigger,eventKind] of [['defense','human-reinforce'],['retreat','swarm-withdrawn']]){const q={...p,evidence:{...p.evidence,trigger,eventKind}};assert.equal(id('news',{state:{...state,worldNews:{publications:[q]}},publication:q,archive:true}),null);}
});
test('actual native UI integration adds at most one painting, retains measured SVG and does not mutate state',()=>{
 const s=createGame(),v=getView(s,{includePlanning:false}),before=JSON.stringify(s);assert.equal(gameArtworkFor('microbial',{view:v.microbialOrigin}),'');
 const html=microbialOriginPanel(s,v);assert.match(html,/micro-viewport/);assert.doesNotMatch(html,/<img /);assert.equal(JSON.stringify(s),before);
 const report={form:'web',job:{kind:'form',progress:2,duration:24},paused:true},snapshot=JSON.stringify(report),process=biologicalProcessAside('refit',report);assert.match(process,/bio-refit-old/);assert.ok((process.match(/<img /g)||[]).length<=1);assert.equal(JSON.stringify(report),snapshot);
 const earned=restoreGame(JSON.parse(readFileSync('tests/fixtures/early-organism/earned-hunt-v2-targeted/aftermath.json'))),ev=getView(earned),record=JSON.stringify(earned);
 gameArtworkFor('organism',{site:earned.sites.find(s=>s.id===earned.selectedSite),origin:earned.microbialOrigin});assert.equal(JSON.stringify(earned),record);assert.ok(ev);
});

import {hiddenBodiesPanel} from '../src/hidden-bodies-ui.js';
import {newsArticleArtwork} from '../src/world-news-ui.js';
import {planetarySubstratePanel} from '../src/planetary-substrate-ui.js';
import {planetaryHuntAccount} from '../src/planetary-awakening-ui.js';

test('leaf-litter feeding requires the specific already-working forest order, not an arbitrary source string',()=>{
 const node={tissueKg:10,processingRateKgPerSecond:1,health:1,fuelKg:5,commitment:'resupply',standingHarvest:{enabled:true,sourceSiteId:'forest',sourceDomainId:null,processedKg:2,limitKg:10}};
 assert.equal(id('process',{kind:'feeding',node}),'P01');
 for(const patch of [{processingRateKgPerSecond:0},{fuelKg:0},{health:0},{commitment:'hold'},{processingOrder:{requestedPeople:1}},{samplingOrder:{amountKg:1}},{frontier:{}},{standingHarvest:{...node.standingHarvest,sourceSiteId:'metropolis'}},{standingHarvest:{...node.standingHarvest,processedKg:0}},{standingHarvest:{...node.standingHarvest,enabled:false}},{standingHarvest:{...node.standingHarvest,processedKg:10}}])assert.equal(id('process',{kind:'feeding',node:{...node,...patch}}),null);
 assert.equal(id('process',{kind:'feeding',report:{sourceKind:'decayed-plant-matter',account:{processingRate:1}}}),null);
});
test('new core reader, hidden body, geological works and hunt integrations render only their selected ready painting',()=>{
 const ready=id=>GAME_ART_MANIFEST.find(a=>a.id===id)?.status==='ready';
 const body={id:'hidden-1',status:'implanting',liveHosts:1,deadHosts:0,parasiteKg:6,foodKg:8,actions:[]},view={visible:true,bodies:[body]},before=JSON.stringify(view),html=hiddenBodiesPanel(view);
 assert.equal((html.match(/data-game-art="P07"/g)||[]).length,ready('P07')?1:0);assert.equal(JSON.stringify(view),before);assert.match(html,/hidden-body-facts/);
 const n={theaterId:'eu_central',energyCapacityPerSecond:1,orders:[]},v={sources:[{theaterId:n.theaterId,name:'Central Europe'}],nodes:[n],actionsByTheater:{eu_central:[]}},physical=JSON.stringify(v),geo=planetarySubstratePanel(v,n.theaterId);
 assert.equal((geo.match(/data-game-art="A01"/g)||[]).length,ready('A01')?1:0);assert.equal(JSON.stringify(v),physical);assert.match(geo,/No rock becomes food/);
 const hunt={observed:true,target:{},active:{status:'returning',cargo:{mineralKg:2}},sorties:[],cargo:{}},h=planetaryHuntAccount(hunt);assert.equal((h.match(/data-game-art="P12"/g)||[]).length,ready('P12')?1:0);assert.match(h,/None is edible biomass/);
 const a=WORLD_NEWS_INDEX.find(a=>a.trigger==='consumption'),p={id:9,articleId:a.id,publishedAt:1,evidence:{trigger:'consumption',at:1}},state={elapsed:1000,worldNews:{publications:[p]}};
 const article=newsArticleArtwork(state,p);assert.equal((article.match(/data-game-art="H06"/g)||[]).length,ready('H06')?1:0);if(ready('H06'))assert.match(article,/Historical illustration/);
 assert.equal(newsArticleArtwork({...state,worldNews:{publications:[]}},p),'');
});
test('all 72 artwork requirements have a native-shaped selector path (metadata diagnostic, not 72 played situations)',()=>{
 const contexts=new Map(),put=(id,surface,c)=>contexts.set(id,[surface,c]);
 put('O01','organism',{site:{...site,owned:true,organs:{feeder:1}}});
 for(const [a,stage,geometry] of [['O02','cell','film'],['O03','colony','film'],['O04','colony','cluster'],['O05','colony','branch'],['O06','tissue','film']])put(a,'microbial',{view:{active:true,stage,cellular:{geometry}}});
 for(const [a,formId] of [['O07','hive_crawler'],['O08','hive_porter'],['O09','hive_interceptor']])put(a,'organism',{group:{formId,count:1,capitalKg:10}});
 put('O10','organism',{node:{theaterId:'ocn_n_pacific',tissueKg:10,expressions:['marine-circulation']}});put('O11','organism',{node:{theaterId:'eu_central',tissueKg:10}});put('O12','organism',{awakening:{integration:{enabled:true},stages:[{id:'cortex',components:[{livingKg:1}]}]}});
 for(const a of fixture.filter(a=>a.placement==='environment'))put(a.id,'environment',{site:{...site,id:a.requires[0].split(':')[1]}});
 for(const a of fixture.filter(a=>a.placement==='anatomy')){const [type,value]=a.requires[0].split(':');put(a.id,'organ',type==='organ'?(value==='substrate'?{organId:value,substrateNode:{energyCapacityPerSecond:1}}:{organId:value,site:{...site,owned:true,organs:{[value]:1}}}):type==='mutation'?{mutation:{id:value,learned:true}}:{expression:value,node:{tissueKg:1,expressions:[{id:value}]}});}
 put('P01','process',{kind:'feeding',node:{tissueKg:10,processingRateKgPerSecond:1,health:1,fuelKg:5,commitment:'resupply',standingHarvest:{enabled:true,sourceSiteId:'forest',processedKg:1,limitKg:10}}});
 for(const [a,kind] of [['P02','form'],['P03','expand']])put(a,'process',{kind:'refit',report:{form:'web',job:{kind,progress:1,duration:10}}});
 put('P04','process',{kind:'perfusion',report:{flow:{cohorts:[{amountKg:1}]}}});put('P05','process',{kind:'brood',site:{...site,owned:true,organs:{nursery:1}},report:{job:{kind:'creature',target:'hive_crawler',siteId:'city'}}});put('P06','process',{kind:'reclaim',node:{reclaimingKg:1}});
 for(const [a,body] of [['P07',{status:'implanting',liveHosts:1}],['P08',{status:'concealed',liveHosts:1}],['P09',{status:'emerging',liveHosts:0,deadHosts:1}],['P10',{status:'concealed',liveHosts:1,rooted:true}]])put(a,'process',{kind:'hidden',body});
 put('P11','process',{kind:'reconfigure',substrateNode:{energyCapacityPerSecond:1,orders:[{kind:'reconfigure',status:'working',requestedKg:2,processedKg:1}]}});put('P12','process',{kind:'hunt-return',hunt:{active:{status:'returning',cargo:{waterKg:1}}}});
 for(const a of fixture.filter(a=>a.placement==='news')){const trigger=a.requires[0].split(':')[1],article=WORLD_NEWS_INDEX.find(a=>a.trigger===trigger),p={id:1,articleId:article.id,publishedAt:0,evidence:{trigger,eventKind:trigger==='defense'?'swarm-defeated':trigger==='retreat'?'human-retreat':null}};put(a.id,'news',{state:{elapsed:1000,worldNews:{publications:[p]}},publication:p,archive:true});}
 put('T01','transition',{kind:'multicellular',state:{microbialOrigin:{stage:'emerged'}}});put('T02','transition',{kind:'planetary',node:{theaterId:'an_refuges',tissueKg:1}});put('T03','transition',{kind:'hunt-return',hunt:{sorties:[{status:'returned',intercepted:true,guidanceQuality:1}],cargo:{waterKg:1}}});put('T04','transition',{kind:'ending',state:{ending:{kind:'planetary-organism'}}});
 assert.equal(contexts.size,72);for(const [a,[surface,c]] of contexts)assert.equal(id(surface,{...c,artId:a}),a,`${a}: ${surface}`);
});

import {forcesPanel} from '../src/forces-ui.js';
import {gameActionIcon} from '../src/game-art-icons.js';
test('actual operations cards paint only owned, living native mobile forms and keep the same command payloads',()=>{
 const helpers={escape:x=>String(x??'').replaceAll('<','&lt;'),num:x=>String(x??0),icon:()=>'',actionButton:(label,action,id,reason,attrs='')=>`<button data-action="${action}" ${attrs}${reason?' disabled':''}>${gameActionIcon(action,{id})}${label}</button>`};
 const groups=['hive_crawler','hive_porter','hive_interceptor'].map((formId,i)=>({id:'g'+i,formId,name:formId,count:1,capitalTotal:10,player:true,location:{kind:'site',siteId:'hollow'},destinations:[],biomass:2,readiness:1}));
 const state={selectedSite:'hollow',sites:[{id:'hollow',owned:true,name:'Hollow',biomass:1}]},view={forces:{groups,operations:[],targets:[],objectives:[]}},draft={groupIds:[],kind:'defend',siteId:'',support:20},before=JSON.stringify(view);
 const html=forcesPanel(state,view,helpers,draft);for(const a of ['O07','O08','O09'])assert.equal((html.match(new RegExp('data-game-art="'+a+'"','g'))||[]).length,GAME_ART_MANIFEST.find(x=>x.id===a).status==='ready'?1:0);
 assert.match(html,/data-game-icon="action:migrate"/);assert.match(html,/data-game-icon="action:supply"/);assert.match(html,/data-game-icon="action:evacuate"/);assert.match(html,/data-group="g0"/);assert.equal(JSON.stringify(view),before);
 for(const button of html.matchAll(/<button[^>]*data-action="(group-move|group-supply)"[^>]*>(.*?)<\/button>/g))assert.equal((button[2].match(/data-game-icon=/g)||[]).length,1,button[1]+' has exactly the app-owned action glyph');
 const unknown=forcesPanel(state,{forces:{...view.forces,groups:[{...groups[0],player:false},{...groups[1],capitalTotal:0}]}},helpers,draft);assert.doesNotMatch(unknown,/<img /);
});
