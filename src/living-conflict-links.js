// Read-only shared route constraint. No runtime owner imports or new geography.
export function livingConflictLinkReason(s,fromId,toId){return (s.livingConflict?.cuts||[]).some(c=>c.status==='severed'&&fromId!==toId&&[c.fromId,c.toId].includes(fromId)&&[c.fromId,c.toId].includes(toId))?'This real connection was severed. Restore it with paid local repairs or use another route.':'';}
