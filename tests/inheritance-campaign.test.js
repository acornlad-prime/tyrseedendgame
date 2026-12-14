import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreGame, getView } from '../src/engine.js';
import { playStellarJourney } from './helpers/campaign-player.js';
import { continueInheritanceJourney } from './helpers/inheritance-player.js';

// Opt-in release acceptance, separate from routine fast checks:
// LONG_HUNGER_CAMPAIGNS=release node --test tests/inheritance-campaign.test.js
// LONG_HUNGER_CAMPAIGNS=join,commonwealth,host node --test tests/inheritance-campaign.test.js
// One fresh earned opening is deliberately exported into alternate continuations.
// No fixture funding, discoveries, capital, ownership or proof records are added.
const branches = {
  separate:{resolution:'separate'}, host:{resolution:'separate',host:true}, bargain:{resolution:'bargain'}, dominion:{resolution:'separate',dominion:true},
  replace:{resolution:'replace'}, join:{resolution:'join'}, resist:{resolution:'resist'}, commonwealth:{resolution:'separate',commonwealth:true},
};
const requested=(process.env.LONG_HUNGER_CAMPAIGNS||'').split(',').filter(Boolean);
const selected=requested.includes('release')?Object.keys(branches):requested;
assert.ok(selected.every(key=>Object.hasOwn(branches,key)),'LONG_HUNGER_CAMPAIGNS must name a supported branch or release.');

test('earned inheritance campaigns (opt-in release acceptance)', {timeout:300000 * (selected.length + 1),skip:!selected.length}, async t => {
  const opening=playStellarJourney({withCommissioning:true,withPassengers:true});
  const original=JSON.stringify(opening.state);
  for(const name of selected) await t.test(name,()=>{
    const options=branches[name],{resolution,dominion,commonwealth,host}=options;
    const result=continueInheritanceJourney(opening,{...options,maxSeconds:10000});
    assert.equal(result.completed,true,JSON.stringify(result.report));
    const s=result.state;
    assert.equal(s.ending.kind,'inheritance'); assert.equal(s.late.outcome.resolution,resolution);
    assert.deepEqual(s.late.outcome.configurations,host?['host']:dominion?['dominion']:commonwealth?['partnership','commonwealth']:['partnership']);
    assert.equal(s.late.outcome.legacy,false);
    assert.ok(s.discoveries.includes('seedcraft'));
    assert.ok(s.sites.find(x=>x.id===(host?'pelagos':'cinderbelt')).organs.void_nursery>0);
    assert.ok(result.milestones.some(m=>m.action==='build'&&m.id==='void_nursery'));
    assert.ok(result.milestones.some(m=>m.action==='finale'&&m.id===resolution));
    if(dominion) {
      assert.equal(getView(s).dominion.qualification.qualified,true);
      assert.equal(s.forces.occupations.filter(o=>o.actorId==='player').length,3);
      assert.equal(result.milestones.filter(m=>m.action==='dominion-appropriate').length,3);
      assert.ok(result.milestones.filter(m=>m.action==='creature'&&m.id==='colossus').length>=3);
      assert.ok(getView(s).dominion.qualification.evidence.challenged);
    } else if (host) {
      assert.ok(result.milestones.some(m=>m.action==='mobility-strip'&&m.siteId==='cinderbelt'));
      assert.ok(result.milestones.some(m=>m.action==='fleet-load'));
      assert.ok(result.milestones.some(m=>m.action==='fleet-voyage'&&m.targetId==='pelagos'));
      assert.ok(result.milestones.some(m=>m.action==='fleet-unload'));
      assert.ok(s.mobility.stripped.cinderbelt.consumed>=600);
      assert.ok(s.configurations.hostDeliveries.some(r=>r.sourceId==='cinderbelt'&&r.targetId==='pelagos'&&r.amount>=300));
      assert.equal(s.sites.find(x=>x.id==='cinderbelt').population,0);
      assert.ok(s.late.commissioning.records.pelagos.qualifiedAt!==null);
    } else assert.ok(result.milestones.some(m=>m.action==='settlement-start'));
    if(commonwealth) {
      assert.equal(s.descendants.records.length,3);
      assert.equal(result.milestones.filter(m=>m.action==='descendant-create').length,3);
      assert.ok(s.descendants.records.every(r=>r.proof.qualifiedAt!==null));
      for(const record of s.descendants.records)assert.equal(s.campaign.daughters.find(d=>d.id===record.daughterId).status,'independent');
    }
    assert.ok(s.stats.spent>opening.state.stats.spent+900+1800+2400);
    assert.deepEqual(restoreGame(structuredClone(s)),s);
    if(resolution==='separate') {
      assert.equal(s.late.ark.location,host?'pelagos':'cinderbelt'); assert.ok(s.late.ark.biomass>=1000);
      assert.equal(getView(s).late.commissioning.qualified,true);
    } else if(resolution==='resist') {
      assert.equal(s.late.mother.opposed,true); assert.ok(s.late.mother.repelled>=1);
      assert.ok(s.forces.operations.some(o=>o.actorId==='mother'&&(o.progress>0||o.losses>0)&&['withdrawn','lost'].includes(o.status)));
      assert.ok(s.sites.find(x=>x.id==='pelagos').organs.heart);
      assert.ok(result.milestones.some(m=>m.action==='mother-oppose'));
      assert.ok(result.milestones.filter(m=>m.action==='group-embark').length>=4);
    } else if(resolution==='replace') {
      const capability=getView(s).late.mother.capability;
      assert.equal(capability.defeated,true); assert.equal(capability.strongholdControlled,true);
      assert.equal(s.late.mother.opposed,true);
      for(const id of ['rendezvous','cradle']) {
        assert.ok(s.sites.find(x=>x.id===id).owned);
        assert.ok(result.milestones.some(m=>m.action==='operation-won'&&m.siteId===id&&m.kind==='secure'),`${id} must have a witnessed paid capture`);
        assert.ok(result.milestones.some(m=>m.action==='voyage'&&m.id===id));
      }
      assert.ok(result.milestones.filter(m=>m.action==='group-embark').length>=6);
      assert.ok(result.milestones.filter(m=>m.action==='creature'&&m.id==='colossus').length>=7);
      assert.ok(s.sites.find(x=>x.id==='cinderbelt').owned,'the expedition retains its actual nursery home');
      assert.ok(s.forces.groups.some(g=>g.actorId==='player'&&g.formId==='colossus'&&g.location.kind==='site'&&g.location.siteId==='cinderbelt'),'paid defense remains at the home while the expedition sails');
      assert.equal(s.forces.groups.some(g=>g.actorId==='mother'),false);
    } else {
      assert.equal(s.late.mother.paid,resolution==='join'?1000:500);
      assert.equal(s.lineage.compact.kind,resolution==='join'?'join':'autonomy'); assert.equal(s.lineage.compact.status,'active');
      assert.equal(s.lineage.compact.terms.id,'provision'); assert.ok(s.lineage.compact.deliveries>=1);
      assert.equal(s.lineage.received,s.lineage.compact.deliveries*s.lineage.compact.terms.amount);
      assert.ok(result.milestones.some(m=>m.action==='mother-clause-pay'));
      assert.equal(s.lineage.compact.recipientId,'rendezvous'); assert.equal(s.lineage.compact.siteId,'pelagos');
      assert.ok(result.milestones.some(m=>m.action==='mother-pay'));
      assert.ok(result.milestones.some(m=>m.action===(resolution==='join'?'mother-compact':'mother-parley')));
      assert.ok(result.milestones.some(m=>m.action==='voyage'&&m.id==='pelagos'));
    }
    t.diagnostic(JSON.stringify({branch:name,resolution,elapsed:s.elapsed,stellarSeconds:s.elapsed-opening.state.elapsed,configurations:s.late.outcome.configurations,spent:s.stats.spent}));
  });
  assert.equal(JSON.stringify(opening.state),original,'alternate continuations never mutate their common earned opening');
});
