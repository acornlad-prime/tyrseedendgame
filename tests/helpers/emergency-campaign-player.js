import assert from 'node:assert/strict';
import {act,getView,restoreGame} from '../../src/engine.js';
import {step,resolveSupplementalStory} from './story-driver.js';
import {resourceInvariants} from './campaign-player.js';

// A narrow branch of an already earned save. No enemy, balance, site, group or
// observation is installed. A wrong-front response is a diagnosed stop, not a win.
export function continueEmergencyCampaign(opening,{maxSeconds=1200,onProgress}={}) {
  let state=restoreGame(structuredClone(opening.state||opening));
  const start=state.elapsed, milestones=[], snapshots=[], blockers=new Map();
  const site=id=>state.sites.find(s=>s.id===id);
  const active=o=>['moving','holding','fighting'].includes(o.status);
  const existing=new Set(state.forces.operations.map(o=>o.id));
  const attempt=(action,payload={})=>{
    const r=act(state,action,payload),key=`${action}:${payload.id||payload.siteId||''}`;
    if(r.ok){blockers.delete(key);if(action!=='feed')milestones.push({time:state.elapsed,action,...payload});}else blockers.set(key,r.message);
    return r;
  };
  const save=label=>{resourceInvariants(state);const restored=restoreGame(structuredClone(state));assert.deepEqual(restored,state);state=restored;snapshots.push({label,state:structuredClone(state)});onProgress?.({label,elapsed:state.elapsed});};
  const pending=(kind,id,siteId)=>state.projects.some(p=>p.kind===kind&&p.target===id&&(!siteId||p.siteId===siteId));
  function build(id,siteId='caldera') {
    if(site(siteId).organs[id])return true;
    if(!pending('build',id,siteId)) {
      const r=attempt('build',{id,siteId});
      if(!r.ok&&/body space|structural support/.test(r.message)&&!pending('build','conduit',siteId))attempt('build',{id:'conduit',siteId});
    }
    return false;
  }
  let provocation=null,provokeAt=0,withdrawal=null;
  save('earned opening');
  for(let tick=0;state.elapsed-start<maxSeconds&&!state.ending;tick++) {
    resolveSupplementalStory(state);
    if(state.event){const choice=state.event.choices.find(c=>['listen','consider','wait','continue','observe'].includes(c.id))||state.event.choices[0];assert.ok(attempt('choice',{id:choice.id}).ok);continue;}
    for(const id of ['hollow','orbital',...(site('caldera').owned&&!withdrawal?['caldera']:[])])attempt('feed',{siteId:id});
    if(!site('caldera').discovered&&!pending('explore','caldera'))attempt('explore',{siteId:'caldera'});
    if(site('caldera').discovered&&!site('caldera').owned&&!pending('colonize','caldera'))attempt('colonize',{siteId:'caldera'});
    if(site('caldera').owned&&!withdrawal) {
      if(site('caldera').reserve!==1000)attempt('reserve',{siteId:'caldera',value:1000});
      if(!site('caldera').importPriority)attempt('supply',{siteId:'caldera'});
      const prepared=build('heart')&&build('feeder')&&build('collector')&&build('nursery');
      const local=state.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='warden'&&g.location.kind==='site'&&g.location.siteId==='caldera'&&!g.operationId);
      if(prepared&&local.length<2&&!pending('creature','warden','caldera')&&!provocation)attempt('creature',{id:'warden',siteId:'caldera'});
      for(const g of local)if(g.biomass<60)attempt('group-supply',{groupId:g.id,amount:80});
      if(prepared&&local.length>=2&&!provocation&&state.campaign.factions.combine.relation>=-20&&!state.projects.some(p=>p.siteId==='caldera')) {
        if(state.campaign.policies.authority!=='rule')attempt('policy-authority',{id:'rule'});
        const r=attempt('operation',{kind:'secure',sourceId:'caldera',siteId:'meridian',groupIds:[local[1].id],support:40,withdrawAt:.5});
        if(r.ok){provocation=r.operationId;provokeAt=state.elapsed;save('paid provocation');}
      }
      if(provocation&&state.elapsed-provokeAt>=10) {
        const op=state.forces.operations.find(o=>o.id===provocation);
        if(active(op))attempt('operation-withdraw',{id:provocation});
        else if(local.length>=2)provocation=null;
      }
    }
    const attack=state.forces.operations.find(o=>o.actorId==='combine'&&o.kind!=='defend'&&!existing.has(o.id)&&active(o));
    if(attack&&!withdrawal) {
      save('observed funded hostile response');
      if(attack.targetId!=='caldera')return finish(false,'wrong-front',`The real Combine expedition ${attack.id} targets ${attack.targetId}, not the lawful withdrawal source Caldera.`,attack);
      const guard=state.forces.groups.find(g=>g.actorId==='player'&&g.formId==='warden'&&g.location.kind==='site'&&g.location.siteId==='caldera'&&!g.operationId);
      const r=attempt('strategic-withdrawal',{sourceId:'caldera',targetId:'orbital',manifest:['feeder'],reserve:20,rearGuardIds:guard?[guard.id]:[],confirm:true});
      if(!r.ok)return finish(false,'withdrawal-prerequisite',r.message,attack);
      withdrawal=state.strategicOperations.jobs.find(j=>j.sourceId==='caldera').id;
      assert.equal(state.strategicOperations.jobs.find(j=>j.id===withdrawal).emergency,true);
      save('paid emergency withdrawal');
    }
    if(withdrawal) {
      const record=state.strategicOperations.records.find(r=>r.id===withdrawal);
      if(record){save('withdrawal result');return finish(record.status==='completed','withdrawal-result',record.status);}
    }
    step(state,1);
    if(tick%120===0)resourceInvariants(state);
  }
  return finish(false,'bounded-prerequisites','The 1,200-second prerequisite/response window ended without a completed organized emergency withdrawal.');
  function finish(completed,reason,message,attack=null){return {completed,state,milestones,snapshots,report:{reason,message,elapsed:state.elapsed,elapsedSinceOpening:state.elapsed-start,attack,combine:state.campaign.factions.combine,observations:state.institutions.observations.filter(o=>o.actorId==='combine'),projects:state.projects,blockers:[...blockers],strategic:getView(state).strategicOperations}};}
}

// Continue the already launched competing-front attack. This intentionally loses
// real central anatomy/reserve at Meridian; its residents and industry survive.
// The historical attack and subsequent AI decisions are never rewritten.
export function continueEmergencyAfterLoss(opening,{maxSeconds=600,onProgress}={}) {
  let state=restoreGame(structuredClone(opening.state||opening));
  const start=state.elapsed,snapshots=[],milestones=[],openingMeridian=structuredClone(state.sites.find(s=>s.id==='meridian'));
  const site=id=>state.sites.find(s=>s.id===id);
  const existing=new Set(state.forces.operations.map(o=>o.id));
  const active=o=>['moving','holding','fighting'].includes(o.status);
  const save=label=>{resourceInvariants(state);const restored=restoreGame(structuredClone(state));assert.deepEqual(restored,state);state=restored;snapshots.push({label,state:structuredClone(state)});onProgress?.({label,elapsed:state.elapsed});};
  const attempt=(action,payload={})=>{const result=act(state,action,payload);if(result.ok&&action!=='feed')milestones.push({time:state.elapsed,action,...payload});return result;};
  let lost=null,withdrawal=null,packed=false;
  save('real competing-front attack');
  for(let tick=0;state.elapsed-start<maxSeconds&&!state.ending;tick++) {
    resolveSupplementalStory(state);
    if(state.event){const choice=state.event.choices.find(c=>['listen','consider','wait','continue','observe'].includes(c.id))||state.event.choices[0];assert.ok(attempt('choice',{id:choice.id}).ok);continue;}
    if(!site('meridian').owned&&!lost){
      assert.equal(site('meridian').population,openingMeridian.population);
      assert.equal(site('meridian').industry,openingMeridian.industry);
      lost={population:site('meridian').population,industry:site('meridian').industry,openingCapital:Object.values(openingMeridian.organCosts).flat().reduce((a,b)=>a+b,0),openingReserve:openingMeridian.biomass,elapsed:state.elapsed};
      save('Meridian root sacrificed; residents preserved');
    }
    if(!withdrawal) {
      for(const id of ['hollow','orbital','caldera'])if(site(id).owned)attempt('feed',{siteId:id});
      for(const g of state.forces.groups.filter(g=>g.actorId==='player'&&g.location.kind==='site'&&g.location.siteId==='caldera'))if(g.biomass<60)attempt('group-supply',{groupId:g.id,amount:80});
      const attack=state.forces.operations.find(o=>o.actorId==='combine'&&o.kind!=='defend'&&!existing.has(o.id)&&active(o));
      if(attack) {
        save('actual post-loss hostile response');
        if(attack.targetId!=='caldera')return finish(false,'another-front',`The next actual expedition targets ${attack.targetId}.`,attack);
        const guards=state.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='warden'&&g.location.kind==='site'&&g.location.siteId==='caldera'&&!g.operationId);
        if(!state.governance.agreements.some(a=>a.kind==='land-permission'&&a.status==='active'&&a.siteIds.includes('orbital')&&a.rights.purpose==='infrastructure')) {
          const consent=attempt('land-permission',{siteId:'orbital',purpose:'infrastructure'});
          if(!consent.ok)return finish(false,'destination-consent',consent.message,attack);
        }
        const r=attempt('strategic-withdrawal',{sourceId:'caldera',targetId:'orbital',manifest:['feeder'],reserve:20,rearGuardIds:guards.map(g=>g.id),confirm:true});
        if(!r.ok)return finish(false,'withdrawal-prerequisite',r.message,attack);
        withdrawal=state.strategicOperations.jobs.find(j=>j.sourceId==='caldera').id;
        assert.equal(state.strategicOperations.jobs.find(j=>j.id===withdrawal).emergency,true);
        save('funded rear-guard emergency');
      }
    } else {
      const job=state.strategicOperations.jobs.find(j=>j.id===withdrawal);
      if(job?.manifest.some(m=>m.status==='moving')&&!packed){save('paid anatomy in transit');packed=true;}
      const record=state.strategicOperations.records.find(r=>r.id===withdrawal);
      if(record){save('organized withdrawal terminal');return finish(record.status==='completed','withdrawal-result',record.status);}
    }
    step(state,1);
    if(tick%60===0)resourceInvariants(state);
  }
  return finish(false,'bounded-response','The 600-second real-loss/response/withdrawal window ended.');
  function finish(completed,reason,message,attack=null){return {completed,state,milestones,snapshots,report:{reason,message,elapsed:state.elapsed,elapsedSinceOpening:state.elapsed-start,lost,attack,operations:state.forces.operations.filter(o=>o.actorId==='combine'&&active(o)),observations:state.institutions.observations.filter(o=>o.actorId==='combine'),strategic:getView(state).strategicOperations}};}
}

// Repair the diagnosed, already-funded commitment through the public consent
// command. This does not restart its clock, manifest, guard or attacking force.
export function continueEmergencyPermissionRepair(opening,{maxSeconds=180,onProgress}={}) {
  let state=restoreGame(structuredClone(opening.state||opening));
  const start=state.elapsed,snapshots=[],milestones=[];
  const save=label=>{resourceInvariants(state);const restored=restoreGame(structuredClone(state));assert.deepEqual(restored,state);state=restored;snapshots.push({label,state:structuredClone(state)});onProgress?.({label,elapsed:state.elapsed});};
  const job=state.strategicOperations.jobs.find(j=>j.kind==='withdrawal'&&j.sourceId==='caldera');
  assert.ok(job?.emergency,'Repair requires the actual previously funded emergency');
  const id=job.id;
  save('paused actual emergency escrow');
  const result=act(state,'land-permission',{siteId:'orbital',purpose:'infrastructure'});
  if(!result.ok)return {completed:false,state,snapshots,milestones,report:{reason:'permission',message:result.message}};
  milestones.push({time:state.elapsed,action:'land-permission',siteId:'orbital',purpose:'infrastructure'});
  save('paid renewed civic permission');
  let transit=false,previousLoss=state.stats.lost;
  const lossSteps=[];
  for(let tick=0;state.elapsed-start<maxSeconds&&!state.ending;tick++) {
    resolveSupplementalStory(state);
    if(state.event){const choice=state.event.choices.find(c=>['listen','consider','wait','continue','observe'].includes(c.id))||state.event.choices[0];assert.equal(act(state,'choice',{id:choice.id}).ok,true);continue;}
    const current=state.strategicOperations.jobs.find(j=>j.id===id);
    if(current?.manifest.some(m=>m.status==='moving')&&!transit){save('real emergency anatomy journey');transit=true;}
    const record=state.strategicOperations.records.find(r=>r.id===id);
    if(record&&!state.regionalMobility.jobs.some(j=>j.withdrawalId===id)){save('completed emergency outcome');return {completed:record.status==='completed',state,snapshots,milestones,report:{reason:'withdrawal-result',elapsed:state.elapsed,elapsedSinceRepair:state.elapsed-start,record,lossSteps}};}
    const source=state.sites.find(s=>s.id==='caldera'),before={elapsed:state.elapsed,reserve:source.biomass,capital:Object.values(source.organCosts).flat().reduce((a,b)=>a+b,0),owned:source.owned};
    step(state,.25);
    if(state.stats.lost>previousLoss){lossSteps.push({...before,lost:state.stats.lost-previousLoss,sourceOwnedAfter:state.sites.find(s=>s.id==='caldera').owned});previousLoss=state.stats.lost;}
  }
  return {completed:false,state,snapshots,milestones,report:{reason:'bounded-repair',elapsed:state.elapsed,strategic:getView(state).strategicOperations,lossSteps}};
}
