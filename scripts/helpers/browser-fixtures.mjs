// Explicitly prepared UI scenarios. These are not earned campaign evidence.
// Economies/anatomy may be staged; transitions under test still use public commands.
import assert from 'node:assert/strict';
import {createGame,act,getView,restoreGame} from '../../src/engine.js';
import {vesselById} from '../../src/fleet-state.js';
import {waitableProjects} from '../../src/project-wait.js';
import {mobileBody,anatomy,command,run,site} from '../../tests/helpers/mobility-fixture.js';
import {paidGroup} from '../../tests/helpers/force-fixtures.js';
import {preparedHostileShoreUI} from '../../tests/helpers/prepared-hostile-shore-ui.js';
import {createLifeStory} from '../../src/life-story.js';
import {lifeBodyPanel} from '../../src/life-body-ui.js';
import {lifeStoryPanel,lifeStoryMoment} from '../../src/life-story-ui.js';
import {lifePoliticsPanel} from '../../src/life-politics-ui.js';
import {lifeWorldPanel} from '../../src/life-world-ui.js';
import {lifeRhythmPanel,lifeRhythmCodaPanel} from '../../src/life-rhythm-ui.js';

// The exact values submitted through the visible standing-order form. Every
// fixture remains paused: configuration is not evidence of executed logistics.
export const LIFE_UI_ORDER=Object.freeze({id:'life-rhythm-transport',siteId:'orbital',targetId:'hollow',reserve:240,vesselReserve:275,amount:137,maxRuns:3,budget:1234});
export function prepareLifeBrowserFixture(mature){
  const state=copy(mature);state.selectedSite='hollow';
  // An explicitly prepared unanswered correspondence, not an earned encounter.
  state.lifeStory=createLifeStory();state.campaign.factions.cities.giftCooldown=0;
  const view=getView(state,{includePlanning:false});
  assert(view.lifeStory.threads.find(t=>t.id==='contact').available);
  assert.equal(view.lifeWorld.discoveries.find(d=>d.id==='osmotic_memory').disabledReason,'');
  assert.deepEqual(view.lifeBody.availableScales,['local','planetary','stellar']);
  return {state:checked(state),order:{...LIFE_UI_ORDER,vesselId:state.fleet.selectedVesselId},storyChoice:'contact-introduction:gift',storyTitle:'A return address',discoveryId:'osmotic_memory'};
}

const copy=state=>structuredClone(state);
function checked(state){
  state.paused=true;
  const serialized=JSON.parse(JSON.stringify(state));
  assert.equal(serialized.version,21);
  assert.deepEqual(restoreGame(copy(serialized)),serialized,'Every prepared browser input must pass native restoration');
  return state;
}
function growing(){
  const s=createGame();
  s.flags={encounter:true,echo:true,pactOffered:true};s.actors.directorate.defeated=true;
  site(s,'hollow').biomass=1000;
  anatomy(s,'hollow',{senses:1,cortex:2,collector:2});
  const scout=paidGroup(s,'scout','hollow',{biomass:8});
  command(s,'build',{id:'feeder'});
  return {state:s,scoutId:scout.id,feederId:s.projects[0].id};
}
export function prepareBrowserFixtures(){
  const mature=checked(mobileBody());
  const inheritance=copy(mature);inheritance.campaign.act=5;inheritance.late.mother.stage='contact';inheritance.motherContact=true;checked(inheritance);
  const movement=growing();checked(movement.state);
  const stopped=growing();anatomy(stopped.state,'hollow',{cortex:8,collector:0});checked(stopped.state);
  const interrupted=growing();interrupted.state.actors.directorate.defeated=false;interrupted.state.actors.directorate.awareness=true;interrupted.state.actors.directorate.assault=2;interrupted.state.actors.directorate.knownSites=['hollow'];checked(interrupted.state);
  const fleet=copy(mature);fleet.paused=false;
  const firstId=fleet.fleet.selectedVesselId;
  const secondId=command(fleet,'fleet-build',{role:'carrier',siteId:'orbital'}).vesselId;run(fleet,180);
  assert(vesselById(fleet,secondId).body.built);
  command(fleet,'mobility-pack',{organId:'reef',siteId:'orbital'});run(fleet,60);
  const cargoId=fleet.mobility.cargo[0].id;
  const group=paidGroup(fleet,'warden','orbital',{biomass:20});command(fleet,'group-embark',{groupId:group.id});
  command(fleet,'fleet-transfer',{vesselId:firstId,targetVesselId:secondId,kind:'group',groupId:group.id});
  command(fleet,'ark-load',{id:'people'});
  command(fleet,'fleet-load',{vesselId:firstId,amount:1800,reserve:0});
  command(fleet,'fleet-load',{vesselId:secondId,amount:900,reserve:0});
  // A real paid passage establishes the first vessel's shore; the second stays
  // at the orbital port. The browser must then unload physically carried stock.
  command(fleet,'fleet-voyage',{vesselId:firstId,targetId:'cinderbelt'});run(fleet,240);
  assert.equal(vesselById(fleet,firstId).body.location,'cinderbelt');assert(site(fleet,'cinderbelt').owned);
  assert.equal(vesselById(fleet,secondId).body.location,'orbital');checked(fleet);
  const ending=copy(fleet);command(ending,'name',{name:'Tidemark'});
  // Stage a terminal snapshot for epilogue rendering, explicitly not an earned
  // finale. Legacy outcome carries no fabricated configuration qualification.
  ending.campaign.act=5;ending.event=null;ending.late.mother.stage='contact';ending.motherContact=true;
  ending.late.outcome={resolution:'separate',legacy:true,configuration:{...ending.campaign.policies},configurations:[],inheritance:{...ending.late.inheritance},siteId:'cinderbelt',time:ending.elapsed};
  ending.ending={kind:'inheritance',title:'Begin beyond her reach',body:'Prepared terminal UI snapshot; no earned campaign claim.'};checked(ending);
  const hostileShore=preparedHostileShoreUI();checked(hostileShore.state);
  return {mature,inheritance,movement,stopped,interrupted,fleet:{state:fleet,firstId,secondId,cargoId,groupId:group.id},ending,hostileShore,life:prepareLifeBrowserFixture(mature)};
}

// Executable without a browser to validate fixture/action contracts. These
// checks never count as browser coverage in result.json.
export function verifyBrowserFixtureContracts(f){
  const move=copy(f.movement.state);const original=site(move,'hollow').biomass;
  command(move,'group-supply',{groupId:f.movement.scoutId,amount:30});
  assert.equal(site(move,'hollow').biomass,original-30);
  command(move,'explore',{siteId:'marsh'});
  const target=waitableProjects(move).find(p=>p.record.kind==='explore');assert(target);
  assert.equal(move.projects.length,2,'The unrelated feeder must finish before the chosen exploration');
  const wait=act(move,'wait-project',{id:target.ref});assert.equal(wait.completed,true,wait.message);
  assert(site(move,'marsh').discovered);assert.equal(site(move,'hollow').organs.feeder,1);
  command(move,'group-move',{groupId:f.movement.scoutId,siteId:'marsh'});checked(move);
  for(const fixture of [f.stopped,f.interrupted]){
    const s=copy(fixture.state),result=act(s,'wait-project',{id:`project:${fixture.feederId}`});
    assert.equal(result.interrupted,true,result.message);assert.equal(site(s,'hollow').organs.feeder,0);
    if(fixture===f.stopped)assert.equal(s.elapsed,0);else{assert.equal(s.event?.title,'They have found a body.');assert(s.elapsed<14);}
    checked(s);
  }
  assert.equal(f.stopped.state.elapsed,0);
  const fleet=copy(f.fleet.state),first=vesselById(fleet,f.fleet.firstId),shore=site(fleet,first.body.location),total=shore.biomass+first.body.biomass;
  command(fleet,'ark-unload',{amount:200});assert.equal(shore.biomass+first.body.biomass,total);checked(fleet);
  command(fleet,'fleet-select',{vesselId:f.fleet.secondId});
  assert.equal(getView(fleet).mobility.cargo.length,0);checked(fleet);
  verifyLifeBrowserFixtureContracts(f.life,f.ending);
  return {passed:true,saveVersion:21,prepared:true,browserChecksRun:false,campaignAcceptance:false,lifeScenarios:LIFE_BROWSER_SCENARIOS,scenarios:['two-project selected wait','stopped wait','decision interruption','contextual provision/explore/move','two paid vessel manifests','paid voyage and shore unload','named prepared ending']};
}


export const LIFE_BROWSER_SCENARIOS=Object.freeze([
  'Life navigation and unified commitments',
  'local, planetary and stellar actual anatomy selection, Enter and Space',
  'exact standing-order form configuration, interruption, save and reload',
  'story pending reload, free defer, paid choice and repeated click',
  'paid wider-world discovery start, duplicate rejection and cancel refund',
  'political planning, revisable policy and paid dilemma controls',
  'post-ending personal coda choice, duplicate rejection and reload',
  'authentic published v0.18 schema-17 memory migration',
]);

// Browser-free render/command contracts catch bad fixture assumptions before
// browser CI. These are never reported as successful browser interactions.
export function verifyLifeBrowserFixtureContracts(life,ending){
  const original=life.state,view=getView(original,{includePlanning:false});
  const rendered=[lifeStoryPanel(original,view),lifePoliticsPanel(original,view),lifeWorldPanel(original,view),lifeRhythmPanel(original,view)];
  assert.match(rendered[0],/People and unfinished situations/);
  assert.match(rendered[1],/data-life-form="life-politics-start"/);
  assert.match(rendered[1],/data-life-form="life-politics-policy"/);
  assert.match(rendered[1],/data-life-form="life-politics-dilemma"/);
  assert.equal((rendered[2].match(/data-key="world-discovery-/g)||[]).length,9);
  assert.equal((rendered[3].match(/data-life-form="life-rhythm-configure"/g)||[]).length,5);
  for(const scale of ['local','planetary','stellar']){
    const s=copy(original);command(s,'life-body-scale',{id:scale});const body=getView(s,{includePlanning:false}).lifeBody;
    assert(body.nodes.length>0);const node=body.nodes.find(n=>n.kind==='organ'||n.kind==='vessel')||body.nodes.at(-1);
    command(s,'life-body-inspect',{id:node.id});const inspected=getView(s,{includePlanning:false});
    assert.equal(inspected.lifeBody.selectedId,node.id);assert.equal(s.lifeBody.selectedId,node.id);
    const html=lifeBodyPanel(s,inspected);assert.match(html,new RegExp(`data-scale="${scale}"`));
    assert.match(html,/data-action="life-body-inspect"[^>]*role="button" tabindex="0"/);
    assert.match(html,/Selected anatomy dependencies/);checked(s);
  }
  const ordered=copy(original),orderBefore=copy(ordered);
  command(ordered,'life-rhythm-configure',life.order);const order=ordered.lifeRhythm.orders.find(o=>o.id===life.order.id);
  for(const [key,value]of Object.entries(life.order))assert.deepEqual(order[key],value,`Exact form field ${key}`);
  assert.equal(order.enabled,false);assert.equal(order.runs,0);assert.equal(order.spent,0);
  assert.deepEqual(ordered.sites,orderBefore.sites);assert.deepEqual(ordered.fleet,orderBefore.fleet);checked(ordered);
  const orderHtml=lifeRhythmPanel(ordered,getView(ordered,{includePlanning:false}));
  assert.match(orderHtml,/<option value="240" selected>/);assert.match(orderHtml,/name="amount" type="number" value="137"/);
  const deferred=copy(original);command(deferred,'life-story-open',{id:'contact'});checked(deferred);
  assert.match(lifeStoryMoment(deferred,getView(deferred,{includePlanning:false})),/data-action="life-story-defer"[^>]*>Set aside and return to the world<\/button>/);
  command(deferred,'life-story-defer');assert.equal(deferred.lifeStory.pending,null);assert.equal(deferred.lifeStory.records.length,0);
  assert.equal(deferred.stats.spent,original.stats.spent);assert.deepEqual(deferred.sites,original.sites);checked(deferred);
  const paid=copy(original);command(paid,'life-story-open',{id:'contact'});command(paid,'life-story-choice',{id:life.storyChoice});
  assert.match(lifeStoryPanel(paid,getView(paid,{includePlanning:false})),/1 encounter recorded/);
  assert.equal(paid.lifeStory.records.length,1);assert.equal(paid.lifeStory.records[0].paid,60);
  assert.equal(site(paid,'hollow').biomass,site(original,'hollow').biomass-60);
  assert.equal(paid.campaign.factions.cities.biomass,original.campaign.factions.cities.biomass+60);
  const paidOnce=copy(paid);assert.equal(act(paid,'life-story-choice',{id:life.storyChoice}).ok,false);assert.deepEqual(paid,paidOnce);checked(paid);
  const world=copy(original);command(world,'life-world-research',{id:life.discoveryId,siteId:'hollow'});
  assert.equal(world.lifeWorld.jobs.length,original.lifeWorld.jobs.length+1);const job=world.lifeWorld.jobs.at(-1);
  assert.equal(job.target,life.discoveryId);assert.equal(job.cost,75);assert.equal(job.progress,0);
  assert.equal(site(world,'hollow').biomass,site(original,'hollow').biomass-75);
  assert.equal(act(world,'life-world-research',{id:life.discoveryId,siteId:'hollow'}).ok,false);checked(world);
  command(world,'life-world-cancel',{id:job.id});assert.equal(job.status,'cancelled');assert.equal(job.refund,75);
  assert.equal(site(world,'hollow').biomass,site(original,'hollow').biomass);assert.equal(world.lifeWorld.discoveries.length,0);
  const cancelled=copy(world);assert.equal(act(world,'life-world-cancel',{id:job.id}).ok,false);assert.deepEqual(world,cancelled);checked(world);
  const political=copy(original);command(political,'life-politics-start',{path:'host',sourceId:'hollow'});
  assert.equal(political.lifePolitics.projects.host.stage,0);assert.equal(site(political,'hollow').biomass,site(original,'hollow').biomass-40);
  const planned=copy(political);assert.equal(act(political,'life-politics-start',{path:'host',sourceId:'hollow'}).ok,false);assert.deepEqual(political,planned);
  command(political,'life-politics-policy',{id:'harvest',choice:'pulse',siteId:'hollow'});
  command(political,'life-politics-policy',{id:'harvest',choice:'measured',siteId:'hollow'});
  assert.equal(political.lifePolitics.policies.harvest.choice,'measured');
  command(political,'life-politics-dilemma',{path:'host',choice:'keepers',siteId:'hollow'});
  assert.equal(political.lifePolitics.dilemmas.host.cost,80);assert.equal(site(political,'hollow').biomass,site(original,'hollow').biomass-120);
  assert.equal(act(political,'life-politics-dilemma',{path:'host',choice:'keepers',siteId:'hollow'}).ok,false);checked(political);
  const coda=copy(ending),beforeCoda=copy(coda);assert.match(lifeRhythmCodaPanel(coda,getView(coda,{includePlanning:false})),/life-rhythm-coda/);
  command(coda,'life-rhythm-coda',{id:'remember'});assert.equal(coda.lifeRhythm.coda.choice,'remember');
  assert.deepEqual(coda.ending,beforeCoda.ending);assert.deepEqual(coda.late.outcome,beforeCoda.late.outcome);assert.deepEqual(coda.sites,beforeCoda.sites);
  const remembered=copy(coda);assert.equal(act(coda,'life-rhythm-coda',{id:'witness'}).ok,false);assert.deepEqual(coda,remembered);checked(coda);
  assert.doesNotMatch(lifeRhythmCodaPanel(coda,getView(coda,{includePlanning:false})),/data-action="life-rhythm-coda"/);
  return {passed:true,prepared:true,browserChecksRun:false,campaignAcceptance:false,scenarios:LIFE_BROWSER_SCENARIOS};
}

export function verifyPublishedLifeMigration(raw,migrated=restoreGame(copy(raw))){
  assert.equal(raw.version,17,'The actual published v0.18 fixture uses schema 17');
  assert.equal(migrated.version,21);
  for(const key of ['elapsed','sites','organs','stats','projects','discoveries','forces','fleet','governance','origins'])assert.deepEqual(migrated[key],raw[key],`Published migration preserves ${key}`);
  assert.equal(migrated.lifeWorld.origin.initialized,false,'Migration must not impose new birthplace conditions');
  assert.equal(migrated.lifeWorld.jobs.length,0);assert.equal(migrated.lifeWorld.discoveries.length,0);assert.equal(migrated.lifeWorld.assets.length,0);
  assert.equal(migrated.lifeStory.records.length,0);assert.equal(migrated.lifeStory.pending,null);assert(migrated.lifeStory.threads.every(t=>t.status==='unmet'));
  assert.equal(Object.keys(migrated.lifePolitics.projects).length,0);assert.equal(migrated.lifePolitics.claims.length,0);
  assert(migrated.lifeRhythm.orders.every(o=>!o.enabled&&o.runs===0&&o.spent===0));
  assert.equal(migrated.lifeBody.layouts.length,0);assert.equal(migrated.lifeBody.jobs.length,0);
  checked(migrated);
  return {passed:true,fromRelease:'0.18.0',fromSchema:17,toSchema:21,browserChecksRun:false};
}
