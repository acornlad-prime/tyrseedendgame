import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame, act, DISCOVERIES } from '../src/engine.js';
import { createAccessAgreement, createWaterServiceAgreement, newDaughter, createDaughterCompact } from '../src/governance.js';
import { institutionsTick, transferCivicPopulation } from '../src/institutions.js';
import { federationTick, federationFreight, federationWork } from '../src/federation.js';
import { createCampaignCrises, restoreCampaignCrises, campaignCrisesAction, campaignCrisesTick, campaignCrisesView, campaignCrisesHistory, campaignCrisesProjectCompleted, CAMPAIGN_CRISES } from '../src/campaign-crises.js';
import { campaignCrisesPanel } from '../src/campaign-crises-ui.js';
import { anatomy, run } from './helpers/mobility-fixture.js';
const at=(s,id='hollow')=>s.sites.find(x=>x.id===id);
const api={command:act,home:s=>s.sites.find(x=>x.owned&&x.core)};
const rates=s=>({siteRates:Object.fromEntries(s.sites.filter(x=>x.owned).map(x=>[x.id,{service:1,maintenanceFactor:1,governanceFactor:1}]))});
const go=(s,a,p={})=>campaignCrisesAction(s,`life-crisis-${a}`,p,api);
const yes=r=>assert.equal(r.ok,true,r.message);
const arc=(s,id)=>s.campaignCrises.arcs.find(t=>t.id===id);
function choose(s,id,branch){yes(go(s,'open',{id}));yes(go(s,'branch',{id,branch}));return arc(s,id);}
function tick(s,seconds=5,f=rates(s)){for(let i=0;i<seconds;i+=.25){s.elapsed+=.25;campaignCrisesTick(s,f,.25,api);}}
function roundtrip(s){assert.deepEqual(restoreCampaignCrises(structuredClone(s.campaignCrises),s),s.campaignCrises);}
/** PREPARED diagnostic fixtures. Actual commits and native completion below
 * remain real; this fixture does not purport to earn its opening civilization. */
function prepared(){const s=createGame();s.campaignCrises=createCampaignCrises();s.campaign.act=4;s.campaign.city.status='aided';s.discoveries=DISCOVERIES.map(d=>d.id);s.flags={encounter:true,echo:true,pactOffered:true};s.actors.directorate.defeated=true;s.lifeStory.nextAt=1e12;for(const x of s.sites)if(x.act!==5)x.discovered=true;for(const id of ['hollow','quarry','marsh','forest','metropolis','city']){Object.assign(at(s,id),{owned:true,biomass:3000});anatomy(s,id,{heart:id==='hollow'?0:1,collector:2,cortex:2,senses:1,feeder:1});}for(const [id,b]of Object.entries(s.campaign.factions)){b.relation=70;b.biomass=3000;b.cooldown=1e9;createAccessAgreement(s,id);}return s;}
function water(){const s=prepared();createWaterServiceAgreement(s,'hollow');return s;}
function forest(){const s=prepared();at(s,'forest').feedstock=12000;return s;}
function daughter(s,siteId='city',status='entrusted'){const d=newDaughter(s,'daughter-crisis',at(s,siteId));s.campaign.daughters.push(d);createDaughterCompact(s,d);d.status=status;return d;}
function liability(){const s=prepared();yes(act(s,'joint-project',{id:'joint-grid',siteId:'city',partnerId:'cities'}));const a=s.governance.agreements.at(-1);a.project.progress=a.project.duration;a.asset={kind:'joint-grid',siteId:'city',capital:a.project.cost,lost:false};a.status='breached';a.arrears=60;a.breach='The actual paid grid stopped receiving local service.';return s;}
function finishCore(s,t){const p=s.projects.find(p=>p.id===t.receipts.at(-1).id),before=at(s,p.siteId).organs[p.target];run(s,p.duration+4);assert.ok(!s.projects.some(j=>j.id===p.id));assert.equal(at(s,p.siteId).organs[p.target],before+(p.kind==='build'?1:-1));
 // Baseline engine worktrees lack the root-owned hook. Invoke its same adapter
 // only after the real ordinary simulator has applied this exact job's effect.
 campaignCrisesProjectCompleted(s,p);tick(s,31);}

test('six bounded, nonmodal three-stage arcs require distinct actual conditions',()=>{
 const s=createGame();s.campaignCrises=createCampaignCrises();assert.equal(CAMPAIGN_CRISES.length,6);assert.ok(CAMPAIGN_CRISES.every(d=>d.stages.length===3));tick(s,20);assert.equal(s.campaignCrises.arcs.length,0);assert.equal(s.paused,false);assert.deepEqual(campaignCrisesView(s).available,[]);
 for(const d of CAMPAIGN_CRISES)assert.equal(go(s,'open',{id:d.id}).ok,false);
 const w=water();tick(w);assert.ok(arc(w,'water-source'));assert.equal(w.paused,false);assert.equal(w.event,null);roundtrip(w);
 assert.deepEqual(restoreCampaignCrises({arcs:[{status:'resolved'}]},w,true),createCampaignCrises(),'legacy history never invents resolved crises');
});

test('water relocation changes actual source and exact compensation, and waits for supplied service',()=>{
 const s=water(),t=choose(s,'water-source','relocate'),replacement=at(s,t.otherId),before=replacement.biomass,bank=s.campaign.factions.cities.biomass;yes(go(s,'commit',{id:t.id}));assert.equal(replacement.biomass,before-100);assert.equal(s.campaign.factions.cities.biomass,bank+100);assert.equal(s.governance.agreements.find(a=>a.id===t.evidenceId).siteIds[0],replacement.id);assert.equal(t.stage,2);assert.equal(t.status,'working');
 tick(s,40,{siteRates:{[replacement.id]:{service:0,maintenanceFactor:1}}});assert.equal(t.status,'working');assert.equal(t.serviceSeconds,0);tick(s,30);assert.equal(t.status,'ready');yes(go(s,'record',{id:t.id}));assert.match(campaignCrisesHistory(s).join(' '),/different water source/);roundtrip(s);
 tick(s,180);assert.equal(campaignCrisesView(s).available.find(a=>a.id===t.id).callbackReady,true);yes(go(s,'callback',{id:t.id}));assert.match(t.callbackText,/original agreement is now active/);roundtrip(s);
});

test('water release really ends scoped access and income rather than granting a replacement',()=>{
 const s=water(),t=choose(s,'water-source','release'),stocks=s.sites.map(x=>x.biomass);yes(go(s,'commit',{id:t.id}));tick(s);assert.equal(s.actors.cities.pact,false);assert.equal(s.governance.agreements.find(a=>a.id===t.evidenceId).status,'terminated');assert.deepEqual(s.sites.map(x=>x.biomass),stocks);assert.equal(t.resolution,'fulfilled');yes(go(s,'record',{id:t.id}));roundtrip(s);
});

test('exact core completion receipt is required, and unrelated anatomy cannot rescue cancelled work',()=>{
 const s=water(),t=choose(s,'water-source','deepen');yes(go(s,'commit',{id:t.id}));const p=s.projects.find(p=>p.id===t.receipts[0].id);assert.equal(t.receipts[0].status,'working');campaignCrisesProjectCompleted(s,{...p,progress:0});assert.equal(t.receipts[0].status,'working');
 yes(act(s,'cancel',{id:p.id}));at(s,t.siteId).organs.collector++;tick(s);assert.equal(t.status,'ready');assert.equal(t.resolution,'interrupted');assert.match(t.lastError,/without a completion receipt/);yes(go(s,'record',{id:t.id}));assert.doesNotMatch(campaignCrisesHistory(s).join(' '),/New collecting tissue was actually grown/);roundtrip(s);
});

test('real ordinary collector work completes before the water pledge can be kept',()=>{
 const s=water(),t=choose(s,'water-source','deepen');yes(go(s,'commit',{id:t.id}));assert.equal(go(s,'record',{id:t.id}).ok,false);finishCore(s,t);assert.equal(t.resolution,'fulfilled',t.lastError);assert.equal(t.receipts[0].completion.id,t.receipts[0].id);yes(go(s,'record',{id:t.id}));roundtrip(s);
});

test('Leth convoy branch conserves actual people and records only completed arrivals',()=>{
 const s=prepared();s.campaign.city.status='sheltered';s.campaign.city.arrears=35;const t=choose(s,'shelter-exit','depart'),population=s.sites.reduce((n,x)=>n+x.population,0),leth=at(s,'metropolis').population;yes(go(s,'commit',{id:t.id}));const p=s.institutions.projects.find(p=>p.id===t.receipts[0].id);assert.equal(t.receipts[0].paid,36);assert.equal(t.receipts[0].partnerPaid,54);assert.equal(p.movedPopulation,0);tick(s);assert.equal(t.status,'working');
 s.elapsed+=120;institutionsTick(s,rates(s),120,{transferPopulation:transferCivicPopulation});tick(s);assert.equal(p.status,'completed');assert.ok(p.movedPopulation>0);assert.equal(s.sites.reduce((n,x)=>n+x.population,0),population);assert.equal(at(s,'metropolis').population,leth-p.movedPopulation);assert.equal(t.resolution,'fulfilled');yes(go(s,'record',{id:t.id}));assert.match(campaignCrisesHistory(s).join(' '),/100000 actual residents/);roundtrip(s);
});

test('a newly funded Leth crown does not stand in for restored shelter service',()=>{
 const s=prepared();s.campaign.city.status='sheltered';s.campaign.city.arrears=35;const t=choose(s,'shelter-exit','sustain');yes(go(s,'commit',{id:t.id}));const p=s.projects.at(-1);p.progress=p.duration;at(s,'metropolis').organs.collector++;s.projects.pop();campaignCrisesProjectCompleted(s,p);tick(s,40);assert.equal(t.status,'working');s.campaign.city.arrears=0;tick(s,30);assert.equal(t.resolution,'fulfilled');
});

test('Rainwood restoration pays both real owners and must finish after the actual feeding-policy change',()=>{
 const s=forest(),t=choose(s,'rainwood-appetite','restore');yes(go(s,'commit',{id:t.id}));assert.equal(s.campaign.policies.feed,'cultivate');assert.equal(t.stage,1);assert.equal(s.institutions.projects.length,0);yes(go(s,'commit',{id:t.id}));const p=s.institutions.projects.at(-1);assert.equal(p.kind,'ecology_restoration');assert.equal(t.receipts[1].paid,48);assert.equal(t.receipts[1].partnerPaid,72);tick(s,31);assert.equal(t.status,'working');s.elapsed+=150;institutionsTick(s,rates(s),150,{transferPopulation:transferCivicPopulation});tick(s,30);assert.equal(t.resolution,'fulfilled');yes(go(s,'record',{id:t.id}));roundtrip(s);
});

test('Rainwood restraint physically removes an organ; consumption changes actual global policy without free biomass',()=>{
 const s=forest(),t=choose(s,'rainwood-appetite','less');yes(go(s,'commit',{id:t.id}));assert.equal(at(s,'forest').organs.feeder,1);finishCore(s,t);assert.equal(at(s,'forest').organs.feeder,0);assert.equal(t.resolution,'fulfilled');yes(go(s,'record',{id:t.id}));roundtrip(s);
 const c=forest(),u=choose(c,'rainwood-appetite','consume'),before=c.sites.map(x=>x.biomass);yes(go(c,'commit',{id:u.id}));assert.equal(c.campaign.policies.feed,'consume');assert.deepEqual(c.sites.map(x=>x.biomass),before);tick(c);assert.equal(u.resolution,'fulfilled');
});

test('liability shortcuts surrender the shared grid before buying different owned capacity',()=>{
 for(const chosen of ['liable','replace','close']){const s=liability(),t=choose(s,'grid-liability',chosen),a=s.governance.agreements.find(a=>a.id===t.evidenceId),bank=s.campaign.factions.cities.biomass;yes(go(s,'commit',{id:t.id}));assert.equal(a.status,chosen==='liable'?'active':'terminated');assert.equal(s.campaign.factions.cities.biomass,bank+(chosen==='liable'?100:0));if(chosen!=='close'){assert.equal(t.stage,1);yes(go(s,'commit',{id:t.id}));finishCore(s,t);}else tick(s);assert.equal(t.resolution,'fulfilled',t.lastError);yes(go(s,'record',{id:t.id}));assert.equal(a.asset.capital,320);roundtrip(s);}
});

test('daughter continuity branches change inherited rights or build a real separate refuge',()=>{
 for(const chosen of ['release','retain','own-refuge']){const s=prepared();for(const x of s.sites.filter(x=>x.owned&&x.id!=='hollow'&&x.id!=='city'))anatomy(s,x.id,{heart:0});const d=daughter(s),t=choose(s,'daughter-continuity',chosen),a=s.governance.agreements.find(a=>a.id===t.evidenceId);if(chosen==='retain')tick(s);else{yes(go(s,'commit',{id:t.id}));if(chosen==='own-refuge')finishCore(s,t);else tick(s);}assert.equal(t.resolution,'fulfilled',t.lastError);assert.equal(d.status,chosen==='release'?'independent':'entrusted');assert.equal(a.status,chosen==='release'?'terminated':'active');if(chosen==='own-refuge')assert.equal(at(s,t.otherId).organs.heart,1);yes(go(s,'record',{id:t.id}));roundtrip(s);}
});

test('three-party and reciprocal proposals do not spend until accepted, and freight/work must really finish',()=>{
 for(const chosen of ['civic-grid','paired-route']){const s=prepared(),d=daughter(s,'city','independent'),t=choose(s,'three-signatures',chosen),before=s.stats.spent;yes(go(s,'commit',{id:t.id}));assert.equal(t.stage,1);assert.equal(s.stats.spent,before);const p=s.federation.records.find(p=>p.id===t.receipts[0].id);assert.equal(p.status,'offered');roundtrip(s);yes(go(s,'commit',{id:t.id}));assert.equal(p.status,'funding');assert.equal(t.receipts[1].paid,80);assert.equal(t.receipts[1].partnerPaid,chosen==='civic-grid'?160:80);tick(s,30);assert.equal(t.status,'working');
  // Prepared component integration advances native, located freight and native
  // construction rates; it does not assign completion, resources or assets.
  for(let n=0;n<190;n++){const f=rates(s);f.federationFreight=federationFreight(s,new Map(),()=>4,f.siteRates,1);f.federationRates=Object.fromEntries(federationWork(s).map(j=>[j.id,{rate:1,reason:''}]));s.elapsed++;federationTick(s,f,1,{});campaignCrisesTick(s,f,1,api);}
  assert.equal(p.status,'active',p.reason);assert.equal(t.resolution,'fulfilled',t.lastError);assert.ok(p.contributions.every(c=>c.consumed===c.amount));assert.equal(d.status,'independent');yes(go(s,'record',{id:t.id}));roundtrip(s);
 }
});

test('defer and decline never pause the world or cancel someone else’s paid work',()=>{
 const s=water(),t=choose(s,'water-source','deepen');yes(go(s,'commit',{id:t.id}));const p=s.projects[0],stock=at(s).biomass;yes(go(s,'defer',{id:t.id}));assert.equal(s.paused,false);assert.equal(s.campaignCrises.selectedId,null);assert.equal(p,s.projects[0]);assert.equal(at(s).biomass,stock);assert.equal(campaignCrisesView(s).available.find(x=>x.id===t.id).deferred,true);yes(go(s,'decline',{id:t.id}));assert.equal(p,s.projects[0]);assert.equal(t.resolution,'declined');roundtrip(s);
});

test('pure bounded views execute no speculative commands and escape actor/place content',()=>{
 const s=water();at(s).name='<script>bad()</script>';const t=choose(s,'water-source','deepen'),before=structuredClone(s);let calls=0;const v=campaignCrisesView(s,{...api,command:()=>{calls++;throw Error('preview executed');}},rates(s));const html=campaignCrisesPanel(s,{campaignCrises:v});assert.equal(calls,0);assert.deepEqual(s,before);assert.match(html,/life-crisis-commit/);assert.match(html,/data-life-payload/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>/);assert.equal(v.selected.id,t.id);
 const code=readFileSync(new URL('../src/campaign-crises.js',import.meta.url),'utf8');const viewCode=code.slice(code.indexOf('export function campaignCrisesView'),code.indexOf('export function campaignCrisesHistory'));assert.doesNotMatch(viewCode,/structuredClone|api\.command|api\.forecast|getView\(/);
});

test('strict native records reject forged scope, receipts, stages, commands and completion',()=>{
 const s=water(),t=choose(s,'water-source','deepen');yes(go(s,'commit',{id:t.id}));roundtrip(s);
 for(const mutate of [x=>x.clock=5,x=>x.arcs.push({...x.arcs[0]}),x=>x.arcs[0].stage=9,x=>x.arcs[0].step=0,x=>x.arcs[0].receipts[0].action='diplomatic-gift',x=>x.arcs[0].receipts[0].paid=-1,x=>x.arcs[0].receipts[0].siteId='forest',x=>x.arcs[0].receipts[0].status='complete',x=>x.arcs[0].resolved=true,x=>x.arcs[0].callbackAt=0,x=>x.arcs[0].seenAt=null]){const raw=structuredClone(s.campaignCrises);mutate(raw);assert.throws(()=>restoreCampaignCrises(raw,s));}
});

test('loss preserves a failed promise and its paid receipt, never a replacement actor',()=>{
 const s=water(),t=choose(s,'water-source','deepen');yes(go(s,'commit',{id:t.id}));at(s,t.siteId).owned=false;tick(s);assert.equal(t.resolution,'interrupted');yes(go(s,'record',{id:t.id}));tick(s,180);yes(go(s,'callback',{id:t.id}));assert.match(t.callbackText,/original living place was lost/);assert.equal(t.receipts.length,1);roundtrip(s);
});

test('short earned opening reaches water-source arbitration through ordinary commands only',async()=>{
 const {step,getView}=await import('../src/engine.js');const {resolveSupplementalStory}=await import('./helpers/story-driver.js');
 const s=createGame();s.campaignCrises||=createCampaignCrises();
 function decisions(){resolveSupplementalStory(s);if(s.event){const preferred={encounter:'display',pact:'accept',echo:'listen',revelation:'continue'}[s.event.id];assert.ok(preferred,`Unexpected ordinary opening event ${s.event.id}`);yes(act(s,'choice',{id:preferred}));}resolveSupplementalStory(s);}
 function advance(seconds){for(let n=0;n<seconds;n+=.25){decisions();step(s,.25);}decisions();}
 function stock(id,amount){decisions();let clicks=0;while(at(s,id).biomass<amount&&clicks++<1000)yes(act(s,'feed',{siteId:id}));assert.ok(at(s,id).biomass>=amount);}
 function paid(action,id,siteId='hollow',amount=150){stock(siteId,amount);yes(act(s,action,{id,siteId}));const p=s.projects.at(-1);advance(p.duration+2);assert.equal(s.projects.some(j=>j.id===p.id),false,`${action}/${id} must complete`);}
 paid('build','feeder','hollow',18);paid('build','collector','hollow',28);paid('build','senses','hollow',35);paid('build','cortex','hollow',55);
 paid('research','language');paid('research','rooting');paid('research','symbiosis');paid('creature','scout','hollow',40);
 stock('hollow',100);yes(act(s,'explore',{siteId:'quarry'}));advance(27);yes(act(s,'colonize',{siteId:'quarry'}));advance(47);paid('build','heart','quarry',100);
 assert.equal(s.campaign.act,2);assert.ok(s.governance.agreements.some(a=>a.kind==='water-service'&&a.status==='active'));assert.ok(at(s,'quarry').organs.heart>0);
 const t=choose(s,'water-source','relocate');stock(t.otherId,100);const before=at(s,t.otherId).biomass;yes(go(s,'commit',{id:t.id}));assert.equal(at(s,t.otherId).biomass,before-100);
 for(let n=0;n<31;n++){advance(1);campaignCrisesTick(s,getView(s,{includePlanning:false}),1,api);}
 assert.equal(t.resolution,'fulfilled',t.lastError);yes(go(s,'record',{id:t.id}));assert.ok(s.stats.gathered>500);assert.ok(s.stats.spent>400);assert.equal(s.campaignCrises.arcs.filter(t=>t.status==='resolved').length,1);roundtrip(s);
});

test('uncommitted responses can be reconsidered; declined disputes retain factual later consequences',()=>{
 const s=water(),t=choose(s,'water-source','deepen');yes(go(s,'reconsider',{id:t.id}));assert.equal(t.stage,0);assert.equal(t.branch,null);yes(go(s,'branch',{id:t.id,branch:'relocate'}));yes(go(s,'decline',{id:t.id}));tick(s,180);assert.equal(campaignCrisesView(s).available.find(a=>a.id===t.id).callbackReady,true);yes(go(s,'callback',{id:t.id}));assert.match(t.callbackText,/left this undertaking unresolved/);assert.match(t.callbackText,/agreement is now active/);roundtrip(s);
});

test('restoration cannot forge the civic speaker, native payments or thirty-second proof',()=>{
 const s=water(),t=choose(s,'water-source','relocate');yes(go(s,'commit',{id:t.id}));tick(s,30);yes(go(s,'record',{id:t.id}));roundtrip(s);
 for(const mutate of [x=>x.arcs[0].actorId='renewal',x=>x.arcs[0].serviceSeconds=0,x=>x.arcs[0].receipts[0].paid=99,x=>x.arcs[0].receipts[0].partnerPaid=100,x=>x.arcs[0].evidenceId=s.governance.agreements[0].id]){const raw=structuredClone(s.campaignCrises);mutate(raw);assert.throws(()=>restoreCampaignCrises(raw,s));}
});

test('a lost speaker is never narrated as a fresh arrival, and an already moved source cannot be charged twice',()=>{
 const s=prepared();s.campaign.city.status='sheltered';s.campaign.city.arrears=35;yes(go(s,'open',{id:'shelter-exit'}));at(s,'metropolis').owned=false;const v=campaignCrisesView(s);assert.match(v.selected.body,/original living place was lost/);assert.doesNotMatch(v.selected.body,/Mara arrives/);assert.deepEqual(v.selected.branches,[]);
 const w=water(),t=choose(w,'water-source','relocate');yes(act(w,'water-service-relocate',{siteId:t.otherId}));const before=at(w,t.otherId).biomass;assert.equal(go(w,'commit',{id:t.id}).ok,false);assert.equal(at(w,t.otherId).biomass,before);assert.equal(t.receipts.length,0);
});

test('an old Rainwood invitation cannot command a newly delegated body',()=>{
 const s=forest(),t=choose(s,'rainwood-appetite','consume'),policy=s.campaign.policies.feed;daughter(s,'forest');assert.equal(go(s,'commit',{id:t.id}).ok,false);assert.equal(s.campaign.policies.feed,policy);assert.match(campaignCrisesView(s).selected.body,/another mind/);tick(s);assert.equal(t.resolution,'interrupted');roundtrip(s);
});

test('a terminal convoy with no arrivals records failure instead of waiting for impossible later arrivals',()=>{
 const s=prepared();s.campaign.city.status='sheltered';s.campaign.city.arrears=35;const t=choose(s,'shelter-exit','depart');yes(go(s,'commit',{id:t.id}));const p=s.institutions.projects.find(p=>p.id===t.receipts[0].id);p.status='completed';p.progress=120;p.endedAt=s.elapsed;p.movedPopulation=0;tick(s);assert.equal(t.status,'ready');assert.equal(t.resolution,'interrupted');assert.match(t.lastError,/without a recorded arrival/);roundtrip(s);
});
