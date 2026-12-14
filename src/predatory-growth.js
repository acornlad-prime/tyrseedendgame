import {distributedBodyOperatingCount} from './distributed-body.js';
import {predatoryLineage,predatoryLineageReason} from './predatory-lineage.js';
import {hiveMutationExpressionReason,hiveMutationsWorkDemand,tickHiveMutations} from './hive-mutations.js';
/** Paid predatory anatomy, not another food or population ledger. Forms allocate
 * the existing body's intake and contraction capacity. All prey remains in the
 * native finite terrain/custody owners and enters their normal digestion. */
export const PREDATORY_FORMS = Object.freeze({
 mesh: {name:'Inherited gripping mesh',cost:42,rate:.7,capacity:1.1,trace:.65,upkeep:.7,description:'Regrow the early gripping-and-sensing design as paid local tissue. Coiling this mesh restrains prey with two effective tendrils, but sacrifices intake and needs more energy than a buried web. It creates no prey and only this body benefits.',prey:'Living prey restrained by a locally grown contractile mesh; actual catches still use the existing hunt and custody controls.'},
 web: {name:'Buried feeding web',cost:24,rate:.85,capacity:.75,trace:.5,upkeep:.3,description:'Fine barbed threads spread below the surface. Slow, quiet intake; an observed route can be wrapped with fewer grasping tendrils.',prey:'Small animals and microbial colonies caught in concealed threads.'},
 sieve: {name:'Living prey sieve',cost:30,rate:1.6,capacity:1.8,trace:1.8,upkeep:.65,description:'A porous fan closes its tooth-lined pores around animals carried by flowing water. High intake needs real prey, circulation and a large gut; exposed surfaces leave a strong trail.',prey:'Drifting microfauna and small aquatic animals. This is a trap, not photosynthesis.'},
 lure: {name:'Bait crown',cost:28,rate:.75,capacity:.8,trace:.85,upkeep:.4,description:'Warm bait nodules imitate the chemistry of edible tissue. An observed group can be drawn onto a prepared route; the gland occupies feeding capacity and leaves a chemical trace.',prey:'Prey follows a chemical lure. A human catch still needs a real observed opportunity and explicit capture.'},
 jaws: {name:'Toothed ground',cost:36,rate:1.25,capacity:1.3,trace:1.5,upkeep:.55,description:'A membrane resembling inert ground folds into a grinding mouth. Strong direct restraint and rapid intake, but moving tissue and damaged surroundings are conspicuous.',prey:'Animals cross a concealed mouth. Large human prey is handled through the existing hunt and custody controls.'},
});
export const PREDATORY_ALLOCATIONS=Object.freeze({feed:{name:'Spread to feed',gather:1,trace:1,transfer:.7,defense:.8,description:'Use the whole feeding surface for intake. Prepared human strikes still need their ordinary tendrils.'},stalk:{name:'Coil for a hunt',gather:.55,trace:.6,transfer:.5,defense:.7,description:'Hold part of the feeding surface ready for restraint. Lower intake buys one additional effective grasping tendril for local hunts.'},haul:{name:'Contract to haul',gather:.4,trace:.8,transfer:1.5,defense:.7,description:'Contractile tissue pumps material along existing links. More freight means less feeding and weaker defense.'},defend:{name:'Brace the perimeter',gather:.3,trace:1.2,transfer:.5,defense:1.35,description:'Brace feeding tissue around the body. Stronger defense costs intake and freight capacity.'},shelter:{name:'Fold and conceal',gather:.35,trace:.25,transfer:.7,defense:1,description:'Retract exposed tissue and shelter your circulation. Feeding continues slowly; this does not erase witnesses or missing people.'}});
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join()===keys.split(' ').sort().join();
const rows=x=>Array.isArray(x)?x:[],at=(s,id)=>rows(s.sites).find(t=>t.id===id),body=(s,id)=>rows(s.predatoryGrowth?.bodies).find(r=>r.siteId===id),num=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
const no=message=>({ok:false,message,reason:message}),yes=message=>({ok:true,message}),alive=t=>t?.owned&&!t.ruined&&t.health>0&&!['sibling','mother'].includes(t.owner);
const record=(s,id)=>{let r=body(s,id);if(!r){r={siteId:id,form:null,tier:0,capitalKg:0,allocation:'feed',changedAt:s.elapsed||0,job:null};s.predatoryGrowth.bodies.push(r);}return r;};
const sync=s=>{s.biomass=rows(s.sites).filter(t=>alive(t)&&!(s.campaign?.daughters||[]).some(d=>['entrusted','independent'].includes(d.status)&&d.holdings?.includes(t.id))).reduce((n,t)=>n+t.biomass,0);};
export const createPredatoryGrowth=()=>({version:1,bodies:[],spentKg:0,recoveredKg:0,lostKg:0});
export const predatoryGrowthHeldMaterial=s=>rows(s.predatoryGrowth?.bodies).reduce((n,r)=>n+r.capitalKg+(r.job?.costKg||0),0);
export function predatoryGrowthEffects(s,site){
 const r=body(s,typeof site==='string'?site:site?.id),t=at(s,r?.siteId),d=PREDATORY_FORMS[r?.form],a=PREDATORY_ALLOCATIONS[r?.allocation]||PREDATORY_ALLOCATIONS.feed;
 if(!d||!alive(t)||s.microbialOrigin&&s.microbialOrigin.stage!=='emerged')return {intakeMultiplier:1,traceMultiplier:1,maintenance:0,capacityKgPerSecond:Infinity,huntBonus:0,transferMultiplier:1,defenseMultiplier:1,form:null};
 // Diminishing catch rate at fixed anatomy prevents a universal multiplier
 // from turning one cheap opening mouth into a continental feeding organ.
 return {intakeMultiplier:d.rate*a.gather,traceMultiplier:d.trace*a.trace,maintenance:d.upkeep*2**r.tier,capacityKgPerSecond:d.capacity*2**r.tier*a.gather,huntBonus:r.allocation==='stalk'&&distributedBodyOperatingCount(s,t,'feeder')>0?(r.form==='mesh'?2:1):0,transferMultiplier:a.transfer,defenseMultiplier:a.defense,form:r.form,tier:r.tier};
}
export function predatoryGrowthWorkDemand(s,site){return (body(s,typeof site==='string'?site:site?.id)?.job?1:0)+hiveMutationsWorkDemand(s,site);}
export function predatoryGrowthQuote(s,p={},api={}){
 const t=at(s,p.siteId||s.selectedSite),r=body(s,t?.id),d=PREDATORY_FORMS[p.id],kind=p.kind||'form';let costKg=0,duration=0,name='',reason='';
 if(!s.predatoryGrowth)reason='This older life has no predatory refit contract.';
 else if(!alive(t)||api.authorityReason?.(s,t))reason='Choose a living body under your own command.';
 else if(s.microbialOrigin&&s.microbialOrigin.stage!=='emerged')reason='Form a compact body before growing predatory anatomy.';
 else if(s.ending)reason='This life has ended.';
 if(kind==='form'){name=d?`Grow ${d.name.toLowerCase()}`:'Choose a predatory form';costKg=d?.cost||0;duration=24;if(!d)reason='Choose a known predatory form.';else if(r?.form===p.id)reason='This form is already installed. Broaden it to increase capacity.';else if(!(t?.organs?.feeder>0))reason='Grow a real feeding tendril first.';else if(!reason)reason=p.id==='mesh'?predatoryLineageReason(s):hiveMutationExpressionReason(s,'form',p.id);}
 else if(kind==='expand'){const current=PREDATORY_FORMS[r?.form];name=current?`Broaden ${current.name.toLowerCase()}`:'Choose installed anatomy';costKg=current?current.cost*2**(r.tier+1):0;duration=28+Math.min(32,(r?.tier||0)*4);if(!current)reason='Install a predatory form first.';else if(r.tier>=16)reason='This body has reached its supported predatory capacity.';}
 else if(kind==='allocation'){name=PREDATORY_ALLOCATIONS[p.id]?.name||'Choose muscle allocation';if(!PREDATORY_ALLOCATIONS[p.id]||!r?.form)reason='Choose an allocation for installed predatory anatomy.';else if(r.allocation===p.id)reason='This allocation is already active.';else if((s.elapsed||0)-r.changedAt<10)reason='Let the previous tissue movement settle for ten seconds.';}
 else if(kind==='reclaim'){name='Reabsorb predatory tissue';if(!r?.form)reason='No predatory form is installed.';}
 else reason='Choose a predatory anatomy action.';
 if(s.event)reason='Answer the current encounter before refitting tissue.';
 if(!reason&&r?.job)reason='Finish the paid refit before changing this anatomy.';
 if(!reason&&rows(s.communityHunting?.cases).some(c=>c.bodySiteId===t.id&&['opportunity','contact'].includes(c.status)&&(c.preparation||c.method)&&(r?.form==='mesh'||['web','lure','jaws'].includes(c.method||c.preparation?.id))))reason='This anatomy is committed to a prepared hunt. Resolve that group before refitting or reallocating.';
 if(!reason&&t.biomass+1e-8<costKg)reason=`Needs ${costKg} kg of usable biomass at this body.`;
 return {kind,id:p.id,siteId:t?.id,name,costKg,duration,reason,description:d?.description||'',refundKg:kind==='reclaim'?(r?.capitalKg||0)*.5:0};
}
export function predatoryGrowthAction(s,action,p={},api={}){
 if(action!=='predatory-growth')return null;const q=predatoryGrowthQuote(s,p,api);if(q.reason)return no(q.reason);
 const r=record(s,q.siteId),t=at(s,r.siteId),m=s.predatoryGrowth;
 if(q.duration){t.biomass-=q.costKg;s.stats.spent+=q.costKg;m.spentKg+=q.costKg;r.job={kind:q.kind,form:q.kind==='form'?q.id:r.form,tier:q.kind==='form'?0:r.tier+1,costKg:q.costKg,duration:q.duration,progress:0};}
 else if(q.kind==='allocation'){r.allocation=q.id;r.changedAt=s.elapsed||0;}
 else if(q.kind==='reclaim'){t.biomass+=r.capitalKg*.5;s.stats.recovered=(s.stats.recovered||0)+r.capitalKg*.5;m.recoveredKg+=r.capitalKg*.5;m.lostKg+=r.capitalKg*.5;r.capitalKg=0;r.form=null;r.tier=0;r.allocation='feed';r.changedAt=s.elapsed||0;}
 sync(s);api.note?.(s,q.duration?`${q.name}: ${q.costKg} kg committed. Existing tissue continues working until the paid refit finishes.`:q.kind==='reclaim'?`Predatory tissue reabsorbed. ${q.refundKg} kg returned; half the investment was lost.`:`${q.name}. Intake and physical traces now follow this muscle allocation.`,'normal');return yes(q.name);
}
export function tickPredatoryGrowth(s,dt,forecast={},api={}){
 const m=s.predatoryGrowth;if(!m)return;
 for(const r of m.bodies){const t=at(s,r.siteId);if(!alive(t)){const lost=r.capitalKg+(r.job?.costKg||0);m.lostKg+=lost;if(lost)s.stats.lost=(s.stats.lost||0)+lost;r.capitalKg=0;r.form=null;r.tier=0;r.job=null;continue;}
  const j=r.job;if(!j)continue;const power=forecast.siteRates?.[r.siteId]?.predatoryGrowthWork?.rate??0;j.progress=Math.min(j.duration,j.progress+dt*Math.max(0,Math.min(1,power)));
  if(j.progress+1e-9<j.duration)continue;
  if(j.kind==='form'){t.biomass+=r.capitalKg*.5;s.stats.recovered=(s.stats.recovered||0)+r.capitalKg*.5;m.recoveredKg+=r.capitalKg*.5;m.lostKg+=r.capitalKg*.5;r.capitalKg=0;}
  r.form=j.form;r.tier=j.tier;r.capitalKg+=j.costKg;r.job=null;r.changedAt=s.elapsed||0;api.note?.(s,`${PREDATORY_FORMS[r.form].name} now operates at ${t.name||'this body'}. Intake still needs finite prey, power, circulation and digestion.`,'normal');
 }tickHiveMutations(s,dt,forecast,api);sync(s);
}
export function predatoryGrowthView(s,f={},api={}){
 if(!s.predatoryGrowth||s.microbialOrigin&&s.microbialOrigin.stage!=='emerged')return null;
 const t=at(s,s.selectedSite);if(!alive(t))return null;const r=body(s,t.id),e=predatoryGrowthEffects(s,t),rate=f.siteRates?.[t.id]||{};
 const a=PREDATORY_ALLOCATIONS[r?.allocation]||PREDATORY_ALLOCATIONS.feed;
 const sources=rate.localHabitat?.sources||[],food=rate.localHabitat?.usableKgPerSecond??rate.gather??0,drain=Math.max(0,food-(rate.biomassRate??food));
 const incoming=rows(f.transfers).filter(x=>x.to===t.id&&x.from!==t.id&&num(x.rate)).reduce((n,x)=>n+x.rate,0),outgoing=rows(f.transfers).filter(x=>x.from===t.id&&x.to!==t.id&&num(x.rate)).reduce((n,x)=>n+x.rate,0);
 const validForecast=Number.isFinite(rate.biomassRate),net=validForecast?rate.biomassRate+incoming-outgoing:null,paused=Boolean(s.paused||s.event||s.ending);
 const flowActivity=!validForecast?'No current flow forecast is available.':incoming>0?`${incoming.toFixed(2)} kg/s incoming supply, ${food.toFixed(2)} kg/s local production and ${outgoing.toFixed(2)} kg/s outgoing supply.`:r?.job?`Tissue refit has ${Math.ceil(r.job.duration-r.job.progress)} seconds of powered work remaining; local production is ${food.toFixed(2)} kg/s.`:rate.localHabitat?.heldKg>0?`${rate.localHabitat.heldKg.toFixed(1)} kg of captured material awaits digestion; local production is ${food.toFixed(2)} kg/s.`:food>0?`Local production is ${food.toFixed(2)} kg/s; outgoing supply is ${outgoing.toFixed(2)} kg/s.`:'No local food production or incoming supply is forecast. Inspect prey sources, energy, the gut or supply links.';
 const choices=Object.entries(PREDATORY_FORMS).map(([id,d])=>({...d,...predatoryGrowthQuote(s,{siteId:t.id,kind:'form',id},api),capacityKgPerSecond:d.capacity,energyUpkeep:d.upkeep,timeToAffordSeconds:t.biomass>=d.cost?0:validForecast&&net>0?(d.cost-t.biomass)/net:null,timeToAffordIsEstimate:true}));
 return {lineage:predatoryLineage(s),siteId:t.id,bottleneck:rate.maintenanceDeficit>0?'Restore energy supply before growing more tissue. Existing maintenance is underfunded.':incoming>0&&food<=0?'This body currently relies on incoming supply. Inspect its living links before adding feeding tissue.':rate.localHabitat?.limitation||rate.limitation||'Compare intake with digestion and freight before investing. More feeding tissue is useful only if the rest of the body can carry and process its catch.',name:r?.form?PREDATORY_FORMS[r.form].name:'Unspecialized feeding tendrils',form:r?.form||null,tier:r?.tier||0,capitalKg:r?.capitalKg||0,effects:e,allocation:a,job:r?.job?{...r.job,rate:rate.predatoryGrowthWork?.rate||0}:null,choices,
  controls:r?.form?[predatoryGrowthQuote(s,{siteId:t.id,kind:'expand'},api),...Object.keys(PREDATORY_ALLOCATIONS).map(id=>({...predatoryGrowthQuote(s,{siteId:t.id,kind:'allocation',id},api),description:PREDATORY_ALLOCATIONS[id].description})),predatoryGrowthQuote(s,{siteId:t.id,kind:'reclaim'},api)]:[],
  economy:{defense:api.defenseAt?.(s,t)??null,reserveKg:t.biomass,usableKgPerSecond:food,drainKgPerSecond:drain,incomingKgPerSecond:incoming,outgoingKgPerSecond:outgoing,netKgPerSecond:net,forecastAvailable:validForecast,paused,foodRemainingKg:t.feedstock,energySupply:rate.supply||0,energyDemand:rate.demand||0,maintenanceDeficit:rate.maintenanceDeficit||0,exhaustionSeconds:rate.localHabitat?.extractionKgPerSecond>0?sources.reduce((n,q)=>n+(q.remainingKg||0),0)/rate.localHabitat.extractionKgPerSecond:null},
  activity:`${paused?'Projected when resumed':'Projected flow'}: ${flowActivity}`,
  description:r?.form?PREDATORY_FORMS[r.form].prey:'Choose a specialized feeding surface, or keep ordinary tendrils. Specialized tissue trades throughput, exposure, energy and hunting capability; it is not a free income multiplier.'};
}
export function restorePredatoryGrowth(raw,s){
 if(raw===undefined)return undefined;const fail=()=>{throw Error('Predatory anatomy and its paid tissue do not reconcile.');};
 if(!exact(raw,'version bodies spentKg recoveredKg lostKg')||raw.version!==1||!Array.isArray(raw.bodies)||raw.bodies.length>rows(s.sites).length||new Set(raw.bodies.map(r=>r.siteId)).size!==raw.bodies.length||!['spentKg','recoveredKg','lostKg'].every(k=>num(raw[k])))fail();
 for(const r of raw.bodies){if(!exact(r,'siteId form tier capitalKg allocation changedAt job')||!at(s,r.siteId)||![null,...Object.keys(PREDATORY_FORMS)].includes(r.form)||!Number.isInteger(r.tier)||r.tier<0||r.tier>16||!num(r.capitalKg)||!PREDATORY_ALLOCATIONS[r.allocation]||!num(r.changedAt)||r.changedAt>s.elapsed||!r.form&&(r.capitalKg!==0||r.tier!==0))fail();
  if((r.form==='mesh'||r.job?.form==='mesh')&&predatoryLineageReason(s))fail();
  if(r.form&&r.capitalKg!==PREDATORY_FORMS[r.form].cost*(2**(r.tier+1)-1))fail();
  if(r.job){const j=r.job,d=PREDATORY_FORMS[j.form];if(!exact(j,'kind form tier costKg duration progress')||!d||!['form','expand'].includes(j.kind)||!Number.isInteger(j.tier)||j.tier<0||j.tier>16||!num(j.progress)||j.progress>=j.duration||j.costKg!==d.cost*2**j.tier||j.duration!==(j.kind==='form'?24:28+Math.min(32,r.tier*4))||j.kind==='form'&&j.tier!==0||j.kind==='expand'&&(j.form!==r.form||j.tier!==r.tier+1))fail();}
 }
 if(Math.abs(predatoryGrowthHeldMaterial({predatoryGrowth:raw})+raw.recoveredKg+raw.lostKg-raw.spentKg)>Math.max(1e-7,raw.spentKg*1e-8)||raw.spentKg>(s.stats?.spent||0)+1e-7)fail();return structuredClone(raw);
}
