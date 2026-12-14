import {distributedBodyOperatingCount} from './distributed-body.js';
import { territorialAccess, daughterAt, agreementAccess, landUseReason } from './governance.js';
import { groupsAvailable, reserveForceGroups, reservedForceStatus, releaseForceGroups } from './forces.js';
import { mobilityView } from './mobility.js';
import { LIFE_DISCOVERIES } from './life-world-content.js';
import { EXPLORATION_APPROACHES as APPROACHES, EXPLORATION_MYSTERIES as MYSTERIES, APPETITE_DILEMMAS as DILEMMAS } from './experience-world-content.js';

const at = (s, id) => s.sites.find(x => x.id === (typeof id === 'string' ? id : id?.id));
const find = (xs, id) => xs.find(x => x.id === id);
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const bad = message => ({ ok: false, message });
const good = (message = '') => ({ ok: true, message });
const note = (s, api, message) => api.note?.(s, message, 'story');
const known = (s, id) => !!s.lifeWorld?.discoveries.some(x => x.id === id);
const damage = (s, id) => { const x = s.mobility?.stripped?.[id]; return (x?.consumed || 0) + (x?.lostStock || 0); };
const consumed = (s, id) => s.mobility?.stripped?.[id]?.consumed || 0;
const institutionAlive = (s, id) => !!s.campaign.factions[id] && s.sites.some(x => x.owner === id && x.industry > 0 && !x.ruined && (x.act || 1) <= s.campaign.act);
const actorName = id => ({ cities: 'Free Cities', combine: 'Combine', renewal: 'Renewal', directorate: 'Directorate' }[id] || id);
const variantIndex = (s, id) => (Math.max(0, ['hollow', 'marsh', 'quarry', 'reservoir'].indexOf(s.origins?.id)) + MYSTERIES.findIndex(d => d.id === id)) % 2;
const record = (s, id) => find(s.experienceWorld.mysteries, id);
const dilemmaRecord = (s, id) => find(s.experienceWorld.dilemmas, id);
const surveys = (s, id) => s.experienceWorld.jobs.filter(j => j.kind === 'survey' && j.target === id && j.status === 'complete');
const variantFor = (s, d) => d.variants[record(s, d.id).variant];
const commandReason = (s, site, api = {}) => !site?.discovered ? 'Discover the actual source first.' : !site.owned || site.ruined ? 'Establish a living root at this exact source.' : daughterAt(s, site) || site.owner === 'sibling' ? 'This source is controlled by another mind; its reserves and bodies are not yours.' : api.authorityReason?.(s, site) || (site.owner && s.campaign.factions[site.owner] && site.administration !== 'rule' && !territorialAccess(s,site) ? 'Restore the local institution’s access agreement.' : '') || ((site.health ?? 1) <= 0 || (site.brownout || 0) > 60 ? 'Restore the source’s living tissue and maintenance.' : '');
const endReason = s => s.ending ? 'This life has ended.' : s.event ? 'Answer the current moment first.' : '';
const learnedName = id => find(LIFE_DISCOVERIES, id)?.name || id;
const ongoing = (s, kind, target) => s.experienceWorld.jobs.some(j => j.kind === kind && j.target === target && j.status === 'building');
const surveyGroup = (s, d, approach) => groupsAvailable(s, 'player', approach === 'scout' ? 'scout' : 'envoy', d.siteId).find(g => g.readiness >= .35);

export function createExperienceWorld(s) {
  return { version: 1, serial: 0,
    mysteries: MYSTERIES.map(d => ({ id: d.id, variant: variantIndex(s, d.id) })),
    dilemmas: DILEMMAS.map(d => ({ id: d.id, consume: null })), jobs: [], assets: [] };
}
function jobDefinition(s, j) {
  if (j.kind === 'survey') return find(APPROACHES, j.option);
  if (j.kind === 'preserve') return find(DILEMMAS, j.target);
  const d = find(MYSTERIES, j.target); return d && variantFor(s, d)[j.option];
}
function quote(s, kind, d, optionId) {
  const def = kind === 'survey' ? find(APPROACHES, optionId) : kind === 'preserve' ? d : variantFor(s, d)[optionId];
  if (!def) return null;
  const discount = kind === 'install' && surveys(s, d.id).some(j => j.option === 'scout') ? 20 : 0;
  const cost = def.cost - discount, actorPaid = kind === 'survey' ? def.actorPaid : kind === 'install' && optionId === 'shared' ? Math.floor(cost / 4) : 0;
  return { cost, duration: def.duration, energy: def.energy, attention: def.attention, actorPaid, discount };
}
function surveyReason(s, d, approach, api = {}, continuing = false) {
  if (!d || !find(APPROACHES, approach)) return 'Choose a known mystery and investigation approach.';
  const site = at(s, d.siteId), base = commandReason(s, site, api); if (base) return base;
  if ((s.campaign?.act || 1) < d.act) return `This source becomes reachable in Act ${d.act}.`;
  if (!distributedBodyOperatingCount(s,site,'senses')) return 'Grow listening tissue at the actual source.';
  if (!continuing && (ongoing(s, 'survey', d.id) || surveys(s, d.id).some(j => j.option === approach))) return 'This approach is already completed, or another investigation is underway here.';
  if (approach === 'observe' && !(distributedBodyOperatingCount(s,site,'cortex') || distributedBodyOperatingCount(s,site,'deepcortex') || distributedBodyOperatingCount(s,site,'relay'))) return 'A local nerve chamber must keep the observed cycle in memory.';
  if (approach === 'negotiate') {
    if (!s.discoveries.includes('language')) return 'Learn to understand the visitors first.';
    if (!institutionAlive(s, d.actorId) || !agreementAccess(s, d.actorId) || s.campaign.factions[d.actorId].relation < 0) return `Keep ${actorName(d.actorId)}’s active access agreement and non-hostile relations for a joint survey.`;
  }
  if (!continuing && approach !== 'observe' && !surveyGroup(s, d, approach)) return `Bring a free, ready ${approach === 'scout' ? 'Farwalker' : 'envoy'} to this exact source.`;
  return '';
}
function installReason(s, d, optionId, api = {}, continuing = false) {
  if (!d || !['solo', 'shared'].includes(optionId)) return 'Choose a known interpretation and response.';
  const site = at(s, d.siteId), base = commandReason(s, site, api); if (base) return base;
  const evidence = surveys(s, d.id), option = variantFor(s, d)[optionId];
  if (!evidence.length) return 'Pay for an investigation before committing to an interpretation.';
  if (!known(s, option.knowledge)) return `Recover ${learnedName(option.knowledge)} through its existing paid discovery first.`;
  if (optionId === 'shared' && !evidence.some(j => j.option === 'negotiate')) return 'Only the joint survey opens this consenting shared alternative.';
  if (optionId === 'shared' && (!institutionAlive(s, d.actorId) || !agreementAccess(s, d.actorId) || s.campaign.factions[d.actorId].relation < 0 || s.campaign.policies.feed === 'consume')) return 'The named partner needs active access, non-hostile relations and non-destructive feeding.';
  if (!continuing && s.experienceWorld.jobs.some(j => j.kind === 'install' && j.target === d.id && ['building', 'complete', 'lost'].includes(j.status))) return 'This source has already committed its one permanent response.';
  return landUseReason(s, site, 'infrastructure');
}
function preserveReason(s, d, api = {}, continuing = false) {
  if (!d) return 'Choose a known appetite dilemma.';
  const site = at(s, d.siteId), base = commandReason(s, site, api); if (base) return base;
  if (s.campaign.act < d.act) return `This choice opens in Act ${d.act}.`;
  const meal = dilemmaRecord(s, d.id).consume;
  if (meal && (meal.status !== 'interrupted' || meal.processed > 0)) return 'Finish or cancel the finite meal first; actually processed ground cannot be preserved afterward.';
  if (damage(s, d.siteId) > 0) return 'Previous stripping has destroyed this unique ground; regrowth cannot recreate its old structure.';
  if (site.feedstock + 1e-8 < d.stock) return `Keep ${d.stock} actual remaining feedstock for this living source.`;
  if (s.mobility.jobs.some(j => j.kind === 'strip' && j.siteId === d.siteId)) return 'The finite source is already reserved by a stripping operation.';
  if (s.campaign.policies.feed === 'consume') return 'Choose non-destructive feeding before preserving this living source.';
  if (!known(s, d.knowledge)) return `First recover ${learnedName(d.knowledge)} through its existing paid discovery.`;
  if (!continuing && s.experienceWorld.jobs.some(j => j.kind === 'preserve' && j.target === d.id && ['building', 'complete', 'lost'].includes(j.status))) return 'This unique source already has its one paid preservation commitment.';
  return landUseReason(s, site, 'infrastructure');
}
function startReason(s, kind, d, optionId, api) {
  if (endReason(s)) return endReason(s);
  if (s.experienceWorld.jobs.length >= 128) return 'The bounded investigation record is full.';
  const reason = kind === 'survey' ? surveyReason(s, d, optionId, api) : kind === 'install' ? installReason(s, d, optionId, api) : preserveReason(s, d, api);
  if (reason) return reason;
  const q = quote(s, kind, d, optionId), site = at(s, d.siteId);
  return site.biomass + 1e-8 < q.cost ? `Keep ${q.cost} biomass in this exact local reserve.` : api.projectReason?.(s, q.cost, site, q.attention) || '';
}
function startJob(s, kind, d, optionId, api) {
  const reason = startReason(s, kind, d, optionId, api); if (reason) return bad(reason);
  const m = s.experienceWorld, q = quote(s, kind, d, optionId), site = at(s, d.siteId), id = `life-explore-${m.serial + 1}`;
  const group = kind === 'survey' && optionId !== 'observe' ? surveyGroup(s, d, optionId) : null;
  let reservationId = null;
  if (group) { const reserved = reserveForceGroups(s, { kind: 'exploration', jobId: id, siteId: site.id, groupIds: [group.id] }); if (!reserved.ok) return reserved; reservationId = reserved.reservationId; }
  const j = { id, kind, target: d.id, option: optionId, siteId: site.id, ownerAtStart: site.owner || null, actorId: q.actorPaid ? d.actorId : null, ...q,
    groupId: group?.id || null, reservationId, progress: 0, status: 'building', startedAt: s.elapsed, endedAt: null, refund: 0, groundDamage: damage(s, site.id), reason: '' };
  site.biomass -= q.cost; s.stats.spent += q.cost;
  if (q.actorPaid) { const bank = s.campaign.factions[d.actorId]; bank.biomass += q.actorPaid; bank.earned += q.actorPaid; }
  m.serial++; m.jobs.push(j);
  if (kind === 'survey' && optionId === 'scout') s.exposure = Math.min(100, s.exposure + 3);
  note(s, api, `${kind === 'survey' ? find(APPROACHES, optionId).name : jobDefinition(s, j).name}: ${q.cost} biomass committed at ${site.name}${q.actorPaid ? `, including ${q.actorPaid} transferred to ${actorName(d.actorId)}` : ''}.`);
  return good();
}
export function experienceWorldWork(s) { return (s.experienceWorld?.jobs || []).filter(j => j.status === 'building'); }
export function experienceWorldProjectReason(s, j, api = {}) {
  if (j.status !== 'building') return 'This paid work has concluded.';
  const site = at(s, j.siteId);
  if ((site?.owner || null) !== j.ownerAtStart) return 'The source’s original territorial authority has changed.';
  if (j.kind !== 'survey' && damage(s, j.siteId) > j.groundDamage + 1e-8) return 'Actual stripping destroyed the unique source behind this commitment.';
  const d = find(j.kind === 'preserve' ? DILEMMAS : MYSTERIES, j.target);
  const base = j.kind === 'survey' ? surveyReason(s, d, j.option, api, true) : j.kind === 'install' ? installReason(s, d, j.option, api, true) : preserveReason(s, d, api, true);
  if (base) return base;
  if (j.reservationId) { const r = reservedForceStatus(s, j.reservationId); if (!r.ok || !r.ready || !r.groups.some(g => g.id === j.groupId && g.readiness >= .35)) return r.reason || 'The exact committed body must remain ready at the source.'; }
  return '';
}
function release(s, j) { if (j.reservationId) releaseForceGroups(s, j.reservationId); }
function loseJob(s, j, reason) { release(s, j); j.status = 'lost'; j.endedAt = s.elapsed; j.reason = reason; s.stats.lost += j.cost - j.actorPaid; }
function finishJob(s, j, api) {
  release(s, j); j.progress = j.duration; j.status = 'complete'; j.endedAt = s.elapsed; j.reason = '';
  if (j.kind === 'survey') { const d = find(MYSTERIES, j.target), v = variantFor(s, d); note(s, api, `${d.name}: ${v.clues[j.option]} A physical reading is established; useful anatomy still needs existing knowledge and a separate paid commitment.`); }
  else {
    s.experienceWorld.assets.push({ id: `asset-${j.id}`, jobId: j.id, status: 'active', upkeepPaid: 0, serviceSeconds: 0, reason: '' });
    if (j.kind === 'install') {
      if (j.option === 'solo') s.exposure = Math.min(100, s.exposure + 4);
      else { const bank = s.campaign.factions[j.actorId]; bank.relation = clamp(bank.relation + 8, -100, 100); }
    }
    note(s, api, `${jobDefinition(s, j).name} is complete at ${at(s, j.siteId).name}. ${jobDefinition(s, j).description || jobDefinition(s, j).preserve}`);
  }
}
function assetReason(s, a, api = {}) {
  const j = find(s.experienceWorld.jobs, a.jobId), d = jobDefinition(s, j), site = at(s, j.siteId);
  if (a.status === 'lost') return a.reason || 'This installation has been lost.';
  if (damage(s, site.id) > j.groundDamage + 1e-8) return 'Actual stripping destroyed the unique source. Regeneration cannot replace this installation.';
  if (s.mobility.jobs.some(x => x.kind === 'strip' && x.siteId === site.id)) return 'A stripping operation has reserved this source; its preserved service is suspended.';
  const command = commandReason(s, site, api); if (command) return command;
  if ((site.owner || null) !== j.ownerAtStart) return 'The source’s original territorial authority has changed.';
  if (j.kind === 'preserve' && site.feedstock + 1e-8 < d.stock) return 'The real living source has fallen below its required remaining feedstock.';
  if ((j.kind === 'preserve' || j.option === 'shared') && s.campaign.policies.feed === 'consume') return 'This living service is suspended under destructive feeding.';
  if (j.option === 'shared' && (!institutionAlive(s, j.actorId) || !agreementAccess(s, j.actorId) || s.campaign.factions[j.actorId].relation < 0)) return 'Restore the named partner’s access agreement and non-hostile relations.';
  return '';
}
export function experienceWorldEffects(s, site) {
  const result = { supply: 0, regen: 0, defense: 0 }; site = at(s, site); if (!s.experienceWorld || !site) return result;
  for (const a of s.experienceWorld.assets) { const j = find(s.experienceWorld.jobs, a.jobId); if (j.siteId !== site.id || a.status !== 'active' || assetReason(s, a)) continue; const effect = jobDefinition(s, j).effect; for (const key of Object.keys(result)) result[key] += effect[key] || 0; }
  return result;
}
export function experienceWorldBiomassDemand(s, site) {
  const id = typeof site === 'string' ? site : site?.id;
  return (s.experienceWorld?.assets || []).reduce((n, a) => { const j = find(s.experienceWorld.jobs, a.jobId); return n + (j.siteId === id && a.status !== 'lost' && !assetReason(s, a) ? jobDefinition(s, j).upkeep : 0); }, 0);
}
/** A floor in the existing stock, never a second bank. Explicit stripping may
 * break it; ordinary feeding cannot spend the same ground and keep its service. */
export function experienceWorldProtectedStock(s, site) {
  const id = typeof site === 'string' ? site : site?.id; if (!s.experienceWorld) return 0;
  return s.experienceWorld.jobs.some(j => j.kind === 'preserve' && j.siteId === id && ['building', 'complete'].includes(j.status) && damage(s, id) <= j.groundDamage + 1e-8 && !s.mobility.jobs.some(x => x.kind === 'strip' && x.siteId === id) && (j.status === 'building' || s.experienceWorld.assets.some(a => a.jobId === j.id && a.status !== 'lost'))) ? 600 : 0;
}
function consumeReason(s, d, api) {
  if (!d) return 'Choose a known finite source.';
  const base = endReason(s) || commandReason(s, at(s, d.siteId), api); if (base) return base;
  if (s.campaign.act < d.act) return `This appetite choice opens in Act ${d.act}.`;
  if (dilemmaRecord(s, d.id).consume) return 'This bounded meal has already been committed.';
  if (ongoing(s, 'preserve', d.id)) return 'Finish or cancel the paid preservation work before changing its purpose.';
  if (at(s, d.siteId).feedstock + 1e-8 < d.stock) return `This meal needs ${d.stock} actual remaining feedstock, not a remembered deposit.`;
  if (typeof api.command !== 'function') return 'The ordinary command dispatcher is required for finite stripping.';
  return mobilityView({ ...s, selectedSite: d.siteId }, api).strip.disabledReason;
}
export function experienceWorldAction(s, action, p = {}, api = {}) {
  if (!action.startsWith('life-explore-')) return null;
  s.experienceWorld ||= createExperienceWorld(s);
  if (action === 'life-explore-survey') return startJob(s, 'survey', find(MYSTERIES, p.id), p.approach, api);
  if (action === 'life-explore-install') return startJob(s, 'install', find(MYSTERIES, p.id), p.option, api);
  if (action === 'life-explore-preserve') return startJob(s, 'preserve', find(DILEMMAS, p.id), null, api);
  if (action === 'life-explore-cancel') {
    if (endReason(s)) return bad(endReason(s));
    const j = find(s.experienceWorld.jobs, p.id); if (!j || j.status !== 'building') return bad('Choose an ongoing paid investigation or installation.');
    const site = at(s, j.siteId), reason = commandReason(s, site, api); if (reason) return bad(reason);
    if ((site.owner || null) !== j.ownerAtStart) return bad('The original authority changed; another actor’s property cannot fund a refund.');
    j.refund = (j.cost - j.actorPaid) * (1 - j.progress / j.duration); site.biomass += j.refund; s.stats.recovered += j.refund; s.stats.lost += j.cost - j.actorPaid - j.refund;
    j.status = 'cancelled'; j.endedAt = s.elapsed; j.reason = 'Only the unspent local share returns; civic payments remain with their recipient.'; release(s, j); return good();
  }
  if (action === 'life-explore-consume') {
    const d = find(DILEMMAS, p.id), reason = consumeReason(s, d, api); if (reason) return bad(reason);
    const before = consumed(s, d.siteId), result = api.command(s, 'mobility-strip', { siteId: d.siteId }); if (!result?.ok) return result || bad('The ordinary stripping command did not start.');
    const job = s.mobility.jobs.find(j => j.kind === 'strip' && j.siteId === d.siteId);
    if (!job) return bad('The ordinary stripping operation did not return a work receipt.');
    dilemmaRecord(s, d.id).consume = { jobId: job.id, startedAt: s.elapsed, stock: job.stock, fee: job.fee, baselineConsumed: before, processed: 0, yielded: 0, status: 'working', endedAt: null };
    note(s, api, `${d.name}: the real finite meal is committed. Its ordinary stripping operation pays and moves every unit; the preserved service stops now.`); return good();
  }
  if (action === 'life-explore-study') {
    const d = find(MYSTERIES, p.id) || find(DILEMMAS, p.id); if (!d) return bad('Choose a known source.');
    const permitted = d.variants ? surveys(s, d.id).length && ['solo', 'shared'].map(k => variantFor(s, d)[k].knowledge).includes(p.knowledge) : d.knowledge === p.knowledge;
    if (!permitted) return bad('That source has not established this study lead.');
    return api.command?.(s, 'life-world-research', { id: p.knowledge, siteId: d.siteId }) || bad('The ordinary paid discovery dispatcher is unavailable.');
  }
  return bad('Choose an authored exploration action.');
}
export function experienceWorldTick(s, f, dt, api = {}) {
  if (!s.experienceWorld || s.ending || !Number.isFinite(dt) || dt <= 0) return;
  const m = s.experienceWorld, openingEligible = new Set(), openingDemand = new Map();
  for (const a of m.assets) if (a.status !== 'lost' && !assetReason(s, a, api)) { const j = find(m.jobs, a.jobId); openingEligible.add(a.id); openingDemand.set(j.siteId, (openingDemand.get(j.siteId) || 0) + jobDefinition(s, j).upkeep); }
  for (const j of experienceWorldWork(s)) {
    const site = at(s, j.siteId);
    if (!site?.owned || site.ruined || (site.owner || null) !== j.ownerAtStart || j.kind !== 'survey' && damage(s, site.id) > j.groundDamage + 1e-8) { loseJob(s, j, 'The actual source or its original authority was lost. Committed local material cannot be refunded.'); continue; }
    j.reason = experienceWorldProjectReason(s, j, api) || f?.experienceWorldRates?.[j.id]?.reason || '';
    if (experienceWorldProjectReason(s, j, api)) continue;
    const age = Math.max(0, s.elapsed - j.startedAt), increment = Math.min(dt, Math.max(0, age - j.progress)) * clamp(f?.experienceWorldRates?.[j.id]?.rate || 0);
    j.progress = Math.min(j.duration, j.progress + increment);
    if (j.progress >= j.duration - 1e-8) finishJob(s, j, api);
  }
  for (const a of m.assets) {
    if (a.status === 'lost') continue;
    const j = find(m.jobs, a.jobId), d = jobDefinition(s, j), site = at(s, j.siteId);
    if (!site?.owned || site.ruined || (site.owner || null) !== j.ownerAtStart || damage(s, site.id) > j.groundDamage + 1e-8 || j.kind === 'preserve' && site.feedstock + 1e-8 < d.stock && !s.mobility.jobs.some(x => x.kind === 'strip' && x.siteId === site.id)) { a.status = 'lost'; a.reason = 'The actual source or original authority was lost; this installation cannot be inherited or rebuilt from regrowth.'; s.stats.lost += j.cost - j.actorPaid; continue; }
    if (j.endedAt === s.elapsed && !openingEligible.has(a.id)) continue;
    const rates = f?.siteRates?.[site.id], prepaid = Number.isFinite(rates?.experienceWorldUpkeep), due = d.upkeep * dt;
    const allocation = prepaid && openingEligible.has(a.id) ? due * clamp(rates.experienceWorldUpkeep / (openingDemand.get(site.id) || 1)) : 0;
    if (prepaid) a.upkeepPaid += allocation;
    const reason = assetReason(s, a, api) || (!(d.effect.supply > 0) && (rates?.maintenanceFactor ?? 1) < .999 ? 'Restore local maintenance power.' : '');
    if (!reason && (prepaid ? allocation + 1e-8 >= due : site.biomass + 1e-8 >= due)) { if (!prepaid) { site.biomass -= due; s.stats.spent += due; a.upkeepPaid += due; } a.serviceSeconds += dt; a.status = 'active'; a.reason = ''; }
    else { a.status = 'suspended'; a.reason = reason || 'The real local reserve cannot maintain this service.'; }
  }
  for (const d of DILEMMAS) {
    const r = dilemmaRecord(s, d.id).consume; if (!r || r.status !== 'working') continue;
    const job = s.mobility.jobs.find(j => j.id === r.jobId);
    r.processed = job ? job.processed : Math.min(r.stock, Math.max(0, consumed(s, d.siteId) - r.baselineConsumed)); r.yielded = r.processed * .8;
    if (!job) { r.status = r.processed + 1e-8 >= r.stock ? 'complete' : 'interrupted'; r.endedAt = s.elapsed; }
  }
}
export function experienceWorldView(s, api = {}, f = {}) {
  if (!s.experienceWorld) return { mysteries: [], dilemmas: [], jobs: [], assets: [] };
  const m = s.experienceWorld;
  const visible = d => at(s, d.siteId)?.discovered && s.campaign.act >= d.act;
  return {
    mysteries: MYSTERIES.filter(visible).map(d => { const evidence = surveys(s, d.id), v = variantFor(s, d); return { id: d.id, name: d.name, siteId: d.siteId, siteName: at(s, d.siteId).name, question: d.question, stakes: d.stakes, actorName: actorName(d.actorId), revealed: !!evidence.length,
      interpretation: evidence.length ? v.name : null, clues: evidence.map(j => ({ approach: find(APPROACHES, j.option).name, text: v.clues[j.option], jobId: j.id, cost: j.cost })),
      approaches: APPROACHES.map(a => ({ ...a, disabledReason: startReason(s, 'survey', d, a.id, api) })),
      options: evidence.length ? ['solo', 'shared'].map(id => ({ id, ...v[id], ...quote(s, 'install', d, id), knowledgeName: learnedName(v[id].knowledge), studyCost: find(LIFE_DISCOVERIES, v[id].knowledge).cost, studyDuration: find(LIFE_DISCOVERIES, v[id].knowledge).duration, learned: known(s, v[id].knowledge), disabledReason: startReason(s, 'install', d, id, api) })) : [],
      committed: m.jobs.find(j => j.kind === 'install' && j.target === d.id && ['building', 'complete', 'lost'].includes(j.status))?.option || null };
    }),
    dilemmas: DILEMMAS.filter(visible).map(d => { const r = dilemmaRecord(s, d.id), preserveJob = m.jobs.find(j => j.kind === 'preserve' && j.target === d.id && ['building', 'complete', 'lost'].includes(j.status)); return { ...d, siteName: at(s, d.siteId).name, feedstock: at(s, d.siteId).feedstock, damage: damage(s, d.siteId), preserved: !!preserveJob, protectedStock: experienceWorldProtectedStock(s, d.siteId), consumeRecord: r.consume ? structuredClone(r.consume) : null, knowledgeName: learnedName(d.knowledge), studyCost: find(LIFE_DISCOVERIES, d.knowledge).cost, studyDuration: find(LIFE_DISCOVERIES, d.knowledge).duration, learned: known(s, d.knowledge), preserveReason: startReason(s, 'preserve', d, null, api), consumeReason: consumeReason(s, d, api) }; }),
    jobs: experienceWorldWork(s).map(j => ({ ...j, name: jobDefinition(s, j).name, siteName: at(s, j.siteId).name, reason: experienceWorldProjectReason(s, j, api) || f?.experienceWorldRates?.[j.id]?.reason || j.reason })),
    assets: m.assets.map(a => { const j = find(m.jobs, a.jobId), d = jobDefinition(s, j); return { ...a, name: d.name, siteName: at(s, j.siteId).name, effect: d.effect, upkeep: d.upkeep, owner: j.option === 'shared' ? actorName(j.actorId) : 'Your maintained local installation', reason: a.status === 'lost' ? a.reason : assetReason(s, a, api) || a.reason }; }),
  };
}

/** Native records are receipts, not executable content. Legacy restoration
 * creates no completed survey, service, meal, relationship, or resource. */
export function restoreExperienceWorld(raw, s, legacy = false) {
  if (legacy) return createExperienceWorld(s);
  const fail = () => { throw new Error('The exploration-world record is malformed.'); };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || ![Object.prototype, null].includes(Object.getPrototypeOf(x)) || Object.keys(x).length !== keys.length || keys.some(k => !Object.hasOwn(x, k))) fail(); };
  const number = (x, min = 0, max = 1e12) => { if (typeof x !== 'number' || !Number.isFinite(x) || x < min || x > max) fail(); return x; };
  const integer = (x, min = 0, max = 1e9) => { number(x, min, max); if (!Number.isSafeInteger(x)) fail(); return x; };
  const text = (x, max = 1000) => { if (typeof x !== 'string' || x.length > max) fail(); return x; };
  const choose = (x, list) => { if (!list.includes(x)) fail(); return x; };
  const list = (x, max) => { if (!Array.isArray(x) || x.length > max) fail(); return x; };
  const time = (x, nullable = false) => x === null && nullable ? x : number(x, 0, s.elapsed);
  const id = (x, pattern, serial) => { text(x, 100); if (!pattern.test(x) || Number(x.match(/\d+$/)?.[0]) > serial) fail(); return x; };
  shape(raw, ['version', 'serial', 'mysteries', 'dilemmas', 'jobs', 'assets']); if (raw.version !== 1) fail(); integer(raw.serial, 0, 128);
  if (list(raw.mysteries, MYSTERIES.length).length !== MYSTERIES.length || list(raw.dilemmas, DILEMMAS.length).length !== DILEMMAS.length) fail();
  for (const [i, r] of raw.mysteries.entries()) { shape(r, ['id', 'variant']); if (r.id !== MYSTERIES[i].id || r.variant !== variantIndex(s, r.id)) fail(); }
  const ids = new Set(), activeTargets = new Set(); let previousStarted = 0;
  const jobs = list(raw.jobs, 128); if (jobs.length !== raw.serial) fail();
  for (const [index, j] of jobs.entries()) {
    shape(j, ['id', 'kind', 'target', 'option', 'siteId', 'ownerAtStart', 'actorId', 'cost', 'duration', 'energy', 'attention', 'actorPaid', 'discount', 'groupId', 'reservationId', 'progress', 'status', 'startedAt', 'endedAt', 'refund', 'groundDamage', 'reason']);
    if (j.id !== `life-explore-${index + 1}` || ids.has(j.id)) fail(); ids.add(j.id);
    choose(j.kind, ['survey', 'install', 'preserve']); const d = find(j.kind === 'preserve' ? DILEMMAS : MYSTERIES, j.target); if (!d || j.siteId !== d.siteId || !at(s, j.siteId)) fail();
    choose(j.ownerAtStart, [null, 'sibling', ...Object.keys(s.campaign.factions)]); choose(j.status, ['building', 'complete', 'cancelled', 'lost']); text(j.reason); time(j.startedAt); time(j.endedAt, true);
    if (j.startedAt < previousStarted || j.startedAt > s.elapsed) fail(); previousStarted = j.startedAt;
    if (j.status === 'building' ? j.endedAt !== null : j.endedAt === null || j.endedAt < j.startedAt) fail();
    const end = j.endedAt ?? s.elapsed, before = jobs.filter(r => r.kind === 'survey' && r.target === j.target && r.status === 'complete' && r.endedAt <= j.startedAt && r.id !== j.id && jobs.indexOf(r) < index);
    const v = d.variants?.[variantIndex(s, d.id)], def = j.kind === 'survey' ? find(APPROACHES, j.option) : j.kind === 'preserve' ? (j.option === null ? d : null) : ['solo', 'shared'].includes(j.option) ? v[j.option] : null;
    if (!def) fail();
    const discount = j.kind === 'install' && before.some(r => r.option === 'scout') ? 20 : 0, cost = def.cost - discount, actorPaid = j.kind === 'survey' ? def.actorPaid : j.kind === 'install' && j.option === 'shared' ? Math.floor(cost / 4) : 0;
    for (const [key, expected] of Object.entries({ cost, duration: def.duration, energy: def.energy, attention: def.attention, discount, actorPaid, actorId: actorPaid ? d.actorId : null })) if (j[key] !== expected) fail();
    number(j.progress, 0, Math.min(j.duration, end - j.startedAt) + 1e-8); number(j.refund, 0, cost - actorPaid); number(j.groundDamage, 0, damage(s, j.siteId) + 1e-8);
    if (j.kind === 'preserve' && j.groundDamage !== 0) fail();
    if (j.status === 'complete' ? Math.abs(j.progress - j.duration) > 1e-8 : j.progress >= j.duration) fail();
    const expectedRefund = j.status === 'cancelled' ? (j.cost - j.actorPaid) * (1 - j.progress / j.duration) : 0; if (Math.abs(j.refund - expectedRefund) > 1e-6) fail();
    if (j.kind !== 'survey') {
      const knowledge = s.lifeWorld?.discoveries.find(r => r.id === def.knowledge); if (!knowledge || knowledge.completedAt > j.startedAt) fail();
      if (j.kind === 'install' && (!before.length || j.option === 'shared' && !before.some(r => r.option === 'negotiate'))) fail();
    }
    if (j.kind === 'survey' && j.option !== 'observe') {
      id(j.groupId, /^g[1-9]\d*$/, s.forces.serial); id(j.reservationId, /^q[1-9]\d*$/, s.forces.serial);
      const r = s.forces.reservations.find(r => r.id === j.reservationId), g = s.forces.groups.find(g => g.id === j.groupId);
      if (j.status === 'building') {
        if (!r || r.kind !== 'exploration' || r.jobId !== j.id || r.siteId !== j.siteId || r.sourceId !== j.siteId || r.actorId !== 'player' || r.controllerId !== 'player' || r.groupIds.length !== 1 || r.groupIds[0] !== j.groupId || r.createdAt !== j.startedAt) fail();
        if (g && (g.actorId !== 'player' || g.formId !== (j.option === 'scout' ? 'scout' : 'envoy'))) fail();
      } else if (r) fail();
    } else if (j.groupId !== null || j.reservationId !== null) fail();
    if (['building', 'complete', 'lost'].includes(j.status)) {
      const key = `${j.kind}:${j.target}:${j.kind === 'survey' ? j.option : ''}`;
      // A lost survey can be retried: it yielded no evidence. A lost permanent
      // installation cannot be manufactured a second time from the same source.
      if (!(j.kind === 'survey' && j.status === 'lost')) { if (activeTargets.has(key)) fail(); activeTargets.add(key); }
    }
  }
  for (const d of MYSTERIES) if (jobs.filter(j => j.kind === 'survey' && j.target === d.id && j.status === 'building').length > 1) fail();
  const assets = list(raw.assets, MYSTERIES.length + DILEMMAS.length), assetJobs = new Set();
  for (const a of assets) {
    shape(a, ['id', 'jobId', 'status', 'upkeepPaid', 'serviceSeconds', 'reason']); const j = jobs.find(j => j.id === a.jobId);
    if (!j || j.kind === 'survey' || j.status !== 'complete' || a.id !== `asset-${j.id}` || assetJobs.has(j.id)) fail(); assetJobs.add(j.id);
    choose(a.status, ['active', 'suspended', 'lost']); text(a.reason); const d = j.kind === 'preserve' ? find(DILEMMAS, j.target) : find(MYSTERIES, j.target).variants[variantIndex(s, j.target)][j.option];
    number(a.serviceSeconds, 0, Math.max(0, s.elapsed - j.endedAt) + 1e-8); number(a.upkeepPaid, 0, Math.max(0, s.elapsed - j.endedAt) * d.upkeep + 1e-6);
    if (a.upkeepPaid + 1e-6 < a.serviceSeconds * d.upkeep) fail();
  }
  for (const j of jobs.filter(j => j.kind !== 'survey' && j.status === 'complete')) if (!assetJobs.has(j.id)) fail();
  for (const [i, r] of raw.dilemmas.entries()) {
    shape(r, ['id', 'consume']); const d = DILEMMAS[i]; if (r.id !== d.id) fail(); if (r.consume === null) continue;
    const c = r.consume; shape(c, ['jobId', 'startedAt', 'stock', 'fee', 'baselineConsumed', 'processed', 'yielded', 'status', 'endedAt']);
    id(c.jobId, /^m[1-9]\d*$/, s.mobility.serial); time(c.startedAt); time(c.endedAt, true); if (c.stock !== d.stock || c.fee !== 30) fail();
    choose(c.status, ['working', 'complete', 'interrupted']); number(c.baselineConsumed, 0, consumed(s, d.siteId)); number(c.processed, 0, Math.min(c.stock, Math.max(0, (c.endedAt ?? s.elapsed) - c.startedAt) / 120 * c.stock) + 1e-8); number(c.yielded, 0, c.stock * .8); if (Math.abs(c.yielded - c.processed * .8) > 1e-6 || c.baselineConsumed + c.processed > consumed(s, d.siteId) + 1e-6) fail();
    if (c.status === 'working' ? c.endedAt !== null : c.endedAt === null || c.endedAt < c.startedAt) fail();
    if (c.status === 'complete' ? c.processed !== c.stock : c.status === 'interrupted' && c.processed >= c.stock) fail();
    const j = s.mobility.jobs.find(j => j.id === c.jobId);
    if (j && (c.status !== 'working' || j.kind !== 'strip' || j.siteId !== d.siteId || j.stock !== c.stock || j.fee !== c.fee || j.startedAt !== c.startedAt || c.processed > j.processed + 1e-6)) fail();
    if (jobs.some(j => j.kind === 'preserve' && j.target === d.id && j.status !== 'cancelled' && j.startedAt >= c.startedAt && !(j.status === 'complete' && j.endedAt <= c.startedAt) && !(c.status === 'interrupted' && c.processed === 0 && c.endedAt <= j.startedAt))) fail();
  }
  // Other exploration owners restore later; the canonical force-link validator
  // validates the complete reverse mapping after every subsystem is restored.
  for (const r of s.forces.reservations.filter(r => r.kind === 'exploration' && r.jobId.startsWith('life-explore-'))) if (!jobs.some(j => j.status === 'building' && j.reservationId === r.id)) fail();
  return structuredClone(raw);
}

/** Factual ending callbacks only. Unknown variants never enter the memoir. */
export function experienceWorldHistory(s) {
  if (!s.experienceWorld) return [];
  const rows = [], m = s.experienceWorld;
  for (const d of MYSTERIES) {
    const completed = surveys(s, d.id); if (!completed.length) continue;
    const v = variantFor(s, d);
    rows.push(`At ${at(s, d.siteId).name}, ${completed.map(j => find(APPROACHES, j.option).name.toLowerCase()).join(' and ')} established ${v.name.toLowerCase()}; ${completed.reduce((n, j) => n + j.cost, 0)} actual local biomass paid for the evidence.`);
  }
  for (const a of m.assets) {
    const j = find(m.jobs, a.jobId), d = jobDefinition(s, j), reason = assetReason(s, a), live = a.status === 'active' && !reason;
    rows.push(`${d.name} was built at ${at(s, j.siteId).name} for ${j.cost} local biomass${j.option === 'shared' ? `, with ${actorName(j.actorId)} retaining consent` : ''}. ${live ? 'Its maintained service remained available.' : a.status === 'lost' ? 'Its source or paid installation was later lost.' : 'Its service was suspended at the end.'}`);
  }
  for (const d of DILEMMAS) {
    const c = dilemmaRecord(s, d.id).consume; if (!c || c.processed <= 0) continue;
    rows.push(`${d.name} yielded ${Math.round(c.yielded * 100) / 100} actual biomass from ${Math.round(c.processed * 100) / 100} finite feedstock; the ordinary stripping operation left lasting damage at ${at(s, d.siteId).name}${c.status === 'interrupted' ? ' even though the meal was interrupted' : ''}.`);
  }
  return rows;
}
