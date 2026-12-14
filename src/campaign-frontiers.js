import { CAMPAIGN_FRONTIERS as FRONTIERS, FRONTIER_MATURITY_SECONDS } from './campaign-frontiers-content.js';

const EPS = 1e-8;
const at = (s, id) => s.sites?.find(x => x.id === (typeof id === 'string' ? id : id?.id));
const find = (xs, id) => xs.find(x => x.id === id);
const def = id => find(FRONTIERS, id);
const clamp = x => Math.max(0, Math.min(1, Number.isFinite(x) ? x : 0));
const bad = message => ({ ok: false, message });
const good = (message = '') => ({ ok: true, message });
const note = (s, api, text) => api.note?.(s, text, 'story');
const alive = r => r && ['building', 'active', 'suspended'].includes(r.status);
const completed = r => alive(r) && r.completedAt !== null;
const damage = (s, id) => (s.mobility?.stripped?.[id]?.consumed || 0) + (s.mobility?.stripped?.[id]?.lostStock || 0);
const daughter = (s, site) => (s.campaign?.daughters || []).find(d => ['entrusted', 'independent'].includes(d.status || 'entrusted') && (d.holdings || [d.siteId]).includes(site?.id));
const agreement = (s, actor) => !!s.campaign?.factions?.[actor]?.treaty && (s.governance?.agreements || []).some(a => a.kind === 'access' && a.status === 'active' && a.participants.includes(actor));
const waterAgreement = s => (s.governance?.agreements || []).some(a => a.kind === 'water-service' && a.status === 'active' && a.participants.includes('cities'));
const EMPTY = () => ({ supply: 0, defense: 0, regen: 0, gatherMultiplier: 1, industryMultiplier: 1 });
const emptyRecord = id => ({ id, choiceId: null, jobId: null, ownerAtStart: null, startedAt: null, completedAt: null, status: 'uncommitted', supportedSeconds: 0, upkeepPaid: 0, arrears: 0, reaction: null, reactionAt: null, development: null, developmentJobId: null, groundDamage: 0, lostCapital: 0, reason: '' });
export function createCampaignFrontiers(s) { return { version: 1, serial: 0, lastTickAt: s?.elapsed || 0, records: Object.fromEntries(FRONTIERS.map(d => [d.id, emptyRecord(d.id)])), jobs: [] }; }
const record = (s, id) => s.campaignFrontiers?.records[id];
function jobDefinition(j) { const d = def(j?.regionId); return d && find(j.kind === 'inhabit' ? d.options : d.developments, j.choiceId); }
function terms(s, d, r, includePending = false) {
  const initial = find(d.options, r?.choiceId); if (!initial) return null;
  const later = find(d.developments, r.development), job = find(s.campaignFrontiers.jobs, r.developmentJobId);
  const development = later && (includePending || job?.status === 'complete') ? later : null;
  const effect = EMPTY();
  for (const t of [initial, development].filter(Boolean)) for (const [key, value] of Object.entries(t.effect)) {
    if (key.endsWith('Multiplier')) effect[key] *= value; else effect[key] += value;
  }
  // Geology never becomes renewable because an ecological option is selected.
  if (d.finite) effect.regen = 0;
  return { initial, development, effect, upkeep: initial.upkeep + (development?.upkeep || 0), service: initial.service + (development?.service || 0), space: initial.space + (development?.space || 0), floor: Math.max(initial.floor || 0, development?.floor || 0), preserve: !!initial.preserve };
}
function commandReason(s, site, api = {}) {
  if (!site?.discovered) return 'Discover this actual place first.';
  if (!site.owned || site.ruined) return 'Establish a living root at this exact location.';
  if (daughter(s, site) || site.owner === 'sibling') return 'Another mind controls this place; its reserves and anatomy are not yours.';
  if (api.authorityReason?.(s, site)) return api.authorityReason(s, site);
  if ((site.health ?? 1) <= 0 || (site.brownout || 0) > 60) return 'Restore the local body’s living tissue and maintenance.';
  if (site.owner && s.campaign?.factions?.[site.owner] && site.administration !== 'rule' && !agreement(s, site.owner) && !(site.id === 'city' && waterAgreement(s))) return 'Restore the territorial council’s existing access agreement.';
  return '';
}
function civicReason(s, t) {
  if (!t?.actorId) return '';
  const civic = at(s, t.civicSiteId), bank = s.campaign?.factions?.[t.actorId];
  const arrivedCivic=civic?.act===5&&(s.settlements?.cohorts||[]).some(c=>c.location==='site'&&c.siteId===civic.id&&c.civicId===t.actorId&&c.count>0);
  if (!civic || (civic.owner !== t.actorId&&!arrivedCivic) || civic.population <= 0 || civic.ruined) return 'This commitment needs the named council and its actual living residents at the recorded civic place.';
  if (civic.administration === 'rule' || s.campaign.policies.authority === 'rule') return 'The local council does not consent to this arrangement under imposed rule.';
  if (!(agreement(s, t.actorId) || t.waterAccess && waterAgreement(s)) || !bank || bank.relation < 0) return 'Keep the named institution’s existing access agreement and non-hostile relations.';
  return '';
}
function localReason(s, d, t, api = {}) {
  const site = at(s, d.siteId), base = commandReason(s, site, api); if (base) return base;
  if (s.campaign.act < d.act) return `This local future opens in Act ${d.act}.`;
  const civic = civicReason(s, t); if (civic) return civic;
  if (t.preserve && s.campaign.policies.feed === 'consume') return 'Choose non-destructive feeding before committing to this living habitat.';
  return '';
}
function physicalReason(s, d, r) {
  const site = at(s, d.siteId), t = terms(s, d, r, true);
  if (!site?.owned || site.ruined) return 'The supporting root was lost; the local commitment cannot be inherited or refunded.';
  if ((site.owner || null) !== r.ownerAtStart) return 'The recorded territorial authority changed; its local commitment cannot be silently inherited.';
  if (t && (t.preserve || t.floor > 0) && damage(s, site.id) > r.groundDamage + EPS) return 'Actual stripping destroyed the committed living ground. Regrowth does not recreate the old habitat.';
  if (t?.floor > 0 && site.feedstock + EPS < t.floor && !(s.mobility?.jobs || []).some(j => j.kind === 'strip' && j.siteId === site.id)) return 'The actual protected ground has been consumed. This commitment cannot be restored by inventing another reserve.';
  return '';
}
function continuingReason(s, d, r, api = {}) {
  const t = terms(s, d, r); if (!t) return 'No local way of living has been committed.';
  return physicalReason(s, d, r) || localReason(s, d, t.initial, api) || civicReason(s, t.development) || ((t.preserve || t.floor > 0) && (s.mobility?.jobs || []).some(j => j.kind === 'strip' && j.siteId === d.siteId) ? 'A real stripping operation has reserved the committed ground; cancel it before the habitat can resume.' : '');
}
function spaceReason(s, site, extraSpace, api) {
  if (api.frontierSpaceReason) return api.frontierSpaceReason(s, site, extraSpace) || '';
  const layout = api.anatomyLayout?.(s, site) || api.anatomyView?.(s, site);
  if (!layout?.space || !Number.isFinite(layout.space.free)) return 'The shared terrain planner is unavailable; no unverified room can be reserved.';
  return layout.space.free + EPS < extraSpace ? `Keep ${extraSpace} free shared terrain space at this exact location.` : '';
}
function startReason(s, d, kind, choiceId, api = {}) {
  if (s.ending) return 'This life has ended.';
  if (s.event) return 'Answer the current moment first.';
  if (!d) return 'Choose an authored local future.';
  const r = record(s, d.id), t = find(kind === 'inhabit' ? d.options : d.developments, choiceId), site = at(s, d.siteId);
  if (!r || !t) return 'Choose an authored way of living at this place.';
  if (s.campaignFrontiers.jobs.length >= 128) return 'The bounded local-work record is full.';
  if (kind === 'inhabit' && r.status !== 'uncommitted') return 'This place already has its chosen way of living. A completed commitment cannot be replaced for another reward.';
  if (kind === 'develop' && (!completed(r) || !r.reaction || r.reaction === 'scar')) return 'Maintain this local way of living until its later question arrives.';
  if (kind === 'develop' && r.developmentJobId) return 'The later response is already committed.';
  const reason = kind === 'develop' ? continuingReason(s, d, r, api) || civicReason(s, t) : localReason(s, d, t, api); if (reason) return reason;
  if (s.mobility?.jobs?.some(j => j.kind === 'strip' && j.siteId === d.siteId)) return 'Finish or cancel the actual stripping operation before committing this ground.';
  if (t.preserve && damage(s, d.siteId) > EPS) return 'Earlier stripping destroyed the unique ground; ordinary regrowth does not restore its old structure.';
  const floor = Math.max(t.floor || 0, kind === 'develop' ? terms(s, d, r).floor : 0);
  if (site.feedstock + EPS < floor) return `Keep ${floor} actual feedstock in the ground; the protected floor is not a second reserve.`;
  const room = spaceReason(s, site, t.space, api); if (room) return room;
  if (site.biomass + EPS < t.cost) return `Keep ${t.cost} biomass in this exact local reserve.`;
  return api.projectReason?.(s, t.cost, site, t.attention) || '';
}
export function campaignFrontiersWork(s) { return (s.campaignFrontiers?.jobs || []).filter(j => j.status === 'building'); }
export function campaignFrontiersProjectReason(s, j, api = {}) {
  if (j.status !== 'building') return 'This paid local work has concluded.';
  const d = def(j.regionId), r = record(s, j.regionId), t = jobDefinition(j);
  if (!d || !r || !t || !alive(r)) return 'The recorded local commitment is no longer continuing.';
  return physicalReason(s, d, r) || localReason(s, d, find(d.options, r.choiceId), api) || civicReason(s, t);
}
export function campaignFrontiersSpaceReserved(s, site) {
  const id = typeof site === 'string' ? site : site?.id;
  return FRONTIERS.filter(d => d.siteId === id).reduce((sum, d) => { const r = record(s, d.id); return sum + (alive(r) ? terms(s, d, r, true)?.space || 0 : 0); }, 0);
}
export function campaignFrontiersProtectedStock(s, site) {
  const id = typeof site === 'string' ? site : site?.id;
  return Math.max(0, ...FRONTIERS.filter(d => d.siteId === id).map(d => { const r = record(s, d.id); return alive(r) && !physicalReason(s, d, r) ? terms(s, d, r, true)?.floor || 0 : 0; }));
}
export function campaignFrontiersLandUseReason(s, site, purpose) {
  if (!['consume', 'strip', 'conversion'].includes(purpose)) return '';
  const id = typeof site === 'string' ? site : site?.id, d = FRONTIERS.find(x => x.siteId === id), r = d && record(s, d.id), t = d && alive(r) && terms(s, d, r, true);
  return t && (t.preserve || t.floor > 0) && !physicalReason(s, d, r) ? 'End this place’s habitat commitment explicitly before consuming its protected ground. Paid capital and its later future will be lost.' : '';
}
export function campaignFrontiersBiomassDemand(s, site) {
  const id = typeof site === 'string' ? site : site?.id;
  return FRONTIERS.filter(d => d.siteId === id).reduce((sum, d) => { const r = record(s, d.id); return sum + (completed(r) && !continuingReason(s, d, r) ? terms(s, d, r).upkeep : 0); }, 0);
}
export function campaignFrontiersServiceDemand(s, site) {
  const id = typeof site === 'string' ? site : site?.id;
  return FRONTIERS.filter(d => d.siteId === id).reduce((sum, d) => { const r = record(s, d.id); return sum + (completed(r) && !continuingReason(s, d, r) ? terms(s, d, r).service : 0); }, 0);
}
export function campaignFrontiersEffects(s, site) {
  const id = typeof site === 'string' ? site : site?.id, effects = EMPTY();
  for (const d of FRONTIERS.filter(d => d.siteId === id)) {
    const r = record(s, d.id); if (r?.status !== 'active' || continuingReason(s, d, r)) continue;
    const t = terms(s, d, r);
    for (const [key, value] of Object.entries(t.effect)) if (key.endsWith('Multiplier')) effects[key] *= value; else effects[key] += value;
    if (t.initial.tide) effects.supply += Math.floor(s.elapsed / 45) % 2 === 0 ? t.initial.tide : -t.initial.tide;
  }
  return effects;
}
function lose(s, d, r, status, reason, api) {
  if (!alive(r)) return;
  const jobs = [r.jobId, r.developmentJobId].filter(Boolean).map(id => find(s.campaignFrontiers.jobs, id));
  r.lostCapital = jobs.reduce((sum, j) => sum + j.cost - j.refund, 0); s.stats.lost += r.lostCapital;
  for (const j of jobs) if (j.status === 'building') { j.status = 'lost'; j.endedAt = s.elapsed; j.reason = reason; }
  r.status = status; r.reason = reason;
  if (!r.reaction) { r.reaction = 'scar'; r.reactionAt = s.elapsed; }
  note(s, api, `${at(s, d.siteId)?.name}: ${reason}`);
}
export function campaignFrontiersAction(s, action, p = {}, api = {}) {
  if (!action.startsWith('life-frontier-')) return null;
  if (!s.campaignFrontiers) return bad('The local-futures record is unavailable.');
  if (s.ending) return bad('This life has ended.');
  if (s.event) return bad('Answer the current moment first.');
  if (['life-frontier-commit', 'life-frontier-develop'].includes(action)) {
    const d = def(p.id), kind = action === 'life-frontier-commit' ? 'inhabit' : 'develop', reason = startReason(s, d, kind, p.choiceId, api); if (reason) return bad(reason);
    const t = find(kind === 'inhabit' ? d.options : d.developments, p.choiceId), site = at(s, d.siteId), r = record(s, d.id);
    site.biomass -= t.cost; s.stats.spent += t.cost;
    const j = { id: `life-frontier-${++s.campaignFrontiers.serial}`, regionId: d.id, kind, choiceId: t.id, siteId: d.siteId, cost: t.cost, duration: t.duration, energy: t.energy, attention: t.attention, progress: 0, status: 'building', startedAt: s.elapsed, endedAt: null, refund: 0, reason: '' };
    s.campaignFrontiers.jobs.push(j);
    if (kind === 'inhabit') Object.assign(r, { choiceId: t.id, jobId: j.id, ownerAtStart: site.owner || null, startedAt: s.elapsed, status: 'building', groundDamage: damage(s, site.id) });
    else Object.assign(r, { development: t.id, developmentJobId: j.id });
    note(s, api, `${t.name}: ${t.cost} biomass paid from ${site.name}; ${t.space} shared terrain space is reserved here.`); return good();
  }
  if (action === 'life-frontier-cancel') {
    const j = find(s.campaignFrontiers.jobs, p.id); if (!j || j.status !== 'building') return bad('Choose unfinished local work.');
    const d = def(j.regionId), r = record(s, d.id), site = at(s, j.siteId), reason = commandReason(s, site, api) || physicalReason(s, d, r); if (reason) return bad(reason);
    j.refund = j.cost * (1 - j.progress / j.duration); site.biomass += j.refund; s.stats.recovered += j.refund; s.stats.lost += j.cost - j.refund;
    j.status = 'cancelled'; j.endedAt = s.elapsed; j.reason = 'Only the unfinished local share returned to its original reserve.';
    if (j.kind === 'inhabit') s.campaignFrontiers.records[d.id] = emptyRecord(d.id); else { r.development = null; r.developmentJobId = null; }
    return good();
  }
  if (action === 'life-frontier-withdraw') {
    const d = def(p.id), r = d && record(s, d.id); if (!d || !completed(r)) return bad('Choose a completed, continuing local commitment.');
    const reason = commandReason(s, at(s, d.siteId), api) || physicalReason(s, d, r); if (reason) return bad(reason);
    lose(s, d, r, 'withdrawn', 'You ended the local commitment. Its protected floor and reserved room are released; paid capital is not refunded and its promised future cannot be chosen again.', api); return good();
  }
  return bad('Choose an authored local-future action.');
}
function reactionText(s, d, r) {
  if (r.reaction === 'scar') return r.reason;
  const t = find(d.options, r.choiceId), site = at(s, d.siteId);
  if (!r.reaction || !t) return '';
  let text = t.reaction;
  if (d.finite && site.feedstock <= 1) text += ' The actual local feedstock is exhausted; no harvest multiplier can produce another unit.';
  if (d.id === 'pelagos_first_shore') {
    const young = s.lifeWorld?.young;
    if (young && young.status !== 'unseen' && young.siteId === 'pelagos') text += young.status === 'questioning' ? ' The younger mind has questioned its assigned purpose. A wider shore can leave room for its refusal; it cannot answer the question for you.' : ' The younger mind you have met keeps its own way of answering you.';
    const count = (s.settlements?.cohorts || []).filter(c => c.location === 'site' && c.siteId === 'pelagos').reduce((n, c) => n + c.count, 0);
    if (count > 0) text += ` ${count.toLocaleString('en-US')} people have settled here, carrying their own origins and civic rights to the new shore.`;
  }
  if (d.id === 'cinder_distances' && site.population > 0) text += ` ${Math.floor(site.population).toLocaleString('en-US')} residents now live here. Their arrival made a community where the belt began empty.`;
  if (d.id === 'vesper_two_arrivals' && (s.forces?.operations || []).some(o => o.targetId === 'vesper' && ['moving', 'fighting'].includes(o.status))) text += ' A military operation is approaching or fighting over Vesper; the local agreement does not suspend that danger.';
  if (d.id === 'nine_river_seasons' && s.regionalDevelopment?.regions?.granary?.infrastructure < .5) text += ' The existing regional infrastructure is badly damaged. This promise cannot substitute for its ordinary reconstruction.';
  return text;
}
export function campaignFrontiersTick(s, f = {}, dt, api = {}) {
  if (!s.campaignFrontiers || s.ending || !Number.isFinite(dt) || dt <= 0) return;
  dt = Math.min(dt, Math.max(0, s.elapsed - s.campaignFrontiers.lastTickAt));
  if (dt <= 0) return;
  s.campaignFrontiers.lastTickAt = s.elapsed;
  const opening = new Map(FRONTIERS.map(d => { const r = record(s, d.id); return [d.id, completed(r) && !continuingReason(s, d, r, api) ? terms(s, d, r) : null]; }));
  for (const d of FRONTIERS) { const r = record(s, d.id); if (alive(r)) { const reason = physicalReason(s, d, r); if (reason) lose(s, d, r, 'lost', reason, api); } }
  for (const j of campaignFrontiersWork(s)) {
    const reason = campaignFrontiersProjectReason(s, j, api), rate = f.campaignFrontiersRates?.[j.id];
    j.reason = reason || rate?.reason || (!rate ? 'Waiting for shared local energy and attention allocation.' : '');
    if (reason || !rate) continue;
    const age = Math.max(0, s.elapsed - j.startedAt), work = Math.min(dt, Math.max(0, age - j.progress)) * clamp(rate.rate);
    j.progress = Math.min(j.duration, j.progress + work);
    if (j.progress + EPS >= j.duration) {
      j.progress = j.duration; j.status = 'complete'; j.endedAt = s.elapsed; j.reason = '';
      const d = def(j.regionId), r = record(s, d.id), t = jobDefinition(j);
      if (j.kind === 'inhabit') { r.completedAt = s.elapsed; r.status = 'suspended'; r.reason = 'The local future is built; its first full upkeep and service allocation is still due.'; }
      note(s, api, `${t.name} is complete at ${at(s, j.siteId).name}. ${j.kind === 'develop' ? t.response : 'Its continuing costs and restrictions now belong to this place.'}`);
    }
  }
  for (const d of FRONTIERS) {
    const r = record(s, d.id); if (!completed(r)) continue;
    const t = opening.get(d.id); if (!t) { r.status = 'suspended'; r.reason = continuingReason(s, d, r, api) || r.reason; continue; }
    const rates = f.siteRates?.[d.siteId], paidRate = Math.max(0, Number.isFinite(rates?.campaignFrontiersUpkeep) ? rates.campaignFrontiersUpkeep : 0), allocation = Math.min(t.upkeep, paidRate) * dt;
    r.upkeepPaid += allocation;
    const justDeveloped = find(s.campaignFrontiers.jobs, r.developmentJobId)?.endedAt === s.elapsed;
    const reason = continuingReason(s, d, r, api) || (justDeveloped ? 'The later response needs its first complete shared upkeep and service allocation.' : '') || (allocation + EPS < t.upkeep * dt ? 'Restore the exact local reserve for the full shared upkeep allocation.' : '') || ((rates?.maintenanceFactor ?? 0) < .999 ? 'Restore the body’s actual local maintenance power.' : '') || ((rates?.service ?? 0) < .999 ? 'Restore the ordinary local service energy allocation.' : '');
    if (reason) { r.status = 'suspended'; r.arrears += dt; r.reason = reason; }
    else { r.status = 'active'; r.arrears = 0; r.reason = ''; r.supportedSeconds += dt; }
    if (!r.reaction && r.supportedSeconds + EPS >= FRONTIER_MATURITY_SECONDS) { r.reaction = 'mature'; r.reactionAt = s.elapsed; note(s, api, `${at(s, d.siteId).name}: ${reactionText(s, d, r)}`); }
  }
}
export function campaignFrontiersHistory(s) {
  const m = s.campaignFrontiers; if (!m) return [];
  const rows = [];
  for (const d of FRONTIERS) {
    const r = m.records[d.id]; if (!r.choiceId) continue;
    rows.push({ kind: 'frontier', id: `${d.id}-choice`, siteId: d.siteId, at: r.startedAt, text: `${at(s, d.siteId)?.name}: ${find(d.options, r.choiceId).name}.` });
    if (r.reaction) rows.push({ kind: 'frontier', id: `${d.id}-reaction`, siteId: d.siteId, at: r.reactionAt, text: reactionText(s, d, r) });
    const j = find(m.jobs, r.developmentJobId); if (j?.status === 'complete') rows.push({ kind: 'frontier', id: `${d.id}-development`, siteId: d.siteId, at: j.endedAt, text: find(d.developments, r.development).response });
  }
  return rows.sort((a, b) => a.at - b.at).slice(-40);
}
export function campaignFrontiersView(s, api = {}, f = {}, { siteIds = null } = {}) {
  const m = s.campaignFrontiers; if (!m) return { regions: [], jobs: [], selectedSite: s.selectedSite, history: [] };
  return {
    selectedSite: s.selectedSite,
    regions: FRONTIERS.filter(d => (!siteIds || siteIds.has(d.siteId)) && s.campaign.act >= d.act && at(s, d.siteId)?.discovered).map(d => {
      const r = m.records[d.id], site = at(s, d.siteId), t = r.choiceId ? terms(s, d, r, true) : null, later = find(m.jobs, r.developmentJobId);
      return { id: d.id, siteId: d.siteId, siteName: site.name, title: d.title, identity: d.identity, dilemma: d.dilemma, geology: d.geology, finite: !!d.finite, selected: site.id === s.selectedSite, status: r.status, choiceId: r.choiceId, choiceName: find(d.options, r.choiceId)?.name || '', reason: alive(r) ? continuingReason(s, d, r, api) || r.reason : r.reason, feedstock: site.feedstock, population: site.population || 0, protectedStock: campaignFrontiersProtectedStock(s, site), reservedSpace: campaignFrontiersSpaceReserved(s, site), upkeep: t?.upkeep || 0, service: t?.service || 0, effect: campaignFrontiersEffects(s, site), supportedSeconds: r.supportedSeconds, maturitySeconds: FRONTIER_MATURITY_SECONDS, upkeepPaid: r.upkeepPaid, lostCapital: r.lostCapital, reaction: reactionText(s, d, r), development: r.development, developmentName: find(d.developments, r.development)?.name || '', developmentResponse: later?.status === 'complete' ? find(d.developments, r.development).response : '',
        options: r.status === 'uncommitted' ? d.options.map(o => ({ ...o, disabledReason: startReason(s, d, 'inhabit', o.id, api) })) : [],
        developments: completed(r) && r.reaction && !r.developmentJobId ? d.developments.map(o => ({ ...o, disabledReason: startReason(s, d, 'develop', o.id, api) })) : [],
        withdrawReason: !completed(r) ? 'Only a completed continuing commitment can be ended.' : commandReason(s, site, api) || physicalReason(s, d, r),
      };
    }),
    jobs: campaignFrontiersWork(s).filter(j => !siteIds || siteIds.has(j.siteId)).map(j => ({ ...j, name: jobDefinition(j).name, siteName: at(s, j.siteId)?.name, reason: campaignFrontiersProjectReason(s, j, api) || f.campaignFrontiersRates?.[j.id]?.reason || j.reason })), history: campaignFrontiersHistory(s),
  };
}

/** Native receipts are strict data. Legacy worlds receive only empty choices:
 * no discovery, habitat, service, protected stock, population, or reward. */
export function restoreCampaignFrontiers(raw, s, legacy = false) {
  if (legacy) return createCampaignFrontiers(s);
  const fail = () => { throw new Error('The local-frontiers record is malformed.'); };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || ![Object.prototype, null].includes(Object.getPrototypeOf(x)) || Object.keys(x).length !== keys.length || keys.some(k => !Object.hasOwn(x, k))) fail(); };
  const number = (x, lo = 0, hi = 1e12) => { if (typeof x !== 'number' || !Number.isFinite(x) || x < lo || x > hi) fail(); return x; };
  const integer = (x, lo = 0, hi = 128) => { number(x, lo, hi); if (!Number.isSafeInteger(x)) fail(); };
  const string = (x, max = 1000) => { if (typeof x !== 'string' || x.length > max) fail(); };
  const choice = (x, xs) => { if (!xs.includes(x)) fail(); };
  const time = (x, nullable = false) => x === null && nullable ? x : number(x, 0, s.elapsed);
  shape(raw, ['version', 'serial', 'lastTickAt', 'records', 'jobs']); if (raw.version !== 1) fail(); integer(raw.serial); time(raw.lastTickAt);
  shape(raw.records, FRONTIERS.map(d => d.id));
  if (!Array.isArray(raw.jobs) || raw.jobs.length !== raw.serial || raw.jobs.length > 128) fail();
  let previousStart = 0;
  for (const [i, j] of raw.jobs.entries()) {
    shape(j, ['id', 'regionId', 'kind', 'choiceId', 'siteId', 'cost', 'duration', 'energy', 'attention', 'progress', 'status', 'startedAt', 'endedAt', 'refund', 'reason']);
    const d = def(j.regionId); choice(j.kind, ['inhabit', 'develop']); const t = jobDefinition(j); if (!d || !t || j.id !== `life-frontier-${i + 1}` || j.siteId !== d.siteId || !at(s, j.siteId) || s.campaign.act < d.act) fail();
    for (const key of ['cost', 'duration', 'energy', 'attention']) if (j[key] !== t[key]) fail();
    number(j.progress, 0, j.duration); number(j.refund, 0, j.cost); time(j.startedAt); time(j.endedAt, true); string(j.reason); choice(j.status, ['building', 'complete', 'cancelled', 'lost']);
    if (j.startedAt < previousStart || j.progress > s.elapsed - j.startedAt + EPS) fail(); previousStart = j.startedAt;
    if (j.status === 'building' ? j.endedAt !== null || j.progress >= j.duration : j.endedAt === null || j.endedAt < j.startedAt || j.progress > j.endedAt - j.startedAt + EPS) fail();
    if (j.status === 'complete' && j.progress !== j.duration) fail();
    if (j.status === 'cancelled' ? Math.abs(j.refund - j.cost * (1 - j.progress / j.duration)) > EPS : j.refund !== 0) fail();
  }
  const keys = Object.keys(emptyRecord(''));
  for (const d of FRONTIERS) {
    const r = raw.records[d.id]; shape(r, keys); if (r.id !== d.id) fail();
    choice(r.status, ['uncommitted', 'building', 'active', 'suspended', 'withdrawn', 'lost']); choice(r.choiceId, [null, ...d.options.map(x => x.id)]); choice(r.development, [null, ...d.developments.map(x => x.id)]);
    choice(r.ownerAtStart, [null, ...Object.keys(s.campaign.factions)]); time(r.startedAt, true); time(r.completedAt, true); time(r.reactionAt, true); choice(r.reaction, [null, 'mature', 'scar']); string(r.reason);
    number(r.supportedSeconds, 0, s.elapsed); number(r.upkeepPaid); number(r.arrears, 0, s.elapsed); number(r.groundDamage, 0, damage(s, d.siteId) + EPS); number(r.lostCapital);
    if (r.status === 'uncommitted') { if (keys.some(k => r[k] !== emptyRecord(d.id)[k])) fail(); }
    else {
      const j = find(raw.jobs, r.jobId), later = r.developmentJobId === null ? null : find(raw.jobs, r.developmentJobId);
      if (!j || j.regionId !== d.id || j.kind !== 'inhabit' || j.choiceId !== r.choiceId || j.startedAt !== r.startedAt || j.status === 'cancelled') fail();
      if (r.completedAt === null ? j.status === 'complete' || ['active', 'suspended', 'withdrawn'].includes(r.status) : j.status !== 'complete' || j.endedAt !== r.completedAt) fail();
      if (r.status === 'building' && (j.status !== 'building' || r.completedAt !== null)) fail();
      if (r.status === 'active' && (r.supportedSeconds <= 0 || r.upkeepPaid <= 0 || r.arrears !== 0)) fail();
      if (r.completedAt === null && (r.supportedSeconds || r.upkeepPaid || r.arrears || r.development !== null || r.developmentJobId !== null)) fail();
      if (r.completedAt !== null && r.supportedSeconds > s.elapsed - r.completedAt + EPS) fail();
      if (r.reaction === null ? r.reactionAt !== null : r.reactionAt === null || r.reactionAt < r.startedAt) fail();
      if (r.reaction === 'mature' && (r.completedAt === null || r.supportedSeconds + EPS < FRONTIER_MATURITY_SECONDS || r.reactionAt + EPS < r.completedAt + FRONTIER_MATURITY_SECONDS)) fail();
      if (r.reaction === 'scar' && !['withdrawn', 'lost'].includes(r.status)) fail();
      if (r.development === null ? r.developmentJobId !== null : !later || later.regionId !== d.id || later.kind !== 'develop' || later.choiceId !== r.development || later.status === 'cancelled' || r.reaction !== 'mature' || later.startedAt < r.reactionAt) fail();
      const paid = j.cost + (later?.cost || 0);
      if (['withdrawn', 'lost'].includes(r.status) ? Math.abs(r.lostCapital - paid) > EPS || [j, later].filter(Boolean).some(x => x.status === 'building') : r.lostCapital !== 0) fail();
      const initial = find(d.options, r.choiceId);
      if (initial.preserve && r.groundDamage !== 0 || r.upkeepPaid + EPS < initial.upkeep * r.supportedSeconds) fail();
      const maxUpkeep = initial.upkeep + Math.max(...d.developments.map(x => x.upkeep));
      if (r.upkeepPaid > maxUpkeep * Math.max(0, s.elapsed - (r.completedAt ?? s.elapsed)) + EPS) fail();
    }
    const chosen = raw.jobs.filter(j => j.regionId === d.id && j.status !== 'cancelled');
    if (chosen.length !== (r.jobId ? 1 : 0) + (r.developmentJobId ? 1 : 0) || chosen.some(j => ![r.jobId, r.developmentJobId].includes(j.id))) fail();
  }
  return structuredClone(raw);
}
