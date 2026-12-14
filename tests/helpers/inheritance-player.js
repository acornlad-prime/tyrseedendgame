import { guardEarned } from './earned-progress.js';
import { advanceHostMigration } from './host-player.js';
import assert from 'node:assert/strict';
import { act, getView as engineGetView, restoreGame, ORGANS, DISCOVERIES } from '../../src/engine.js';
import { anatomyBuildReason } from '../../src/anatomy.js';
import { step, resolveSupplementalStory } from './story-driver.js';
import { playStellarJourney, resourceInvariants, exploreToward } from './campaign-player.js';

/** Active-player acceptance driver. All mutations are public player actions or
 * executed time. This is not a human pacing measurement. Branching an earned
 * exported opening preserves its history; no fixtures or balances are injected.
 */
export function continueInheritanceJourney(opening, { resolution = 'separate', maxSeconds = 18000, dominion = false, commonwealth = false, host = false, expectedConfiguration: configurationOverride, inheritanceInstructions, onProgress, onSnapshot, snapshotSeconds = 600 } = {}) {
  assert.ok(Number.isFinite(maxSeconds) && maxSeconds >= 0, 'maxSeconds must be a finite nonnegative chunk');
  assert.ok(Number.isFinite(snapshotSeconds) && snapshotSeconds > 0, 'snapshotSeconds must be positive');
  assert.ok(['separate','bargain','join','resist','replace'].includes(resolution));
  assert.ok(!host || resolution === 'separate' && !dominion && !commonwealth, 'the dedicated Host route resolves separate inheritance');
  const homeId = host ? 'pelagos' : 'cinderbelt';
  const clockStart = performance.now(), timings = { calls: {}, milliseconds: {}, actions: {}, manualGatheredKg: 0 };
  const measured = (kind, operation) => {
    const start = performance.now();
    try { return operation(); } finally {
      timings.calls[kind] = (timings.calls[kind] || 0) + 1;
      timings.milliseconds[kind] = (timings.milliseconds[kind] || 0) + performance.now() - start;
    }
  };
  const getView = state => measured('view', () => engineGetView(state));
  const checkResources = state => measured('invariants', () => resourceInvariants(state));
  const checkNative = (state, label) => measured('native', () => assert.deepEqual(restoreGame(structuredClone(state)), state, label));
  const state = measured('native', () => restoreGame(structuredClone(opening.state || opening)));
  const start = state.elapsed, milestones = [], blockers = new Map();
  const site = id => state.sites.find(s => s.id === id);
  const ownMind = id => state.campaign.daughters.find(d=>['entrusted','independent'].includes(d.status)&&d.holdings.includes(id));
  const organById = new Map(ORGANS.map(o=>[o.id,o])), discoveryById = new Map(DISCOVERIES.map(d=>[d.id,d]));
  const attempt = (action, payload = {}) => {
    const gatheredBefore = state.stats.gathered;
    const result = measured('action', () => act(state, action, payload)), key = `${action}:${payload.id || ''}:${payload.siteId || ''}`;
    const count = timings.actions[action] ||= { attempted: 0, successful: 0 };
    count.attempted++; if(result.ok)count.successful++;
    if(action==='feed'&&result.ok)timings.manualGatheredKg+=state.stats.gathered-gatheredBefore;
    if(result.ok) { blockers.delete(key); if(action !== 'feed')milestones.push({time:state.elapsed,action,...payload}); }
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
  const observedWins=new Set();
  let lastReport=start, lastSnapshot=start, savedFinale=false, establishedHome=site(homeId).owned;
  for(let tick=0;state.elapsed-start<maxSeconds&&!state.ending;tick++) {
    guardEarned(state, 'inheritance', { actions: milestones.slice(-8), blockers: [...blockers].slice(-8) });
    answer(); if(state.event)continue;
    const lostHome = !site('cinderbelt').owned || site('cinderbelt').ruined ? 'cinderbelt' : establishedHome && (!site(homeId).owned || site(homeId).ruined) ? homeId : null;
    if (lostHome) {
      blockers.set(`home:${lostHome}`, 'The expedition lost its funding and nursery home. Restore actual local authority and anatomy before continuing.');
      break;
    }
    establishedHome ||= site(homeId).owned;
    // Preserve offworld independence and human pacing: automation feeds mature
    // bodies. Manual pulses only rescue an Earth bank below its local reserve.
    if(tick%15===0)for(const own of state.sites.filter(s=>s.owned&&s.act!==5&&!ownMind(s.id)&&s.feedstock>0&&s.biomass<Math.max(80,s.reserve)))attempt('feed',{siteId:own.id});
    ensure('solar',3,'hollow'); ensure('deepcortex',3,'hollow');
    const sourceReady=ensure('solar',2,'cinderbelt')&&ensure('reef',4,'cinderbelt')&&ensure('deepcortex',1,'cinderbelt');
    const arrived = !host || sourceReady && advanceHostMigration(state, { attempt, ensure });
    const localReady = arrived && (homeId === 'cinderbelt' ? sourceReady : ensure('reef',4,homeId)&&ensure('solar',2,homeId)&&ensure('deepcortex',1,homeId));
    if(sourceReady)ensure('seedcraft');
    if(localReady&&state.discoveries.includes('seedcraft'))ensure('void_nursery',1,homeId);
    // Transfer civic funding honestly; the institution remains free to spend it.
    if(!dominion&&!host&&configurationOverride!=='host'&&state.late.ark.passengers>=100000&&!state.settlements.programs.length) {
      if(state.campaign.factions.directorate.biomass<200)attempt('diplomatic-gift',{id:'directorate'});
      else attempt('settlement-start',{partnerId:'directorate',siteId:'cinderbelt'});
    }
    const ark=state.late.ark;
    if(!host&&ark.location==='cinderbelt'&&!ark.voyage&&site('cinderbelt').biomass>1200&&ark.biomass<(resolution==='join'?2400:1800))attempt('ark-load',{id:'biomass'});
    if(['bargain','join'].includes(resolution)&&!state.lineage.compact&&state.discoveries.includes('lineage_memory')) {
      if(ark.location==='cinderbelt'&&!ark.voyage&&ark.biomass>=(resolution==='join'?2000:1500))attempt('voyage',{id:'pelagos'});
      if(ark.location==='pelagos'&&!ark.voyage) {
        if(state.late.mother.paid<(resolution==='join'?1000:500))attempt('mother-pay',{sourceKind:'ark',recipientId:'rendezvous'});
        else if(!state.lineage.negotiation)attempt(resolution==='join'?'mother-compact':'mother-parley',{id:resolution==='join'?'join':undefined,kind:'provision',sourceKind:'ark',recipientId:'rendezvous'});
      }
    }
    const compact=state.lineage.compact;
    if(['bargain','join'].includes(resolution)&&compact?.status==='active'&&compact.terms.id==='provision') {
      // The first actual delivery comes from the vessel at the negotiating
      // port. Later installments use the still-owned neighboring Pelagos root,
      // whose ordinary metabolism must accumulate the full real local amount.
      if(!compact.deliveries&&ark.location==='pelagos'&&!ark.voyage)attempt('mother-clause-pay',{sourceKind:'ark',recipientId:compact.recipientId});
      else if(state.elapsed>=compact.nextDueAt-60)attempt('mother-clause-pay',{sourceKind:'site',siteId:'pelagos',recipientId:compact.recipientId});
    }
    if(['bargain','join'].includes(resolution)&&compact?.status==='active'&&compact.deliveries>0&&ark.location==='pelagos'&&!ark.voyage)attempt('voyage',{id:'cinderbelt'});
    if(resolution==='resist') {
      ensure('bulwark',1,'hollow');
      const soldiers=state.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='colossus');
      if(ark.location==='cinderbelt'&&!ark.voyage) {
        const growing=state.projects.filter(p=>p.kind==='creature'&&p.target==='colossus').length;
        if(state.organs.bulwark&&soldiers.reduce((n,g)=>n+g.capital.length,0)+growing<4)attempt('creature',{id:'colossus',siteId:'cinderbelt'});
        for(const g of soldiers.filter(g=>g.location.kind==='site'&&g.location.siteId==='cinderbelt'&&!g.operationId)) {
          if(g.biomass<60)attempt('group-supply',{groupId:g.id,amount:60});
          if(g.readiness>=.9&&g.biomass>=60)attempt('group-embark',{groupId:g.id});
        }
        if(soldiers.filter(g=>g.location.kind==='ark').reduce((n,g)=>n+g.capital.length,0)>=4&&ark.biomass>=1500)attempt('voyage',{id:'pelagos'});
      }
      if(ark.location==='pelagos'&&!ark.voyage) {
        for(const g of soldiers.filter(g=>g.location.kind==='ark'))attempt('group-disembark',{groupId:g.id});
        if(!state.late.mother.opposed)attempt('mother-oppose');
      }
    }
    if(resolution==='replace') {
      ensure('bulwark',1,'hollow');
      const soldiers=state.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='colossus');
      const aboard=()=>soldiers.filter(g=>g.location.kind==='ark');
      // Opposition opens the route behind us to real counterattack. Retain one
      // paid, supplied formation at the nursery instead of embarking everyone.
      const homeGuard=soldiers.find(g=>g.location.kind==='site'&&g.location.siteId==='cinderbelt'&&!g.operationId);
      if(homeGuard&&homeGuard.biomass<120)attempt('group-supply',{groupId:homeGuard.id,amount:120});
      const active=state.forces.operations.some(o=>o.actorId==='player'&&['moving','fighting','holding'].includes(o.status));
      if(ark.location==='cinderbelt'&&!ark.voyage&&!site('cradle').owned) {
        const growing=state.projects.filter(p=>p.kind==='creature'&&p.target==='colossus').length;
        if(state.organs.bulwark&&soldiers.length+growing<7)attempt('creature',{id:'colossus',siteId:'cinderbelt'});
        for(const g of soldiers.filter(g=>g.location.kind==='site'&&g.location.siteId==='cinderbelt'&&!g.operationId)) {
          if(g.biomass<60)attempt('group-supply',{groupId:g.id,amount:60});
          if(g.id!==homeGuard?.id&&g.readiness>=.9&&g.biomass>=60)attempt('group-embark',{groupId:g.id});
        }
        if(aboard().length>=6&&ark.biomass<2600&&site('cinderbelt').biomass>1200)attempt('ark-load',{id:'biomass'});
        if(aboard().length>=6&&ark.biomass>=2600&&homeGuard?.readiness>=.9&&homeGuard.biomass>=60){
          if(!state.late.mother.opposed)attempt('mother-oppose');
          attempt('voyage',{id:'pelagos'});
        }
      }
      if(!ark.voyage&&['pelagos','rendezvous','cradle'].includes(ark.location)) {
        const target=site(ark.location);
        if(!target.owned&&!active&&aboard().length)attempt('operation',{kind:'secure',sourceId:target.id,siteId:target.id,groupIds:aboard().map(g=>g.id),support:400,withdrawAt:.2});
        if(target.owned) {
          if(!target.organs.heart)attempt('ark-found');
          // Mother can establish Pelagos before our arrival. Secure that real
          // port as well as her original capitals; do not sail past an enemy
          // nursery and assume taking the Cradle ended her production.
          // Keep one physically supplied colossus at each captured port while
          // the expedition carries the rest onwards. No interstellar movement.
          const local=soldiers.filter(g=>g.location.kind==='site'&&g.location.siteId===target.id&&!g.operationId);
          if(['pelagos','rendezvous'].includes(target.id)) {
            for(const g of local.slice(1))attempt('group-embark',{groupId:g.id});
            const next=target.id==='pelagos'?'rendezvous':'cradle', required=target.id==='pelagos'?5:4;
            if(aboard().length>=required&&!active)attempt('voyage',{id:next});
          }
        }
      }
    }
    if(dominion) {
      if(state.campaign.policies.authority!=='rule')attempt('policy-authority',{id:'rule'});
      ensure('bulwark',1,'hollow');
      for(const id of ['coast','floodplain','granary']) {
        const at=site(id); if(!at.owned) {blockers.set(`dominion:${id}`,'Earned opening did not retain this civic root.');continue;}
        if(at.reserve<1000)attempt('reserve',{siteId:id,value:1000});
        if(!ensure('solar',1,id)||!ensure('mobile_nursery',1,id))continue;
        const garrison=state.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='colossus'&&g.location.kind==='site'&&g.location.siteId===id);
        if(garrison.length<1&&!pending('creature','colossus',id))attempt('creature',{id:'colossus',siteId:id});
        for(const g of garrison)if(g.biomass<50)attempt('group-supply',{groupId:g.id,amount:100});
        if(garrison.length&&!state.forces.occupations.some(o=>o.siteId===id)&&!state.dominion.jobs.some(j=>j.siteId===id))attempt('dominion-appropriate',{siteId:id,confirm:true});
      }
    }
    if(commonwealth) {
      if(state.campaign.policies.mind!=='commonwealth')attempt('policy-mind',{id:'commonwealth'});
      const ridge=site('ridge');
      if(!ridge.discovered)exploreToward(state,'ridge',attempt);
      else if(!ridge.owned&&!pending('colonize','ridge'))attempt('colonize',{siteId:'ridge'});
      for(const id of ['marsh','quarry','ridge']) {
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
    if(inheritanceInstructions&&state.discoveries.includes('seedcraft')&&!state.projects.some(p=>p.kind==='finale')) {
      for(const [key,id] of Object.entries(inheritanceInstructions)) if(state.late.inheritance[key]!==id) {
        assert.ok(attempt(`inheritance-${key}`,{id}),`Could not choose earned inheritance ${key}: ${id}`);
      }
    }
    const ready=state.discoveries.includes('seedcraft')&&site(homeId).organs.void_nursery;
    const expectedConfiguration = configurationOverride || (host ? 'host' : dominion ? 'dominion' : commonwealth ? 'commonwealth' : 'partnership');
    const configurationReady = ready&&tick%10===0&&getView(state).configurations.qualified.includes(expectedConfiguration);
    if(ready&&tick%10===0&&!state.projects.some(p=>p.kind==='finale')&&configurationReady) {
      attempt('finale',{id:resolution});
    }
    if(state.projects.some(p=>p.kind==='finale')&&!savedFinale) {
      checkNative(state,'committed inheritance round-trips'); savedFinale=true;
    }
    measured('step', () => step(state,1));
    // The simulation bounds completed-operation history. Preserve only wins
    // actually observed during this public-action run in the external journal.
    if(resolution==='replace')for(const operation of state.forces.operations.filter(o=>o.actorId==='player'&&o.status==='won')) {
      if(observedWins.has(operation.id))continue;
      observedWins.add(operation.id);milestones.push({time:state.elapsed,action:'operation-won',operationId:operation.id,kind:operation.kind,siteId:operation.targetId});
    }
    if(tick%120===0)checkResources(state);
    if(onSnapshot&&state.elapsed-lastSnapshot>=snapshotSeconds) {lastSnapshot=state.elapsed;onSnapshot(structuredClone(state));}
    if(onProgress&&state.elapsed-lastReport>=600) {lastReport=state.elapsed;onProgress(summary());}
  }
  function summary() {
    const view=getView(state);
    return {elapsed:state.elapsed,elapsedSinceOpening:state.elapsed-start,resolution,ending:state.ending,discoveries:state.discoveries,projects:state.projects,
      configurations:view.configurations.qualified,host:host?view.configurations.host:undefined,forces:resolution==='replace'?state.forces.groups.map(g=>({id:g.id,actorId:g.actorId,formId:g.formId,location:g.location,readiness:g.readiness,biomass:g.biomass,capital:g.capital,operationId:g.operationId})):undefined,mother:{opposed:state.late.mother.opposed,repelled:state.late.mother.repelled,capability:view.late.mother.capability},operations:state.forces.operations.filter(o=>o.actorId==='mother'||o.actorId==='player'),finales:view.late.finales,ark:state.late.ark,negotiation:state.lineage.negotiation,compact:state.lineage.compact,
      sites:state.sites.filter(s=>['hollow','cinderbelt','pelagos',...(resolution==='replace'?['rendezvous','cradle']:[]),...(dominion?['coast','floodplain','granary']:[]),...(commonwealth?['marsh','quarry','ridge']:[])].includes(s.id)).map(s=>({id:s.id,biomass:s.biomass,health:s.health,organs:s.organs,rate:view.siteRates[s.id]})),
      dominion:dominion?view.dominion.qualification:undefined,descendants:commonwealth?view.descendants:undefined,blockers:[...blockers],actions:milestones.slice(-12)};
  }
  // Preserve the final partial state before potentially expensive reporting.
  onSnapshot?.(structuredClone(state));
  const report=summary();
  const finishTimings = () => {
    timings.totalMilliseconds = performance.now() - clockStart;
    timings.planningMilliseconds = timings.totalMilliseconds - Object.values(timings.milliseconds).reduce((sum, value) => sum + value, 0);
    return timings;
  };
  if(state.ending?.kind!=='inheritance'||state.late.outcome?.resolution!==resolution) {
    // Return a precise block for pilots. Acceptance tests must assert completed.
    return {completed:false,state,milestones,report,timings:finishTimings()};
  }
  checkResources(state); checkNative(state,'completed inheritance round-trips');
  return {completed:true,state,milestones,report,timings:finishTimings()};
}

export function playInheritanceCampaign(options = {}) {
  const opening=playStellarJourney({withCommissioning:true,withPassengers:true});
  return continueInheritanceJourney(opening,options);
}
