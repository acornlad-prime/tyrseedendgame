import { createGame } from '../../src/engine.js';
import { paidGroup } from './force-fixtures.js';
import { createContestedStrategy } from '../../src/contested-strategy.js';
/** Prepared native mechanics scenario, not an earned campaign/playthrough. */
export function preparedContestedStrategyScenario({count = 6} = {}) {
  const s = createGame('hollow',{initializeMicrobial:false});
  s.event = null; s.campaign.act = 3; s.campaign.policies.authority = 'rule';
  for (const id of ['rooting','mobility','sovereignty']) if (!s.discoveries.includes(id)) s.discoveries.push(id);
  for (const id of ['hollow','quarry','city','foundry']) {
    const t = s.sites.find(t => t.id === id); t.discovered = true;
    if (id === 'hollow' || id === 'quarry') {
      t.owned = true; t.health = 1; t.ruined = false; t.biomass += 6000; s.stats.gathered += 6000; s.totalGathered += 6000;
      for (const [organId,cost] of [['heart',100],['collector',30],['cortex',45]]) if (!(t.organs[organId] > 0)) { t.organs[organId] = 1; t.organCosts[organId] = [cost]; t.biomass -= cost; s.stats.spent += cost; }
    }
  }
  s.selectedSite = 'quarry';
  const g = paidGroup(s,'warden','quarry',{fundingSiteId:'quarry',count,biomass:10});
  s.contestedStrategy = createContestedStrategy(s);
  const plan = {objective:'conquest',sourceId:'quarry',targetId:'city',groupIds:[g.id],budget:140,reserve:40,withdrawAt:.5,minReadiness:.35,maxSeconds:600,holdSeconds:15,confirm:true};
  return {s,plan,groupId:g.id};
}
