import { planetaryDomainEcologicalImpact } from './planetary-scale-ecology.js';
/** Domain ecological functions, not material stores. This small static-only
 * boundary can be consumed by the native field owner without an import cycle. */
import { earthDomainForState } from './earth-setting.js';
import { LIVING_PLANET_POLICIES } from './living-planet-content.js';
const finite = n => Number.isFinite(n) ? Math.max(0, n) : 0;
const clamp = n => Math.max(0, Math.min(1, finite(n)));
export function livingPlanetDomainNative(s, domain) {
  const d = earthDomainForState(s,domain);
  if (!d) return { integrity: 1, permanent: 0, alien: 0 };
  const r = s.hungerDomains?.domains?.[d.id], b = s.hungerBiosphere?.domains?.[d.id];
  const regional = planetaryDomainEcologicalImpact(s, d.id);
  const consumed = Math.max(finite(r?.consumedArea), finite(b?.consumedArea)) + regional.consumedArea;
  const converted = Math.max(finite(r?.convertedArea), finite(b?.convertedArea)) + regional.convertedArea;
  return { integrity: clamp(1 - (consumed + converted) / d.areaKm2), permanent: clamp((consumed + converted) / d.areaKm2), alien: clamp(converted / d.areaKm2) };
}
export function livingPlanetDomainEffects(s, domainId) {
  const d = earthDomainForState(s,domainId), owner = s.hungerDomains?.domains?.[domainId], r = s.livingPlanet?.domains?.[domainId];
  const stock = finite(owner?.stock), n = livingPlanetDomainNative(s, d), measured = !!d && !!r && owner?.surveyedAt != null;
  const p = measured ? LIVING_PLANET_POLICIES.find(p => p.id === r.policy) || LIVING_PLANET_POLICIES[0] : LIVING_PLANET_POLICIES[0];
  const cap = n.integrity, pools = measured ? r.pools : { producers: cap, soil: cap, water: cap, animals: cap };
  const quality = Math.min(cap, Math.min(cap, finite(pools.producers)) * .6 + Math.min(cap, finite(pools.soil)) * .2 + Math.min(cap, finite(pools.water)) * .1 + Math.min(cap, 1 - finite(r?.irreversibleLoss), finite(pools.animals)) * .1);
  // Relative quality is neutral on old, already scarred saves. Native stock,
  // territory and yield accounting already charge destruction exactly once.
  const relativeQuality = cap > 1e-8 ? clamp(quality / cap) : 0;
  const protectedStock = measured ? finite(owner.initialStock) * p.reserve : 0;
  return { measured, policy: p.id, policyName: p.name, marine: d?.ecosystem === 'marine', nativeIntegrity: cap, quality,
    irreversibleLoss: Math.max(n.permanent, finite(r?.irreversibleLoss)),
    harvestMultiplier: measured ? Math.min(1, (.15 + .85 * relativeQuality) * p.gather) : 1,
    protectedStock, availableStock: Math.max(0, stock - protectedStock), actualStock: stock,
    explanation: 'Food-web condition limits destructive field throughput. Protected material stays in the original finite native source. Recovery restores surviving ecological function, never consumed stock, converted land or lost people.' };
}
/** The native field tick has just paid these exact maintained commitments.
 * Recovery is weighted by their actual non-overlapping area, never by a flag,
 * gateway label or number of projects. No credit is replayed across skipped time. */
export function livingPlanetDomainRecoverySupport(s, domainId, f = {}) {
  const d = earthDomainForState(s,domainId);
  if (!d || Math.abs((s.hungerDomains?.lastTickAt ?? -1) - s.elapsed) > 1e-8) return 0;
  let area = 0;
  for (const j of s.hungerDomains?.jobs || []) {
    if (j.domainId !== domainId || j.mode !== 'steward' || !j.effective || ['lost', 'abandoned', 'returning'].includes(j.status) || !(j.affectedArea > 0) || !(j.upkeep > 0) || !(j.maintainedSeconds > 0) || j.paidUpkeep + 1e-8 < j.maintainedSeconds * j.upkeep) continue;
    const t = s.sites?.find(t => t.id === j.siteId), rate = f.siteRates?.[j.siteId];
    if (!t?.owned || t.ruined || !(t.health > 0) || (t.owner || null) !== j.ownerAtStart || (rate?.maintenanceFactor || 0) < .999 || (rate?.service || 0) < .999 || (rate?.hungerDomainsUpkeep || 0) + 1e-8 < j.upkeep) continue;
    area += Math.min(finite(j.affectedArea), finite(j.targetArea));
  }
  return clamp(area / d.areaKm2);
}
