import {resolveFoodCondition,foodTreatmentWorkFactor,foodSourceIsolated} from './food-vulnerability.js';
import {distributedBodyOperatingCount} from './distributed-body.js';
import { BLOCS } from './world-content.js';
import { territorialAccess, daughterAt, agreementAccess } from './governance.js';
import { LIFE_AMBITIONS, LIFE_DISCOVERIES, LIFE_CAPABILITIES, LIFE_ORIGINS, LIFE_ORIGIN_ACTIONS, LIFE_CALLBACKS, LIFE_YOUNG_CHOICES } from './life-world-content.js';

const at = (s, id) => (s.sites || []).find(x => x.id === (typeof id === 'string' ? id : id?.id));
const find = (xs, id) => xs.find(x => x.id === id);
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const bad = message => ({ ok: false, message });
const good = (message = '') => ({ ok: true, message });
const note = (s, api, message, tone = 'story') => api.note?.(s, message, tone);
const owned = (s, site, api = {}) => !!site?.owned && !site.ruined && site.owner !== 'sibling' && !daughterAt(s, site) && !api.authorityReason?.(s, site);
const living = site => (site?.health ?? 1) > 0 && (site?.brownout || 0) <= 60;
const brain = (s,site) => (distributedBodyOperatingCount(s,site,'cortex') || 0) * 2 + (distributedBodyOperatingCount(s,site,'deepcortex') || 0) * 6 + (distributedBodyOperatingCount(s,site,'relay') || 0) * 3;
const commanded = (s, api) => s.sites.filter(x => owned(s, x, api) && living(x));
const learned = (s, id) => (s.lifeWorld?.discoveries || []).some(x => x.id === id);
const definition = job => find(({ research: LIFE_DISCOVERIES, capability: LIFE_CAPABILITIES, origin: LIFE_ORIGIN_ACTIONS, callback: LIFE_CALLBACKS, young: LIFE_YOUNG_CHOICES })[job.kind] || [], job.target);
const assetDefinition = asset => [...LIFE_CAPABILITIES, ...LIFE_ORIGIN_ACTIONS, ...LIFE_CALLBACKS, ...LIFE_YOUNG_CHOICES].find(x => x.id === asset.kind);
const actorName = id => find(BLOCS, id)?.name || id;
const EMPTY_EFFECT = () => ({ supply: 0, defense: 0, regen: 0, industryMultiplier: 1 });
const accumulate = (effect, add = {}) => { for (const key of ['supply', 'defense', 'regen']) effect[key] += add[key] || 0; effect.industryMultiplier += (add.industryMultiplier || 1) - 1; };
const history = (s, kind, id, text) => { const rows = s.lifeWorld.history; rows.push({ kind, id, text, at: s.elapsed }); if (rows.length > 80) rows.shift(); };

export function createLifeWorld(s) {
  const id = LIFE_ORIGINS[s?.origins?.id] ? s.origins.id : 'hollow';
  return { version: 1, serial: 0, origin: { id, initialized: false, choice: null, callback: null },
    ambitions: Object.fromEntries(LIFE_AMBITIONS.map((d, i) => [d.id, { id: d.id, siteId: null, stage: 0, status: 'waiting', progress: 0, receipts: [], cooldown: 30 + (i % 2) * 90, upkeepPaid: 0, serviceSeconds: 0, supplied: false, reason: '' }])),
    discoveries: [], jobs: [], assets: [], young: { status: 'unseen', siteId: null, offeredAt: null, choice: null, answeredAt: null, lessonSeconds: 0, questioned: false }, history: [] };
}
/** Called only for a fresh life, after the existing birthplace initializer. No
 * bodies, people, or reserves are moved; conditions are computed as local effects. */
export function initializeLifeWorld(s) {
  if (s.elapsed !== 0 || s.totalGathered !== 0 || s.projects?.length || s.discoveries?.length || Object.values(s.stats || {}).some(Boolean)) return bad('Birthplace conditions can only begin with a new life.');
  if (!s.lifeWorld) s.lifeWorld = createLifeWorld(s);
  if (s.lifeWorld.origin.initialized || s.lifeWorld.jobs.length || s.lifeWorld.assets.length) return bad('This birthplace has already been initialized.');
  s.lifeWorld.origin.initialized = true;
  return good();
}

function civicRights(s, d, site) {
  if (!site || site.owner !== d.actorId || site.administration === 'rule' || site.industry <= 0 || site.ruined || (site.act || 1) > s.campaign.act) return 'The institution needs its own functioning industrial territory, without forced rule.';
  if (d.actorId === 'renewal' && site.owned && s.campaign.policies.feed === 'consume') return 'Renewal withholds habitat work from destructive feeding.';
  return '';
}
function ambitionReason(s, d, p, sponsor = null, api = {}) {
  if (s.ending) return 'This life has ended.';
  if (s.campaign.act < d.act) return `This ambition begins in Act ${d.act}.`;
  if (p.status === 'lost' || p.stage === 3) return 'This bounded ambition has concluded.';
  if (p.status === 'building') return 'This stage is already funded.';
  const site = p.siteId ? at(s, p.siteId) : d.sites.map(id => at(s, id)).find(x => !civicRights(s, d, x));
  const rights = civicRights(s, d, site); if (rights) return rights;
  if (Object.values(s.lifeWorld.ambitions).some(other => other.id !== d.id && other.status === 'building' && find(LIFE_AMBITIONS, other.id).actorId === d.actorId)) return 'The institution is finishing another ambition stage.';
  const cost = d.stages[p.stage].cost, playerShare = sponsor ? Math.ceil(cost / 2) : 0;
  if (s.campaign.factions[d.actorId].biomass < cost - playerShare) return `The ${actorName(d.actorId)} needs ${cost - playerShare} uncommitted biomass in its own treasury.`;
  if (sponsor) {
    if (!learned(s, 'living_escrow')) return 'Discover A promise with material in it first.';
    if (!owned(s, sponsor, api) || sponsor.id !== site.id) return 'Your matching contribution must come from your own rooted reserve at the institution’s actual worksite.';
    if (!agreementAccess(s, d.actorId) || s.campaign.factions[d.actorId].relation < 0) return 'A continuing civic access agreement and non-hostile relations are required.';
    if (sponsor.biomass < playerShare) return `Your local matching share is ${playerShare} biomass.`;
  }
  return '';
}
function fundAmbition(s, d, p, api, sponsor = null) {
  const reason = ambitionReason(s, d, p, sponsor, api); if (reason) return bad(reason);
  const site = p.siteId ? at(s, p.siteId) : d.sites.map(id => at(s, id)).find(x => !civicRights(s, d, x));
  const stage = d.stages[p.stage], bank = s.campaign.factions[d.actorId], playerPaid = sponsor ? Math.ceil(stage.cost / 2) : 0;
  bank.biomass -= stage.cost - playerPaid; bank.spent += stage.cost - playerPaid;
  if (sponsor) { sponsor.biomass -= playerPaid; s.stats.spent += playerPaid; }
  p.siteId = site.id; p.status = 'building'; p.progress = 0; p.reason = '';
  p.receipts.push({ stage: p.stage, institutionPaid: stage.cost - playerPaid, playerPaid, sourceSiteId: sponsor?.id || null, startedAt: s.elapsed, completedAt: null });
  if (site.discovered || sponsor) note(s, api, `${actorName(d.actorId)} funds ${stage.name} at ${site.name}: ${stage.cost - playerPaid} from its treasury${playerPaid ? ` and ${playerPaid} from your local reserve` : ''}. ${d.rights}`);
  return good();
}

function sourceEligible(s, d, source, api = {}) {
  if (!owned(s, source, api) || !living(source)) return false;
  if (d.category === 'REMEMBER') return !!((source.core || source.organs.heart || source.organs.stellar_heart) && brain(s,source) >= 2);
  if (d.id === 'civic_memory') return !!(d.field.includes(source.id) && source.population > 0 && source.owner && distributedBodyOperatingCount(s,source,'senses') || source.owner && territorialAccess(s,source) && brain(s,source) >= 2);
  if (d.category === 'STUDY') return !!(d.field.includes(source.id) && distributedBodyOperatingCount(s,source,'senses'));
  return brain(s,source) >= 2;
}
function sourceFor(s, d, api = {}) { return s.sites.find(source => sourceEligible(s, d, source, api)) || null; }

function discoveryReason(s, d, site, api = {}, continuing = false) {
  if (!d) return 'Choose an authored discovery.';
  if ((s.campaign?.act || 1) < d.act) return `This discovery needs Act ${d.act}.`;
  if (!owned(s, site, api) || !living(site)) return 'Use a living rooted site under your own command.';
  if (brain(s,site) < 2) return 'Keep a living nerve chamber at this research site.';
  if (d.requires?.some(id => !s.discoveries.includes(id))) return `First recover ${d.requires.filter(id => !s.discoveries.includes(id)).join(', ')}.`;
  if (d.requiresWorld?.some(id => !learned(s, id))) return 'Recover Before Mother had a name first.';
  const sites = commanded(s, api);
  if (d.cognition && sites.reduce((n, x) => n + brain(s,x), 0) < d.cognition) return `Maintain ${d.cognition} cognitive capacity in anatomy under your own command.`;
  if (d.roots && sites.length < d.roots) return `Maintain ${d.roots} distinct living roots under your own command.`;
  if (!continuing && !sourceFor(s, d, api)) return d.source;
  if (!continuing && (learned(s, d.id) || s.lifeWorld.jobs.some(j => j.kind === 'research' && j.target === d.id && j.status === 'building'))) return 'This discovery is already known or being researched.';
  return '';
}
function optionReason(s, kind, d, site, payload = {}, api = {}, continuing = false) {
  if (!d) return 'Choose an authored world action.';
  if(d.harvest&&site&&foodSourceIsolated(s,`site:${site.id}:ecology`))return 'This food source is isolated. Reopen it before this meal.';
  if (!owned(s, site, api) || !living(site)) return 'Use a living rooted site under your own command.';
  if (d.discovery && !learned(s, d.discovery)) return `Discover ${find(LIFE_DISCOVERIES, d.discovery)?.name || d.discovery} first.`;
  if (d.field && !d.field.includes(site.id)) return `This work needs ${d.field.map(id => at(s, id)?.name || id).join(', ')}.`;
  if (d.treaty && (!site.owner || !territorialAccess(s,site))) return 'This local observatory needs an actual civic owner and a continuing access agreement.';
  if (d.ecology && s.campaign.policies.feed === 'consume') return 'A native habitat cannot be installed under destructive feeding policy.';
  if (d.mediation) {
    if (!s.campaign.factions[payload.actorId] || s.campaign.act < 3) return 'Choose a known institution in the wider world.';
    if (!continuing && s.lifeWorld.jobs.some(j => j.target === d.id && j.actorId === payload.actorId && j.status !== 'cancelled' && j.status !== 'lost')) return 'This institution already has your accountable mediation record.';
  }
  if (!continuing && d.repair && site.health >= 1) return 'This rooted body is already healthy.';
  if (d.harvest && site.feedstock < d.harvest) return `At least ${d.harvest} actual local feedstock must remain.`;
  if (kind === 'origin') {
    if (!s.lifeWorld.origin.initialized || s.lifeWorld.origin.id !== d.origin || site.id !== d.origin) return 'This is a different birthplace’s opening choice.';
    if (!continuing && s.lifeWorld.origin.choice) return 'The first choice has already committed material.';
  }
  if (kind === 'callback') {
    if (s.campaign.act < 3 || site.id !== s.lifeWorld.origin.id) return 'Return to your actual birthplace in Act III or later.';
    if (!continuing && s.lifeWorld.origin.callback) return 'Your birthplace already has its later commitment.';
  }
  if (kind === 'young') {
    const y = s.lifeWorld.young;
    if (site.id !== y.siteId) return 'The younger mind lives at the named ocean site; support must be local.';
    if (d.id === 'young_revise') {
      if (!['guided', 'questioning'].includes(y.status) && !continuing) return 'First hear the child question your instruction.';
      if (!y.questioned) return 'The child has not yet asked its question.';
    } else if (!continuing && y.status !== 'offered') return 'First recognize the young mind and hear its question.';
    if (!continuing && s.lifeWorld.jobs.some(j => j.kind === 'young' && j.status === 'building')) return 'Finish the existing endowment before choosing another.';
  }
  if (!continuing && d.effect && kind === 'capability' && s.lifeWorld.assets.some(a => a.kind === d.id && a.siteId === site.id && a.status !== 'destroyed')) return 'This site already has that paid installation.';
  if (!continuing && s.lifeWorld.jobs.some(j => j.kind === kind && j.target === d.id && j.siteId === site.id && j.status === 'building')) return 'This exact paid work is already underway.';
  return '';
}
function startReason(s, kind, d, site, payload, api) {
  if (s.ending) return 'This life has ended.';
  if (s.event) return 'Answer the current moment first.';
  if (s.lifeWorld.jobs.length >= 512) return 'The supported world-work history is full.';
  const reason = kind === 'research' ? discoveryReason(s, d, site, api) : optionReason(s, kind, d, site, payload, api);
  if (reason) return reason;
  if (site.biomass < d.cost) return `This exact local reserve needs ${d.cost} biomass.`;
  return api.projectReason?.(s, d.cost, site, d.attention) || '';
}
function startJob(s, kind, d, site, payload, api) {
  const reason = startReason(s, kind, d, site, payload, api); if (reason) return bad(reason);
  const source = kind === 'research' ? sourceFor(s, d, api) : site;
  site.biomass -= d.cost; s.stats.spent += d.cost;
  const job = { id: `life-world-${++s.lifeWorld.serial}`, kind, target: d.id, siteId: site.id, sourceSiteId: source?.id || site.id,
    actorId: d.mediation ? payload.actorId : null, cost: d.cost, duration: d.duration, attention: d.attention, energy: d.energy,
    progress: 0, status: 'building', startedAt: s.elapsed, endedAt: null, refund: 0, reason: '' };
  s.lifeWorld.jobs.push(job);
  if (kind === 'origin') s.lifeWorld.origin.choice = d.id;
  if (kind === 'callback') s.lifeWorld.origin.callback = d.id;
  note(s, api, `${d.name}: ${d.cost} biomass is committed at ${site.name}${kind === 'research' ? `; the source is ${source.name}` : ''}.`);
  return good();
}
function relation(s, changes = {}) { for (const [id, value] of Object.entries(changes)) if (s.campaign.factions[id]) s.campaign.factions[id].relation = clamp(s.campaign.factions[id].relation + value, -100, 100); }
function finishJob(s, job, api) {
  const d = definition(job), site = at(s, job.siteId);
  if (d.harvest && site.feedstock < d.harvest) { job.reason = `The local organic residue no longer contains ${d.harvest} remaining feedstock.`; job.progress = Math.max(0, job.duration - .25); return; }
  job.progress = job.duration; job.status = 'complete'; job.endedAt = s.elapsed; job.reason = '';
  if (job.kind === 'research') {
    s.lifeWorld.discoveries.push({ id: d.id, jobId: job.id, category: d.category, siteId: job.siteId, sourceSiteId: job.sourceSiteId, cost: job.cost, completedAt: s.elapsed });
    note(s, api, `${d.name} becomes usable knowledge. ${d.description}`);
  } else {
    if (d.effect) {
      if (d.id === 'young_revise') for (const asset of s.lifeWorld.assets.filter(a => a.kind === 'young_guide' && a.status !== 'destroyed')) { asset.status = 'retired'; asset.reason = 'Its paid nursery is retained within the independent sanctuary; the command benefit has ended.'; }
      s.lifeWorld.assets.push({ id: `asset-${job.id}`, kind: d.id, siteId: job.siteId, ownerId: job.kind === 'young' ? 'young' : d.treaty ? site.owner : 'player', sourceJobId: job.id, status: 'active', upkeepPaid: 0, serviceSeconds: 0, reason: '' });
    }
    if (d.repair) site.health = Math.min(1, site.health + d.repair);
    if (d.harvest) { const food=resolveFoodCondition(s,{sourceKey:`site:${site.id}:ecology`,rawKg:d.harvest,massBefore:site.feedstock,baseUsableKg:d.harvest,digestorId:`site:${site.id}`,siteId:site.id},api.foodVulnerabilityApi||api);site.feedstock -= d.harvest; site.biomass += food.usableKg; s.stats.gathered += food.usableKg; s.totalGathered += food.usableKg;s.stats.lost=(s.stats.lost||0)+food.wasteExtraKg; s.exposure = Math.min(100, s.exposure + 6); }
    if (d.mediation) { const bank = s.campaign.factions[job.actorId]; bank.biomass += 30; bank.earned += 30; bank.relation = clamp(bank.relation + 8, -100, 100); s.exposure = Math.min(100, s.exposure + 2); }
    if (d.id === 'origin_divert') s.exposure = Math.min(100, s.exposure + 4);
    relation(s, d.relation);
    if (job.kind === 'young') {
      const y = s.lifeWorld.young; y.choice = d.id; y.answeredAt = s.elapsed; y.status = d.id === 'young_guide' ? 'guided' : d.id === 'young_release' ? 'released' : 'independent';
      note(s, api, d.id === 'young_guide' ? 'The little ocean mind calls you Mother. It repeats the purpose you gave it, with your pauses and your certainty. Its nursery is paid; the question of consent is still ahead.' : 'The little ocean mind calls you Mother, then asks whether it may choose another name for you. Its refuge is real, its endowment is its own, and its future is not your command.');
    } else note(s, api, `${d.name} is complete at ${site.name}. ${d.description}`);
  }
  history(s, job.kind, d.id, `${d.name} at ${site.name}.`);
}

export function lifeWorldWork(s) { return (s.lifeWorld?.jobs || []).filter(j => j.status === 'building'); }
export function lifeWorldProjectReason(s, job, api = {}) {
  if (job.status !== 'building') return 'This paid work has concluded.';
  const d = definition(job), site = at(s, job.siteId);
  if (job.kind === 'research') return discoveryReason(s, d, site, api, true) || (!sourceEligible(s, d, at(s, job.sourceSiteId), api) ? 'Restore the exact recorded source’s commanded living tissue, local apparatus, or civic agreement before continuing this paid discovery.' : '');
  return optionReason(s, job.kind, d, site, job, api, true);
}
function assetReason(s, a, api = {}) {
  const site = at(s, a.siteId), d = assetDefinition(a);
  if (!site?.owned || site.ruined) return 'The supporting living root has been lost.';
  if (!living(site)) return 'The supporting living root needs healthy tissue and maintenance.';
  if (a.ownerId === 'player' && !owned(s, site, api)) return 'This paid installation remains yours; its new regional controller has not granted service.';
  if (d.treaty && (site.owner !== a.ownerId || !territorialAccess(s,site))) return 'Restore the original council’s ownership and access agreement.';
  if ((d.ecology || a.ownerId === 'young') && s.campaign.policies.feed === 'consume') return 'The independent living habitat refuses destructive feeding.';
  if (a.ownerId === 'young' && (daughterAt(s, site) || site.administration === 'rule')) return 'The young mind has not consented to imposed regional command.';
  if (a.kind === 'young_guide' && s.lifeWorld.young.status === 'questioning') return 'The child has stopped supplying its assigned purpose until you answer its question.';
  return '';
}
export function lifeWorldBiomassDemand(s, site) {
  const id = typeof site === 'string' ? site : site?.id;
  return (s.lifeWorld?.assets || []).filter(a => a.siteId === id && !['destroyed','retired'].includes(a.status) && !assetReason(s, a)).reduce((total, a) => total + (assetDefinition(a).upkeep || 0), 0);
}
export function lifeWorldEffects(s, site) {
  const result = EMPTY_EFFECT(), m = s.lifeWorld; site = at(s, site); if (!m || !site) return result;
  if (m.origin.initialized && site.id === m.origin.id && site.owned && !site.ruined) {
    const has = id => m.assets.some(a => a.kind === id && a.siteId === site.id && a.status === 'active' && !assetReason(s, a));
    if (site.id === 'marsh' && !has('origin_sealed')) result.supply += Math.floor(s.elapsed / 45) % 2 === 0 ? 1.25 : -1.25;
    if (site.id === 'quarry' && s.elapsed < 120 && !has('origin_cooling')) result.supply += 1;
    if (site.id === 'reservoir' && !has('origin_divert')) result.supply -= .75;
  }
  for (const a of m.assets) if (a.siteId === site.id && a.status === 'active' && !assetReason(s, a)) accumulate(result, assetDefinition(a).effect);
  for (const d of LIFE_AMBITIONS) { const p = m.ambitions[d.id]; if (p.siteId !== site.id || !p.supplied || p.status === 'lost' || civicRights(s, d, site)) continue; for (const completed of d.stages.slice(0, p.stage)) accumulate(result, completed.effect); }
  return result;
}

export function lifeWorldAction(s, action, payload = {}, api = {}) {
  if (!action.startsWith('life-world-')) return null;
  if (!s.lifeWorld) s.lifeWorld = createLifeWorld(s);
  if (s.ending) return bad('This life has ended.');
  if (s.event) return bad('Answer the current moment first.');
  const site = at(s, payload.siteId || s.selectedSite);
  const kinds = { 'life-world-research': ['research', LIFE_DISCOVERIES], 'life-world-capability': ['capability', LIFE_CAPABILITIES], 'life-world-origin': ['origin', LIFE_ORIGIN_ACTIONS], 'life-world-callback': ['callback', LIFE_CALLBACKS], 'life-world-young': ['young', LIFE_YOUNG_CHOICES] };
  if (kinds[action]) { const [kind, definitions] = kinds[action]; return startJob(s, kind, find(definitions, payload.id), site, payload, api); }
  if (action === 'life-world-cancel') {
    const job = find(s.lifeWorld.jobs, payload.id); if (!job || job.status !== 'building') return bad('Choose live paid world work.');
    if (!owned(s, at(s, job.siteId), api)) return bad('The original funding site is no longer under your command.');
    job.refund = job.cost * (1 - job.progress / job.duration); at(s, job.siteId).biomass += job.refund; s.stats.recovered += job.refund; s.stats.lost += job.cost - job.refund;
    if (job.kind === 'origin') s.lifeWorld.origin.choice = null;
    if (job.kind === 'callback') s.lifeWorld.origin.callback = null;
    job.status = 'cancelled'; job.endedAt = s.elapsed; job.reason = 'The unspent share returns to the original local reserve.';
    return good();
  }
  if (action === 'life-world-sponsor') { const d = find(LIFE_AMBITIONS, payload.id); return d ? fundAmbition(s, d, s.lifeWorld.ambitions[d.id], api, site) : bad('Choose a known civic ambition.'); }
  if (action === 'life-world-contact') {
    const y = s.lifeWorld.young;
    if (!learned(s, 'seed_covenant')) return bad('Recover Before Mother had a name first.');
    if (y.status !== 'unseen') return bad('You have already answered the first greeting.');
    if (s.campaign.act < 5 || !['pelagos'].includes(site?.id) || !owned(s, site, api) || !living(site) || !distributedBodyOperatingCount(s,site,'senses')) return bad('Bring living listening tissue and a rooted body you command to Pelagos.');
    y.status = 'offered'; y.siteId = site.id; y.offeredAt = s.elapsed;
    note(s, api, 'A little mind answers from Pelagos’s warm ocean. It has no word for a being your size. It asks what it must become to deserve being left alive. You recognize the question you once wanted to ask Mother.');
    history(s, 'young', 'first_greeting', 'The younger ocean mind asked what it must become to deserve being left alive.');
    return good();
  }
  return bad('Unknown living-world instruction.');
}

export function lifeWorldTick(s, f = {}, dt, api = {}) {
  if (!s.lifeWorld || s.ending || !Number.isFinite(dt) || dt <= 0) return;
  const m = s.lifeWorld;
  const openingEligible = new Set(m.assets.filter(a => !['destroyed','retired'].includes(a.status) && !assetReason(s, a, api)).map(a => a.id));
  const openingDemand = new Map();
  for (const a of m.assets.filter(a => openingEligible.has(a.id))) openingDemand.set(a.siteId, (openingDemand.get(a.siteId) || 0) + (assetDefinition(a).upkeep || 0));
  for (const job of lifeWorldWork(s)) {
    const site = at(s, job.siteId);
    if (!site?.owned || site.ruined) { job.status = 'lost'; job.endedAt = s.elapsed; job.reason = 'The paid supporting root was lost.'; s.stats.lost += job.cost; continue; }
    const reason = lifeWorldProjectReason(s, job, api), rate = f.lifeWorldRates?.[job.id];
    job.reason = reason || rate?.reason || (!rate ? 'Waiting for allocated local energy and attention.' : '');
    if (!reason && rate) { job.progress = Math.min(job.duration, job.progress + clamp(Number.isFinite(rate.rate) ? rate.rate : 0) * dt*(definition(job).harvest?foodTreatmentWorkFactor(s,`site:${site.id}`):1)); if (job.progress >= job.duration) finishJob(s, job, api); }
  }
  for (const a of m.assets) {
    if (a.status === 'destroyed') continue;
    const site = at(s, a.siteId), d = assetDefinition(a);
    if (!site?.owned || site.ruined) { a.status = 'destroyed'; a.reason = 'The supporting root was lost; its committed capital cannot be refunded.'; const job = find(m.jobs, a.sourceJobId); s.stats.lost += job.cost; continue; }
    if (a.status === 'retired') continue;
    const due = (d.upkeep || 0) * dt, rates = f.siteRates?.[site.id], prepaid = Number.isFinite(rates?.lifeWorldUpkeep);
    // Engine allocations describe the opening assets. A just-completed organ
    // starts its maintenance next cycle instead of stealing prepaid support.
    const bornNow = find(m.jobs, a.sourceJobId)?.endedAt === s.elapsed && a.serviceSeconds === 0 && a.upkeepPaid === 0;
    if (prepaid && bornNow && !openingEligible.has(a.id)) continue;
    const allocation = prepaid && openingEligible.has(a.id) ? due * clamp(rates.lifeWorldUpkeep / (openingDemand.get(site.id) || 1)) : 0;
    if (prepaid) a.upkeepPaid += allocation;
    const reason = assetReason(s, a, api) || (!(d.effect?.supply > 0) && (rates?.maintenanceFactor ?? 1) < .999 ? 'Restore the supporting body’s local maintenance power.' : '');
    const ready = !reason && (prepaid ? allocation + 1e-8 >= due : site.biomass + 1e-8 >= due);
    if (ready) { if (!prepaid) { site.biomass = Math.max(0, site.biomass - due); s.stats.spent += due; a.upkeepPaid += due; } a.serviceSeconds += dt; a.status = 'active'; a.reason = ''; }
    else { a.status = 'suspended'; a.reason = reason || 'Restore the actual local biomass reserve for maintained service.'; }
  }
  for (const d of LIFE_AMBITIONS) {
    const p = m.ambitions[d.id], bank = s.campaign.factions[d.actorId];
    if (p.status === 'lost') continue;
    const site = at(s, p.siteId), rights = p.siteId ? civicRights(s, d, site) : '';
    if (p.siteId && (site?.owner !== d.actorId || site?.ruined || site?.administration === 'rule')) {
      p.status = 'lost'; p.supplied = false; p.reason = 'The institution lost its named worksite; these paid assets are lost, not transferred to a conqueror.';
      bank.lost += p.receipts.reduce((n, r) => n + r.institutionPaid, 0); s.stats.lost += p.receipts.reduce((n, r) => n + r.playerPaid, 0);
      if (site?.discovered) note(s, api, `${d.name}: ${p.reason}`, 'warning'); continue;
    }
    const due = d.upkeep * p.stage * dt;
    p.supplied = p.stage > 0 && !rights && bank.biomass + 1e-8 >= due;
    if (p.supplied) { bank.biomass = Math.max(0, bank.biomass - due); bank.spent += due; p.upkeepPaid += due; p.serviceSeconds += dt; }
    else if (p.stage) p.reason = rights || 'The institution’s own treasury cannot maintain the completed installations.';
    if (p.status === 'building') {
      if (rights) { p.reason = rights; continue; }
      const stage = d.stages[p.stage]; p.progress = Math.min(stage.duration, p.progress + dt); p.reason = '';
      if (p.progress >= stage.duration) {
        p.receipts[p.stage].completedAt = s.elapsed; p.stage++; p.progress = 0; p.status = p.stage === 3 ? 'active' : 'waiting'; p.cooldown = 45;
        history(s, 'ambition', d.id, `${actorName(d.actorId)} completed ${stage.name} at ${site.name}.`);
        if (d.id === 'distributed_sky') for (const id of site.neighbors || []) { const neighbor = at(s, id); if (neighbor?.owned && (['collector','solar','nursery'].some(id => distributedBodyOperatingCount(s,neighbor,id)>0)) && !bank.knownSites.includes(id)) bank.knownSites.push(id); }
        if (site.discovered) note(s, api, `${actorName(d.actorId)} completes ${stage.name} at ${site.name}. ${stage.consequence}`);
      }
    } else if (p.stage < 3) {
      p.cooldown = Math.max(0, p.cooldown - dt);
      if (!p.cooldown) { p.reason = ambitionReason(s, d, p, null, api); if (!p.reason) fundAmbition(s, d, p, api); }
    }
  }
  const y = m.young;
  if (y.status === 'guided') {
    const nursery = m.assets.find(a => a.kind === 'young_guide' && a.status === 'active' && a.serviceSeconds > 0);
    if (nursery) y.lessonSeconds += dt;
    if (y.lessonSeconds >= 180) { y.lessonSeconds = 180; y.questioned = true; y.status = 'questioning'; note(s, api, 'The child asks: “If I had wanted something else, would you still have kept me?” Its assigned nursery stops supplying your purpose. You are now the Mother whose answer changes someone else’s future.'); history(s, 'young', 'refusal', 'The child withheld its assigned service and asked whether it could have chosen another life.'); }
  }
}

/** Optional cross-lane evidence. Missing story/body/politics modules are harmless. */
export function lifeWorldEvidence(s) { return { origin: s.lifeWorld?.origin || null, discoveries: (s.lifeWorld?.discoveries || []).map(x => x.id), independentAmbitions: Object.values(s.lifeWorld?.ambitions || {}).filter(x => x.stage === 3 && x.status !== 'lost').map(x => x.id), young: s.lifeWorld?.young || null }; }

export function lifeWorldView(s, api = {}, f = {}) {
  const m = s.lifeWorld || createLifeWorld(s), selected = at(s, s.selectedSite), birth = at(s, m.origin.id);
  const option = (kind, d, site, payload = {}) => ({ ...d, siteId: site?.id || null, siteName: site?.name || '', ...payload, disabledReason: s.lifeWorld ? startReason(s, kind, d, site, payload, api) : 'Start a new world record first.' });
  return { origin: { ...m.origin, ...LIFE_ORIGINS[m.origin.id], siteName: birth?.name, currentSupply: s.lifeWorld ? lifeWorldEffects(s, birth).supply : 0,
      options: LIFE_ORIGIN_ACTIONS.filter(d => d.origin === m.origin.id).map(d => option('origin', d, birth)), callbacks: LIFE_CALLBACKS.map(d => option('callback', d, birth)),
      memory: m.origin.id === 'marsh' ? 'A salt-water tide was your first clock. The coast’s councils now ask whether that small sea can remain inside your larger body.' : m.origin.id === 'quarry' ? 'A shift-ending siren once took your heat away. The people who worked the cooling line ask whether they are guests in the machinery you have become.' : m.origin.id === 'reservoir' ? `The farmers remember ${m.origin.choice === 'origin_divert' ? 'the day their pressure fell' : m.origin.choice === 'origin_return' ? 'the water you returned' : 'the unanswered presence beneath their pumps'}. Their grandchildren ask what place Northwater has in your future.` : 'Your oldest chamber is small enough to close a wall around. It is also the place where every later promise began.' },
    discoveries: LIFE_DISCOVERIES.map(d => ({ ...option('research', d, selected), learned: learned(s, d.id), record: find(m.discoveries, d.id) || null })),
    capabilities: LIFE_CAPABILITIES.flatMap(d => d.mediation ? BLOCS.map(b => option('capability', d, selected, { actorId: b.id, actorName: b.name })) : [option('capability', d, selected)]),
    ambitions: LIFE_AMBITIONS.map(d => { const p = m.ambitions[d.id], sponsor = p.siteId ? at(s, p.siteId) : d.sites.map(id => at(s, id)).find(x => !civicRights(s, d, x)); return { ...d, ...p, actorName: actorName(d.actorId), siteName: at(s, p.siteId)?.name || sponsor?.name || 'No lawful worksite', nextStage: d.stages[p.stage] || null, sponsorSiteId: sponsor?.id || null, sponsorReason: s.lifeWorld ? ambitionReason(s, d, p, sponsor, api) : 'No world record', observed: !!at(s, p.siteId || sponsor?.id)?.discovered, stages: d.stages.map((stage, i) => ({ ...stage, complete: i < p.stage, receipt: p.receipts[i] || null })) }; }),
    jobs: m.jobs.filter(j => j.status === 'building').map(j => ({ ...j, name: definition(j).name, siteName: at(s, j.siteId)?.name, reason: lifeWorldProjectReason(s, j, api) || f.lifeWorldRates?.[j.id]?.reason || j.reason })),
    assets: m.assets.map(a => ({ ...a, name: assetDefinition(a).name, description: assetDefinition(a).description, siteName: at(s, a.siteId)?.name, reason: ['destroyed', 'retired'].includes(a.status) ? a.reason : assetReason(s, a, api) || a.reason })),
    young: { ...m.young, siteName: at(s, m.young.siteId)?.name || 'Pelagos', contactReason: !learned(s, 'seed_covenant') ? 'Recover Before Mother had a name first.' : m.young.status !== 'unseen' ? 'The first greeting has already been heard.' : selected?.id !== 'pelagos' || !owned(s, selected, api) || !distributedBodyOperatingCount(s,selected,'senses') ? 'Select a living, commanded root with listening tissue at Pelagos.' : '', options: LIFE_YOUNG_CHOICES.map(d => option('young', d, at(s, m.young.siteId))) }, history: [...m.history] };
}

/** Native schema-18 records are strict receipts, never executable definitions.
 * Older saves get an empty record without replaying origin gifts or discoveries. */
export function restoreLifeWorld(raw, s, legacy = false) {
  if (legacy) return createLifeWorld(s);
  const fail = () => { throw new Error('The living-world record is malformed.'); };
  const plain = x => !!x && typeof x === 'object' && !Array.isArray(x) && [Object.prototype, null].includes(Object.getPrototypeOf(x));
  const shape = (x, keys) => { if (!plain(x) || Object.keys(x).length !== keys.length || keys.some(k => !Object.hasOwn(x, k))) fail(); };
  const num = (x, lo = 0, hi = 1e12) => { if (typeof x !== 'number' || !Number.isFinite(x) || x < lo || x > hi) fail(); return x; };
  const integer = (x, lo = 0, hi = 1e12) => { num(x, lo, hi); if (!Number.isSafeInteger(x)) fail(); return x; };
  const string = (x, max = 1000) => { if (typeof x !== 'string' || x.length > max) fail(); return x; };
  const choice = (x, xs) => { if (!xs.includes(x)) fail(); return x; };
  const boolean = x => { if (typeof x !== 'boolean') fail(); return x; };
  const time = (x, nullable = false) => x === null && nullable ? x : num(x, 0, s.elapsed);
  const site = (x, nullable = false) => { if (x === null && nullable) return x; if (!at(s, x)) fail(); return x; };
  const list = (x, max) => { if (!Array.isArray(x) || x.length > max) fail(); return x; };
  const unique = (xs, key = 'id') => { if (new Set(xs.map(x => x[key])).size !== xs.length) fail(); };
  shape(raw, ['version','serial','origin','ambitions','discoveries','jobs','assets','young','history']);
  if (raw.version !== 1) fail(); integer(raw.serial, 0, 1e9);
  shape(raw.origin, ['id','initialized','choice','callback']); choice(raw.origin.id, Object.keys(LIFE_ORIGINS));
  if (s.origins?.id !== raw.origin.id) fail(); boolean(raw.origin.initialized);
  choice(raw.origin.choice, [null, ...LIFE_ORIGIN_ACTIONS.filter(d => d.origin === raw.origin.id).map(d => d.id)]);
  choice(raw.origin.callback, [null, ...LIFE_CALLBACKS.map(d => d.id)]);
  if (!raw.origin.initialized && raw.origin.choice !== null) fail();
  shape(raw.ambitions, LIFE_AMBITIONS.map(d => d.id));
  for (const d of LIFE_AMBITIONS) {
    const p = raw.ambitions[d.id]; shape(p, ['id','siteId','stage','status','progress','receipts','cooldown','upkeepPaid','serviceSeconds','supplied','reason']);
    if (p.id !== d.id) fail(); site(p.siteId, true); if (p.siteId && !d.sites.includes(p.siteId)) fail(); integer(p.stage, 0, 3);
    choice(p.status, ['waiting','building','active','lost']); boolean(p.supplied); string(p.reason); num(p.cooldown, 0, 120); num(p.upkeepPaid); num(p.serviceSeconds, 0, s.elapsed);
    if (p.status === 'active' && p.stage !== 3 || p.stage === 3 && !['active','lost'].includes(p.status) || p.status === 'building' && p.stage >= 3 || p.supplied && (!p.stage || p.status === 'lost')) fail();
    num(p.progress, 0, p.stage === 3 ? 0 : d.stages[p.stage].duration);
    const receipts = list(p.receipts, 3); if (receipts.length < p.stage || receipts.length > p.stage + (p.status === 'building' || p.status === 'lost' ? 1 : 0)) fail();
    if (p.status === 'building' && receipts.length !== p.stage + 1 || receipts.length && !p.siteId || !receipts.length && p.siteId !== null) fail();
    let previous = 0;
    for (let i = 0; i < receipts.length; i++) {
      const r = receipts[i]; shape(r, ['stage','institutionPaid','playerPaid','sourceSiteId','startedAt','completedAt']);
      if (r.stage !== i) fail(); const cost = d.stages[i].cost; choice(r.playerPaid, [0, Math.ceil(cost / 2)]);
      if (r.institutionPaid !== cost - r.playerPaid) fail();
      if (r.playerPaid ? r.sourceSiteId !== p.siteId : r.sourceSiteId !== null) fail();
      time(r.startedAt); time(r.completedAt, true);
      if (r.startedAt < previous || i < p.stage && (r.completedAt === null || r.completedAt < r.startedAt) || i >= p.stage && r.completedAt !== null) fail();
      previous = r.completedAt ?? r.startedAt;
    }
  }
  const jobs = list(raw.jobs, 512); unique(jobs);
  for (const j of jobs) {
    shape(j, ['id','kind','target','siteId','sourceSiteId','actorId','cost','duration','attention','energy','progress','status','startedAt','endedAt','refund','reason']);
    if (typeof j.id !== 'string' || !/^life-world-[1-9]\d*$/.test(j.id) || Number(j.id.slice(11)) > raw.serial) fail();
    const d = definition(j); if (!d) fail(); site(j.siteId); site(j.sourceSiteId);
    for (const key of ['cost','duration','attention','energy']) if (j[key] !== d[key]) fail();
    if (d.mediation ? !BLOCS.some(b => b.id === j.actorId) : j.actorId !== null) fail();
    choice(j.status, ['building','complete','cancelled','lost']); num(j.progress, 0, j.duration); num(j.refund, 0, j.cost); string(j.reason); time(j.startedAt); time(j.endedAt, true);
    if (j.status === 'building' ? j.endedAt !== null || j.progress >= j.duration : j.endedAt === null || j.endedAt < j.startedAt) fail();
    if (j.status === 'complete' && j.progress !== j.duration) fail();
    if (j.status === 'cancelled' ? Math.abs(j.refund - j.cost * (1 - j.progress / j.duration)) > 1e-7 : j.refund !== 0) fail();
    if (j.kind === 'origin' && (d.origin !== raw.origin.id || j.siteId !== raw.origin.id || j.status !== 'cancelled' && raw.origin.choice !== d.id)) fail();
    if (j.kind === 'callback' && (j.siteId !== raw.origin.id || j.status !== 'cancelled' && raw.origin.callback !== d.id)) fail();
    if (j.kind === 'young' && j.siteId !== raw.young?.siteId) fail();
    if (j.kind === 'research' && d.category === 'STUDY' && d.id !== 'civic_memory' && !d.field.includes(j.sourceSiteId)) fail();
    if (j.kind !== 'research' && j.sourceSiteId !== j.siteId) fail();
  }
  for (const [kind, selected] of [['origin', raw.origin.choice], ['callback', raw.origin.callback]]) { const commitments = jobs.filter(j => j.kind === kind && j.status !== 'cancelled'); if (commitments.length !== (selected ? 1 : 0) || selected && commitments[0].target !== selected) fail(); }
  const discoveries = list(raw.discoveries, LIFE_DISCOVERIES.length); unique(discoveries);
  for (const r of discoveries) {
    shape(r, ['id','jobId','category','siteId','sourceSiteId','cost','completedAt']); const d = find(LIFE_DISCOVERIES, r.id), j = find(jobs, r.jobId);
    if (!d || !j || j.kind !== 'research' || j.status !== 'complete' || j.target !== r.id || d.category !== r.category || r.siteId !== j.siteId || r.sourceSiteId !== j.sourceSiteId || r.cost !== j.cost || r.completedAt !== j.endedAt) fail();
  }
  for (const j of jobs) { const d = definition(j);
    for (const id of [...(d.requiresWorld || []), ...(d.discovery ? [d.discovery] : [])]) if (!discoveries.some(r => r.id === id && r.completedAt <= j.startedAt)) fail();
    if (d.requires?.some(id => !s.discoveries.includes(id))) fail();
    if (d.field && j.kind !== 'research' && !d.field.includes(j.siteId)) fail();
  }
  for (const j of jobs.filter(j => j.kind === 'research' && j.status === 'complete')) if (!discoveries.some(r => r.jobId === j.id)) fail();
  if (new Set(jobs.filter(j => j.kind === 'research' && ['building','complete'].includes(j.status)).map(j => j.target)).size !== jobs.filter(j => j.kind === 'research' && ['building','complete'].includes(j.status)).length) fail();
  const assets = list(raw.assets, 512); unique(assets);
  for (const a of assets) {
    shape(a, ['id','kind','siteId','ownerId','sourceJobId','status','upkeepPaid','serviceSeconds','reason']);
    const d = assetDefinition(a), j = find(jobs, a.sourceJobId);
    if (!d?.effect || !j || j.status !== 'complete' || j.target !== a.kind || j.siteId !== a.siteId || a.id !== `asset-${j.id}`) fail();
    if (j.kind === 'young' ? a.ownerId !== 'young' : d.treaty ? !BLOCS.some(b => b.id === a.ownerId) : a.ownerId !== 'player') fail();
    choice(a.status, ['active','suspended','destroyed','retired']); num(a.upkeepPaid); num(a.serviceSeconds, 0, s.elapsed); string(a.reason);
    if (a.status === 'retired' && (a.kind !== 'young_guide' || !assets.some(x => x.kind === 'young_revise'))) fail();
  }
  for (const j of jobs.filter(j => j.status === 'complete' && definition(j).effect)) if (!assets.some(a => a.sourceJobId === j.id)) fail();
  shape(raw.young, ['status','siteId','offeredAt','choice','answeredAt','lessonSeconds','questioned']);
  const y = raw.young; choice(y.status, ['unseen','offered','guided','questioning','released','independent']); choice(y.siteId, [null,'pelagos']); time(y.offeredAt, true); time(y.answeredAt, true); num(y.lessonSeconds, 0, 180); boolean(y.questioned); choice(y.choice, [null, ...LIFE_YOUNG_CHOICES.map(d => d.id)]);
  if (y.status === 'unseen') { if (y.siteId !== null || y.offeredAt !== null || y.choice !== null || y.answeredAt !== null || y.lessonSeconds || y.questioned) fail(); }
  else {
    if (y.siteId !== 'pelagos' || y.offeredAt === null || !discoveries.some(r => r.id === 'seed_covenant')) fail();
    if (y.status === 'offered' ? y.choice !== null || y.answeredAt !== null : y.choice === null || y.answeredAt === null || y.answeredAt < y.offeredAt) fail();
    if (y.choice && !jobs.some(j => j.target === y.choice && j.status === 'complete' && j.endedAt === y.answeredAt)) fail();
    if (y.status === 'guided' && y.choice !== 'young_guide' || y.status === 'questioning' && (!y.questioned || y.choice !== 'young_guide' || y.lessonSeconds !== 180) || y.status === 'released' && y.choice !== 'young_release' || y.status === 'independent' && !['young_sanctuary','young_revise'].includes(y.choice)) fail();
    if (y.questioned && y.lessonSeconds !== 180) fail();
  }
  for (const h of list(raw.history, 80)) { shape(h, ['kind','id','text','at']); choice(h.kind, ['research','capability','origin','callback','young','ambition']); string(h.id, 100); string(h.text); time(h.at); }
  return structuredClone(raw);
}
