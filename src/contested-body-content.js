/** Fictional operational rules. These links are specific represented catchments,
 * not the atlas's unrelated sea/air travel edges and not a global hydrology map. */
export const CONTESTED_BODY_TERMS = Object.freeze({
  mandateCost: 12, redundancyCost: 48, redundancySeconds: 30, reconcileSeconds: 20,
  pulseSeconds: 15, historyLimit: 96, supportLimit: 96, maxPulses: 64,
  normalHealth: .4, redundantHealth: .1,
});
export const CONTESTED_BODY_MANDATES = Object.freeze([
  { id: 'central', name: 'One central answer', maintenance: .2, gather: 1, projects: 1,
    description: 'Direct regional priorities from the central heart. If the nerve route breaks, new orders are delayed and the distant body continues its funded work.' },
  { id: 'distributed', name: 'Regional discretion', maintenance: .35, gather: 1.08, projects: .9,
    description: 'Allow local feeding habits to guide the body. Gathering increases 8% and construction slows 10%; connected thought costs 0.35 energy/s.' },
  { id: 'care', name: 'Protect local dependents', maintenance: .5, gather: .65, projects: .85,
    description: 'Authorize the body to refuse destructive feeding. Gathering drops 35%, construction drops 15%, and coordination uses 0.5 energy/s. Neighbors retain their rights and promised support.' },
]);
export const CONTESTED_BODY_WATERSHEDS = Object.freeze([
  { id: 'fildes-runoff', sourceId: 'quarry', targetId: 'reservoir', name: 'Fildes moraine runoff', delay: 30, water: .24, soil: .16,
    description: 'Water runs off the moraine into the meltwater basin, carrying upstream damage with it. Restoring the ground can clear that runoff.' },
  { id: 'fildes-outflow', sourceId: 'reservoir', targetId: 'marsh', name: 'Meltwater to coastal pools', delay: 30, water: .3, soil: .12,
    description: 'The coastal pools receive water from the meltwater basin. They feel heavy withdrawals before upstream restoration begins to help them.' },
  { id: 'rhine-outflow', sourceId: 'foundry', targetId: 'floodplain', name: 'Rhine industrial outflow', delay: 60, water: .38, soil: .2,
    description: 'Water draining the German industrial reach continues into the Dutch delta. Intensive upstream feeding can send poorer water onto Dutch soil and through inhabited communities.' },
  { id: 'meuse-outflow', sourceId: 'plateau', targetId: 'floodplain', name: 'Ardennes to the delta', delay: 75, water: .28, soil: .22,
    description: 'Ardennes streams feed the Rhine–Meuse delta. Work to restore these hills helps the water downstream, alongside whatever damage is still arriving from the Rhine.' },
  { id: 'yamuna-irrigation', sourceId: 'metropolis', targetId: 'granary', name: 'Yamuna irrigation reach', delay: 90, water: .4, soil: .14,
    description: 'Below Delhi, Yamuna water supplies farm irrigation. Reduce your withdrawals, fund treatment in the farming towns, or combine the two responses.' },
  { id: 'magellan-catchments', sourceId: 'uplands', targetId: 'coast', name: 'Patagonian coastal catchments', delay: 60, water: .25, soil: .18,
    description: 'Heavy feeding in the southern uplands affects streams reaching coastal habitats and ports. Restored ground retains water along their route.' },
].map(Object.freeze));
export const CONTESTED_BODY_SITUATIONS = Object.freeze({
  severed: { id: 'thought-interrupted', title: 'A region answers late', text: 'No new answer comes along the nerve route. The distant body continues work already funded. Restore the connection, then allow time to learn what it did while cut off; those choices may already have changed conditions there.' },
  protected: { id: 'local-care-limit', title: 'The local promise has a cost', text: 'Protecting local dependents has reduced the body’s growth. You can maintain its instruction or send another, while the people living beside it retain their rights.' },
  downstream: { id: 'downstream-burden', title: 'The gain arrives elsewhere as a loss', text: 'Damage from upstream is on its way downriver. Feeding more slowly can help the next season, but towns need clean water before then. You can pay for treatment or restore the damaged ground around them.' },
  recovery: { id: 'another-way-to-live', title: 'Repair without erasing the past', text: 'Treatment can clean the water while restoration repairs the surrounding ground. Neither brings back lost species or removes the failure from the town’s history.' },
});
