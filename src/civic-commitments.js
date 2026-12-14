import { institutionProjectTerms, institutionRegionalTierSupported, institutionsActionQuote } from './institutions.js';

/** Earmarked civic money is held outside spendable faction banks. It is neither
 * income nor expenditure until the named paid undertaking actually begins. */
export const createCivicCommitments = () => ({ version: 1, serial: 0, pledges: [] });
const live = p => p.status === 'saving';
export const civicPledge = (s, actorId, kind, siteId, target) => s.civicCommitments?.pledges.find(p => live(p) && p.actorId === actorId && p.kind === kind && p.siteId === siteId && p.target === target) || null;
export const pledgedAmount = (s, actorId, kind, siteId, target) => civicPledge(s, actorId, kind, siteId, target)?.held || 0;
export function reserveCivicPledge(s, actorId, kind, siteId, target, amount, terms = null) {
  s.civicCommitments ||= createCivicCommitments();
  if (civicPledge(s, actorId, kind, siteId, target)) return { ok: false, message: 'This named contribution is already earmarked.' };
  if (s.civicCommitments.pledges.filter(live).some(p => p.actorId === actorId)) return { ok: false, message: 'This institution is already saving for a named undertaking. Release that pledge first.' };
  const p = { id: `pledge-${++s.civicCommitments.serial}`, actorId, kind, siteId, target, amount, held: 0, status: 'saving' };
  if (terms) { p.terms = { ...terms }; p.receiptId = null; }
  s.civicCommitments.pledges.push(p); civicCommitmentsTick(s);
  return { ok: true, message: `The institution earmarks ${p.held.toFixed(1)} of ${amount} biomass. New income fills this contribution before discretionary spending.` };
}
export function civicCommitmentsTick(s) {
  for (const p of s.civicCommitments?.pledges || []) if (live(p)) {
    const bank = s.campaign.factions[p.actorId], n = Math.min(bank.biomass, p.amount - p.held);
    bank.biomass -= n; p.held += n;
  }
}
export function payCivicShare(s, actorId, kind, siteId, target, amount, receiptId = null) {
  const p = civicPledge(s, actorId, kind, siteId, target), held = Math.min(amount, p?.held || 0), bank = s.campaign.factions[actorId];
  if (p?.terms && !receiptId || bank.biomass + held + 1e-8 < amount) return false;
  bank.biomass -= amount - held; bank.spent += amount;
  if (p) { bank.biomass += p.held - held; p.held = 0; p.status = 'committed'; if (p.terms) p.receiptId = receiptId; }
  return true;
}
export function civicCommitmentsAction(s, action, payload = {}) {
  if (action !== 'civic-pledge-release') return null;
  const p = s.civicCommitments?.pledges.find(p => p.id === payload.id && live(p));
  if (!p) return { ok: false, message: 'Choose a live earmarked contribution.' };
  s.campaign.factions[p.actorId].biomass += p.held; p.held = 0; p.status = 'released';
  return { ok: true, message: 'The earmarked money returns to its institution’s spendable bank.' };
}
export function restoreCivicCommitments(raw, s) {
  if (raw === undefined) return createCivicCommitments();
  const fail = () => { throw new Error('The earmarked civic contributions are malformed.'); };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || Object.keys(x).length !== keys.length || keys.some(k => !Object.hasOwn(x, k))) fail(); };
  shape(raw, ['version', 'serial', 'pledges']);
  if (raw.version !== 1 || !Number.isSafeInteger(raw.serial) || raw.serial < 0 || raw.serial > 1e9 || !Array.isArray(raw.pledges) || raw.pledges.length > 5000) fail();
  const ids = new Set(), actors = new Set(), receipts = new Set();
  const institutionReceipts = s.institutions?.projects || [];
  const matches = (r, p) => r.joint && r.actorId === p.actorId && r.kind === p.target && r.siteId === p.siteId;
  const share = terms => terms.cost - Math.ceil(terms.cost * .4);
  function institutionAmount(p) {
    const base = institutionProjectTerms({ kind: p.target });
    if (!base || base.actorId !== p.actorId) fail();
    if (p.terms) {
      shape(p.terms, ['actorId', 'kind', 'siteId', 'regionalTier']);
      const t = p.terms;
      if (t.actorId !== p.actorId || t.kind !== p.target || t.siteId !== p.siteId || t.regionalTier !== null && (!Number.isSafeInteger(t.regionalTier) || t.regionalTier < 1 || t.regionalTier > 512 || !institutionRegionalTierSupported(s, t))) fail();
      if (p.status === 'committed') {
        const receipt = institutionReceipts.find(r => r.id === p.receiptId);
        if (!receipt || !matches(receipt, p) || receipts.has(receipt.id)) fail();
        receipts.add(receipt.id);
      } else if (p.receiptId !== null) fail();
      // The quote is frozen when money is earmarked. A later population or
      // destination change can reprice the eventual project, not this escrow.
      return share(institutionProjectTerms(t));
    }
    if (p.amount === share(base)) return p.amount; // Exact legacy prices.
    if (p.status === 'committed') {
      const receipt = institutionReceipts.find(r => matches(r, p) && r.paid.institution === p.amount && !receipts.has(r.id));
      if (!receipt) fail();
      receipts.add(receipt.id); return share(institutionProjectTerms(receipt));
    }
    // Early regional saves predate frozen pledge terms. Recover only an exact
    // native quote (including an explicitly chosen neighboring convoy route).
    const site = s.sites.find(t => t.id === p.siteId);
    const targets = [undefined, ...(site.neighbors || []).filter(id => s.sites.find(t => t.id === id)?.neighbors?.includes(site.id))];
    for (const targetId of targets) {
      const q = institutionsActionQuote(s, 'institution-pledge', { id: p.target, siteId: p.siteId, ...(targetId === undefined ? {} : { targetId }) });
      if (q.institutionCost === p.amount) return q.institutionCost;
    }
    fail();
  }
  const pledges = raw.pledges.map(p => {
    shape(p, ['id', 'actorId', 'kind', 'siteId', 'target', 'amount', 'held', 'status', ...(Object.hasOwn(p, 'terms') || Object.hasOwn(p, 'receiptId') ? ['terms', 'receiptId'] : [])]);
    if (Object.hasOwn(p, 'terms') && (p.kind !== 'institution' || !p.terms)) fail();
    if (!/^pledge-[1-9]\d*$/.test(p.id) || +p.id.slice(7) > raw.serial || ids.has(p.id) || !s.campaign.factions[p.actorId] || !s.sites.some(x => x.id === p.siteId) || !['joint', 'settlement', 'institution'].includes(p.kind) || typeof p.target !== 'string' || p.target.length > 80 || !Number.isFinite(p.amount) || p.amount <= 0 || !Number.isFinite(p.held) || p.held < 0 || p.held > p.amount || !['saving', 'committed', 'released'].includes(p.status) || !live(p) && p.held !== 0 || live(p) && actors.has(p.actorId)) fail();
    const expected = p.kind === 'settlement' && p.target === 'collective' ? 200 : p.kind === 'joint' ? { 'joint-grid': 120, watershed: 100 }[p.target] : p.kind === 'institution' ? institutionAmount(p) : null;
    if (expected !== p.amount || p.kind === 'institution' && live(p) && institutionReceipts.some(r => matches(r, p) && ['building', 'active', 'suspended'].includes(r.status))) fail();
    ids.add(p.id); if (live(p)) actors.add(p.actorId); return { ...p, ...(p.terms ? { terms: { ...p.terms } } : {}) };
  });
  return { version: 1, serial: raw.serial, pledges };
}
