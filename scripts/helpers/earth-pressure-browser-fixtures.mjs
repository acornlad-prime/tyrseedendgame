// Prepared v0.27 interface inputs. Starting anatomy and geography are explicit
// fixtures; campaigns, civic payments and living cohorts use public commands.
// This is a native-cost/save/UI proof, not an earned campaign or pacing result.
import assert from 'node:assert/strict';
import {createGame,restoreGame,getView,act,step,ORGANS,SAVE_VERSION} from '../../src/engine.js';
import {createWaterServiceAgreement} from '../../src/governance.js';
import {baseRegionalDevelopmentEffects} from '../../src/regional-development.js';
import {livingPlanetTick} from '../../src/living-planet.js';
import {earthPressureStoryTick} from '../../src/earth-pressure-story.js';
import {paidGroup} from '../../tests/helpers/force-fixtures.js';
import {run} from '../../tests/helpers/mobility-fixture.js';
const at=(s,id)=>s.sites.find(t=>t.id===id);
const command=(s,action,payload={})=>{const result=act(s,action,payload);assert(result.ok,`${action}: ${result.message||result.reason}`);return result;};
function snapshot(s){s.paused=true;command(s,'speed',{value:1});assert.equal(s.event,null);assert.equal(s.lifeStory.pending,null);const raw=JSON.parse(JSON.stringify(s));assert.equal(raw.version,SAVE_VERSION);assert.deepEqual(restoreGame(structuredClone(raw)),raw);return raw;}
function prepared(){
 const s=createGame('hollow',{initializeMicrobial:false});s.campaign.act=2;s.discoveries.push('rooting','defense','sovereignty');s.event=null;s.paused=false;s.flags.encounter=true;s.lifeStory.pending=null;
 for(const siteId of ['hollow','quarry','ridge']){const t=at(s,siteId);Object.assign(t,{owned:true,discovered:true,biomass:3000,reserve:40});for(const [id,n]of Object.entries({cortex:2,senses:1,collector:4})){t.organs[id]=n;t.organCosts[id]=Array.from({length:n},(_,i)=>Math.ceil(ORGANS.find(o=>o.id===id).cost*1.25**i));}}
 Object.assign(at(s,'marsh'),{owned:false,discovered:true,owner:'cities',population:100,industry:8});Object.assign(at(s,'reservoir'),{discovered:true,owner:'cities',population:100,industry:8});
 Object.assign(s.hungerSovereignty,{strategy:'conversion',government:'unified',strategyOrigin:'legacy',governmentOrigin:'legacy'});return s;
}
function regionalPrepared(){
 const s=prepared(),t=at(s,'city');Object.assign(t,{owned:true,discovered:true,owner:'cities',administration:'negotiated',population:180,biomass:3000,reserve:40,industry:4});
 t.organs=structuredClone(at(s,'ridge').organs);t.organCosts=structuredClone(at(s,'ridge').organCosts);t.organs.feeder=1;t.organCosts.feeder=[ORGANS.find(o=>o.id==='feeder').cost];
 createWaterServiceAgreement(s,'hollow');s.campaign.factions.cities.relation=40;s.discoveries.push('language');s.selectedSite='city';
 // Advance the existing ecological owner through its measured day. No arrival,
 // cycle, completed work, receipt or promise is inserted into the fixture.
 s.elapsed+=60;livingPlanetTick(s,{},60,{baseRegionalDevelopmentEffects});earthPressureStoryTick(s,{},60,{nativeTargetVisible:()=>true});return s;
}
export function prepareEarthPressureBrowserFixtures(){
 const campaign=prepared();paidGroup(campaign,'warden','hollow',{biomass:20});
 const campaignState=snapshot(campaign),begin=getView(campaignState,{includePlanning:false}).predatoryCampaign.targets.find(t=>t.id==='marsh')?.begin;
 assert(begin?.ok,begin?.reason||'The real campaign opening must be visible');
 const pressureCampaign={state:campaignState,action:begin.action,payload:begin.payload,confirmation:begin.confirmation,cost:begin.cost};
 const political=structuredClone(campaignState);command(political,begin.action,{...begin.payload,confirm:true});political.paused=false;step(political,1);political.event=null;political.lifeStory.pending=null;political.selectedSite='marsh';
 // One prepared introductory interruption is cleared in Node, never in-browser.
 const politicsState=snapshot(political),p=getView(politicsState,{includePlanning:false}).earthPolitics,group=p.sites.find(t=>t.siteId==='marsh')?.constituencies.find(g=>g.role==='science'&&g.actorId==='cities'),respond=group?.actions.find(a=>a.action==='life-earth-politics-respond');
 assert(respond&&respond.reason==='',respond?.reason||'The witnessed paid response must be visible');
 const pressurePolitics={state:politicsState,action:respond.action,payload:respond.payload,confirmation:respond.confirmation,cost:respond.cost,groupId:group.id,groupName:group.name};
 const interior=prepared(),home=at(interior,'hollow');Object.assign(home,{population:40,industry:8,administration:'rule'});
 command(interior,'life-incorporation-incorporate',{siteId:'hollow',count:4,mode:'forced',confirm:true});
 for(let n=0;n<240&&!interior.hungerIncorporation.batches.some(b=>b.status==='supported');n++){interior.paused=false;run(interior,.5);}
 assert(interior.hungerIncorporation.batches.some(b=>b.status==='supported'),'Real paid living support must finish');
 // The native review records the community's refusal and actual route blocker.
 for(let n=0;n<300&&!interior.predatoryCampaign.communities.some(c=>c.attempts.length);n++){interior.paused=false;run(interior,.5);}
 const interiorState=snapshot(interior),community=getView(interiorState,{includePlanning:false}).predatoryCampaign.communities.find(c=>c.siteId==='hollow');
 assert(community&&community.alive===4);assert(community.attempts.length,'A native civic rescue attempt must be recorded');
 const release=community.actions.find(a=>a.id==='release');assert(release?.ok,release?.reason);
 const pressureInterior={state:interiorState,action:release.action,payload:release.payload,cost:release.cost,communityId:community.id,rescueReason:community.attempts.at(-1).reason};
 const regionalState=snapshot(regionalPrepared()),opened=structuredClone(regionalState),openingId='pressure-antarctic-01';
 assert(getView(regionalState,{includePlanning:false}).earthPressureStory.arrivals.some(a=>a.id===openingId),'Real ecological prerequisite opens the regional encounter');
 command(opened,'earth-pressure-story-open',{id:openingId});const moment=getView(opened,{includePlanning:false}).earthPressureStory.pending,care=moment.choices.find(c=>c.id==='care')?.options.find(o=>o.id==='care');
 assert(care&&care.reason==='',care?.reason||'Current paid care must be available');
 const pressureRegional={state:regionalState,openingId,title:moment.title,action:'earth-pressure-story-choice',payload:{id:'care',option:care.id},confirmation:care.confirmation,cost:care.cost,upkeep:care.upkeep,duration:care.duration};
 const result={pressureCampaign,pressurePolitics,pressureInterior,pressureRegional};verifyEarthPressureBrowserFixtures(result);return result;
}
export function expectedEarthPressureOutcome(fixture){const s=structuredClone(fixture.state);if(fixture.openingId)command(s,'earth-pressure-story-open',{id:fixture.openingId});command(s,fixture.action,{...fixture.payload,...(fixture.confirmation?{confirm:true}:{})});return snapshot(s);}
export function verifyEarthPressureBrowserFixtures(fixtures){
 for(const [id,f]of Object.entries(fixtures)){assert.deepEqual(restoreGame(structuredClone(f.state)),f.state,`${id}: exact native input restore`);const after=expectedEarthPressureOutcome(f);assert.equal(after.elapsed,f.state.elapsed);if(id==='pressureCampaign'){assert.equal(at(after,'hollow').biomass,at(f.state,'hollow').biomass-f.cost);assert.equal(after.predatoryCampaign.campaigns.length,1);assert.equal(after.forces.occupations.length,0);assert.equal(at(after,'marsh').population,100);}if(id==='pressurePolitics'){assert.equal(after.campaign.factions.cities.biomass,f.state.campaign.factions.cities.biomass-f.cost);assert(after.earthPolitics.responses.length>f.state.earthPolitics.responses.length);assert.equal(at(after,'marsh').population,at(f.state,'marsh').population);}if(id==='pressureRegional'){assert.equal(at(after,'city').biomass,at(f.state,'city').biomass-f.cost);assert.equal(f.cost,30);assert.equal(after.livingPlanet.regions.city.care.enabled,true);assert.equal(after.earthPressureStory.records[0].receipt.paid,30);assert.equal(after.earthPressureStory.commitments[0].requiredPaid,2.4);assert.equal(after.earthPressureStory.commitments[0].status,'active');}if(id==='pressureInterior'){assert.equal(after.hungerIncorporation.batches.find(b=>b.id===f.communityId).coercive,false);assert.equal(at(after,'hollow').population,at(f.state,'hollow').population);assert.equal(after.hungerIncorporation.batches.find(b=>b.id===f.communityId).count,4);}}
 return {passed:true,preparedFixtures:true,browserChecksRun:false,campaignAcceptance:false,scenarios:['Paid staged campaign opening and exact save','Witnessed constituent demand and civic payment','Real incorporated community refusal, blocked rescue and release','Ecologically earned regional encounter, paid care and exact commitment save']};
}
