import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,step,restoreGame,ORGANS,getView} from '../src/engine.js';
import {addGroup} from '../src/forces.js';
// Authored capacity, then public paid founding and native harmful processing.
// No condition, witness or knowledge is injected; foundry's seed is native.
function run(family){
 let s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.hiveMutations=undefined;s.campaign.act=3;
 const t=s.sites.find(t=>t.id==='foundry');Object.assign(t,{owned:true,owner:null,discovered:true,health:1,biomass:2000});
 for(const id of ['heart','cortex','collector']){t.organs[id]=1;t.organCosts[id]=[ORGANS.find(o=>o.id===id).cost];}
 assert.equal(t.organs.feeder,0);s.selectedSite=t.id;
 const reporter=s.sites.find(t=>t.id==='plateau');Object.assign(reporter,{owner:'directorate',owned:false,industry:10,health:1});s.campaign.factions.directorate.knownSites.push('foundry','plateau');
 s=restoreGame(JSON.parse(JSON.stringify(s)));
 const result=act(s,'colony-found',{siteId:'foundry',family,density:'dense',tissueKg:4,reserveKg:20});assert(result.ok,result.reason);
 const patch=s.colonyFields.patches.at(-1);for(let i=0;i<1600&&patch.job;i++){assert(!s.event&&!s.lifeStory.pending);step(s,.25);}assert(!patch.job,'paid patch completes');
 addGroup(s,{actorId:'directorate',formId:'warden',siteId:'foundry',capital:[70,70],biomass:200});
 const exposure=getView(s).colonyFields.patches.find(p=>p.id===patch.id);assert(exposure);assert.equal(exposure.tissueKg*exposure.exposureFactor>=2,family!=='cryptic');
 const harvest=act(s,'colony-harvest',{patchId:patch.id,limitKg:1,mode:'selective'});assert(harvest.ok,harvest.reason);
 for(let i=0;i<180;i++){assert(!s.event&&!s.lifeStory.pending);step(s,.25);}
 const receipts=s.foodVulnerability.receipts.filter(r=>r.digestorId===`patch:${patch.id}`);assert(receipts.some(r=>r.extraWasteKg>0),'actual harmful patch digestion occurred');
 return {s,receipts};
}
test('actual supplied local observers cannot learn from a cryptic patch below native exposure threshold',()=>{
 const hidden=run('cryptic');assert(hidden.receipts.every(r=>!r.witnesses.length));assert.equal(hidden.s.foodVulnerability.knowledge.length,0);
 const visible=run('absorptive');assert(visible.receipts.some(r=>r.witnesses.length>0),'same reporter sees exposed patch symptoms');
});
