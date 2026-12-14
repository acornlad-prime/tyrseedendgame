#!/usr/bin/env node
/** Genuine fresh opening and colony acceptance. No fixture imports or material edits. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createGame,restoreGame,act,step,getView,quoteColonyField} from '../src/engine.js';
import {continuousOpeningDecision} from './helpers/continuous-opening-policy-v054.mjs';
const hash=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
export const freshColonySourceManifest=()=>readdirSync('src',{recursive:true}).filter(p=>p.endsWith('.js')).sort().map(p=>({path:'src/'+p,sha256:hash(readFileSync('src/'+p,'utf8'))}));
export function verifyFreshColonyJournal(rows){
 assert(rows.length&&rows[0].kind==='origin');let previous=null,state=null,at=null,source=rows[0].sourceFingerprint;
 for(const [i,r]of rows.entries()){const {hash:h,...body}=r;assert.equal(body.sequence,i);assert.equal(body.previous,previous);assert.equal(h,hash(body));if(i){assert.equal(body.beforeSha256,state);assert.equal(body.fromElapsed,at);}assert(body.at>=0&&(!i||body.at>=at));assert(['origin','command','native-steps','development-source-boundary'].includes(body.kind));if(body.kind==='development-source-boundary'){assert.equal(body.previousSourceFingerprint,source);source=body.sourceFingerprint;assert.equal(body.beforeSha256,body.afterSha256);assert.equal(body.fromElapsed,body.at);assert.equal(body.finalSourceAcceptance,false);}else assert.equal(body.sourceFingerprint,source);if(body.kind==='native-steps'){assert.equal(body.stepSeconds,.25);assert.equal(body.at-body.fromElapsed,body.steps*.25);}previous=h;state=body.afterSha256;at=body.at;}
 return {records:rows.length,headHash:previous,stateSha256:state,elapsed:at};
}
export function runFreshColonyPath({output,seconds=2400,wall=120,phase='opening',resume=null,allowDevelopmentSourceBoundary=false,reserveTargetKg=14}={}){
 assert(output&&!existsSync(output),'Choose a new immutable output directory');assert(['opening','reserve','colony'].includes(phase),'Choose a bounded native phase');assert(Number.isFinite(seconds)&&seconds>0&&seconds<=7200);assert(Number.isFinite(wall)&&wall>0&&wall<=600);
 mkdirSync(output,{recursive:true});const manifest=freshColonySourceManifest(),sourceFingerprint=hash(manifest),started=performance.now(),parent=resume?JSON.parse(readFileSync(resume)):null,s=parent?structuredClone(parent.state):createGame('hollow'),records=parent?structuredClone(parent.records):[],milestones=[];if(parent){assert.deepEqual(restoreGame(structuredClone(parent.state)),parent.state,'Resume strict restore preserves every value');assert.deepEqual(verifyFreshColonyJournal(records),parent.proof);assert.equal(hash(s),parent.proof.stateSha256);}let expected=hash(s),stop=null,passed=false;
 const append=(kind,before,fromElapsed,detail={})=>{const r={sequence:records.length,previous:records.at(-1)?.hash||null,kind,beforeSha256:before,afterSha256:hash(s),fromElapsed,at:s.elapsed,sourceFingerprint,...detail};r.hash=hash(r);records.push(r);expected=r.afterSha256;};
 if(!parent)append('origin',null,null,{createdBy:'public createGame',origin:'hollow',assistance:[]});else if(parent.sourceFingerprint!==sourceFingerprint){assert(allowDevelopmentSourceBoundary,'New source needs an explicit diagnostic boundary, never silent continuity');append('development-source-boundary',expected,s.elapsed,{previousSourceFingerprint:parent.sourceFingerprint,finalSourceAcceptance:false,reason:'Development continuation; final release needs a new fresh run on frozen source.'});}
 const guard=()=>assert.equal(hash(s),expected,'Unjournaled mutation');
 const command=(action,payload={},why='')=>{guard();const before=expected,from=s.elapsed,result=act(s,action,payload);append('command',before,from,{action,payload,why,result});assert.equal(result.ok,true,`${action}: ${result.reason||result.message}`);};
 const checkpoint=label=>{guard();assert.deepEqual(restoreGame(structuredClone(s)),s,`${label}: exact public restore`);const file=label+'.json';writeFileSync(resolve(output,file),JSON.stringify(s));milestones.push({label,file,elapsed:s.elapsed,stateSha256:expected,stage:s.microbialOrigin?.stage,assistance:[]});};
 let previousStage=s.microbialOrigin.stage;checkpoint(parent?'resumed-input':'origin');
 try{
 while(s.elapsed<seconds){assert(performance.now()-started<wall*1000,'Wall budget reached; preserved current life');const v=getView(s,{includePlanning:false});let q;if(phase!=='opening'&&s.event?.id==='community-hunt'&&s.event.choices.some(c=>c.id==='withdraw'))q={action:'choice',payload:{id:'withdraw'},why:'No capture preparation exists; let this actual person return alive, preserving the lost opportunity.'};else q=continuousOpeningDecision(s,{microbe:v.microbialOrigin,view:v,local:v.localHabitat});if(phase!=='opening'&&q.milestone==='connected-mixed-body'){const home=s.sites.find(t=>t.id===s.microbialOrigin.siteId);if(phase==='colony'&&(home.biomass>=reserveTargetKg||s.colonyFields.patches.length)){
 const patches=s.colonyFields.patches,first=patches[0],second=patches[1];
 if(!first)q={action:'colony-found',payload:{siteId:home.id,family:'absorptive',habitat:'sheltered',density:'dense',tissueKg:4,reserveKg:2},why:'Pay for the first small absorptive patch from earned reserve'};
 else if(first.job)q={wait:true};
 else if(!second)q={action:'colony-found',payload:{siteId:home.id,parentId:first.id,family:'absorptive',habitat:'sheltered',density:'dense',tissueKg:4,reserveKg:2},why:'Pay for a second connected local branch'};
 else if(second.job||first.job)q={wait:true};
 else if(!first.links.length)q={action:'colony-link',payload:{patchId:first.id,targetId:second.id},why:'Pay for alternate circulation between the two actual patches'};
 else if(!first.harvest)q={action:'colony-harvest',payload:{patchId:first.id,limitKg:1,mode:'selective'},why:'Withdraw a bounded real ecological meal, never free reserve'};
 else if(first.harvest.processedKg>=1-1e-8){if(!s.paused)command('pause',{},'Preserve completed paid multi-patch work and finite harvest');checkpoint('colony-earned');stop='Two paid patches, alternate link and one finite kilogram harvested';passed=true;break;}
 else q={wait:true};
 if(q.action){const quote=quoteColonyField(s,q.action,q.payload);assert.equal(quote.ok,true,quote.reason||quote.message);q.why+='; native quote checked';}
 if(q.wait&&s.paused)q={action:'pause',why:'Resume ordinary paid colony construction and finite harvesting'};
 }else if(home.biomass>=reserveTargetKg){if(!s.paused)command('pause',{},'Stop safely with genuinely earned colony preparation reserve');stop='Paid mixed anatomy complete and real reserve target reached';passed=true;break;}else q={wait:true};}
  if(q.stop){stop=q.stop;passed=q.milestone==='connected-mixed-body';break;}
  if(q.action){command(q.action,q.payload||{},q.why||'Public opening choice');continue;}
  guard();const before=expected,from=s.elapsed;let steps=0;
  while(steps<4&&s.elapsed<seconds){if(s.ending||s.event||s.lifeStory?.pending||s.paused)break;const at=s.elapsed;step(s,.25);assert.equal(s.elapsed,at+.25);steps++;}
  append('native-steps',before,from,{steps,stepSeconds:.25});assert(steps>0,'Native clock stopped at a real decision');
  if(s.microbialOrigin.stage!==previousStage){previousStage=s.microbialOrigin.stage;checkpoint('stage-'+previousStage);}
 }
 if(!stop)stop='Native observation budget reached; no completion claimed';
 }catch(error){stop=error.message;}
 let exactRestore=false;try{checkpoint('final');exactRestore=true;}catch(error){stop+='; strict restore: '+error.message;writeFileSync(resolve(output,'diagnostic-state.json'),JSON.stringify(s));}
 const sourceUnchanged=hash(freshColonySourceManifest())===sourceFingerprint,proof=verifyFreshColonyJournal(records),home=s.sites.find(t=>t.id===s.microbialOrigin.siteId);
 const report={kind:'fresh-colony-path-v058',phase,passed:passed&&exactRestore&&sourceUnchanged,stop,sourceFingerprint,sourceUnchanged,finalSourceAcceptance:sourceUnchanged&&!records.some(r=>r.kind==='development-source-boundary'),elapsed:s.elapsed,wallSeconds:(performance.now()-started)/1000,assistance:[],exactRestore,proof,milestones,opening:{stage:s.microbialOrigin.stage,reserveKg:home.biomass,feederCount:home.organs.feeder||0,localStarted:!!s.localHabitat?.started,extractedKg:s.localHabitat?.extractedKg||0,assimilatedKg:s.localHabitat?.assimilatedKg||0,metabolism:s.localHabitat?.metabolism},colony:structuredClone(s.colonyFields),scope:'Actual fresh public native commands and quartersteps; no desktop execution, grants, injected later fixture or whole-campaign ending claim.'};
 writeFileSync(resolve(output,'checkpoint.json'),JSON.stringify({state:s,records,proof,sourceFingerprint,assistance:[]}));writeFileSync(resolve(output,'source-manifest.json'),JSON.stringify(manifest,null,2));writeFileSync(resolve(output,'report.json'),JSON.stringify(report,null,2));return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){const args=Object.fromEntries(process.argv.slice(2).map(x=>x.replace(/^--/,'').split('=')));if(args.execute!=='true'){console.log(JSON.stringify({execution:false,requires:'--execute=true --output=NEW_DIRECTORY',phase:'opening',assistance:[]}));}else{const r=runFreshColonyPath({output:args.output,seconds:Number(args.seconds||2400),wall:Number(args.wall||120),phase:args.phase||'opening',resume:args.resume||null,allowDevelopmentSourceBoundary:args['development-source-boundary']==='true',reserveTargetKg:Number(args.reserve||14)});console.log(JSON.stringify(r,null,2));if(!r.passed)process.exitCode=2;}}
