/** Four fresh paths, original journal, separate planetary acceptance. */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {prepareReceivingInfrastructure,FIXTURE_MODE} from './helpers/fixture-receiving-infrastructure.mjs';
import {FreshPathDriver} from './helpers/fresh-path-driver.mjs';
import {acquireFreshPathLock} from './helpers/fresh-path-lock.mjs';
import {createPlanetaryCampaignAdapter,planetaryCampaignCompleted,currentPlanetaryEndingAssessment} from './helpers/planetary-campaign-wrapper.mjs';
import {PLANETARY_REPRESENTATIVE_ROWS} from './helpers/planetary-goal-evidence.mjs';
const arg=name=>{const i=process.argv.indexOf(name);return i<0?undefined:process.argv[i+1];};
if(process.argv.includes('--list'))console.log(JSON.stringify(PLANETARY_REPRESENTATIVE_ROWS,null,2));
else{
 const rowId=arg('--row'),output=arg('--output');
 if(!PLANETARY_REPRESENTATIVE_ROWS.includes(rowId)||!output)throw new Error('Usage: node scripts/run-planetary-path.mjs --row PAIR --output EMPTY_ROW_DIR [--resume] [--wall-seconds 60]');
 const government=rowId.split('-')[1];
 const base=(await import(`./helpers/fresh-${government}-adapter.mjs`)).default;
 const planner=(await import('./helpers/planetary-campaign-planner.mjs')).advancePlanetaryProgramme;
 const release=acquireFreshPathLock(output),onExit=()=>release();process.once('exit',onExit);
 try{
  const d=new FreshPathDriver({rowId,output,resume:process.argv.includes('--resume')});
  const files=[`scripts/helpers/fresh-${government}-adapter.mjs`,'scripts/helpers/planetary-campaign-planner.mjs','scripts/helpers/planetary-campaign-wrapper.mjs','scripts/helpers/planetary-goal-evidence.mjs',...(rowId==='migratory-unified'?['scripts/helpers/migration-offworld-player.mjs']:[])];
  const requestedStep=Number(arg('--step-seconds')||1);
  const stepSeconds=(d.record.progress.planetaryAcceptance?.programmeReady||d.record.progress.migrationOffworld)?1:requestedStep;
  if(![1,2,3].includes(requestedStep)||requestedStep!==1&&!['resource-assisted-functional-not-earned','fixture-assisted-functional-not-earned'].includes(d.record.validationMode))throw Error('Only assisted quiet waits may use native outer steps of2or3seconds.');
  d.log('planetary-driver-context',{files:files.map(file=>({file,sha256:createHash('sha256').update(readFileSync(resolve(file))).digest('hex')})),sourceStatus:execFileSync('git',['status','--porcelain','--','src','scripts'],{encoding:'utf8'}).trim(),stepSeconds});
  const adapter=createPlanetaryCampaignAdapter(base,planner);
  const safeAdapter=async driver=>{if(driver.record.validationMode===FIXTURE_MODE&&driver.record.assistance?.fixtureBoundary)prepareReceivingInfrastructure(driver,{reason:'Previously approved receiving infrastructure setup, applied once to newly commissioned real corridor district.'});if(stepSeconds>1&&(driver.record.progress.planetaryAcceptance?.programmeReady||driver.record.progress.migrationOffworld))return {yield:true};return adapter(driver);};
  const historical=await d.runSlice(safeAdapter,{wallSeconds:Number(arg('--wall-seconds')||60),stepSeconds});
  const acceptance=d.record.progress.planetaryAcceptance;
  let completionAssessment=null;
  if(rowId==='migratory-unified'&&acceptance&&(historical.assessment.complete||d.state.ending)){
   // runSlice stops on the ending itself. Observe that exact final native state,
   // not the last scheduled pre-ending sample; do not advance simulation time.
   const checked=currentPlanetaryEndingAssessment(d);completionAssessment=checked.assessment;
   const dir=join(output,'planetary-sources');mkdirSync(dir,{recursive:true});
   const file=`native-completion-${d.state.elapsed}.json.gz`;writeFileSync(join(dir,file),gzipSync(JSON.stringify(d.state)));
   acceptance.completionEvidence={elapsed:d.state.elapsed,sourceFile:`planetary-sources/${file}`,sourceStateSha256:checked.sample.sourceStateSha256,assessment:completionAssessment};
   (acceptance.sourceFiles??=[]).push({file:`planetary-sources/${file}`,elapsed:d.state.elapsed,sha256:checked.sample.sourceStateSha256});
   d.log('offworld-current-completion-evidence',acceptance.completionEvidence);
   // The added journal record and its checkpoint sequence must stay matched.
   d.save();
  }
  const report={validationMode:d.record.validationMode||'earned',assistance:d.record.assistance||null,rowId,provenance:d.record.provenance,revisions:d.record.revisions,elapsed:d.state.elapsed,historicalStatus:historical.status,
   planetaryOutcome:acceptance?.demonstrated||null,historicalEssentialReliance:acceptance?.relianceDemonstrated||null,currentPlanetaryAssessment:completionAssessment||acceptance?.assessment||null,completionEvidence:acceptance?.completionEvidence||null,preEndingAdmission:acceptance?.endingAdmission||null,
   complete:planetaryCampaignCompleted(acceptance,historical.assessment.complete,completionAssessment),
   sourceFiles:acceptance?.sourceFiles||[],planner:d.record.progress.planetaryProgramme||null,
   sequence:d.record.sequence,eventHash:d.record.eventHash,fullGoalVerdict:false};
  writeFileSync(join(output,'planetary-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
 }finally{release();process.removeListener('exit',onExit);}
}
