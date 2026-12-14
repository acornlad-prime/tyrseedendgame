import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryNews} from '../src/planetary-news.js';
import {hiveCommandView,WORLD_BACKGROUND} from '../src/hive-command.js';
const state=()=>({elapsed:100,planetaryWar:{events:[],formations:[],observations:[]}});
test('hidden human economy and even human observation of us do not reveal enemy reports',()=>{
 const s=state();s.planetaryWar.events=[{at:10,theaterId:'as_south',kind:'human-production-collapsed'},{at:20,theaterId:'as_south',kind:'human-deployed',personnel:50}];s.planetaryWar.observations=[{theaterId:'as_south',observedAt:5,kind:'attack'}];const before=structuredClone(s);assert.deepEqual(planetaryNews(s),[]);assert.deepEqual(s,before);
});
test('dated observed departure is not evidence of arrival or a later unobserved departure',()=>{
 const s=state();s.planetaryWar.formations=[{id:'f',playerObservedDepartureAt:20}];s.planetaryWar.events=[{at:20,formationId:'f',theaterId:'as_south',kind:'human-evacuate',people:12},{at:25,formationId:'f',theaterId:'as_south',kind:'human-arrived'},{at:30,formationId:'f',theaterId:'as_south',kind:'human-retreat'}];const news=planetaryNews(s);assert.equal(news.length,1);assert.equal(news[0].channel,'observed-human-report');assert.match(news[0].message,/12 residents/);assert.match(news[0].message,/not received/);
});
test('own invasion consequence is explicit internal evidence, not invented human testimony',()=>{
 const s=state();s.planetaryWar.events=[{at:20,theaterId:'as_south',kind:'swarm-won',securedAreaKm2:2},{at:30,theaterId:'as_south',kind:'swarm-captured',people:8},{at:40,theaterId:'as_south',kind:'invented-secret-key'}];const news=planetaryNews(s);assert.equal(news.length,2);assert(news.every(r=>r.channel==='body-record'));assert.match(news[0].message,/People and resistance may remain/);assert.match(news[1].message,/not rescued/);assert(!JSON.stringify(news).includes('invented secret'));
});
test('background is independent authored setting, not changing organism news or current survival claims',()=>{
 for(const [title,text] of Object.values(WORLD_BACKGROUND))assert(!/organism|invasion|reinforcement|battle|feeding|swarm|front\b|evacuat/i.test(title+' '+text));
 const s={elapsed:90,selectedSite:'hollow',sites:[{id:'hollow',discovered:true,owned:true,health:1,biomass:50,reserve:40,organs:{}}],projects:[],predatoryGrowth:{bodies:[]},lifeAccount:{receipts:[]}};
 const first=hiveCommandView(s).background;s.lifeAccount.receipts=[{sourceSystem:'x',sourceId:'x',eventId:'x',siteId:'hollow',at:80,people:500,outcome:'consumed'}];s.elapsed=1e6;assert.deepEqual(hiveCommandView(s).background,first);assert.match(first.label,/independent setting vignette, not a live incident/);
});

test('community disappearance is not public before the actual missed-check-in report and receives no fabricated timestamp',()=>{
 const s={elapsed:100,selectedSite:'hollow',sites:[{id:'hollow',discovered:true,owned:true,health:1,biomass:50,reserve:40,organs:{}}],projects:[],predatoryGrowth:{bodies:[]},communityHunting:{communities:[{id:'community-1',siteId:'hollow'}],cases:[{id:'case-1',communityId:'community-1',createdAt:10,choiceAt:90,status:'report',reported:false,reportRemaining:20,missing:2}]}},v={communityHunting:{cases:[{id:'case-1',communityId:'community-1',status:'report',missing:2}]}};
 for(const remaining of [20,0]){s.communityHunting.cases[0].reportRemaining=remaining;const before=structuredClone(s),r=hiveCommandView(s,v);assert.equal(r.news.length,0);assert.equal(r.conditions.length,0);assert.deepEqual(s,before);}
 s.communityHunting.cases[0].reported=true;const r=hiveCommandView(s,v);assert.equal(r.news.length,0);assert.equal(r.conditions.length,1);assert(!Object.hasOwn(r.conditions[0],'at'));assert.equal(r.conditions[0].source,'Current community response account');assert.match(r.conditions[0].text,/2 people remain unaccounted/);
});
test('dated capture is not a present-tense custody promise after later processing or escape',()=>{
 const s=state();s.planetaryWar.events=[{at:20,theaterId:'as_south',kind:'swarm-captured',people:8}];const before=planetaryNews(s);assert.match(before[0].message,/were taken alive/);assert.match(before[0].message,/fate after capture belongs to later records/);assert.doesNotMatch(before[0].message,/You can keep|are held/);s.elapsed=200;s.planetaryWar.events.push({at:150,theaterId:'as_south',kind:'captives-escaped',people:8});assert.deepEqual(planetaryNews(s)[0],before[0]);
});

test('secured-area receipt alone never invents a broken defense, including zero-area operation success',()=>{
 const s=state();s.planetaryWar.events=[{at:10,theaterId:'ocn_southern',kind:'swarm-won',securedAreaKm2:1000},{at:20,theaterId:'as_south',kind:'swarm-won',securedAreaKm2:0}];const n=planetaryNews(s);assert.equal(n[0].title,'A bounded foothold is secured');assert.match(n[0].message,/1,000 km² was secured/);assert.match(n[0].message,/People and resistance may remain/);assert.equal(n[1].title,'The paid operation reaches its objective');assert.match(n[1].message,/no new ground was secured/);assert.doesNotMatch(n.map(r=>r.title).join(' '),/defended line|broken defense/);
});
test('recorded escape does not promise present freedom after subsequent recapture',()=>{const s=state();s.planetaryWar.events=[{at:20,theaterId:'as_south',kind:'captives-escaped',people:8}];const first=planetaryNews(s)[0];assert.match(first.message,/at this recorded moment/);assert.doesNotMatch(first.message,/outside your custody now/);s.planetaryWar.events.push({at:40,theaterId:'as_south',kind:'swarm-captured',people:8});assert.deepEqual(planetaryNews(s)[0],first);});
test('interdiction receipt does not invent a naval weapon for a land defender',()=>{const s=state();s.planetaryWar.events=[{at:20,theaterId:'as_south',kind:'feeding-interdicted',lostKg:20}];const r=planetaryNews(s)[0];assert.match(r.title,/Defenders strike/);assert.doesNotMatch(r.title,/Naval/);});


test('corridor guard news names real destroyed tissue and distinguishes a stopped from a remaining strike',()=>{
 const s={elapsed:100,planetaryWar:{events:[{kind:'corridor-strike-held',theaterId:'sa_southern',operationId:'paid-strike',linkId:'paid-route',lostKg:1200,remainingStrikeKg:0,at:99}]}};
 const r=planetaryNews(s).find(r=>r.title==='The guard takes the strike');assert(r);assert.equal(r.at,99);assert.equal(r.channel,'body-record');assert.match(r.message,/1,200 kg.*corridor guard/);assert.match(r.message,/artery was spared this blow/);
 s.planetaryWar.events[0].remainingStrikeKg=500;assert.match(planetaryNews(s)[0].message,/Part of the strike passed through/);assert.doesNotMatch(planetaryNews(s)[0].message,/artery was spared/);
});
