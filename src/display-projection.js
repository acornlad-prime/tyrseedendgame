// Display-only scope. Native commands, saves and complete diagnostic views do
// not use this request. A deferred section is deliberately not an empty result.
export const DISPLAY_REQUEST_VERSION=1;
export function normalizeDisplayRequest(request){
 if(request==null)return null;
 if(request.version!==DISPLAY_REQUEST_VERSION)throw new Error('Unsupported display request version.');
 if(typeof request.tab!=='string'||!Array.isArray(request.openSections)||request.openSections.some(x=>typeof x!=='string'))throw new Error('Invalid display request.');
 return {...request,siteId:request.siteId??null,theaterId:request.theaterId??null,openSections:[...new Set(request.openSections)].sort()};
}
export function selectedDisplayTheater(theaters=[],fronts=[],selectedId=null){
 return theaters.find(t=>t.id===selectedId)||theaters.find(t=>t.tissueKg>0||t.immatureKg>0)||theaters.find(t=>fronts.some(f=>(f.theaterIds||[]).includes(t.id)))||theaters[0]||null;
}
export function cognitionOffersRequested(request,theaterId){
 return !request||(request.tab==='operations'||request.tab==='lesser')&&request.theaterId===theaterId&&request.openSections.includes(`invasion-plans-${theaterId}`);
}

export function substrateDetailsRequested(request,theaterId){
 return !request||(request.tab==='operations'||request.tab==='lesser')&&request.theaterId===theaterId&&request.openSections.includes(`invasion-substrate-${theaterId}`);
}

// The complete proof is built for internal view owners first. Only its audited
// display consumers cross the worker boundary: materialAccount reads scalar
// body ledgers; detectionStrip reads supplied formations; worldHarvestPanel
// reads war.defeated. Default getView remains the complete diagnostic API.
export function finalizeDisplayProjection(view,request){
 if(!request||!view.planetaryInvasion?.active)return view;
 const invasion=view.planetaryInvasion,proof=invasion.proof;
 if(proof){
  invasion.proof={body:Object.fromEntries(Object.entries(proof.body||{}).filter(([,v])=>v===null||typeof v!=='object')),war:{defeated:proof.war?.defeated,suppliedFormations:proof.war?.suppliedFormations}};
  view.displayProjection.sections.planetaryProof='summary';
 }
 return view;
}

// Call only after canCompactOperationsState has accepted the complete view.
// Computation and internal consumers already ran; this trims worker payload only.
export const OPERATIONS_DEFERRED_SECTIONS=Object.freeze(['hungerDomains','planetaryCivilization','contestedFreight','livingBodyNetwork','discoveries','hungerBiosphere','livingPlanet','configurations','dominion','communityHunting','hiveMutations','planetaryResponseNetwork','swarmPhysical','institutions','neuralAttention','hungerResponse']);
export function compactOperationsView(view){
 const out={...view};
 for(const key of OPERATIONS_DEFERRED_SECTIONS)delete out[key];
 out.displayProjection={...view.displayProjection,deferredSections:[...OPERATIONS_DEFERRED_SECTIONS]};
 return out;
}

export function selectedTheaterDetailsScope(request){return !!request&&(request.tab==='operations'||request.tab==='lesser');}
