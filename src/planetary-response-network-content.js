/** Bounded coordination, not another treasury, census or combat owner. */
export const PLANETARY_RESPONSE_RULES=Object.freeze({version:1,cadence:30,staleAfter:180,releaseAfter:90,reports:256,commitments:128,links:32,nodes:96,edges:256,shareCost:6,shareDuration:30,freightCost:12});
export const PLANETARY_RESPONSE_CONCERNS=Object.freeze({
 'support-broken':'essential services','support-withdrawn':'essential services','working-cooperation':'independent alternatives','support-kept':'independent alternatives',
 devouring:'safe exits',death:'safe exits',custody:'independent identity',conversion:'independent identity',ecological:'remaining ecology','military-threat':'open approaches',displacement:'refuge accommodation',release:'independent identity'
});
export const PLANETARY_RESPONSE_OBJECTIVES=Object.freeze({predator:'Protect escapes and supplied routes',dominion:'Reclaim only the witnessed holding with supplied forces',cooperation:'Protect essential utilities while preserving independent approaches',departure:'Protect ports and passengers',conserve:'Maintain current commitments; no new deployment'});
