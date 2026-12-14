import {resolveFoodCondition,foodTreatmentWorkFactor,foodSourceIsolated} from './food-vulnerability.js';
import {distributedBodyOperatingCount} from './distributed-body.js';
import { expeditionMindBusy, expeditionSiteBusy } from './evolution-reservations.js';
import { CREATURES } from './content.js';
import { LATE_CREATURES } from './late-content.js';
import { territorialAccess, daughterAt, agreementAccess, landUseReason, canTransit } from './governance.js';
import { groupsAvailable, reserveForceGroups, reservedForceStatus, releaseForceGroups, groupTotals } from './forces.js';
import { recordHarvestOutput } from './harvest-provenance.js';
import { experienceWorldProtectedStock } from './experience-world.js';
import { campaignFrontiersProtectedStock } from './campaign-frontiers.js';
import { LIFE_DISCOVERIES } from './life-world-content.js';
import { EVOLUTION_EXPEDITIONS as ROUTES, EXPEDITION_KITS as KITS } from './evolution-expeditions-content.js';

const at = (s, id) => s.sites.find(x => x.id === id);
const find = (xs, id) => xs.find(x => x.id === id);
const records = s => s.evolutionExpeditions?.records || [];
const live = r => ['preparing', 'encounter', 'working', 'returning'].includes(r.status);
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const bad = message => ({ ok: false, message });
const good = (message = '') => ({ ok: true, message });
const group = (s, r) => find(s.forces?.groups || [], r.groupId);
const mind = (s, id) => find(s.campaign?.daughters || [], id);
const totalCapital = g => g?.capital.reduce((n, c) => n + c, 0) || 0;
const known = (s, id) => s.lifeWorld?.discoveries.find(x => x.id === id);
const gated = (s, d) => !!d && at(s, d.siteId)?.discovered && s.campaign.act >= d.act && !!known(s, d.knowledge) && (!d.discovery || s.discoveries.includes(d.discovery)) && (!d.mystery || s.experienceWorld?.jobs.some(j => j.kind === 'survey' && j.target === d.mystery && j.status === 'complete'));
const note = (s, api, text) => api.note?.(s, text, 'story');
const sourceReason = (s, site, api = {}) => !site?.discovered ? 'Discover this real source first.' : !site.owned || site.ruined || !(site.health > 0) ? 'Keep a living root at this exact source.' : daughterAt(s, site) || site.owner === 'sibling' ? 'This source belongs to another mind; its reserves and bodies are not yours.' : api.authorityReason?.(s, site) || (site.owner && s.campaign.factions[site.owner] && site.administration !== 'rule' && !territorialAccess(s,site) ? 'Restore the local institution’s access agreement.' : '') || (!distributedBodyOperatingCount(s,site,'senses') || !(distributedBodyOperatingCount(s,site,'cortex') || distributedBodyOperatingCount(s,site,'deepcortex') || distributedBodyOperatingCount(s,site,'relay')) ? 'Grow local listening tissue and a nerve chamber to maintain the expedition.' : '');
const availableMind = d => d && ['entrusted', 'independent'].includes(d.status || 'entrusted');
const witnessHome = (s, d) => d && at(s, (d.holdings || [d.siteId]).find(id => at(s, id)?.owned && !at(s, id)?.ruined && daughterAt(s, id)?.id === d.id));
export function createEvolutionExpeditions() { return { version: 1, serial: 0, records: [] }; }
export function evolutionExpeditionsMindBusy(s, id) { return expeditionMindBusy(s,id); }
export function evolutionExpeditionsSiteBusy(s, id) { return expeditionSiteBusy(s,id); }
/** Already-paid, still-held material. Include it in material/accounting views,
 * not in spendable site reserves or production. */
export function evolutionExpeditionsHeldMaterial(s) { return records(s).filter(live).reduce((n, r) => n + r.supplies + r.cargo, 0); }
function witnessReason(s, d, site, api = {}, ongoing = null) {
  if (!availableMind(d)) return 'Choose an existing living daughter who can decide for herself.';
  const home = witnessHome(s, d);
  if (!home || !(distributedBodyOperatingCount(s,home,'cortex') || distributedBodyOperatingCount(s,home,'deepcortex') || distributedBodyOperatingCount(s,home,'relay'))) return 'She needs her actual living nerve chamber to witness the expedition remotely.';
  if (ongoing && home.id !== ongoing.participantSiteId) return 'Her originally agreed witness holding is no longer available.';
  if (d.loyalty < 60 || d.grievance > 35) return 'She declines: restore at least 60 loyalty and at most 35 grievance.';
  const compact = s.governance?.agreements.find(a => a.kind === 'daughter-compact' && a.status === 'active' && a.participants.includes(d.id) && a.rights.transit);
  if (!compact || !canTransit(s, home)) return 'Agree her transit compact before inviting her independent remote reading.';
  if (d.project) return 'Let her finish her own paid project before inviting her.';
  if (!ongoing && (s.governance?.agreements||[]).some(a=>a.kind==='joint-project'&&['active','breached'].includes(a.status)&&a.project&&!a.asset&&a.participants.includes(d.id))) return 'Let her finish the existing shared building before inviting her.';
  if (!ongoing && (evolutionExpeditionsMindBusy(s, d.id) || api.daughterPlansMindBusy?.(s, d.id))) return 'She is already committed to another undertaking.';
  if (!(distributedBodyOperatingCount(s,site,'relay') || distributedBodyOperatingCount(s,site,'deepcortex'))) return 'A local relay or deep cortex is needed for a remote witness.';
  if (!(api.route ? api.route(s, site.id, home.id) : site.neighbors.includes(home.id))) return 'Maintain an actual connected route to her named witness holding.';
  return '';
}
function startReason(s, d, groupId, kitId, participantId, api = {}) {
  if (s.ending || s.event) return 'Resolve the current moment before committing an expedition.';
  if (!gated(s, d)) return 'First earn this route through its named discovery and paid local investigation.';
  if (records(s).some(r => r.expeditionId === d.id)) return 'This unique expedition already has its persistent record. Return to that record rather than launching a duplicate.';
  const site = at(s, d.siteId), reason = sourceReason(s, site, api); if (reason) return reason;
  if (!find(KITS, kitId)) return 'Choose one paid preparation kit.';
  const g = groupsAvailable(s, 'player', null, d.siteId).find(g => g.id === groupId);
  if (!g || !g.capital.length || g.readiness < .35) return 'Choose a free, ready body group physically present at this exact source. Use ordinary growth and movement to bring one here.';
  if (participantId) { const r = witnessReason(s, mind(s, participantId), site, api); if (r) return r; }
  const cost = d.entry + find(KITS, kitId).cost + d.provision + (participantId ? 24 : 0);
  return site.biomass + 1e-8 < cost ? `Keep ${cost} biomass in ${site.name}, including the kit, entry and ${d.provision} returnable supplies${participantId ? ', plus 24 transferred to your witness' : ''}.` : api.projectReason?.(s, cost, site, 1) || '';
}
function beginWork(s, r, kind, option = null) {
  const kit = find(KITS, r.kitId), supplies = kind === 'choice' ? option.supplies : kind === 'return' ? Math.min(10, r.supplies) : 0;
  r.supplies -= supplies; r.suppliesSpent += supplies;
  r.work = { kind, stageIndex: r.stageIndex, choiceId: option?.id || null, supplies, duration: kind === 'prepare' ? kit.duration : kind === 'return' ? 35 : option.duration, energy: kind === 'choice' ? option.energy : 1, attention: 1, progress: 0, startedAt: s.elapsed };
  if (kind === 'return') { r.returnStartedAt = s.elapsed; r.returnSupplies = supplies; }
  r.status = kind === 'prepare' ? 'preparing' : kind === 'return' ? 'returning' : 'working'; r.reason = '';
}
function beginReturn(s, r, retreat, reason = '') {
  if (r.work) r.interruptions.push({ ...r.work, endedAt: s.elapsed });
  r.work = null; r.retreat = retreat; beginWork(s, r, 'return'); r.reason = reason;
}
function harvestReason(s, r, amount, api = {}) {
  const site = at(s, r.siteId);
  if(foodSourceIsolated(s,`site:${site.id}:ecology`))return 'This food source is isolated. Reopen it before consuming it.';
  if (!s.discoveries.includes('alien_digest') || !s.discoveries.includes('mineral_metabolism')) return 'Recover alien digestion and mineral metabolism before consuming recovered material.';
  if (s.campaign.policies.feed !== 'consume') return 'This recovery consumes its source. Choose the deliberate consumption policy first.';
  if (site.population > 0 || site.industry > 0) return 'Evacuate consenting inhabitants and resolve civic industry first. An empty expedition room cannot authorize consuming an inhabited region.';
  const reason = landUseReason(s, site, 'consume'); if (reason) return reason;
  if (s.mobility?.jobs.some(j => j.kind === 'strip' && j.siteId === site.id)) return 'Another stripping operation already holds this source’s finite material.';
  const floor = Math.max(experienceWorldProtectedStock(s, site), campaignFrontiersProtectedStock(s, site));
  return site.feedstock - floor + 1e-8 < amount ? `Leave protected stock intact and keep ${amount} actual uncommitted feedstock at this source.` : '';
}
function choiceReason(s, r, o, api = {}, continuing = false) {
  if (!o) return 'Choose an authored response to the current encounter.';
  if (!continuing && r.status !== 'encounter') return 'Finish the current paid leg before choosing the next encounter.';
  if (o.kit && r.kitId !== o.kit) return `This route needs the ${find(KITS, o.kit).name.toLowerCase()} chosen before departure.`;
  if (o.form && group(s, r)?.formId !== o.form) return 'This passage needs your actual Farwalker; another body cannot become one through a choice.';
  if (o.witness && !r.participantId) return 'This response needs an existing consenting daughter invited before departure.';
  if (o.needs?.some(flag => !r.flags.includes(flag))) return 'An earlier encounter did not establish the evidence for this response.';
  if (!continuing && r.supplies + 1e-8 < o.supplies) return `This leg needs ${o.supplies} supplies from the paid expedition pack. Retreat with what remains.`;
  if (o.harvest) return harvestReason(s, r, o.harvest, api);
  return '';
}
export function evolutionExpeditionsProjectReason(s, j, api = {}) {
  const r = records(s).find(r => r.id === j.id);
  if (!r || !live(r) || !r.work) return 'This expedition has no paid work underway.';
  const site = at(s, r.siteId), reason = sourceReason(s, site, api); if (reason) return reason;
  if ((site.owner || null) !== r.ownerAtStart) return 'The source’s original territorial authority has changed.';
  const status = reservedForceStatus(s, r.reservationId);
  if (!status.ok || !status.ready || !status.groups.some(g => g.id === r.groupId)) return status.reason || 'The same committed body must remain at the actual source.';
  if (r.status !== 'returning' && r.participantId) { const reason = witnessReason(s, mind(s, r.participantId), site, api, r); if (reason) return reason; }
  if (r.work.kind === 'choice') return choiceReason(s, r, ROUTES.find(d => d.id === r.expeditionId).stages[r.stageIndex].choices.find(o => o.id === r.work.choiceId), api, true);
  return '';
}
export function evolutionExpeditionsWork(s) {
  return records(s).filter(r => live(r) && r.work).map(r => ({ id: r.id, siteId: r.siteId, status:r.status, retreat:r.retreat, reason:r.reason, name: `${find(ROUTES, r.expeditionId).name}: ${r.work.kind === 'prepare' ? 'preparing' : r.work.kind === 'return' ? 'returning' : find(ROUTES, r.expeditionId).stages[r.stageIndex].name}`, ...r.work }));
}
function lose(s, r, reason) {
  if (!live(r)) return;
  if (r.work) r.interruptions.push({ ...r.work, endedAt: s.elapsed });
  r.provisionLost += r.supplies; r.cargoLost += r.cargo; s.stats.lost += r.supplies + r.cargo;
  r.supplies = 0; r.cargo = 0; r.work = null; r.status = 'lost'; r.endedAt = s.elapsed; r.reason = reason; releaseForceGroups(s, r.reservationId);
}
function completeWork(s, r, api) {
  const w = r.work, d = find(ROUTES, r.expeditionId);
  if (w.kind === 'prepare') { r.preparedAt = s.elapsed; r.work = null; r.status = 'encounter'; note(s, api, `${d.name}: your chosen body reaches ${d.stages[0].name.toLowerCase()}.`); return; }
  if (w.kind === 'return') {
    const site = at(s, r.siteId); r.refunded = r.supplies; r.cargoDelivered = r.cargo;
    // Refund is not certified harvested stock. Only the physical, source-tagged
    // cargo enters the existing fleet harvest provenance ledger on delivery.
    site.biomass += r.supplies; s.stats.recovered += r.supplies;
    recordHarvestOutput(s, site, r.cargo); site.biomass += r.cargo;
    r.supplies = 0; r.cargo = 0; r.work = null; r.status = r.retreat ? 'retreated' : 'completed'; r.endedAt = s.elapsed;
    r.leadRecovered = !r.retreat && r.steps.some(x => find(d.stages[x.stageIndex].choices, x.choiceId)?.lead);
    r.reason = r.retreat ? 'The same surviving body returned. Paid work and lost tissue stay in the record; only carried supplies and cargo returned.' : 'The same surviving body returned with its physical cargo and recorded evidence.';
    releaseForceGroups(s, r.reservationId); note(s, api, `${d.name}: ${r.status}. ${r.refunded} unused supplies and ${r.cargoDelivered} recovered biomass returned to ${site.name}.`); return;
  }
  const o = find(d.stages[r.stageIndex].choices, w.choiceId), g = group(s, r), site = at(s, r.siteId);
  let capitalLost = 0, carriedLost = 0, readinessLost = 0, healed = 0, casualties = 0;
  if (o.injury) { readinessLost = Math.min(g.readiness, o.injury); g.readiness -= readinessLost; }
  if (o.heal) { healed = Math.min(1 - g.readiness, o.heal); g.readiness += healed; }
  if (o.casualty) {
    const before = totalCapital(g);
    for (let i = 0; i < o.casualty && g.capital.length; i++) { capitalLost += g.capital.pop(); casualties++; }
    if (g.adaptation) g.adaptation.investment *= totalCapital(g) / before;
    s.stats.lost += capitalLost;
    if (!g.capital.length) { carriedLost = g.biomass; s.stats.lost += carriedLost; g.biomass = 0; s.forces.groups = s.forces.groups.filter(x => x.id !== g.id); }
    s.creatures = groupTotals(s);
  }
  let harvested = 0, yielded = 0,rejectedWasteKg=0;
  if (o.harvest && group(s, r)) {
    harvested=o.harvest;const food=resolveFoodCondition(s,{sourceKey:`site:${site.id}:ecology`,rawKg:harvested,massBefore:site.feedstock,baseUsableKg:harvested*.8,digestorId:`site:${site.id}`,siteId:site.id},api.foodVulnerabilityApi||api);yielded=food.usableKg;rejectedWasteKg=food.wasteExtraKg;site.feedstock-=harvested;
    const scar = s.mobility.stripped[site.id] ||= { consumed: 0, yielded: 0, lostStock: 0 }; scar.consumed += harvested; scar.yielded += yielded;if(rejectedWasteKg)scar.rejectedWasteKg=(scar.rejectedWasteKg||0)+rejectedWasteKg;
    s.totalGathered += yielded; s.stats.gathered += yielded; r.harvested += harvested; r.yielded += yielded; r.cargo += yielded;
  }
  r.bodyLoss += capitalLost; r.bodySupplyLost += carriedLost; r.readinessLost += readinessLost;
  r.steps.push({ stageIndex: r.stageIndex, choiceId: o.id, startedAt: w.startedAt, endedAt: s.elapsed, supplies: o.supplies, duration: o.duration, capitalLost, carriedLost, casualties, readinessLost, healed, harvested, yielded,...(rejectedWasteKg?{rejectedWasteKg}:{}) });
  if (o.flag) r.flags.push(o.flag);
  r.stageIndex++; r.work = null;
  if (!group(s, r)) { lose(s, r, 'The last committed physical body was destroyed. No survivor could carry home the pack or recovered evidence.'); return; }
  if (r.stageIndex === d.stages.length) beginReturn(s, r, false);
  else { r.status = 'encounter'; r.reason = ''; note(s, api, `${d.name}: ${o.text}`); }
}
export function evolutionExpeditionsAction(s, action, p = {}, api = {}) {
  if (!action.startsWith('life-expedition-')) return null;
  s.evolutionExpeditions ||= createEvolutionExpeditions();
  if (s.ending || s.event) return bad('Resolve the current moment before changing expedition commitments.');
  if (action === 'life-expedition-start') {
    const d = find(ROUTES, p.id), kit = find(KITS, p.kitId), participantId = p.participantId || null;
    const reason = startReason(s, d, p.groupId, p.kitId, participantId, api); if (reason) return bad(reason);
    const id = `life-expedition-${s.evolutionExpeditions.serial + 1}`, site = at(s, d.siteId), g = find(s.forces.groups, p.groupId), witness = mind(s, participantId), participantSiteId = witnessHome(s, witness)?.id || null;
    const reserved = reserveForceGroups(s, { kind: 'exploration', jobId: id, siteId: d.siteId, groupIds: [g.id] }); if (!reserved.ok) return reserved;
    const participantPaid = participantId ? 24 : 0, cost = d.entry + kit.cost + d.provision + participantPaid;
    site.biomass -= cost; s.stats.spent += cost;
    if (participantId) { at(s, participantSiteId).biomass += participantPaid; witness.earned = (witness.earned || 0) + participantPaid; }
    const r = { id, expeditionId: d.id, siteId: d.siteId, ownerAtStart: site.owner || null, groupId: g.id, formId: g.formId, initialCapital: totalCapital(g), initialBodies: g.capital.length, reservationId: reserved.reservationId, participantId, participantSiteId, participantPaid, kitId: kit.id, cost, supplies: d.provision, suppliesSpent: 0, refunded: 0, provisionLost: 0, cargo: 0, cargoDelivered: 0, cargoLost: 0, harvested: 0, yielded: 0, bodyLoss: 0, bodySupplyLost: 0, readinessLost: 0, stageIndex: 0, steps: [], flags: [], work: null, interruptions: [], preparedAt: null, returnStartedAt: null, returnSupplies: 0, startedAt: s.elapsed, endedAt: null, status: 'preparing', retreat: false, leadRecovered: false, reason: '' };
    s.evolutionExpeditions.serial++; s.evolutionExpeditions.records.push(r); beginWork(s, r, 'prepare');
    note(s, api, `${d.name}: ${g.id} is physically reserved at ${site.name}. ${cost} local biomass commits the kit, entry and ${d.provision} carried supplies${witness ? `; ${participantPaid} transfers to ${witness.name} at her own witness holding` : ''}.`); return good('Preparation is paid. The chosen real body remains reserved through the encounters and its return.');
  }
  const r = records(s).find(r => r.id === p.id); if (!r) return bad('Choose an existing expedition record.');
  if (action === 'life-expedition-retreat') {
    if (!live(r) || r.status === 'returning') return bad('This expedition has already returned or is on its way back.');
    if (!group(s, r)) { lose(s, r, 'The committed body no longer survives.'); return good('The actual loss is recorded.'); }
    beginReturn(s, r, true, 'The body is returning along its recorded route.'); return good('The same body begins its paid return; finished evidence and losses remain recorded.');
  }
  if (action === 'life-expedition-choose') {
    if (r.status !== 'encounter') return bad('Finish the current paid leg before choosing the next encounter.');
    const base = sourceReason(s, at(s, r.siteId), api), status = reservedForceStatus(s, r.reservationId);
    if (base || !status.ok) return bad(base || status.reason);
    if (r.participantId) { const reason = witnessReason(s, mind(s, r.participantId), at(s, r.siteId), api, r); if (reason) return bad(reason); }
    const d = find(ROUTES, r.expeditionId), o = find(d.stages[r.stageIndex].choices, p.choiceId), reason = choiceReason(s, r, o, api); if (reason) return bad(reason);
    beginWork(s, r, 'choice', o); return good('The chosen leg is funded from carried supplies. Its outcome waits for actual work.');
  }
  if (action === 'life-expedition-study') {
    const d = find(ROUTES, r.expeditionId); if (!r.leadRecovered || r.status !== 'completed') return bad('Return with the recovered study lead first.');
    return api.command?.(s, 'life-world-research', { id: d.lead, siteId: r.siteId }) || bad('The ordinary paid research command is unavailable.');
  }
  return bad('Choose an authored expedition action.');
}
export function evolutionExpeditionsTick(s, f, dt, api = {}) {
  if (!s.evolutionExpeditions || s.ending || !Number.isFinite(dt) || dt <= 0) return;
  for (const r of records(s).filter(live)) {
    const site = at(s, r.siteId), g = group(s, r);
    if (!site?.owned || site.ruined || !(site.health > 0) || (site.owner || null) !== r.ownerAtStart || daughterAt(s, site)) { lose(s, r, 'The real support source or its original authority was lost. No material is refunded from someone else’s reserve.'); continue; }
    const reservation = reservedForceStatus(s, r.reservationId);
    if (!g || !reservation.ok) { lose(s, r, reservation.reason || 'The chosen physical body no longer survives at this source.'); continue; }
    if (r.status !== 'returning' && r.participantId) { const reason = witnessReason(s, mind(s, r.participantId), site, api, r); if (reason) { beginReturn(s, r, true, `Your witness withdraws: ${reason}`); continue; } }
    if (!r.work) continue;
    const job = { id: r.id }, reason = evolutionExpeditionsProjectReason(s, job, api); r.reason = reason || f?.evolutionExpeditionsRates?.[r.id]?.reason || '';
    if (reason) continue;
    // New work cannot claim the quantum that created it, and paid time cannot
    // exceed real elapsed time even if a caller repeats a large tick.
    const w = r.work, increment = Math.min(dt, Math.max(0, s.elapsed - w.startedAt - w.progress)) * clamp(f?.evolutionExpeditionsRates?.[r.id]?.rate || 0)*(w.kind==='choice'&&find(find(ROUTES,r.expeditionId).stages[r.stageIndex].choices,w.choiceId)?.harvest?foodTreatmentWorkFactor(s,`site:${site.id}`):1);
    w.progress = Math.min(w.duration, w.progress + increment);
    if (w.progress + 1e-8 >= w.duration) completeWork(s, r, api);
  }
}
/** Call before actual support loss if the engine already has a loss hook. */
export function evolutionExpeditionsLostSite(s, siteId) {
  for (const r of records(s).filter(live)) {
    if (r.siteId === siteId) lose(s, r, 'The actual expedition support root was lost. Its pack and cargo cannot be refunded elsewhere.');
    else if (r.participantSiteId === siteId && r.status !== 'returning') beginReturn(s, r, true, 'The witness holding was lost; the same visiting body is returning.');
  }
}
export function evolutionExpeditionsView(s, api = {}, f = {}) {
  const available = ROUTES.filter(d => gated(s, d) && !records(s).some(r => r.expeditionId === d.id)).map(d => {
    const site = at(s, d.siteId), groups = groupsAvailable(s, 'player', null, site.id).filter(g => g.readiness >= .35).map(g => ({ id: g.id, formId: g.formId, bodies: g.capital.length, readiness: g.readiness, capital: totalCapital(g) }));
    const witnesses = (s.campaign?.daughters || []).filter(availableMind).map(x => ({ id: x.id, name: x.name, siteName: witnessHome(s, x)?.name || 'No surviving witness holding', disabledReason: witnessReason(s, x, site, api) }));
    const options = [];
    for (const g of groups) for (const kit of KITS) for (const participantId of [null, ...witnesses.filter(x => !x.disabledReason).map(x => x.id)]) options.push({ groupId: g.id, kitId: kit.id, participantId, cost: d.entry + kit.cost + d.provision + (participantId ? 24 : 0), disabledReason: startReason(s, d, g.id, kit.id, participantId, api) });
    return { id: d.id, name: d.name, siteId: d.siteId, siteName: site.name, opening: d.opening, entry: d.entry, provision: d.provision, groups, witnesses, kits: structuredClone(KITS), options, disabledReason: sourceReason(s, site, api) || (!groups.length ? 'Grow a body and move its actual group to this site. It must be free and at least 35% ready.' : '') };
  });
  const entries = records(s).map(r => {
    const d = find(ROUTES, r.expeditionId), g = group(s, r), stage = d.stages[r.stageIndex];
    const choices = r.status === 'encounter' ? stage.choices.map(o => ({ ...o, disabledReason: choiceReason(s, r, o, api) })) : [];
    return { ...structuredClone(r), name: d.name, siteName: at(s, r.siteId).name, participantName: mind(s, r.participantId)?.name || null, bodySurvives: !!g, currentBodies: g?.capital.length || 0, currentReadiness: g?.readiness || 0, encounter: r.status === 'encounter' ? { name: stage.name, scene: stage.scene, choices } : null, legName: r.work ? r.work.kind === 'prepare' ? 'Paid preparation' : r.work.kind === 'return' ? 'Return to the living root' : stage.name : null, reason: r.work ? evolutionExpeditionsProjectReason(s, { id: r.id }, api) || f?.evolutionExpeditionsRates?.[r.id]?.reason || r.reason : r.reason, journal: r.steps.map(x => ({ ...x, name: d.stages[x.stageIndex].name, text: find(d.stages[x.stageIndex].choices, x.choiceId).text })), lead: r.leadRecovered ? { id: d.lead, name: find(LIFE_DISCOVERIES, d.lead).name, cost: find(LIFE_DISCOVERIES, d.lead).cost, learned: !!known(s, d.lead) } : null };
  });
  return { visible: available.length > 0 || entries.length > 0, available, records: entries, heldMaterial: evolutionExpeditionsHeldMaterial(s) };
}
export function evolutionExpeditionsHistory(s) {
  return records(s).filter(r => r.steps.length || !live(r)).map(r => `${find(ROUTES, r.expeditionId).name}: ${r.status}; ${r.steps.length} linked encounters crossed by the actual ${r.groupId} group, ${r.cost} biomass committed, ${r.bodyLoss} embodied capital and ${r.bodySupplyLost} body-carried supply lost, ${r.refunded} supplies returned and ${r.cargoDelivered} physical biomass recovered.${r.participantId ? ` ${mind(s, r.participantId)?.name || r.participantId} kept an independent remote reading for ${r.participantPaid} paid biomass.` : ''}${r.leadRecovered ? ' The recovered evidence became a lead for separately paid research.' : ''}`);
}

/** Native receipts are validated against authored costs, chronology, physical
 * reservations and real harvest scars. Legacy history starts empty. */
export function restoreEvolutionExpeditions(raw, s, legacy = false) {
  if (legacy) return createEvolutionExpeditions();
  const fail = () => { throw new Error('Malformed persistent expedition record.'); };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || ![Object.prototype, null].includes(Object.getPrototypeOf(x)) || Object.keys(x).length !== keys.length || keys.some(k => !Object.hasOwn(x, k))) fail(); };
  const num = (x, lo = 0, hi = 1e12) => { if (!Number.isFinite(x) || x < lo - 1e-8 || x > hi + 1e-8) fail(); return x; };
  const integer = (x, lo, hi) => { num(x, lo, hi); if (!Number.isSafeInteger(x)) fail(); };
  const eq = (a, b) => { if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a - b) > 1e-6) fail(); };
  const text = x => { if (typeof x !== 'string' || x.length > 1500) fail(); };
  const time = (x, nullable = false) => x === null && nullable ? null : num(x, 0, s.elapsed);
  const keys = 'id expeditionId siteId ownerAtStart groupId formId initialCapital initialBodies reservationId participantId participantSiteId participantPaid kitId cost supplies suppliesSpent refunded provisionLost cargo cargoDelivered cargoLost harvested yielded bodyLoss bodySupplyLost readinessLost stageIndex steps flags work interruptions preparedAt returnStartedAt returnSupplies startedAt endedAt status retreat leadRecovered reason'.split(' ');
  shape(raw, ['version', 'serial', 'records']); if (raw.version !== 1) fail(); integer(raw.serial, 0, ROUTES.length);
  if (!Array.isArray(raw.records) || raw.records.length !== raw.serial) fail();
  const routes = new Set(), committedMinds = new Set(), committedBodies = new Set(); let paid = 0, previousStart = 0; const harvestedBySite = {};
  for (const [index, r] of raw.records.entries()) {
    shape(r, keys); const d = find(ROUTES, r.expeditionId), kit = find(KITS, r.kitId);
    if (!d || !kit || r.id !== `life-expedition-${index + 1}` || r.siteId !== d.siteId || !at(s, r.siteId) || routes.has(d.id)) fail(); routes.add(d.id);
    if (![null, ...Object.keys(s.campaign.factions)].includes(r.ownerAtStart)) fail();
    text(r.groupId); text(r.reservationId); text(r.formId); text(r.reason); if (![...CREATURES, ...LATE_CREATURES].some(x => x.id === r.formId)) fail();
    if (!/^g[1-9]\d*$/.test(r.groupId) || !/^q[1-9]\d*$/.test(r.reservationId) || Number(r.groupId.slice(1)) > s.forces.serial || Number(r.reservationId.slice(1)) > s.forces.serial) fail();
    if (!['preparing', 'encounter', 'working', 'returning', 'completed', 'retreated', 'lost'].includes(r.status) || typeof r.retreat !== 'boolean' || typeof r.leadRecovered !== 'boolean') fail();
    time(r.startedAt); time(r.endedAt, true); time(r.preparedAt, true); time(r.returnStartedAt, true);
    if (r.startedAt < previousStart) fail(); previousStart = r.startedAt;
    if (live(r) ? r.endedAt !== null : r.endedAt === null || r.endedAt < r.startedAt) fail();
    if (!known(s, d.knowledge) || known(s, d.knowledge).completedAt > r.startedAt || s.campaign.act < d.act || d.discovery && !s.discoveries.includes(d.discovery)) fail();
    if (d.mystery && !s.experienceWorld?.jobs.some(j => j.kind === 'survey' && j.target === d.mystery && j.status === 'complete' && j.endedAt <= r.startedAt)) fail();
    num(r.initialCapital, Number.MIN_VALUE); integer(r.initialBodies, 1, 2000);
    for (const k of ['cost','supplies','suppliesSpent','refunded','provisionLost','cargo','cargoDelivered','cargoLost','harvested','yielded','bodyLoss','bodySupplyLost','readinessLost','returnSupplies','participantPaid']) num(r[k]);
    if (r.participantId === null ? r.participantSiteId !== null || r.participantPaid !== 0 : typeof r.participantId !== 'string' || !mind(s, r.participantId) || !at(s, r.participantSiteId) || r.participantPaid !== 24) fail();
    if (r.participantId && r.participantPaid > (mind(s, r.participantId).earned || 0) + 1e-6) fail();
    eq(r.cost, d.entry + kit.cost + d.provision + r.participantPaid); paid += r.cost;
    integer(r.stageIndex, 0, d.stages.length);
    if (!Array.isArray(r.steps) || r.steps.length !== r.stageIndex || !Array.isArray(r.flags) || !Array.isArray(r.interruptions) || r.interruptions.length > 2) fail();
    if (r.interruptions.length && !['returning', 'retreated', 'lost'].includes(r.status) || r.retreat && !['returning', 'retreated', 'lost'].includes(r.status)) fail();
    if (r.preparedAt === null ? r.steps.length > 0 || ['encounter','working','completed'].includes(r.status) : r.preparedAt + 1e-8 < r.startedAt + kit.duration) fail();
    const flags = []; let spent = 0, bodyLoss = 0, bodySupplyLost = 0, readinessLost = 0, harvested = 0, yielded = 0, last = r.preparedAt ?? r.startedAt, casualties = 0;
    function validChoice(o, beforeFlags = flags) {
      if (!o || o.kit && o.kit !== r.kitId || o.form && o.form !== r.formId || o.witness && !r.participantId || o.needs?.some(f => !beforeFlags.includes(f))) fail();
    }
    for (const [i, step] of r.steps.entries()) {
      shape(step, [...'stageIndex choiceId startedAt endedAt supplies duration capitalLost carriedLost casualties readinessLost healed harvested yielded'.split(' '),...(step.rejectedWasteKg!==undefined?['rejectedWasteKg']:[])]);
      const o = find(d.stages[i].choices, step.choiceId); validChoice(o);
      if (step.stageIndex !== i || step.supplies !== o.supplies || step.duration !== o.duration) fail();
      time(step.startedAt); time(step.endedAt); if (step.startedAt < last || step.endedAt + 1e-8 < step.startedAt + o.duration) fail(); last = step.endedAt;
      num(step.capitalLost, 0); num(step.carriedLost, 0, 10000); integer(step.casualties, 0, o.casualty || 0); num(step.readinessLost, 0, o.injury || 0); num(step.healed, 0, o.heal || 0);
      if (!o.casualty && (step.capitalLost || step.carriedLost) || o.casualty && (!step.casualties || !step.capitalLost)) fail();
      eq(step.harvested, o.harvest || 0); if(step.rejectedWasteKg!==undefined)num(step.rejectedWasteKg,0,step.harvested*.8*.35);eq(step.yielded+(step.rejectedWasteKg||0), step.harvested * .8);
      spent += step.supplies; bodyLoss += step.capitalLost; bodySupplyLost += step.carriedLost; readinessLost += step.readinessLost; casualties += step.casualties; harvested += step.harvested; yielded += step.yielded;
      if (o.flag) flags.push(o.flag);
    }
    if (r.bodyLoss > r.initialCapital + 1e-6 || casualties > r.initialBodies || JSON.stringify(flags) !== JSON.stringify(r.flags)) fail();
    eq(r.bodyLoss, bodyLoss); eq(r.bodySupplyLost, bodySupplyLost); eq(r.readinessLost, readinessLost); eq(r.harvested, harvested); eq(r.yielded, yielded);
    harvestedBySite[r.siteId] = (harvestedBySite[r.siteId] || 0) + harvested;
    const validateWork = (w, interrupted) => {
      shape(w, ['kind','stageIndex','choiceId','supplies','duration','energy','attention','progress','startedAt', ...(interrupted ? ['endedAt'] : [])]);
      if (!['prepare','choice','return'].includes(w.kind) || w.stageIndex !== r.stageIndex) fail();
      time(w.startedAt); if (w.startedAt < last) fail(); const end = interrupted ? time(w.endedAt) : s.elapsed;
      num(w.progress, 0, Math.min(w.duration, end - w.startedAt)); if (w.progress >= w.duration) fail();
      let expected = { supplies: 0, duration: kit.duration, energy: 1, attention: 1 };
      if (w.kind === 'choice') { const o = find(d.stages[r.stageIndex]?.choices || [], w.choiceId); validChoice(o); expected = o; }
      else if (w.choiceId !== null) fail();
      if (w.kind === 'return') { expected = { supplies: r.returnSupplies, duration: 35, energy: 1, attention: 1 }; if (w.startedAt !== r.returnStartedAt) fail(); }
      if (w.kind === 'prepare' && (r.preparedAt !== null || r.stageIndex !== 0 || w.startedAt !== r.startedAt)) fail();
      for (const key of ['supplies','duration','energy','attention']) if (w[key] !== expected[key]) fail();
      if (w.kind === 'choice') spent += w.supplies;
      if (interrupted) last = w.endedAt;
    };
    for (const w of r.interruptions) validateWork(w, true);
    if (r.work !== null) validateWork(r.work, false);
    if (r.returnStartedAt !== null) { if (r.returnStartedAt < (r.preparedAt ?? r.startedAt) || r.returnStartedAt < (r.steps.at(-1)?.endedAt || 0)) fail(); eq(r.returnSupplies, Math.min(10, d.provision - spent)); spent += r.returnSupplies; }
    else if (r.returnSupplies || r.status === 'returning' || ['completed','retreated'].includes(r.status)) fail();
    eq(r.suppliesSpent, spent); eq(r.supplies + r.suppliesSpent + r.refunded + r.provisionLost, d.provision); eq(r.cargo + r.cargoDelivered + r.cargoLost, r.yielded);
    if (['preparing','working','returning'].includes(r.status) ? !r.work || r.work.kind !== ({preparing:'prepare',working:'choice',returning:'return'}[r.status]) : r.work !== null) fail();
    if (r.status === 'encounter' && r.stageIndex >= d.stages.length || r.status === 'completed' && (r.retreat || r.stageIndex !== d.stages.length) || r.status === 'retreated' && !r.retreat) fail();
    if (['completed','retreated'].includes(r.status) && (r.endedAt + 1e-8 < r.returnStartedAt + 35 || r.supplies || r.cargo || r.provisionLost || r.cargoLost)) fail();
    if (live(r) && (r.refunded || r.provisionLost || r.cargoDelivered || r.cargoLost)) fail();
    if (r.status === 'lost' && (r.supplies || r.cargo || r.refunded || r.cargoDelivered)) fail();
    const lead = r.status === 'completed' && r.steps.some(x => find(d.stages[x.stageIndex].choices, x.choiceId).lead); if (r.leadRecovered !== lead) fail();
    const reservation = find(s.forces.reservations, r.reservationId), g = group(s, r);
    if (g && (g.actorId !== 'player' || g.formId !== r.formId) && live(r)) fail();
    if (live(r)) {
      if (!reservation || reservation.kind !== 'exploration' || reservation.jobId !== r.id || reservation.siteId !== r.siteId || reservation.sourceId !== r.siteId || reservation.controllerId !== 'player' || reservation.actorId !== 'player' || reservation.createdAt !== r.startedAt || reservation.initialCapital !== r.initialCapital || JSON.stringify(reservation.groupIds) !== JSON.stringify([r.groupId])) fail();
      if (committedBodies.has(r.groupId) || r.participantId && committedMinds.has(r.participantId)) fail(); committedBodies.add(r.groupId); if (r.participantId) committedMinds.add(r.participantId);
    } else if (reservation) fail();
  }
  if (paid > s.stats.spent + 1e-6) fail();
  for (const [siteId, n] of Object.entries(harvestedBySite)) if (n > (s.mobility?.stripped?.[siteId]?.consumed || 0) + 1e-6) fail();
  return structuredClone(raw);
}
