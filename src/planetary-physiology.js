import {PLANETARY_METABOLISM as M} from './planetary-metabolism-content.js';

/** Optional policy on existing paid field tissue, not a new resource owner. */
export const TRIAGE_POLICIES=['proportional','coordination','defense','abandon-growth'];
const n=x=>Number.isFinite(x)&&x>=0?x:0;
export function physiologyState(){return {triage:'proportional',strain:0,surge:null,surgeFuelSpentKg:0,surgeDamageKg:0};}
export function validPhysiology(p,elapsed){
 if(!p||Object.keys(p).sort().join('|')!==['triage','strain','surge','surgeFuelSpentKg','surgeDamageKg',...(Object.hasOwn(p,'developmentSurges')?['developmentSurges']:[])].sort().join('|')||!TRIAGE_POLICIES.includes(p.triage)||![p.strain,p.surgeFuelSpentKg,p.surgeDamageKg].every(x=>Number.isFinite(x)&&x>=0)||p.strain>120)return false;
 const q=p.surge;return q===null||q&&Object.keys(q).sort().join('|')===['target','linkId','startedAt','endsAt','paidFuelKg',...(Object.hasOwn(q,'developmentId')?['developmentId']:[])].sort().join('|')&&['repair','unload','maturation'].includes(q.target)&&(q.linkId===null||typeof q.linkId==='string')&&Number.isFinite(q.startedAt)&&q.startedAt>=0&&q.startedAt<=elapsed&&Number.isFinite(q.endsAt)&&q.endsAt>q.startedAt&&[20,60].includes(q.endsAt-q.startedAt)&&Number.isFinite(q.paidFuelKg)&&q.paidFuelKg>0;
}
// These receipts are prospective: an older paid surge has no developmentId and
// earns no biological credit. Completed/missing cohorts never become new tissue.
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===keys.split(' ').sort().join('|');
const finite=x=>Number.isFinite(x)&&x>=0;
const developmentReceipts=r=>r?.physiology?.developmentSurges||[];
export const MAX_DEVELOPMENT_SURGES=256;
export function broodDevelopmentCredits(r){const credits=new Map();for(const q of developmentReceipts(r))for(const b of q.broods)credits.set(b.id,n(credits.get(b.id))+n(b.seconds));return credits;}
export function broodDevelopmentSeconds(r,b,credits=broodDevelopmentCredits(r)){return Math.min(M.maturationSeconds/2,n(credits.get(b.id)));}
export function broodDevelopmentReadyAt(r,b,credits=broodDevelopmentCredits(r)){const earned=broodDevelopmentSeconds(r,b,credits);return earned>0?Math.max(b.createdAt+M.maturationSeconds/2,b.readyAt-earned):b.readyAt;}
export function broodSurgeDevelopmentSaving(r,elapsed,seconds){const credits=broodDevelopmentCredits(r);return Math.max(0,...r.broods.map(b=>{const remaining=Math.max(0,broodDevelopmentReadyAt(r,b,credits)-elapsed),realWait=Math.max(0,b.createdAt+M.maturationSeconds/2-elapsed);return Math.max(0,Math.min(seconds,M.maturationSeconds/2-broodDevelopmentSeconds(r,b,credits),remaining/2,remaining-realWait));}));}
export function broodHasDevelopmentReceipt(r,b){return developmentReceipts(r).some(q=>q.broods.some(x=>x.id===b.id));}
export function compactDevelopmentSurges(r){const ph=r.physiology;if(ph?.developmentSurges)ph.developmentSurges=ph.developmentSurges.filter(q=>q.id===ph.surge?.developmentId||q.broods.some(x=>r.broods.some(b=>b.id===x.id)));}
export function beginDevelopmentSurge(r,id,elapsed,seconds,paidFuelKg){
 const ph=r.physiology;compactDevelopmentSurges(r);const credits=broodDevelopmentCredits(r);
 const broods=r.broods.filter(b=>b.readyAt>elapsed&&broodDevelopmentSeconds(r,b,credits)<M.maturationSeconds/2).map(b=>({id:b.id,createdAt:b.createdAt,readyAt:b.readyAt,seconds:0}));
 if(!broods.length)return;
 ph.developmentSurges??=[];ph.developmentSurges.push({id,startedAt:elapsed,endsAt:elapsed+seconds,stoppedAt:null,lastAt:elapsed,suppliedSeconds:0,paidFuelKg,broods});ph.surge.developmentId=id;
}
export function stopDevelopmentSurge(r,elapsed){const q=developmentReceipts(r).find(x=>x.id===r.physiology?.surge?.developmentId);if(q)q.stoppedAt=Math.min(elapsed,q.endsAt);}
export function advanceDevelopmentSurge(r,id,elapsed,dt,supplied){
 const q=developmentReceipts(r).find(x=>x.id===id);if(!q||q.stoppedAt!==null)return;
 const until=Math.min(elapsed,q.endsAt),seconds=Math.max(0,until-Math.max(elapsed-dt,q.startedAt,q.lastAt));q.lastAt=Math.max(q.lastAt,until);
 if(!(seconds>0)||!supplied)return;
 q.suppliedSeconds+=seconds;const credits=broodDevelopmentCredits(r),broods=new Map(r.broods.map(b=>[b.id,b]));
 for(const x of q.broods){const b=broods.get(x.id);if(b)x.seconds+=Math.min(seconds,Math.max(0,M.maturationSeconds/2-broodDevelopmentSeconds(r,b,credits)));}
}
export function validDevelopmentSurges(r,elapsed,serial){
 const ph=r.physiology;if(!ph)return true;
 if(!Object.hasOwn(ph,'developmentSurges'))return !ph.surge?.developmentId;
 const qs=ph.developmentSurges;if(!Array.isArray(qs)||qs.length>MAX_DEVELOPMENT_SURGES)return false;
 let fuel=0,lastEnd=-1;const ids=new Set(),credit=new Map();
 for(const q of qs){
  if(!exact(q,'id startedAt endsAt stoppedAt lastAt suppliedSeconds paidFuelKg broods')||!/^planetary-development-surge-[1-9][0-9]*$/.test(q.id)||Number(q.id.split('-').at(-1))>serial||ids.has(q.id)||!['startedAt','endsAt','lastAt','suppliedSeconds','paidFuelKg'].every(k=>finite(q[k]))||!(q.paidFuelKg>0)||![20,60].includes(q.endsAt-q.startedAt)||q.startedAt<lastEnd||q.startedAt>elapsed||q.lastAt<q.startedAt||q.lastAt>Math.min(elapsed,q.endsAt)+1e-7||q.suppliedSeconds>q.lastAt-q.startedAt+1e-7||!Array.isArray(q.broods)||!q.broods.length||q.broods.length>=M.maxBroodsPerTheater)return false;
  if(q.stoppedAt!==null&&(!finite(q.stoppedAt)||q.stoppedAt<q.startedAt||q.stoppedAt>Math.min(elapsed,q.endsAt)||q.lastAt>q.stoppedAt+1e-7))return false;
  ids.add(q.id);fuel+=q.paidFuelKg;lastEnd=q.stoppedAt??q.endsAt;
  const active=ph.surge?.developmentId===q.id;
  if(active&&(ph.surge.target!=='maturation'||ph.surge.startedAt!==q.startedAt||ph.surge.endsAt!==q.endsAt||ph.surge.paidFuelKg!==q.paidFuelKg||q.stoppedAt!==null)||!active&&q.stoppedAt===null&&q.endsAt>elapsed)return false;
  const seen=new Set();
  for(const x of q.broods){
   if(!exact(x,'id createdAt readyAt seconds')||typeof x.id!=='string'||!/^planetary-brood-[1-9][0-9]*$/.test(x.id)||Number(x.id.split('-').at(-1))>serial||seen.has(x.id)||!['createdAt','readyAt','seconds'].every(k=>finite(x[k]))||x.createdAt>q.startedAt||x.readyAt<=q.startedAt||x.readyAt<x.createdAt+M.maturationSeconds||x.seconds>q.suppliedSeconds+1e-7)return false;
   seen.add(x.id);const b=r.broods.find(b=>b.id===x.id);if(b&&(b.createdAt!==x.createdAt||b.readyAt!==x.readyAt))return false;
   const old=credit.get(x.id);if(old&&(old.createdAt!==x.createdAt||old.readyAt!==x.readyAt))return false;
   credit.set(x.id,{createdAt:x.createdAt,readyAt:x.readyAt,seconds:(old?.seconds||0)+x.seconds});
  }
 }
 if(fuel>ph.surgeFuelSpentKg+Math.max(1e-7,fuel*1e-10)||ph.surgeFuelSpentKg>r.fuelSpentKg+Math.max(1e-7,r.fuelSpentKg*1e-10)||ph.surge?.developmentId&&!ids.has(ph.surge.developmentId))return false;
 return [...credit.values()].every(x=>x.seconds<=M.maturationSeconds/2+1e-7&&x.seconds<=elapsed-x.createdAt+1e-7);
}
export function activePhysiologySurge(r,elapsed,target,linkId=null){const p=r?.physiology,q=p?.surge;return q&&q.target===target&&q.endsAt>elapsed&&(!linkId||q.linkId===linkId)?q:null;}
/** Same total starvation loss; deprioritized physical pools absorb it first. */
export function triageLosses(r,immatureKg,reclaimKg,fraction){
 const pools={...r.roles,immatureKg,reclaimKg},policy=r.physiology?.triage||'proportional';
 if(policy==='proportional')return Object.fromEntries(Object.entries(pools).map(([k,v])=>[k,n(v)*fraction]));
 const protectedRoles=policy==='coordination'?['synapse','freight']:policy==='defense'?['defense']:[],order=policy==='abandon-growth'?['immatureKg','reclaimKg',...Object.keys(r.roles)]:[...Object.keys(r.roles).filter(k=>!protectedRoles.includes(k)),'immatureKg','reclaimKg',...protectedRoles];
 let left=Object.values(pools).reduce((a,b)=>a+n(b),0)*fraction;const losses=Object.fromEntries(Object.keys(pools).map(k=>[k,0]));
 for(const k of order){const kg=Math.min(n(pools[k]),left);losses[k]=kg;left=Math.max(0,left-kg);}return losses;
}
/** Real developmental stage: investment is initially exposed, never mature early. */
export function planetaryDevelopmentPhase(b,elapsed,mode='legacy'){
 const work=n(b.requiredWorkKg),progress=work?Math.min(1,n(b.workKg)/work):0,aged=elapsed>=b.readyAt,sheathed=progress>=.5;
 return {phase:aged&&progress>=1?'mature':sheathed?'supported sheathing':'exposed thin growth',workFactor:mode==='protected'?.6:1,exposureFactor:mode==='protected'?.5:mode==='rapid'&&!sheathed?2:1,ready:aged&&progress>=1};
}
export function physiologyView(r,elapsed){const p=r?.physiology||physiologyState();return {...structuredClone(p),active:!!p.surge&&p.surge.endsAt>elapsed,safeSeconds:Math.max(0,30-p.strain),recovery:'Strain clears only while holding expansion, supplied and with surviving freight and synapses. Paid surge fuel is never refunded.'};}
