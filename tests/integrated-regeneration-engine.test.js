/** Authored native boundary, not an earned campaign or pacing claim. Integration
 * itself is paid through the ordinary action; native quartersteps and caps remain. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,getView,act,step,restoreGame} from '../src/engine.js';
import {createLocalHabitat,startLocalHabitat} from '../src/local-habitat.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
const command=(s,a,p)=>{const r=act(s,a,p);assert.ok(r.ok,r.message);};
function fixture(){
 const s=createGame('hollow',{initializeMicrobial:false}),t=s.sites.find(t=>t.id==='hollow');
 t.biomass=500;s.campaign.act=2;s.campaign.policies.feed='cultivate';
 for(const [id,costs] of [['feeder',[18,23,29,36]],['reef',[280]],['collector',[28,35,44]]]){
  t.organs[id]=costs.length;t.organCosts[id]=costs;s.stats.spent+=costs.reduce((a,b)=>a+b,0);
 }
 s.event=null;s.lifeStory.pending=null;s.paused=false;
 s.localHabitat=createLocalHabitat(s);startLocalHabitat(s);
 command(s,'stance',{id:s.stance});return {s,t};
}
test('paid integrated gut receives exactly one native regeneration addition; microscopic pockets do not',()=>{
 const {s,t}=fixture();assert.equal(getView(s).siteRates[t.id].regen,0);
 const before=t.biomass;command(s,'local-habitat',{kind:'integrate',id:'territory'});
 close(before-t.biomass,120);
 for(let i=0;s.localHabitat.job&&i<200;i++){assert.equal(s.event,null);step(s,.25);}
 assert.equal(s.localHabitat.territorialIntegrated,true);assert.equal(s.localHabitat.job,null);
 const r=getView(s).siteRates[t.id];assert.ok(r.regen>0);
 const stock=t.feedstock,extracted=s.localHabitat.territorialExtractedKg||0;
 step(s,.25);
 close(t.feedstock,Math.min(2200,stock-(s.localHabitat.territorialExtractedKg-extracted)+r.regen*.25));
 const h=s.localHabitat;close(h.extractedKg+h.externalInputKg+(h.communityInputKg||0)-(h.lostInputKg||0)-(h.colonyExportKg||0),h.assimilatedKg+h.wasteKg+h.gutKg);
 assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))).localHabitat,h);
 // Author a near-capacity boundary, disabling intake rather than fabricating an income.
 for(const n of h.nodes)n.active=false;t.feedstock=2199.99;command(s,'stance',{id:s.stance});
 assert.ok(getView(s).siteRates[t.id].regen>0);step(s,.25);close(t.feedstock,2200);step(s,.25);close(t.feedstock,2200);
 // Policy remains authoritative even after paid integration and with installed reef.
 s.campaign.policies.feed='consume';command(s,'stance',{id:s.stance});
 assert.equal(getView(s).siteRates[t.id].regen,0);
});
