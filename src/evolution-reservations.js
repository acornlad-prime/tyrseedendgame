/** Read-only cross-system commitments, independent of any simulation dispatcher. */
const live = row => ['preparing','encounter','working','returning'].includes(row.status);
export const expeditionMindBusy = (s,id) => !!id && (s.evolutionExpeditions?.records||[]).some(r=>live(r)&&r.participantId===id);
export const expeditionSiteBusy = (s,id) => !!id && (s.evolutionExpeditions?.records||[]).some(r=>live(r)&&[r.siteId,r.participantSiteId].includes(id));
