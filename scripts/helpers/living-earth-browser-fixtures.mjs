// Explicitly prepared anatomy for visible interface checks, not earned play.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {createGame,act,step,getView,restoreGame,ORGANS} from '../../src/engine.js';
export function prepareLivingEarthBrowserFixtures(){
 const s=createGame('hollow',{initializeMicrobial:false});
 s.campaign.act=2;s.discoveries.push('rooting');s.event=null;s.lifeStory.pending=null;s.paused=true;
 for(const id of ['hollow','marsh']){
  const t=s.sites.find(t=>t.id===id);Object.assign(t,{owned:true,discovered:true,biomass:500,reserve:40});
  for(const [id,n]of Object.entries({cortex:1,feeder:1})){t.organs[id]=n;t.organCosts[id]=[ORGANS.find(o=>o.id===id).cost];}
 }
 s.selectedSite='marsh';assert.equal(act(s,'speed',{value:1}).ok,true);
 const state=JSON.parse(JSON.stringify(s));assert.deepEqual(restoreGame(structuredClone(state)),state);
 const expected=structuredClone(state),before=getView(expected,{includePlanning:false});
 const result=act(expected,'mind-isolate',{siteId:'marsh'});assert.equal(result.ok,true,result.message);
 const after=getView(expected,{includePlanning:false});
 assert.equal(after.presentation.selectedDetail,'report');
 assert.equal(before.attentionCapacity-after.attentionCapacity,2);
 assert.deepEqual(expected.sites.find(t=>t.id==='marsh').organCosts,state.sites.find(t=>t.id==='marsh').organCosts);
 assert.equal(act(expected,'feed',{siteId:'marsh'}).ok,false);
 const reunion=act(expected,'mind-reunite',{siteId:'marsh'});assert.equal(reunion.ok,true,reunion.message);
 assert.equal(getView(expected,{includePlanning:false}).presentation.selectedDetail,'current');
 assert.deepEqual(restoreGame(structuredClone(expected)),expected);
 const dir=new URL('../../docs/qa/fresh-cooperation/',import.meta.url);
 const bytes=gunzipSync(Buffer.from(readFileSync(new URL('completed-checkpoint.json.gz.b64',dir),'utf8'),'base64'));
 const report=JSON.parse(readFileSync(new URL('completed-report.json',dir),'utf8'));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),report.checkpointSha256);
 const regional=restoreGame(JSON.parse(bytes).state);
 regional.selectedSite='coast'; // The same view-only selection made by the public location picker.
 if(regional.paused)assert.equal(act(regional,'pause').ok,true);
 step(regional,Math.max(.25,regional.livingEarthStory.nextAt-regional.elapsed));
 assert(regional.livingEarthStory.arrivals.some(a=>a.sceneId==='le-patagonia-01'));
 if(!regional.paused)assert.equal(act(regional,'pause').ok,true);
 assert.deepEqual(restoreGame(structuredClone(regional)),regional);
 return {continuity:{state},regional:{state:regional}};
}
