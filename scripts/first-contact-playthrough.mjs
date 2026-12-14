#!/usr/bin/env node
/** Public actions only, .25s native steps, immutable v0.36 parent, no assistance. */
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {visiblePlanningPlans} from '../src/progressive-ui.js';
import {createFirstContactSession,conservationSnapshot} from './helpers/first-contact-continuation.mjs';
export const FIRST_CONTACT_POLICIES=['consume-prepare','consume-evade','precontact-evade','witnessed-conceal','witnessed-prepare','active-preparation','sense-warning'];
const close=(a,b,label)=>assert.ok(Math.abs(a-b)<1e-8,`${label}: ${a} != ${b}`);
export function runFirstContact(options={}){
 const policy=options.policy||'consume-prepare';assert.ok(FIRST_CONTACT_POLICIES.includes(policy),`Unknown policy ${policy}`);
 const h=createFirstContactSession({...options,policy});let lastPhase=null,lastOrgans={},lastDiscoveries=[],lastCreatures={},lastSites=new Set(h.state.sites.filter(x=>x.discovered).map(x=>x.id)),decided=false,nextPlan=0,initialLead=null,concealed=false,sensesStarted=false;
 const cmd=(action,payload)=>{const r=h.command(action,payload);assert.ok(r.ok,`${action}: ${r.message}`);return r;};
 const mark=(name,save=true)=>h.mark(name,{save});
 const atomicChoice=id=>{const before=conservationSnapshot(h.state);cmd('choice',{id});const after=conservationSnapshot(h.state);assert.deepEqual(after.population,before.population,'Choice must not debit unrelated residents or create captives');assert.deepEqual(after.feedstock,before.feedstock,'Visitor is not ground feedstock');if(id==='attack'){close(after.biomass-before.biomass,45,'Exactly one visitor material credit');close(after.totalGathered-before.totalGathered,45,'Total gathered credit');close(after.gathered-before.gathered,45,'Gathered ledger credit');assert.equal(after.lifeReceipts.length,before.lifeReceipts.length+1);const r=after.lifeReceipts.at(-1);assert.equal(r.sourceSystem,'encounter');assert.equal(r.sourceId,'first-visitor');assert.equal(r.people,1);assert.equal(r.outcome,'consumed');assert.equal(after.consumption.deaths,1);assert.equal(after.consumption.yieldedKg,45);}else{close(after.biomass-before.biomass,0,'Live visitor produces no food');assert.equal(after.lifeReceipts.length,before.lifeReceipts.length);}mark(id==='attack'?'consumed-report':'witnessed-location');h.reload();const baseline=JSON.stringify(h.state),rejected=h.command('choice',{id:'attack'},false);assert.equal(rejected.ok,false);assert.equal(JSON.stringify(h.state),baseline,'Repeated attack without a visitor changes nothing');};
 const maybeBuild=id=>{const v=h.view(),q=v.organs.find(x=>x.id===id);if(q&&!q.disabledReason&&!h.state.projects.some(x=>x.kind==='build'&&x.target===id)){cmd('build',{id});return true;}return false;};
 const prepare=()=>{const s=h.state,t=h.site();if(['witnessed-prepare','active-preparation'].includes(policy)&&t.organs.feeder<2&&!s.projects.some(p=>p.target==='feeder')){if(maybeBuild('feeder'))return;}
  for(const id of ['senses','cortex'])if(!t.organs[id]){if(!s.projects.some(p=>p.target===id))maybeBuild(id);return;}
  if(!s.discoveries.includes('defense')){if(!s.projects.some(p=>p.target==='defense')){const q=h.view().discoveries.find(x=>x.id==='defense');if(q&&!q.disabledReason)cmd('research',{id:'defense'});}return;}
  if(t.organs.shell<2&&!s.projects.some(p=>p.target==='shell')){if(maybeBuild('shell'))return;}
  if(policy==='active-preparation'&&t.organs.shell+s.projects.filter(p=>p.kind==='build'&&p.target==='shell').length>=2){
   let v=h.view();
   if(!s.discoveries.includes('rooting')&&!s.projects.some(p=>p.target==='rooting')){const q=v.discoveries.find(x=>x.id==='rooting');if(q&&!q.disabledReason){mark('next-objective-offered');const ui=h.view({includePlanning:true}),visible=visiblePlanningPlans(s,ui).some(x=>x.key==='research:rooting');assert.ok(visible,'Patterns must actually offer More than one body');h.interfaceEvidence.push({at:s.elapsed,segmentSeconds:h.elapsed,action:'research',id:'rooting',visibleIn:'Patterns',visible,objective:ui.objective});cmd('research',{id:'rooting'});return;}}
   if(!s.creatures.scout&&!s.projects.some(p=>p.kind==='creature'&&p.target==='scout')){const q=v.creatures.find(x=>x.id==='scout');if(q&&!q.disabledReason){const ui=h.view({includePlanning:true}),visible=visiblePlanningPlans(s,ui).some(x=>x.key==='creature:scout');assert.ok(visible,'Territory must actually offer Farwalker');h.interfaceEvidence.push({at:s.elapsed,segmentSeconds:h.elapsed,action:'creature',id:'scout',visibleIn:'Territory',visible,objective:ui.objective});cmd('creature',{id:'scout'});return;}}
   if(s.creatures.scout&&!s.sites.find(x=>x.id==='marsh').discovered&&!s.projects.some(p=>p.kind==='explore')){const q=v.siteActions.marsh?.explore;if(q&&!q.disabledReason){const ui=h.view({includePlanning:true}),visible=visiblePlanningPlans(s,ui).some(x=>x.key==='explore:marsh');assert.ok(visible,'Territory must offer adjacent exploration');h.interfaceEvidence.push({at:s.elapsed,segmentSeconds:h.elapsed,action:'explore',id:'marsh',visibleIn:'Territory',visible,objective:ui.objective});cmd('explore',{siteId:'marsh'});return;}}
  }
 };
 try{
  mark('parent');
  while(true){const s=h.state,t=h.site(),phase=s.firstContact?.phase||null;
   if(phase!==lastPhase){lastPhase=phase;if(phase){mark(({approach:'trail-warning',quiet:'lost-approach',contact:'encounter',search:'paid-search',evaded:'evaded-search',located:'located-body'})[phase]||`phase-${phase}`);if(phase==='approach'&&initialLead===null)initialLead=s.firstContact.leadSeconds;}}
   for(const [id,count]of Object.entries(t.organs))if(count>(lastOrgans[id]||0)&&id!=='feeder')mark(`completed-${id}-${count}`);lastOrgans={...t.organs};
   for(const id of s.discoveries)if(!lastDiscoveries.includes(id))mark(`discovered-${id}`);lastDiscoveries=[...s.discoveries];
   for(const [id,count]of Object.entries(s.creatures))if(count>(lastCreatures[id]||0))mark(`completed-creature-${id}-${count}`);lastCreatures={...s.creatures};
   for(const site of s.sites)if(site.discovered&&!lastSites.has(site.id)){mark(`explored-${site.id}`);lastSites.add(site.id);}
   if(phase==='search'&&s.actors.directorate.investigation<=120)mark('mid-search');
   if(s.event){
    if(s.event.id==='encounter'&&!decided){
     if(policy==='sense-warning'){assert.ok(t.organs.senses>0);assert.ok(s.firstContact.leadSeconds>initialLead*1.5);return h.finish('Longer warning reached a visitor with paid completed senses');}
     assert.notEqual(policy,'precontact-evade','Visitor reached body despite precontact concealment');decided=true;
     atomicChoice((policy.startsWith('witnessed')||policy==='active-preparation')?'display':'attack');
     if(policy==='consume-evade'||policy==='witnessed-conceal')cmd('stance',{id:'conceal'});
     if(['witnessed-prepare','active-preparation'].includes(policy))cmd('stance',{id:'growth'});
    }else if(s.event.id==='assault'){
     mark('assault-prepared');assert.ok(['consume-prepare','witnessed-prepare','active-preparation'].includes(policy),'Unexpected assault before intended milestone');assert.equal(t.organs.shell,2,'Both real shells must finish before assault');assert.match(s.event.choices.find(x=>x.id==='stand').description,/can withstand/);cmd('choice',{id:'stand'});assert.equal(s.ending,null);assert.equal(s.actors.directorate.defeated,true);assert.equal(s.stats.assaultsSurvived,1);mark('survived-assault');h.reload();return h.finish('Prepared body survives the real first assault');
    }else if(s.event.id==='community-hunt'){
     // A recurring route can reach the same body while the already-paid legacy
     // response is pending. Resolve that real decision without replaying a meal.
     const before=conservationSnapshot(s),caseId=s.event.caseId;
     cmd('choice',{id:'withdraw'});const after=conservationSnapshot(s);
     assert.deepEqual(after.population,before.population,'Recurring withdrawal cannot debit residents or create captives');
     assert.deepEqual(after.lifeReceipts,before.lifeReceipts,'Recurring withdrawal cannot record a meal or death');
     assert.deepEqual(after.consumption,before.consumption,'The first visitor outcome remains exact');
     close(after.totalGathered,before.totalGathered,'Withdrawal produces no food');
     assert.equal(s.communityHunting.cases.find(c=>c.id===caseId).outcome,'avoided');
    }else throw Error(`Unplanned ${s.event.id} decision boundary`);
   }
   if(policy==='consume-evade'&&phase==='evaded'){assert.equal(s.actors.directorate.awareness,false);assert.deepEqual(s.actors.directorate.knownSites,[]);assert.equal(s.encounterConsumption.deaths,1);assert.equal(s.firstContact.suppliesCommitted,40);h.reload();return h.finish('Missing-person search loses the trail without erasing the death');}
   if(policy==='witnessed-conceal'&&phase==='located'){assert.ok(s.actors.directorate.knownSites.includes(t.id));assert.equal(s.actors.directorate.awareness,true);assert.ok(s.actors.directorate.assault>0);assert.equal(s.encounterConsumption,null);h.reload();return h.finish('Concealment does not erase a witnessed location');}
   if(['precontact-evade','sense-warning'].includes(policy)&&!concealed&&s.firstContact?.progress>=10){const before=h.view().siteRates[t.id].gather;cmd('stance',{id:'conceal'});const after=h.view().siteRates[t.id].gather;close(after,before*.62,'Concealment actual organ-food cost');mark('paid-intake-tradeoff');concealed=true;}
   if(policy==='precontact-evade'&&concealed&&phase==='quiet'){const e=s.elapsed,stock=t.biomass;h.until(state=>state.elapsed>=e+30,'30 seconds of quiet feeding');assert.equal(s.event,null);assert.ok(!s.flags.encounter);assert.equal(s.firstContact.phase,'quiet');assert.ok(t.biomass>stock,'Concealed feeding remains viable, at a reduced rate');mark('quiet-feeding');return h.finish('Approach reversed before any visitor, while reduced feeding continues');}
   if(policy==='sense-warning'&&concealed&&!sensesStarted&&s.elapsed>=nextPlan){nextPlan=s.elapsed+1;const q=h.view().organs.find(x=>x.id==='senses');if(q&&!q.disabledReason){cmd('build',{id:'senses'});sensesStarted=true;cmd('stance',{id:'balanced'});}}
   if(decided&&['consume-prepare','witnessed-prepare','active-preparation'].includes(policy)&&s.elapsed>=nextPlan){nextPlan=s.elapsed+1;prepare();}
   h.tick();
  }
 }catch(error){return h.finish('Stopped safely at a blocked boundary',error);}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){const options=Object.fromEntries(process.argv.slice(2).map(x=>x.replace(/^--/,'').split('=')));for(const key of Object.keys(options))assert.ok(['policy','output','seconds','wall','seed','requireFrozen','startCheckpointId'].includes(key),`Unknown option ${key}`);for(const key of ['seconds','wall','seed'])if(options[key])options[key]=Number(options[key]);options.requireFrozen=options.requireFrozen==='true';const result=runFirstContact(options);console.log(JSON.stringify({...result,parent:result.parent.id,milestones:result.milestones.map(x=>({name:x.name,seconds:x.segmentSeconds,reserveKg:x.reserveKg})),commands:undefined,checkpoints:undefined,final:undefined},null,2));if(!result.successful)process.exitCode=1;}
