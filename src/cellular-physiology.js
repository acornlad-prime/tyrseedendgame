import { predatoryRefitReason } from './cellular-predation.js';
/** Four competing uses of one real body. Fractions never create tissue. */
export const TISSUE_PLANS = Object.freeze({
  balanced: { name: 'Balanced tissue', shares: [.35,.25,.25,.15], description: 'A viable simple body with no extreme demand.' },
  digestive: { name: 'Digestive lining', shares: [.55,.25,.12,.08], description: 'More feeding tissue, less protection and sensing.' },
  transport: { name: 'Circulating network', shares: [.30,.45,.15,.10], description: 'Support broad branching surfaces at an energy cost.' },
  protective: { name: 'Protective membrane', shares: [.23,.22,.47,.08], description: 'Resist exposed conditions, sacrificing exchange area.' },
  predatory: { name: 'Predatory mesh', shares: [.32,.22,.24,.22], description: 'Grow coordinated gripping and sensing tissue: unlock a paid hunt on local predators. Less digestive area than a lining, less armor than a protective membrane; actual tissue and support decide the struggle.' },
  sensory: { name: 'Sensory network', shares: [.25,.25,.15,.35], description: 'Trace gradients and carry better senses into the grown body.' },
});
export const TISSUE_ROLES = ['digestion','transport','protection','sensing'];
export const createCellularPhysiology = () => ({ version: 1, plan: 'balanced', shares: [...TISSUE_PLANS.balanced.shares], processedKg: 0, workKg: [0,0,0,0], spentKg: 0, jobs: [] });
const mass = m => m.seedLivingMassKg + m.investedLivingMassKg + (m.cellular?.structuralMassKg || 0);
export function physiologyRates(m, environment = {}) {
  const p=m.physiology;
  if (!p) return { intakeMultiplier:1, energyMultiplier:1, upkeepKgPerSecond:0, exposureMultiplier:1, sensingMultiplier:1 };
  const [d,t,a,n]=p.shares, shape=m.cellular?.geometry || 'film';
  const exchangeArea=(shape==='film'?1.25:shape==='branch'?1.5:.8)*(1-a*.8);
  const circulationCapacity=(.35+t*2.6)/(shape==='branch'?1.3:shape==='cluster'?.8:1);
  const transportSupport=Math.min(1,circulationCapacity/exchangeArea);
  const environmentalProtection=1+a*(environment.salt || 0)*.65;
  return { intakeMultiplier:(.65+d)*transportSupport*environmentalProtection,
    energyMultiplier:.8+t*.5+n*.7, upkeepKgPerSecond:m.stage==='emerged'?0:mass(m)*(.0004+t*.001+n*.0015),
    exposureMultiplier:Math.max(.45,1-a*.8-n*.3), sensingMultiplier:.7+n*2,
    exchangeArea, circulationCapacity, transportSupport, shares:Object.fromEntries(TISSUE_ROLES.map((k,i)=>[k,p.shares[i]])) };
}
export function physiologyView(m, reserve=0) {
  if (!m.physiology) return null;
  const p=m.physiology, job=p.jobs.find(j=>j.status==='building'), shares=p.shares;
  return { ...structuredClone(p), ...physiologyRates(m), shares:[...p.shares], developmentTargetKg:4,roleTargetKg:1, bodyMassKg:mass(m), maturity:.35+.65*Math.min(1,p.processedKg/4), roleMaturity:p.workKg.map(x=>.35+.65*Math.min(1,x/1)), adultEffects:physiologyAdultEffects(m), limitation:physiologyRates(m).transportSupport<.99?'Circulation cannot support all exposed exchange surface. More transport tissue or a compact shape can help.':'Circulation supports the current exchange surface.',
    tissues:TISSUE_ROLES.map((id,i)=>({id,share:shares[i],massKg:mass(m)*shares[i]})), job:job?{...job,remaining:job.duration-job.progress}:null,
    choices:Object.entries(TISSUE_PLANS).map(([id,plan])=> { const moved=plan.shares.reduce((sum,x,i)=>sum+Math.abs(x-shares[i]),0)/2, costKg=mass(m)*moved*.08;
      return {id,...plan,costKg,duration:20,reason:['frozen','cell','emerged'].includes(m.stage)?'Tissue specialization begins with a colony and ends at emergence.':job?'A tissue refit is already growing.':m.cellular?.predation?.job?'Finish or cancel the committed hunt before refitting.':id==='predatory'&&predatoryRefitReason(m)?predatoryRefitReason(m):id===p.plan?'This tissue plan is already in use.':reserve<costKg?'Store more food for replacement tissue.':''}; }) };
}
export function quotePhysiology(m,id,reserve,customShares) {
  let choice=physiologyView(m,reserve)?.choices.find(c=>c.id===id);
  if(id==='custom'){
    const shares=customShares;
    if(!Array.isArray(shares)||shares.length!==4||shares.some(x=>typeof x!=='number'||!Number.isFinite(x)||x<.05||x>.7)||Math.abs(shares.reduce((a,b)=>a+b,0)-1)>1e-9)return {ok:false,reason:'Allocate all tissue across four roles, with 5%–70% in each.',message:'Allocate all tissue across four roles, with 5%–70% in each.'};
    const moved=shares.reduce((sum,x,i)=>sum+Math.abs(x-m.physiology.shares[i]),0)/2,costKg=mass(m)*moved*.08;
    const sample=physiologyView(m,reserve).choices.find(c=>c.id!==m.physiology.plan);
    choice={...sample,id,shares,costKg,reason:sample.reason==='Store more food for replacement tissue.'?'':sample.reason};
    if(moved<1e-9)choice.reason='This allocation is already in use.';if(reserve<costKg)choice.reason='Store more food for replacement tissue.';
  }
  if (!choice || choice.reason) return {ok:false,reason:choice?.reason || 'Choose a tissue plan.',message:choice?.reason || 'Choose a tissue plan.'};
  return {...choice,ok:true};
}
export function startPhysiology(m,id,reserve,elapsed,customShares) {
  const choice=quotePhysiology(m,id,reserve,customShares);
  if(!choice.ok)return choice;
  const p=m.physiology;
  compactPhysiologyHistory(p);
  p.jobs.push({from:p.plan,to:id,fromShares:[...p.shares],shares:[...choice.shares],massKg:mass(m),cost:choice.costKg,duration:20,progress:0,status:'building',startedAt:elapsed,completedAt:null});
  p.spentKg+=choice.costKg;
  return {ok:true,costKg:choice.costKg,message:'Replacement tissue is committed. Feeding and body growth continue during the refit.'};
}
export function tickPhysiology(m,dt,rates,elapsed) {
  const p=m.physiology;if(!p)return;
  const support=Math.min(rates.powerFactor ?? 1,rates.upkeepSupport ?? 1);
  if(['habitat','tissue'].includes(m.stage) && p.plan!=='balanced'){
    const processed=dt*(rates.intakeKgPerSecond||0)*(rates.yield??1)*support;
    const away=m.cellular.patch!=='shelter',salt=rates.salt ?? (away?.5:.1);
    const functions=[1,away?1:.25,salt,m.surveyed&&away?1:0];
    p.workKg=p.workKg.map((x,i)=>Math.min(1,x+processed*p.shares[i]*functions[i]));
    p.processedKg=p.workKg.reduce((a,b)=>a+b,0);
  }
  const job=p.jobs.find(j=>j.status==='building');if(!job)return;
  job.progress=Math.min(job.duration,job.progress+dt*support*(m.economy?.allocation==='rest'?.1:1));
  if(job.progress>=job.duration){job.status='completed';job.completedAt=elapsed;p.plan=job.to;p.shares=[...job.shares];}
}
export function restoreCellularPhysiology(p,m,spent,elapsed) {
  const fail=()=>{throw Error('The cellular physiology or paid tissue refit is malformed.');};
  const finite=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
  const validShares=x=>Array.isArray(x)&&x.length===4&&x.every(v=>finite(v)&&v>=.05&&v<=.7)&&Math.abs(x.reduce((a,b)=>a+b,0)-1)<1e-9;
  if(!p || Object.keys(p).filter(k=>k!=='archive').sort().join()!==Object.keys(createCellularPhysiology()).sort().join() || p.version!==1 || !(TISSUE_PLANS[p.plan]||p.plan==='custom') || !validShares(p.shares) || !finite(p.processedKg) || p.processedKg>Math.min(4,m.gatheredKg)*(1+1e-9) || !Array.isArray(p.workKg) || p.workKg.length!==4 || p.workKg.some(x=>!finite(x)||x>1) || Math.abs(p.processedKg-p.workKg.reduce((a,b)=>a+b,0))>1e-9 || !finite(p.spentKg) || p.spentKg>spent*(1+1e-9) || !Array.isArray(p.jobs) || p.jobs.length>256)fail();
  let plan='balanced',shares=[...TISSUE_PLANS.balanced.shares],paid=0,last=0;
  const a=p.archive;
  if(Object.hasOwn(p,'archive')&&!a)fail();
  if(a){
    if(Object.keys(a).sort().join()!=='completedCount,lastAt,nonBalancedCount,plan,predatoryProof,shares,spentKg'||!Number.isSafeInteger(a.completedCount)||a.completedCount<32||a.completedCount%32!==0||p.jobs.length<33||p.jobs.length>64||!Number.isSafeInteger(a.nonBalancedCount)||a.nonBalancedCount<0||a.nonBalancedCount>a.completedCount||!(TISSUE_PLANS[a.plan]||a.plan==='custom')||!validShares(a.shares)||a.plan!=='custom'&&JSON.stringify(a.shares)!==JSON.stringify(TISSUE_PLANS[a.plan].shares)||!finite(a.spentKg)||a.spentKg<=0||!finite(a.lastAt)||a.lastAt>elapsed||a.lastAt<20*a.completedCount||!['colony','habitat','tissue'].includes(m.jobs.filter(j=>j.status==='completed'&&j.completedAt<a.lastAt).at(-1)?.to)||a.predatoryProof!==null&&typeof a.predatoryProof!=='object')fail();
    if(a.predatoryProof){
      const j=a.predatoryProof;
      if(j.to!=='predatory'||j.status!=='completed'||!a.nonBalancedCount||j.completedAt>a.lastAt||j.cost>a.spentKg*(1+1e-9))fail();
      const firstColony=m.jobs.find(x=>x.status==='completed'&&['colony','habitat','tissue'].includes(x.to))?.completedAt;
      if(j.from!=='balanced'&&j.startedAt<firstColony+20-1e-7||j.cost===0&&(j.from!=='custom'||a.nonBalancedCount<2))fail();
      // Independently replay the retained paid design receipt, using its actual
      // preceding allocation. No new spending receipt is manufactured.
      validateRefit(j,j.from,j.fromShares,0,0,true);
    }
    plan=a.plan;shares=[...a.shares];paid=a.spentKg;last=a.lastAt;
  }
  function validateRefit(j,plan,shares,last,i,proof=false){
    if(!j || Object.keys(j).sort().join()!=='completedAt,cost,duration,from,fromShares,massKg,progress,shares,startedAt,status,to' || j.from!==plan || (j.from===j.to&&j.to!=='custom') || !(TISSUE_PLANS[j.from]||j.from==='custom') || !validShares(j.fromShares) || (j.from!=='custom'&&JSON.stringify(j.fromShares)!==JSON.stringify(TISSUE_PLANS[j.from].shares)) || !(TISSUE_PLANS[j.to]||j.to==='custom') || !validShares(j.shares) || JSON.stringify(j.fromShares)!==JSON.stringify(shares) || (j.to!=='custom'&&JSON.stringify(j.shares)!==JSON.stringify(TISSUE_PLANS[j.to].shares)) || !finite(j.massKg) || j.massKg<=0 || j.massKg>(mass(m)+(m.cellular?.habitat?.tissueConsumedKg || 0))*(1+1e-9) || !finite(j.cost) || j.duration!==20 || !finite(j.progress) || j.progress>20 || !finite(j.startedAt) || j.startedAt<last || j.startedAt>elapsed || j.progress>elapsed-j.startedAt+1e-7)fail();
    const moved=j.shares.reduce((sum,x,k)=>sum+Math.abs(x-shares[k]),0)/2;
    if(j.to==='custom'&&moved<1e-9)fail();
    if(Math.abs(j.cost-j.massKg*moved*.08)>Math.max(j.cost,1e-30)*1e-9)fail();
    const reached=m.jobs.filter(x=>x.status==='completed'&&x.completedAt<=j.startedAt).at(-1)?.to;
    if(!['colony','habitat','tissue'].includes(reached))fail();
    if(j.status==='completed'){if(!finite(j.completedAt)||j.completedAt<j.startedAt+20-1e-7||j.completedAt>elapsed||j.progress!==20)fail();plan=j.to;shares=[...j.shares];last=j.completedAt;}
    else if(proof||j.status!=='building'||i!==p.jobs.length-1||j.completedAt!==null||j.progress>=20)fail();
    return {plan,shares,last};
  }
  for(const [i,j] of p.jobs.entries()){const next=validateRefit(j,plan,shares,last,i);plan=next.plan;shares=next.shares;last=next.last;paid+=j.cost;}
  if(p.processedKg>0 && !a?.nonBalancedCount && !p.jobs.some(j=>j.status==='completed'&&j.to!=='balanced'))fail();
  if(p.plan!==plan || JSON.stringify(p.shares)!==JSON.stringify(shares) || Math.abs(paid-p.spentKg)>Math.max(paid,1e-30)*1e-9)fail();
  return structuredClone(p);
}
export function physiologyAdultEffects(m,paidAnatomyKg=0) {
  const p=m.physiology,[d,t,a,n]=p.shares, maturity=.35+.65*Math.min(1,p.processedKg/4);
  const [dm,tm,am,nm]=p.workKg.map(x=>.35+.65*Math.min(1,x/1));
  // This is an allocation of tissue already paid for, not an extra inventory.
  const templateMassKg=mass(m)+Math.max(0,paidAnatomyKg);
  const effects={intakeMultiplier:1+d*.4*dm,maintenanceMultiplier:1+(t*.08*tm+n*.12*nm+d*.06*dm),
    exposureMultiplier:1-a*.55*am,defenseMultiplier:1+a*.55*am,sensoryMultiplier:1+n*.9*nm,
    templateMassKg,tissueShares:Object.fromEntries(TISSUE_ROLES.map((k,i)=>[k,p.shares[i]])),maturity,roleMaturity:{digestion:dm,transport:tm,protection:am,sensing:nm}};
  const c=m.cellular,retainedShare=c?.adaptation?Math.min(.15,c.adaptedMassKg/Math.max(1e-30,mass(m))):0;
  effects.intakeMultiplier*=1+retainedShare*(c?.adaptation==='ferment'?.6:c?.adaptation==='membrane'?.4:.2);
  effects.maintenanceMultiplier*=1+retainedShare*(c?.adaptation==='photo'?-.2:c?.adaptation==='ferment'?.3:.15);
  return {...effects,retainedShare};
}

/** Bounded recent detail, unbounded paid lifetime. Archive is a prefix summary,
 * not spendable material; the first learned design keeps its real receipt. */
export function compactPhysiologyHistory(p){
 if(p.jobs.length<64)return;
 const count=Math.floor((p.jobs.length-32)/32)*32,old=p.jobs.slice(0,count);
 if(old.some(j=>j.status!=='completed'))return;
 const a=p.archive||{completedCount:0,nonBalancedCount:0,spentKg:0,lastAt:0,plan:'balanced',shares:[...TISSUE_PLANS.balanced.shares],predatoryProof:null};
 for(const j of old){a.completedCount++;a.nonBalancedCount+=j.to!=='balanced'?1:0;a.spentKg+=j.cost;a.lastAt=j.completedAt;a.plan=j.to;a.shares=[...j.shares];if(j.to==='predatory'&&!a.predatoryProof)a.predatoryProof=structuredClone(j);}
 p.archive=a;p.jobs.splice(0,count);
}
