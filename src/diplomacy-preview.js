import {civicPowersProvisionalAccess} from './civic-powers-access.js';
const rows = value => Array.isArray(value) ? value : [];

/** Read-only disclosure of native access. A service admission is not a treaty,
 * and neither a ready Envoy nor paid talks create sovereign control. */
export function diplomacyAccessPreview(s, actorId, {homeId = null, reason = ''} = {}) {
  const faction = s.campaign?.factions?.[actorId];
  if (!faction) return null;
  const sites = rows(s.sites);
  const agreements = rows(s.governance?.agreements).filter(a => a.kind === 'access' && a.status === 'active' && rows(a.participants).includes(actorId));
  const treatySiteIds = faction.treaty ? [...new Set(agreements.flatMap(a => rows(a.siteIds)))] : [];
  const limitedSites = sites.filter(t => !treatySiteIds.includes(t.id) && civicPowersProvisionalAccess(s, actorId, t.id, 'local-works'));
  const treatySites = sites.filter(t => t.discovered && treatySiteIds.includes(t.id));
  const pending = rows(s.projects).find(p => p.kind === 'treaty' && p.target === actorId);
  const payer = sites.find(t => t.id === homeId);
  const civic = !!s.civicPowers;
  return {
    status: faction.treaty ? 'Access treaty in force' : limitedSites.length ? 'Limited service entry' : pending ? 'Negotiation in progress' : 'No agreement',
    treaty: !!faction.treaty, pending: !!pending,
    repeatWarning: !faction.treaty && limitedSites.length ? 'Service entry is already granted. Another negotiation payment alone does not earn broader rights; first complete paid care and independent inspection.' : '',
    limitedSiteNames: limitedSites.map(t => t.name), treatySiteNames: treatySites.map(t => t.name),
    costKg: 100, duration: 60, attention: 1, energy: 2,
    payerId: payer?.id || null, payerName: payer?.name || 'your primary body', availableKg: payer?.biomass ?? null,
    roleRequirement: 'An actual available, ready Envoy must be physically present on this institution’s territory. A Farwalker cannot negotiate; arrival or disembarkation alone is not access.',
    scope: 'Limited entry allows only a named service foothold, bounded service anatomy, local works and independent inspection. It grants no extraction, custody, offensive force, fleet or sovereign command.',
    outcome: civic ? 'Payment funds negotiations, not full territorial rights. Without completed paid care and independent inspection at a qualifying site, the result is only limited service entry. Broader access must be earned separately.' : 'Completed negotiations can grant access and transit while the institution retains its territory, industry and residents.',
    risk: 'If relations fall below the negotiation threshold before completion, the effort is spent and entry can be refused. Founding a root and its ongoing services are separate commitments.',
    treatyTerms: 'An access treaty requires 1 local energy of continuing service at each rooted treaty site. Civic authority and industry remain independent.',
    reason,
  };
}
