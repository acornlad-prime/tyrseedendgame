import { earthDomainForState } from './earth-setting.js';
const finite = n => Number.isFinite(n) ? Math.max(0, n) : 0;
/** Shared ecological projection only: no material store and no operation proof.
 * Legacy scars and paid new network footprints occupy the same finite surface.
 * Net nonrenewed extraction depletes native habitat; footprint is not added twice.
 */
export function planetaryDomainEcologicalImpact(s, domainId) {
  const d = earthDomainForState(s, domainId);
  if (!d) return { consumedArea: 0, convertedArea: 0, withdrawnKg: 0, renewedKg: 0, wasteKg: 0 };
  const receipt = s.planetaryScale?.domains?.[domainId];
  const districts = (s.planetaryScale?.districts || []).filter(x => x.domainId === domainId);
  const b = s.hungerBiosphere?.domains?.[domainId], r = s.hungerDomains?.domains?.[domainId];
  const legacyConsumed = Math.max(finite(b?.consumedArea), finite(r?.consumedArea));
  const legacyConverted = Math.max(finite(b?.convertedArea), finite(r?.convertedArea));
  const available = Math.max(0, d.areaKm2 - legacyConsumed - legacyConverted);
  const convertedArea = Math.min(available, districts.reduce((n, x) => n + finite(x.areaKm2), 0));
  const withdrawnKg = finite(receipt?.withdrawnKg), renewedKg = finite(receipt?.renewedKg);
  const nativeFraction = Math.max(.000001, Math.min(1, d.nativeFraction ?? (d.terrestrial ? .8 : .99)));
  const sourceDensity = s.hungerDomains?.stockProfile === 'wet-organic-v042' ? 2000000 : 1000;
  const depletedArea = Math.max(0, withdrawnKg - renewedKg) / (nativeFraction * sourceDensity);
  return { consumedArea: Math.min(Math.max(0, available - convertedArea), Math.max(0, depletedArea - convertedArea)), convertedArea, withdrawnKg, renewedKg, wasteKg: districts.reduce((n, x) => n + finite(x.wasteKg), 0) };
}
