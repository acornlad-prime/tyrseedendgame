import {HIDDEN_COMPOSITE_FORM,hiddenCompositeScale} from './hidden-body-forms.js';
// Reconstructed authored adaptations. Paid tissue changes the same bodies;
// multipliers affect actual simulation work, never the displayed count alone.
import { CREATURES } from './content.js';
import { LATE_CREATURES } from './late-content.js';
const forms = [...CREATURES, ...LATE_CREATURES,HIDDEN_COMPOSITE_FORM];
const normal = Object.freeze({ strength: 1, work: 1, upkeep: 1, travel: 1, field: 1, damage: 1 });
export const ADAPTATIONS = Object.freeze([
  Object.freeze({ id: 'armor', name: 'Layered armor', description: '35% stronger defense and 30% less combat injury; 30% heavier upkeep, passage supply and travel time.', requires: 'defense', combatOnly: true, ratio: .35, duration: 60, energy: 2, attention: 1, modifiers: Object.freeze({ ...normal, strength: 1.35, damage: .7, upkeep: 1.3, travel: 1.3, field: 1.3 }) }),
  Object.freeze({ id: 'fleet', name: 'Fleet limbs', description: '35% shorter journeys; 20% less defense, 20% more local upkeep and 15% more field supply.', requires: 'mobility', combatOnly: false, ratio: .2, duration: 45, energy: 2, attention: 1, modifiers: Object.freeze({ ...normal, strength: .8, travel: .65, upkeep: 1.2, field: 1.15 }) }),
  Object.freeze({ id: 'efficient', name: 'Efficient metabolism', description: '35% less local upkeep and 20% less field supply; 20% less work, 25% less defense and 15% longer journeys.', requires: 'symbiosis', combatOnly: false, ratio: .25, duration: 60, energy: 2, attention: 1, modifiers: Object.freeze({ ...normal, strength: .75, work: .8, upkeep: .65, travel: 1.15, field: .8 }) }),
]);
export const adaptationFor = id => ADAPTATIONS.find(a => a.id === id) || null;
export const groupModifiers = group => {const m=adaptationFor(group?.adaptation?.id)?.modifiers||normal;const active=group?.parked?{...m,strength:0,work:0}:group?.moltJobId?{...m,strength:m.strength*.75,work:0,damage:m.damage*1.15}:m;if(group?.formId!==HIDDEN_COMPOSITE_FORM.id)return active;const scale=hiddenCompositeScale(group);return {...active,strength:active.strength*scale,work:active.work*scale,upkeep:m.upkeep*scale,field:m.field*scale};};
export const groupUpkeep = group => (forms.find(f => f.id === group.formId)?.energy || 0) * group.capital.length * groupModifiers(group).upkeep;
export const groupTravelDuration = group => (30 + (group.formId === 'colossus' ? 20 : 0)) * groupModifiers(group).travel;
export function adaptationQuote(group, id) {
  const d = adaptationFor(id); if (!d || !group?.capital?.length) return null;
  const baseCapital = group.capital.reduce((n, cost) => n + cost, 0);
  return { cost: baseCapital * d.ratio, duration: d.duration, energy: d.energy, attention: d.attention, baseCapital, bodyCount: group.capital.length };
}
