import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act } from '../src/engine.js';
import { newDaughter, createAccessAgreement } from '../src/governance.js';
import { regionalDevelopmentTick, regionalDevelopmentEffects } from '../src/regional-development.js';
import { anatomy } from './helpers/mobility-fixture.js';
import { createLifeStory, lifeStoryAction, lifeStoryTick, lifeStoryView, restoreLifeStory, LIFE_STORY_THREADS, LIFE_STORY_SCENES, LIFE_STORY_SUPPORTS, lifeStoryEpilogue } from '../src/life-story.js';
import { lifeStoryPanel, lifeStoryMoment } from '../src/life-story-ui.js';
const at=(s,id)=>s.sites.find(x=>x.id===id);
const api={command:act,home:s=>at(s,'hollow'),note:()=>{}};
const thread=(s,id)=>s.lifeStory.threads.find(x=>x.id===id);
function ready(){const s=createGame();s.lifeStory=createLifeStory(s);s.campaign.act=4;s.campaign.city.status='aided';s.flags.encounter=true;s.discoveries.push('language','rooting','symbiosis','continental','defense');s.elapsed=1000;s.story.nextAt=1e9;for(const site of s.sites)if(site.act!==5)site.discovered=true;for(const id of ['hollow','granary','saltfront','meridian','metropolis','caldera','marsh','quarry']){Object.assign(at(s,id),{owned:true,biomass:3000});anatomy(s,id,{heart:1,cortex:1,collector:2});}for(const [id,b] of Object.entries(s.campaign.factions)){b.relation=60;b.biomass=3000;createAccessAgreement(s,id);}act(s,'speed',{value:1});return s;}
function open(s,id){const r=lifeStoryAction(s,'life-story-open',{id},api);assert.equal(r.ok,true,r.message);return lifeStoryView(s,api).pending;}
function choose(s,id){const p=lifeStoryView(s,api).pending,c=p.choices.find(x=>x.id.endsWith(`:${id}`));assert.ok(c,`${id} in ${p.id}`);const r=lifeStoryAction(s,'life-story-choice',{id:c.id},api);assert.equal(r.ok,true,r.message);return r;}
function later(s,seconds=91){s.elapsed+=seconds;}
function finishRegional(s,p){s.elapsed+=p.duration;regionalDevelopmentTick(s,{regionalDevelopmentRates:{[p.id]:{rate:1,reason:''}},siteRates:Object.fromEntries(s.sites.filter(x=>x.owned).map(x=>[x.id,{service:1,gather:0}]))},p.duration);}
const roundtrip=s=>assert.deepEqual(restoreLifeStory(structuredClone(s.lifeStory),s),s.lifeStory);

test('the corpus has six four-encounter arcs and twelve three-stage situations, each ID counted once',()=>{
 assert.equal(LIFE_STORY_THREADS.filter(t=>t.category==='relationship').length,6);
 for(const t of LIFE_STORY_THREADS.filter(t=>t.category==='relationship'))assert.equal(t.scenes.length,4);
 for(const category of ['infrastructure','political','cooperative','recovery'])assert.equal(LIFE_STORY_THREADS.filter(t=>t.category===category).length,3);
 assert.equal(LIFE_STORY_SCENES.length,60);assert.equal(new Set(LIFE_STORY_SCENES.map(x=>x.id)).size,60);
 for(const value of Object.values(LIFE_STORY_SUPPORTS))assert.equal(value.threads.length,2);
});

test('a first human encounter pays the actual civic bank once and retains the real source',()=>{
 const s=ready(),h=at(s,'hollow'),b=s.campaign.factions.cities,before=h.biomass,received=b.biomass,p=open(s,'contact');assert.match(p.body,/Ilya/);
 choose(s,'gift');assert.equal(h.biomass,before-60);assert.equal(b.biomass,received+60);assert.equal(s.lifeStory.records[0].paid,60);assert.equal(s.lifeStory.records[0].command,'diplomatic-gift');
 assert.equal(lifeStoryAction(s,'life-story-choice',{id:'contact-introduction:gift'},api).ok,false);assert.equal(b.biomass,received+60);roundtrip(s);
});

test('failed payments leave the open encounter and payment history untouched; previews are pure',()=>{
 const s=ready();at(s,'hollow').biomass=0;open(s,'contact');const before=structuredClone(s),v=lifeStoryView(s,api);assert.ok(v.pending.choices.find(x=>x.id.endsWith(':gift')).disabledReason);assert.deepEqual(s,before);
 assert.equal(lifeStoryAction(s,'life-story-choice',{id:'contact-introduction:gift'},api).ok,false);assert.equal(s.lifeStory.records.length,0);assert.equal(s.lifeStory.pending.id,'life-story-contact-introduction');
});

test('defer is reversible, creates no encounter, and prevents immediate automatic reopening',()=>{
 const s=ready();open(s,'contact');const money=s.stats.spent;
 assert.equal(lifeStoryAction(s,'life-story-defer',{},api).ok,true);assert.equal(s.lifeStory.records.length,0);assert.equal(s.stats.spent,money);assert.equal(s.lifeStory.pending,null);
 lifeStoryTick(s,{},.25,api);assert.equal(s.lifeStory.pending,null);assert.ok(thread(s,'contact').nextAt>=s.elapsed+180);
 later(s,181);open(s,'contact');roundtrip(s);
});

test('all four human encounters are substantive, policy-bearing and callback-aware; Ilya is never resurrected',()=>{
 const s=ready();s.flags.visitorLost=true;open(s,'contact');choose(s,'gift');later(s);open(s,'contact');choose(s,'cultivate');assert.equal(s.campaign.policies.feed,'cultivate');later(s);open(s,'contact');choose(s,'public');assert.equal(s.actors.directorate.awareness,true);assert.ok(s.exposure>=55);
 s.flags.visitorLost=true;later(s);const p=open(s,'contact');assert.match(p.body,/Sora/);assert.match(p.body,/She had a life outside/);assert.doesNotMatch(p.body,/60 biomass/);assert.equal(s.lifeStory.records[0].paid,60);choose(s,'remember');assert.equal(thread(s,'contact').status,'complete');assert.equal(s.lifeStory.records.length,4);roundtrip(s);
});

test('daughter arcs bind first and second stable identities, and competing allocation changes only the named owner',()=>{
 const s=ready();for(const [i,id]of ['marsh','quarry'].entries())s.campaign.daughters.push(newDaughter(s,`daughter-${i+1}`,at(s,id)));
 open(s,'first-daughter');assert.equal(thread(s,'first-daughter').actorId,'daughter-1');choose(s,'remember');
 open(s,'second-daughter');assert.equal(thread(s,'second-daughter').actorId,'daughter-2');choose(s,'remember');later(s);open(s,'second-daughter');const a=at(s,'marsh').biomass,b=at(s,'quarry').biomass;choose(s,'other');assert.equal(at(s,'marsh').biomass,a+100);assert.equal(at(s,'quarry').biomass,b);roundtrip(s);
});

test('a daughter lost while a question is open receives an archive exit, never a resurrected dialogue',()=>{
 const s=ready();s.campaign.daughters.push(newDaughter(s,'daughter-1',at(s,'marsh')));open(s,'first-daughter');s.campaign.daughters[0].status='lost';s.campaign.daughters[0].holdings=[];at(s,'marsh').owned=false;
 const before=structuredClone(s.sites),v=lifeStoryView(s,api);assert.match(v.pending.body,/no longer has a living/);assert.equal(v.pending.choices.length,1);choose(s,'archive');assert.deepEqual(s.sites,before);assert.equal(thread(s,'first-daughter').status,'closed');roundtrip(s);
});

test('a destroyed civic community is represented by its archive, not a new speech by Mara',()=>{
 const s=ready();s.campaign.city.status='consumed';at(s,'metropolis').population=0;
 const p=open(s,'leader');assert.match(p.body,/surviving archive/);assert.match(p.body,/Mara sends no new reply/);assert.ok(!p.body.includes('places an umbrella beside'));choose(s,'remember');roundtrip(s);
});

test('the Granary crisis has alternative paid plans and waits for an actual changed service before its callback',()=>{
 const s=ready(),site=at(s,'granary'),bank=s.campaign.factions.cities,a=site.biomass,b=bank.biomass,food=regionalDevelopmentEffects(s,site).food;
 open(s,'granary');choose(s,'alternative');later(s);let p=open(s,'granary');assert.equal(p.choices.length,2);assert.match(p.body,/another arrangement/);choose(s,'granary_canals');
 assert.equal(site.biomass,a-180);assert.equal(bank.biomass,b-120);assert.equal(regionalDevelopmentEffects(s,site).food,food);const job=s.regionalDevelopment.projects.at(-1);assert.equal(thread(s,'granary').receipt.id,job.id);
 later(s);assert.equal(lifeStoryAction(s,'life-story-open',{id:'granary'},api).ok,false);assert.match(lifeStoryView(s,api).threads.find(t=>t.id==='granary').reason,/construction|building/);roundtrip(s);
 finishRegional(s,job);assert.equal(job.status,'active');assert.ok(regionalDevelopmentEffects(s,site).food>food);p=open(s,'granary');assert.match(p.receipt.summary,/actually committed/);assert.match(p.receipt.summary,/is active/);choose(s,'remember');assert.equal(s.lifeStory.scars.length,1);assert.equal(s.lifeStory.scars[0].result,'changed');assert.equal(s.lifeStory.scars[0].paid,180);roundtrip(s);
});

test('the Granary alternative builds soil commons, preserving its distinct cost and branch history',()=>{
 const s=ready(),a=at(s,'granary').biomass;open(s,'granary');choose(s,'alternative');later(s);open(s,'granary');choose(s,'granary_commons');assert.equal(at(s,'granary').biomass,a-240);assert.equal(s.regionalDevelopment.projects.at(-1).kind,'granary_commons');assert.equal(thread(s,'granary').branch,'alternative');roundtrip(s);
});

test('political independence changes inherited rights, not just a narrative relation score',()=>{
 const s=ready(),d=newDaughter(s,'daughter-1',at(s,'marsh'));s.campaign.daughters.push(d);open(s,'daughter-dispute');choose(s,'alternative');later(s);open(s,'daughter-dispute');choose(s,'independence');assert.equal(d.status,'independent');later(s);open(s,'daughter-dispute');choose(s,'remember');assert.equal(s.lifeStory.scars[0].result,'changed');roundtrip(s);
});

test('agreement recovery requires an actual breach and supports paid resumption or real termination',()=>{
 for(const response of ['compensate','terminate']){
  const s=ready(),a=s.governance.agreements.find(x=>x.kind==='access'&&x.participants.includes('cities'));assert.equal(lifeStoryAction(s,'life-story-open',{id:'agreement-recovery'},api).ok,false);
  a.status='breached';a.breach='Its named support stopped.';s.campaign.factions.cities.treaty=false;const before=at(s,'hollow').biomass;
  open(s,'agreement-recovery');choose(s,'local');later(s);open(s,'agreement-recovery');choose(s,response);
  assert.equal(a.status,response==='compensate'?'active':'terminated');assert.equal(at(s,'hollow').biomass,before-(response==='compensate'?a.terms.compensation:0));
  later(s);const v=open(s,'agreement-recovery');assert.match(v.body,/keeps its breach history/);choose(s,'remember');assert.equal(s.lifeStory.scars[0].evidenceId,a.id);roundtrip(s);
 }
});

test('actual tissue damage gates recovery; buying an organ never fabricates healing or undoes a loss',()=>{
 const s=ready();assert.equal(lifeStoryAction(s,'life-story-open',{id:'body-recovery'},api).ok,false);const h=at(s,'hollow');h.health=.6;
 open(s,'body-recovery');choose(s,'local');later(s);open(s,'body-recovery');choose(s,'collector');const receipt=thread(s,'body-recovery').receipt;assert.equal(h.health,.6);assert.equal(receipt.action,'build');
 s.projects=s.projects.filter(p=>p.id!==receipt.id);h.organs.collector++;later(s);assert.equal(lifeStoryAction(s,'life-story-open',{id:'body-recovery'},api).ok,false,'completed anatomy without actual healing is insufficient');
 h.health=.65;const p=open(s,'body-recovery');assert.match(p.receipt.summary,/current health is 65%/);choose(s,'remember');assert.equal(s.lifeStory.scars[0].baseline.health,.6);roundtrip(s);
});

test('a failed paid recovery is reported as interrupted and keeps its real scar rather than claiming success',()=>{
 const s=ready(),region=s.regionalDevelopment.regions.granary;region.infrastructure=.5;
 open(s,'works-recovery');choose(s,'local');later(s);open(s,'works-recovery');choose(s,'reconstruct');const job=s.regionalDevelopment.projects.at(-1);
 assert.equal(act(s,'regional-development-cancel',{id:job.id}).ok,true);later(s);const p=open(s,'works-recovery');assert.match(p.receipt.summary,/was cancelled/);choose(s,'remember');assert.equal(thread(s,'works-recovery').status,'closed');assert.equal(s.lifeStory.scars[0].result,'interrupted');assert.equal(region.infrastructure,.5);roundtrip(s);
});

test('existing world events are never overwritten and previews execute only the pending choices',()=>{
 const s=ready();s.event={id:'other',title:'Existing decision'};s.lifeStory.nextAt=0;lifeStoryTick(s,{},1,api);assert.equal(s.lifeStory.pending,null);assert.equal(s.event.id,'other');s.event=null;
 let calls=0;lifeStoryView(s,{...api,command:(...args)=>{calls++;return act(...args);}});assert.equal(calls,0);
 open(s,'contact');lifeStoryView(s,{...api,command:(...args)=>{calls++;return act(...args);}});assert.ok(calls<=3);
});

test('native restoration rejects forged IDs, duplicate scenes, wrong identities, paid harmless choices and impossible stages',()=>{
 const s=ready();open(s,'contact');choose(s,'remember');roundtrip(s);
 for(const change of [x=>x.records[0].sceneId='invented',x=>x.records.push({...x.records[0]}),x=>x.records[0].paid=9,x=>x.threads.find(t=>t.id==='contact').stage=3,x=>x.records[0].actorId='sora',x=>x.extra='untrusted']){const raw=structuredClone(s.lifeStory);change(raw);assert.throws(()=>restoreLifeStory(raw,s));}
 assert.throws(()=>restoreLifeStory(undefined,s));const old=restoreLifeStory(undefined,s,true);assert.equal(old.records.length,0);assert.equal(old.scars.length,0);assert.equal(old.threads.every(t=>t.status==='unmet'),true);
});

test('pending round trips retain exact decision identity, and imported receipt prose has no injection surface',()=>{
 const s=ready();open(s,'granary');roundtrip(s);choose(s,'local');later(s);open(s,'granary');choose(s,'granary_canals');const raw=structuredClone(s.lifeStory);raw.threads.find(t=>t.id==='granary').receipt.summary='Invented success';assert.throws(()=>restoreLifeStory(raw,s));
});

test('the Life panel and pending modal expose live decisions, local costs, reasons and safe defer controls',()=>{
 const s=ready();at(s,'hollow').biomass=0;s.name='<script>unsafe</script>';open(s,'contact');const v={lifeStory:lifeStoryView(s,api)},before=structuredClone(s);
 const panel=lifeStoryPanel(s,v),modal=lifeStoryMoment(s,v);assert.match(panel,/People and unfinished situations/);assert.doesNotMatch(panel,/Recovery after a loss/);assert.match(modal,/life-story-choice/);assert.match(modal,/life-story-defer/);assert.match(modal,/data-life-payload/);assert.match(modal,/disabled aria-disabled/);assert.ok(!modal.includes('<script>'));assert.deepEqual(s,before);
});

test('epilogue follows paid and interrupted history without converting an unplayed thread into a relationship',()=>{
 const s=ready();assert.deepEqual(lifeStoryEpilogue(s),[]);open(s,'contact');choose(s,'gift');const lines=lifeStoryEpilogue(s);assert.equal(lines.length,1);assert.match(lines[0],/1 actual encounters/);assert.match(lines[0],/60 player biomass/);assert.match(lines[0],/unfinished/);
});

test('lineage cooperation binds a receiving SITE, which survives native open-decision restoration',()=>{
 const s=ready();s.campaign.act=5;s.late.mother.stage='contact';s.lineage.initialized=true;
 const port=at(s,'cinderbelt'),source=at(s,'lunar_refuge');port.discovered=true;source.discovered=true;source.owned=true;source.health=1;source.biomass=3000;source.neighbors=[...new Set([...source.neighbors,port.id])];
 s.lineage.sites.push({siteId:port.id,assets:[{id:'lineage-test',kind:'anchor',status:'held',health:1,capital:200}]});
 open(s,'lineage-cooperation');assert.equal(thread(s,'lineage-cooperation').otherId,port.id);roundtrip(s);
 const raw=structuredClone(s.lifeStory);raw.threads.find(t=>t.id==='lineage-cooperation').otherId='invented-port';assert.throws(()=>restoreLifeStory(raw,s));
});

test('paid receipts reject switching project family, destination, target, ID or paid amount',()=>{
 const s=ready();open(s,'granary');choose(s,'local');later(s);open(s,'granary');choose(s,'granary_canals');
 for(const change of [r=>{r.family='instant';r.id=null;},r=>r.siteId='saltfront',r=>r.target='civic_catchments',r=>r.id='regional-900000',r=>r.paid=1]){const raw=structuredClone(s.lifeStory);change(raw.threads.find(t=>t.id==='granary').receipt);assert.throws(()=>restoreLifeStory(raw,s));}
});

test('both Saltfront and Meridian alternatives fund the exact named regional project and preserve both treasuries',()=>{
 for(const [id,response,siteId,cost] of [['saltfront','saltfront_refit','saltfront',240],['saltfront','civic_catchments','metropolis',320],['meridian','meridian_rail','meridian',260],['meridian','living_corridor','metropolis',340]]){
  const s=ready(),before=at(s,siteId).biomass;open(s,id);choose(s,'alternative');later(s);open(s,id);choose(s,response);const p=s.regionalDevelopment.projects.at(-1);
  assert.equal(p.kind,response);assert.equal(p.siteId,siteId);assert.equal(at(s,siteId).biomass,before-cost);assert.ok(p.paid.institution>0);roundtrip(s);
 }
});

test('both workshop and shared-service branches create actual separately funded assets',()=>{
 for(const [id,response,family] of [['shared-service','watershed','agreement'],['shared-service','joint-grid','agreement'],['civic-cooperation','civic_utilities','institution'],['civic-cooperation','watershed','agreement']]){
  const s=ready();open(s,id);choose(s,'local');later(s);open(s,id);choose(s,response);const r=thread(s,id).receipt;assert.equal(r.family,family);assert.ok(r.paid>0);assert.equal(r.family==='agreement'?s.governance.agreements.find(a=>a.id===r.id).contributions.length:2,2);roundtrip(s);
 }
});

test('Mara’s grid choice retains the project kind separately from the dialogue choice ID',()=>{
 const s=ready();open(s,'leader');choose(s,'remember');later(s);open(s,'leader');choose(s,'negotiated');later(s);open(s,'leader');choose(s,'grid');assert.equal(thread(s,'leader').receipt.target,'civic_utilities');roundtrip(s);
});

test('specialty support dispatches a paid existing command without advancing or resolving the situation',()=>{
 const s=ready();at(s,'hollow').health=.6;s.lifeBody={layouts:[{id:'layout-test',siteId:'hollow',specializationId:'reserve-vault',maneuverUntil:0}]};open(s,'body-recovery');
 const v=lifeStoryView(s,api);assert.equal(v.pending.supports.length,1);const before=at(s,'hollow').biomass;
 const supported={...api,command:(state,action,p)=>{assert.equal(action,'life-body-maneuver');assert.equal(p.id,'layout-test');state.sites.find(x=>x.id==='hollow').biomass-=40;state.stats.spent+=40;state.sites.find(x=>x.id==='hollow').health+=.15;return {ok:true};}};
 assert.equal(lifeStoryAction(s,'life-story-support',{id:'layout-test'},supported).ok,true);assert.equal(at(s,'hollow').biomass,before-40);assert.equal(at(s,'hollow').health,.75);assert.equal(thread(s,'body-recovery').stage,0);assert.equal(s.lifeStory.records.length,0);assert.equal(s.lifeStory.scars.length,0);assert.ok(s.lifeStory.pending);roundtrip(s);
});

test('a paid concession followed by the daughter’s actual loss records interruption rather than recovered success',()=>{
 const s=ready(),d=newDaughter(s,'daughter-1',at(s,'marsh'));s.campaign.daughters.push(d);open(s,'daughter-dispute');choose(s,'local');later(s);open(s,'daughter-dispute');choose(s,'gift');
 d.status='lost';d.holdings=[];at(s,'marsh').owned=false;later(s);open(s,'daughter-dispute');choose(s,'archive');assert.equal(thread(s,'daughter-dispute').status,'closed');assert.equal(s.lifeStory.scars[0].result,'interrupted');assert.equal(s.lifeStory.scars[0].paid,120);roundtrip(s);
});

test('ready correspondence queues fairly without interrupting the world or answering a choice',()=>{
 const s=ready();s.lifeStory.nextAt=0;s.paused=false;
 const initiallyReady=lifeStoryView(s,api).threads.filter(t=>t.available).map(t=>t.id);assert.ok(initiallyReady.length>3);
 lifeStoryTick(s,{},.25,api);assert.equal(s.paused,false);assert.equal(s.lifeStory.pending,null);
 const attention=lifeStoryView(s,api).attention;
 assert.deepEqual(attention.map(x=>x.id).sort(),[...initiallyReady].sort());assert.ok(attention.every(x=>x.deadlineAt===null));
 assert.equal(s.lifeStory.records.length,0);const saved=structuredClone(s.lifeStory.arrivals);
 later(s,181);lifeStoryTick(s,{},.25,api);assert.deepEqual(s.lifeStory.arrivals,saved);assert.equal(s.lifeStory.records.length,0);roundtrip(s);
});

test('reading a queued letter is nonmodal; only explicit open pauses and defer is immediately reversible',()=>{
 const s=ready();s.paused=false;lifeStoryTick(s,{},1,api);const money=s.stats.spent;
 assert.equal(lifeStoryAction(s,'life-story-read',{id:'contact'},api).ok,true);assert.equal(s.paused,false);assert.equal(s.lifeStory.pending,null);
 let v=lifeStoryView(s,api);assert.ok(v.reader.body.includes('Ilya'));assert.equal(v.reader.hasDecision,true);assert.equal(v.reader.choices.length,0);assert.equal(v.attention.find(x=>x.id==='contact').unread,false);
 assert.equal(lifeStoryAction(s,'life-story-choice',{id:'contact-introduction:gift'},api).ok,false);assert.equal(s.stats.spent,money);
 assert.equal(lifeStoryAction(s,'life-story-open',{id:'contact'},api).ok,true);assert.equal(s.paused,true);assert.equal(s.lifeStory.reader,null);
 assert.equal(lifeStoryAction(s,'life-story-defer',{},api).ok,true);assert.equal(s.lifeStory.pending,null);assert.equal(s.lifeStory.records.length,0);
 assert.equal(lifeStoryAction(s,'life-story-open',{id:'contact'},api).ok,true,'manual access ignores the reminder cooldown');roundtrip(s);
});

test('aftermath is readable and explicitly acknowledged without pausing or manufacturing work',()=>{
 const s=ready();open(s,'granary');choose(s,'local');later(s);open(s,'granary');choose(s,'granary_canals');const job=s.regionalDevelopment.projects.at(-1);finishRegional(s,job);later(s);s.paused=false;
 lifeStoryTick(s,{},1,api);assert.equal(s.lifeStory.pending,null);
 const row=lifeStoryView(s,api).attention.find(x=>x.id==='granary');assert.equal(row.tier,'correspondence');assert.equal(row.kind,'aftermath');
 assert.equal(lifeStoryAction(s,'life-story-read',{id:'granary'},api).ok,true);assert.equal(s.paused,false);assert.equal(lifeStoryView(s,api).reader.hasDecision,false);
 assert.equal(lifeStoryAction(s,'life-story-choice',{id:'granary-callback:remember'},api).ok,true);assert.equal(s.paused,false);assert.equal(thread(s,'granary').status,'complete');roundtrip(s);
});

test('only an actual near-term physical survival estimate autoopens an emergency',()=>{
 const s=ready();s.paused=false;at(s,'hollow').health=.15;
 lifeStoryTick(s,{siteRates:{hollow:{maintenanceDeficit:1,survivalWindow:300}}},1,api);assert.equal(s.lifeStory.pending,null,'damage is not itself a countdown');
 lifeStoryTick(s,{siteRates:{hollow:{maintenanceDeficit:1,survivalWindow:40}}},1,api);assert.equal(s.lifeStory.pending.threadId,'body-recovery');assert.equal(s.lifeStory.pending.mode,'emergency');assert.equal(s.paused,true);
 const v=lifeStoryView(s,api,{siteRates:{hollow:{maintenanceDeficit:1,survivalWindow:40}}});assert.equal(v.pending.deadlineAt,s.elapsed+40);assert.match(v.pending.deadlineText,/physical estimate/);
 lifeStoryAction(s,'life-story-defer',{},api);s.paused=false;lifeStoryTick(s,{siteRates:{hollow:{maintenanceDeficit:1,survivalWindow:40}}},1,api);assert.equal(s.lifeStory.pending,null,'explicit defer is respected without instant reprompt');roundtrip(s);
});

test('queued actors keep their identity if lost; a later read cannot substitute a living daughter',()=>{
 const s=ready();s.campaign.daughters.push(newDaughter(s,'daughter-1',at(s,'marsh')),newDaughter(s,'daughter-2',at(s,'quarry')));
 lifeStoryTick(s,{},1,api);assert.equal(thread(s,'first-daughter').actorId,'daughter-1');s.campaign.daughters[0].status='lost';s.campaign.daughters[0].holdings=[];
 assert.equal(lifeStoryAction(s,'life-story-read',{id:'first-daughter'},api).ok,true);const v=lifeStoryView(s,api);assert.match(v.reader.body,/no longer has a living/);assert.equal(v.reader.hasDecision,false);assert.equal(v.reader.choices[0].id,'daughter-introduction:archive');roundtrip(s);
});

test('v1 migration preserves an unanswered exact modal and earlier actual records without granting new scenes',()=>{
 const s=ready();open(s,'contact');choose(s,'gift');later(s);open(s,'contact');const raw=structuredClone(s.lifeStory),pending=structuredClone(raw.pending);raw.version=1;delete raw.pending.mode;delete raw.reader;delete raw.arrivals;delete raw.rhythm;
 const restored=restoreLifeStory(raw,s);assert.equal(restored.version,2);assert.deepEqual(restored.records,raw.records);assert.equal(restored.pending.id,pending.id);assert.equal(restored.pending.openedAt,pending.openedAt);assert.equal(restored.pending.mode,'manual');assert.equal(restored.arrivals.length,2);assert.deepEqual(restored.rhythm.milestones,[]);s.lifeStory=restored;roundtrip(s);
});

test('v2 restoration rejects forged queue chronology, readers, and unknown presentation fields',()=>{
 const s=ready();lifeStoryTick(s,{},1,api);lifeStoryAction(s,'life-story-read',{id:'contact'},api);roundtrip(s);
 for(const change of [x=>x.arrivals[0].time=s.elapsed+1,x=>x.arrivals[0].sceneId='contact-callback',x=>x.arrivals.push({...x.arrivals[0]}),x=>x.arrivals[0].readAt=-1,x=>x.reader.stage=3,x=>x.reader.body='Invented',x=>x.rhythm.quietUntil=s.elapsed+100,x=>x.rhythm.milestones.push({id:'birth:fake',kind:'birth',sourceId:'fake',siteId:'hollow',time:s.elapsed})]){const raw=structuredClone(s.lifeStory);change(raw);assert.throws(()=>restoreLifeStory(raw,s));}
});

test('completed paid body work gets breathing room while explicit conversations stay available',()=>{
 const s=ready();s.paused=false;s.lifeBody.jobs.push({id:'body-test',siteId:'hollow',status:'completed',remove:false,finishedAt:s.elapsed});
 lifeStoryTick(s,{},1,api);assert.equal(s.lifeStory.arrivals.length,0);assert.equal(s.lifeStory.rhythm.quietUntil,s.elapsed+75);assert.equal(s.lifeStory.rhythm.milestones.length,1);
 const forged=structuredClone(s.lifeStory);forged.rhythm.quietUntil=0;assert.throws(()=>restoreLifeStory(forged,s));
 assert.equal(lifeStoryAction(s,'life-story-read',{id:'contact'},api).ok,true);assert.equal(s.paused,false);assert.equal(s.lifeStory.arrivals.length,1);lifeStoryAction(s,'life-story-close-reader',{},api);
 later(s,76);lifeStoryTick(s,{},1,api);assert.ok(s.lifeStory.arrivals.length>1);assert.equal(s.lifeStory.rhythm.milestones.length,1);roundtrip(s);
});

test('an actual paid birth creates a quiet window, never a synthetic daughter or missed emergency',()=>{
 const s=ready();s.campaign.daughters.push(newDaughter(s,'daughter-1',at(s,'marsh')));s.descendants.records.push({id:'descendant-test',daughterId:'daughter-1',siteId:'marsh',bornAt:s.elapsed});
 s.paused=false;lifeStoryTick(s,{},1,api);assert.equal(s.lifeStory.rhythm.milestones[0].kind,'birth');assert.equal(s.lifeStory.arrivals.length,0);assert.equal(s.campaign.daughters.length,1);
 at(s,'hollow').health=.1;lifeStoryTick(s,{siteRates:{hollow:{maintenanceDeficit:2,survivalWindow:20}}},1,api);assert.equal(s.lifeStory.pending.threadId,'body-recovery');roundtrip(s);
});

test('one meaningful halfway signal follows a real departure receipt and survives reload without repetition',()=>{
 const s=ready(),v=s.fleet.vessels[0];Object.assign(v.body,{built:true,location:'hollow',biomass:100,passengers:50,voyage:{from:'hollow',to:'marsh',cost:180,duration:90,progress:44}});
 s.fleet.serial=2;s.fleet.history.push({id:'fleet-event-2',kind:'departed',vesselId:v.id,actorId:'player',siteId:'hollow',targetId:'marsh',time:s.elapsed-44});
 lifeStoryTick(s,{},1,api);assert.equal(s.lifeStory.rhythm.passages.length,0);later(s,1);v.body.voyage.progress=45;lifeStoryTick(s,{},1,api);assert.equal(s.lifeStory.rhythm.passages.length,1);assert.equal(s.lifeStory.pending,null);
 const report=lifeStoryView(s,api).rhythm.passages[0];assert.match(report.body,/50 passengers/);assert.match(report.body,/landing and new work/);assert.equal(lifeStoryAction(s,'life-story-read-passage',{id:report.id},api).ok,true);roundtrip(s);
 s.lifeStory=restoreLifeStory(structuredClone(s.lifeStory),s);later(s,1);v.body.voyage.progress++;lifeStoryTick(s,{},1,api);assert.equal(s.lifeStory.rhythm.passages.length,1);
 const forged=structuredClone(s.lifeStory);forged.rhythm.passages[0].targetId='quarry';assert.throws(()=>restoreLifeStory(forged,s));
 v.body.voyage=null;v.body.location='marsh';later(s,50);lifeStoryTick(s,{},1,api);assert.equal(s.lifeStory.rhythm.passages.length,1);assert.match(lifeStoryView(s,api).rhythm.passages[0].body,/current recorded location/);roundtrip(s);
});

test('attention and nonmodal reader render accessible escaped controls without emitting a modal',()=>{
 const s=ready();s.paused=false;lifeStoryTick(s,{},1,api);lifeStoryAction(s,'life-story-read',{id:'contact'},api);const before=structuredClone(s),v={lifeStory:lifeStoryView(s,api)},html=lifeStoryPanel(s,v);
 assert.match(html,/aria-label="Attention queue"/);assert.match(html,/aria-controls="life-story-reader"/);assert.match(html,/aria-label="Correspondence reader"/);assert.match(html,/Pause to consider this decision/);assert.match(html,/Close reader/);assert.match(html,/No reply deadline/);assert.equal(lifeStoryMoment(s,v),'');assert.deepEqual(s,before);
});
