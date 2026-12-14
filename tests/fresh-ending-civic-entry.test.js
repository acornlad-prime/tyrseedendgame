// Explicitly unearned launch fixture: validates adapter commands, NOT fresh campaign evidence.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,step,getView,restoreGame,ORGANS} from '../src/engine.js';
import {createAccessAgreement,territorialAccess} from '../src/governance.js';
import {civicPowersRequestAccess} from '../src/civic-powers.js';
const at=(s,id)=>s.sites.find(t=>t.id===id);
const call=(s,a,p={})=>{const r=act(s,a,p);assert(r.ok,`${a}: ${r.message}`);return r;};
function run(s,n){for(let i=0;i<n;i++){if(s.event)call(s,'choice',{id:s.event.choices.some(c=>c.id==='wait')?'wait':s.event.choices[0].id});if(s.lifeStory.pending)call(s,'life-story-defer');s.paused=false;step(s,1);}if(s.lifeStory.pending)call(s,'life-story-defer');if(s.event)call(s,'choice',{id:s.event.choices.some(c=>c.id==='wait')?'wait':s.event.choices[0].id});}
function fixture(){const s=createGame('marsh',{initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.campaign.act=5;s.campaign.path='partnership';s.discoveries=['rooting','language','symbiosis','stellar_navigation'];s.flags.encounter=true;
 const t=at(s,'cinderbelt');Object.assign(t,{owned:true,discovered:true,biomass:10000,health:1});for(const [id,n]of Object.entries({heart:1,solar:2,cortex:4})){t.organs[id]=n;t.organCosts[id]=Array.from({length:n},(_,i)=>Math.ceil(ORGANS.find(o=>o.id===id).cost*1.25**i));}
 s.selectedSite=t.id;const f=s.campaign.factions.directorate;f.relation=60;f.biomass=10000;f.cooldown=10000;const cp=s.civicPowers;delete s.civicPowers;const a=createAccessAgreement(s,'directorate');a.siteIds=['orbital'];s.civicPowers=cp;
 Object.assign(s.late.ark,{built:true,capital:2200,siteId:'cinderbelt',location:'cinderbelt',biomass:0,launched:true});at(s,'lunar_refuge').discovered=true;return s;}

import {advanceFreshCivicEntry} from '../scripts/helpers/fresh-ending-driver.mjs';
test('ending adapter earns native exact lunar access through actual material and inspection steps', () => {
 const s=fixture(), calls=[];
 const d={state:s,row:{ending:'separate'},record:{progress:{}},at:id=>at(s,id),command:(action,payload)=>{calls.push({action,payload});return act(s,action,payload);}};
 for(let i=0;i<1200&&!territorialAccess(s,at(s,'lunar_refuge'));i++){
   const r=advanceFreshCivicEntry(d,'lunar_refuge');
   assert(!r?.blocked,JSON.stringify(r)); run(s,1);
 }
 const t=at(s,'lunar_refuge');
 assert(territorialAccess(s,t),'Exact access must be earned');
 for(const action of ['agreement-request-entry','fleet-load','fleet-voyage','fleet-unload','life-human-contract-open','life-human-contract-cooperate','agreement-extend'])assert(calls.some(c=>c.action===action),action);
 assert.equal(t.owner,'directorate');assert.equal(t.population,24);assert.equal(t.industry,2);
 assert.deepEqual(s.governance.agreements[0].siteIds,['orbital','lunar_refuge']);
 assert.deepEqual(restoreGame(structuredClone(s)).humanAgendas,s.humanAgendas);
});
