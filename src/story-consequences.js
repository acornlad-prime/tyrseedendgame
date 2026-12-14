import { BLOCS } from './world-content.js';
const at = (s, id) => s.sites?.find(x => x.id === id);
const place = (s, id) => at(s, id)?.name || 'an unrecorded place';
const name = id => BLOCS.find(b => b.id === id)?.name || id;
const number = n => Math.floor(n || 0).toLocaleString('en-US');

/** Stable references into actual economic records; no inferred achievement. */
export function consequenceEvidence(s, kind, id = null) {
  const records = [];
  if (kind === 'failed-work') {
    for (const p of s.institutions?.projects || []) if (p.status === 'disrupted') records.push({ id: `institution:${p.id}`, siteId: p.siteId, account: `${name(p.actorId)}’s ${p.kind.replaceAll('_', ' ')} at ${place(s, p.siteId)} was disrupted. ${p.reason || 'The funded work did not finish.'} ${number((p.paid?.playerLost || 0) + (p.paid?.institutionLost || 0))} committed biomass is recorded as lost.` });
    for (const p of s.regionalDevelopment?.projects || []) if (['destroyed', 'cancelled'].includes(p.status)) records.push({ id: `regional:${p.id}`, siteId: p.siteId, account: `The funded ${p.kind.replaceAll('_', ' ')} at ${place(s, p.siteId)} was ${p.status}. ${p.reason || 'The earlier commitment is no longer operating.'} Its recorded player and institutional refunds total ${number((p.paid?.playerRefund || 0) + (p.paid?.institutionRefund || 0))} biomass; a refund does not finish the work.` });
    for (const p of s.strategicOperations?.records || []) if (p.status === 'failed') records.push({ id: `strategic:${p.id}`, siteId: p.sourceId, account: `The ${p.kind} from ${place(s, p.sourceId)} toward ${place(s, p.targetId)} failed. ${p.description || ''} The record confirms ${number(p.rescuedCapital)} embodied biomass actually rescued; the intended destination is not proof of arrival.` });
    for (const p of s.settlements?.programs || []) if (p.status === 'destroyed') records.push({ id: `settlement:${p.id}`, siteId: p.siteId, account: `The shared settlement infrastructure at ${place(s, p.siteId)} was destroyed. ${number((p.playerContribution?.lost || 0) + (p.partnerContribution?.lost || 0))} contributed biomass was lost. The fate of its residents remains in their separate located records.` });
  }
  if (kind === 'disputed-migration') {
    const city = at(s, 'metropolis');
    if (s.campaign?.city?.status === 'claiming' && city?.population > 0) records.push({ id: 'city:claiming', siteId: city.id, account: `${number(city.population)} residents still live in Leth while your claim waits for empty ground. The Free Cities’ separate funding, safe neighboring destinations and the residents’ actual consent constrain departure. A claim to their former streets has not moved any of them.` });
    for (const p of s.settlements?.programs || []) if (p.status === 'breached' && (p.breach || '').match(/consent|authority|rule|access/i)) records.push({ id: `settlement:${p.id}`, siteId: p.siteId, account: `The collective program at ${place(s, p.siteId)} is breached: ${p.breach} Its people retain their actual locations and civic identities. They have not consented to another journey simply because the agreement broke.` });
  }
  if (kind === 'cooperative-rescue') {
    for (const p of s.institutions?.projects || []) if (p.joint && p.movedPopulation > 0 && ['evacuation', 'shelter_evacuation'].includes(p.kind)) records.push({ id: `institution:${p.id}`, siteId: p.targetId, account: `Your funded cooperation with ${name(p.actorId)} moved ${number(p.movedPopulation)} people from ${place(s, p.siteId)} to ${place(s, p.targetId)}. The source and destination populations changed through the actual convoy. This is the number who arrived, not the number originally proposed.` });
  }
  return id === null ? records[0] || null : records.find(r => r.id === id) || null;
}
