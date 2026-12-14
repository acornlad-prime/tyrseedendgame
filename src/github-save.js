export const GITHUB_SAVE_REPOSITORY='acornlad-prime/tyrseedendgame';
export const GITHUB_SAVE_BRANCH='development/connected-pacing-v043';
export const MAX_GITHUB_SAVE_BYTES=64*1024*1024;
export function supportsGitHubBridge(location=globalThis.location){return location?.protocol==='http:'&&location?.hostname==='127.0.0.1';}
export function createGitHubSaveClient({fetchImpl=globalThis.fetch,location=globalThis.location,cryptoImpl=globalThis.crypto}={}){
 let token;
 async function request(path,{method='GET',body,signal}={}){
  if(!supportsGitHubBridge(location))throw Object.assign(new Error('Direct GitHub saving needs the local save bridge. The hosted game does not hold your GitHub credentials.'),{code:'setup_required'});
  let response;
  try{response=await fetchImpl(`/api/github-save${path}`,{method,body,signal,credentials:'same-origin',redirect:'error',cache:'no-store',headers:{'X-Long-Hunger-Request':'1',...(method==='POST'?{'X-Long-Hunger-Token':token||'','Content-Type':'text/plain; charset=utf-8'}:{})}});}
  catch(error){if(error.name==='AbortError')throw error;throw Object.assign(new Error(method==='POST'?'The connection stopped before a result arrived. Check the previous upload before saving again.':'The local save bridge is not reachable. Keep its terminal open and reload this dialog.'),{code:method==='POST'?'unconfirmed':'setup_required',uncertain:method==='POST'});}
  let result;try{result=await response.json();}catch{throw Object.assign(new Error('This server is not the Long Hunger save bridge. Start the bridge and open its local game address.'),{code:'setup_required'});}
  if(!response.ok)throw Object.assign(new Error(result.error||'GitHub save failed.'),{code:result.code,uncertain:!!result.uncertain,commit:result.commit});
  return result;
 }
 async function status(options){const result=await request('',options);if(result.repository!==GITHUB_SAVE_REPOSITORY||result.branch!==GITHUB_SAVE_BRANCH||typeof result.token!=='string')throw Error('The bridge returned an unexpected destination. Nothing was uploaded.');token=result.token;return result;}
 async function save(saveText,{original=false,signal}={}){if(!token)throw Error('Check the bridge before saving.');if(typeof saveText!=='string'||!saveText.length)throw Error('This memory is empty.');const bytes=new TextEncoder().encode(saveText);if(new TextDecoder('utf-8',{ignoreBOM:true}).decode(bytes)!==saveText)throw Error('This original memory contains damaged Unicode that cannot be preserved as UTF-8. Keep the original browser memory and its shown text. Nothing was uploaded.');if(bytes.byteLength>MAX_GITHUB_SAVE_BYTES)throw Error('This memory exceeds the 64 MiB save limit.');if(!cryptoImpl?.subtle)throw Error('Checksum verification is unavailable in this browser. Nothing was uploaded.');const expected=Array.from(new Uint8Array(await cryptoImpl.subtle.digest('SHA-256',bytes)),byte=>byte.toString(16).padStart(2,'0')).join('');const result=await request(original?'/original':'/current',{method:'POST',body:saveText,signal});if(!result.verified||result.sha256!==expected)throw Object.assign(new Error('GitHub readback did not match this snapshot. Keep your local memory and check the previous upload.'),{code:'verification_mismatch',uncertain:true});return result;}
 return {status,save,recheck:options=>request('/recheck',{method:'POST',...options})};
}
