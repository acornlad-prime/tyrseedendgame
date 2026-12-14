/** Paired immutable earned inputs. Preparation never advances simulation. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {loadPacingInput} from './decision-pacing-v069.mjs';
import {fingerprintFiles,sha256} from './cleanup-progression-v070.mjs';
export const BASELINE_COMMIT='e170d139f0368f9ef63e597c9ae5ffcf7d8dc1dd';
export const BASELINE_SOURCE='366765123bd6b423b94630977a3ca10ca6ee8d50b073b0c853e7f445bf81fb66';
export const CASES=[
 {id:'early-feeding',objective:'Fund, buy and install the first feeder from the earned opening.',endpoint:'One feeder paid at actual affordability and installed through native work.',constraints:['Needs 18 biomass'],commands:[]},
 {id:'regional-expansion',objective:'Move one existing feeder and one existing collector from hollow to marsh to support feeding and power there.',endpoint:'Two paid relocation jobs packing, exact tissue removed at source; neither job teleported or installed.',constraints:[],commands:[{action:'regional-mobility-start',payload:{organId:'feeder',sourceId:'hollow',targetId:'marsh'}},{action:'regional-mobility-start',payload:{organId:'collector',sourceId:'hollow',targetId:'marsh'}}]},
 {id:'continental-growth',objective:'Restore the dead Antarctic-to-Southern-Ocean artery and send 1,000kg fuel on it.',endpoint:'Exactly 2,000,000kg repair paid and matured; one 1,000kg fuel shipment committed on the repaired route.',constraints:['no mature artery'],commands:[{action:'planetary-metabolism-repair',payload:{theaterId:'an_refuges',linkId:'planetary-artery-42',amountKg:2000000}}]},
 {id:'final-cleanup',objective:'Consume the exact named Qatar source and ordinary population, then settle paid duties.',endpoint:'The named source and its3,700,000 people processed; owned paid duties settled. Manual baseline versus bounded staged current.',constraints:['exhausted controlled ground'],commands:[]},
 {id:'final-hunt',objective:'Finish the paid close survey, choose balanced material capture, and commit that capture.',endpoint:'Survey actually complete; balanced capture committed without fabricating cargo or return.',constraints:[],commands:[]},
 {id:'integration',objective:'Reach supported planetary coherence and commit the earned planetary awakening ending.',endpoint:'Real supported coherence reached and the explicit finish command produced the ending.',constraints:['coherence'],commands:[]}
];
export function semanticState(s){return {elapsed:s.elapsed,paused:s.paused,selectedSite:s.selectedSite,ending:s.ending||null,sites:s.sites.map(x=>({id:x.id,biomass:x.biomass,organs:x.organs})),relocation:s.regionalMobility,artery:s.planetaryMetabolism?.links?.find(x=>x.id==='planetary-artery-42')||null,antareticBody:s.planetaryMetabolism?.nodes?.an_refuges||null,hunt:s.planetaryAwakening?.hunt||null,integration:s.planetaryAwakening?.integration||null,cleanup:s.planetaryInvasion?.harvestOrder||null};}
export async function preparePairedInputs({baselineRoot,output}={}){
 assert(baselineRoot&&output);assert.equal(fingerprintFiles(resolve(baselineRoot,'src')).sha256,BASELINE_SOURCE,'Exact pre-plan v0.67.1 source required');mkdirSync(output,{recursive:true});
 const manifestPath='docs/qa/decision-pass-v069/pacing-inputs.json',manifest=JSON.parse(readFileSync(manifestPath));const engines={before:await import(pathToFileURL(resolve(baselineRoot,'src/engine.js'))),after:await import(pathToFileURL(resolve('src/engine.js')))};const result={kind:'paired-phase-clicks-v071-inputs',baselineCommit:BASELINE_COMMIT,baselineSourceSha256:BASELINE_SOURCE,currentSourceSha256:fingerprintFiles('src').sha256,manifestPath,manifestSha256:sha256(readFileSync(manifestPath)),assistance:[],normalization:'Only paused=true on a disposable raw copy; each version uses its own supported restore. No time, material, knowledge, population, completed work or ending changes.',cases:[]};
 for(const c of CASES){const input=manifest.entries.find(e=>e.id===c.id),raw=loadPacingInput(input);raw.paused=true;const bytes=JSON.stringify(raw),path=join(output,c.id+'.json');writeFileSync(path,bytes);const r={...c,input,inputPath:path,inputSha256:sha256(bytes),branches:{}};
  for(const [arm,E]of Object.entries(engines)){const state=E.restoreGame(structuredClone(raw)),initial=structuredClone(state);E.getView(state);const commands=[];for(const command of c.commands){const response=E.act(state,command.action,command.payload);assert(response.ok,`${arm}/${c.id}: ${JSON.stringify(response)}`);commands.push({...command,response});}assert.equal(state.elapsed,initial.elapsed);r.branches[arm]={restoredSha256:sha256(initial),restorationChangedKeys:Object.keys(initial).filter(k=>JSON.stringify(initial[k])!==JSON.stringify(raw[k])),initial:semanticState(initial),preflightImmediateTerminal:semanticState(state),commands};}
  assert.deepEqual(r.branches.before.initial,r.branches.after.initial,'Identical paired semantic starting authority');result.cases.push(r);
 }
 writeFileSync(join(output,'manifest.json'),JSON.stringify(result,null,2)+'\n');return result;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const a=Object.fromEntries(process.argv.slice(2).map(x=>x.replace(/^--/,'').split('=')));const r=await preparePairedInputs(a);console.log(JSON.stringify({cases:r.cases.map(c=>c.id),baseline:r.baselineCommit,source:r.currentSourceSha256}));}
