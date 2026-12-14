import {HUNGER_DOMAIN_BALANCE_PROFILE,HUNGER_DOMAIN_ALLOCATION_PROFILE} from './hunger-domains.js';

/** Display metadata only: wait targets retain their native progress counters. */
export function workProgressUnits(s,w,{current=true}={}){
 const owner=w.ref.split(':')[0];
 const unit=['federation','federation-voyage'].includes(owner)?'progress':owner==='policy'?'supplied seconds':'seconds';
 if(owner!=='hunger'||w.record?.hungerSystem!=='Domains')return {unit};
 // Even the current phase's unit must not reveal remote changes.
 if(!current)return {unit:'progress'};
 const job=s.hungerDomains?.jobs?.find(j=>j.id===w.record.id);
 if(!job)return {unit}; // Field supply shipments still use travel seconds.
 const mass=[HUNGER_DOMAIN_BALANCE_PROFILE,HUNGER_DOMAIN_ALLOCATION_PROFILE].includes(job.balanceProfile);
 if(mass&&['harvest','convert'].includes(job.mode)&&job.status==='working')return {unit:'kg substrate processed'};
 if(job.balanceProfile===HUNGER_DOMAIN_ALLOCATION_PROFILE&&job.status==='returning')return {
  unit:'departure and freight progress',
  progressParts:[
   {progress:Math.min(90,w.progress),duration:90,unit:'departure work seconds'},
   {progress:Math.max(0,w.progress-90),duration:Math.max(0,w.duration-90),unit:'kg freight processed'},
  ],
 };
 return {unit:'supplied work seconds'};
}
