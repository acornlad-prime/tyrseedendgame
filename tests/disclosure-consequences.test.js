import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,step,restoreGame} from '../src/engine.js';
import {regionalTransition} from '../src/campaign.js';
import {announceRevelation,investigationDisclosure,conflictRevelation,restoreRevelation,REVELATION_RESPONSES} from '../src/revelation.js';
const site=(s,id='hollow')=>s.sites.find(t=>t.id===id);
function fixture(){const s=createGame();s.campaign.act=2;s.flags={encounter:true,echo:true,pactOffered:true};s.discoveries=['language','rooting'];Object.assign(site(s,'marsh'),{owned:true,discovered:true,biomass:100});site(s,'marsh').organs.heart=1;site(s,'marsh').organCosts.heart=[100];return s;}
const api={home:s=>site(s),owned:s=>s.sites.filter(t=>t.owned),note:()=>{}};
const relations=s=>Object.fromEntries(Object.entries(s.campaign.factions).map(([id,f])=>[id,f.relation]));
function reveal(cause){const s=fixture();if(cause==='recognition')assert.equal(act(s,'recognize').ok,true);else if(cause==='conflict'){site(s).organs.shell=3;site(s).organCosts.shell=[55,69,86];s.actors.directorate.knownSites=['hollow'];s.actors.directorate.assault=.25;step(s,.25);assert.equal(s.event.id,'assault');assert.equal(act(s,'choice',{id:'stand'}).ok,true);}else{s.exposure=80;s.actors.directorate.supplies-=40;s.actors.directorate.investigation=.25;step(s,.25);}assert.equal(s.campaign.revelation.cause,cause);return s;}
test('three actual discovery routes produce different bounded political receptions',()=>{
 for(const cause of ['recognition','conflict','disclosure']){const s=reveal(cause),receipt=s.campaign.revelation.response;assert.equal(receipt.mode,'applied');for(const r of receipt.relations)assert.equal(r.after-r.before,REVELATION_RESPONSES[cause][r.factionId]);assert.equal(s.campaign.path,null);assert.equal(s.sibling.awakened,false);for(const f of Object.values(s.campaign.factions)){assert.equal(f.treaty,false);assert.deepEqual(f.knownSites,['hollow']);}assert.deepEqual(restoreGame(structuredClone(s)),s);}
 assert.notDeepEqual(relations(reveal('recognition')),relations(reveal('conflict')));assert.notDeepEqual(relations(reveal('conflict')),relations(reveal('disclosure')));
});
test('conflict creates a real negotiation barrier while recognition and disclosure retain a diplomatic route',()=>{
 const conflict=reveal('conflict');act(conflict,'choice',{id:'continue'});assert.match(act(conflict,'treaty',{id:'directorate'}).message,/refuse negotiations/);
 for(const cause of ['recognition','disclosure']){const s=reveal(cause);act(s,'choice',{id:'continue'});const result=act(s,'treaty',{id:'directorate'});assert.equal(result.ok,false);assert.match(result.message,/envoy/);assert.equal(s.campaign.factions.directorate.treaty,false);}
});
test('first reception never creates funds, projects, treaties or material refunds',()=>{
 const s=fixture();site(s).biomass=100;assert.equal(act(s,'build',{id:'feeder'}).ok,true);const stock=s.sites.map(t=>t.biomass),banks=Object.values(s.campaign.factions).map(f=>f.biomass),projects=structuredClone(s.projects),stats=structuredClone(s.stats);assert.equal(announceRevelation(s,'recognition',api,'hollow'),true);assert.deepEqual(s.sites.map(t=>t.biomass),stock);assert.deepEqual(Object.values(s.campaign.factions).map(f=>f.biomass),banks);assert.deepEqual(s.projects,projects);assert.deepEqual(s.stats,stats);assert.ok(Object.values(s.campaign.factions).every(f=>!f.treaty));
});
test('repeated actions, alternate cause attempts and save-resume cannot farm reception',()=>{
 const s=reveal('recognition'),before=relations(s),receipt=structuredClone(s.campaign.revelation);assert.equal(act(s,'recognize').ok,false);s.stats.assaultsSurvived++;s.actors.directorate.knownSites=['hollow'];s.actors.directorate.awareness=true;s.exposure=80;assert.equal(conflictRevelation(s,api,'hollow'),false);assert.equal(investigationDisclosure(s,api),false);assert.deepEqual(relations(s),before);assert.deepEqual(s.campaign.revelation,receipt);const restored=restoreGame(structuredClone(s));assert.equal(announceRevelation(restored,'recognition',api,'hollow'),false);assert.deepEqual(relations(restored),before);
});
test('regional transitions retain their original political effects without a second reception',()=>{
 for(const path of ['partnership','dominion','exodus']){const s=fixture(),before=relations(s);regionalTransition(s,path,api);assert.equal(s.campaign.revelation.response.mode,'regional');assert.deepEqual(s.campaign.revelation.response.relations,[]);for(const [id,f] of Object.entries(s.campaign.factions)){const expected=path==='partnership'?20+(id==='cities'?15:0):path==='dominion'?-10:0;assert.equal(f.relation-before[id],expected);}const after=relations(s);regionalTransition(s,path,api);assert.deepEqual(relations(s),after);}
 const s=reveal('recognition'),before=relations(s),receipt=structuredClone(s.campaign.revelation);regionalTransition(s,'partnership',api);assert.equal(s.campaign.factions.cities.relation-before.cities,35);assert.deepEqual(s.campaign.revelation,receipt);
});
test('destroyed assault site is the evidence; a surviving hidden heart is never disclosed',()=>{
 const s=fixture();s.actors.directorate.knownSites=['hollow'];s.actors.directorate.assault=.25;step(s,.25);assert.equal(s.event.id,'assault');assert.equal(act(s,'choice',{id:'withdraw'}).ok,true);assert.equal(site(s).owned,false);assert.equal(site(s,'marsh').owned,true);assert.equal(s.campaign.revelation.cause,'conflict');assert.equal(s.campaign.revelation.siteId,'hollow');for(const f of Object.values(s.campaign.factions)){assert.deepEqual(f.knownSites,['hollow']);assert.equal(f.knownSites.includes('marsh'),false);}assert.deepEqual(restoreGame(structuredClone(s)),s);
});
test('unsupported conflict and unfinished or uninformed investigation cannot cause political reception',()=>{
 const s=fixture(),before=structuredClone(s);assert.equal(conflictRevelation(s,api,'hollow'),false);assert.equal(investigationDisclosure(s,api),false);assert.deepEqual(s,before);s.stats.assaultsSurvived=1;assert.equal(conflictRevelation(s,api,'marsh'),false);s.exposure=80;s.actors.directorate.awareness=true;s.actors.directorate.knownSites=['hollow'];s.actors.directorate.investigation=90;assert.equal(investigationDisclosure(s,api),false);assert.equal(s.campaign.revelation.cause,null);
});
test('relationship clamps are recorded honestly without hidden excess credit',()=>{
 const s=fixture();s.campaign.factions.cities.relation=98;s.campaign.factions.renewal.relation=100;announceRevelation(s,'recognition',api,'hollow');assert.equal(s.campaign.factions.cities.relation,100);assert.equal(s.campaign.revelation.response.relations.find(r=>r.factionId==='cities').after,100);assert.deepEqual(restoreRevelation(s.campaign.revelation,s),s.campaign.revelation);
});
test('v15 announced history migrates without retroactive politics and remains non-repeatable',()=>{
 const s=fixture();s.campaign.act=3;s.elapsed=10;s.campaign.factions.cities.relation=17;const before=structuredClone(s),old={version:1,cause:'recognition',at:5,siteId:'hollow'},migrated=restoreRevelation(old,s,false,true);assert.deepEqual(s,before);assert.equal(migrated.response.mode,'historical');assert.deepEqual(migrated.response.relations,[]);s.campaign.revelation=migrated;assert.equal(announceRevelation(s,'recognition',api,'hollow'),false);assert.equal(s.campaign.factions.cities.relation,17);assert.deepEqual(restoreRevelation(migrated,s),migrated);assert.throws(()=>restoreRevelation(old,s));
 const early=fixture();early.campaign.revelation=restoreRevelation({version:1,cause:null,at:null,siteId:null},early,false,true);assert.equal(announceRevelation(early,'recognition',api,'hollow'),true);assert.equal(early.campaign.revelation.response.mode,'applied');
});
test('native receipts reject invented factions, repeated changes, invalid magnitudes and migrated rewards',()=>{
 const s=reveal('disclosure');for(const mutate of [x=>x.response.relations[0].after+=1,x=>x.response.relations[0].factionId='sibling',x=>x.response.relations.push(x.response.relations[0]),x=>x.response.mode='historical',x=>x.response.mode='regional',x=>x.response.relations[0].before=Infinity,x=>delete x.response]){const raw=structuredClone(s.campaign.revelation);mutate(raw);assert.throws(()=>restoreRevelation(raw,s));}assert.deepEqual(restoreRevelation(s.campaign.revelation,s),s.campaign.revelation);
});
