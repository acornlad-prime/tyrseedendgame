#!/usr/bin/env node
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createGame,restoreGame} from '../src/engine.js';
import {recordLifeAccountOutcome} from '../src/life-account.js';
import {observeHumanAgendas} from '../src/human-agendas.js';
import {humanFrontTick,humanFrontAlarm,humanFrontStrategy,humanFrontIncome} from '../src/sustainable-human-front.js';
const root=new URL('../',import.meta.url),path='tests/fixtures/human-front/authored-v1/',hash=x=>createHash('sha256').update(x).digest('hex');
const sources=['src/sustainable-human-front.js','src/human-agendas.js','src/campaign-strategy.js','src/living-conflict.js','src/planetary-response-network.js','src/human-coalitions.js','src/hunger-response.js'];
if(process.argv[2]==='generate'){
 assert(!existsSync(new URL(path+'checkpoint.json',root)),'This versioned checkpoint already exists; create a new version rather than overwriting provenance.');
 const s=createGame();s.event=null;s.elapsed=30;s.campaign.act=4;
 const source=s.sites.find(t=>t.id==='foundry');source.population-=10000;
 assert.equal(recordLifeAccountOutcome(s,{sourceSystem:'campaign',sourceId:'authored-front-attack',eventId:'consumed',at:s.elapsed,siteId:source.id,domainId:null,outcome:'consumed',people:10000,coercive:true,legacyLossRef:null}).ok,true);
 observeHumanAgendas(s);restoreGame(structuredClone(s));
 const bytes=JSON.stringify(s)+'\n';mkdirSync(new URL(path,root),{recursive:true});writeFileSync(new URL(path+'checkpoint.json',root),bytes);
 const catalog={format:1,id:'human-front-major-witness-v1',kind:'authored',assistance:[],scope:'Standalone native human-front controller continuation, not an earned campaign or whole-engine pacing run.',authoredSetup:['Create the current native initial state.','Set native time to 30 seconds and campaign Act IV for the authored regional test.','Debit 10000 existing foundry residents and record the exact prospective campaign-source loss receipt.','Observe that receipt through the actual human witness owner. No force, income, treaty, consent, technology or construction is granted.'],checkpoint:path+'checkpoint.json',sha256:hash(bytes),sourceHashes:Object.fromEntries(sources.map(p=>[p,hash(readFileSync(new URL(p,root)))])),runner:'scripts/human-front-checkpoint.mjs',runnerSha256:hash(readFileSync(new URL('scripts/human-front-checkpoint.mjs',root))),scenarios:['paid-worldwide-warning','remote-defensive-preparation','workforce-backed-income-projection'],nativeStep:.25,nativeBudgetSeconds:80,coverage:sources,limitations:['The setup is authored, not earned.','The continuation advances only the human-front owner in native quarter-second increments; it does not claim full engine or combat integration.','Income is tested as a read-only quote. Actual campaign bank posting and force recruitment require the integration hooks and a separate integrated check.']};
 writeFileSync(new URL(path+'catalog.json',root),JSON.stringify(catalog,null,2)+'\n');console.log('Created explicitly authored human-front checkpoint.');
}else{
 const c=JSON.parse(readFileSync(new URL(path+'catalog.json',root))),bytes=readFileSync(new URL(c.checkpoint,root));assert.equal(hash(bytes),c.sha256);const s=restoreGame(JSON.parse(bytes));const initialGroups=s.forces.groups.length,capabilities=structuredClone(s.campaign.factions.renewal.knownCapabilities),population=s.sites.map(t=>t.population),opening=s.campaign.factions.directorate.biomass;
 for(let i=0;i<320;i++){s.elapsed+=.25;humanFrontTick(s,.25);if(i===4)assert.equal(humanFrontAlarm(s,'renewal','forest').reported,false);}
 assert.equal(s.humanAgendas.front.broadcasts.length,1);assert.equal(s.humanAgendas.front.broadcasts[0].status,'delivered');assert.equal(s.campaign.factions.directorate.biomass,opening-6);assert.equal(humanFrontAlarm(s,'renewal','forest').reported,true);assert.equal(s.forces.groups.length,initialGroups);assert.deepEqual(s.campaign.factions.renewal.knownCapabilities,capabilities);assert.deepEqual(s.sites.map(t=>t.population),population);
 const plan=humanFrontStrategy(s,'renewal',null);assert.equal(plan.kind,'defend');assert.equal(plan.sourceId,plan.targetId);assert.ok(humanFrontIncome(s,'renewal',.1,1)>.1);restoreGame(structuredClone(s));
 const result={scenario:c.id,kind:c.kind,nativeSeconds:80,nativeStep:.25,checkpointSha256:c.sha256,broadcasts:1,actualReportCost:6,createdFormations:0,populationChange:0,remoteDefense:plan.targetId,fullSaveRoundtrip:true,sourceMatch:Object.fromEntries(sources.map(p=>[p,hash(readFileSync(new URL(p,root)))===c.sourceHashes[p]]))};console.log(JSON.stringify(result,null,2));
}
