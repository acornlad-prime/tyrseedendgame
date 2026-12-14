import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {completeCooperativeServices,continueHungerRegime} from '/workspace/shared/lh-v023-campaign/tests/helpers/hunger-campaign-player.js';
import {continueInheritanceJourney} from '/workspace/shared/lh-v023-campaign/tests/helpers/inheritance-player.js';
import {restoreGame,getView} from '/workspace/shared/lh-v023-campaign/src/engine.js';
const branch=process.argv[2]; assert.ok(['cooperative','dominion','unified'].includes(branch));
const start=performance.now(),cpuStart=process.cpuUsage(),milestones=[];
const save=(label,s)=>{milestones.push({label,elapsed:s.elapsed});console.log(JSON.stringify({branch,label,elapsed:s.elapsed,wallSeconds:(performance.now()-start)/1000}));writeFileSync(`/workspace/shared/v023-earned/${branch}-${label.replaceAll(' ','-')}.json`,JSON.stringify(s));};
try{
 const openingPath=process.env.HUNGER_BRANCH_OPENING||'/workspace/shared/v023-earned/stellar-result.json'; const raw=JSON.parse(readFileSync(openingPath,'utf8')); const opening={...(raw.state?raw:{}),state:restoreGame(raw.state||raw)};
 const regime=branch==='cooperative'?completeCooperativeServices(opening,{onMilestone:save}):continueHungerRegime(opening,{government:branch,onMilestone:save,onProgress:(r,s)=>{save('regime-latest',s);console.log('REGIME',JSON.stringify(r));}});
 if(branch!=='cooperative')assert.equal(regime.completed,true,JSON.stringify(regime.report));
 save('regime-ready',regime.state);
 const result=continueInheritanceJourney(regime,{resolution:'separate',dominion:branch==='dominion',expectedConfiguration:branch==='unified'?'host':undefined,inheritanceInstructions:branch==='cooperative'?undefined:{priority:'consume',natives:'rule',autonomy:'bound'},maxSeconds:10000,onProgress:r=>console.log('INHERITANCE',JSON.stringify(r)),onSnapshot:s=>save('inheritance-latest',s)});
 save('final',result.state);assert.equal(result.completed,true,JSON.stringify(result.report));
 const s=result.state,view=getView(s); assert.equal(s.ending.kind,'inheritance');assert.equal(s.late.outcome.resolution,'separate');assert.equal(s.microbialOrigin.legacy,false);assert.deepEqual(restoreGame(structuredClone(s)),s);
 if(branch==='cooperative'){assert.deepEqual(s.late.outcome.configurations,['partnership']);assert.ok(s.hungerServices.jobs.some(j=>j.kind==='water'&&j.serviceSeconds>=120));}
 else{assert.equal(s.hungerSovereignty.government,branch);assert.equal(s.hungerSovereignty.strategy,'conversion');assert.equal(view.hungerSwarm.qualification.qualified,true);const d=s.hungerDomains.jobs.find(j=>j.mode===(branch==='dominion'?'tribute':'convert')&&j.status==='completed');assert.ok(d);if(branch==='unified')assert.deepEqual(s.late.outcome.configurations,['host']);else assert.ok(s.late.outcome.configurations.includes('dominion'));}
 const cpu=process.cpuUsage(cpuStart),report={branch,completed:true,simulatedSeconds:s.elapsed-opening.state.elapsed,totalSimulatedSeconds:s.elapsed,wallSeconds:(performance.now()-start)/1000,cpuSeconds:(cpu.user+cpu.system)/1e6,configurations:s.late.outcome.configurations,spent:s.stats.spent,milestones};writeFileSync(`/workspace/shared/v023-earned/${branch}-report.json`,JSON.stringify(report,null,2));console.log('BRANCH_SUCCESS',JSON.stringify(report));
}catch(e){console.error(e.stack);writeFileSync(`/workspace/shared/v023-earned/${branch}-failure.txt`,String(e.stack));process.exitCode=1;}
