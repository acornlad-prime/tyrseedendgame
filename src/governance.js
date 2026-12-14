import { civicPowersProvisionalSite } from './civic-powers-access.js';
import {hungerAmbitionGoals} from './hunger-ambitions.js';
import { expeditionMindBusy } from './evolution-reservations.js';
import { campaignFrontiersLandUseReason } from './campaign-frontiers.js';
import { campaignRivalGoals, campaignRivalCanPlan } from './campaign-rivals.js';
import { reserveCivicPledge, pledgedAmount, payCivicShare, civicPledge } from './civic-commitments.js';
import { anatomyBuildReason } from './anatomy.js';
import { ORGANS as BASE } from './content.js';
import { LATE_ORGANS } from './late-content.js';
import { BLOCS } from './world-content.js';
const ORGANS = [...BASE, ...LATE_ORGANS];
const find = (xs, id) => xs.find(x => x.id === id);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const active = d => ['entrusted', 'independent'].includes(d.status || 'entrusted');
const good = (message = '') => ({ ok: true, message });
const bad = message => ({ ok: false, message });
const location = (s, id) => find(s.sites, id);
const daughter = (s, id) => find(s.campaign.daughters, id);
const remember = (s, d, text, api = {}) => { d.history.push({ time: s.elapsed, text }); if (d.history.length > 40) d.history.shift(); api.note?.(s, `${d.name}: ${text}`, 'story'); };
const partyName = (s, id) => id === 'player' ? s.name : daughter(s, id)?.name || find(BLOCS, id)?.name || id;
const personal = id => id.startsWith('daughter-');
const origin = (s, d) => location(s, d.holdings.find(id => location(s, id)?.owned) || d.siteId);
const holds = (d, id) => active(d) && (d.holdings || [d.siteId]).includes(id);
const agreementActive = a => a.status === 'active';
export const DAUGHTER_PATTERNS = [
  { id: 'ecology', name: 'An ecology of her own', cost: 75, duration: 75, description: 'Her holdings regenerate 0.2 more feedstock per second.' },
  { id: 'coordination', name: 'Thought between roots', cost: 110, duration: 100, description: 'Her self-directed projects progress 25% faster.' },
  { id: 'propagation', name: 'Another place to wake', cost: 140, duration: 120, description: 'She can fund viable roots in adjacent, unclaimed terrestrial ground.' },
];
export const JOINT_PROJECTS = [
  { id: 'joint-grid', name: 'A shared living grid', playerCost: 200, partnerCost: 120, duration: 180, supply: 8, regen: 0, energy: 1, description: 'An institution and an organism jointly own a local energy network. It supplies eight energy while their agreement is fulfilled.' },
  { id: 'watershed', name: 'The watershed compact', playerCost: 150, partnerCost: 100, duration: 150, supply: 0, regen: .25, energy: 1.5, description: 'Shared waterworks restore local feedstock at 0.25 per second while both participants sustain the compact.' },
];

export function createGovernance() { return { version: 1, serial: 0, agreements: [] }; }
export function activeDaughters(s) { return s.campaign.daughters.filter(active); }
export function daughterAt(s, site) { const id = typeof site === 'string' ? site : site?.id; return activeDaughters(s).find(d => holds(d, id)); }
export function centralAuthorityReason(s, site) { const d = daughterAt(s, site); return d ? `${d.name} ${d.status === 'independent' ? 'independently governs' : 'holds decision authority in'} this region. Negotiate her consent before using its reserves or anatomy.` : ''; }
export function agreementAccess(s, factionId) { return s.campaign.factions[factionId]?.treaty ? s.governance?.agreements.find(a => agreementActive(a) && a.kind === 'access' && a.participants.includes(factionId)) || null : null; }
export function waterServiceAgreement(s) { return s.governance?.agreements.find(a=>a.kind==='water-service'&&agreementActive(a)) || null; }
export function territorialAccess(s, site) { const a=agreementAccess(s,site?.owner);return (a?.siteIds.includes(site?.id)?a:null) || (site?.id==='city'&&site.owner==='cities'?waterServiceAgreement(s):null); }
export function createWaterServiceAgreement(s, sourceId, api = {}) {
  const existing=waterServiceAgreement(s);if(existing)return existing;
  const city=location(s,'city');if(!city||city.owner!=='cities'||city.population<=0)return null;
  const a=record(s,'water-service','cities',[...new Set([sourceId,'city'])],{energy:2,paymentRate:.35},{access:true});
  a.history[0].text='Saint Orison retains its people, government and industry. Two energy of water filtration at the named living source earn up to 0.35 biomass/s from the Cities treasury. Access is scoped to Saint Orison.';
  s.actors.cities.pact=true;return a;
}
function compact(s, d) { return s.governance?.agreements.find(a => agreementActive(a) && a.kind === 'daughter-compact' && a.participants.includes(d.id)); }
export function canTransit(s, site) { const d = daughterAt(s, site); return !d || !!compact(s, d)?.rights.transit; }
export function daughterContributionLimit(s, site) { const d = daughterAt(s, site); return d ? compact(s, d)?.terms.contributionRate || 0 : Infinity; }
export function governanceAttention(s) { return (s.governance?.agreements || []).filter(a => agreementActive(a) && a.project && a.project.progress < a.project.duration).length; }
export function governanceDemand(s, site) { const id = typeof site === 'string' ? site : site?.id; return (s.governance?.agreements || []).filter(a => agreementActive(a) && a.project?.siteId === id && a.project.progress < a.project.duration).length * 2; }
export function governanceEffects(s, site) {
  const id = typeof site === 'string' ? site : site?.id, d = daughterAt(s, id), effects = { supply: 0, regen: d?.discoveries.includes('ecology') ? .2 : 0, energy: 0 };
  for (const a of s.governance?.agreements || []) if (agreementActive(a) && a.asset?.siteId === id && !a.asset.lost) { const def = find(JOINT_PROJECTS, a.asset.kind),partner=a.participants[1],mind=daughter(s,partner); effects.energy += def.energy; const consenting=mind?active(mind):!!territorialAccess(s,location(s,id)); if(a.arrears<30&&consenting){effects.supply += def.supply; effects.regen += def.regen;} }
  return effects;
}
function record(s, kind, partnerId, siteIds, terms = {}, rights = {}) {
  s.governance ||= createGovernance();

  const a = { id: `agreement-${++s.governance.serial}`, kind, status: 'active', participants: ['player', partnerId], siteIds: [...siteIds], rights: { access: false, transit: false, continuity: false, purpose: null, ...rights }, terms: { energy: 0, paymentRate: 0, contributionRate: 0, compensation: 100, duration: 0, ...terms }, contributions: [], elapsed: 0, arrears: 0, breach: '', project: null, asset: null, history: [{ time: s.elapsed, text: 'The participants accept these terms.' }] };
  s.governance.agreements.push(a); return a;
}
export function createAccessAgreement(s, factionId, api = {}) {
  if (agreementAccess(s, factionId)) return agreementAccess(s, factionId);
  const grant=s.civicPowers?api.civicPowersRequestAccess?.(s,factionId,api):null;
  if(s.civicPowers&&!grant?.broad){if(grant?.reason)api.note?.(s,grant.reason,'story');return null;}
  const sites = grant?.siteIds||s.sites.filter(x => x.owner === factionId).map(x => x.id);
  const a = record(s, 'access', factionId, sites, { energy: 1, paymentRate: .15 }, { access: true, transit: true });
  s.campaign.factions[factionId].treaty = true;
  api.note?.(s, `${partyName(s, factionId)} records binding access and service terms. Its civic industry remains its own.`, 'story'); return a;
}
export function createDaughterCompact(s, d, api = {}) {
  if (compact(s, d)) return compact(s, d);
  return record(s, 'daughter-compact', d.id, d.holdings, { contributionRate: s.campaign.policies.mind === 'commonwealth' ? .2 : .35 }, { transit: true, continuity: d.loyalty >= 65 && d.grievance < 40 });
}
function settleConstruction(s, a, destroyed = false) {
  if (!a.project || a.asset) return;
  const remaining = Math.max(0, 1 - a.project.progress / a.project.duration);
  for (const c of a.contributions) {
    const mind = personal(c.actorId) ? daughter(s, c.actorId) : null;
    const source = c.siteId ? location(s, c.siteId) : null;
    // Integration has an explicit successor: the same surviving holding and its
    // own unspent contribution pass to shared command. No refund changes place.
    const successor = mind?.status === 'integrated' && mind.holdings.includes(c.siteId) && source?.owned && !daughterAt(s, source);
    const payable = !destroyed && (canUseBank(s, c.actorId, c.siteId) || successor);
    const refund = payable ? Math.max(0, c.amount * remaining - c.refunded) : 0;
    if (refund) {
      bank(s, c.actorId, c.siteId).biomass += refund;
      c.refunded += refund;
      if (c.actorId === 'player' || successor) s.stats.recovered += refund;
      if (mind) mind.spent = Math.max(0, mind.spent - refund);
      else if (c.actorId !== 'player') bank(s, c.actorId, c.siteId).spent = Math.max(0, bank(s, c.actorId, c.siteId).spent - refund);
    }
    const lost = Math.max(0, c.amount - c.refunded);
    s.stats.lost += lost;
    if (mind) mind.lost += lost;
    else if (s.campaign.factions[c.actorId]) s.campaign.factions[c.actorId].lost += lost;
  }
}
function endAgreement(s, a, status, reason, destroyed = false) {
  // Breach preserves the paid commitment for repair. A terminal transition
  // settles it once, including automatic expiry and a participant's integration.
  if (['terminated', 'completed'].includes(status) && !['terminated', 'completed'].includes(a.status)) settleConstruction(s, a, destroyed);
  a.status = status; a.breach = reason; a.history.push({ time: s.elapsed, text: reason }); if (a.history.length > 30) a.history.shift(); if (a.kind === 'access') s.campaign.factions[a.participants[1]].treaty = false; if(a.kind==='water-service')s.actors.cities.pact=false;
}
function bank(s, actorId, siteId) { return actorId === 'player' || personal(actorId) ? location(s, siteId) : s.campaign.factions[actorId]; }
function canUseBank(s, actorId, siteId) { const site = location(s, siteId); return actorId === 'player' ? site?.owned && !daughterAt(s, site) : personal(actorId) ? holds(daughter(s, actorId) || {}, siteId) && site?.owned : !!s.campaign.factions[actorId]; }
function transfer(s, fromId, fromSite, toId, toSite, amount) {
  const from = bank(s, fromId, fromSite), to = bank(s, toId, toSite); from.biomass -= amount; to.biomass += amount;
  if (fromId === 'player') s.stats.spent += amount; else if (personal(fromId)) daughter(s, fromId).spent += amount; else from.spent += amount;
  if (toId === 'player') { s.stats.gathered += amount; s.totalGathered += amount; } else if (personal(toId)) daughter(s, toId).earned += amount; else to.earned += amount;
}
export function landUseReason(s, site, purpose = 'infrastructure') {
  if (!site) return 'Choose a real location.';
  const habitat=campaignFrontiersLandUseReason(s,site,purpose);if(habitat)return habitat;
  const d = daughterAt(s, site), party = d?.id || site.owner;
  if (!party) return '';
  if (purpose === 'consume' && (d?.mandate === 'shelter' || site.population > 0)) return 'The residents or their daughter refuse to authorize consuming an inhabited region.';
  const permit = s.governance?.agreements.find(a => agreementActive(a) && a.kind === 'land-permission' && a.participants.includes(party) && a.siteIds.includes(site.id) && a.rights.purpose === purpose);
  return permit ? '' : `${partyName(s, party)} must approve this ${purpose === 'ark' ? 'ark land use' : purpose} plan and receive its agreed compensation.`;
}
/** Bind the approved footprint to an already paid project. Calendar expiry only
 * closes new starts; it does not revoke this exact funded construction. */
export function bindConstructionConsent(s, p, migrate = false) {
  const purpose = p.kind === 'megaproject' ? 'infrastructure' : p.kind === 'build' && p.target === 'ark' ? 'ark' : null;
  if (!purpose) return;
  const site = location(s, p.siteId), partner = daughterAt(s, site)?.id || site?.owner;
  const candidates=(s.governance?.agreements||[]).filter(a=>a.kind==='land-permission'&&a.participants.includes(partner)&&a.siteIds.includes(site.id)&&a.rights.purpose===purpose);
  const a=migrate?candidates.at(-1):candidates.find(agreementActive);
  if (a && (agreementActive(a)||migrate&&a.status==='completed')) p.landConsent = { agreementId: a.id, partnerId: partner, siteId: site.id, target: p.target, purpose };
  else delete p.landConsent;
}
export function constructionConsentReason(s, p) {
  const c = p.landConsent, site = location(s, p.siteId), purpose = p.kind === 'megaproject' ? 'infrastructure' : 'ark';
  if (!c) return landUseReason(s, site, purpose);
  const a = s.governance?.agreements.find(a => a.id === c.agreementId), partner = daughterAt(s, site)?.id || site?.owner;
  if (c.siteId !== p.siteId || c.target !== p.target || c.purpose !== purpose || c.partnerId !== partner) return 'The approved construction footprint or local authority materially changed. Renew consent for this plan.';
  if (!a || !['active', 'completed'].includes(a.status)) return 'The named construction permission was withdrawn or breached. Ask its authority to approve the same plan again.';
  if (s.campaign.factions[partner] && !territorialAccess(s,site)) return 'The local access and service agreement is breached. Restore it to resume the approved construction.';
  return '';
}
function daughterReason(s, d, action, api) {
  if (!d || !active(d)) return 'This identity no longer holds an autonomous territory.';
  if (['recall','independence'].includes(action)&&expeditionMindBusy(s,d.id)) return 'Let her finish witnessing the expedition before changing her authority.';
  if (action === 'independence') return d.status === 'independent' ? 'She is already independent.' : d.project ? 'She asks to finish the commitment already funded.' : '';
  if (action === 'compact') return compact(s, d) ? 'A compact is already in force.' : d.loyalty < 45 || d.grievance > 60 ? 'She refuses further commitments until grievances are repaired.' : (api.home(s)?.biomass || 0) < 60 ? 'Keep 60 biomass at your primary heart for her negotiated contribution.' : '';
  if (action === 'recall') return d.project ? 'She asks to finish her funded commitment first.' : d.loyalty < (d.status === 'independent' ? 90 : 65) || d.grievance > 20 ? 'She refuses integration until trust is high and grievances are settled.' : (api.home(s)?.biomass || 0) < 80 ? 'Integration needs 80 biomass at your primary heart.' : '';
  return (api.home(s)?.biomass || 0) < 60 ? 'Keep 60 biomass at your primary heart.' : '';
}
export function integrateDaughter(s, d, api, emergency = false) {
  d.status = 'integrated';
  for (const a of s.governance?.agreements || []) if (agreementActive(a) && a.kind === 'daughter-compact' && a.participants.includes(d.id)) endAgreement(s, a, 'completed', 'Consensual integration replaces this compact.');
  for (const g of s.forces?.groups || []) if (g.actorId === d.id) g.actorId = 'player';
  for (const o of s.forces?.occupations || []) if (o.actorId === d.id) o.actorId = 'player';
  remember(s, d, emergency ? 'She invokes the agreed continuity clause and shares command of her surviving body. Her identity remains.' : 'She consents to integration. Her identity, holdings, and decisions remain in the record.', api);
}
export function resolveContinuity(s, api = {}) {
  if (s.sites.some(x => x.owned && (x.core || x.organs.heart || x.organs.stellar_heart) && !daughterAt(s, x))) return false;
  const d = activeDaughters(s).find(x => compact(s, x)?.rights.continuity && x.loyalty >= 65 && x.grievance < 40 && x.holdings.some(id => { const t = location(s, id); return t?.owned && (t.core || t.organs.heart || t.organs.stellar_heart); }));
  if (!d) return false;
  if (d.project) { const source = location(s, d.project.siteId), refund = d.project.cost * (1 - d.project.progress / d.project.duration); source.biomass += refund; s.stats.recovered += refund; d.project = null; }
  integrateDaughter(s, d, api, true); return true;
}

function partnerAt(s, site) { return daughterAt(s, site)?.id || site?.owner || null; }
function jointReason(s, def, site, partnerId, api, pledgeOnly = false) {
  if(!site?.discovered)return 'Discover this place first.';
  if (!def || !site?.owned) return 'Choose a rooted region and a shared infrastructure plan.';
  const partner = partnerAt(s, site); if (!partner || partner !== partnerId || partner === 'sibling') return 'The local institution or daughter must be the project’s actual partner.';
  const d = daughter(s, partner), institution = s.campaign.factions[partner];
  if(d&&expeditionMindBusy(s,d.id))return 'Let her finish witnessing the expedition before a shared building commitment.';
  if (d && (!active(d) || d.loyalty < 55 || d.grievance > 45)) return 'She refuses a shared asset until grievances are resolved.';
  if (institution && (!territorialAccess(s,site) || institution.relation < 20)) return 'A functioning access agreement and 20 relation are needed for joint investment.';
  if (s.governance.agreements.some(a => a.kind === 'joint-project' && a.siteIds.includes(site.id) && a.project?.kind === def.id && ['active', 'breached'].includes(a.status))) return 'This shared project already exists here.';
  if (!pledgeOnly && (api.home(s)?.biomass || 0) < def.playerCost) return `Your named source must contribute ${def.playerCost} biomass.`;
  const partnerSite = d ? origin(s, d).id : null; if (!pledgeOnly && (bank(s, partner, partnerSite)?.biomass || 0) + pledgedAmount(s, partner, 'joint', site.id, def.id) < def.partnerCost) return `${partyName(s, partner)} has not accumulated its ${def.partnerCost} share.`;
  if (api.usedAttention && api.attention && api.usedAttention(s) + 1 > api.attention(s)) return 'The shared project requires one free attention.';
  return '';
}
function permissionReason(s, site, purpose, api) {
  if(!site?.discovered)return 'Discover this place first.';
  if (!['infrastructure', 'ark', 'consume'].includes(purpose)) return 'Unknown land-use purpose.';
  const partner = partnerAt(s, site); if (!partner || partner === 'sibling') return 'There is no participating local authority here.';
  if (!landUseReason(s, site, purpose)) return 'Permission is already recorded.';
  const d = daughter(s, partner), f = s.campaign.factions[partner];
  if (purpose === 'consume' && (site.population > 0 || d?.mandate === 'shelter')) return 'The local authority refuses to sacrifice these residents.';
  if (d && (d.grievance > 35 || d.loyalty < 60)) return 'Her present commitments and grievances prevent consent.';
  if (f && (!territorialAccess(s,site) || f.relation < 30)) return 'The local institution requires active access terms and 30 relation.';
  if ((api.home(s)?.biomass || 0) < 100) return 'Land-use compensation requires 100 biomass at your primary heart.';
  return '';
}
function compensationReason(s,a,api){
  if(a.status!=='breached')return 'There is no outstanding breach.';
  const d=daughter(s,a.participants[1]);if(d&&!active(d))return 'The other mind no longer controls a surviving body.';
  return (api.home(s)?.biomass||0)<a.terms.compensation?`Needs ${a.terms.compensation} biomass at your primary heart.`:'';
}

export function governanceAccessExtensionQuote(s,p={},api={}) {
  const a=s.governance?.agreements.find(a=>a.id===p.id),site=location(s,p.siteId),source=p.sourceId?location(s,p.sourceId):api.home?.(s),actorId=a?.participants[1],cost=p.requestOnly?0:100;
  let reason=!a||a.kind!=='access'||!agreementActive(a)||agreementAccess(s,actorId)!==a?'Choose the current active civic access agreement.':!site?.discovered&&!(p.requestOnly&&site?.act===5&&civicPowersProvisionalSite(s,actorId,site))||site.owner!==actorId||(site.act||1)>s.campaign.act&&!(site.act===5&&civicPowersProvisionalSite(s,actorId,site))||site.population<=0||s.forces?.occupations.some(o=>o.siteId===site.id)?'Choose a discovered independent region of that same civic authority.':a.siteIds.includes(site.id)?'This exact region is already covered.':'';
  if(!reason&&site.act===5&&!civicPowersProvisionalSite(s,actorId,site))reason='Keep active terms and 30 relation with this civic owner, and bring a commanded inhabited ark to a lawful neighboring launch port. Mother, daughter and occupied shores cannot grant this service landing.';
  if(!reason&&p.requestOnly&&s.civicPowers?.accesses.some(r=>r.actorId===actorId&&r.siteId===site.id))reason='Service entry is already recorded for this region.';
  if(!reason&&!p.requestOnly)reason=api.civicPowersAccessExtensionReason?.(s,actorId,site.id)??'Exact-site earned consent is unavailable.';
  if(!reason&&!p.requestOnly)reason=!source?.owned?'Choose an actual commanded paying body.':api.authorityReason?.(s,source)||api.projectReason?.(s,cost,source,0)||'';
  if(!reason&&!p.requestOnly&&source.biomass<cost)reason='Keep 100 biomass at the named paying body.';
  if(!reason&&typeof api.civicPowersRequestAccess!=='function')reason='Prospective civic access is unavailable.';
  return {ok:!reason,reason,message:reason,cost,sourceId:source?.id||null,actorId,siteId:site?.id||null};
}

export function accessPaymentWaiverReason(s,id){
  const a=find(s.governance?.agreements||[],id);
  if(!a||a.kind!=='access'||a.status!=='active'||a.participants[0]!=='player')return 'Choose your active territorial access agreement.';
  return a.terms.paymentRate===.15?'':'Future payments under this agreement have already been waived.';
}

export function governanceAction(s, action, p = {}, api = {}) {
  s.governance ||= createGovernance();
  if(action==='agreement-waive-payment'){
    const reason=accessPaymentWaiverReason(s,p.id);if(reason)return bad(reason);
    const a=find(s.governance.agreements,p.id);a.terms.paymentRate=0;
    a.history.push({time:s.elapsed,text:'You waive all future biomass payments under this agreement. The civic treasury keeps that material; scoped access and local energy service obligations remain unchanged.'});
    return good();
  }
  if(action==='agreement-extend'||action==='agreement-request-entry') {
    const requestOnly=action==='agreement-request-entry',q=governanceAccessExtensionQuote(s,{...p,requestOnly},api);if(!q.ok)return bad(q.reason);
    const a=s.governance.agreements.find(a=>a.id===p.id),previous=structuredClone(s.civicPowers),grant=api.civicPowersRequestAccess(s,q.actorId,{...api,siteId:q.siteId});
    if(!grant.siteIds?.includes(q.siteId)||(!requestOnly&&!grant.broad)){s.civicPowers=previous;return bad(grant.reason||'The exact regional consent changed.');}
    if(requestOnly)return good();
    location(s,q.sourceId).biomass-=q.cost;s.stats.spent+=q.cost;a.siteIds.push(q.siteId);a.history.push({time:s.elapsed,text:`Paid ${q.cost} biomass from ${q.sourceId} to extend inspected access only to ${q.siteId}.`});return good();
  }
  if (action.startsWith('daughter-') || action === 'recall' || action.startsWith('mandate-')) {
    const d = daughter(s, p.id); if (!d || !active(d)) return bad('This daughter does not currently hold independent authority.');
    if (action === 'daughter-independence') { const reason = daughterReason(s, d, 'independence', api); if (reason) return bad(reason); d.status = 'independent'; for (const a of s.governance.agreements) if (agreementActive(a) && a.kind === 'daughter-compact' && a.participants.includes(d.id)) endAgreement(s, a, 'terminated', 'Independence ends inherited contributions and central transit rights.'); d.secession = 0; remember(s, d, 'You recognize her independence. Her reserves, bodies, knowledge, and commitments stay hers.', api); return good(); }
    if (action === 'daughter-compact') { const reason = daughterReason(s, d, 'compact', api); if (reason) return bad(reason); transfer(s, 'player', api.home(s).id, d.id, origin(s, d).id, 60); createDaughterCompact(s, d, api); remember(s, d, 'She accepts a negotiated transit and contribution compact, funded by a real transfer of 60 biomass.', api); return good(); }
    if (action === 'daughter-gift') { const amount = p.amount ?? 60; if (!Number.isFinite(amount) || amount < 1 || amount > 1000 || (api.home(s)?.biomass || 0) < amount) return bad('Choose an affordable transfer of 1–1,000 biomass.'); transfer(s, 'player', api.home(s).id, d.id, origin(s, d).id, amount); d.grievance = Math.max(0, d.grievance - amount / 6); d.loyalty = Math.min(100, d.loyalty + amount / 10); remember(s, d, `${amount} biomass arrives as her property. A material concession repairs some trust.`, api); return good(); }
    if (action === 'recall') { const reason = daughterReason(s, d, 'recall', api); if (reason) return bad(reason); api.home(s).biomass -= 80; s.stats.spent += 80; integrateDaughter(s, d, api); return good(); }
    if (action.startsWith('mandate-')) { const mandate = action.slice(8); if (!['cultivate', 'expand', 'shelter'].includes(mandate)) return bad('Unknown mandate.'); if (d.status === 'independent') return bad('An independent mind sets her own priorities; a compact does not transfer command.'); if (mandate === 'expand' && d.mandate === 'shelter' && d.holdings.some(id => location(s, id).population > 0)) { d.grievance = Math.min(100, d.grievance + 10); remember(s, d, 'She refuses to trade the people entrusted to her for expansion.', api); return bad('She refuses to abandon her inhabited shelter mandate.'); } if (d.mandate !== mandate) { d.mandate = mandate; d.loyalty = Math.max(0, d.loyalty - 8); d.grievance = Math.min(100, d.grievance + 6); remember(s, d, `She accepts the ${mandate} mandate and remembers the redirection.`, api); } return good(); }
    return null;
  }
  if(action==='water-service-relocate'){
    const site=location(s,p.siteId||s.selectedSite),a=s.governance.agreements.filter(a=>a.kind==='water-service'&&!['terminated','completed'].includes(a.status)).at(-1),city=location(s,'city');
    if(!a||!site?.owned||daughterAt(s,site)||site.health<.8||city.owner!=='cities'||!city.population)return bad('Retain Saint Orison’s civic authority and choose a healthy commanded water source.');
    if(site.biomass<100)return bad('The new named water source must provide 100 biomass of agreed compensation.');
    transfer(s,'player',site.id,'cities',null,100);a.siteIds=[...new Set([site.id,'city'])];a.status='active';a.arrears=0;a.breach='';s.actors.cities.pact=true;s.actors.cities.arrears=0;
    a.history.push({time:s.elapsed,text:`The Cities accept ${site.name} as the replacement water source after receiving 100 biomass of compensation.`});return good();
  }
  if (action === 'joint-pledge') {
    const def = find(JOINT_PROJECTS, p.id), site = location(s, p.siteId || s.selectedSite), partner = p.partnerId || partnerAt(s, site), reason = jointReason(s, def, site, partner, api, true);
    if (reason) return bad(reason); if (!s.campaign.factions[partner]) return bad('Independent daughters keep their own locally managed reserves.');
    return reserveCivicPledge(s, partner, 'joint', site.id, def.id, def.partnerCost);
  }
  if (action === 'joint-project') {
    const def = find(JOINT_PROJECTS, p.id), site = location(s, p.siteId || s.selectedSite), partner = p.partnerId || partnerAt(s, site), reason = jointReason(s, def, site, partner, api); if (reason) return bad(reason);
    const d = daughter(s, partner), ownSource = api.home(s), partnerSource = d ? origin(s, d).id : null, a = record(s, 'joint-project', partner, [site.id], { energy: def.energy, duration: 1800 }, { access: true });
    for (const [actorId, siteId, amount] of [['player', ownSource.id, def.playerCost], [partner, partnerSource, def.partnerCost]]) { if (s.campaign.factions[actorId]) payCivicShare(s, actorId, 'joint', site.id, def.id, amount); else bank(s, actorId, siteId).biomass -= amount; if (actorId === 'player') s.stats.spent += amount; else if (personal(actorId)) daughter(s, actorId).spent += amount; a.contributions.push({ actorId, siteId, amount, refunded: 0 }); }
    a.project = { kind: def.id, siteId: site.id, cost: def.playerCost + def.partnerCost, duration: def.duration, progress: 0 };
    api.note?.(s, `${def.name} begins at ${site.name}. You commit ${def.playerCost}; ${partyName(s, partner)} commits ${def.partnerCost} from its own reserve.`, 'story'); return good();
  }
  if (action === 'land-permission') { const site = location(s, p.siteId || s.selectedSite), reason = permissionReason(s, site, p.purpose, api); if (reason) return bad(reason); const partner = partnerAt(s, site), d = daughter(s, partner); transfer(s, 'player', api.home(s).id, partner, d ? origin(s, d).id : null, 100); record(s, 'land-permission', partner, [site.id], { duration: 600 }, { purpose: p.purpose }); for(const project of s.projects)if(project.siteId===site.id&&(project.kind==='megaproject'&&p.purpose==='infrastructure'||project.kind==='build'&&project.target==='ark'&&p.purpose==='ark'))bindConstructionConsent(s,project); api.note?.(s, `${partyName(s, partner)} accepts the ${p.purpose} design at ${site.name} after receiving 100 biomass in compensation.`, 'story'); return good(); }
  if (action === 'agreement-compensate' || action === 'agreement-terminate') {
    const a = find(s.governance.agreements, p.id); if (!a || ['terminated', 'completed'].includes(a.status)) return bad('This agreement is no longer open.');
    if (action === 'agreement-compensate') { if (a.status !== 'breached') return bad('This agreement has no outstanding breach.'); const partner = a.participants[1], d = daughter(s, partner); if (d && !active(d)) return bad('The other mind no longer controls a surviving body.'); if ((api.home(s)?.biomass || 0) < a.terms.compensation) return bad(`Keep ${a.terms.compensation} biomass at your primary heart.`); transfer(s, 'player', api.home(s).id, partner, d ? origin(s, d).id : null, a.terms.compensation); if (d) { d.grievance = Math.max(0, d.grievance - 20); d.loyalty = Math.min(100, d.loyalty + 10); } else s.campaign.factions[partner].relation = Math.min(100, s.campaign.factions[partner].relation + 20); a.status = 'active'; a.arrears = 0; a.breach = ''; if (a.kind === 'access') s.campaign.factions[partner].treaty = true; if(a.kind==='water-service')s.actors.cities.pact=true; a.history.push({ time: s.elapsed, text: 'The agreed compensation is paid; the participants resume their terms.' }); return good(); }
    endAgreement(s, a, 'terminated', 'The agreement is terminated. Unspent construction shares return only to their actual owners; completed shared assets cease service.'); return good();
  }
  return null;
}

export function newDaughter(s, id, site) {
  const names = ['Aster', 'Serein', 'Morrow', 'Tamar', 'Lumen', 'Quiet'];
  return { id, name: names[s.campaign.daughters.length % names.length], siteId: site.id, status: 'entrusted', holdings: [site.id], mandate: site.population ? 'shelter' : 'cultivate', loyalty: 80, contributed: 0, project: null, decisions: 0, discoveries: [...s.discoveries], grievance: 0, secession: 0, earned: 0, spent: 0, lost: 0, history: [{ time: s.elapsed, text: 'She chooses a name and accepts authority over this living region.' }] };
}
export function daughterLostSite(s, siteId, api = {}) {
  const d = daughterAt(s, siteId); if (!d) return;
  const site = location(s, siteId);
  d.lost += (site?.biomass || 0) + Object.values(site?.organCosts || {}).flat().reduce((n, x) => n + x, 0);
  if (d.project && (d.project.siteId === siteId || d.project.kind === 'expand' && d.project.target === siteId)) { d.lost += d.project.cost; s.stats.lost += d.project.cost; d.project = null; }
  d.holdings = d.holdings.filter(id => id !== siteId);
  remember(s, d, `${site?.name || siteId} is lost. Its committed material and inhabitants do not reappear in another reserve.`, api);
  if (!d.holdings.some(id => { const x = location(s, id); return x?.owned && (x.core || x.organs.heart || x.organs.stellar_heart); })) { d.status = 'lost'; if (d.project) { d.lost += d.project.cost; s.stats.lost += d.project.cost; d.project = null; } remember(s, d, 'Her last viable heart is gone. Her identity and history remain.', api); }
  for (const a of s.governance?.agreements || []) if (agreementActive(a) && a.participants.includes(d.id) && !active(d)) endAgreement(s, a, 'terminated', 'The participating mind has lost its last viable continuation.');
}
export function governanceLostSite(s, siteId, api = {}) {
  for(const a of s.governance?.agreements||[]) {
    const assetLost=a.asset?.siteId===siteId&&!a.asset.lost;
    const workLost=!a.asset&&a.project?.siteId===siteId&&['active','breached'].includes(a.status);
    if(!assetLost&&!workLost)continue;
    const capital=assetLost?a.asset.capital:a.project.cost;
    if(assetLost){a.asset.lost=true;s.stats.lost+=capital;for(const c of a.contributions){const d=daughter(s,c.actorId);if(d)d.lost+=c.amount-c.refunded;else if(s.campaign.factions[c.actorId])s.campaign.factions[c.actorId].lost+=c.amount-c.refunded;}}
    endAgreement(s,a,'terminated','The shared infrastructure and its committed construction material are lost with this rooted site. The paid history remains.',true);
    api.note?.(s,`${capital} biomass of shared infrastructure is lost at ${location(s,siteId).name}. It cannot reappear if the site is reclaimed.`,'warning');
  }
}
function startDaughterProject(s, d, kind, target, site, cost, duration, api) {
  if(kind==='build'&&anatomyBuildReason(s,site,target))return;
  site.biomass -= cost; d.spent += cost; s.stats.spent += cost;
  d.project = { kind, target, siteId: site.id, cost, duration, progress: 0 };
  remember(s, d, `She commits ${cost} of her own biomass to ${kind === 'research' ? find(DAUGHTER_PATTERNS, target).name : kind === 'expand' ? `a viable root at ${location(s, target).name}` : find(ORGANS, target).name}.`, api);
}
function daughterAI(s, d, f, dt, api) {
  const liveHoldings = d.holdings.filter(id => location(s, id)?.owned);
  for (const id of d.holdings.filter(id => !liveHoldings.includes(id))) daughterLostSite(s, id, api);
  if (!active(d)) return;
  const infringed = s.campaign.policies.feed === 'consume' && d.mandate === 'shelter';
  const shortfall = d.holdings.some(id => (f.siteRates[id]?.maintenanceFactor ?? 1) < .75);
  d.grievance = clamp(d.grievance + dt * (infringed ? .035 : shortfall ? .02 : -.008), 0, 100);
  d.loyalty = clamp(d.loyalty + dt * (infringed ? -.018 : s.campaign.policies.mind === 'commonwealth' ? .02 : .005), 0, 100);
  if (d.status === 'entrusted') {
    d.secession = d.grievance >= 65 ? Math.min(180, d.secession + dt) : Math.max(0, d.secession - dt * .5);
    if (d.secession >= 180) { d.status = 'independent'; for (const a of s.governance.agreements) if (agreementActive(a) && a.kind === 'daughter-compact' && a.participants.includes(d.id)) endAgreement(s, a, 'breached', 'She withdraws inherited consent after sustained grievances.'); remember(s, d, 'After three minutes of unresolved grievances, she declares independence. Her reserves and descendants remain hers.', api); }
  }
  if (d.project) {
    const p = d.project, source = location(s, p.siteId);
    if (!holds(d, source?.id) || !source.owned) { d.lost += p.cost; s.stats.lost += p.cost; d.project = null; return; }
    if (p.kind === 'expand') { const target = location(s, p.target); if (target.owned || target.owner || target.population || target.industry || !source.neighbors.includes(target.id)) { const refund = p.cost * (1 - p.progress / p.duration); source.biomass += refund; s.stats.recovered += refund; d.lost += p.cost - refund; d.project = null; remember(s, d, 'Her expansion is withdrawn because the target is no longer unclaimed. Unspent matter returns to its actual source.', api); return; } }
    p.progress = Math.min(p.duration, p.progress + dt * (f.siteRates[p.siteId]?.daughterFactor || 0) * (d.discoveries.includes('coordination') ? 1.25 : 1));
    if (p.progress < p.duration) return;
    if (p.kind === 'build') { source.organs[p.target]++; source.organCosts[p.target].push(p.cost); }
    else if (p.kind === 'research') d.discoveries.push(p.target);
    else {
      const target = location(s, p.target); target.owned = true; target.discovered = true; target.health = 1; target.ruined = false;
      for (const [id, capital] of [['heart', 100], ['feeder', 18], ['collector', 28]]) { target.organs[id]++; target.organCosts[id].push(capital); }
      target.biomass += 54; s.stats.recovered += 54; d.holdings.push(target.id);
      const a = compact(s, d); if (a && !a.siteIds.includes(target.id)) a.siteIds.push(target.id);
    }
    remember(s, d, `Her ${p.kind} commitment completes. The resulting knowledge or anatomy belongs to her continuing body.`, api); d.project = null; d.decisions++; return;
  }
  if(api.daughterPlansMindBusy?.(s,d.id))return;
  const site = d.holdings.map(id => location(s, id)).sort((a, b) => b.biomass - a.biomass)[0]; if (!site) return;
  const rate = f.siteRates[site.id];
  const urgent = rate && rate.supply < rate.demand + 2 ? 'collector' : site.organs.feeder < 2 ? 'feeder' : d.mandate === 'shelter' && site.organs.shell < 2 && d.discoveries.includes('defense') ? 'shell' : null;
  if (urgent) { const def = find(ORGANS, urgent), cost = Math.ceil(def.cost * 1.25 ** site.organs[urgent]); if (site.organs[urgent] < 8 && site.biomass >= cost + 60 && !anatomyBuildReason(s,site,urgent)){startDaughterProject(s, d, 'build', urgent, site, cost, def.duration, api);return;} }
  // An independent purpose only selects ordinary local work. It cannot spend
  // another mind's reserve, skip anatomy/prerequisites, or change her rights.
  const ambition = hungerAmbitionGoals(s, d.id), purpose = ambition || campaignRivalGoals(s, d.id);
  if (ambition?.holdDiscretionary) return; // Negotiated sequencing preserves urgent self-maintenance above.
  if (purpose && (ambition || campaignRivalCanPlan(s, d.id))) {
    for (const goal of purpose.goals) {
      const research = DAUGHTER_PATTERNS.find(p => p.id === goal.id);
      if (research && !d.discoveries.includes(research.id)) {
        if (site.biomass >= research.cost + 80) startDaughterProject(s, d, 'research', research.id, site, research.cost, research.duration, api);
        return;
      }
      const organ = find(ORGANS, goal.id);
      if (!organ || d.holdings.reduce((n,id)=>n+(location(s,id)?.organs[goal.id]||0),0) >= goal.count) continue;
      const knows = id => d.discoveries.includes(id) || d.holdings.some(idSite=>(location(s,idSite)?.organs[id]||0)>0);
      const prerequisite = (definition, seen = new Set()) => {
        if (seen.has(definition.id)) return null;
        seen.add(definition.id);
        for (const id of definition.requires) if (!knows(id)) {
          const missing = find(ORGANS,id);
          return missing ? prerequisite(missing,seen) : null;
        }
        return definition;
      };
      const next = prerequisite(organ);
      if (!next) break;
      const candidates = d.holdings.map(id=>location(s,id)).filter(Boolean).sort((a,b)=>b.biomass-a.biomass);
      for (const source of candidates) {
        let selected = next;
        if (anatomyBuildReason(s,source,selected.id)) selected = find(ORGANS,'conduit');
        const cost = Math.ceil(selected.cost * 1.25 ** source.organs[selected.id]);
        if ((selected.act||1)>s.campaign.act || source.organs[selected.id]>=8 || !selected.requires.every(knows) || source.biomass<cost+120 || anatomyBuildReason(s,source,selected.id)) continue;
        startDaughterProject(s,d,'build',selected.id,source,cost,selected.duration,api);return;
      }
      // A blocked aim is retained; regular self-preservation may still proceed.
      break;
    }
  }
  const research = DAUGHTER_PATTERNS.find(p => !d.discoveries.includes(p.id));
  if (research && site.biomass >= research.cost + 80) { startDaughterProject(s, d, 'research', research.id, site, research.cost, research.duration, api); return; }
  if (d.discoveries.includes('propagation') && (d.mandate === 'expand' || purpose?.expand) && d.holdings.length < 4) {
    const pair = d.holdings.flatMap(id => location(s, id).neighbors.map(targetId => ({ source: location(s, id), target: location(s, targetId) }))).find(({ source, target }) => source.biomass >= 280 && target?.discovered && (target.act || 1) <= s.campaign.act && target.act !== 5 && !target.owned && !target.owner && !target.population && !target.industry && !target.lineage && !s.projects.some(p => p.target === target.id) && !activeDaughters(s).some(other => other.project?.kind === 'expand' && other.project.target === target.id) && !(s.federation?.voyages||[]).some(v => ['sailing','landing','returning'].includes(v.status) && v.targetId === target.id));
    if (pair) { startDaughterProject(s, d, 'expand', pair.target.id, pair.source, 200, 100, api); return; }
  }
  if (site.organs.feeder < 6) { const def = find(ORGANS, 'feeder'), cost = Math.ceil(def.cost * 1.25 ** site.organs.feeder); if (site.biomass >= cost + 120) startDaughterProject(s, d, 'build', def.id, site, cost, def.duration, api); }
}

export function governanceTick(s, f, dt, api = {}) {
  if (!s.governance || s.ending) return;
  for (const a of s.governance.agreements.filter(agreementActive)) {
    a.elapsed += dt;
    const partner = a.participants[1], d = daughter(s, partner), institution = s.campaign.factions[partner];
    if(a.asset&&!location(s,a.asset.siteId)?.owned){governanceLostSite(s,a.asset.siteId,api);continue;}
    if (d && !active(d)) { endAgreement(s, a, 'terminated', 'This mind no longer holds autonomous authority.'); continue; }
    if (a.kind === 'access' && !institution.treaty) { endAgreement(s, a, 'breached', 'Diplomatic or military conduct ended the institution’s consent.'); continue; }
    if (a.kind === 'joint-project' && institution && !territorialAccess(s,location(s,a.siteIds[0]))) { endAgreement(s, a, 'breached', 'The participating institution’s access and service agreement is suspended.'); continue; }
    if (a.terms.duration && a.elapsed >= a.terms.duration) { endAgreement(s, a, 'completed', 'The agreed duration has elapsed. A new commitment needs new consent.'); continue; }
    if(a.kind==='water-service'){const source=location(s,a.siteIds[0]),city=location(s,'city');if(!s.actors.cities.pact||!source?.owned||daughterAt(s,source)||city?.owner!=='cities'||city.population<=0){endAgreement(s,a,'breached','The named water-service source or Saint Orison’s civic authority no longer supports these terms.');continue;}}
    const suppliedSites = (a.kind==='water-service'?a.siteIds.slice(0,1):a.siteIds).map(id => location(s, id)).filter(x => x.owned);
    const serviceDue = ['access','water-service'].includes(a.kind) || !!a.asset;
    const supplied = !serviceDue || suppliedSites.every(x => (f.siteRates[x.id]?.service ?? 0) >= .999);
    a.arrears = supplied ? Math.max(0, a.arrears - dt * .5) : a.arrears + dt;
    if (a.arrears >= 60) { endAgreement(s, a, 'breached', 'Sixty seconds of unmet local service suspend the agreed rights and shared benefits.'); if (d) d.grievance = Math.min(100, d.grievance + 20); api.note?.(s, `${partyName(s, partner)} suspends ${a.kind} after a visible service breach. Compensation is required to renew it.`, 'warning'); continue; }
    if (a.project && !a.asset) { const p = a.project; if (!location(s,p.siteId).owned){governanceLostSite(s,p.siteId,api);continue;} if (partnerAt(s, location(s, p.siteId)) !== partner) { endAgreement(s, a, 'breached', 'Control of the agreed construction site changed. The partners’ material remains committed until termination.'); continue; } p.progress = Math.min(p.duration, p.progress + dt * (f.siteRates[p.siteId]?.governanceFactor || 0)); if (p.progress >= p.duration) { a.asset = { kind: p.kind, siteId: p.siteId, capital: p.cost, lost:false }; a.history.push({ time: s.elapsed, text: 'Both paid shares are now embodied in the completed shared infrastructure.' }); api.note?.(s, `${find(JOINT_PROJECTS, p.kind).name} completes at ${location(s, p.siteId).name}. Its useful output remains conditional on the agreement.`, 'story'); } }
  }
  for (const d of activeDaughters(s)) daughterAI(s, d, f, dt, api);
}

export function governanceView(s, api = {}) {
  const site = location(s, s.selectedSite), partnerId = site?.discovered?partnerAt(s, site):null;
  const daughters = s.campaign.daughters.map(d => ({ ...structuredClone(d), controls: active(d), holdingIds: [...d.holdings], holdings: d.holdings.map(id => ({ id, name: location(s, id)?.name, biomass: location(s, id)?.biomass || 0 })), siteName: location(s, d.siteId)?.name, biomass: d.holdings.reduce((n, id) => n + (location(s, id)?.biomass || 0), 0), knowledge: d.discoveries.map(id => ({ id, name: find(DAUGHTER_PATTERNS, id)?.name || id })), projectLabel: d.project ? `${d.project.kind === 'research' ? find(DAUGHTER_PATTERNS, d.project.target)?.name : d.project.kind === 'expand' ? `Root at ${location(s, d.project.target).name}` : find(ORGANS, d.project.target)?.name} · ${Math.floor(d.project.progress / d.project.duration * 100)}%` : active(d) ? 'Considering her own next commitment' : 'A retained identity', independenceReason: daughterReason(s, d, 'independence', api), compactReason: daughterReason(s, d, 'compact', api), giftReason: daughterReason(s, d, 'gift', api), recallReason: daughterReason(s, d, 'recall', api), mandateReasons: Object.fromEntries(['cultivate', 'expand', 'shelter'].map(id => [id, !active(d) ? 'This identity no longer directs a region.' : d.status === 'independent' ? 'She determines her own priorities.' : id === 'expand' && d.mandate === 'shelter' && d.holdings.some(x => location(s, x).population > 0) ? 'She refuses to abandon the residents entrusted to her.' : ''])) }));
  return { daughters, sites: s.sites.filter(x => x.discovered).map(x => { const d = daughterAt(s, x); return { id: x.id, controllerId: d?.id || (x.owned ? 'player' : x.owner), controllerName: d?.name || (x.owned ? s.name : partyName(s, x.owner)), status: d?.status || 'central', authorityReason: centralAuthorityReason(s, x), landReason: landUseReason(s, x) }; }),
    agreements: (s.governance?.agreements || []).map(a => ({ ...structuredClone(a), partnerName: partyName(s, a.participants[1]), siteNames: a.siteIds.filter(id => location(s, id)?.discovered).map(id => location(s, id).name), progress: a.project ? a.project.progress / a.project.duration : 1, benefit: a.asset ? find(JOINT_PROJECTS, a.asset.kind).description : a.kind === 'daughter-compact' ? `Transit and at most ${a.terms.contributionRate} biomass/s of voluntary contribution; ${a.rights.continuity ? 'agreed continuity' : 'no emergency integration'}.` : a.kind === 'water-service' ? 'Saint Orison retains its civic ownership and industry. The named water source earns up to 0.35 biomass/s from the Cities treasury while providing two local energy of filtration. This grants access only to Saint Orison.' : a.kind === 'access' ? 'Access with one energy of service at each rooted civic territory. Industry retains its own owner.' : a.kind === 'land-permission' ? `Consent for ${a.rights.purpose}; authority over reserves remains separate.` : 'The participants’ paid shares are under construction.', waivePaymentReason:accessPaymentWaiverReason(s,a.id), terminateReason: ['terminated', 'completed'].includes(a.status) ? 'This agreement has ended.' : '', compensateReason: compensationReason(s,a,api) })),
    jointOptions: JOINT_PROJECTS.map(d => ({ ...d, cost: d.playerCost, partnerId, siteId: site?.id, pledge: civicPledge(s,partnerId,'joint',site?.id,d.id), pledgeReason: !s.campaign.factions[partnerId] ? 'Choose a participating civic institution.' : jointReason(s,d,site,partnerId,api,true), disabledReason: jointReason(s, d, site, partnerId, api) })),
    waterRelocate: {siteId:site?.id,disabledReason:!s.governance.agreements.some(a=>a.kind==='water-service'&&!['terminated','completed'].includes(a.status))?'No continuing water-service agreement.':!site?.owned||daughterAt(s,site)||site.health<.8?'Choose a healthy commanded water source.':site.biomass<100?'Keep 100 biomass at the new source for compensation.':''},
    permissions: ['infrastructure', 'ark', 'consume'].map(purpose => ({ purpose, name: purpose === 'ark' ? 'Agree an ark site' : purpose === 'consume' ? 'Request conversion rights' : 'Agree an infrastructure plan', cost: 100, partnerId, siteId: site?.id, disabledReason: permissionReason(s, site, purpose, api) })),
  };
}

export function restoreGovernance(raw, s, legacy = false, api = {}) {
  const fail = () => { throw new Error('The agreements memory is malformed.'); };
  const num = (x, lo = 0, hi = 1e12) => { if (typeof x !== 'number' || !Number.isFinite(x) || x < lo || x > hi) fail(); return x; };
  const integer = (x, lo = 0, hi = 1e9) => { num(x, lo, hi); if (!Number.isSafeInteger(x)) fail(); return x; };
  const text = (x, max = 1000) => { if (typeof x !== 'string' || x.length > max) fail(); return x; };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || ![Object.prototype, null].includes(Object.getPrototypeOf(x)) || Object.keys(x).some(k => !keys.includes(k)) || keys.some(k => !Object.hasOwn(x, k))) fail(); };
  const choice = (x, xs) => { if (!xs.includes(x)) fail(); return x; };
  const bool = x => { if (typeof x !== 'boolean') fail(); return x; };
  const siteId = x => { if (!location(s, x)) fail(); return x; };
  const identities = (xs, allowed, max = 1000) => { if (!Array.isArray(xs) || xs.length > max || new Set(xs).size !== xs.length || xs.some(x => !allowed.includes(x))) fail(); return [...xs]; };
  const history = xs => { if (!Array.isArray(xs) || xs.length > 1000) fail(); return xs.map(x => { shape(x, ['time', 'text']); return { time: num(x.time, 0, s.elapsed), text: text(x.text) }; }); };
  if (legacy) {
    const previous = s.governance; s.governance = createGovernance();
    for (const [id, f] of Object.entries(s.campaign.factions)) if (f.treaty) createAccessAgreement(s, id);
    for (const d of activeDaughters(s)) if (d.status === 'entrusted') createDaughterCompact(s, d);
    const result = s.governance; s.governance = previous; return result;
  }
  shape(raw, ['version', 'serial', 'agreements']); choice(raw.version, [1]);
  const result = createGovernance(); result.serial = integer(raw.serial);
  if (!Array.isArray(raw.agreements) || raw.agreements.length > 5000) fail();
  const ids = new Set(), parties = ['player', ...BLOCS.map(x => x.id), ...s.campaign.daughters.map(x => x.id)], siteIds = s.sites.map(x => x.id);
  for (const saved of raw.agreements) {
    shape(saved, ['id', 'kind', 'status', 'participants', 'siteIds', 'rights', 'terms', 'contributions', 'elapsed', 'arrears', 'breach', 'project', 'asset', 'history']);
    const id = text(saved.id, 80); if (!/^agreement-[1-9]\d*$/.test(id) || ids.has(id) || +id.slice(10) > result.serial) fail(); ids.add(id);
    const kind = choice(saved.kind, ['access', 'daughter-compact', 'joint-project', 'land-permission', 'water-service']), status = choice(saved.status, ['active', 'breached', 'terminated', 'completed']);
    const participants = identities(saved.participants, parties, 2); if (participants.length !== 2 || participants[0] !== 'player') fail();
    const regions = identities(saved.siteIds, siteIds, siteIds.length); if (!regions.length && kind !== 'access') fail();
    if (kind === 'access' && !BLOCS.some(x => x.id === participants[1]) || kind === 'daughter-compact' && !daughter(s, participants[1])) fail();
    shape(saved.rights, ['access', 'transit', 'continuity', 'purpose']);
    const rights = { access: bool(saved.rights.access), transit: bool(saved.rights.transit), continuity: bool(saved.rights.continuity), purpose: choice(saved.rights.purpose, [null, 'infrastructure', 'ark', 'consume']) };
    if (kind === 'land-permission' !== (rights.purpose !== null) || rights.continuity && kind !== 'daughter-compact') fail();
    shape(saved.terms, ['energy', 'paymentRate', 'contributionRate', 'compensation', 'duration']);
    const terms = { energy: num(saved.terms.energy, 0, 10), paymentRate: num(saved.terms.paymentRate, 0, 1), contributionRate: num(saved.terms.contributionRate, 0, 1), compensation: num(saved.terms.compensation, 0, 1000), duration: num(saved.terms.duration, 0, 100000) };
    if(terms.compensation!==100)fail();
    if(kind==='water-service'&&(participants[1]!=='cities'||![1,2].includes(regions.length)||regions.at(-1)!=='city'||terms.energy!==2||terms.paymentRate!==.35||terms.contributionRate!==0||terms.duration!==0||!rights.access||rights.transit||rights.continuity))fail();
    if(kind==='access'&&(terms.energy!==1||![0,.15].includes(terms.paymentRate)||terms.contributionRate!==0||terms.duration!==0||!rights.access||!rights.transit||rights.continuity))fail();
    if(kind==='daughter-compact'&&(terms.energy!==0||terms.paymentRate!==0||![.2,.35].includes(terms.contributionRate)||terms.duration!==0||rights.access||!rights.transit))fail();
    if(kind==='land-permission'&&(terms.energy!==0||terms.paymentRate!==0||terms.contributionRate!==0||terms.duration!==600||rights.access||rights.transit||rights.continuity))fail();
    if(kind==='joint-project'&&(terms.paymentRate!==0||terms.contributionRate!==0||terms.duration!==1800||!rights.access||rights.transit||rights.continuity))fail();
    if (!Array.isArray(saved.contributions) || saved.contributions.length > 2) fail();
    const contributions = saved.contributions.map(c => { shape(c, ['actorId', 'siteId', 'amount', 'refunded']); const actorId = choice(c.actorId, participants), sourceId = c.siteId === null ? null : siteId(c.siteId); if ((actorId === 'player' || personal(actorId)) && !sourceId || !(actorId === 'player' || personal(actorId)) && sourceId !== null) fail(); return { actorId, siteId: sourceId, amount: num(c.amount, .000001, 1e9), refunded: num(c.refunded, 0, c.amount) }; });
    let project = null, asset = null;
    if (saved.project !== null) { shape(saved.project, ['kind', 'siteId', 'cost', 'duration', 'progress']); const def = find(JOINT_PROJECTS, saved.project.kind); if (!def || kind !== 'joint-project') fail(); project = { kind: def.id, siteId: siteId(saved.project.siteId), cost: num(saved.project.cost, 1, 1e9), duration: num(saved.project.duration, .25, 10000), progress: num(saved.project.progress, 0, saved.project.duration) }; if (project.duration !== def.duration || project.cost !== def.playerCost + def.partnerCost || contributions.length !== 2 || contributions[0].actorId !== 'player' || contributions[1].actorId !== participants[1] || contributions[0].amount !== def.playerCost || contributions[1].amount !== def.partnerCost || !regions.includes(project.siteId)) fail(); }
    else if (kind === 'joint-project' || contributions.length) fail();
    if(project&&terms.energy!==find(JOINT_PROJECTS,project.kind).energy)fail();
    if (saved.asset !== null) { shape(saved.asset, ['kind', 'siteId', 'capital','lost']); if (!project || project.progress !== project.duration) fail(); asset = { kind: choice(saved.asset.kind, [project.kind]), siteId: choice(saved.asset.siteId, [project.siteId]), capital: num(saved.asset.capital, 0, project.cost),lost:bool(saved.asset.lost) }; if (asset.capital !== project.cost||asset.lost&&status!=='terminated') fail(); }
    for (const c of contributions) if (c.refunded > 0 && (!['terminated', 'completed'].includes(status) || asset || c.refunded > c.amount * (1 - project.progress / project.duration) + 1e-6)) fail();
    result.agreements.push({ id, kind, status, participants, siteIds: regions, rights, terms, contributions, elapsed: num(saved.elapsed, 0, s.elapsed), arrears: num(saved.arrears, 0, 100000), breach: text(saved.breach), project, asset, history: history(saved.history) });
  }
  for (const id of BLOCS.map(x => x.id)) { const active = result.agreements.filter(a => a.kind === 'access' && a.status === 'active' && a.participants.includes(id)); if (active.length > 1 || s.campaign.factions[id].treaty && !active.length) fail(); }
  for (const d of s.campaign.daughters) if (result.agreements.filter(a => a.kind === 'daughter-compact' && a.status === 'active' && a.participants.includes(d.id)).length > 1) fail();
  return result;
}

/** Transfer one real holding, never a remote portfolio. Plan callers own payment
 * and consent gates; this boundary independently validates actual continuity. */
export function transferDaughterHolding(s,daughterId,siteId,replacementId=null,coerced=false,api={}){
  const d=daughter(s,daughterId),site=location(s,siteId),replacement=replacementId?location(s,replacementId):null;
  if(!d||!active(d)||!site?.owned||!d.holdings.includes(siteId))return bad('The named mind no longer holds this body.');
  const heart=x=>x?.owned&&(x.core||x.organs.heart||x.organs.stellar_heart);
  const remaining=d.holdings.filter(id=>id!==siteId);
  if(replacementId&&(!replacement?.owned||daughterAt(s,replacement)||replacement.id===siteId||replacement.population||!heart(replacement)))return bad('An actual uninhabited commanded replacement heart is required.');
  if(remaining.length&&!remaining.some(id=>heart(location(s,id)))&&!replacement)return bad('Her remote holdings require a surviving heart of her own.');
  if(replacement&&!s.sites.some(x=>x.id!==replacement.id&&heart(x)&&!daughterAt(s,x)))return bad('Keep a viable heart under your own command.');
  if(!coerced&&d.project)return bad('She must finish her already funded commitment first.');
  if(coerced&&d.project&&(d.project.siteId===siteId||d.project.kind==='expand'&&d.project.target===siteId)){
    const project=d.project,source=location(s,project.siteId),refund=project.cost*(1-project.progress/project.duration);
    if(source?.owned&&d.holdings.includes(source.id)){source.biomass+=refund;s.stats.recovered+=refund;d.spent=Math.max(0,d.spent-refund);}
    else s.stats.lost+=refund;
    const spent=project.cost-refund;d.lost+=spent;s.stats.lost+=spent;d.project=null;
  }
  if(coerced)d.lost+=site.biomass+Object.values(site.organCosts).flat().reduce((n,v)=>n+v,0)+(site.infrastructureCost||0)+(s.forces?.groups||[]).filter(g=>g.actorId===d.id&&g.location.kind==='site'&&g.location.siteId===siteId).reduce((n,g)=>n+g.biomass+g.capital.reduce((a,b)=>a+b,0),0);
  for(const group of s.forces?.groups||[])if(group.location.kind==='site'){
    if(group.actorId===d.id&&group.location.siteId===siteId)group.actorId='player';
    else if(replacement&&group.actorId==='player'&&group.location.siteId===replacement.id)group.actorId=d.id;
  }
  for(const occupation of s.forces?.occupations||[]){if(occupation.actorId===d.id&&occupation.siteId===siteId)occupation.actorId='player';else if(replacement&&occupation.actorId==='player'&&occupation.siteId===replacement.id)occupation.actorId=d.id;}
  if(replacement)remaining.push(replacement.id);
  if(remaining.length){d.holdings=remaining;if(d.siteId===siteId)d.siteId=remaining.find(id=>heart(location(s,id)))||remaining[0];}
  else{d.status='integrated';d.holdings=[siteId];}
  for(const agreement of s.governance?.agreements||[])if(agreementActive(agreement)&&agreement.participants.includes(d.id)){
    if(agreement.kind==='daughter-compact'){
      if(active(d))agreement.siteIds=[...d.holdings];else endAgreement(s,agreement,'completed',coerced?'The final holding changes command without her consent.':'The final holding is consensually integrated.');
    }else if(agreement.siteIds.includes(siteId))endAgreement(s,agreement,'terminated','The participating holding changed authority.');
  }
  if(coerced)for(const other of activeDaughters(s))if(other.id!==d.id){other.grievance=clamp(other.grievance+25,0,100);other.loyalty=clamp(other.loyalty-20,0,100);}
  remember(s,d,coerced?`${site.name} is taken without her consent. Only this holding changes command; her identity and remaining history endure.`:`She agrees to transfer ${site.name}${replacement?` in exchange for the actual body at ${replacement.name}`:''}. Her identity and history endure.`,api);
  api.resetDescendantProof?.(s,d.id);api.territorialAuthorityChanged?.(s,siteId);if(replacement)api.territorialAuthorityChanged?.(s,replacement.id);
  return good();
}
