import {PLANETARY_AWAKENING as C} from './planetary-awakening-content.js';
const n=x=>Number.isFinite(x)?Math.max(0,x):0,clamp=x=>Math.max(0,Math.min(1,n(x)));
const workDone=(kg,work)=>kg>0&&work>=kg*C.workPerKg-Math.max(1e-7,kg*1e-10);
/** pendingRepair is a subset of the resident living/work totals, never a second
 * material owner. Damage removes the same fraction of both resident cohorts.
 * The original cohort's clock is never reset by replacing missing tissue. */
export function awakeningComponentReadiness(s,c){
 const repair=c.pendingRepair,repairKg=n(repair?.livingKg),repairWorkKg=n(repair?.workKg),baseKg=Math.max(0,n(c.livingKg)-repairKg),baseWorkKg=Math.max(0,n(c.workKg)-repairWorkKg),age=Math.max(0,n(s.elapsed)-c.startedAt),repairAge=repair?Math.max(0,n(s.elapsed)-repair.startedAt):0;
 const baseMature=workDone(baseKg,baseWorkKg)&&age>=C.maturitySeconds,repairMature=workDone(repairKg,repairWorkKg)&&repairAge>=C.maturitySeconds,matureKg=(baseMature?baseKg:0)+(repairMature?repairKg:0),mass=n(c.livingKg),scaffoldFactor=c.mineralKg?clamp(1-n(c.scaffoldDamagedKg)/c.mineralKg):1;
 return {baseKg,baseWorkKg,baseMatureKg:baseMature?baseKg:0,workFactor:mass?clamp(n(c.workKg)/(mass*C.workPerKg)):0,ageFactor:mass?(baseKg*clamp(age/C.maturitySeconds)+repairKg*clamp(repairAge/C.maturitySeconds))/mass:0,massFactor:c.targetKg?clamp(mass/c.targetKg):0,matureKg,matureMassFactor:c.targetKg?clamp(matureKg/c.targetKg):0,mature:matureKg>0,scaffoldFactor,integrityFactor:(c.targetKg?clamp(matureKg/c.targetKg):0)*scaffoldFactor,pendingRepairKg:repairKg,pendingRepairWorkKg:repairWorkKg,pendingRepairAgeFactor:clamp(repairAge/C.maturitySeconds),pendingRepairMature:repairMature};
}
export function removeAwakeningResidentFraction(c,fraction){
 const f=clamp(fraction),lostKg=c.livingKg*f,retiredWorkKg=c.workKg*f;c.livingKg-=lostKg;c.workKg-=retiredWorkKg;
 if(c.pendingRepair){c.pendingRepair.removedKg+=c.pendingRepair.livingKg*f;c.pendingRepair.livingKg*=1-f;c.pendingRepair.workKg*=1-f;if(!c.pendingRepair.livingKg)delete c.pendingRepair;}
 return {lostKg,retiredWorkKg};
}
export function payAwakeningResidentWork(c,amountKg){
 const remaining=Math.max(0,c.livingKg*C.workPerKg-c.workKg),paid=Math.min(remaining,n(amountKg)),repair=c.pendingRepair;
 if(repair){const baseRemaining=Math.max(0,(c.livingKg-repair.livingKg)*C.workPerKg-(c.workKg-repair.workKg));repair.workKg+=Math.min(Math.max(0,paid-baseRemaining),Math.max(0,repair.livingKg*C.workPerKg-repair.workKg));}
 c.workKg+=paid;return paid;
}
export function settleAwakeningRepair(s,c){
 const r=awakeningComponentReadiness(s,c);if(c.pendingRepair&&r.pendingRepairMature&&r.matureKg>=c.livingKg-Math.max(1e-7,c.livingKg*1e-10))delete c.pendingRepair;
}
