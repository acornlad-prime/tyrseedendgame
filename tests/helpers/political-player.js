import assert from 'node:assert/strict';
import { act, getView, restoreGame, ORGANS, DISCOVERIES } from '../../src/engine.js';
import { anatomyBuildReason } from '../../src/anatomy.js';
import { step, resolveSupplementalStory } from './story-driver.js';
import { playStellarJourney, resourceInvariants, exploreToward } from './campaign-player.js';

/** Active-player acceptance driver. All mutations are public player actions or
 * executed time. This is not a human pacing measurement. Branching an earned
 * exported opening preserves its history; no fixtures or balances are injected.
 */
export function continuePoliticalJourney(opening, { maxSeconds = 10000, onProgress } = {}) {
  let state = restoreGame(structuredClone(opening.state || opening));
  const start = state.elapsed, milestones = [], blockers = new Map();
  const site = id => state.sites.find(s => s.id === id);
  const ownMind = id => state.campaign.daughters.find(d=>['entrusted','independent'].includes(d.status)&&d.holdings.includes(id));
  const organById = new Map(ORGANS.map(o=>[o.id,o])), discoveryById = new Map(DISCOVERIES.map(d=>[d.id,d]));
  const attempt = (action, payload = {}) => {
    const paidSite=payload.siteId?site(payload.siteId):null;
    const before=action==='dominion-reconcile'?{local:paidSite.biomass,spent:state.stats.spent}:null;
    const result = act(state, action, payload), key = `${action}:${payload.id || ''}:${payload.siteId || ''}`;
    if(result.ok) { blockers.delete(key); if(action !== 'feed')milestones.push({time:state.elapsed,action,...payload,...(before?{localDebit:before.local-paidSite.biomass,spentDelta:state.stats.spent-before.spent}:{})}); }
    else blockers.set(key,result.message);
    return result.ok;
  };
  const pending = (kind,id,siteId) => state.projects.some(p=>p.kind===kind&&p.target===id&&(!siteId||p.siteId===siteId));
  function ensure(id, count = 1, siteId = 'hollow', ancestors = []) {
    assert.ok(!ancestors.includes(id),`Cyclic prerequisite ${id}`);
    const organ=organById.get(id), discovery=discoveryById.get(id), definition=organ||discovery;
    assert.ok(definition,`Unknown definition ${id}`);
    if(organ ? site(siteId).organs[id]>=count : state.discoveries.includes(id))return true;
    if(pending(organ?'build':'research',id,organ?siteId:null))return false;
    for(const req of definition.requires || []) {
      if(ORGANS.some(o=>o.id===req)&&state.organs[req])continue;
      if(!ensure(req,1,'hollow',[...ancestors,id]))return false;
    }
    if(organ&&anatomyBuildReason(state,site(siteId),id)) {
      const support=['conduit','relay','carrier_gate','worldroot'].map(key=>ORGANS.find(o=>o.id===key)).filter(o=>o&&o.id!==id&&site(siteId).organs[o.id]<12&&!pending('build',o.id,siteId)&&(o.requires||[]).every(req=>ORGANS.some(x=>x.id===req)?state.organs[req]>0:state.discoveries.includes(req))&&!anatomyBuildReason(state,site(siteId),o.id)).sort((a,b)=>a.cost*1.25**site(siteId).organs[a.id]-b.cost*1.25**site(siteId).organs[b.id]);
      if(support[0])attempt('build',{id:support[0].id,siteId});
      else blockers.set(`space:${siteId}`,`No available paid support fits before ${id}.`);
      return false;
    }
    attempt(organ?'build':'research',organ?{id,siteId}:{id}); return false;
  }
  function answer() {
    if(resolveSupplementalStory(state))return;
    if(!state.event)return;
    const preferred=state.event.choices.find(c=>['listen','consider','wait','continue','observe'].includes(c.id))||state.event.choices[0];
    assert.ok(attempt('choice',{id:preferred.id}),`No safe public response to ${state.event.id}`);
  }
  let phase='partnership';
  const snapshots=[];
  const save=label=>{
    resourceInvariants(state);
    assert.deepEqual(restoreGame(structuredClone(state)),state,`${label}: exact native save`);
    state=restoreGame(structuredClone(state));
    snapshots.push({label,elapsed:state.elapsed,state:structuredClone(state)});
    onProgress?.({label,elapsed:state.elapsed});
  };
  save('earned opening');
  for(let tick=0;state.elapsed-start<maxSeconds&&!state.ending;tick++) {
    answer(); if(state.event)continue;
    // Preserve offworld independence: never hand-feed a stellar body.
    for(const own of state.sites.filter(s=>s.owned&&s.act!==5&&!ownMind(s.id)))attempt('feed',{siteId:own.id});
    ensure('solar',3,'hollow'); ensure('deepcortex',3,'hollow');
    const localReady=ensure('solar',2,'cinderbelt')&&ensure('reef',4,'cinderbelt')&&ensure('deepcortex',1,'cinderbelt');
    if(localReady)ensure('seedcraft');
    if(state.discoveries.includes('seedcraft'))ensure('void_nursery',1,'cinderbelt');
    // Transfer civic funding honestly; the institution remains free to spend it.
    if(phase==='partnership'&&state.late.ark.passengers>=100000&&!state.settlements.programs.length) {
      if(state.campaign.factions.directorate.biomass<200)attempt('diplomatic-gift',{id:'directorate'});
      else attempt('settlement-start',{partnerId:'directorate',siteId:'cinderbelt'});
    }
    if(phase==='dominion') {
      if(state.campaign.policies.authority!=='rule')attempt('policy-authority',{id:'rule'});
      ensure('bulwark',1,'hollow');
      for(const id of ['coast','floodplain','meridian']) {
        const at=site(id); if(!at.owned) {blockers.set(`dominion:${id}`,'Earned opening did not retain this civic root.');continue;}
        if(at.reserve<1000)attempt('reserve',{siteId:id,value:1000});
        if(!ensure('solar',1,id)||!ensure('mobile_nursery',1,id))continue;
        const garrison=state.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='colossus'&&g.location.kind==='site'&&g.location.siteId===id);
        if(garrison.length<1&&!pending('creature','colossus',id))attempt('creature',{id:'colossus',siteId:id});
        for(const g of garrison)if(g.biomass<50)attempt('group-supply',{groupId:g.id,amount:100});
        if(garrison.length&&!state.forces.occupations.some(o=>o.siteId===id)&&!state.dominion.jobs.some(j=>j.siteId===id))attempt('dominion-appropriate',{siteId:id,confirm:true});
      }
    }
    if(['partnership','commonwealth'].includes(phase)) {
      if(state.campaign.policies.mind!=='commonwealth')attempt('policy-mind',{id:'commonwealth'});
      const ridge=site('ridge');
      if(phase==='commonwealth'&&!ridge.discovered)exploreToward(state,'ridge',attempt);
      else if(phase==='commonwealth'&&!ridge.owned&&!pending('colonize','ridge'))attempt('colonize',{siteId:'ridge'});
      for(const id of phase==='partnership'?['marsh']:['quarry','ridge']) {
        const at=site(id); if(!at.owned||ownMind(id)||state.descendants.jobs.some(j=>j.siteId===id))continue;
        if(at.reserve<1000)attempt('reserve',{siteId:id,value:1000});
        if(!at.importPriority&&at.biomass<800)attempt('supply',{siteId:id});
        if(!ensure('solar',1,id)||!ensure('heart',1,id)||!ensure('reef',2,id)||!ensure('mobile_nursery',1,id))continue;
        if(state.discoveries.includes('seedcraft')) {
          if(anatomyBuildReason(state,at,'cortex')) {
            const support=['conduit','relay','carrier_gate','worldroot'].map(key=>organById.get(key)).find(o=>at.organs[o.id]<12&&!pending('build',o.id,id)&&(o.requires||[]).every(req=>organById.has(req)?state.organs[req]>0:state.discoveries.includes(req))&&!anatomyBuildReason(state,at,o.id));
            if(support)attempt('build',{id:support.id,siteId:id});
            continue;
          }
          if(at.importPriority)attempt('supply',{siteId:id});
          attempt('descendant-create',{siteId:id});
        }
      }
    }

    const view=tick%10===0?getView(state):null;
    if(phase==='partnership'&&view?.configurations.qualified.includes('partnership')&&view.descendants.qualifiedCount>=1){save('partnership');phase='dominion';}
    if(phase==='dominion'&&view?.configurations.qualified.includes('dominion')){save('dominion');phase='reconciliation';}
    if(phase==='reconciliation') {
      for(const occupation of state.forces.occupations.filter(o=>o.actorId==='player')) {
        if(!state.dominion.jobs.some(j=>j.siteId===occupation.siteId)) {
          if(attempt('dominion-reconcile',{siteId:occupation.siteId}))save(`paid reconciliation ${occupation.siteId}`);
        }
      }
      if(!state.forces.occupations.some(o=>o.actorId==='player')&&!state.dominion.jobs.length){
        if(state.campaign.policies.authority!=='negotiated')attempt('policy-authority',{id:'negotiated'});
        for(const agreement of state.governance.agreements.filter(a=>a.status==='breached'))attempt('agreement-compensate',{id:agreement.id});
        for(const program of state.settlements.programs)if(state.campaign.factions[program.partnerId].relation<20)attempt('diplomatic-gift',{id:program.partnerId});
        if(state.settlements.programs.some(p=>p.status==='breached'))attempt('settlement-compensate',{id:state.settlements.programs[0].id});
        if(view?.configurations.qualified.includes('partnership')&&state.governance.agreements.every(a=>a.status!=='breached')){save('reconciled partnership');phase='commonwealth';}
      }
    }
    if(phase==='commonwealth'&&view?.configurations.qualified.includes('commonwealth')){save('commonwealth');return {completed:true,state,milestones,snapshots};}
    step(state,1);
    if(tick%120===0)resourceInvariants(state);
  }
  const view=getView(state);
  return {completed:false,state,milestones,snapshots,report:{phase,elapsed:state.elapsed,configurations:view.configurations,descendants:view.descendants,dominion:view.dominion,settlements:view.settlements,blockers:[...blockers],projects:state.projects,actions:milestones.slice(-15)}};
}
export function playPoliticalJourney(options={}) {
  return continuePoliticalJourney(playStellarJourney({withCommissioning:true,withPassengers:true}),options);
}
