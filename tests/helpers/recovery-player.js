import assert from 'node:assert/strict';
import {act,getView,restoreGame,ORGANS,DISCOVERIES} from '../../src/engine.js';
import {anatomyBuildReason} from '../../src/anatomy.js';
import {playStellarJourney,resourceInvariants} from './campaign-player.js';
import {step,resolveSupplementalStory} from './story-driver.js';

// One fresh opening, public commands and ordinary simulated time only.
export function playRecoveryCampaign({maxSeconds=10000,onProgress}={}) {
  const opening=playStellarJourney({withCommissioning:true});
  let state=opening.state,phase='prepare',phaseAt=state.elapsed;
  const start=state.elapsed,milestones=[],snapshots=[],blockers=new Map(),evidence={};
  const site=id=>state.sites.find(s=>s.id===id);
  const groups=()=>state.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='colossus');
  const aboard=()=>groups().filter(g=>g.location.kind==='ark');
  const attempt=(action,payload={})=>{
    const before={spent:state.stats.spent,ark:state.late.ark.biomass};
    const result=act(state,action,payload),key=`${action}:${payload.id||payload.siteId||''}`;
    if(result.ok){blockers.delete(key);if(action!=='feed')milestones.push({time:state.elapsed,action,...payload,spent:state.stats.spent-before.spent,arkDebit:before.ark-state.late.ark.biomass});}
    else blockers.set(key,result.message);
    return result.ok;
  };
  const pending=(kind,id,at)=>state.projects.some(p=>p.kind===kind&&p.target===id&&(!at||p.siteId===at));
  function ensure(id,count=1,at='hollow') {
    const organ=ORGANS.find(o=>o.id===id),def=organ||DISCOVERIES.find(d=>d.id===id);
    if(organ?site(at).organs[id]>=count:state.discoveries.includes(id))return true;
    if(pending(organ?'build':'research',id,organ?at:null))return false;
    for(const req of def.requires||[]){if(ORGANS.some(o=>o.id===req)&&state.organs[req])continue;if(!ensure(req))return false;}
    if(organ&&anatomyBuildReason(state,site(at),id)){
      const support=['conduit','relay','carrier_gate','worldroot'].map(key=>ORGANS.find(o=>o.id===key)).filter(o=>o&&o.id!==id&&site(at).organs[o.id]<12&&!pending('build',o.id,at)&&(o.requires||[]).every(req=>ORGANS.some(x=>x.id===req)?state.organs[req]>0:state.discoveries.includes(req))&&!anatomyBuildReason(state,site(at),o.id)).sort((a,b)=>a.cost*1.25**site(at).organs[a.id]-b.cost*1.25**site(at).organs[b.id]);
      if(support[0])attempt('build',{id:support[0].id,siteId:at});return false;
    }
    attempt(organ?'build':'research',organ?{id,siteId:at}:{id});return false;
  }
  function save(label){resourceInvariants(state);const copy=JSON.parse(JSON.stringify(state));state=restoreGame(copy);assert.deepEqual(state,copy,`${label}: exact save/resume`);snapshots.push({label,elapsed:state.elapsed});}
  function next(value){save(value);phase=value;phaseAt=state.elapsed;onProgress?.(summary());}
  function summary(){return {phase,elapsed:state.elapsed,seconds:state.elapsed-start,phaseSeconds:state.elapsed-phaseAt,ending:state.ending,ark:state.late.ark,mother:state.late.mother,sites:['cinderbelt','pelagos'].map(id=>({id,owned:site(id).owned,biomass:site(id).biomass,health:site(id).health,organs:site(id).organs,rate:getView(state).siteRates[id]})),operations:state.forces.operations.filter(o=>o.actorId==='mother'||o.actorId==='player'),groups:groups(),blockers:[...blockers],evidence};}
  for(let tick=0;state.elapsed-start<maxSeconds&&!state.ending&&phase!=='complete';tick++){
    resolveSupplementalStory(state);
    if(state.event){const choice=state.event.choices.find(c=>['listen','consider','wait','continue','observe'].includes(c.id))||state.event.choices[0];assert.ok(attempt('choice',{id:choice.id}));continue;}
    for(const own of state.sites.filter(s=>s.owned&&s.act!==5))attempt('feed',{siteId:own.id});
    ensure('solar',3);ensure('deepcortex',3);
    const a=state.late.ark,p=site('pelagos'),c=site('cinderbelt');
    if(phase==='prepare'){
      const ready=ensure('solar',2,'cinderbelt')&&ensure('reef',4,'cinderbelt')&&ensure('deepcortex',1,'cinderbelt')&&ensure('bulwark');
      if(ready&&groups().length+state.projects.filter(p=>p.kind==='creature'&&p.target==='colossus').length<6)attempt('creature',{id:'colossus',siteId:'cinderbelt'});
      for(const g of groups().filter(g=>g.location.kind==='site'&&g.location.siteId==='cinderbelt')){
        if(g.biomass<60)attempt('group-supply',{groupId:g.id,amount:60});
        if(g.biomass>=60&&g.readiness>=.9)attempt('group-embark',{groupId:g.id});
      }
      if(c.biomass>1200&&a.biomass<2200)attempt('ark-load',{id:'biomass'});
      if(aboard().length===6&&a.biomass>=2200&&attempt('voyage',{id:'pelagos'})){evidence.outbound=structuredClone(a.voyage);next('outbound');}
    }else if(phase==='outbound'&&!a.voyage){
      evidence.firstLanding={ark:a.biomass,site:structuredClone(p)};
      for(const g of aboard())attempt('group-disembark',{groupId:g.id});
      next('develop');
    }else if(phase==='develop'){
      const ready=ensure('solar',1,'pelagos')&&ensure('reef',2,'pelagos')&&ensure('deepcortex',1,'pelagos');
      if(ready&&p.biomass>500){
        evidence.developed={site:structuredClone(p),capital:Object.values(p.organCosts).flat().reduce((a,b)=>a+b,0),lost:state.stats.lost,branchesLost:state.stats.branchesLost};
        attempt('mother-oppose');next('withdraw');
      }
    }else if(phase==='withdraw'){
      for(const g of groups().filter(g=>g.location.kind==='site'&&g.location.siteId==='pelagos'&&!g.operationId)){
        if(g.biomass<60)attempt('group-supply',{groupId:g.id,amount:60});
        if(g.readiness>=.5)attempt('group-embark',{groupId:g.id});
      }
      if(a.biomass<1500&&p.biomass>300)attempt('ark-load',{id:'biomass'});
      if(aboard().length>=4&&attempt('voyage',{id:'cinderbelt'}))next('await-loss');
    }else if(phase==='await-loss'){
      if(!evidence.invasion){const attack=state.forces.operations.find(o=>o.actorId==='mother'&&o.targetId==='pelagos'&&['moving','fighting'].includes(o.status));if(attack){evidence.invasion=structuredClone(attack);save('invasion-in-progress');}}
      if(!p.owned){
        evidence.loss={site:structuredClone(p),lost:state.stats.lost,branchesLost:state.stats.branchesLost,operation:structuredClone(state.forces.operations.find(o=>o.actorId==='mother'&&o.targetId==='pelagos'&&o.status==='won')),continuation:structuredClone(c),hostiles:structuredClone(state.forces.groups.filter(g=>g.actorId==='mother'&&g.location.siteId==='pelagos'))};
        next('return');
      }
    }else if(phase==='return'&&!a.voyage&&a.location==='cinderbelt'){
      if(a.biomass<2200&&c.biomass>1200)attempt('ark-load',{id:'biomass'});
      if(a.biomass>=2200&&attempt('voyage',{id:'pelagos'}))next('armed-return');
    }else if(phase==='armed-return'&&!a.voyage){
      evidence.returnArrival={owned:p.owned,heart:p.organs.heart,ark:a.biomass};
      if(attempt('operation',{kind:'secure',sourceId:'pelagos',siteId:'pelagos',groupIds:aboard().map(g=>g.id),support:400,withdrawAt:.2}))next('recapture');
      else break;
    }else if(phase==='recapture'&&p.owned){
      evidence.recapture={time:state.elapsed,spent:state.stats.spent,operation:structuredClone(state.forces.operations.find(o=>o.actorId==='player'&&o.targetId==='pelagos'&&o.status==='won'))};
      if(!p.organs.heart&&!attempt('ark-found'))break;next('rebuild');
    }else if(phase==='rebuild'){
      const ready=ensure('solar',1,'pelagos')&&ensure('reef',2,'pelagos')&&ensure('deepcortex',1,'pelagos');
      if(ready&&p.health>.9&&p.biomass>100&&getView(state).siteRates.pelagos.maintenanceFactor>=.99)next('complete');
    }
    step(state,1);
    if(tick%120===0)resourceInvariants(state);
  }
  return {completed:phase==='complete',state,milestones,snapshots,evidence,report:summary()};
}
