import {pressureEscape as e, pressureRows as rows, pressureAmount as amount, pressureTime as time, pressureAction} from './earth-pressure-ui.js';

/** This module renders received projections only. A known payment is never a
 * substitute for a current transport report, and neither grants command. */
const terminal = new Set(['completed','cancelled','fulfilled','withdrawn','closed','ended','failed','delivered','arrived','returned','lost','stood-down','fractured','exhausted']);
const active = row => !terminal.has(row?.status);
const number = value => Number.isFinite(value) ? value.toLocaleString('en-US', {maximumFractionDigits: 1}) : 'Not received';
const statusNames = {active:'In force',alarm:'Shared warning',refuge:'Refuge cooperation','mutual-aid':'Regional mutual aid',existential:'Joint survival campaign','stood-down':'Stood down',fractured:'Agreement fractured',preparing:'Preparing',travelling:'In transit',moving:'On the move',holding:'Holding position',fighting:'Fighting',returning:'Returning',stranded:'Route blocked',arrived:'Arrived',delivered:'Delivered',returned:'Returned',lost:'Lost',cancelled:'Cancelled',completed:'Completed',building:'Building',suspended:'Work suspended',unavailable:'Progress not received',closed:'Closed',exhausted:'Admission limit reached'};
const status = value => statusNames[value] || 'Status not received';
const purposeNames = {protect:'Protect residents',defend:'Defend the receiving community',contain:'Contain the witnessed threat',escort:'Protect a civilian route',rescue:'Rescue residents',aid:'Deliver civic aid',passengers:'Carry residents to safety',evacuation:'Move residents to safety',refuge:'Prepare independent refuge',information:'Share a witnessed warning'};
const purpose = row => row.name || purposeNames[row.kind] || 'A recorded human commitment';
const stageExplanation = {alarm:'Independent institutions are sharing a witnessed warning.',refuge:'Witnessed harm or a credible local threat has prompted refuge cooperation.', 'mutual-aid':'Paid aid or actual refugees have arrived. Members are coordinating further protection.',existential:'Witnessed mass loss or lethal encroachment has prompted a joint survival campaign.'};
const routeName = row => `${row.sourceName || 'Origin not received'} → ${row.targetName || 'Destination not received'}`;
const atPlace = (row, id) => row.siteId === id || row.sourceId === id || row.targetId === id || rows(row.authorities).some(a => a.siteId === id);
const known = view => view?.humanCoalitions?.visible === true ? view.humanCoalitions : null;
const localRows = (list, id) => rows(list).filter(row => atPlace(row, id));
const recordKey = row => row.id || `${row.coalitionId || ''}-${row.kind || ''}-${row.siteId || row.sourceId || ''}-${row.targetId || ''}`;
const reason = row => row.reason ? `<p class="blocked-reason">${e(row.reason)}</p>` : '';

function localModel(s, view) {
  const model = known(view); if (!model) return null;
  const id = s?.selectedSite, coalitions = localRows(model.coalitions, id), coalitionIds = new Set(coalitions.map(c => c.id));
  const belongs = row => atPlace(row, id) || coalitionIds.has(row.coalitionId);
  return {model, id, coalitions, agreements:localRows(model.agreements,id), aid:localRows(model.aid,id), objectives:rows(model.objectives).filter(belongs), history:rows(model.history).filter(belongs), actions:rows(model.actions).filter(row => (row.siteId || row.payload?.siteId) === id), shipments:localRows(view.humanCoalitionLogistics,id)};
}

function placeLinks(model, selected, tab, section) {
  const places = new Map();
  for (const row of rows(model.coalitions)) {
    if (row.siteId && row.siteName && row.siteId !== selected) places.set(row.siteId,row.siteName);
    for (const a of rows(row.authorities)) if (a.siteId && a.siteName && a.siteId !== selected) places.set(a.siteId,a.siteName);
  }
  for (const row of rows(model.agreements)) for (const side of ['source','target']) {
    if (row[`${side}Id`] && row[`${side}Name`] && row[`${side}Id`] !== selected) places.set(row[`${side}Id`],row[`${side}Name`]);
  }
  if (!places.size) return '';
  return `<details class="human-coalition-elsewhere" data-key="${e(section)}-elsewhere"><summary>Other reported places · ${places.size}</summary><div class="human-coalition-place-links">${[...places].map(([id,name]) => `<button type="button" class="small-button secondary" data-tab="${e(tab)}" data-section="${e(section)}" data-inspect-site="${e(id)}">${e(name)}</button>`).join('')}</div></details>`;
}

/** Only source-provided negotiation actions can become controls. Human aid,
 * refuge and military work remains autonomous. Unknown terms fail closed. */
export function humanCoalitionAction(row) {
  if (!row || !/^(?:life-coalition-|human-coalition-)/.test(row.action || '') || !row.payload || typeof row.payload !== 'object' || Array.isArray(row.payload)) return '';
  const quoted = typeof row.costLabel === 'string' && row.costLabel.trim() || Number.isFinite(row.cost);
  const action = {...row,reason:row.reason || (!quoted ? 'A current cost quote has not been received.' : row.reason),partnerCost:row.civicCost};
  // The cost label already includes both payers when the source provides it.
  if (row.costLabel) delete action.partnerCost;
  return `${pressureAction(action)}${row.consequence && row.consequence !== row.confirmation ? `<p class="human-coalition-consequence">${e(row.consequence)}</p>` : ''}`;
}

function choices(list) {
  const actions = list.map(row => ({row,html:humanCoalitionAction(row)})).filter(x => x.html);
  if (!actions.length) return '<p class="human-coalition-autonomy">These institutions choose and fund their own work. No negotiation is currently offered here.</p>';
  return `<div class="human-coalition-choices" aria-label="Current negotiation choices">${actions.slice(0,2).map(x => `<article data-key="coalition-choice-${e(x.row.id || x.row.payload.actorId)}">${x.html}</article>`).join('')}</div>${actions.length > 2 ? `<details data-key="human-coalition-more-choices"><summary>Other available negotiations · ${actions.length - 2}</summary><div class="human-coalition-choices">${actions.slice(2).map(x => `<article>${x.html}</article>`).join('')}</div></details>` : ''}`;
}

function coalitionCard(c) {
  return `<article class="human-coalition-current" data-key="coalition-${e(recordKey(c))}"><div class="human-coalition-heading"><h3>${e(c.name || c.siteName || 'A received survival agreement')}</h3><span class="human-coalition-status">${e(c.stageName || status(c.stage))} · ${e(status(c.status))}</span></div><p class="human-coalition-summary">${e(c.why || stageExplanation[c.stage] || 'The reason for this agreement has not been received.')}</p>${reason(c)}<details data-key="coalition-${e(recordKey(c))}-terms"><summary>Members, limits and local authority</summary>${rows(c.members).map(member => `<p><strong>${e(member.name || 'A reported institution')}</strong>${Number.isFinite(member.committed) ? ` · ${amount(member.committed)} kg committed` : ''}${Number.isFinite(member.commitment) ? ` · ${amount(member.commitment)} kg agreed limit` : ''}.</p>`).join('')}<p>Each member pays from its own resources and keeps command of its own people and formations. Agreed limits are not a shared treasury.</p>${rows(c.authorities).map(a => `<p><strong>${e(a.siteName || 'A reported place')}</strong>${a.jurisdiction ? ` · ${e(a.jurisdiction)}` : ''}. ${e(a.authority || 'Existing local authority continues.')}</p>`).join('')}<p>Refuge admission does not transfer the receiving community’s government or the arriving residents’ civic identity.</p></details></article>`;
}

function agreementCard(a) {
  const arrived = Number.isFinite(a.arrivedPopulation) ? `${number(a.arrivedPopulation)} people actually arrived` : 'Arrivals not received';
  const departed = Number.isFinite(a.departedPopulation) ? `${number(a.departedPopulation)} departed` : 'Departures not received';
  return `<article class="human-coalition-agreement" data-key="coalition-admission-${e(recordKey(a))}"><h4>${e(routeName(a))}</h4><p>${e(status(a.status))}${a.routeName ? ` · ${e(a.routeName)}` : ''}</p><p class="human-coalition-summary">${e(arrived)} · ${e(departed)}.</p>${reason(a)}${a.why ? `<p>${e(a.why)}</p>` : ''}<p>${Number.isFinite(a.quota) ? `Admission limit: ${number(a.quota)} people. ` : ''}${Number.isFinite(a.paid) ? `Reception paid: ${amount(a.paid)} kg. ` : ''}${a.payer ? `Paid by ${e(a.payer)}.` : ''}</p><p>${e(a.authorityLabel || a.authority || (a.receivingActorName ? `Authority at the refuge remains with ${a.receivingActorName}. Arriving residents keep their civic identity.` : 'The receiving community retains its own authority. Arriving residents keep their civic identity.'))}</p></article>`;
}

function history(list) {
  if (!list.length) return '';
  return `<details class="human-coalition-history" data-key="human-coalition-history"><summary>Earlier warnings and outcomes · ${list.length} received</summary><p>Latest ${Math.min(list.length,12)} dated records. These do not establish current conditions elsewhere.</p>${list.slice(-12).reverse().map(row => `<article><p class="knowledge-dateline">${time(row.at ?? row.time)}${row.siteName ? ` · ${e(row.siteName)}` : ''}</p><p>${e(row.text || row.summary || row.why || 'A change was recorded.')}</p></article>`).join('')}</details>`;
}

export function humanCoalitionsNotice(s, view) {
  const local = localModel(s,view); if (!local) return '';
  const c = local.coalitions.find(active) || local.coalitions[0];
  if (!c) return '';
  return `${c.siteName || 'Reported agreement'} · ${c.stageName || status(c.stage)} · ${status(c.status)}${c.reason ? `: ${c.reason}` : ''}`;
}

export function humanCoalitionsPanel(s, view, {navigationTab='relations'} = {}) {
  const local = localModel(s,view); if (!local) return '';
  const {model,id,coalitions,agreements,actions} = local;
  const places = placeLinks(model,id,navigationTab,'governance-human-coalitions');
  if (!coalitions.length && !agreements.length && !actions.length && !places) return '';
  const current = coalitions.filter(active), previous = coalitions.filter(c => !active(c)), first = current[0] || previous[0];
  const rest = coalitions.filter(c => c !== first);
  return `<section id="governance-human-coalitions" class="panel human-coalitions-panel" aria-label="Human survival agreements" data-key="human-coalitions-${e(id)}"><div class="eyebrow">Human survival networks</div><h2>${first?.siteName ? `A shared response around ${e(first.siteName)}` : 'Reported human cooperation'}</h2><p>Communities share warnings, shelter and aid. Each keeps its own government and resources.</p>${first ? coalitionCard(first) : '<p>No local survival agreement has been received.</p>'}${choices(actions)}${rest.length ? `<details data-key="human-coalition-other-agreements"><summary>Other local agreements · ${rest.length}</summary>${rest.map(coalitionCard).join('')}</details>` : ''}${agreements.length ? `<details data-key="human-coalition-refuge-terms"><summary>Refuge access and actual arrivals · ${agreements.length} routes</summary>${agreements.map(agreementCard).join('')}</details>` : ''}<details data-key="human-coalition-stage-explanation"><summary>Why the response changes</summary><p>A shared warning can lead to refuge cooperation when a witnessed threat puts people or independent homes at risk. Actual aid or refugee arrivals can support regional mutual aid. Witnessed mass loss or lethal encroachment can prompt a joint survival campaign.</p><p>Each step still needs surviving institutions, real funding and an authorized route. A coalition can stand down or fracture when its mandate or resources run out. New safeguards do not erase earlier harm.</p></details>${history(local.history)}${places}</section>`;
}

function travelProgress(row) {
  const duration = row.status === 'returning' ? row.returnDuration : row.duration;
  if (!['preparing','travelling','moving','returning','stranded'].includes(row.status)) return '';
  return Number.isFinite(row.progress) && Number.isFinite(duration) && duration > 0 ? `<p>${row.status === 'returning' ? 'Return passage' : 'Passage progress'}: ${number(row.progress)} sec of ${number(duration)} sec. Arrival is recorded separately.</p>` : '<p>A current passage-progress report has not been received.</p>';
}

function shipmentArrival(row) {
  if (row.kind === 'passengers') {
    if (!Number.isFinite(row.passengers)) return '<p>Passenger count not received.</p>';
    if (row.status === 'arrived') return `<p class="human-coalition-summary">${number(row.passengers)} people actually arrived at ${e(row.targetName || 'the receiving refuge')}.</p>`;
    if (row.status === 'returned') return `<p class="human-coalition-summary">${number(row.passengers)} people returned to ${e(row.sourceName || 'their original port')}.</p>`;
    return `<p class="human-coalition-summary">${number(row.passengers)} people on the recorded manifest. No completed arrival is recorded.</p>`;
  }
  return `<p class="human-coalition-summary">${Number.isFinite(row.delivered) ? `${amount(row.delivered)} kg actually delivered` : 'Delivered amount not received'}${Number.isFinite(row.initialCargo) ? ` from ${amount(row.initialCargo)} kg dispatched` : ''}.${Number.isFinite(row.cargo) && row.cargo > 0 ? ` ${amount(row.cargo)} kg still carried.` : ''}</p>`;
}

function shipmentCard(row) {
  return `<article class="human-coalition-shipment" data-key="coalition-shipment-${e(recordKey(row))}"><div class="human-coalition-heading"><h3>${e(purpose(row))}</h3><span class="human-coalition-status">${e(status(row.status))}</span></div><p>${e(routeName(row))}${row.mode === 'sea' ? ' · Sea passage' : row.mode === 'land' ? ' · Land route' : ''}</p>${shipmentArrival(row)}${travelProgress(row)}${reason(row)}<details data-key="coalition-shipment-${e(recordKey(row))}-receipt"><summary>Funding, authority and the transport receipt</summary><p>${e(row.fundingLabel || row.payer || (row.actorName ? `${row.actorName} funds this commitment from its own account.` : 'The paying institution’s name has not been received.'))}</p>${Number.isFinite(row.cost) ? `<p>Total committed: ${amount(row.cost)} kg${Number.isFinite(row.charterCost) ? `, including ${amount(row.charterCost)} kg for transport` : ''}.</p>` : '<p>The exact paid amount has not been received.</p>'}${row.lost > 0 ? `<p>Recorded cargo loss: ${amount(row.lost)} kg.</p>` : ''}${row.refund > 0 ? `<p>Physically returned cargo: ${amount(row.refund)} kg.</p>` : ''}<p>${e(row.authorityLabel || (row.receivingActorName ? `Authority at the receiving community remains with ${row.receivingActorName}.` : 'The receiving community retains its own authority.'))}</p>${Number.isFinite(row.startedAt) ? `<p class="knowledge-dateline">Committed ${time(row.startedAt)} into this life${Number.isFinite(row.arrivalAt) ? ` · arrival recorded ${time(row.arrivalAt)}` : ''}.</p>` : ''}</details></article>`;
}

function contributionCard(row, shipments) {
  const native = shipments.find(j => j.id === row.nativeId);
  if (native) return ''; // One receipt, rendered once through its native owner.
  return `<article class="human-coalition-contribution" data-key="coalition-contribution-${e(recordKey(row))}"><h4>${e(purpose(row))} · ${e(status(row.status))}</h4><p>${e(routeName(row))}</p>${reason(row)}${row.why ? `<details><summary>Purpose and limits</summary><p>${e(row.why.replaceAll('named native task','agreed work'))}</p></details>` : ''}${Number.isFinite(row.cost) ? `<p>${amount(row.cost)} kg committed${row.payer || row.actorName ? ` by ${e(row.payer || row.actorName)}` : ''}.</p>` : ''}${row.nativeSystem === 'human-coalition-logistics' ? '<p>The payment is recorded. A current arrival or passage report has not been received.</p>' : '<p>Funding is committed; protection or arrival must still be confirmed.</p>'}${['defend','contain','escort'].includes(row.kind) ? `<p>Command of these formations stays with ${e(row.actorName || 'the contributing institution')}. The receiving community keeps its own government.</p>` : ''}</article>`;
}

export function humanCoalitionOperationsNotice(s, view) {
  const local = localModel(s,view); if (!local) return '';
  const current = local.shipments.filter(active), row = current.find(r => r.reason) || current[0];
  if (row) return `${purpose(row)} · ${status(row.status)} · ${routeName(row)}${row.reason ? `: ${row.reason}` : ''}`;
  const commitment = local.aid.find(active);
  return commitment ? `${purpose(commitment)} · ${status(commitment.status)}${commitment.reason ? `: ${commitment.reason}` : ''}` : '';
}

export function humanCoalitionOperationsPanel(s, view) {
  const local = localModel(s,view); if (!local) return '';
  const {model,id,shipments,aid,agreements,objectives} = local;
  const places = placeLinks(model,id,'operations','operations-human-coalitions');
  if (!shipments.length && !aid.length && !agreements.length && !objectives.length && !places) return '';
  const current = shipments.filter(active), previous = shipments.filter(r => !active(r));
  const receipts = aid.filter(row => !shipments.some(j => j.id === row.nativeId));
  const immediateReceipts = receipts.filter(active).slice(0,Math.max(0,2-current.length));
  const otherReceipts = receipts.filter(row => !immediateReceipts.includes(row));
  return `<section id="governance-human-coalitions" class="panel human-coalitions-panel" aria-label="Human aid and refuge movements" data-key="human-coalition-operations-${e(id)}"><div class="eyebrow">Paid human cooperation</div><h2>Aid, refuge and protection</h2><p>Communities fund and direct their own aid and protection. Sent is not yet arrived.</p>${objectives.length ? `<p class="human-coalition-summary">${objectives.slice(0,2).map(o => `${e(purpose(o))}${o.siteName ? ` at ${e(o.siteName)}` : ''}${o.why ? `: ${e(o.why)}` : ''}`).join('<br>')}</p>` : ''}${current.slice(0,2).map(shipmentCard).join('')}${immediateReceipts.map(row => contributionCard(row,shipments)).join('')}${!current.length && !immediateReceipts.length ? '<p>No current passage has been received for this place.</p>' : ''}${current.length > 2 ? `<details data-key="human-coalition-more-passages"><summary>Other ongoing passages · ${current.length-2}</summary>${current.slice(2).map(shipmentCard).join('')}</details>` : ''}${otherReceipts.length ? `<details data-key="human-coalition-paid-work"><summary>Other paid protective work · ${otherReceipts.length}</summary>${otherReceipts.map(row => contributionCard(row,shipments)).join('')}</details>` : ''}${agreements.length ? `<details data-key="human-coalition-operation-refuges"><summary>Refuge routes and arrivals · ${agreements.length}</summary>${agreements.map(agreementCard).join('')}</details>` : ''}${previous.length ? `<details data-key="human-coalition-past-passages"><summary>Completed and interrupted passages · ${previous.length}</summary>${previous.slice(-12).reverse().map(shipmentCard).join('')}</details>` : ''}${places}</section>`;
}
