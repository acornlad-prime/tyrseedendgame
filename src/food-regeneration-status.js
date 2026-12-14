/** Microscopic pockets remain finite. Paid integration changes the source to
 * regional terrain; it does not bypass feeding policy, ecology or native caps. */
export function regionalRegenerationAllowed(state, site, localFood) {
  return !localFood || (state.localHabitat?.siteId === site?.id && state.localHabitat?.territorialIntegrated === true);
}

/** Explain the effective forecast, not nominal organ capacity. No mutation or quote. */
export function foodRegenerationStatus(state, site, rate = {}) {
  const policy = rate.feedPolicy || 'mixed';
  const regenerationKgPerSecond = Math.max(0, Number(rate.regen) || 0);
  const finitePockets = !regionalRegenerationAllowed(state, site, rate.localHabitat);
  if (policy === 'consume') return { policy, regenerationKgPerSecond, blocked: true,
    reason: 'Consumption policy disables all regional feedstock regeneration, including cultivation reefs.',
    guidance: 'Choose a paid Cultivation strategy in Operations → Feeding policy if you want regeneration. Its payer needs spendable food above its Keep food reserve, and the transition needs supplied work. Ecology still limits recovery.' };
  if (finitePockets) return { policy, regenerationKgPerSecond, blocked: true,
    reason: 'This gut still uses finite microscopic pockets; regional regeneration is not connected to its food source.',
    guidance: 'Review Integrate regional feeding under Feeding ground. It costs 120 kg and 40 supplied seconds, and requires four feeding tendrils or a regional processing organ.' };
  return { policy, regenerationKgPerSecond, blocked: regenerationKgPerSecond <= 0,
    reason: regenerationKgPerSecond > 0 ? 'Regional feedstock regenerates at the current forecast rate, up to the remaining native source capacity.' : 'No regional feedstock regeneration is currently available.',
    guidance: 'Regeneration replenishes feedstock, not stored food. Working intake and digestion must still turn it into usable biomass; power, operating anatomy, ecology and permanent source losses still apply.' };
}

export function regenerationOrganCopy(organ, rate = {}) {
  if (!(organ?.regen > 0)) return {};
  const status = rate.regeneration;
  return {
    subtitle: `Base intake capacity +${organ.rate || 0} kg/s · base regeneration +${organ.regen} kg/s (conditional)`,
    description: `${organ.description || ''} ${status ? `${status.reason} ${status.guidance}` : 'Actual regeneration depends on feeding policy, power, source access and ecology; it is not an unconditional food income.'}`.trim(),
    regenerationStatus: status || null,
  };
}
