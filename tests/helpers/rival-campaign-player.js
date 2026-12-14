import assert from 'node:assert/strict';
import { act, restoreGame } from '../../src/engine.js';
import { step, resolveSupplementalStory } from './story-driver.js';
import { playStellarJourney, resourceInvariants } from './campaign-player.js';

// Observe a fresh public-action opening, then stop developing it at the first
// actual funded rival claim. No reserve, territory, actor, or plan is injected.
export function playEarnedRivalCompromise({ maxSeconds = 4500 } = {}) {
  let before;
  const opening = playStellarJourney({ maxSeconds, stopWhen(s) {
    if (s.sibling.rivalry.plan) return true;
    before = { elapsed:s.elapsed, sibling:structuredClone(s.sibling),
      sites:s.sites.filter(t=>t.owner==='sibling').map(t=>({id:t.id,biomass:t.biomass})),
      groups:structuredClone(s.forces.groups.filter(g=>g.actorId==='sibling')) };
    return false;
  }});
  let state = opening.state;
  const snapshots = [];
  function save(label) {
    resourceInvariants(state);
    const serialized=JSON.parse(JSON.stringify(state));
    const restored=restoreGame(serialized);
    assert.deepEqual(restored,state,`${label}: exact native save`);
    state=restored;
    snapshots.push({label,elapsed:state.elapsed});
  }
  save('funded claim before response');
  const funded=structuredClone(state), plan=state.sibling.rivalry.plan;
  const result=act(state,'sibling-rival-compromise',{id:plan.id});
  assert.equal(result.ok,true,`Lawful public compromise rejected: ${result.message}`);
  const accepted=structuredClone(state);
  const blocked=act(state,'colonize',{siteId:plan.targetId});
  assert.equal(blocked.ok,false,'An accepted promise must prevent a competing root');
  assert.match(blocked.message,/promised|compromise/i);
  assert.deepEqual(state,accepted,'Rejected competing claim must not charge or mutate state');
  save('accepted territorial promise');
  let uninterrupted=null, beforeCompletion=null;
  function advance(s) {
    resolveSupplementalStory(s);
    if(s.event) {
      const choice=s.event.choices.find(c=>['listen','consider','wait','continue','observe'].includes(c.id))||s.event.choices[0];
      const reply=act(s,'choice',{id:choice.id}); assert.equal(reply.ok,true,reply.message);
    }
    for(const own of s.sites.filter(t=>t.owned))act(s,'feed',{siteId:own.id});
    step(s,1);
  }
  for(let ticks=0;ticks<4500&&state.elapsed<maxSeconds&&!state.ending;ticks++) {
    const current=state.sibling.rivalry.plan;
    if(!['travel','claiming'].includes(current.status))break;
    if(current.progress>=60&&!uninterrupted) {
      assert.equal(current.status,'claiming');
      assert.ok(state.forces.reservations.some(q=>q.id===current.reservationId&&q.groupIds.includes(current.envoyId)), 'Actual envoy is reserved during construction');
      assert.equal(state.sites.find(t=>t.id===current.sourceId).owner,'sibling');
      assert.equal(state.sites.find(t=>t.id===current.targetId).owner,null);
      uninterrupted=structuredClone(state);
      save('in-progress reserved envoy');
    }
    beforeCompletion=structuredClone(state.sites.find(t=>t.id===current.sourceId));
    advance(state);
    if(uninterrupted)advance(uninterrupted);
  }
  assert.equal(state.sibling.rivalry.plan.status,'completed',`Bounded rival result: ${JSON.stringify({elapsed:state.elapsed,plan:state.sibling.rivalry.plan,event:state.event?.id,ending:state.ending})}`);
  assert.ok(uninterrupted,'Witness real construction before resuming');
  assert.deepEqual(state,uninterrupted,'Resumed construction must exactly match uninterrupted continuation');
  save('completed territorial transfer');
  return {state,before,funded,accepted,blocked,beforeCompletion,snapshots,milestones:opening.milestones};
}
