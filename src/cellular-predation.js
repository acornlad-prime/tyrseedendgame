/** One bounded attack by existing tissue. This is not a second biomass owner. */
const finite=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const mass=m=>m.seedLivingMassKg+m.investedLivingMassKg+(m.cellular?.structuralMassKg||0);
export const ECOLOGICAL_FORMS=Object.freeze({
 shelter:{prey:'Suspended microbial grazers',competitor:'Attached scavenging films',predator:'Contractile engulfing colonies',method:'The engulfing colonies surround smaller grazers. The narrow ice-wall shelter prevents their surrounding your attached body.',counter:'Shelter prevents passive tissue loss; leaving it to hunt is a separate risk.'},
 brine:{prey:'Salt-tolerant grazing mats',competitor:'Brine-channel scavengers',predator:'Gripping filament colonies',method:'Gripping filaments catch grazing mats along the channel and follow concentrated feeding traces.',counter:'Compact tissue resists their grip; sensing and low-trace feeding make you harder to locate.'},
 surface:{prey:'Light-fed grazing films',competitor:'Spreading surface scavengers',predator:'Mobile engulfing sheets',method:'Engulfing sheets move across the wet surface toward chemical traces and consume exposed grazing films.',counter:'Protection reduces exposed losses; sheltered water or compact geometry prevents passive attacks.'}
});
export const learnedPredation=m=>!!(m.physiology?.archive?.predatoryProof||m.physiology?.jobs.some(j=>j.status==='completed'&&j.to==='predatory'));
export function predatoryRefitReason(m){return !m.surveyed?'Sense the nearby gradient before designing a hunter.':!(m.cellular?.habitat?.patches[m.cellular.patch]?.predatorKg>0)?'Observe a living predator population in this patch first.':'';}
export function predatorHuntQuote(m,reserve=0,modifiers={}){
 const c=m.cellular,p=c?.habitat?.patches[c.patch],body=mass(m),shares=m.physiology?.shares||[1,0,0,0],support=Math.min(1,modifiers.transportSupport??1),targetKg=Math.min(p?.predatorKg||0,body*.15),riskKg=Math.min(m.automaticGrowthKg||0,body*.1),costKg=body*.01;
 const capabilityKg=Math.min(riskKg*3,body*Math.min(shares[0],shares[3])*(.5+.5*support)*(1+.4*(p?.oxygen||0))/(c?.geometry==='cluster'?1.2:1));
 const resistanceKg=targetKg*(1+.5*(p?.threat||0)+.25*Math.min(1,(p?.wasteKg||0)/Math.max(body,1e-30)));
 const ratio=resistanceKg>0?capabilityKg/resistanceKg:0;
 const predictedLossKg=Math.min(riskKg,targetKg*(ratio>=1?.03:.16)*Math.min(3,resistanceKg/Math.max(capabilityKg,1e-30))*(modifiers.exposureMultiplier??1));
 let reason=!p?'This body has no local reactive food web.':!['colony','habitat','tissue'].includes(m.stage)?'A connected colony is needed to hunt.':!m.surveyed?'Sense the nearby population first.':!learnedPredation(m)?'Complete the paid Predatory mesh tissue adaptation first.':c.predation?.job?'A hunt is already in progress.':m.jobs?.some(j=>j.status==='building')||m.physiology?.jobs.some(j=>j.status==='building')?'Finish the current growth or refit before committing this body to a hunt.':!(targetKg>0)?'No living predators remain here to hunt.':!(riskKg>0)?'Grow expendable tissue before risking an attack.':reserve<costKg?'Store food to power the attack.':'';
 return {ok:!reason,reason,costKg,duration:12,targetKg,riskKg,bodyAtStartKg:body,capabilityKg,resistanceKg,ratio,predictedCapturedKg:ratio>=1?targetKg:0,predictedLossKg,favorable:ratio>=1,learned:learnedPredation(m),currentPlan:m.physiology?.plan||null,assumption:'A current-condition estimate, not a guaranteed outcome: surviving tissue, support and actual predator stock are checked when the attack ends. Passive shelter does not protect a deliberately initiated hunt.'};
}
export function startPredatorHunt(m,quote,elapsed){
 const c=m.cellular;c.predation ||= {version:1,job:null,lastOutcome:null,completedCount:0,capturedKg:0,lostKg:0,spentKg:0};
 c.predation.spentKg+=quote.costKg;c.predation.job={patch:c.patch,stage:m.stage,startedAt:elapsed,progress:0,duration:12,targetKg:quote.targetKg,bodyAtStartKg:quote.bodyAtStartKg,riskKg:quote.riskKg,costKg:quote.costKg};
}
export function cancelPredatorHunt(m,elapsed,reason='The attack was abandoned; its spent food is not refunded.'){
 const h=m.cellular?.predation,j=h?.job;if(!j)return null;
 h.lastOutcome={at:elapsed,patch:j.patch,status:'cancelled',targetKg:j.targetKg,capturedKg:0,lostKg:0,costKg:j.costKg,reason};h.completedCount++;h.job=null;return h.lastOutcome;
}
export function tickPredatorHunt(m,dt,elapsed,rates,modifiers,yieldFactor){
 const state=m.cellular?.predation,j=state?.job;if(!j)return null;
 if(m.cellular.patch!==j.patch||m.stage!==j.stage)return cancelPredatorHunt(m,elapsed,'The body left the committed hunting ground; spent food is lost.');
 j.progress=Math.min(j.duration,j.progress+dt*Math.min(rates.powerFactor??1,rates.upkeepSupport??1));if(j.progress<j.duration)return null;
 const c=m.cellular,h=c.habitat,p=h.patches[j.patch],q=predatorHuntQuote(m,Infinity,modifiers),target=Math.min(j.targetKg,p.predatorKg),resistance=target*(1+.5*p.threat+.25*Math.min(1,p.wasteKg/Math.max(mass(m),1e-30))),ratio=resistance>0?q.capabilityKg/resistance:0;
 const capturedKg=ratio>=1?target:0,lostKg=Math.min(j.riskKg,m.automaticGrowthKg,Math.max(0,target*(ratio>=1?.03:.16)*Math.min(3,resistance/Math.max(q.capabilityKg,1e-30))*(modifiers.exposureMultiplier??1)));
 p.predatorKg-=capturedKg;h.digestedKg+=capturedKg;
 const waste=capturedKg*(1-yieldFactor);h.metabolicWasteKg+=waste;c.wasteKg+=waste;p.wasteKg+=waste;p.pending.wasteKg+=waste;
 m.automaticGrowthKg-=lostKg;m.investedLivingMassKg-=lostKg;h.tissueConsumedKg+=lostKg;p.predatorKg+=lostKg*.8;p.wasteKg+=lostKg*.2;p.pending.wasteKg+=lostKg*.2;h.ecologicalWasteKg+=lostKg*.2;
 const trace=Math.min(1,p.trace+.2);p.pending.trace+=trace-p.trace;p.trace=trace;
 state.capturedKg+=capturedKg;state.lostKg+=lostKg;state.completedCount++;state.job=null;
 state.lastOutcome={at:elapsed,patch:j.patch,status:capturedKg>0?'captured':'repelled',targetKg:j.targetKg,capturedKg,lostKg,costKg:j.costKg,reason:capturedKg>0?'Former hunters became food; your damaged tissue was consumed in the struggle.':target>0?'The attack was repelled by the surviving predator population.':'The targeted population was gone before the attack completed.'};
 return {...state.lastOutcome,yield:yieldFactor};
}
export function restorePredation(raw,m,elapsed){
 const fail=()=>{throw Error('The predator hunt or paid outcome is malformed.');},shape=(v,keys)=>v&&Object.keys(v).sort().join()===keys.sort().join();
 if(!shape(raw,['version','job','lastOutcome','completedCount','capturedKg','lostKg','spentKg'])||raw.version!==1||!Number.isSafeInteger(raw.completedCount)||raw.completedCount<0||['capturedKg','lostKg','spentKg'].some(k=>!finite(raw[k])))fail();
 const near=(a,b)=>a<=b+Math.max(a,b,1e-30)*1e-8,h=m.cellular.habitat;
 if(!near(raw.capturedKg,h.digestedKg)||!near(raw.lostKg,h.tissueConsumedKg)||!near(raw.spentKg,m.cellular.spentKg)||!learnedPredation(m))fail();
 if(raw.job){const j=raw.job;if(!shape(j,['patch','stage','startedAt','progress','duration','targetKg','bodyAtStartKg','riskKg','costKg'])||!ECOLOGICAL_FORMS[j.patch]||j.patch!==m.cellular.patch||j.stage!==m.stage||!['colony','habitat','tissue'].includes(j.stage)||['startedAt','progress','targetKg','bodyAtStartKg','riskKg','costKg'].some(k=>!finite(j[k]))||j.startedAt>elapsed||j.duration!==12||j.progress>=12||j.progress>elapsed-j.startedAt+1e-7||!(j.targetKg>0)||!(j.riskKg>0)||!(j.bodyAtStartKg>0)||j.bodyAtStartKg>mass(m)+h.tissueConsumedKg+Math.max(j.bodyAtStartKg,1e-30)*1e-8||j.targetKg>j.bodyAtStartKg*.15*(1+1e-9)||j.riskKg>j.bodyAtStartKg*.1*(1+1e-9)||j.costKg!==j.bodyAtStartKg*.01||!near(j.costKg,raw.spentKg))fail();}
 if(raw.lastOutcome){const r=raw.lastOutcome;if(!shape(r,['at','patch','status','targetKg','capturedKg','lostKg','costKg','reason'])||!ECOLOGICAL_FORMS[r.patch]||!['cancelled','captured','repelled'].includes(r.status)||typeof r.reason!=='string'||r.reason.length>250||['at','targetKg','capturedKg','lostKg','costKg'].some(k=>!finite(r[k]))||r.at>elapsed||r.capturedKg>r.targetKg||!near(r.capturedKg,raw.capturedKg)||!near(r.lostKg,raw.lostKg)||!near(r.costKg,raw.spentKg)||!raw.completedCount||r.status!=='captured'&&r.capturedKg!==0||r.status==='captured'&&!(r.capturedKg>0))fail();}else if(raw.completedCount)fail();
 return structuredClone(raw);
}
