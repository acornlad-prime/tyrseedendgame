#!/usr/bin/env node
/** Paid, earned-derived first hunt. No population/food/building grants. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {act,step,getView,restoreGame} from '../src/engine.js';
import {firstHuntReason,firstContactAttackReady} from '../src/first-hunt.js';
import {restoreLocalHabitat} from '../src/local-habitat.js';
import {sourceManifest,sha256} from './reactive-opening-playthrough.mjs';
const args=Object.fromEntries(process.argv.slice(2).map(a=>a.replace(/^--/,'').split('=')));for(const k of Object.keys(args))assert.ok(['hunt','output','seconds','wall','targeted-cleanup'].includes(k));
const targeted=args['targeted-cleanup']==='true';if(args['targeted-cleanup']!==undefined)assert.ok(['true','false'].includes(args['targeted-cleanup']));
const parentDirectory='tests/fixtures/early-organism/earned-v1',catalog=JSON.parse(readFileSync(`${parentDirectory}/catalog.json`)),parent=catalog.checkpoints.find(c=>c.id==='connected-mixed-body'),parentBytes=readFileSync(`${parentDirectory}/${parent.path}`);assert.equal(sha256(parentBytes),parent.sha256);
const proof=JSON.parse(readFileSync(`${parentDirectory}/provenance.json`));assert.equal(proof.kind,'earned');assert.deepEqual(proof.assistance,[]);assert.ok(proof.finalRuntimeEligible);assert.equal(sha256(readFileSync(`${parentDirectory}/runner.mjs`)),proof.runnerSha256);
const s=restoreGame(JSON.parse(parentBytes)),startNative=s.elapsed,start=performance.now(),cpu=process.cpuUsage(),sourceFiles=sourceManifest(),sourceFingerprint=sha256(JSON.stringify(sourceFiles)),output=resolve(args.output||`artifacts/early-hunt/${Date.now()}`),budget=Number(args.seconds||1200),wall=Number(args.wall||90);assert.ok(budget>0&&budget<=1800&&wall>0&&wall<=180);assert.ok(!existsSync(output));mkdirSync(output,{recursive:true});
const checkpoints=[],commands=[],failures=[];let lastAction=s.elapsed,longestIdle=0,lastPlan=-1,terminal=false,consumed=false,search=false,purges=0;
const site=()=>s.sites.find(t=>t.id===s.microbialOrigin.siteId),write=(p,x)=>writeFileSync(`${output}/${p}`,JSON.stringify(x,null,2));
const command=(action,p={},meaningful=true)=>{const r=act(s,action,p);if(r.ok){commands.push({at:s.elapsed,action,p,message:r.message});if(meaningful){longestIdle=Math.max(longestIdle,s.elapsed-lastAction);lastAction=s.elapsed;}}return r;};
const checkpoint=id=>{if(checkpoints.some(c=>c.id===id))return;const raw=JSON.parse(JSON.stringify(s));assert.deepEqual(restoreGame(raw),raw,`${id}: exact restore`);const bytes=JSON.stringify(raw);writeFileSync(`${output}/${id}.json`,bytes);checkpoints.push({id,path:`${id}.json`,sha256:sha256(bytes),kind:'earned-derived',assistance:[],nativeSeconds:s.elapsed,sourceFingerprint});console.log(`${id}: ${s.elapsed}s, ${site().biomass.toFixed(3)}kg reserve, phase ${s.firstContact.phase}`);};
try{
 checkpoint('start');
 while(s.elapsed-startNative<budget){
  assert.ok(performance.now()-start<wall*1000,'Compute budget reached');
  if(s.event){assert.equal(s.event.id,'encounter',`Unhandled decision ${s.event.id}`);checkpoint('visitor-boundary');
   if(firstContactAttackReady(s)){
    const before={gut:s.localHabitat.gutKg,reserve:site().biomass,feedstock:site().feedstock,residents:site().population,receipts:s.lifeAccount.receipts.length};const r=command('choice',{id:'attack'});assert.ok(r.ok,r.message);
    assert.ok(Math.abs(s.localHabitat.gutKg-before.gut-45)<1e-8);assert.equal(site().biomass,before.reserve);assert.equal(site().feedstock,before.feedstock);assert.equal(site().population,before.residents);assert.equal(s.localHabitat.externalInputKg,45);assert.equal(s.encounterConsumption.people,1);assert.equal(s.encounterConsumption.deaths,1);assert.equal(s.lifeAccount.receipts.length,before.receipts+1);consumed=true;checkpoint('consumed');
   }else{const r=command('choice',{id:'withdraw'});assert.ok(r.ok,r.message);}
  }
  if(s.lifeStory?.pending)assert.ok(command('life-story-defer',{},false).ok);
  if(s.firstContact.phase==='search'&&!search){search=true;assert.equal(s.firstContact.suppliesCommitted,40);assert.equal(s.firstContact.hunt.evidence.missing,1);checkpoint('funded-search');}
  if(search&&['evaded','located'].includes(s.firstContact.phase)){assert.equal(s.encounterConsumption.deaths,1);assert.equal(s.localHabitat.externalInputKg,45);assert.equal(s.firstContact.hunt.evidence.missing,1);checkpoint('aftermath');terminal=true;break;}
  if(s.elapsed>=lastPlan+1){lastPlan=s.elapsed;
   if(!consumed){
    if(site().organs.feeder<2){const v=getView(s,{includePlanning:false}),o=v.organs.find(o=>o.id==='feeder');if(o&&!o.disabledReason&&!s.projects.some(p=>p.defId==='feeder'||p.target==='feeder'||p.name===o.name))command('build',{id:'feeder'});}
    else if(!s.firstContact.hunt.method&&!s.firstContact.hunt.preparation&&!firstHuntReason(s,'direct'))command('life-contact-action',{id:'direct'});
    // Quiet the body only while paid preparation progresses; then invite the visitor.
    const stance=s.firstContact.hunt.preparation?'conceal':'balanced';if(s.stance!==stance)command('stance',{id:stance});
   }else{
    if(s.stance!=='conceal')command('stance',{id:'conceal'});
    if(s.localHabitat.selectedId!=='sediment')command('local-habitat',{kind:'select',id:'sediment'});
    const h=s.firstContact.hunt;const outlet=targeted?Object.entries(h.locationEvidence||{}).filter(([id,e])=>e.residue>0||e.feeding>0).sort((a,b)=>(b[1].residue+b[1].feeding)-(a[1].residue+a[1].feeding))[0]?.[0]:undefined;if((h.evidence.residue>2||h.evidence.feeding>2)&&purges<12&&!firstHuntReason(s,'purge',outlet)){assert.ok(command('life-contact-action',{id:'purge',...(outlet?{nodeId:outlet}:{})}).ok);purges++;}
   }
  }
  if(s.paused)assert.ok(command('pause',{},false).ok);const before=s.elapsed;step(s,.25);assert.ok(s.elapsed>before,'Native simulation stalled');assert.deepEqual(restoreLocalHabitat(s.localHabitat,s),s.localHabitat);
 }
 if(targeted&&terminal)assert.equal(s.firstContact.phase,'evaded','Targeted cleanup did not break the physical trail');
 assert.ok(terminal,`Native budget reached; phase=${s.firstContact.phase}, feeders=${site().organs.feeder}, reserve=${site().biomass}, direct=${firstHuntReason(s,'direct')}, source=${s.localHabitat.selectedId}`);
}catch(e){failures.push(e.message);}
try{checkpoint('final');assert.equal(sha256(JSON.stringify(sourceManifest())),sourceFingerprint,'Runtime changed during run; diagnostic only');}catch(e){failures.push(e.message);}
const usage=process.cpuUsage(cpu),summary={policy:targeted?'targeted-outlet-cleanup':'selected-core-cleanup',kind:'earned-derived',assistance:[],terminal,consumed,search,nativeSeconds:s.elapsed-startNative,totalLifeSeconds:s.elapsed,computeSeconds:(performance.now()-start)/1000,cpuSeconds:(usage.user+usage.system)/1e6,longestChosenActionIdleSeconds:Math.max(longestIdle,s.elapsed-lastAction),commands,checkpoints,failures,final:{phase:s.firstContact.phase,visitor:s.encounterConsumption,localHabitat:s.localHabitat,hunt:s.firstContact.hunt}};
write('summary.json',summary);write('provenance.json',{kind:'earned-derived',assistance:[],parent:{path:`${parentDirectory}/${parent.path}`,sha256:parent.sha256,sourceFingerprint:parent.sourceFingerprint},sourceFiles,sourceFingerprint,runnerSha256:sha256(readFileSync(new URL(import.meta.url))),nativeStepSeconds:.25,finalRuntimeEligible:failures.length===0});write('catalog.json',{version:1,scenario:'earned-first-direct-hunt',checkpoints,expectedTerminal:{consumedPeople:1,rawMealKg:45,fundedSearchSupplies:40,phase:s.firstContact.phase},failures});console.log(JSON.stringify({...summary,commands:undefined,checkpoints:undefined,final:undefined},null,2));if(failures.length)process.exitCode=1;
