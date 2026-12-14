/** Political independence is not autarky. Only local operating surplus and
 * affordable, currently contracted revenue advance a viability observation.
 * Gifts/imported cargo never become produced output. */
export function operationalIndependence(s, site, forecast = {}) {
  const r = forecast.siteRates?.[site?.id] || {};
  const localNet = Number.isFinite(r.biomassRate) ? r.biomassRate : (r.gather || 0) - (r.fuel || 0) - (r.arkSupply || 0) - (r.healing || 0) - (r.settlementUpkeep || 0) - (r.transfer || 0);
  const receipts = (forecast.treatyTransfers || []).filter(t => t.to === site?.id);
  // This is the forecast's earned service payment, not opening stock or aid.
  const contractedIncome = receipts.reduce((n, t) => {
    const bank = s.campaign?.factions?.[t.from];
    return n + (bank?.treaty && bank.biomass > 0 ? Math.min(Math.max(0, t.amount || 0), bank.biomass / 60) : 0);
  }, 0);
  const imports = Math.max(0, r.importRate || 0) + contractedIncome + Math.max(0, forecast.controlledIncome?.[site?.id] || 0) + (forecast.homeId === site?.id ? Math.max(0, forecast.pactIncome || 0) : 0);
  const operatingSurplus = localNet + contractedIncome;
  const deficitWithoutContract = Math.max(0, -localNet);
  const reserveSeconds = deficitWithoutContract > 0 ? Math.max(0, site?.biomass || 0) / deficitWithoutContract : null;
  return { localNet, contractedIncome, operatingSurplus, imports, subsidyDependent: operatingSurplus < 0, contractDependent: localNet < 0 && contractedIncome > 0, reserveSeconds, isolatedSurvival: localNet >= .25 && imports <= 1e-8 };
}
