/** Authored module boundaries test a standing order, not free material or a
 * pacing playthrough. The final test uses one immutable earned current import. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {act,createGame,restoreGame} from '../src/engine.js';
import {createFirstHunt} from '../src/first-hunt.js';
import {createLocalHabitat,startLocalHabitat,localHabitatAction,localHabitatView,localHabitatQuote,tickLocalHabitat,restoreLocalHabitat,LOCAL_HABITAT_MAINTENANCE} from '../src/local-habitat.js';
import {localOrganismPanel} from '../src/local-organism-ui.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
function boundary(){
 const s={elapsed:0,totalGathered:0,exposure:0,stats:{gathered:0,spent:0},campaign:{act:1},microbialOrigin:{stage:'emerged',siteId:'ice',cellular:{metabolism:'mixed',adaptation:null}},sites:[{id:'ice',owned:true,health:1,biomass:100,feedstock:100,organs:{feeder:1}}],communityHunting:{localEvidence:[],cases:[]},firstContact:{version:2,siteId:'ice',hunt:createFirstHunt()}};
 s.localHabitat=createLocalHabitat(s);startLocalHabitat(s);return s;
}
const node=(s,id='sediment')=>s.localHabitat.nodes.find(n=>n.id===id);
const order=(s,id)=>localHabitatAction(s,'local-habitat',{kind:'maintenance',id});
function foul(s,id='sediment',kg=2){const h=s.localHabitat,n=node(s,id);n.wasteKg+=kg;n.consumedKg+=kg;h.extractedKg+=kg;h.wasteKg+=kg;s.sites[0].feedstock-=kg;}
function tick(s,seconds=.25,power=1){s.elapsed+=seconds;tickLocalHabitat(s,seconds,{power});}
const view=s=>localHabitatView(s,{siteRates:{ice:{maintenanceFactor:1}}});
const valid=s=>assert.deepEqual(restoreLocalHabitat(s.localHabitat,s),s.localHabitat);

test('A43 standing waste care is opt-in and uses the same paid disposal and evidence',()=>{
 const off=boundary();foul(off);tick(off);assert.equal(node(off).wasteKg,2);assert.equal(off.stats.spent,0);
 const automatic=structuredClone(off),manual=structuredClone(off);assert.equal(order(automatic,'enable').ok,true);assert.equal(automatic.stats.spent,0);tick(automatic);
 manual.elapsed=automatic.elapsed;assert.equal(localHabitatAction(manual,'local-habitat',{kind:'flush',id:'sediment'}).ok,true);
 for(const s of [automatic,manual]){assert.equal(node(s).wasteKg,0);assert.equal(s.sites[0].biomass,99);assert.equal(s.stats.spent,1);assert.equal(s.localHabitat.spentKg,1);assert.equal(s.localHabitat.wasteKg,2);assert.equal(s.exposure,2);valid(s);}
 assert.deepEqual(automatic.communityHunting.localEvidence,manual.communityHunting.localEvidence);assert.deepEqual(automatic.firstContact.hunt.evidence,manual.firstContact.hunt.evidence);assert(automatic.communityHunting.localEvidence[0].residue>0);
});

test('A43 five kg reserve is protected and an actually affordable flush resumes automatically',()=>{
 const s=boundary();foul(s);order(s,'enable');s.sites[0].biomass=5.999;tick(s);assert.equal(s.stats.spent,0);assert.match(view(s).maintenance.reason,/Keep 5 kg/);
 s.sites[0].biomass=6;tick(s);assert.equal(s.sites[0].biomass,5);assert.equal(s.stats.spent,1);valid(s);
});

test('A43 no automatic disposal without a living fully powered local body',()=>{
 for(const power of [0,.5,NaN,undefined]){const s=boundary();foul(s);order(s,'enable');s.elapsed=.25;tickLocalHabitat(s,.25,{power});assert.equal(s.stats.spent,0);assert.equal(node(s).wasteKg,2);}
 for(const change of [s=>s.sites[0].health=0,s=>s.sites[0].ruined=true,s=>s.sites[0].owned=false,s=>s.sites[0].owner='sibling',s=>s.campaign.daughters=[{status:'entrusted',holdings:['ice']}],s=>s.paused=true,s=>s.event={id:'encounter'}]){const s=boundary();foul(s);order(s,'enable');change(s);tick(s);assert.equal(s.stats.spent,0);assert.equal(node(s).wasteKg,2);}
 const s=boundary();foul(s);order(s,'enable');const paused=localHabitatView(s,{siteRates:{ice:{maintenanceFactor:0}}});assert.match(paused.maintenance.status,/Restore operating power/);assert.match(paused.actions.find(a=>a.kind==='maintenance').description,/Restore operating power/);assert.equal(paused.actions.find(a=>a.kind==='maintenance').reason,'','Stop remains available while power is missing');
});

test('A43 standing care touches only known active connected outlets of this body',()=>{
 for(const change of [n=>n.active=false,n=>n.connected=false,n=>n.health=0,n=>n.known=false]){
  const s=boundary(),n=node(s,'meltwater');n.known=true;n.connected=true;n.active=true;node(s).active=false;foul(s,'meltwater',2);change(n);order(s,'enable');tick(s);assert.equal(n.wasteKg,2);assert.equal(s.stats.spent,0);
 }
 const s=boundary();foul(s,'sediment',.5);order(s,'enable');tick(s);assert.equal(s.stats.spent,0);assert.match(view(s).maintenance.reason,/No active connected outlet/);
});

test('A43 disposal is bounded to one outlet per thirty native seconds and manual flush shares the cooldown',()=>{
 const s=boundary(),a=node(s),b=node(s,'meltwater');b.known=b.connected=b.active=true;a.active=true;foul(s);foul(s,'meltwater',2);order(s,'enable');tick(s);assert.equal(a.wasteKg,0);assert.equal(b.wasteKg,2);assert.equal(s.stats.spent,1);
 tick(s,29.75);assert.equal(s.stats.spent,1);tick(s,.25);assert.equal(b.wasteKg,0);assert.equal(s.stats.spent,2);
 foul(s);assert.equal(localHabitatAction(s,'local-habitat',{kind:'flush',id:'sediment'}).ok,true);foul(s,'meltwater',2);tick(s);assert.equal(s.stats.spent,3);assert.equal(b.wasteKg,2);
 order(s,'disable');order(s,'enable');tick(s);assert.equal(s.stats.spent,3,'toggling does not reset the disposal cooldown');valid(s);
});

test('A43 current saves preserve standing care, reject forged scheduling fields and leave old saves unchanged',()=>{
 const s=boundary(),old=structuredClone(s.localHabitat);assert.deepEqual(restoreLocalHabitat(old,s),old);assert.equal(Object.hasOwn(restoreLocalHabitat(old,s),'maintenance'),false);
 foul(s);order(s,'enable');tick(s);valid(s);order(s,'disable');valid(s);
 for(const change of [h=>h.maintenance.enabled='yes',h=>h.maintenance.lastFlushAt=s.elapsed+1,h=>h.maintenance.lastFlushAt=-1,h=>h.maintenance.freeWaste=100,h=>h.maintenance=null]){const raw=structuredClone(s.localHabitat);change(raw);assert.throws(()=>restoreLocalHabitat(raw,s),/ledger/);}
 const fresh=createGame();assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(fresh))),fresh);
});

test('A43 existing generic local controls expose the standing order, costs and waiting status',()=>{
 const s=boundary();order(s,'enable');s.sites[0].biomass=5;const h=view(s),html=localOrganismPanel(s,{localHabitat:h});
 assert.match(html,/Stop automatic waste care/);assert.match(html,/Every flush costs 1 kg/);assert.match(html,/adds 2 exposure and physical evidence/);assert.match(html,/Keep 5 kg/);assert.match(html,/data-kind="maintenance"/);
 assert.equal(order(s,'disable').ok,true);foul(s);tick(s);assert.equal(s.stats.spent,0);
});

test('A43 one earned opening import saves the opt-in order through the public command without grants',()=>{
 const path=new URL('./fixtures/early-organism/earned-hunt-v2-targeted/aftermath.json',import.meta.url),s=restoreGame(JSON.parse(readFileSync(path))),before=s.sites.find(t=>t.id===s.localHabitat.siteId).biomass;
 const result=act(s,'local-habitat',{kind:'maintenance',id:'enable'});assert.equal(result.ok,true,result.message);assert.equal(s.sites.find(t=>t.id===s.localHabitat.siteId).biomass,before);assert.equal(s.localHabitat.maintenance.enabled,true);
 assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);assert.equal(LOCAL_HABITAT_MAINTENANCE.costKg,1);assert.equal(localHabitatQuote(s,s.sites.find(t=>t.id===s.localHabitat.siteId),0).wasteKg,s.localHabitat.wasteKg);
});
