// Immutable authored integration boundary, version 1. Not an earned campaign.
// Native constructors define schemas; only opening owned anatomy/material/knowledge
// are authored. All measured molting, feeding, transport and growth are public work.
import {createGame,act,step,ORGANS} from '../../src/engine.js';
import {loadCampaignCheckpoint} from '../../scripts/helpers/campaign-checkpoint-catalog.mjs';
import {resolveSupplementalStory} from './story-driver.js';
export const BODY_FRONT_NATIVE_V1=Object.freeze({version:1,classification:'authored',sourceCommit:'e4cff1f27f76ae910113f253a50a981de25fa161',sites:Object.freeze(['hollow','marsh']),biomass:2500,organs:Object.freeze({collector:4,feeder:2,cortex:2,conduit:1,senses:1})});
export const atBody=(s,id='hollow')=>s.sites.find(t=>t.id===id);
export function nativeBodyFixture(){return loadCampaignCheckpoint('living-native-body').state;}
export function authorNativeBodyFixture(){
 const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.flags.encounter=true;s.paused=false;s.selectedSite='hollow';
 for(const id of ['rooting','defense'])if(!s.discoveries.includes(id))s.discoveries.push(id);
 for(const id of BODY_FRONT_NATIVE_V1.sites){const t=atBody(s,id);Object.assign(t,{owned:true,discovered:true,health:1,biomass:BODY_FRONT_NATIVE_V1.biomass,reserve:40});
  for(const [organ,count]of Object.entries(BODY_FRONT_NATIVE_V1.organs)){t.organs[organ]=count;t.organCosts[organ]=Array.from({length:count},(_,i)=>Math.ceil(ORGANS.find(o=>o.id===organ).cost*1.25**i));}
  if(id==='marsh'){t.organs.heart=1;t.organCosts.heart=[ORGANS.find(o=>o.id==='heart').cost];}
 }
 act(s,'speed',{value:1});return s;
}
export function advanceNativeBody(s,predicate,maxSeconds=180){
 const end=s.elapsed+maxSeconds;
 while(!predicate(s)&&s.elapsed<end){
  resolveSupplementalStory(s);
  if(s.event){const choice=s.event.choices.find(c=>['listen','consider','continue','wait'].includes(c.id));if(!choice)throw Error(`Native decision blocks segment: ${s.event.id}`);const r=act(s,'choice',{id:choice.id});if(!r.ok)throw Error(r.message);}
  if(s.earthPressureStory?.pending)act(s,'earth-pressure-story-defer');
  s.paused=false;const before=s.elapsed;step(s,.25);if(s.elapsed===before)throw Error('Native simulation did not advance.');if(s.ending)throw Error('Unexpected ending during bounded body segment.');
 }
 if(!predicate(s))throw Error(`Body segment exceeded ${maxSeconds} native seconds.`);
}
