import { groupsAvailable, validateOperation, launchOperation, forcesAction } from './forces.js';
import { CREATURES } from './content.js';
import { BLOCS } from './world-content.js';
import { LATE_CREATURES } from './late-content.js';
import { payCivicShare } from './civic-commitments.js';
import { CONTESTED_STRATEGY_RULES as R, CONTESTED_STRATEGY_OBJECTIVES as OBJECTIVES, CONTESTED_STRATEGY_CLAUSES as CLAUSES, CONTESTED_STRATEGY_SCENES as SCENES } from './contested-strategy-content.js';

const rows = x => Array.isArray(x) ? x : [];
const at = (s, id) => rows(s.sites).find(t => t.id === (typeof id === 'string' ? id : id?.id));
const now = s => s.elapsed || 0;
const sum = a => a.reduce((n, x) => n + x, 0);
const EPS = 1e-7;
const good = (message = '', extra = {}) => ({ ok: true, message, ...extra });
const bad = message => ({ ok: false, message, reason: message });
const activeOperation = o => o && ['moving', 'fighting', 'holding'].includes(o.status);
const livePlan = o => ['staging', 'approach', 'objective', 'hold', 'recovery', 'withdrawing'].includes(o.status);
const bound = a => ['active', 'partial-breach', 'withdrawing'].includes(a.status);
const own = (s, t, api = {}) => !!t?.owned && t.owner !== 'sibling' && !t.ruined && t.health > 0 && !rows(s.campaign?.daughters).some(d => ['entrusted','independent'].includes(d.status) && rows(d.holdings).includes(t.id)) && !api.authorityReason?.(s, t);
const HARMFUL = ['devouring','death','custody','ecological'];
const group = (s, id) => rows(s.forces?.groups).find(g => g.id === id);
const nativeOp = (s, id) => rows(s.forces?.operations).find(o => o.id === id);
const here = (g, siteId) => g?.location?.kind === 'site' && g.location.siteId === siteId;
const forceForm = id => [...CREATURES,...LATE_CREATURES].find(d => d.id === id);
const combatGroups = (s,siteId) => groupsAvailable(s,'player',null,siteId).filter(g => g.readiness >= .35 && (g.formId === 'warden' || (forceForm(g.formId)?.defense || 0) > 0)).sort((a,b) => b.readiness-a.readiness || capital(b)-capital(a));
const composition = (s,ids) => ids.map(id => group(s,id)).filter(Boolean).map(g => `${g.capital.length} ${forceForm(g.formId)?.name || 'defensive'} ${g.capital.length === 1 ? 'body' : 'bodies'}`).join(', ') || 'No defensive bodies assigned';
const capital = g => sum(rows(g?.capital));
const institution = (s, id) => rows(s.institutions?.projects).find(j => j.id === id);
const freight = (s, id) => rows(s.contestedFreight?.agreements).find(j => j.id === id);
const nativeAgreement = (s, id) => rows(s.governance?.agreements).find(a => a.id === id);
const inspection = (s, id) => rows(s.humanAgendas?.contracts).find(a => a.id === id);
const service = (s, id) => rows(s.hungerServices?.jobs).find(a => a.id === id) || institution(s, id);
const name = (s, id) => id === 'player' ? (s.name || 'Your body') : BLOCS.find(b => b.id === id)?.name || 'The named delegation';
const occupied = (s, id) => rows(s.forces?.occupations).some(o => o.siteId === id);
const independent = (s, actorId, siteIds) => !!s.campaign?.factions?.[actorId] && siteIds.some(id => { const t = at(s,id); return t?.owner === actorId && t.population > 0 && !occupied(s,id) && t.administration !== 'rule'; });
const proposalId = s => `contested-strategy-settlement-${(s.contestedStrategy?.serial || 0) + 1}`;
const opId = s => `contested-strategy-operation-${(s.contestedStrategy?.serial || 0) + 1}`;
const localCount = (s, siteId) => sum(rows(s.forces?.groups).filter(g => g.actorId === 'player' && here(g,siteId)).map(g => g.capital.length));
const spent = (s, amount) => { s.stats.spent += amount; };
const actionResult = q => ({ ok:q.ok, reason:q.reason || '', message:q.reason || '', ...q });
function log(s, siteId, kind, text, scene = null) {
  const m = s.contestedStrategy;
  m.history.push({ id:`contested-strategy-history-${++m.historySerial}`, siteId, at:now(s), kind, text, scene });
  if (m.history.length > R.historyLimit) m.history.shift();
}
export const createContestedStrategy = (s = {}) => ({ version:1, createdAt:now(s), lastTickAt:now(s), serial:0, historySerial:0, operations:[], settlements:[], history:[] });
export const contestedStrategyHeldMaterial = s => sum(rows(s.contestedStrategy?.operations).map(j => j.escrowSupport));
function paused(s) { return s.ending ? 'This life has ended.' : s.event ? 'Answer the current moment before changing a commitment.' : (s.campaign?.act || 1) < 3 ? 'Reach the civic theaters before making these commitments.' : ''; }
function operationSpec(j) { return { actorId:'player', kind:OBJECTIVES[j.objective].kind, sourceId:j.sourceId, siteId:j.targetId, groupIds:[...j.groupIds], support:j.support, withdrawAt:j.withdrawAt }; }
function objectiveReceipt(s, objective, sourceId, targetId, id = null) {
  if (['conquest','tribute'].includes(objective)) return { id:null, baseline:0, goal:0, reason:'' };
  if (objective === 'rescue') {
    const j = id ? institution(s,id) : rows(s.institutions?.projects).find(j => ['evacuation','shelter_evacuation'].includes(j.kind) && j.siteId === targetId && j.status === 'building');
    if (!j || !['evacuation','shelter_evacuation'].includes(j.kind) || j.siteId !== targetId || j.status !== 'building' || j.plannedPopulation <= j.movedPopulation) return { reason:'Choose an actual paid civic evacuation still moving willing residents from the protected site.' };
    return { id:j.id, baseline:j.movedPopulation, goal:j.plannedPopulation-j.movedPopulation, reason:'' };
  }
  const j = id ? freight(s,id) : rows(s.contestedFreight?.agreements).find(j => j.targetId === targetId && j.siteId === sourceId && j.kind === 'provisions' && ['active','held'].includes(j.status));
  if (!j || j.targetId !== targetId || j.siteId !== sourceId || j.kind !== 'provisions' || !['active','held'].includes(j.status)) return { reason:'Choose a real funded provisions route between these exact bodies. Its future deliveries, not a forecast, prove this objective.' };
  return { id:j.id, baseline:j.delivered, goal:Math.min(OBJECTIVES[objective].amount,Math.max(.25,(j.rate || .05)*(objective === 'relief' ? 120 : 90))), reason:'' };
}
function planQuote(s, p, api) {
  const objective = p.objective || 'conquest', sourceId = p.sourceId || s.selectedSite, targetId = p.targetId || sourceId;
  const source = at(s,sourceId), target = at(s,targetId), groupIds = Array.isArray(p.groupIds) ? p.groupIds : [], budget = p.budget ?? 140, reserve = p.reserve ?? 40,
    withdrawAt = p.withdrawAt ?? .5, minReadiness = p.minReadiness ?? .35, maxSeconds = p.maxSeconds ?? 600, holdSeconds = p.holdSeconds ?? 30;
  const termsCost = objective === 'tribute' ? 30 : 0, support = budget-R.stagingCost, sourceCost = budget;
  const q = { objective, sourceId, targetId, groupIds:[...rows(groupIds)], budget, reserve, withdrawAt, minReadiness, maxSeconds, holdSeconds, support, sourceCost, termsCost, cost:budget, duration:R.stagingSeconds, payer:source?.name || 'Named source', confirmation:['conquest','tribute'].includes(objective), receiptId:null, receiptBaseline:0, receiptGoal:0, initialCapital:0 };
  let reason = paused(s);
  reason ||= !Object.hasOwn(OBJECTIVES,objective) ? 'Choose a bounded theater objective.' : !own(s,source,api) ? 'Stage from a surviving body under your command.' : !target?.discovered || target.act > s.campaign.act || target.act >= 5 ? 'Choose an observed Earth theater within reach.' : '';
  if (!reason && (rows(s.contestedStrategy?.operations).length >= R.planLimit || rows(s.contestedStrategy?.operations).some(j => livePlan(j) && (j.sourceId === sourceId && j.targetId === targetId || j.groupIds.some(id => groupIds.includes(id)))))) reason = 'This theater or one of its groups already has a bounded plan. Let it finish or withdraw it.';
  if (!reason && (!Array.isArray(p.groupIds) || !groupIds.length || groupIds.length > 16 || new Set(groupIds).size !== groupIds.length)) reason = groupIds.length ? 'Choose up to sixteen distinct formations.' : `Grow defensive bodies at ${source?.name || 'this source'}, or move ready formations here from Operations, then choose this plan.`;
  if (!reason && (!Number.isFinite(budget) || support < (objective === 'tribute' ? 50 : 20) || support > 2000 || !Number.isFinite(reserve) || reserve < 0 || reserve > 1000000 || !Number.isFinite(withdrawAt) || withdrawAt < .1 || withdrawAt > .9 || !Number.isFinite(minReadiness) || minReadiness < .35 || minReadiness > .9 || !Number.isFinite(maxSeconds) || maxSeconds < 60 || maxSeconds > 1800 || !Number.isFinite(holdSeconds) || holdSeconds < 10 || holdSeconds > 180)) reason = 'Choose finite bounded supply, reserve, readiness, withdrawal and duration limits.';
  if (!reason && source.biomass + EPS < sourceCost+reserve) reason = `Keep ${sourceCost+reserve} biomass at ${source.name}: ${sourceCost} committed once and ${reserve} retained locally.`;
  if (!reason && termsCost && !api.contestedStrategyDischarge) reason = 'The formations need a way to unload thirty carried biomass at the captured place before funding its terms.';
  if (!reason) {
    const available = groupsAvailable(s,'player',null,sourceId);
    if (groupIds.some(id => !available.some(g => g.id === id && g.readiness+EPS >= minReadiness))) reason = 'Each group must be free, physically at the source, and above your readiness threshold.';
  }
  if (!reason && (!api.reserveForceGroups || !api.releaseForceGroups || !api.reservedForceStatus)) reason = 'The ordinary physical reservation service is unavailable.';
  if (!reason) { const r = objectiveReceipt(s,objective,sourceId,targetId,p.receiptId); reason = r.reason; q.receiptId = r.id; q.receiptBaseline = r.baseline; q.receiptGoal = r.goal; }
  if (!reason) { const v = validateOperation(s,operationSpec(q),api); reason = v.ok ? '' : v.message; }
  if (!reason) reason = contestedStrategyOperationReason(s,operationSpec(q));
  if (objective === 'tribute') {
    q.prerequisite = {tab:'map',siteId:targetId,label:'Inspect destination power and growth'};
    if (occupied(s,targetId)) { reason = 'This place is already occupied. Set its services and extraction in Relations instead of capturing it again.'; q.prerequisite = {tab:'relations',section:'governance-terms',siteId:targetId,label:'Set local service and extraction terms'}; }
  }
  q.initialCapital = sum(groupIds.map(id => capital(group(s,id))));
  return { ...q, ok:!reason, reason, costLabel:`${sourceCost} biomass at ${source?.name || 'source'}${termsCost ? `, including ${termsCost} for local tribute work if enough stores survive` : ''}; keep ${reserve} local reserve.${termsCost ? ' The destination must power its stationed bodies, steady services and one additional work energy; any extra power growth needs separate local funding.' : ''} No automatic reinforcements.` };
}
function releaseStage(s,j,api) {
  if (j.reservationId) api.releaseForceGroups(s,j.reservationId);
  j.reservationId = null;
  if (j.escrowSupport) {
    const source = at(s,j.sourceId);
    if (own(s,source,api)) source.biomass += j.escrowSupport;
    else { s.stats.lost += j.escrowSupport; j.escrowLost += j.escrowSupport; }
    j.escrowSupport = 0;
  }
}
function stopPlan(s,j,api,reason,success = false) {
  if (j.status === 'staging') releaseStage(s,j,api);
  const o = nativeOp(s,j.operationId);
  if (activeOperation(o)) forcesAction(s,'operation-withdraw',{id:o.id},api);
  j.status = 'recovery'; j.success = success; j.reason = reason; j.recoveryStartedAt = now(s);
  log(s,j.targetId,'recovery',reason,SCENES.recovery);
}
function observePlan(s,j) {
  const o = nativeOp(s,j.operationId);
  j.losses = Math.max(j.losses,o?.losses || 0);
  j.survivingCapital = sum(j.groupIds.map(id => capital(group(s,id))));
  j.carriedSupply = sum(j.groupIds.map(id => group(s,id)?.biomass || 0));
  if (j.receiptId && j.receiptStartedAt !== null) {
    const r = j.objective === 'rescue' ? institution(s,j.receiptId) : freight(s,j.receiptId);
    const delivered = j.objective === 'rescue' ? r?.movedPopulation : r?.delivered;
    if (Number.isFinite(delivered)) j.delivered = Math.max(j.delivered,delivered-j.receiptBaseline);
  }
}
function tickPlan(s,j,f,dt,api) {
  observePlan(s,j);
  if (['recovery','withdrawing'].includes(j.status)) {
    const travelling = j.groupIds.some(id => group(s,id)?.location?.kind === 'travel');
    if (!travelling) { j.status = j.success ? 'completed' : 'withdrawn'; j.endedAt = now(s); log(s,j.targetId,j.status,`${OBJECTIVES[j.objective].name}: ${j.reason}`); }
    return;
  }
  if (now(s)-j.startedAt >= j.maxSeconds) { stopPlan(s,j,api,'The agreed time limit is reached. The campaign ends; check the surviving formations and the supplies they still carry.'); return; }
  if (j.status === 'staging') {
    const source = at(s,j.sourceId), r = api.reservedForceStatus(s,j.reservationId);
    if (!own(s,source,api) || !r?.ok) { stopPlan(s,j,api,r?.reason || 'The staging source no longer supports this commitment.'); return; }
    if (source.biomass + EPS < j.reserve) { stopPlan(s,j,api,'The retained source reserve fell below the player-set floor.'); return; }
    if (r.groups.some(g => g.readiness+EPS < j.minReadiness)) { stopPlan(s,j,api,'A staged formation fell below the player-set readiness floor.'); return; }
    if ((f.siteRates?.[j.sourceId]?.maintenanceFactor || 0) < .9) { j.reason = 'Restore actual source maintenance before the paid staging work can progress.'; return; }
    j.stageProgress = Math.min(R.stagingSeconds,j.stageProgress+dt); j.reason = 'Paid preparation is underway; no second staging order is needed.';
    if (j.stageProgress < R.stagingSeconds) return;
    const probe = structuredClone(s); probe.forces.reservations = probe.forces.reservations.filter(r => r.id !== j.reservationId); at(probe,j.sourceId).biomass += j.escrowSupport;
    const q = validateOperation(probe,operationSpec(j),api);
    if (!q.ok) { stopPlan(s,j,api,q.message); return; }
    releaseStage(s,j,api);
    const result = launchOperation(s,operationSpec(j),api);
    if (!result.ok) { stopPlan(s,j,api,result.message); return; }
    j.operationId = result.operationId; j.launchedAt = now(s); j.status = 'approach'; j.reason = 'Your reserved formations leave with the supplies set aside for this campaign.';
    log(s,j.targetId,'approach',j.reason,OBJECTIVES[j.objective].scene); return;
  }
  const o = nativeOp(s,j.operationId);
  if (!o) { stopPlan(s,j,api,'The formation’s campaign record is missing. This objective cannot be confirmed.'); return; }
  const survivors = j.groupIds.map(id => group(s,id)).filter(Boolean);
  if (!survivors.length || j.survivingCapital+EPS < j.initialCapital*j.withdrawAt || survivors.some(g => g.readiness+EPS < j.minReadiness)) { stopPlan(s,j,api,'The player-set surviving-capital or readiness threshold is reached.'); return; }
  if (!own(s,at(s,j.sourceId),api) || at(s,j.sourceId).biomass+EPS < j.reserve) { stopPlan(s,j,api,'The supporting body or retained reserve no longer meets the committed order.'); return; }
  if (o.status === 'moving') { j.status = 'approach'; j.reason = o.reason || 'Actual formations are still travelling to the named objective.'; return; }
  if (!activeOperation(o) && o.status !== 'won') { stopPlan(s,j,api,o.reason || 'The ordinary operation ended without fulfilling the objective.'); return; }
  if (!survivors.every(g => here(g,j.targetId))) { stopPlan(s,j,api,'Surviving formations no longer hold the named destination.'); return; }
  if (j.status === 'approach') j.status = 'objective';
  if (j.receiptId && j.receiptStartedAt === null) {
    const r = j.objective === 'rescue' ? institution(s,j.receiptId) : freight(s,j.receiptId), delivered = j.objective === 'rescue' ? r?.movedPopulation : r?.delivered;
    if (!r || !Number.isFinite(delivered) || j.objective === 'rescue' && r.plannedPopulation <= delivered) { stopPlan(s,j,api,'The named convoy finished before these guards arrived; its earlier arrivals cannot fulfill this protection order.'); return; }
    j.receiptBaseline = delivered; if (j.objective === 'rescue') j.receiptGoal = r.plannedPopulation-delivered; j.receiptStartedAt = now(s); j.delivered = 0;
  }
  const conquest = ['conquest','tribute'].includes(j.objective);
  if (conquest && (o.status !== 'won' || !rows(s.forces?.occupations).some(r => r.siteId === j.targetId && r.actorId === 'player'))) { j.reason = o.reason || 'The ordinary supplied battle has not secured ordinary authority.'; return; }
  if (!conquest && j.delivered+EPS < j.receiptGoal) { j.reason = `${j.delivered.toFixed(j.objective === 'rescue' ? 0 : 1)} of ${j.receiptGoal} additional ${j.objective === 'rescue' ? 'willing residents' : 'kg of provisions'} arrived on the exact paid undertaking.`; return; }
  if (j.objective === 'tribute' && !j.termsCompletedAt) {
    if (!j.termsJobId) {
      if (!j.termsDelivered) {
        const delivery = api.contestedStrategyDischarge?.(s,{planId:j.id,operationId:j.operationId,amount:30});
        if (!delivery?.ok || j.termsDelivered !== 30) { stopPlan(s,j,api,delivery?.message || 'The surviving force cannot deliver the thirty biomass needed for local tribute terms.'); return; }
      }
      const before = new Set(rows(s.dominion?.jobs).map(x => x.id));
      const result = api.command?.(s,'dominion-terms',{siteId:j.targetId,terms:{service:'steady',extraction:35,autonomy:'local'}});
      if (!result?.ok) { j.reason = result?.message || 'The ordinary local tribute terms command is unavailable.'; return; }
      const work = rows(s.dominion?.jobs).find(x => !before.has(x.id) && x.siteId === j.targetId && x.kind === 'terms');
      if (!work) { stopPlan(s,j,api,'No exact paid ordinary terms project was returned.'); return; }
      j.termsJobId = work.id; j.termsPaid = work.cost; j.termsStartedAt = work.startedAt;
    }
    if (!rows(s.dominion?.jobs).some(work => work.id === j.termsJobId) && j.termsCompletedAt === null) { stopPlan(s,j,api,'The funded local terms were cancelled or lost before completion. Existing occupation and all surviving formations remain.'); return; }
    const workReason = f.dominionRates?.[j.termsJobId]?.reason || '';
    j.reason = workReason ? `${workReason}. Inspect ${at(s,j.targetId)?.name || 'the destination'}: the guards, steady services and terms work all need local power; building more power also needs local biomass and enough energy to grow.` : 'The paid terms are being worked through. Keep the local garrison supplied and the services powered until they finish.'; return;
  }
  if (j.status !== 'hold') { j.status = 'hold'; log(s,j.targetId,'hold','The objective is met. Surviving guards now begin the promised watch.',SCENES.hold); }
  if ((f.siteRates?.[j.targetId]?.maintenanceFactor ?? 0) < .5) { j.holdProgress = 0; j.reason = 'The destination cannot sustain the promised hold. Restore its real support.'; return; }
  j.holdProgress = Math.min(j.holdSeconds,j.holdProgress+dt); j.reason = `Holding the fulfilled objective for ${Math.ceil(j.holdSeconds-j.holdProgress)} more supplied seconds.`;
  if (j.holdProgress >= j.holdSeconds) stopPlan(s,j,api,'The objective and promised watch are complete. The guards report their remaining strength and supplies; the local government keeps its own account.',true);
}
export function contestedStrategyNativeCompleted(s,kind,job) {
  if (s.ending || kind !== 'terms' || job?.kind !== 'terms' || job.progress !== job.duration) return;
  for (const j of rows(s.contestedStrategy?.operations)) if (livePlan(j) && j.objective === 'tribute' && j.termsJobId === job.id && j.targetId === job.siteId && job.terms?.extraction === 35 && job.terms?.service === 'steady' && job.terms?.autonomy === 'local') j.termsCompletedAt = now(s);
}

const actorLimits = (s,actorId) => {
  const harmful = rows(s.humanAgendas?.evidence).filter(e => e.actorId === actorId && HARMFUL.includes(e.kind)).length;
  return { extraction:Math.max(.15,(actorId === 'combine' ? .65 : .35) - Math.min(.2,harmful*.05)), military:actorId === 'combine' ? 4 : 2 };
};
function referenceFor(s,type,actorId,siteId) {
  if (type === 'transit') return rows(s.governance?.agreements).find(a => a.status === 'active' && a.participants.includes(actorId) && a.siteIds.includes(siteId) && (a.rights.access || a.rights.transit))?.id || null;
  if (type === 'inspection') return rows(s.humanAgendas?.contracts).find(c => c.actorId === actorId && c.siteId === siteId && c.status === 'cooperating')?.id || null;
  if (type === 'funded-service') return [...rows(s.hungerServices?.jobs),...rows(s.institutions?.projects)].find(j => j.siteId === siteId && j.status === 'active' && (!j.actorId || j.actorId === actorId) && !['evacuation','shelter_evacuation'].includes(j.kind))?.id || null;
  return null;
}
function packageFor(s,siteIds,actorIds,counter = false) {
  return actorIds.flatMap(actorId => {
    const siteId = siteIds.find(id => at(s,id)?.owner === actorId), limits = actorLimits(s,actorId);
    return Object.keys(CLAUSES).map(type => ({type,siteId,actorId,limit:type === 'extraction' ? (counter ? limits.extraction : .65) : type === 'military-limit' ? (counter ? limits.military : 6) : type === 'dispute' ? R.noticeSeconds : 0,referenceId:referenceFor(s,type,actorId,siteId)}));
  });
}
function normalizeClauses(s,raw,siteIds,actorIds) {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > R.clauseLimit) return bad('Choose one to twenty-four concrete clauses.');
  const seen = new Set(), clauses = [];
  for (const c of raw) {
    if (!c || typeof c !== 'object' || Array.isArray(c) || Object.keys(c).some(k => !['type','siteId','actorId','limit','referenceId'].includes(k)) || !Object.hasOwn(CLAUSES,c.type) || !siteIds.includes(c.siteId) || !actorIds.includes(c.actorId) || at(s,c.siteId)?.owner !== c.actorId) return bad('Each clause needs its actual named civic actor and one of that actor’s scoped places.');
    const key = `${c.type}:${c.siteId}:${c.actorId}`;
    if (seen.has(key)) return bad('The package repeats an identical clause.'); seen.add(key);
    const limit = c.limit ?? (c.type === 'dispute' ? R.noticeSeconds : 0);
    if (!Number.isFinite(limit) || c.type === 'extraction' && (limit < 0 || limit > 1) || c.type === 'military-limit' && (!Number.isInteger(limit) || limit < 0 || limit > 32) || c.type === 'dispute' && limit !== R.noticeSeconds || !['extraction','military-limit','dispute'].includes(c.type) && limit !== 0) return bad('Use a fraction from zero to one, a whole body limit, and the fixed thirty-second notice.');
    if (c.referenceId !== undefined && c.referenceId !== null && (typeof c.referenceId !== 'string' || c.referenceId.length > 100)) return bad('Existing proof must name an exact existing receipt.');
    clauses.push({type:c.type,siteId:c.siteId,actorId:c.actorId,limit,referenceId:c.referenceId ?? referenceFor(s,c.type,c.actorId,c.siteId)});
  }
  return good('',{clauses});
}
function actorReplies(s,a) {
  return a.actorIds.map(actorId => {
    const ownClauses = a.clauses.filter(c => c.actorId === actorId), limits = actorLimits(s,actorId), demanded = Object.keys(CLAUSES), missing = demanded.filter(type => !ownClauses.some(c => c.type === type));
    const refused = !independent(s,actorId,a.siteIds) || s.campaign.factions[actorId].relation < -60;
    const changes = ownClauses.filter(c => c.type === 'extraction' && c.limit > limits.extraction+EPS || c.type === 'military-limit' && c.limit > limits.military);
    return {actorId,response:refused ? 'refuse' : missing.length || changes.length ? 'counteroffer' : 'accept',extractionLimit:limits.extraction,militaryLimit:limits.military,missing,
      reason:refused ? `${name(s,actorId)} refuses while independent local authority is absent or relations remain below -60.` : missing.length || changes.length ? `${name(s,actorId)} requires ${Math.round(limits.extraction*100)}% maximum extraction, at most ${limits.military} player bodies, and explicit protection, inspection, working services, passage and remedy.` : `${name(s,actorId)} agrees if the named permissions, inspections and services are in place and each delegation pays its share. Earlier disputes stay on record.`};
  });
}
function clauseReason(s,c,a,api = {}) {
  const t = at(s,c.siteId);
  if (!t || !independent(s,c.actorId,[c.siteId])) return 'The named independent civic authority no longer survives at this place.';
  if (c.type === 'transit') {
    const r = nativeAgreement(s,c.referenceId);
    return !r || r.status !== 'active' || !r.participants.includes(c.actorId) || !r.siteIds.includes(c.siteId) || !(r.rights.access || r.rights.transit) ? `At ${t.name}, agree passage with ${name(s,c.actorId)} in Others → Local rights & delegated powers before signing these terms.` : '';
  }
  if (c.type === 'inspection') {
    const r = inspection(s,c.referenceId);
    return !r || r.actorId !== c.actorId || r.siteId !== c.siteId || r.status !== 'cooperating' || r.reason || r.lastInspectedAt === null || now(s)-r.lastInspectedAt > 1 ? `At ${t.name}, open or restore a safeguard in Others → Human plans & safeguards. Keep inspections funded, then agree local cooperation.` : '';
  }
  if (c.type === 'funded-service') {
    const r = service(s,c.referenceId);
    return !r || r.siteId !== c.siteId || r.actorId && r.actorId !== c.actorId || r.status !== 'active' || r.reason || (r.serviceSeconds ?? r.uptime ?? 0) <= 0 ? `At ${t.name}, fund or restore the promised works in Others → Civic projects, or a public service in Life. Let it finish and operate with power and upkeep.` : '';
  }
  if (c.type === 'military-limit') {
    if (localCount(s,c.siteId) > c.limit) return `The actual stationed player bodies exceed the agreed limit of ${c.limit}.`;
    if (rows(s.forces?.operations).some(o => activeOperation(o) && a.participants.includes(o.actorId) && o.targetId === c.siteId && o.kind !== 'defend')) return 'A named signatory has an actual offensive operation against this protected place.';
  }
  if (c.type === 'extraction' && (s.dominion?.regions?.[c.siteId]?.extraction || 0)/100 > c.limit+EPS && s.dominion?.regions?.[c.siteId]?.termsAt != null) return `At ${t.name}, lower extraction in Others → Territory terms to the agreed ceiling before signing.`;
  if (c.type === 'protected-people') {
    if (s.campaign?.policies?.feed === 'consume') return 'Change the body-wide consumption policy before promising to protect this community and its living ground.';
    const destructive = rows(s.dominion?.jobs).some(j => j.siteId === c.siteId && ['consume','appropriate'].includes(j.kind)) || rows(s.hungerSwarm?.jobs).some(j => j.siteId === c.siteId && ['harvest','convert','assimilate'].includes(j.kind) && j.status==='building') || rows(s.hungerDomains?.jobs).some(j => j.siteId === c.siteId && ['harvest','convert'].includes(j.mode) && ['survey','foothold','working'].includes(j.status));
    if (rows(s.swarmRaids?.records).some(r=>r.targetId===c.siteId&&r.remaining>0&&!['rescuing','rescued','released'].includes(r.status))) return 'Return or release the living captives from this community before promising protection.';
    if (destructive) return 'Resolve the already committed destructive work before promising protection.';
    if (rows(s.forces?.operations).some(o => activeOperation(o) && a.participants.includes(o.actorId) && o.targetId === c.siteId && o.kind !== 'defend')) return 'An active signatory attack contradicts the protected-people clause.';
    const harmful = rows(s.humanAgendas?.evidence).find(e => e.siteId === c.siteId && e.actorId === c.actorId && (e.series?.lastAt ?? e.occurredAt ?? 0) > Math.max(a.ratifiedAt ?? now(s),c.remediedAt ?? 0) && HARMFUL.includes(e.kind));
    if (harmful && !rows(s.humanAgendas?.contracts).some(r => r.actorId === c.actorId && r.siteId === c.siteId && r.status === 'cooperating' && r.openedAt > (harmful.series?.lastAt ?? harmful.occurredAt) && !r.reason && r.lastInspectedAt !== null && now(s)-r.lastInspectedAt <= 1)) return `Existing witnessed conduct ${harmful.id} contradicts the protection; prior evidence remains unchanged.`;
  }
  return '';
}
function settlementQuote(s,p,api) {
  const sourceId = p.sourceId || s.selectedSite, source = at(s,sourceId), siteIds = p.siteIds || [], actorIds = p.actorIds || [];
  let reason = paused(s) || (!own(s,source,api) ? 'Choose a surviving commanded body to pay for this meeting.' : '');
  if (!reason && (!Array.isArray(siteIds) || !siteIds.length || siteIds.length > 6 || new Set(siteIds).size !== siteIds.length || siteIds.some(id => !at(s,id)?.discovered || at(s,id).act > s.campaign.act || at(s,id).act >= 5))) reason = 'Name one to six observed Earth places.';
  if (!reason && (!Array.isArray(actorIds) || actorIds.length < 2 || actorIds.length > 3 || new Set(actorIds).size !== actorIds.length || actorIds.some(id => !independent(s,id,siteIds)))) reason = 'A multilateral settlement needs at least two actual independent civic actors besides you, with their own surviving scoped places.';
  if (!reason && (rows(s.contestedStrategy?.settlements).length >= R.settlementLimit || rows(s.contestedStrategy?.settlements).some(a => !['withdrawn','declined'].includes(a.status) && a.siteIds.some(id => siteIds.includes(id))))) reason = 'Resolve the existing settlement at these places before opening another.';
  if (!reason && source.biomass < R.negotiationCost) reason = 'The named source must pay twelve biomass for this bounded negotiation.';
  const normalized = !reason ? normalizeClauses(s,p.clauses || packageFor(s,siteIds,actorIds),siteIds,actorIds) : null;
  if (normalized && !normalized.ok) reason = normalized.message;
  const clauses = normalized?.clauses || [];
  const replies = reason ? [] : actorReplies(s,{siteIds,actorIds,clauses});
  return {ok:!reason,reason,sourceId,siteIds:[...rows(siteIds)],actorIds:[...rows(actorIds)],clauses,replies,cost:R.negotiationCost,duration:0,payer:source?.name,costLabel:'12 biomass from the named source to negotiate; ratification is a separate paid commitment.'};
}
function clauseNext(c) {
  if (!c) return null;
  const route = c.type === 'inspection' ? {tab:'relations',section:'governance-human-agendas',label:'Arrange inspections and local safeguards'} : c.type === 'funded-service' ? {tab:'relations',section:'governance-institutions',label:'Fund or restore these civic works'} : c.type === 'transit' ? {tab:'relations',section:'governance-civic-powers',label:'Agree local passage rights'} : c.type === 'military-limit' ? {tab:'operations',label:'Review stationed formations'} : c.type === 'extraction' ? {tab:'relations',section:'governance-terms',label:'Review local extraction terms'} : {tab:'life',section:'life-politics-section',label:'Review your feeding and protection choices'};
  return {...route,siteId:c.siteId};
}
function ratifyQuote(s,a,api) {
  const cost = R.ratificationBase+a.actorIds.length*R.ratificationShare, source = at(s,a.sourceId);
  let reason = !['proposed','counteroffered'].includes(a.status) ? 'This exact offer is no longer open for ratification.' : !own(s,source,api) ? 'The original paying body no longer has command authority.' : source.biomass < cost ? `Keep ${cost} biomass at the original source for ratification.` : '';
  const replies = actorReplies(s,a);
  if (!reason) reason = replies.find(r => r.response !== 'accept')?.reason || '';
  if (!reason) reason = a.actorIds.some(id => s.campaign.factions[id].biomass < R.civicShare) ? 'Each real civic participant must have six unpledged biomass for its independent delegation.' : '';
  const blockedClause = a.clauses.find(c => clauseReason(s,c,a,api));
  if (!reason && blockedClause) reason = clauseReason(s,blockedClause,a,api);
  return {ok:!reason,reason,prerequisite:blockedClause ? clauseNext(blockedClause) : null,cost,civicCost:R.civicShare*a.actorIds.length,duration:0,payer:source?.name,replies,costLabel:`${cost} source biomass and ${R.civicShare} from each named civic treasury. Existing ordinary projects keep their own costs.`};
}
function liveClauseRows(s) { return rows(s.contestedStrategy?.settlements).filter(bound).flatMap(a => a.clauses.map(c => ({a,c}))); }
function commercialBreach(s,a,siteId) {
  if (a.status === 'withdrawing') return true;
  const notice = a.clauses.find(c => c.type === 'dispute' && c.siteId === siteId)?.limit ?? R.noticeSeconds;
  return a.clauses.some(c => c.siteId === siteId && c.status === 'breached' && now(s)-c.breachedAt+EPS >= notice);
}
/** A narrow commercial restriction, never a substitute for ordinary permission. */
export function contestedStrategyAccessReason(s,{actorId='player',siteId,purpose} = {}) {
  if (actorId !== 'player' || !['trade','production','transit','extraction','local-works'].includes(purpose)) return '';
  const a = rows(s.contestedStrategy?.settlements).find(a => bound(a) && a.siteIds.includes(siteId) && commercialBreach(s,a,siteId));
  return a ? 'This named settlement suspends new commercial cooperation after an unresolved clause breach or withdrawal notice. Care, inspection and protected departure remain open.' : '';
}
export function contestedStrategyEffects(s,site) {
  const id = typeof site === 'string' ? site : site?.id;
  return { extractionMultiplier:liveClauseRows(s).filter(({c}) => c.siteId === id && c.type === 'extraction').reduce((n,{c}) => Math.min(n,c.limit),1) };
}
export function contestedStrategyOperationReason(s,spec = {}) {
  const actorId = spec.actorId || 'player', siteId = spec.targetId || spec.siteId;
  for (const {a,c} of liveClauseRows(s)) if (a.participants.includes(actorId) && c.siteId === siteId) {
    if (spec.kind !== 'defend' && ['protected-people','military-limit'].includes(c.type)) return 'The exact multilateral clause prohibits this signatory’s offensive operation here. Withdraw from the agreement openly before ending its protections.';
    if (actorId === 'player' && c.type === 'military-limit') {
      const entering = sum(rows(spec.groupIds).map(id => here(group(s,id),siteId) ? 0 : rows(group(s,id)?.capital).length));
      if (localCount(s,siteId)+entering > c.limit) return `The agreed ceiling permits at most ${c.limit} actual player bodies at this place.`;
    }
  }
  return '';
}
export function contestedStrategyGuard(s,action,p = {},api = {}) {
  if (typeof action !== 'string' || action.startsWith('contested-strategy-')) return '';
  const siteId = p.siteId || p.targetId || s.selectedSite;
  if (action === 'policy-feed' && ['consume','devour'].includes(p.id || p.policy || p.value) && liveClauseRows(s).some(({c}) => ['protected-people','extraction'].includes(c.type))) return 'Global civilian consumption contradicts a binding protected-people package. End that settlement openly before changing this policy.';
  if (action === 'operation') return contestedStrategyOperationReason(s,{...p,kind:p.kind || p.id});
  if (action === 'group-move') {
    const g = group(s,p.groupId || p.id);
    for (const {c} of liveClauseRows(s)) if (c.type === 'military-limit' && c.siteId === siteId && g?.actorId === 'player' && !here(g,siteId) && localCount(s,siteId)+g.capital.length > c.limit) return 'The actual arriving bodies would exceed the settlement’s military ceiling. Leaving remains permitted.';
  }
  if (action === 'dominion-terms') {
    const limit = contestedStrategyEffects(s,siteId).extractionMultiplier, extraction = (p.terms?.extraction ?? p.extraction ?? 35)/100;
    if (extraction > limit+EPS) return 'These new extraction terms exceed the binding multilateral ceiling.';
  }
  const destructive = ['life-incorporation-feed','dominion-consume','dominion-appropriate','life-hunger-marine-harvest','life-hunger-marine-convert','life-hunger-swarm-harvest','life-hunger-swarm-convert','life-hunger-swarm-assimilate','life-hunger-swarm-breach','life-world-mind-end','strip','strip-harvest','mobility-strip'].includes(action) || action === 'life-incorporation-incorporate' && p.mode === 'forced' || action === 'life-world-mind-preserve' && p.mode === 'compelled' || action === 'life-hunger-domain-start' && ['harvest','convert'].includes(p.mode) || action === 'life-planet-policy' && p.policy === 'strip';
  if (destructive && liveClauseRows(s).some(({c}) => c.siteId === siteId && ['protected-people','extraction'].includes(c.type))) return 'The named settlement protects people and bounded extraction here. End it openly, including its notice, before undertaking this destructive action.';
  return '';
}

export function contestedStrategyActionQuote(s,action,p = {},api = {}) {
  if (typeof action !== 'string' || !action.startsWith('contested-strategy-')) return null;
  if (!p || typeof p !== 'object' || Array.isArray(p)) return bad('Choose a concrete commitment payload.');
  const base = paused(s); if (base) return bad(base);
  if (!s.contestedStrategy) return bad('The prospective theater record is unavailable.');
  if (action === 'contested-strategy-plan') return planQuote(s,p,api);
  if (action === 'contested-strategy-propose') return settlementQuote(s,p,api);
  if (action === 'contested-strategy-withdraw') {
    const j = s.contestedStrategy.operations.find(j => j.id === p.id);
    return j && livePlan(j) && !['recovery','withdrawing'].includes(j.status) ? good('The ordinary operation withdraws; survivors keep unused supply.',{cost:0}) : bad('Choose a live theater commitment that is not already returning.');
  }
  const a = s.contestedStrategy.settlements.find(a => a.id === p.id);
  if (!a) return bad('Choose an existing named settlement.');
  if (action === 'contested-strategy-counteroffer') {
    const reason = !['proposed','counteroffered'].includes(a.status) ? 'This package is no longer being negotiated.' : a.revision >= 3 ? 'This bounded negotiation has used its three revisions. Decline it before opening another.' : actorReplies(s,a).some(r => r.response === 'refuse') ? 'A participant refuses. Restore its actual independent position or relations before returning.' : '';
    return {ok:!reason,reason,cost:0,clauses:packageFor(s,a.siteIds,a.actorIds,true)};
  }
  if (action === 'contested-strategy-ratify') return ratifyQuote(s,a,api);
  if (action === 'contested-strategy-decline') return !bound(a) && !['withdrawn','declined'].includes(a.status) ? good('',{cost:0}) : bad('Only an unratified offer can be declined immediately.');
  if (action === 'contested-strategy-withdraw-settlement') return ['active','partial-breach'].includes(a.status) ? good('Thirty seconds of notice preserve protected exits and other binding limits.',{cost:0,duration:R.noticeSeconds,confirmation:true}) : bad('This settlement is not open for a new withdrawal notice.');
  if (action === 'contested-strategy-remedy') {
    const c = a.clauses.find(c => c.id === p.clauseId), source = api.home?.(s) || at(s,a.sourceId), candidate = c ? {...c,referenceId:p.referenceId ?? c.referenceId} : null;
    let reason = !['active','partial-breach'].includes(a.status) || !c || c.status !== 'breached' ? 'Choose one actually breached clause in a continuing settlement.' : a.breaches.length >= 128 ? 'The bounded dispute record is full; withdraw this settlement rather than erase earlier breaches.' : clauseReason(s,candidate,a,api);
    if (!reason && p.referenceId !== undefined && !['transit','inspection','funded-service'].includes(c.type)) reason = 'Only a permission, inspection or public service can name a replacement receipt.';
    reason ||= !source || !own(s,source,api) || source.biomass < 60 ? 'The ordinary diplomatic delivery needs sixty biomass at your actual primary heart.' : '';
    reason ||= c && s.campaign.factions[c.actorId].giftCooldown > 0 ? 'Wait for this participant’s ordinary diplomatic delivery route to reopen.' : '';
    if (!reason && !api.command) reason = 'The ordinary diplomatic delivery command is unavailable.';
    return {ok:!reason,reason,prerequisite:reason && c ? clauseNext(c) : null,cost:60,payer:source?.name,duration:0,referenceId:candidate?.referenceId ?? null,costLabel:'60 biomass delivered to the named delegation after the promised work is restored. Earlier breaches remain on record.'};
  }
  return bad('Choose a named theater or settlement action.');
}
function storedClauses(clauses) { return clauses.map((c,i) => ({...c,id:`clause-${i+1}`,status:'offered',reason:'',breachedAt:null,remediedAt:null})); }
export function contestedStrategyAction(s,action,p = {},api = {}) {
  if (typeof action !== 'string' || !action.startsWith('contested-strategy-')) return null;
  const q = contestedStrategyActionQuote(s,action,p,api); if (!q?.ok) return q || bad('The commitment is unavailable.');
  const m = s.contestedStrategy;
  if (q.confirmation && p.confirm !== true) return bad(action === 'contested-strategy-plan' ? 'Confirm the occupation, committed formations, supply and withdrawal limits. Local people have not consented to this change of government.' : 'Confirm withdrawal: commercial cooperation closes and protected obligations remain for the thirty-second notice.');
  if (action === 'contested-strategy-plan') {
    const id = opId(s), claim = api.reserveForceGroups(s,{kind:'contested-strategy',jobId:id,siteId:q.sourceId,sourceId:q.sourceId,groupIds:q.groupIds});
    if (!claim?.ok) return claim || bad('The ordinary groups could not be reserved.');
    at(s,q.sourceId).biomass -= q.sourceCost; spent(s,R.stagingCost); m.serial++;
    const j = {id,objective:q.objective,sourceId:q.sourceId,targetId:q.targetId,groupIds:q.groupIds,budget:q.budget,reserve:q.reserve,withdrawAt:q.withdrawAt,minReadiness:q.minReadiness,maxSeconds:q.maxSeconds,holdSeconds:q.holdSeconds,support:q.support,initialCapital:q.initialCapital,
      status:'staging',reservationId:claim.reservationId,operationId:null,escrowSupport:q.support,escrowLost:0,stageProgress:0,holdProgress:0,startedAt:now(s),launchedAt:null,endedAt:null,recoveryStartedAt:null,receiptId:q.receiptId,receiptStartedAt:null,receiptBaseline:q.receiptBaseline,receiptGoal:q.receiptGoal,delivered:0,losses:0,survivingCapital:q.initialCapital,carriedSupply:sum(q.groupIds.map(id => group(s,id).biomass)),termsJobId:null,termsDelivered:0,termsPaid:0,termsStartedAt:null,termsCompletedAt:null,success:false,reason:'Paid staging is reserved once. The plan advances automatically while its ordinary conditions hold.'};
    m.operations.push(j); log(s,j.sourceId,'staging',`${OBJECTIVES[j.objective].name}: ${q.costLabel}`,SCENES.staging); return good(j.reason,{id:j.id});
  }
  if (action === 'contested-strategy-withdraw') { const j = m.operations.find(j => j.id === p.id); stopPlan(s,j,api,'The player orders a bounded withdrawal. Every surviving body and unused store retains its ordinary location.'); return good(j.reason); }
  if (action === 'contested-strategy-propose') {
    const id = proposalId(s); at(s,q.sourceId).biomass -= q.cost; spent(s,q.cost); m.serial++;
    const a = {id,sourceId:q.sourceId,siteIds:q.siteIds,actorIds:q.actorIds,participants:['player',...q.actorIds],status:'proposed',revision:0,proposedAt:now(s),ratifiedAt:null,withdrawAt:null,endedAt:null,playerPaid:q.cost,civicPaid:Object.fromEntries(q.actorIds.map(id => [id,0])),clauses:storedClauses(q.clauses),replies:q.replies,breaches:[],remedies:[]};
    m.settlements.push(a); log(s,a.sourceId,'proposal',`The named actors receive a concrete ${a.clauses.length}-clause package. Each retains its own response.`,SCENES.council); return good('The paid negotiation is recorded. No clause has been ratified yet.',{id:a.id});
  }
  const a = m.settlements.find(a => a.id === p.id);
  if (action === 'contested-strategy-counteroffer') { a.clauses = storedClauses(q.clauses); a.revision++; a.status = 'counteroffered'; a.replies = actorReplies(s,a); log(s,a.sourceId,'counteroffer','The delegates return revised terms with smaller production shares and fewer stationed bodies.',SCENES.counteroffer); return good('Their revised terms are ready to read. Restore the listed services and permissions before signing.'); }
  if (action === 'contested-strategy-ratify') {
    // All banks and clauses were checked first; this ordinary helper only consumes
    // actual unpledged faction money and never creates an army or revenue pool.
    for (const id of a.actorIds) { if (!payCivicShare(s,id,'institution',a.siteIds.find(siteId => at(s,siteId).owner === id),a.id,R.civicShare)) throw new Error('A preflighted independent delegation lost its ordinary funding.'); a.civicPaid[id] += R.civicShare; }
    at(s,a.sourceId).biomass -= q.cost; spent(s,q.cost); a.playerPaid += q.cost; a.status = 'active'; a.ratifiedAt = now(s); a.replies = q.replies;
    for (const c of a.clauses) { c.status = 'active'; c.reason = ''; }
    log(s,a.sourceId,'ratified','Each accepted clause now binds the named place, its promised work and its responsible actor.',SCENES.ratified); return good('The delegates sign. The promised passage, safeguards, service and military limits now bind everyone named.');
  }
  if (action === 'contested-strategy-decline') { a.status = 'declined'; a.endedAt = now(s); log(s,a.sourceId,'declined','The offer ends without granting authority or refunding the meeting already held.'); return good(); }
  if (action === 'contested-strategy-withdraw-settlement') { a.status = 'withdrawing'; a.withdrawAt = now(s); log(s,a.sourceId,'notice','The player gives thirty seconds of withdrawal notice. Commercial cooperation closes; protections and departure remain.'); return good(); }
  if (action === 'contested-strategy-remedy') {
    const c = a.clauses.find(c => c.id === p.clauseId), before = s.campaign.factions[c.actorId].biomass, paidBefore = s.stats.spent;
    const result = api.command(s,'diplomatic-gift',{id:c.actorId}); if (!result?.ok) return result || bad('The real diplomatic remedy could not be delivered.');
    const received = s.campaign.factions[c.actorId].biomass-before, paid = s.stats.spent-paidBefore;
    if (received+EPS < 60 || paid+EPS < 60) throw new Error('The ordinary diplomatic remedy did not produce its exact delivery.');
    a.remedies.push({clauseId:c.id,actorId:c.actorId,at:now(s),paid:60,breachAt:c.breachedAt,oldReferenceId:c.referenceId,newReferenceId:q.referenceId}); c.referenceId = q.referenceId; c.status = 'active'; c.reason = ''; c.remediedAt = now(s); c.breachedAt = null;
    a.status = a.clauses.some(c => c.status === 'breached') ? 'partial-breach' : 'active'; log(s,c.siteId,'remedy',`A real sixty-biomass delivery remedies ${CLAUSES[c.type].name.toLowerCase()}. Every earlier breach and witnessed harm remains.`); return good();
  }
  return bad('The named commitment action is unavailable.');
}
function tickSettlement(s,a,api) {
  if (a.status === 'withdrawing' && now(s)-a.withdrawAt+EPS >= R.noticeSeconds) { a.status = 'withdrawn'; a.endedAt = now(s); log(s,a.sourceId,'withdrawn','The agreed notice elapsed. This package no longer grants cooperation or binds new actions; old ordinary agreements and all conduct remain.'); return; }
  for (const c of a.clauses) {
    if (c.status === 'breached') continue;
    const reason = clauseReason(s,c,a,api); if (!reason) continue;
    c.status = 'breached'; c.reason = reason; c.breachedAt = now(s);
    // The bounded archive never discards or overwrites a previous breach.
    if (a.breaches.length < 128) a.breaches.push({clauseId:c.id,siteId:c.siteId,at:now(s),reason});
    if (a.status !== 'withdrawing') a.status = 'partial-breach';
    log(s,c.siteId,'breach',`${CLAUSES[c.type].name}: ${reason}`,SCENES.breach);
  }
}
export function contestedStrategyTick(s,f = {},dt = 0,api = {}) {
  const m = s.contestedStrategy; if (!m || s.ending || !Number.isFinite(dt) || dt <= 0) return;
  dt = Math.min(dt,Math.max(0,now(s)-m.lastTickAt)); if (!dt) return; m.lastTickAt = now(s);
  for (const j of m.operations.filter(livePlan)) tickPlan(s,j,f,dt,api);
  for (const a of m.settlements.filter(bound)) tickSettlement(s,a,api);
}

function visibleNow(s,t,api) { return !!t?.discovered && (api.nativeTargetVisible ? api.nativeTargetVisible(s,t.id) === true : own(s,t,api)); }
function asAction(s,action,payload,label,api) {
  const q = contestedStrategyActionQuote(s,action,payload,api) || bad('Unavailable.');
  const row={action,payload:{...payload,...(q.confirmation ? {confirm:true} : {})},label,ok:q.ok,reason:q.reason || q.message || '',cost:q.cost || 0,duration:q.duration || 0,confirmation:q.confirmation ? (action === 'contested-strategy-plan' ? 'Commit the stated real bodies and supply to changing civic authority by force; survivors withdraw at the displayed limits and earlier conduct remains.' : 'End this package after thirty seconds of notice. Commercial cooperation closes immediately while protections and departure remain during notice.') : null,payer:q.payer || null,civicCost:q.civicCost || 0,costLabel:q.costLabel || undefined,reserve:payload.reserve ?? null,...(q.prerequisite ? {prerequisite:q.prerequisite} : {}),...(action === 'contested-strategy-plan' && !rows(payload.groupIds).length ? {prerequisite:{tab:'operations',label:'Bring formations here'},growth:{tab:'map',label:'Grow defensive bodies here'}} : {})};
  if(!Number.isFinite(q.cost))return row;
  if(action==='contested-strategy-plan'){
    const objective=payload.objective,completion=objective==='conquest'?'win and keep surviving guards at the destination':objective==='tribute'?'win, deliver 30 kg from surviving supplies and finish powered local tribute work':objective==='rescue'?'the remaining willing residents must arrive on the funded evacuation after your guards arrive':q.receiptGoal>0?`${q.receiptGoal} kg must arrive on the named provisions route after your guards arrive`:'new provisions must arrive on a funded route between these exact places';
    row.costLabel=`${q.cost} kg · ${q.payer || 'Named source'}`;
    row.reserveLabel='Source reserve throughout';
    row.commitment={summary:`${at(s,payload.sourceId)?.name || 'Source'} → ${at(s,payload.targetId)?.name || 'destination'}. ${composition(s,rows(payload.groupIds))}.`,facts:[{label:'Withdraw below',value:`${Math.round(payload.withdrawAt*100)}% surviving body mass or ${Math.round(payload.minReadiness*100)}% readiness`},{label:'Total time limit',value:`${payload.maxSeconds} seconds, including the watch`},...(objective==='tribute'?[{label:'Destination power',value:'Guards + steady services + 1 work energy; extra growth paid locally'}]:[])],requirement:`${completion.charAt(0).toUpperCase()+completion.slice(1)}; then hold for ${payload.holdSeconds} supplied seconds. Losing the source or its reserve also ends the plan. Departure needs an open return route.`,details:`${q.costLabel || ''} Survivors keep remaining supplies. Victors stay at the captured place. No arrival, construction payment or victory alone completes the promised watch.`};
    row.description=OBJECTIVES[objective]?.description || '';
  }else if(action==='contested-strategy-propose'||action==='contested-strategy-ratify'){
    const agreement=rows(s.contestedStrategy?.settlements).find(a=>a.id===payload.id),actorIds=agreement?.actorIds||payload.actorIds||[],signingCost=R.ratificationBase+actorIds.length*R.ratificationShare;
    row.costLabel=`${q.cost} kg · ${q.payer || 'Named source'}`;
    row.commitment={facts:[...(action==='contested-strategy-propose'?[{label:'Later signing cost',value:`${signingCost} kg from your body; ${R.civicShare} kg from each civic treasury`}]:[]),{label:'Ongoing costs',value:'Civic treasuries pay inspectors; public services keep their own upkeep'}],requirement:'Each named place needs agreed passage, a current independently funded safeguard inspection and an operating public service. Protection, extraction and stationed-body limits must also hold.',details:'The meeting fee buys talks only. Councils can request narrower terms or refuse. Signing does not create access, fund inspectors or complete public works; their own treasuries and providers keep paying those ongoing costs.'};
  }
  return row;
}
function operationView(s,j) {
  const terms = j.objective === 'tribute' && j.termsJobId ? rows(s.dominion?.jobs).find(work => work.id === j.termsJobId) : null;
  const returning = ['recovery','withdrawing'].includes(j.status) && j.groupIds.some(id => group(s,id)?.location?.kind === 'travel');
  return {...structuredClone(j),reason:returning ? `${j.reason} Survivors are travelling home.` : j.reason,name:OBJECTIVES[j.objective].name,description:OBJECTIVES[j.objective].description,sourceName:at(s,j.sourceId)?.name,targetName:at(s,j.targetId)?.name,scene:OBJECTIVES[j.objective].scene,
    recovery:'Survivors keep their remaining supplies. Victors stay at the captured place; check their location and readiness before sending them out again.',
    ...(livePlan(j) && j.objective === 'tribute' && j.termsCompletedAt === null ? {prerequisite:{tab:'map',siteId:j.targetId,label:'Inspect destination power and growth'}} : {}),
    progress:j.status === 'staging' ? j.stageProgress : j.status === 'hold' ? j.holdProgress : terms ? terms.progress : nativeOp(s,j.operationId)?.progress || 0,
    duration:j.status === 'staging' ? R.stagingSeconds : j.status === 'hold' ? j.holdSeconds : terms ? terms.duration : nativeOp(s,j.operationId)?.duration || j.maxSeconds};
}
function settlementView(s,a,api) {
  return {...structuredClone(a),name:'Terms between living neighbors',description:'Read each delegation’s answer, its payment and the promises made at each place.',participants:a.participants.map(id => name(s,id)),replies:(['proposed','counteroffered'].includes(a.status) ? actorReplies(s,a) : a.replies).map(r => ({...structuredClone(r),actorName:name(s,r.actorId)})),metrics:a.actorIds.map(id => ({label:`${name(s,id)} delegation paid`,value:a.civicPaid[id]})),
    clauses:a.clauses.map(c => ({...structuredClone(c),name:CLAUSES[c.type].name,description:CLAUSES[c.type].description,siteName:at(s,c.siteId)?.name,actorName:name(s,c.actorId),proofReason:clauseReason(s,c,a,api),prerequisite:clauseReason(s,c,a,api) ? clauseNext(c) : null})),scene:SCENES.council};
}
export function contestedStrategyView(s,api = {}) {
  const m = s.contestedStrategy, selected = at(s,s.selectedSite), current = visibleNow(s,selected,api);
  const visible = !!m && ((s.campaign?.act || 1) >= 3 || m.operations.length > 0 || m.settlements.length > 0);
  const projected = rows(s.sites).filter(t => t.discovered && (t.id === s.selectedSite || rows(m?.operations).some(j => [j.sourceId,j.targetId].includes(t.id)) || rows(m?.settlements).some(a => a.siteIds.includes(t.id) || a.sourceId === t.id)));
  const sites = projected.map(t => {
    const live = visibleNow(s,t,api), controls = live && t.id === s.selectedSite, localPlans = rows(m?.operations).filter(j => [j.sourceId,j.targetId].includes(t.id)).map(j => operationView(s,j)), localSettlements = rows(m?.settlements).filter(a => a.siteIds.includes(t.id) || a.sourceId === t.id).map(a => settlementView(s,a,api));
    const actions = [];
    if (controls && own(s,t,api)) {
      const ready = combatGroups(s,t.id), groupIds = ready.slice(0,2).map(g => g.id);
      const targets = [t,...rows(t.neighbors).map(id => at(s,id)).filter(x => x?.discovered && x.act < 5 && x.act <= s.campaign.act)];
      for (const objective of Object.keys(OBJECTIVES)) {
        const candidates = targets.map(target => ({objective,sourceId:t.id,targetId:target.id,groupIds,budget:140,reserve:40,withdrawAt:.5,minReadiness:.35,maxSeconds:600,holdSeconds:30}));
        const payload = candidates.find(p => planQuote(s,p,api).ok) || candidates.find(p => OBJECTIVES[objective].kind === 'secure' ? at(s,p.targetId)?.owner && p.targetId !== t.id : p.targetId !== t.id) || candidates[0];
        actions.push(asAction(s,'contested-strategy-plan',payload,OBJECTIVES[objective].name,api));
        if (ready.length) {
          actions.push(asAction(s,'contested-strategy-plan',{...payload,groupIds:ready.slice(0,1).map(g => g.id),budget:80,reserve:80,withdrawAt:.65,minReadiness:.5,holdSeconds:15},`${OBJECTIVES[objective].name}: cautious guard`,api));
          actions.push(asAction(s,'contested-strategy-plan',{...payload,groupIds:ready.slice(0,4).map(g => g.id),budget:300,reserve:120,withdrawAt:.35,minReadiness:.35,holdSeconds:60},`${OBJECTIVES[objective].name}: determined force`,api));
        }
      }
      const civicSites = rows(s.sites).filter(x => x.discovered && x.act < 5 && x.act <= s.campaign.act && s.campaign?.factions?.[x.owner] && !occupied(s,x.id) && x.population > 0).sort((a,b) => (a.id === t.id ? -1 : 0)-(b.id === t.id ? -1 : 0));
      const actorIds = [...new Set(civicSites.map(x => x.owner))].slice(0,3), siteIds = actorIds.map(id => civicSites.find(x => x.owner === id).id);
      actions.push(asAction(s,'contested-strategy-propose',{sourceId:t.id,siteIds,actorIds},'Propose a regional agreement',api));
    }
    if (controls) {
      for (const j of localPlans.filter(livePlan)) if (!['recovery','withdrawing'].includes(j.status)) actions.push(asAction(s,'contested-strategy-withdraw',{id:j.id},`Withdraw ${j.name.toLowerCase()}`,api));
      for (const a of rows(m?.settlements).filter(a => a.sourceId === t.id || a.siteIds.includes(t.id))) {
        if (['proposed','counteroffered'].includes(a.status)) for (const [verb,label] of [['counteroffer','Read their revised terms'],['ratify','Sign these terms'],['decline','Decline this offer']]) actions.push(asAction(s,`contested-strategy-${verb}`,{id:a.id},label,api));
        if (['active','partial-breach'].includes(a.status)) {
          for (const c of a.clauses.filter(c => c.status === 'breached')) actions.push(asAction(s,'contested-strategy-remedy',{id:a.id,clauseId:c.id,...(['transit','inspection','funded-service'].includes(c.type) && referenceFor(s,c.type,c.actorId,c.siteId) ? {referenceId:referenceFor(s,c.type,c.actorId,c.siteId)} : {})},`Remedy ${CLAUSES[c.type].name.toLowerCase()}`,api));
          actions.push(asAction(s,'contested-strategy-withdraw-settlement',{id:a.id},'Give open withdrawal notice',api));
        }
      }
    }
    return {id:t.id,siteId:t.id,siteName:t.name,current:live,summary:live ? `${localPlans.filter(livePlan).length} campaigns underway; ${localSettlements.filter(bound).length} agreements in force.` : 'Historical commitments only; current conditions are not observed.',description:'Prepare your formations, keep their supplies moving and read the promises made to each community.',metrics:[{label:'Supply held here',value:sum(localPlans.filter(j => j.sourceId === t.id).map(j => j.escrowSupport))},{label:'Binding extraction ceiling',value:contestedStrategyEffects(s,t).extractionMultiplier}],jobs:localPlans.filter(livePlan),plans:localPlans,settlements:localSettlements,actions};
  });
  const groups = current && own(s,selected,api) ? groupsAvailable(s,'player',null,selected.id).map(g => ({id:g.id,name:g.formId,readiness:g.readiness,bodies:g.capital.length,capital:capital(g),supply:g.biomass})) : [];
  return {visible,sites,history:rows(m?.history).filter(h => at(s,h.siteId)?.discovered).map(h => ({...h})),operations:sites.flatMap(t => t.plans).filter((j,i,a) => a.findIndex(x => x.id === j.id) === i),settlements:sites.flatMap(t => t.settlements).filter((a,i,all) => all.findIndex(x => x.id === a.id) === i),heldMaterial:contestedStrategyHeldMaterial(s),
    composer:{sourceId:selected?.id || null,groups,targets:current ? [selected,...rows(selected?.neighbors).map(id => at(s,id))].filter(t => t?.discovered).map(t => ({id:t.id,name:t.name})) : [],objectives:Object.entries(OBJECTIVES).map(([id,d]) => ({id,name:d.name,description:d.description})),defaults:{objective:'conquest',targetId:selected?.neighbors?.find(id => at(s,id)?.discovered) || selected?.id || null,groupIds:groups.slice(0,2).map(g => g.id),budget:140,reserve:40,withdrawAt:.5,minReadiness:.35,maxSeconds:600,holdSeconds:30},fields:[{key:'budget',label:'Total committed budget',min:32,max:2042,step:10},{key:'reserve',label:'Keep at source',min:0,max:1000000,step:10},{key:'withdrawAt',label:'Withdraw below capital fraction',min:.1,max:.9,step:.05},{key:'minReadiness',label:'Minimum readiness',min:.35,max:.9,step:.05},{key:'maxSeconds',label:'Maximum theater seconds',min:60,max:1800,step:30},{key:'holdSeconds',label:'Hold after objective',min:10,max:180,step:5}]}};
}

/** Strict current-save restoration. The integration owner invokes create for
 * old schemas, so an absent current record can never grant prospective terms. */
export function restoreContestedStrategy(raw,s,legacy = false) {
  if (legacy) return createContestedStrategy(s);
  const fail = () => { throw new Error('The contested theater and settlement record is malformed.'); };
  const shape = (x,keys) => { keys = keys.split(' '); if (!x || typeof x !== 'object' || Array.isArray(x) || Object.keys(x).length !== keys.length || keys.some(k => !Object.hasOwn(x,k))) fail(); };
  const number = (v,min = 0,max = 1e12) => { if (!Number.isFinite(v) || v < min-EPS || v > max+EPS) fail(); };
  const integer = (v,min = 0,max = 1e9) => { number(v,min,max); if (!Number.isInteger(v)) fail(); };
  const text = (v,max = 1800) => { if (typeof v !== 'string' || v.length > max) fail(); };
  const list = (v,max) => { if (!Array.isArray(v) || v.length > max) fail(); };
  const time = v => number(v,raw.createdAt,now(s));
  const maybeTime = v => { if (v !== null) time(v); };
  const site = id => { if (!at(s,id)) fail(); };
  const exact = (a,b) => a.length === b.length && a.every((x,i) => x === b[i]);
  const unique = v => { if (new Set(v).size !== v.length) fail(); };
  shape(raw,'version createdAt lastTickAt serial historySerial operations settlements history');
  if (raw.version !== 1) fail(); number(raw.createdAt,0,now(s)); number(raw.lastTickAt,raw.createdAt,now(s)); integer(raw.serial); integer(raw.historySerial); list(raw.operations,R.planLimit); list(raw.settlements,R.settlementLimit); list(raw.history,R.historyLimit);
  // A development checkpoint preceded the carried-tribute receipt. An empty
  // payment record may acquire only the neutral zero; no delivery is inferred.
  raw = structuredClone(raw);
  for (const j of raw.operations) if (j && typeof j === 'object' && !Object.hasOwn(j,'termsDelivered') && j.termsJobId === null && j.termsPaid === 0 && j.termsStartedAt === null && j.termsCompletedAt === null) j.termsDelivered = 0;
  const ids = new Set(), natives = new Set(), reservations = new Set(), liveGroups = new Set();
  let playerPaid = 0;
  for (const j of raw.operations) {
    shape(j,'id objective sourceId targetId groupIds budget reserve withdrawAt minReadiness maxSeconds holdSeconds support initialCapital status reservationId operationId escrowSupport escrowLost stageProgress holdProgress startedAt launchedAt endedAt recoveryStartedAt receiptId receiptStartedAt receiptBaseline receiptGoal delivered losses survivingCapital carriedSupply termsJobId termsDelivered termsPaid termsStartedAt termsCompletedAt success reason');
    if (!/^contested-strategy-operation-[1-9]\d*$/.test(j.id) || +j.id.split('-').at(-1) > raw.serial || ids.has(j.id) || !Object.hasOwn(OBJECTIVES,j.objective)) fail(); ids.add(j.id); site(j.sourceId); site(j.targetId);
    list(j.groupIds,16); if (!j.groupIds.length) fail(); unique(j.groupIds); j.groupIds.forEach(id => { if (typeof id !== 'string' || !/^g[1-9]\d*$/.test(id)) fail(); });
    number(j.budget,32,2042); number(j.reserve,0,1000000); number(j.withdrawAt,.1,.9); number(j.minReadiness,.35,.9); number(j.maxSeconds,60,1800); number(j.holdSeconds,10,180); number(j.support,20,2000); number(j.initialCapital,EPS,1e12);
    if (j.budget !== j.support+R.stagingCost || j.objective === 'tribute' && j.support < 50) fail();
    if (!['staging','approach','objective','hold','recovery','withdrawing','completed','withdrawn'].includes(j.status)) fail();
    if (typeof j.success !== 'boolean' || j.status === 'completed' && !j.success || j.status === 'withdrawn' && j.success) fail();
    number(j.escrowSupport,0,j.support); number(j.escrowLost,0,j.support); number(j.stageProgress,0,R.stagingSeconds); number(j.holdProgress,0,j.holdSeconds); time(j.startedAt); maybeTime(j.launchedAt); maybeTime(j.endedAt); maybeTime(j.recoveryStartedAt); maybeTime(j.receiptStartedAt); maybeTime(j.termsStartedAt); maybeTime(j.termsCompletedAt); text(j.reason);
    if (j.launchedAt !== null && j.launchedAt < j.startedAt || j.endedAt !== null && j.endedAt < j.startedAt || ['completed','withdrawn'].includes(j.status) !== (j.endedAt !== null)) fail();
    number(j.receiptBaseline); number(j.receiptGoal); number(j.delivered); number(j.losses); number(j.survivingCapital,0,j.initialCapital); number(j.carriedSupply); number(j.termsPaid,0,30); if (![0,30].includes(j.termsDelivered) || j.termsDelivered && j.objective !== 'tribute' || j.termsPaid > j.termsDelivered) fail();
    if (j.status === 'staging') {
      const r = rows(s.forces?.reservations).find(r => r.id === j.reservationId);
      if (!r || r.kind !== 'contested-strategy' || r.jobId !== j.id || r.siteId !== j.sourceId || r.sourceId !== j.sourceId || r.actorId !== 'player' || r.initialCapital !== j.initialCapital || !exact(r.groupIds,j.groupIds) || reservations.has(r.id) || j.operationId !== null || j.launchedAt !== null || j.escrowSupport !== j.support || j.escrowLost !== 0) fail(); reservations.add(r.id);
    } else if (j.reservationId !== null || j.escrowSupport !== 0) fail();
    if (j.operationId !== null) {
      const o = nativeOp(s,j.operationId);
      if (!o || natives.has(o.id) || o.actorId !== 'player' || o.sourceId !== j.sourceId || o.targetId !== j.targetId || o.kind !== OBJECTIVES[j.objective].kind || !exact(o.groupIds,j.groupIds.filter(id => group(s,id))) || o.initialSupport !== j.support || o.withdrawAt !== j.withdrawAt || o.startedAt !== j.launchedAt || o.initialCapital > j.initialCapital+EPS || j.stageProgress !== R.stagingSeconds) fail(); natives.add(o.id);
    } else if (['approach','objective','hold'].includes(j.status) || j.launchedAt !== null) fail();
    if (livePlan(j)) for (const id of j.groupIds) { if (liveGroups.has(id)) fail(); liveGroups.add(id); }
    if (['relief','escort'].includes(j.objective)) {
      const r = freight(s,j.receiptId); if (!r || r.kind !== 'provisions' || r.siteId !== j.sourceId || r.targetId !== j.targetId || j.receiptGoal !== Math.min(OBJECTIVES[j.objective].amount,Math.max(.25,(r.rate || .05)*(j.objective === 'relief' ? 120 : 90))) || j.receiptBaseline+j.delivered > r.delivered+EPS) fail();
    } else if (j.objective === 'rescue') {
      const r = institution(s,j.receiptId); if (!r || !['evacuation','shelter_evacuation'].includes(r.kind) || r.siteId !== j.targetId || j.receiptGoal <= 0 || j.receiptBaseline+j.receiptGoal > r.plannedPopulation+EPS || j.receiptBaseline+j.delivered > r.movedPopulation+EPS) fail();
    } else if (j.receiptId !== null || j.receiptStartedAt !== null || j.receiptBaseline !== 0 || j.receiptGoal !== 0 || j.delivered !== 0) fail();
    if (j.termsJobId !== null) {
      if (j.objective !== 'tribute' || typeof j.termsJobId !== 'string' || !/^dominion-[1-9]\d*$/.test(j.termsJobId) || j.termsPaid !== 30 || j.termsDelivered !== 30 || j.termsStartedAt === null) fail();
      const job = rows(s.dominion?.jobs).find(x => x.id === j.termsJobId);
      if (job && (job.kind !== 'terms' || job.siteId !== j.targetId || job.cost !== 30 || job.startedAt !== j.termsStartedAt)) fail();
      if (j.termsCompletedAt !== null && (j.termsCompletedAt < j.termsStartedAt || (s.dominion?.regions?.[j.targetId]?.termsAt ?? -1) < j.termsCompletedAt)) fail();
    } else if (j.termsPaid !== 0 || j.termsStartedAt !== null || j.termsCompletedAt !== null) fail();
    if (j.termsDelivered && (!j.operationId || nativeOp(s,j.operationId)?.status !== 'won')) fail();
    if (j.success && (!['recovery','completed'].includes(j.status) || j.holdProgress !== j.holdSeconds || j.delivered+EPS < j.receiptGoal || ['conquest','tribute'].includes(j.objective) && nativeOp(s,j.operationId)?.status !== 'won' || j.objective === 'tribute' && j.termsCompletedAt === null)) fail();
    playerPaid += R.stagingCost;
  }
  const liveSites = new Set();
  for (const a of raw.settlements) {
    shape(a,'id sourceId siteIds actorIds participants status revision proposedAt ratifiedAt withdrawAt endedAt playerPaid civicPaid clauses replies breaches remedies');
    if (!/^contested-strategy-settlement-[1-9]\d*$/.test(a.id) || +a.id.split('-').at(-1) > raw.serial || ids.has(a.id)) fail(); ids.add(a.id); site(a.sourceId);
    list(a.siteIds,6); list(a.actorIds,3); list(a.participants,4); if (!a.siteIds.length || a.actorIds.length < 2) fail(); unique(a.siteIds); unique(a.actorIds); a.siteIds.forEach(site); a.actorIds.forEach(id => { if (!s.campaign?.factions?.[id]) fail(); }); if (!exact(a.participants,['player',...a.actorIds])) fail();
    if (!['proposed','counteroffered','active','partial-breach','withdrawing','withdrawn','declined'].includes(a.status)) fail(); integer(a.revision,0,3); time(a.proposedAt); maybeTime(a.ratifiedAt); maybeTime(a.withdrawAt); maybeTime(a.endedAt);
    if (a.ratifiedAt !== null && a.ratifiedAt < a.proposedAt || ['proposed','counteroffered','declined'].includes(a.status) && a.ratifiedAt !== null || ['active','partial-breach','withdrawing','withdrawn'].includes(a.status) && a.ratifiedAt === null || ['withdrawn','declined'].includes(a.status) !== (a.endedAt !== null) || ['withdrawing','withdrawn'].includes(a.status) !== (a.withdrawAt !== null) || a.withdrawAt !== null && a.withdrawAt < a.ratifiedAt || a.status === 'withdrawn' && a.endedAt+EPS < a.withdrawAt+R.noticeSeconds) fail();
    const expectedPaid = R.negotiationCost+(a.ratifiedAt !== null ? R.ratificationBase+a.actorIds.length*R.ratificationShare : 0);
    if (a.playerPaid !== expectedPaid) fail(); shape(a.civicPaid,a.actorIds.join(' ')); a.actorIds.forEach(id => { if (a.civicPaid[id] !== (a.ratifiedAt === null ? 0 : R.civicShare)) fail(); });
    list(a.clauses,R.clauseLimit); if (!a.clauses.length) fail(); list(a.replies,3); list(a.breaches,128); list(a.remedies,128);
    const clauseIds = new Set(), clauseKeys = new Set();
    for (const c of a.clauses) {
      shape(c,'type siteId actorId limit referenceId id status reason breachedAt remediedAt');
      if (!Object.hasOwn(CLAUSES,c.type) || !a.siteIds.includes(c.siteId) || !a.actorIds.includes(c.actorId) || !/^clause-[1-9]\d*$/.test(c.id) || clauseIds.has(c.id)) fail(); clauseIds.add(c.id);
      const key = `${c.type}:${c.siteId}:${c.actorId}`; if (clauseKeys.has(key)) fail(); clauseKeys.add(key);
      if (c.type === 'extraction') number(c.limit,0,1); else if (c.type === 'military-limit') integer(c.limit,0,32); else if (c.type === 'dispute' ? c.limit !== R.noticeSeconds : c.limit !== 0) fail();
      if (!['offered','active','breached'].includes(c.status) || a.ratifiedAt === null && c.status !== 'offered' || a.ratifiedAt !== null && c.status === 'offered' || (c.status === 'breached') !== (c.breachedAt !== null)) fail(); text(c.reason); maybeTime(c.breachedAt); maybeTime(c.remediedAt);
      if (c.referenceId !== null) {
        text(c.referenceId,100); const r = c.type === 'transit' ? nativeAgreement(s,c.referenceId) : c.type === 'inspection' ? inspection(s,c.referenceId) : c.type === 'funded-service' ? service(s,c.referenceId) : null;
        if (!r || c.type === 'transit' && (!r.participants.includes(c.actorId) || !r.siteIds.includes(c.siteId)) || c.type !== 'transit' && (r.siteId !== c.siteId || r.actorId && r.actorId !== c.actorId)) fail();
      } else if (a.ratifiedAt !== null && ['transit','inspection','funded-service'].includes(c.type)) fail();
    }
    if (a.ratifiedAt !== null) for (const actorId of a.actorIds) for (const type of Object.keys(CLAUSES)) if (!a.clauses.some(c => c.actorId === actorId && c.type === type)) fail();
    if (a.status === 'active' && a.clauses.some(c => c.status === 'breached') || a.status === 'partial-breach' && !a.clauses.some(c => c.status === 'breached')) fail();
    if (a.replies.length !== a.actorIds.length) fail();
    for (let i=0;i<a.replies.length;i++) { const r = a.replies[i]; shape(r,'actorId response extractionLimit militaryLimit missing reason'); if (r.actorId !== a.actorIds[i] || !['accept','counteroffer','refuse'].includes(r.response)) fail(); number(r.extractionLimit,0,1); integer(r.militaryLimit,0,32); list(r.missing,7); unique(r.missing); if (r.missing.some(id => !Object.hasOwn(CLAUSES,id))) fail(); text(r.reason); }
    for (const b of a.breaches) { shape(b,'clauseId siteId at reason'); if (!clauseIds.has(b.clauseId) || a.clauses.find(c => c.id === b.clauseId).siteId !== b.siteId) fail(); time(b.at); if (a.ratifiedAt === null || b.at < a.ratifiedAt) fail(); text(b.reason); }
    for (const r of a.remedies) { shape(r,'clauseId actorId at paid breachAt oldReferenceId newReferenceId'); if (r.oldReferenceId !== null) text(r.oldReferenceId,100); if (r.newReferenceId !== null) text(r.newReferenceId,100); if (!clauseIds.has(r.clauseId) || a.clauses.find(c => c.id === r.clauseId).actorId !== r.actorId || r.paid !== 60 || !a.breaches.some(b => b.clauseId === r.clauseId && b.at === r.breachAt)) fail(); time(r.at); time(r.breachAt); if (r.at < r.breachAt) fail(); }
    for (const c of a.clauses) { if (c.breachedAt !== null && !a.breaches.some(b => b.clauseId === c.id && b.at === c.breachedAt) || c.remediedAt !== null && !a.remedies.some(r => r.clauseId === c.id && r.at === c.remediedAt)) fail(); }
    if (!['withdrawn','declined'].includes(a.status)) for (const id of a.siteIds) { if (liveSites.has(id)) fail(); liveSites.add(id); }
    playerPaid += a.playerPaid+60*a.remedies.length;
  }
  if ((s.stats?.spent || 0)+EPS < playerPaid) fail();
  const scenes = new Set([...Object.values(SCENES),...Object.values(OBJECTIVES).map(x => x.scene)]), historyIds = new Set();
  let previous = raw.createdAt;
  for (const h of raw.history) { shape(h,'id siteId at kind text scene'); if (!/^contested-strategy-history-[1-9]\d*$/.test(h.id) || +h.id.split('-').at(-1) > raw.historySerial || historyIds.has(h.id)) fail(); historyIds.add(h.id); site(h.siteId); time(h.at); if (h.at < previous) fail(); previous = h.at; text(h.kind,40); text(h.text); if (h.scene !== null && !scenes.has(h.scene)) fail(); }
  return structuredClone(raw);
}
