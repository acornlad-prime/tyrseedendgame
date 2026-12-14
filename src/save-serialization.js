// Still ordinary complete JSON, with identical parsed values. A handful of
// wide characters otherwise makes Chromium serialize the entire localStorage
// value (and its previous value) as UTF-16. Standard JSON escapes keep this
// storage string Latin-1 without a custom format, decoder, or missing fields.
export function serializeStoredSnapshot(state){
 return JSON.stringify(state).replace(/[\u0100-\uffff]/g,unit=>'\\u'+unit.charCodeAt(0).toString(16).padStart(4,'0'));
}

// JSON escapes add a few code units. If a browser counts quota by UTF-16
// length and that small growth crosses its limit, retain the original plain
// JSON capacity instead. A failed setItem has not replaced the previous save.
export function writeStoredSnapshot(storage,key,serialized,plainFallback){
 try{storage.setItem(key,serialized);}
 catch(error){
  if(error?.name!=='QuotaExceededError')throw error;
  const plain=plainFallback();if(plain===serialized)throw error;
  storage.setItem(key,plain);
 }
}
