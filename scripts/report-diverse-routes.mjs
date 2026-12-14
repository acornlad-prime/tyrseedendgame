import { accessReason } from '../src/campaign.js';
import { advanceHostMigration } from '../tests/helpers/host-player.js';
// Isolated bounded balance driver. Engine state changes only through public actions/time.
import assert from 'node:assert/strict';
import {createGame, act as engineAct, step as engineStep, getView, restoreGame, ORGANS, DISCOVERIES} from '../src/engine.js';
import {anatomyBuildReason} from '../src/anatomy.js';
import {resourceInvariants, positionGroup, exploreToward as legacyExploreToward} from '../tests/helpers/campaign-player.js';
import {writeFileSync} from 'node:fs';
let HOME, FEEDS, journal, current, stage;
const site=(s,id=HOME)=>s.sites.find(x=>x.id===id), clone=x=>structuredClone(x), round=n=>Math.round(n*1000)/1000;
// Route the first undiscovered frontier on the authored map; a non-hollow
// birthplace cannot teleport its scout across the undiscovered foundation.
function exploreToward(s,target,attempt){
 if(site(s,target).discovered)return true;
 const queue=s.sites.filter(x=>x.discovered).map(x=>[x.id]), seen=new Set(queue.map(x=>x[0]));
 while(queue.length){const path=queue.shift();if(path.at(-1)===target){const frontier=path.find(id=>!site(s,id).discovered);return legacyExploreToward(s,frontier,attempt);}
 for(const id of site(s,path.at(-1)).neighbors){const at=site(s,id);if(seen.has(id)||at.act>s.campaign.act||at.owner==='sibling')continue;seen.add(id);queue.push([...path,id]);}}
 return false;
}
function act(s,action,payload={}) {
 current=s; const before=s.biomass, gathered=s.totalGathered; const r=engineAct(s,action,payload);
 const key=action+':'+(payload.id||payload.siteId||'');
 if(r.ok){journal.success[action]=(journal.success[action]||0)+1;journal.repeated[key]=(journal.repeated[key]||0)+1;
 journal.expenditures+=Math.max(0,before-s.biomass); if(action==='feed')journal.manualIncome+=s.totalGathered-gathered;
 if(!['feed','choice','reserve','supply','group-supply'].includes(action)){journal.maxDecisionGap=Math.max(journal.maxDecisionGap,s.elapsed-journal.lastDecision); journal.lastDecision=s.elapsed;}
 }else {const fail=key+': '+r.message;journal.failures[fail]=(journal.failures[fail]||0)+1;}
 return r;
}
function command(s,a,p={}){const r=act(s,a,p);assert.ok(r.ok,`${a}: ${r.message}`);return r;}
function resolveSupplementalStory(s){
 if(s.lifeStory?.pending&&!s.event&&!s.ending){const result=act(s,'life-story-defer');assert.equal(result.ok,true,result.message);if(s.paused&&!s.event&&!s.lifeStory.pending){const resumed=act(s,'pause');assert.equal(resumed.ok,true,resumed.message);}return true;}
 if(s.event?.id==='identity_name'){command(s,'choice',{id:'wait'});return true;}
 if(!s.event?.id.startsWith('story_'))return false;
 const choices=getView(s).story.pending.choices;
 const exit=choices.find(c=>c.harmless&&!c.disabledReason)||choices.find(c=>c.exit&&!c.disabledReason);
 assert.ok(exit);command(s,'choice',{id:exit.id});return true;
}
function step(s,seconds){
 current=s;resolveSupplementalStory(s);
 const before=s.totalGathered, elapsed=s.elapsed;
 engineStep(s,seconds);journal.automatedIncome+=s.totalGathered-before;
 const signature=JSON.stringify([s.discoveries,s.organs,s.sites.map(x=>[x.owned,x.discovered]),s.campaign.act,s.late?.ark.location,s.late?.commissioning,s.descendants?.jobs,s.campaign.daughters.map(d=>[d.id,d.status])]);
 if(signature!==journal.lastSignature){journal.lastSignature=signature;journal.lastProgress=s.elapsed;}
 journal.maxStructuralGap=Math.max(journal.maxStructuralGap,s.elapsed-journal.lastProgress);
 if(s.elapsed-journal.lastProgress>=1200&&!s.projects.length&&!s.late.ark.voyage&&!s.mobility.jobs.length)throw new Error('Structural stall: 1,200 seconds without new anatomy, discovery, territory, travel, commissioning or descendants; no central work pending.');
 if(s.elapsed>elapsed && Math.floor(s.elapsed/600)>Math.floor(elapsed/600))console.error(`${HOME}/${stage}: ${s.elapsed}s, act ${s.campaign.act}, biomass ${s.biomass.toFixed(0)}`);
 return s;
}
function measure(resolution, policy, { includeState = false } = {}) {
  const state = createGame(HOME);

  const milestones = [];
  const counts = {}, failures = new Map(), checkpoints = [];
  let manualIncome = 0, automatedIncome = 0, projectProgressSeconds = 0, noProjectProgressSeconds = 0;
  let firstAutomation = null, lastProgress = 0, lastSignature = '', nextCheckpoint = 300;
  const attempt = (action, payload = {}) => {
    const before = state.totalGathered;
    const result = act(state, action, payload);
    if (result.ok) {
      counts[action] = (counts[action] || 0) + 1;
      if (action === 'feed') manualIncome += state.totalGathered - before;
      else milestones.push({ time: state.elapsed, action, ...payload });
    } else {
      const key = `${action}:${payload.id || payload.siteId || ''}: ${result.message}`;
      failures.set(key, (failures.get(key) || 0) + 1);
    }
    return result.ok;
  };
  attempt('stance', { id: 'conceal' });
  const buildTo = (id, amount, siteId = HOME) => {
    const location = site(state, siteId);
    if (!location.owned) return;
    const pending = state.projects.filter(project => project.kind === 'build' && project.target === id && project.siteId === siteId).length;
    if (location.organs[id] + pending < amount) attempt('build', { id, siteId });
  };
  const creatureTo = (id, amount) => {
    const pending = state.projects.filter(project => project.kind === 'creature' && project.target === id).length;
    const bodies = (state.forces?.groups || []).filter(group => group.actorId === 'player' && group.formId === id).reduce((sum, group) => sum + group.capital.length, 0);
    if (bodies + pending < amount) attempt('creature', { id, siteId: HOME });
  };
  for (let tick = 0; tick < 16000 && !state.ending && !state.campaign.path; tick += 1) {
    if (state.event?.id === 'identity_name') attempt('choice', { id: 'wait' });
    if (state.event?.id.startsWith('story_')) {
      const choices = getView(state).story.pending.choices;
      const exit = choices.find(c => c.harmless && !c.disabledReason) || choices.find(c => c.exit && !c.disabledReason);
      assert.ok(exit, 'Story retains an ordinary legal exit');
      assert.ok(attempt('choice', { id: exit.id }));
    }
    if(state.event?.id==='city_crisis'&&(!state.campaign.path||!state.discoveries.includes('canopy')))attempt('choice',{id:'wait'});
    if (state.event) {
      const choices = state.event.choices;
      const preferred = choices.find(choice => /observe|accept|speak|defend|stand|remember|protect|continue/i.test(`${choice.id} ${choice.label}`)) || choices[0];
      assert.ok(attempt('choice', { id: preferred.id }));
    }
    if (tick % 4 === 0 && !state.ending) {
      if (policy === 'active' || (counts.feed || 0) < FEEDS) {
        for (const location of state.sites.filter(entry => entry.owned)) {
          if (policy === 'active' || (counts.feed || 0) < FEEDS) attempt('feed', { siteId: location.id });
        }
      }
      if (['low-growth','low-adapt'].includes(policy) && state.organs.collector) {
        buildTo('feeder', state.organs.cortex ? (policy === 'low-adapt' ? 4 : 6) : 2);
        buildTo('collector', state.organs.cortex ? (policy === 'low-adapt' ? 4 : 5) : 2);
        if (state.discoveries.includes('rooting')) buildTo('conduit', 2);
      }
      if (!state.projects.some(project => project.kind === 'resolve')) {
        buildTo('feeder', 1);
        buildTo('collector', 1);
        buildTo('senses', 1);
        buildTo('cortex', 1);
        for (const id of ['rooting', 'language', 'defense', resolution === 'partnership' ? 'symbiosis' : resolution === 'dominion' ? 'sovereignty' : 'mobility']) attempt('research', { id });
        buildTo('nursery', 1);
        creatureTo('scout', 1);
        buildTo('collector', 3);
        buildTo('feeder', 2);
        buildTo('cortex', 2);
        buildTo('shell', resolution === 'dominion' ? 2 : 1);
        const destinations = resolution === 'exodus' ? ['marsh', 'quarry', 'ridge'] : resolution === 'partnership' ? ['marsh', 'quarry', 'city'] : ['marsh', 'quarry'];
        for (const siteId of (HOME==='reservoir'?destinations:['hollow', ...destinations]).filter((id,i,a)=>id!==HOME&&a.indexOf(id)===i)) {
          if (!site(state, siteId).discovered) exploreToward(state, siteId, attempt);
          else if (!site(state, siteId).owned && !accessReason(state, site(state, siteId))) attempt('colonize', { siteId });
        }
        for (const location of state.sites.filter(entry => entry.owned && entry.id !== HOME)) {
          if (['low-colony','low-adapt'].includes(policy)) buildTo('feeder', 1, location.id);
          buildTo('collector', 1, location.id);
          buildTo('feeder', 2, location.id);
          buildTo('heart', 1, location.id);
          buildTo('shell', 1, location.id);
          buildTo('conduit', 1, location.id);
        }
        buildTo('conduit', 1);
        creatureTo('warden', resolution === 'dominion' ? 3 : 2);
        if (resolution === 'partnership') {
          creatureTo('envoy', 1);
          if (site(state, 'city').discovered) positionGroup(state, 'envoy', 'city', attempt);
          if (state.trust < 60 && site(state).biomass > 100) attempt('trade');
        }
        if (resolution === 'dominion' && state.creatures.warden >= 3 && state.organs.shell >= 2 && !state.actors.directorate.awareness) {
          attempt('reveal');
          attempt('stance', { id: 'growth' });
        }
        attempt('resolve', { id: resolution });
      }
    }
    if (state.organs.feeder && firstAutomation === null) firstAutomation = state.elapsed;
    const signature = JSON.stringify([state.discoveries, state.organs, state.creatures, state.sites.map(s => [s.discovered, s.owned]), state.campaign.path]);
    if (signature !== lastSignature) { lastProgress = state.elapsed; lastSignature = signature; }
    const progressBefore = new Map(state.projects.map(p => [p.id, p.progress]));
    const before = state.totalGathered, elapsedBefore = state.elapsed;
    step(state, 0.25);
    automatedIncome += state.totalGathered - before;
    const progressed = state.projects.some(p => p.progress > (progressBefore.get(p.id) ?? p.progress)) || progressBefore.size > state.projects.length;
    if (progressed) projectProgressSeconds += state.elapsed - elapsedBefore;
    else noProjectProgressSeconds += state.elapsed - elapsedBefore;
    if (state.elapsed >= nextCheckpoint) {
      checkpoints.push({ seconds: state.elapsed, biomass: round(state.biomass), automatedIncome: round(automatedIncome), feeds: counts.feed || 0, projects: state.projects.map(p => p.target) });
      nextCheckpoint += 300;
    }
    if (tick % 100 === 0) resourceInvariants(state);
  }
  resourceInvariants(state);
  const view = getView(state);
  assert.ok(policy === 'active' || counts.feed <= FEEDS, 'Low-input policy has exactly two successful feeds');
  assert.equal(projectProgressSeconds + noProjectProgressSeconds, state.elapsed);
  return {
    ...(includeState ? { state } : {}),
    resolution, policy, reached: state.campaign.path === resolution, elapsed: state.elapsed,
    ending: state.ending?.kind || null, firstAutomation, counts,
    successfulActions: Object.values(counts).reduce((a,b) => a+b, 0),
    deliberateNonFeedActions: Object.entries(counts).filter(([k]) => k !== 'feed').reduce((a,[,b]) => a+b,0),
    manualIncome: round(manualIncome), automatedIncome: round(automatedIncome),
    projectProgressSeconds, noProjectProgressSeconds,
    secondsSinceStructuralProgress: state.campaign.path ? 0 : round(state.elapsed - lastProgress),
    discoveries: state.discoveries, projects: state.projects.map(p => ({ kind:p.kind, target:p.target, progress:round(p.progress), duration:p.duration })),
    sites: state.sites.filter(s => s.owned).map(s => ({ id:s.id, biomass:round(s.biomass), feedstock:round(s.feedstock), health:round(s.health), organs:s.organs, gather:round(view.siteRates[s.id]?.gather || 0), netRate:round(view.siteRates[s.id]?.biomassRate || 0), limitation:view.siteRates[s.id]?.limitation })),
    resolutions: view.resolutions, checkpoints,
    mostFrequentRejectedProbes: [...failures].sort((a,b) => b[1]-a[1]).slice(0,12),
    finalActions: milestones.slice(-12),
  };
}

function playStellarJourney({ maxSeconds = 20000, withCommissioning = false, withPassengers = false } = {}) {
  const opening = measure('partnership', 'low-adapt', {includeState:true});
  if(!opening.reached) throw new Error('Regional stage bounded without partnership');
  let state = opening.state;
  stage='stellar';
  const milestones = [], snapshots = [], blockers = new Map();
  const location = id => site(state, id);
  const attempt = (action, payload = {}) => {
    const result = act(state, action, payload);
    const key = `${action}:${payload.id || payload.siteId || ''}`;
    if (result.ok) {
      blockers.delete(key);
      if (action !== 'feed') milestones.push({ time: state.elapsed, action, ...payload });
    } else blockers.set(key, result.message);
    return result.ok;
  };
  const pending = (kind, target, siteId) => state.projects.some(p => p.kind === kind && p.target === target && (!siteId || p.siteId === siteId));
  const ensure = (id, amount = 1, siteId = HOME, ancestors = []) => {
    assert.ok(!ancestors.includes(id), `Cyclic prerequisite: ${[...ancestors,id].join(' -> ')}`);
    const organ = ORGANS.find(d => d.id === id), discovery = DISCOVERIES.find(d => d.id === id), definition = organ || discovery;
    assert.ok(definition, `Unknown prerequisite ${id}`);
    if (organ ? location(siteId).organs[id] >= amount : state.discoveries.includes(id)) return true;
    if ((definition.act || 1) > state.campaign.act || pending(organ ? 'build' : 'research', id, organ ? siteId : undefined)) return false;
    for (const requirement of definition.requires || []) {
      // Requirements refer to the whole organism, while requested construction
      // belongs to its explicit location. Never recreate a global prerequisite.
      if (ORGANS.some(o => o.id === requirement) && state.organs[requirement]) continue;
      if (!ensure(requirement, 1, HOME, [...ancestors,id])) return false;
    }
    // A mineral origin cannot invent living ecology from its dry home alone.
    // Pay for real local observation at the already earned wetland root.
    if(!organ && id==='cultivated_ecology' && HOME==='quarry' && !process.argv.includes('--rigid-field-source') && !ensure('senses',1,'marsh',[...ancestors,id]))return false;
    // Study heavy frames from an actual co-located shell/extractor experiment.
    if(!organ && id==='heavy_frames' && !ensure('extractor',1,HOME,[...ancestors,id]))return false;
    if(organ && id!=='conduit'){
      const result=act(state,'build',{id,siteId});
      if(result.ok){milestones.push({time:state.elapsed,action:'build',id,siteId});return false;}
      if(/body space|structural support/.test(result.message)){
        if (location(siteId).organs.conduit>=12 && state.discoveries.includes('living_transit') && id!=='relay') ensure('relay',location(siteId).organs.relay+1,siteId,[...ancestors,id]); else if(!pending('build','conduit',siteId))attempt('build',{id:'conduit',siteId});
        return false;
      }
    }
    attempt(organ ? 'build' : 'research', organ ? { id, siteId } : { id });
    return false;
  };
  const save = label => {
    resourceInvariants(state);
    const serialized = clone(state), restored = restoreGame(serialized);
    assert.ok(restored, `${label}: save must restore`);
    assert.deepEqual(restored, serialized, `${label}: native save must round-trip exactly`);
    state = restored;
    snapshots.push({ label, elapsed: state.elapsed, act: state.campaign.act });
  };
  const chain = ['city','coast','floodplain','granary','metropolis','meridian','orbital'];
  const research = ['continental','planetary_metabolism','worldmind','living_transit','heavy_frames','closed_ecologies','ark_design','void_adaptation','stellar_navigation'];
  const transplantIds = ['reef', 'solar', 'mobile_nursery', 'cortex'];
  const carriedAnatomy = new Map();
  let savedContinental = false, savedPacking = false, savedVoyage = false, savedArrival = false, savedTransplant = false, observedContact = false, cargoAtDeparture = 0;
  for (let tick = 0; state.elapsed < maxSeconds && !state.ending; tick++) {
    resolveSupplementalStory(state);
    if (state.event) {
      if (state.event.id === 'city_crisis') {
        if (!attempt('choice', { id: 'shelter' })) command(state, 'choice', { id: 'wait' });
      } else {
        const preferred = state.event.choices.find(c => c.id === 'listen') || state.event.choices.find(c => /continue|consider|accept|observe|remember|protect/i.test(c.id)) || state.event.choices[0];
        if (state.event.id === 'late_contact') observedContact = true;
        command(state, 'choice', { id: preferred.id });
      }
    }
    if (!state.event) {
      const transplanted = withCommissioning && transplantIds.every(id => location('cinderbelt').organs[id] > 0);
      // No additional manual feeding after the bounded regional bootstrap.
      // Install sustainable power, gathering and cognition before expensive
      // research can crowd those functions out of the attention budget.
      const foundation = ensure('solar', 2) && ensure('reef', 3) && ensure('deepcortex', 2);
      if (foundation) for (const id of research) if (!ensure(id)) break;
      for (const id of ['renewal','combine','directorate']) {
        const faction = state.campaign.factions[id];
        if (!faction.treaty && !pending('treaty', id)) {
          const contact = state.sites.find(location => location.owner === id && location.discovered);
          if (contact && positionGroup(state, 'envoy', contact.id, attempt)) {
            if (faction.relation < -15) attempt('diplomatic-gift', { id });
            else attempt('treaty', { id });
          }
        }
      }
      for (const id of chain) {
        const here = location(id);
        if ((here.act || 1) > state.campaign.act) continue;
        if (!here.owned) {
          if (!here.discovered) exploreToward(state, id, attempt);
          else if (!pending('colonize', id)) {
            const access = accessReason(state, here);
            if (access) blockers.set(`access:${id}`, access);
            else { blockers.delete(`access:${id}`); attempt('colonize', { siteId: id }); }
          }
          continue;
        }
        const developed = here.organs.collector >= 2 && here.organs.conduit >= 1 && here.organs.heart >= 1 && here.organs.reef >= 1;
        const reserve = id === 'orbital' ? 6000 : developed ? 120 : 1000;
        if (here.reserve !== reserve) command(state, 'reserve', { siteId: id, value: reserve });
        if (id === 'orbital' && !here.importPriority) command(state, 'supply', { siteId: id });
        if (!ensure('collector', 2, id)) continue;
        if (!ensure('conduit', 1, id)) continue;
        if (!ensure('heart', 1, id)) continue;
        if (foundation && !(withCommissioning && id === 'orbital' && state.late.ark.built) && !ensure('reef', 1, id)) continue;
      }
      if (state.campaign.act >= 4 && !savedContinental) { save('continental'); savedContinental = true; }
      const orbital = location('orbital');
      if (orbital.owned && state.discoveries.includes('stellar_navigation') && !state.late.ark.built) {
        if (ensure('solar', 2, 'orbital') && ensure('mobile_nursery', 1, 'orbital')) {
          const institution = state.campaign.factions[orbital.owner];
          if (institution && institution.relation < 30) attempt('diplomatic-gift', { id: orbital.owner });
          for (const purpose of ['infrastructure', 'ark']) {
            if (!state.governance.agreements.some(a => a.status === 'active' && a.kind === 'land-permission' && a.siteIds.includes('orbital') && a.rights.purpose === purpose)) attempt('land-permission', { siteId: 'orbital', purpose });
          }
          if (!orbital.structures.some(s => s.id === 'orbital_nursery') && !pending('megaproject','orbital_nursery','orbital')) attempt('megaproject', { id:'orbital_nursery', siteId:'orbital' });
          if (!state.late.ark.built && ensure('ark', 1, 'orbital')) attempt('ark-mobilize', { siteId:'orbital' });
        }
      }
      if (state.late.ark.built && !state.late.ark.launched && !state.late.ark.voyage) {
        if (withCommissioning) {
          for (const organId of transplantIds) {
            if (state.mobility.cargo.some(cargo => cargo.organId === organId) || state.mobility.jobs.some(job => job.kind === 'pack' && job.organId === organId)) continue;
            if (!ensure(organId, 1, 'orbital')) continue;
            const capital = orbital.organCosts[organId].at(-1);
            if (attempt('mobility-pack', { organId, siteId: 'orbital' })) carriedAnatomy.set(organId, capital);
          }
          if (state.mobility.jobs.length && !savedPacking) { save('packing'); savedPacking = true; }
        }
        if (withPassengers && state.late.ark.passengers < 100000) attempt('ark-load', { id:'people' });
        if (state.late.ark.biomass < 1000) attempt('fleet-load', { vesselId:state.fleet.selectedVesselId, amount:200, reserve:0 });
        if (state.late.ark.biomass >= 1000 && (!withPassengers || state.late.ark.passengers >= 100000) && (!withCommissioning || transplantIds.every(id => state.mobility.cargo.some(cargo => cargo.organId === id)))) {
          const reserve = state.late.ark.biomass;
          if (attempt('fleet-voyage', { vesselId:state.fleet.selectedVesselId, targetId:'cinderbelt' })) cargoAtDeparture = reserve;
        }
      }
      if (state.late.ark.voyage?.progress > 30 && !savedVoyage) { save('in passage'); savedVoyage = true; }
      if (state.late.ark.location === 'cinderbelt' && !state.late.ark.voyage) {
        if (!savedArrival) { save('stellar arrival'); savedArrival = true; }
        if (!withCommissioning) return { state, milestones, snapshots, observedContact, cargoAtDeparture };
        for (const cargo of [...state.mobility.cargo]) attempt('mobility-unpack', { cargoId: cargo.id, siteId: 'cinderbelt' });
        if (transplantIds.every(id => location('cinderbelt').organs[id] > 0) && !savedTransplant) { save('transplanted'); savedTransplant = true; }
        if (state.late.commissioning.records.cinderbelt?.qualifiedAt !== null && state.late.commissioning.records.cinderbelt?.qualifiedAt !== undefined) {
          save('commissioned');
          return { state, milestones, snapshots, observedContact, cargoAtDeparture, carriedAnatomy: Object.fromEntries(carriedAnatomy) };
        }
      }
    }
    step(state, 1);
    if (tick % 120 === 0) resourceInvariants(state);
  }
  const view = getView(state);
  assert.fail(`Stellar journey stopped: ${JSON.stringify({elapsed:state.elapsed,act:state.campaign.act,ending:state.ending,event:state.event?.id,discoveries:state.discoveries,projects:state.projects,ark:state.late.ark,sites:state.sites.filter(s=>s.owned).map(s=>({id:s.id,biomass:s.biomass,feedstock:s.feedstock,health:s.health,organs:s.organs,rate:view.siteRates[s.id]})),blockers:[...blockers],actions:milestones.slice(-20)})}`);
}

function continueInheritanceJourney(opening, { resolution = 'separate', maxSeconds = 18000, dominion = false, commonwealth = false, host = false, onProgress } = {}) {
  assert.ok(['separate','bargain','join','resist','replace'].includes(resolution));
  assert.ok(!host || resolution === 'separate' && !dominion && !commonwealth, 'the dedicated Host route resolves separate inheritance');
  const homeId = host ? 'pelagos' : 'cinderbelt';
  const state = restoreGame(structuredClone(opening.state || opening));
  const start = state.elapsed, milestones = [], blockers = new Map();
  const site = id => state.sites.find(s => s.id === id);
  const ownMind = id => state.campaign.daughters.find(d=>['entrusted','independent'].includes(d.status)&&d.holdings.includes(id));
  const organById = new Map(ORGANS.map(o=>[o.id,o])), discoveryById = new Map(DISCOVERIES.map(d=>[d.id,d]));
  const attempt = (action, payload = {}) => {
    const result = act(state, action, payload), key = `${action}:${payload.id || ''}:${payload.siteId || ''}`;
    if(result.ok) { blockers.delete(key); if(action !== 'feed')milestones.push({time:state.elapsed,action,...payload}); }
    else blockers.set(key,result.message);
    return result.ok;
  };
  const pending = (kind,id,siteId) => state.projects.some(p=>p.kind===kind&&p.target===id&&(!siteId||p.siteId===siteId));
  function ensure(id, count = 1, siteId = HOME, ancestors = []) {
    assert.ok(!ancestors.includes(id),`Cyclic prerequisite ${id}`);
    const organ=organById.get(id), discovery=discoveryById.get(id), definition=organ||discovery;
    assert.ok(definition,`Unknown definition ${id}`);
    if(organ ? site(siteId).organs[id]>=count : state.discoveries.includes(id))return true;
    if(pending(organ?'build':'research',id,organ?siteId:null))return false;
    for(const req of definition.requires || []) {
      if(ORGANS.some(o=>o.id===req)&&state.organs[req])continue;
      if(!ensure(req,1,HOME,[...ancestors,id]))return false;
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
  let lastReport=start, savedFinale=false;
  for(let tick=0;state.elapsed-start<maxSeconds&&!state.ending;tick++) {
    answer(); if(state.event)continue;
    // Preserve offworld independence: never hand-feed a stellar body.
    // No manual feeding in inheritance.
    ensure('solar',3,HOME); ensure('deepcortex',3,HOME);
    const sourceReady=ensure('solar',2,'cinderbelt')&&ensure('reef',4,'cinderbelt')&&ensure('deepcortex',1,'cinderbelt');
    const arrived = !host || sourceReady && advanceHostMigration(state, { attempt, ensure });
    const localReady = arrived && (homeId === 'cinderbelt' ? sourceReady : ensure('reef',4,homeId)&&ensure('solar',2,homeId)&&ensure('deepcortex',1,homeId));
    if(sourceReady)ensure('seedcraft');
    if(localReady&&state.discoveries.includes('seedcraft'))ensure('void_nursery',1,homeId);
    // Transfer civic funding honestly; the institution remains free to spend it.
    if(!dominion&&!host&&state.late.ark.passengers>=100000&&!state.settlements.programs.length) {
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
      ensure('bulwark',1,HOME);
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
      ensure('bulwark',1,HOME);
      const soldiers=state.forces.groups.filter(g=>g.actorId==='player'&&g.formId==='colossus');
      const aboard=()=>soldiers.filter(g=>g.location.kind==='ark');
      const active=state.forces.operations.some(o=>o.actorId==='player'&&['moving','fighting','holding'].includes(o.status));
      if(ark.location==='cinderbelt'&&!ark.voyage&&!site('cradle').owned) {
        const growing=state.projects.filter(p=>p.kind==='creature'&&p.target==='colossus').length;
        if(state.organs.bulwark&&soldiers.length+growing<6)attempt('creature',{id:'colossus',siteId:'cinderbelt'});
        for(const g of soldiers.filter(g=>g.location.kind==='site'&&g.location.siteId==='cinderbelt'&&!g.operationId)) {
          if(g.biomass<60)attempt('group-supply',{groupId:g.id,amount:60});
          if(g.readiness>=.9&&g.biomass>=60)attempt('group-embark',{groupId:g.id});
        }
        if(aboard().length>=6&&ark.biomass<2600&&site('cinderbelt').biomass>1200)attempt('ark-load',{id:'biomass'});
        if(aboard().length>=6&&ark.biomass>=2600){
          if(!state.late.mother.opposed)attempt('mother-oppose');
          attempt('voyage',{id:'pelagos'});
        }
      }
      if(!ark.voyage&&ark.location==='pelagos'&&aboard().length>=5)attempt('voyage',{id:'rendezvous'});
      if(!ark.voyage&&['rendezvous','cradle'].includes(ark.location)) {
        const target=site(ark.location);
        if(!target.owned&&!active&&aboard().length)attempt('operation',{kind:'secure',sourceId:target.id,siteId:target.id,groupIds:aboard().map(g=>g.id),support:400,withdrawAt:.2});
        if(target.owned) {
          if(!target.organs.heart)attempt('ark-found');
          // Keep one physically supplied colossus at each captured port while
          // the expedition carries the rest onwards. No interstellar movement.
          const local=soldiers.filter(g=>g.location.kind==='site'&&g.location.siteId===target.id&&!g.operationId);
          if(target.id==='rendezvous') {
            for(const g of local.slice(1))attempt('group-embark',{groupId:g.id});
            if(aboard().length>=4&&!active)attempt('voyage',{id:'cradle'});
          }
        }
      }
    }
    if(dominion) {
      if(state.campaign.policies.authority!=='rule')attempt('policy-authority',{id:'rule'});
      ensure('bulwark',1,HOME);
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
          if(process.argv.includes('--churn-imports')&&at.importPriority)attempt('supply',{siteId:id});
          attempt('descendant-create',{siteId:id});
        }
      }
    }
    const ready=state.discoveries.includes('seedcraft')&&site(homeId).organs.void_nursery;
    const expectedConfiguration = host ? 'host' : dominion ? 'dominion' : commonwealth ? 'commonwealth' : 'partnership';
    const configurationReady = ready&&tick%10===0&&getView(state).configurations.qualified.includes(expectedConfiguration);
    if(ready&&tick%10===0&&!state.projects.some(p=>p.kind==='finale')&&configurationReady) {
      attempt('finale',{id:resolution});
    }
    if(state.projects.some(p=>p.kind==='finale')&&!savedFinale) {
      assert.deepEqual(restoreGame(structuredClone(state)),state,'committed inheritance round-trips'); savedFinale=true;
    }
    step(state,1);
    // The simulation bounds completed-operation history. Preserve only wins
    // actually observed during this public-action run in the external journal.
    if(resolution==='replace')for(const operation of state.forces.operations.filter(o=>o.actorId==='player'&&o.status==='won')) {
      if(observedWins.has(operation.id))continue;
      observedWins.add(operation.id);milestones.push({time:state.elapsed,action:'operation-won',operationId:operation.id,kind:operation.kind,siteId:operation.targetId});
    }
    if(tick%120===0)resourceInvariants(state);
    if(onProgress&&state.elapsed-lastReport>=600) {lastReport=state.elapsed;onProgress(summary());}
  }
  function summary() {
    const view=getView(state);
    return {elapsed:state.elapsed,elapsedSinceOpening:state.elapsed-start,resolution,ending:state.ending,discoveries:state.discoveries,projects:state.projects,
      configurations:view.configurations.qualified,host:host?view.configurations.host:undefined,forces:resolution==='replace'?state.forces.groups.map(g=>({id:g.id,actorId:g.actorId,formId:g.formId,location:g.location,readiness:g.readiness,biomass:g.biomass,capital:g.capital,operationId:g.operationId})):undefined,mother:{opposed:state.late.mother.opposed,repelled:state.late.mother.repelled,capability:view.late.mother.capability},operations:state.forces.operations.filter(o=>o.actorId==='mother'||o.actorId==='player'),finales:view.late.finales,ark:state.late.ark,negotiation:state.lineage.negotiation,compact:state.lineage.compact,
      sites:state.sites.filter(s=>[HOME,'cinderbelt','pelagos',...(resolution==='replace'?['rendezvous','cradle']:[]),...(dominion?['coast','floodplain','granary']:[]),...(commonwealth?['marsh','quarry','ridge']:[])].includes(s.id)).map(s=>({id:s.id,biomass:s.biomass,health:s.health,organs:s.organs,rate:view.siteRates[s.id]})),
      dominion:dominion?view.dominion.qualification:undefined,descendants:commonwealth?view.descendants:undefined,blockers:[...blockers],actions:milestones.slice(-12)};
  }
  const report=summary();
  if(state.ending?.kind!=='inheritance'||state.late.outcome?.resolution!==resolution) {
    // Return a precise block for pilots. Acceptance tests must assert completed.
    return {completed:false,state,milestones,report};
  }
  resourceInvariants(state); assert.deepEqual(restoreGame(structuredClone(state)),state,'completed inheritance round-trips');
  return {completed:true,state,milestones,report};
}

// Optional dedicated depletion/migration run: node scripts/report-diverse-routes.mjs --host [origin]
const selectedOrigin=process.argv.slice(2).find(arg=>!arg.startsWith('--'));
const scenarios=process.argv.includes('--host')
 ? [{origin:selectedOrigin||'hollow',feeds:3,strategy:'host',resolution:'separate',host:true}]
 : [{origin:'marsh',feeds:2,strategy:'cooperative',resolution:'separate'},{origin:'quarry',feeds:4,strategy:'coercive',resolution:'separate',dominion:true},{origin:'reservoir',feeds:3,strategy:'commonwealth',resolution:'separate',commonwealth:true}];
const results=[];
for(const scenario of scenarios.filter(x=>!selectedOrigin||x.origin===selectedOrigin)){
 HOME=scenario.origin;FEEDS=scenario.feeds;stage='regional';current=null;
 journal={success:{},failures:{},repeated:{},expenditures:0,manualIncome:0,automatedIncome:0,maxDecisionGap:0,lastDecision:0,maxStructuralGap:0,lastProgress:0,lastSignature:''};
 let result, stop;
 try{const opening=playStellarJourney({withCommissioning:true,withPassengers:true});stage='inheritance';result=continueInheritanceJourney(opening,scenario);}catch(error){stop=error.message;}
 const s=result?.state||current,v=s&&getView(s);if(s)resourceInvariants(s);
 const report={scenario,completed:!!result?.completed,stage,elapsed:s?.elapsed,ending:s?.ending,stop:stop?.slice(0,1200),counts:journal.success,manualIncome:round(journal.manualIncome),automatedIncome:round(journal.automatedIncome),expenditures:round(journal.expenditures),maxDecisionGap:journal.maxDecisionGap,maxStructuralGap:journal.maxStructuralGap,finalDecisionGap:s.elapsed-journal.lastDecision,configurations:v?.configurations.qualified,discoveries:s?.discoveries,projects:s?.projects.map(p=>({kind:p.kind,target:p.target,progress:p.progress,duration:p.duration})),sites:s?.sites.filter(x=>x.owned).map(x=>({id:x.id,biomass:round(x.biomass),feedstock:round(x.feedstock),organs:x.organs,rate:v.siteRates[x.id]})),mostRepeated:Object.entries(journal.repeated).sort((a,b)=>b[1]-a[1]).slice(0,15),failedPrerequisites:Object.entries(journal.failures).sort((a,b)=>b[1]-a[1]).slice(0,20),finales:v?.late.finales,inheritanceReport:result?.report};
 results.push(report);writeFileSync(`docs/diverse-route-${HOME}${scenario.host?'-host':''}${process.argv.includes('--rigid-field-source')?'-field-control':process.argv.includes('--churn-imports')?'-import-control':''}.json`,JSON.stringify(report,null,2)+'\n');console.error(`${HOME}: ${report.completed?'COMPLETE':'INCOMPLETE'} at ${s.elapsed}s (${stage})`);
}
console.log(JSON.stringify({schema:1,bounds:{regional:4000,stellarTotal:20000,inheritanceAdditional:18000,structuralStall:1200},results},null,2));
