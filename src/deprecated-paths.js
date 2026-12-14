/** Offer/navigation preference only. Never changes ownership, paid work or history. */
export const deprecatedPathsEnabled=s=>s?.deprecatedPathsEnabled===true;
export const DEPRECATED_PATHS_LABEL='Lesser paths — deprecated / unsupported';
export const DEPRECATED_PATHS_NOTICE='The active game is the devouring swarm. Earlier cooperative, civic and alternate-life paths are retained here as secondary, unsupported content. Opening this menu does not rewrite your history or stop already-paid work.';

export const primaryPlan=p=>p.kind!=='treaty'&&p.kind!=='finale'&&p.kind!=='predatory-finale'&&(p.kind!=='resolve'||p.id==='exodus')&&!['cooperation','migration','dominion','unification','service','ambition','relationship','federation','federation-voyage','regional-development'].some(k=>p.key.startsWith(k+':'));
