/** A preference for future standing batches. Custody and all material stay in
 * their existing owners; a reserved captive is not food or a completed brain. */
const n=x=>Number.isFinite(x)?Math.max(0,x):0,now=s=>n(s.elapsed),model=s=>s.planetaryCustodyPolicy;
const base=()=>({mode:'food',fraction:0,targetEquivalents:0});
const valid=p=>p&&['food','fraction','capacity'].includes(p.mode)&&Number.isFinite(p.fraction)&&p.fraction>=0&&p.fraction<=1&&Number.isFinite(p.targetEquivalents)&&p.targetEquivalents>=0&&p.targetEquivalents<=1e12&&(p.mode!=='capacity'||p.targetEquivalents>0);
const no=reason=>({ok:false,reason,message:reason});
export function planetaryCustodyPolicyQuote(s,action,p={}){
 if(action!=='planetary-invasion-custody-policy')return null;
 if(!s.planetaryInvasion||s.ending)return no('Choose future custody treatment during a living planetary campaign.');
 if(p.theaterId&&!s.planetaryMetabolism?.nodes?.[p.theaterId])return no('Choose an actual field body for this local policy.');
 const policy={mode:p.mode,fraction:p.mode==='fraction'?p.fraction:0,targetEquivalents:p.mode==='capacity'?p.targetEquivalents:0};
 if(!valid(policy))return no('Choose food, a retained fraction from zero to one, or a finite useful-cognition target.');
 return {ok:true,theaterId:p.theaterId||null,policy,name:'Set future captive treatment',description:'This affects future standing batches only. Already ordered digestion is unchanged. Reserved people remain in custody until actual neural support and paid retention are available.'};
}
export function planetaryCustodyPolicyAction(s,action,p={}){
 const q=planetaryCustodyPolicyQuote(s,action,p);if(!q?.ok)return q;if(p.confirm!==true)return no('Confirm the future biomass versus neural-retention allocation.');
 s.planetaryCustodyPolicy??={version:1,changedAt:now(s),default:base(),theaters:{}};const m=model(s);if(q.theaterId)m.theaters[q.theaterId]={...q.policy};else m.default={...q.policy};m.changedAt=now(s);return {...q,message:'Future standing batches follow this allocation. Reserved captives will not fall through to automatic digestion.'};
}
export function planetaryCustodyDisposition(s,theaterId,source={},api={}){
 const policy=model(s)?.theaters?.[theaterId]||model(s)?.default||base(),captured=Math.floor(n(source.captured));
 let reservePeople=0,reason='';
 if(policy.mode==='fraction')reservePeople=Math.min(captured,Math.max(0,Math.ceil((n(source.consumed)+n(source.incorporated)+captured)*policy.fraction)-n(source.incorporated)));
 if(policy.mode==='capacity'){const q=api.planetaryNeuralRetentionTarget?.(s,{theaterId,targetEquivalents:policy.targetEquivalents});reservePeople=q?Math.min(captured,Math.ceil(n(q.peopleNeeded))):captured;if(!q)reason='Useful-cognition targeting is unavailable; reserved captives remain alive rather than being digested.';else reason=q.reason||'';}
 const capacity=api.planetaryNeuralRetentionCapacity?.(s,theaterId),retainNow=Math.min(reservePeople,Math.floor(n(capacity?.additionalPeople))),holdPeople=reservePeople-retainNow;
 if(holdPeople>0)reason=capacity?.reason||reason||'Grow and supply actual neural support before retaining these reserved captives.';
 return {policy:{...policy},captured,reservePeople,retainNow,holdPeople,digestPeople:captured-reservePeople,reason};
}
export function planetaryCustodyPolicyView(s){const m=model(s);return {active:!!m,changedAt:m?.changedAt??null,default:{...(m?.default||base())},theaters:structuredClone(m?.theaters||{}),description:'A standing allocation reserves living captives before digestion. Neural support, maturation and upkeep are still paid at the receiving body.'};}
export function restorePlanetaryCustodyPolicy(raw,s){if(raw==null)return null;const fail=()=>{throw Error('Invalid planetary custody preference.');},exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===keys.split(' ').sort().join('|');if(!exact(raw,'version changedAt default theaters')||raw.version!==1||!Number.isFinite(raw.changedAt)||raw.changedAt<0||raw.changedAt>now(s)||!raw.theaters||Array.isArray(raw.theaters)||!exact(raw.default,'mode fraction targetEquivalents')||!valid(raw.default))fail();for(const [id,p]of Object.entries(raw.theaters))if(!s.planetaryMetabolism?.nodes?.[id]||!exact(p,'mode fraction targetEquivalents')||!valid(p))fail();return structuredClone(raw);}
