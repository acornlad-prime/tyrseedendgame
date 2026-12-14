import { ORGANS as EARLY_ORGANS } from './content.js';
import { LATE_ORGANS } from './late-content.js';
import { MEGAPROJECTS } from './late.js';
import { distributedBodyOperatingCount, distributedBodyMaintenanceCount } from './distributed-body.js';
import { hungerMarineEffects } from './hunger-marine.js';

const ORGANS = [...EARLY_ORGANS, ...LATE_ORGANS];
const FUELED = ORGANS.filter(o => o.fuel), SUPPLY = ORGANS.filter(o => o.supply), MAINTENANCE = ORGANS.filter(o => o.energy);
const structure = (site, key) => (site.structures || []).reduce((n, row) => n + (MEGAPROJECTS.find(d => d.id === row.id)?.[key] || 0), 0);

/** Repeated organs retain their recorded crowded-site scaffolding as real mass.
 * It has a small upkeep, but does not pretend to be extra mouths or collectors.
 * The count cap and local space still encourage spreading into another body. */
export function anatomicalSupportMaintenance(site){
 const support=ORGANS.reduce((n,o)=>n+Math.max(0,(site.organCosts?.[o.id]||[]).reduce((a,k)=>a+(Number.isFinite(k)?k:0),0)-(site.organs?.[o.id]||0)*o.cost),0);
 return support*.001;
}

/** Controller-free energy allocation. A different owner is not a physical modifier. */
export function bodyEnergyBalance(supply, maintenance) {
  supply = Math.max(0, supply); maintenance = Math.max(0, maintenance);
  const maintenanceDeficit = Math.max(0, maintenance - supply);
  return { supply, maintenance, maintenanceDeficit, maintenanceFactor: maintenance ? Math.min(1, supply / maintenance) : 1,
    deficitFraction: maintenance ? maintenanceDeficit / maintenance : 0, available: Math.max(0, supply - maintenance) };
}

/**
 * One anatomical operating calculation for player, daughters and independent minds.
 * Bonuses describe actual installed services and explicit policies, never owner IDs.
 * Fuel is limited to opening local stock; gathering later this tick cannot fund it.
 */
export function bodyOperatingQuote(s, site, options = {}) {
  const { supplyBonus = 0, maintenanceBonus = 0, organMaintenanceMultiplier = 1,
    maintenanceMultiplier = 1, mobileEnergy = 0, dt = .25 } = options;
  // Fuel, supply and maintenance read the same immutable anatomy in this quote.
  // Reuse each lookup locally; nothing survives a quote or a native mutation.
  const operatingCounts = new Map();
  const operating = id => {
    if (!operatingCounts.has(id)) operatingCounts.set(id, distributedBodyOperatingCount(s, site, id));
    return operatingCounts.get(id);
  };
  const fuelCapacity = FUELED.reduce((n, o) => n + (o.fuel || 0) * operating(o.id), 0);
  const fuelFactor = fuelCapacity ? Math.min(1, Math.max(0, site.biomass) / (fuelCapacity * dt)) : 1;
  const solarMultiplier = hungerMarineEffects(s, site).solarMultiplier;
  const organSupply = SUPPLY.reduce((n, o) => n + (o.supply || 0) * operating(o.id)
    * (o.fuel ? fuelFactor : 1) * (['collector', 'solar'].includes(o.id) ? solarMultiplier : 1), 0);
  const organMaintenance = MAINTENANCE.reduce((n, o) => n + o.energy * (distributedBodyMaintenanceCount(s, site, o.id)
    + operating(o.id) * (organMaintenanceMultiplier - 1)), 0);
  const supportMaintenance=anatomicalSupportMaintenance(site);
  const balance = bodyEnergyBalance(site.baseEnergy + supplyBonus + structure(site, 'supply') + organSupply,
    (maintenanceBonus + supportMaintenance + (site.core ? 1 : .5) + structure(site, 'energy') + organMaintenance + mobileEnergy) * maintenanceMultiplier);
  return { ...balance, fuelCapacity, fuelFactor, fuel: fuelCapacity * fuelFactor, solarMultiplier,
    organSupply, organMaintenance, supportMaintenance, maintenanceMultiplier,
    survivalWindow: balance.deficitFraction ? Math.max(0, 60 - site.brownout) + site.health * 240 / balance.deficitFraction : null };
}

/** Same brownout grace and damage for the same physical deficit, regardless of owner. */
export function advanceBodyCondition(site, quote, dt, { residentShortfall = 0, healingRate = 0 } = {}) {
  if (quote.maintenanceDeficit > 0 || residentShortfall > 1e-9) {
    const before = site.brownout; site.brownout += dt;
    const deterioration = Math.max(0, site.brownout - 60) - Math.max(0, before - 60);
    site.health = Math.max(0, site.health - deterioration * Math.max(quote.deficitFraction, residentShortfall) / 240);
    return { warning: before === 0, collapsed: site.health <= 0 };
  }
  site.brownout = 0; site.health = Math.min(1, site.health + healingRate * dt);
  return { warning: false, collapsed: false };
}
