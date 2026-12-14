import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createGame,restoreGame} from '../src/engine.js';
import {EARTH_CENSUS_PROFILE,EARTH_LEGACY_CENSUS_PROFILE,earthSiteForState} from '../src/earth-setting.js';
import {livingEarthStoryView} from '../src/living-earth-story.js';
import {livingEarthStoryPanel,livingEarthStoryMoment} from '../src/living-earth-story-ui.js';
import {LIVING_EARTH_STORY_SCENES} from '../src/living-earth-story-content.js';
import {earthObserversRecordCorrespondence,earthObserversView} from '../src/earth-observers.js';
import {earthPressureStoryView} from '../src/earth-pressure-story.js';
import {coexistenceLivesView} from '../src/coexistence-lives.js';
import {COEXISTENCE_LIVES_SCENES} from '../src/coexistence-lives-content.js';
import {humanCoalitionsTick,humanCoalitionsView} from '../src/human-coalitions.js';
import {humanCoalitionsPanel} from '../src/human-coalitions-ui.js';
import {hungerDomainsView} from '../src/hunger-domains.js';
import {hungerDomainsPanel} from '../src/hunger-domains-ui.js';
import {knowledgeDomainsPanel} from '../src/knowledge-life-ui.js';
const at=(s,id)=>s.sites.find(t=>t.id===id);
const earned=()=>restoreGame(JSON.parse(gunzipSync(Buffer.from(readFileSync(new URL('./fixtures/earned-v029-revoked-body-access.json.gz.b64',import.meta.url),'utf8'),'base64'))));
// Display probes prepare only the context required by their named assertion.
// They are not campaign playthroughs or claims of earned native outcomes.
function prepared(profile){
 const s=createGame('hollow',{earthCensusProfile:profile});s.campaign.act=4;s.event=null;s.flags.encounter=true;s.discoveries.push('language');s.microbialOrigin.stage='emerged';
 for(const t of s.sites)if(t.act<5)t.discovered=true;
 return s;
}
test('genuine legacy correspondence keeps its saved regional footprint names and every historical row',()=>{
 const s=earned(),before=structuredClone(s),v=livingEarthStoryView(s);
 assert.equal(s.earthCensusProfile,EARTH_LEGACY_CENSUS_PROFILE);
 for(const r of v.arrivals)assert.equal(r.siteName,at(s,r.siteId).name,r.siteId);
 assert.equal(v.arrivals.find(r=>r.siteId==='coast').siteName,'Magellan port network');
 assert.equal(v.arrivals.find(r=>r.siteId==='foundry').siteName,'Rhine–Ruhr industrial corridor');
 const html=livingEarthStoryPanel(s,{livingEarthStory:v});
 assert.match(html,/Magellan port network/);assert.doesNotMatch(html,/Magallanes, Chile|Ruhr industrial region/);
 const observer=earthObserversView(s).people.find(p=>p.name==='Lukas Adler');
 assert.match(observer.summary,/Rhine–Ruhr industrial corridor/);
 for(const c of earthPressureStoryView(s).campaigns)assert.equal(c.siteName,at(s,c.siteId).name);
 assert.deepEqual(s,before,'all saved choices, outcomes, witnesses, populations and receipts are untouched');
});
for(const profile of [EARTH_CENSUS_PROFILE,EARTH_LEGACY_CENSUS_PROFILE])test(`${profile}: current and dated presentation use the same geographic profile`,()=>{
 const s=prepared(profile),siteId='coast';
 s.livingEarthStory.arrivals.push({sceneId:'le-patagonia-01',siteId,arrivedAt:0,readAt:null,proofRefs:[]});
 s.earthObservers.records.push({id:'service-water',time:0,siteId,evidenceId:'display-probe',amount:5,relatedName:''});
 const d=COEXISTENCE_LIVES_SCENES.find(d=>d.role==='dockworkers');
 s.coexistenceLives.records.push({sceneId:d.id,role:d.role,siteId,at:0,choiceId:d.choices[0].id,stance:'cooperative',observations:[{at:0,status:'waiting'}]});
 const before=structuredClone(s),expected=earthSiteForState(s,siteId).name;
 assert.equal(livingEarthStoryView(s).arrivals[0].siteName,expected);
 assert.ok(earthObserversView(s).records[0].body.includes(expected));
 assert.equal(earthPressureStoryView(s).campaigns.find(c=>c.siteId===siteId).siteName,expected);
 const old=coexistenceLivesView(s,{nativeTargetVisible:()=>false});
 assert.equal(old.history[0].siteName,expected);assert.equal(old.sites[0].siteName,expected);
 assert.deepEqual(s,before);
});
for(const profile of [EARTH_CENSUS_PROFILE,EARTH_LEGACY_CENSUS_PROFILE])test(`${profile}: coalition authority labels do not narrow or enlarge the actual mandate`,()=>{
 const s=prepared(profile);for(const f of Object.values(s.campaign.factions))f.biomass=1000;
 s.elapsed=1;s.humanAgendas.evidence.push({id:`human-${++s.humanAgendas.serial}`,actorId:'directorate',siteId:'plateau',witnessId:'plateau',kind:'ecological',people:0,amount:.1,occurredAt:1,observedAt:1,source:{system:'life',id:'review-warning',event:'ecological'}});
 s.elapsed=31;humanCoalitionsTick(s,{},30);s.selectedSite='plateau';
 const before=structuredClone(s),v=humanCoalitionsView(s),c=v.coalitions.find(c=>c.siteId==='plateau'),expected=earthSiteForState(s,'plateau');
 assert.ok(c);assert.equal(c.siteName,expected.name);
 assert.deepEqual(c.authorities.find(a=>a.siteId==='plateau'),{siteId:'plateau',siteName:expected.name,jurisdiction:expected.jurisdiction,authority:expected.localAuthority});
 const html=humanCoalitionsPanel(s,{humanCoalitions:v});assert.ok(html.includes(expected.name));assert.ok(html.includes(expected.localAuthority));
 assert.deepEqual(s,before);
});
test('Pacific arrival narration preserves the already inhabited fresh region and the actual landing proof requirement',()=>{
 const s=prepared(EARTH_CENSUS_PROFILE),d=LIVING_EARTH_STORY_SCENES.find(d=>d.id==='le-pacific-01');
 assert.equal(at(s,'archipelago').population,3500000);
 assert.ok(earthObserversRecordCorrespondence(s,'ayu-pranoto',{system:'story',id:d.id,siteId:'archipelago'}));
 s.livingEarthStory.pending={sceneId:d.id,openedAt:0};
 const before=structuredClone(s),v=livingEarthStoryView(s),html=livingEarthStoryMoment(s,{livingEarthStory:v});
 assert.match(html,/Southeast Sulawesi/);assert.match(html,/register describes this landing only/);
 assert.match(html,/everyone who already lives along these coasts/);
 assert.doesNotMatch(html,/previously evacuated|marked this shore as an evacuated utility parcel/);
 assert.deepEqual(d.nativeTrigger.all,['contact','passage-arrival','people-arrival','inhabited']);
 assert.deepEqual(s,before);
});
test('domain death receipts and full or partial controls cannot imply surviving incorporation',()=>{
 const s=earned(),v={hungerDomains:hungerDomainsView(s),presentation:{partial:true,mapSites:s.sites.filter(t=>t.owned).map(t=>({id:t.id,information:{current:true,status:'direct'}}))}},before=structuredClone([s,v]);
 assert.ok(v.hungerDomains.jobs.some(j=>j.residentsLost>0));
 const full=hungerDomainsPanel(s,v),partial=knowledgeDomainsPanel(s,v);
 assert.match(full,/2 residents killed/);assert.match(full,/These deaths do not create living incorporated residents/);
 assert.match(partial,/kill inhabitants/);assert.doesNotMatch(full+partial,/kill or assimilate|lost or assimilated/);
 assert.deepEqual([s,v],before);
});

// These fixtures exercise the public story commands; they are prepared states,
// not replacements for the independently journalled cooperative playthrough.
for(const mode of ['adopted','pending','legacy'])test(`${mode} Cultivation can be acknowledged without payment or a fabricated service`,async()=>{
 const {act}=await import('../src/engine.js');
 const {lifeStoryAction,lifeStoryView,restoreLifeStory}=await import('../src/life-story.js');
 const s=prepared(EARTH_CENSUS_PROFILE),api={command:act};if(mode!=='pending'){s.hungerSovereignty.strategy='cultivation';s.hungerSovereignty.strategyOrigin=mode==='legacy'?'legacy':'paid';}else s.hungerSovereignty.pending={kind:'strategy',to:'cultivation',progress:49,duration:60};
 assert.ok(lifeStoryAction(s,'life-story-open',{id:'contact'},api).ok);
 assert.ok(lifeStoryAction(s,'life-story-choice',{id:'contact-introduction:remember'},api).ok);
 s.elapsed+=91;assert.ok(lifeStoryAction(s,'life-story-open',{id:'contact'},api).ok);
 const before=structuredClone(s),v=lifeStoryView(s,api),c=v.pending.choices.find(c=>c.id==='contact-commitment:cultivate');
 assert.equal(c.disabledReason,'');assert.equal(c.command,null);assert.match(c.label,/existing Cultivation/);assert.deepEqual(s,before,'preview is pure');
 assert.ok(lifeStoryAction(s,'life-story-choice',{id:c.id},api).ok);
 assert.equal(s.stats.spent,before.stats.spent);assert.deepEqual(s.sites,before.sites);assert.deepEqual(s.hungerSovereignty,before.hungerSovereignty);
 assert.deepEqual(s.hungerServices,before.hungerServices);assert.equal(s.lifeStory.records.at(-1).paid,0);assert.equal(s.lifeStory.records.at(-1).command,null);
 assert.deepEqual(restoreLifeStory(structuredClone(s.lifeStory),s),s.lifeStory);
 s.hungerSovereignty.strategy='conversion';assert.match(lifeStoryView(s,api).records[0].outcome,/already in your feeding record/);
});
test('a recorded legacy feeding choice retains its command and wording after later Cultivation adoption',async()=>{
 const {act}=await import('../src/engine.js');const {lifeStoryAction,lifeStoryView,restoreLifeStory}=await import('../src/life-story.js');
 const s=prepared(EARTH_CENSUS_PROFILE),api={command:act};
 assert.ok(lifeStoryAction(s,'life-story-open',{id:'contact'},api).ok);assert.ok(lifeStoryAction(s,'life-story-choice',{id:'contact-introduction:remember'},api).ok);
 s.elapsed+=91;s.hungerSovereignty.strategy='cultivation';assert.ok(lifeStoryAction(s,'life-story-open',{id:'contact'},api).ok);assert.ok(lifeStoryAction(s,'life-story-choice',{id:'contact-commitment:cultivate'},api).ok);
 // Prepare the legacy instant-policy row exactly as old saves recorded it.
 s.lifeStory.records.at(-1).command='policy-feed';s.lifeStory.threads.find(t=>t.id==='contact').receipt={action:'policy-feed',paid:0,family:'instant',id:null,siteId:'hollow',target:'cultivate',initialCount:0,startedAt:s.elapsed};
 const record=structuredClone(s.lifeStory.records.at(-1));
 assert.equal(record.command,'policy-feed');assert.match(lifeStoryView(s,api).records[0].choice,/Leave the living soil/);assert.deepEqual(s.lifeStory.records.at(-1),record);
 assert.deepEqual(restoreLifeStory(structuredClone(s.lifeStory),s),s.lifeStory);
});

// A bounded continuation of an earned save, not a new full-route playthrough.
// Every policy debit and work completion below uses the public engine gateway.
for(const spec of [
 {arc:'contact',scene:'contact-commitment',choice:'cultivate',kind:'strategy',to:'cultivation',cost:90,duration:60},
 {arc:'leader',scene:'leader-commitment',choice:'negotiated',kind:'government',to:'partnership',cost:130,duration:100},
])test(`public ${spec.kind} story choice funds, waits for and restores its exact native transition`,async()=>{
 const {act,step}=await import('../src/engine.js');const {lifeStoryView}=await import('../src/life-story.js');
 const s=earned(),api={command:act},command=(action,payload)=>{const r=act(s,action,payload);assert.ok(r.ok,r.message);return r;};
 const advance=seconds=>{if(s.paused)command('pause',{});const until=s.elapsed+seconds;while(s.elapsed<until){const before=s.elapsed;step(s,1);assert.ok(s.elapsed>before,`unexpected decision at ${s.elapsed}: ${s.event?.id||s.lifeStory.pending?.id}`);}};
 command('life-story-open',{id:spec.arc});command('life-story-choice',{id:`${spec.arc}-introduction:remember`});advance(91);
 command('life-story-open',{id:spec.arc});const before=structuredClone(s),offer=lifeStoryView(s,api).pending.choices.find(c=>c.id===`${spec.scene}:${spec.choice}`);
 assert.equal(offer.disabledReason,'');assert.equal(offer.command,`life-hunger-policy-${spec.kind}`);assert.match(offer.description,new RegExp(`${spec.cost} biomass`));assert.match(offer.description,/remains in force until completion/);assert.deepEqual(s,before);
 const result=command('life-story-choice',{id:offer.id}),job=s.hungerSovereignty.pending,t=s.lifeStory.threads.find(t=>t.id===spec.arc);
 assert.match(result.message,/funded, not completed/);assert.equal(job.kind,spec.kind);assert.equal(job.to,spec.to);assert.equal(job.progress,0);
 assert.equal(at(s,job.sourceId).biomass,at(before,job.sourceId).biomass-spec.cost);assert.equal(s.stats.spent,before.stats.spent+spec.cost);assert.equal(s.hungerSovereignty[spec.kind],before.hungerSovereignty[spec.kind]);
 assert.deepEqual(s.hungerServices,before.hungerServices);assert.equal(t.receipt.family,'policy');assert.equal(t.receipt.id,`policy-${job.id}`);assert.equal(t.receipt.siteId,job.sourceId);
 assert.equal(lifeStoryView(s,api).threads.find(t=>t.id===spec.arc).receipt.status,'waiting');assert.deepEqual(restoreGame(structuredClone(s)).lifeStory,s.lifeStory);
 for(const mutate of [r=>r.family='instant',r=>r.id='policy-999999',r=>r.siteId='quarry',r=>r.target=spec.kind==='strategy'?'parasitism':'dominion',r=>r.paid=0,r=>r.startedAt-=1]){
  const forged=structuredClone(s);mutate(forged.lifeStory.threads.find(t=>t.id===spec.arc).receipt);assert.throws(()=>restoreGame(forged));
 }
 const cancelled=structuredClone(s),cancel=act(cancelled,'life-hunger-policy-cancel',{});assert.ok(cancel.ok,cancel.message);
 assert.equal(lifeStoryView(cancelled,api).threads.find(t=>t.id===spec.arc).receipt.status,'failed');assert.deepEqual(restoreGame(structuredClone(cancelled)).lifeStory,cancelled.lifeStory);
 const expectedId=job.id;advance(spec.duration);
 assert.equal(s.hungerSovereignty.pending,null);assert.equal(s.hungerSovereignty[spec.kind],spec.to);assert.equal(s.hungerSovereignty.history.at(-1).id,expectedId);assert.equal(s.hungerSovereignty.history.at(-1).outcome,'completed');
 assert.equal(lifeStoryView(s,api).threads.find(t=>t.id===spec.arc).receipt.status,'completed');assert.match(lifeStoryView(s,api).records[0].choice,/Fund a transition/);
 assert.deepEqual(restoreGame(structuredClone(s)).lifeStory,s.lifeStory);
});

test('every advertised policy alternative routes to a named paid native policy; historical generic labels remain historical',async()=>{
 const {LIFE_STORY_SCENES}=await import('../src/life-story-content.js');
 const s=prepared(EARTH_CENSUS_PROFILE),scene=id=>LIFE_STORY_SCENES.find(x=>x.id===id),ctx={siteId:'hollow',actorId:'daughter-1'};
 for(const [sceneId,choiceId,action,target] of [
  ['contact-commitment','cultivate','strategy','cultivation'],['contact-commitment','parasitism','strategy','parasitism'],['contact-commitment','migratory','strategy','migratory'],
  ['leader-commitment','negotiated','government','partnership'],['leader-commitment','tribute','government','dominion'],['daughter-introduction','commonwealth','government','commonwealth'],
 ]){
  const c=scene(sceneId).choices(s,ctx).find(c=>c.id===choiceId);assert.deepEqual(c.command,{action:`life-hunger-policy-${action}`,payload:{id:target,sourceId:'hollow'}});assert.match(c.outcome,/funded, not completed/);
 }
 assert.ok(!scene('contact-commitment').choices(s,ctx).some(c=>c.id==='mixed'));
 for(const [id,command]of [['contact-commitment','policy-feed'],['leader-commitment','policy-authority'],['daughter-introduction','policy-mind']])assert.ok(scene(id).choices(s,{...ctx,historical:true,recordedCommand:command}).some(c=>c.command?.action===command));
});

for(const profile of [EARTH_CENSUS_PROFILE,EARTH_LEGACY_CENSUS_PROFILE])test(`${profile}: story regional and sponsorship descriptions use the exact native quote`,async()=>{
 const {LIFE_STORY_SCENES}=await import('../src/life-story-content.js');const {regionalDevelopmentView}=await import('../src/regional-development.js');const {institutionsActionQuote}=await import('../src/institutions.js');
 const s=prepared(profile),before=structuredClone(s),num=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:3});
 for(const [id,siteId]of [['granary-response','granary'],['saltfront-response','saltfront'],['meridian-response','meridian'],['works-recovery-response','metropolis'],['leader-reversal','metropolis'],['civic-cooperation-response','metropolis']]){
  const sc=LIFE_STORY_SCENES.find(d=>d.id===id);assert.ok(sc,id);
  for(const c of sc.choices(s,{siteId,partnerId:'cities'})){
   if(c.command?.action==='regional-development-start'){
    const p=c.command.payload,q=regionalDevelopmentView({...s,selectedSite:p.siteId}).options.find(q=>q.id===p.id);
    assert.match(c.description,new RegExp(`${num(q.playerCost)} local player biomass and ${num(q.partnerCost)} civic biomass`));assert.match(c.description,new RegExp(`${num(q.duration)} seconds of supplied work`));assert.ok(c.description.includes(`${num(q.serviceEnergy)} local energy and ${num(q.upkeep)} civic biomass per second`));
   }else if(c.command?.action==='institution-sponsor'){
    const q=institutionsActionQuote(s,c.command.action,c.command.payload);assert.ok(c.description.includes(`${num(q.playerCost)} local player biomass`));assert.ok(c.description.includes(`${num(q.institutionCost)} biomass share (${num(q.totalCost)} total)`));
   }
  }
 }
 const canals=LIFE_STORY_SCENES.find(d=>d.id==='granary-response').choices(s,{}).find(c=>c.id==='granary_canals');
 assert.match(canals.description,profile===EARTH_CENSUS_PROFILE?/3,060 local player biomass and 2,040 civic biomass/:/180 local player biomass and 120 civic biomass/);
 assert.deepEqual(s,before,'all quote-driven prose is non-mutating');
});

// Prepared native context for adapter invariants. The separate Dominion journal
// supplies the genuine full-save reproduction at 14,915.25 seconds.
test('healthy Tithe correspondence acknowledges its paid mode once without advancing native obligations',async()=>{
 const {livingEarthStoryTick,livingEarthStoryAction,livingEarthStoryChoiceQuote,restoreLivingEarthStory}=await import('../src/living-earth-story.js');
 const {LIVING_EARTH_LIFE_SCENES}=await import('../src/living-earth-life-content.js');
 const s=prepared(EARTH_CENSUS_PROFILE),id='le-path-parasitism-dominion-1',d=LIVING_EARTH_LIFE_SCENES.find(d=>d.id===id),c=d.choices.find(c=>c.id==='larder');
 s.elapsed=2000;s.selectedSite='coast';Object.assign(at(s,'coast'),{owned:true,health:1});
 Object.assign(s.hungerSovereignty,{strategy:'parasitism',government:'dominion',pairingPaid:25,pairing:{id:'parasitism-dominion',choice:'protected-larder',sourceId:'city',paid:25,changedAt:100}});
 s.hungerSovereignty.tributes.coast={siteId:'coast',paid:20,arrears:0};
 s.hungerPaths.journeys=[{id:'path-1',pairId:'parasitism-dominion',siteId:'coast',bound:{owner:null,civicId:'cities',memberId:null},fulfilledAt:1000,status:'fulfilled',history:[],receipt:{system:'quota',id:'coast',siteId:'coast',cost:30,startedAt:500}}];
 const api={command:()=>assert.fail('Acknowledgement must not dispatch a native command'),authorityReason:()=>'',livingEarthStoryGuards:true},beforeQuote=structuredClone(s),q=livingEarthStoryChoiceQuote(s,d,c,api);
 assert.equal(q.bound,true);assert.equal(q.reason,'');assert.equal(q.action,null);assert.equal(q.cost,0);assert.match(q.label,/already paid/);assert.deepEqual(s,beforeQuote);
 for(const change of [x=>x.hungerSovereignty.pairing.choice='hungry-court',x=>x.hungerSovereignty.government='unified',x=>x.hungerSovereignty.pairing.paid=0,x=>x.hungerSovereignty.pairingPaid=0,x=>x.hungerPaths.journeys[0].fulfilledAt=null]){
  const negative=structuredClone(s);change(negative);assert.notEqual(livingEarthStoryChoiceQuote(negative,d,c,api).family,'pairing-acknowledgement');
 }
 livingEarthStoryTick(s,{},1,api);assert.ok(s.livingEarthStory.arrivals.some(a=>a.sceneId===id));
 assert.ok(livingEarthStoryAction(s,'living-earth-story-open',{id},api).ok);
 const before=structuredClone(s),offer=livingEarthStoryView(s,api).pending.choices.find(c=>c.id==='larder');
 assert.equal(offer.disabledReason,'');assert.match(offer.description,/future duties remain unchanged/);
 assert.ok(livingEarthStoryAction(s,'living-earth-story-choice',{id:'larder'},api).ok);
 assert.deepEqual(s.hungerSovereignty,before.hungerSovereignty);assert.deepEqual(s.hungerPaths,before.hungerPaths);assert.deepEqual(s.sites,before.sites);assert.deepEqual(s.stats,before.stats);assert.deepEqual(s.livingEarthStory.promises,before.livingEarthStory.promises);
 const r=s.livingEarthStory.records.at(-1);assert.equal(r.receipt.paid,0);assert.equal(r.receipt.family,'pairing-acknowledgement');assert.equal(r.observations.at(-1).status,'fulfilled');
 assert.deepEqual(restoreLivingEarthStory(structuredClone(s.livingEarthStory),s),s.livingEarthStory);
 const once=structuredClone(s);assert.equal(livingEarthStoryAction(s,'living-earth-story-choice',{id:'larder'},api).ok,false);assert.deepEqual(s,once);
 for(const mutate of [e=>e.paid=25,e=>e.target=50,e=>e.nativeChangedAt=101,e=>e.nativeSourceId='coast',e=>e.kind='hungry-court']){
  const forged=structuredClone(s.livingEarthStory);mutate(forged.records.at(-1).receipt);assert.throws(()=>restoreLivingEarthStory(forged,s));
 }
 s.elapsed+=30;livingEarthStoryTick(s,{},1,api);assert.ok(!s.livingEarthStory.arrivals.some(a=>a.sceneId==='le-path-parasitism-dominion-2'),'acknowledgement alone supplies no new tribute progress');
 // An independently recorded later paid mode must not relabel the old answer.
 s.hungerSovereignty.pairingPaid=50;s.hungerSovereignty.pairing={...s.hungerSovereignty.pairing,choice:'hungry-court',changedAt:s.elapsed};
 assert.match(livingEarthStoryView(s,api).records.find(r=>r.id===id).choice,/already paid protected-larder/);assert.deepEqual(restoreLivingEarthStory(structuredClone(s.livingEarthStory),s),s.livingEarthStory);
 s.elapsed+=30;s.hungerSovereignty.tributes.coast.paid+=20;livingEarthStoryTick(s,{},1,api);
 assert.ok(s.livingEarthStory.arrivals.some(a=>a.sceneId==='le-path-parasitism-dominion-2'),'only additional native tribute evidence unlocks the successor');
});
