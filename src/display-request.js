// Display requests describe UI selection only. They are never command authority.
// Keep the signature deterministic so opening/reopening a panel cannot accept a
// response produced for a different screen, theater or input draft.
export function displayRequestSignature(request){
 const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
 return JSON.stringify(canonical(request));
}
export function displayReplyMatches(meta,reply,{revision,minimumRevision=-1,signature,visible=true}={}){
 return visible&&reply?.id===meta?.id&&reply?.requestSignature===meta?.requestSignature&&reply?.snapshotRevision===meta?.snapshotRevision&&Number.isSafeInteger(meta?.snapshotRevision)&&meta.snapshotRevision<=revision&&meta.snapshotRevision>=minimumRevision&&meta?.requestSignature===signature;
}
// Painting may resolve a previously unset local selection (for example the
// first adult body workspace). Recheck AFTER paint rather than declaring the
// response current solely because native time did not advance.
export function displayNeedsRefresh(meta,{signature,elapsed},reportedElapsed){
 return meta.requestSignature!==signature||reportedElapsed!==elapsed;
}
