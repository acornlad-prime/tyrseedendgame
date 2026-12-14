/** Paid changes to exposed feeding surfaces; no heat resource or free anatomy. */
export const PROCESSING_POSTURES=Object.freeze([
 {id:'neutral',name:'Unmodified surfaces',processing:1,feedingDamage:1,description:'The existing feeding surfaces retain their ordinary throughput and exposure.'},
 {id:'protected',name:'Protected surfaces',processing:.75,feedingDamage:.75,description:'Sheltered feeding surfaces have a 25% lower processing ceiling, but take 25% less damage from observed feeding raids.'},
 {id:'exposed',name:'Exposed surfaces',processing:1.25,feedingDamage:1.25,description:'Open feeding surfaces process up to 25% more, take 25% more feeding-raid damage, and cannot use covert feeding.'},
 {id:'concealed',name:'Concealed surfaces',processing:.55,feedingDamage:1,description:'Narrow feeding surfaces have a 45% lower processing ceiling. A maintained paid covert-feeding plan further hides the actual exposed tissue; losing that plan removes the concealment benefit.'},
]);
const n=x=>Number.isFinite(x)&&x>=0?x:0;
const definition=id=>PROCESSING_POSTURES.find(x=>x.id===id);
const near=(a,b)=>Math.abs(a-b)<=Math.max(1e-7,Math.abs(b)*1e-10);
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(' ')==keys.split(' ').sort().join(' ');
export const processingPostureState=()=>({mode:'neutral',changes:0,setupFuelSpentKg:0,workFuelSpentKg:0,workKg:0,job:null,lastCompletedAt:null,lastCompleted:null});
export function processingPostureEffects(r,covertFactor=0){
 const p=r?.processingPosture,d=definition(p?.mode)||PROCESSING_POSTURES[0],working=!!p?.job,covert=n(covertFactor);
 return {mode:d.id,name:d.name,processingFactor:d.processing*(working?.5:1),feedingDamageFactor:(d.id==='concealed'&&covert>0?.8:d.feedingDamage)*(working?1.15:1),covertFactor:d.id==='exposed'?0:d.id==='concealed'&&!working?Math.min(1,covert*1.5):covert,concealmentEffective:d.id==='concealed'&&covert>0&&!working,transitioning:working};
}
export function processingPostureQuote(r,mode,at,covertFactor=0){
 const d=definition(mode),p=r?.processingPosture||processingPostureState(),basisKg=n(r?.roles?.feeding),costKg=basisKg*.005,workKg=basisKg*.5;
 const reason=!r?'Choose an actual field body.':!d?'Choose a defined feeding posture.':p.job?'Finish or stop the current surface refit first.':mode===p.mode?'These feeding surfaces already use this posture.':!(basisKg>0&&r.roles.freight>0&&r.roles.synapse>0)?'Maintain actual feeding, freight and synaptic tissue before changing its surfaces.':mode==='concealed'&&!(covertFactor>0)?'Maintain a paid local covert-feeding plan before installing concealed surfaces.':r.fuelKg<costKg+workKg*.008?'Fund the surface refit and its work from actual local fuel.':'';
 return {ok:!reason,reason,message:reason,theaterId:r?.theaterId,mode,costKg,basisKg,workKg,minimumSeconds:30,workFuelKg:workKg*.008,name:d?.name||'Feeding posture',description:d?.description||'',before:processingPostureEffects(r,covertFactor),after:processingPostureEffects({...r,processingPosture:{mode,job:null}},covertFactor),warning:'The paid transition shares feeding, freight and synaptic work, halves feeding throughput and raises feeding-raid damage by 15%. Minimum 30 supplied game seconds. Stopping returns no spent fuel or work.'};
}
export function beginProcessingPosture(r,q,at){
 const p=r.processingPosture??=processingPostureState();p.setupFuelSpentKg+=q.costKg;
 p.job={mode:q.mode,basisKg:q.basisKg,requiredWorkKg:q.workKg,workKg:0,suppliedSeconds:0,setupFuelKg:q.costKg,startedAt:at};
}
/** The caller subtracts returned work exactly once from the same native budget. */
export function advanceProcessingPosture(r,budget,dt,at,burn){
 const p=r.processingPosture,j=p?.job;if(!j)return 0;
 const available=Math.max(0,Math.min(n(budget),n(r.fuelKg)/.008)),desired=Math.min(available,Math.max(0,j.requiredWorkKg-j.workKg)),paid=desired>0?burn(desired*.008):0,work=Math.min(desired,paid/.008);
 j.workKg+=work;p.workKg+=work;p.workFuelSpentKg+=paid;
 if(r.operatingFactor>=1-1e-7&&r.roles.feeding>0&&r.roles.freight>0&&r.roles.synapse>0&&available>0)j.suppliedSeconds=Math.min(30,j.suppliedSeconds+dt);
 if(j.workKg+1e-7>=j.requiredWorkKg&&j.suppliedSeconds>=30){p.mode=j.mode;p.changes++;p.lastCompletedAt=at;p.lastCompleted={mode:j.mode,basisKg:j.basisKg,workKg:j.requiredWorkKg,setupFuelKg:j.setupFuelKg,workFuelKg:j.requiredWorkKg*.008,startedAt:j.startedAt,completedAt:at};p.job=null;}
 return work;
}
export function processingPostureView(r,at,covertFactor=0){const p=r?.processingPosture||processingPostureState();return {...structuredClone(p),...processingPostureEffects(r,covertFactor),options:PROCESSING_POSTURES.map(d=>({id:d.id,name:d.name,action:'planetary-metabolism-posture',payload:{theaterId:r.theaterId,mode:d.id},quote:processingPostureQuote(r,d.id,at,covertFactor)})),reason:p.mode==='concealed'&&!(covertFactor>0)?'The covert-feeding plan is not currently paid: the narrowed surfaces still limit throughput, but concealment is ineffective.':p.job?'Surface refit is sharing real work and remains vulnerable.':''};}
export function validProcessingPosture(p,at){
 if(!exact(p,'mode changes setupFuelSpentKg workFuelSpentKg workKg job lastCompletedAt lastCompleted')||!definition(p.mode)||!Number.isSafeInteger(p.changes)||p.changes<0||![p.setupFuelSpentKg,p.workFuelSpentKg,p.workKg].every(x=>Number.isFinite(x)&&x>=0)||!near(p.workFuelSpentKg,p.workKg*.008)||p.lastCompletedAt!==null&&(!Number.isFinite(p.lastCompletedAt)||p.lastCompletedAt<0||p.lastCompletedAt>at)||p.changes===0&&(p.mode!=='neutral'||p.lastCompletedAt!==null||p.lastCompleted!==null)||p.changes>0&&(p.lastCompletedAt===null||p.lastCompleted===null))return false;
 const c=p.lastCompleted;if(c&&(!exact(c,'mode basisKg workKg setupFuelKg workFuelKg startedAt completedAt')||c.mode!==p.mode||!Number.isFinite(c.basisKg)||!(c.basisKg>0)||!near(c.workKg,c.basisKg*.5)||!near(c.setupFuelKg,c.basisKg*.005)||!near(c.workFuelKg,c.workKg*.008)||!Number.isFinite(c.startedAt)||c.startedAt<0||c.completedAt!==p.lastCompletedAt||c.completedAt-c.startedAt<30-1e-7||c.workKg>p.workKg+1e-7||c.setupFuelKg>p.setupFuelSpentKg+1e-7||c.workFuelKg>p.workFuelSpentKg+1e-7))return false;
 const j=p.job;if(j&&c&&(j.startedAt<c.completedAt||j.workKg+c.workKg>p.workKg+1e-7||j.setupFuelKg+c.setupFuelKg>p.setupFuelSpentKg+1e-7))return false;if(j&&!exact(j,'mode basisKg requiredWorkKg workKg suppliedSeconds setupFuelKg startedAt'))return false;
 return !j||!!(definition(j.mode)&&j.mode!==p.mode&&j.basisKg>0&&Number.isFinite(j.basisKg)&&near(j.requiredWorkKg,j.basisKg*.5)&&near(j.setupFuelKg,j.basisKg*.005)&&Number.isFinite(j.workKg)&&j.workKg>=0&&j.workKg<=j.requiredWorkKg+1e-7&&j.workKg<=p.workKg+1e-7&&j.setupFuelKg<=p.setupFuelSpentKg+1e-7&&Number.isFinite(j.suppliedSeconds)&&j.suppliedSeconds>=0&&j.suppliedSeconds<=30&&Number.isFinite(j.startedAt)&&j.startedAt>=0&&j.startedAt<=at&&j.suppliedSeconds<=at-j.startedAt+1e-7);
}
