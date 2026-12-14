import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,restoreGame} from '../src/engine.js';
import {motherAction,motherTick,restoreMotherEconomy} from '../src/mother.js';
import {createEvolutionMother,restoreEvolutionMother,evolutionMotherAction as action,evolutionMotherTick as tick,evolutionMotherView as view,evolutionMotherHistory} from '../src/evolution-mother.js';
import {evolutionMotherPanel} from '../src/evolution-mother-ui.js';
import {prepareMotherPresence,evolutionAt as at,evolutionApi as api} from './helpers/evolution-mother-aftermath-fixtures.js';
const copy=x=>structuredClone(x),call=(s,a,p={})=>{const r=action(s,'life-mother-presence-'+a,p,api);assert.equal(r.ok,true,r.message);return r;};
const native=s=>assert.deepEqual(restoreEvolutionMother(copy(s.evolutionMother),s),s.evolutionMother);
const answer=s=>call(s,'answer',{id:s.evolutionMother.episodes.at(-1).id,choice:'question'});
function meetAll(s){answer(s);tick(s,{},1,api);answer(s);s.discoveries.push('seedcraft');tick(s,{},1,api);answer(s);}

test('the first inherited lesson starts ordinary paid construction and cannot grant or replay an organ',()=>{
 const s=createGame();s.evolutionMother=createEvolutionMother(s);assert.equal(view(s).available,false);assert.equal(evolutionMotherPanel(s,view(s)),'');
 s.elapsed=30;tick(s,{},1,api);assert.equal(s.evolutionMother.episodes.length,1);at(s,'hollow').biomass=100;
 const before=copy(s);view(s);evolutionMotherPanel(s,view(s));assert.deepEqual(s,before);
 call(s,'guidance',{id:'feeder',siteId:'hollow'});assert.equal(at(s,'hollow').biomass,82);assert.equal(at(s,'hollow').organs.feeder,0);assert.equal(s.projects[0].target,'feeder');assert.equal(s.evolutionMother.guidance[0].cost,18);
 assert.equal(action(s,'life-mother-presence-guidance',{id:'feeder',siteId:'hollow'},api).ok,false);assert.equal(s.projects.length,1);native(s);
 assert.equal(act(s,'cancel',{id:s.projects[0].id}).ok,true);assert.match(view(s).guidance[0].status,/paid attempt/);assert.equal(action(s,'life-mother-presence-guidance',{id:'shell',siteId:'hollow'},api).ok,false,'ordinary discovery requirements still apply');
});

test('one scene at a time spans actual stages; immutable evidence retains contradictory accounts',()=>{
 const s=prepareMotherPresence();assert.equal(s.evolutionMother.episodes.length,4);const old=copy(s.evolutionMother.episodes[0]);tick(s,{},300,api);assert.equal(s.evolutionMother.episodes.length,4);
 meetAll(s);assert.equal(s.evolutionMother.episodes.length,6);assert.match(s.evolutionMother.episodes[4].body,/people affected would still have to speak for their own consent/);
 s.flags.visitorLost=true;s.late.mother.spent+=50;tick(s,{},1,api);assert.deepEqual(s.evolutionMother.episodes[0],old);assert.equal(s.evolutionMother.episodes[4].evidence.visitorLost,false);assert.equal(evolutionMotherHistory(s).length,6);native(s);
});

test('a supported local advance and return conserve actual banks and the existing Mother ledger',()=>{
 const s=prepareMotherPresence(),p=at(s,'pelagos'),m=s.late.mother,before=p.biomass+m.biomass;
 call(s,'advance',{sourceId:'rendezvous',siteId:'pelagos'});assert.equal(p.biomass,2520);assert.equal(p.biomass+m.biomass,before);assert.equal(s.evolutionMother.advance.repayment,150);native(s);assert.deepEqual(restoreMotherEconomy(copy(s.lineage),s),s.lineage);
 assert.equal(action(s,'life-mother-presence-advance',{sourceId:'rendezvous',siteId:'pelagos'},api).ok,false);
 call(s,'repay',{siteId:'pelagos'});assert.equal(p.biomass,2370);assert.equal(p.biomass+m.biomass,before);assert.equal(s.lineage.received,150);assert.equal(action(s,'life-mother-presence-repay',{siteId:'pelagos'},api).ok,false);native(s);assert.deepEqual(restoreMotherEconomy(copy(s.lineage),s),s.lineage);
 const restored=restoreGame(copy(s));assert.equal(restored.late.mother.biomass,m.biomass,'base-game conservation still validates');
});

test('aid never crosses an absent route, steals from daughters or refunds a lost source',()=>{
 const s=prepareMotherPresence();const before=copy(s);assert.equal(action(s,'life-mother-presence-advance',{sourceId:'rendezvous',siteId:'hollow'},api).ok,false);assert.deepEqual(s,before);
 at(s,'rendezvous').energy=0;assert.equal(action(s,'life-mother-presence-advance',{sourceId:'rendezvous',siteId:'pelagos'},api).ok,false);at(s,'rendezvous').energy=50;
 call(s,'advance',{sourceId:'rendezvous',siteId:'pelagos'});at(s,'pelagos').owner='sibling';const lent=copy(s.evolutionMother.advance);assert.equal(action(s,'life-mother-presence-repay',{siteId:'pelagos'},api).ok,false);assert.deepEqual(s.evolutionMother.advance,lent);
 at(s,'pelagos').owner=null;at(s,'rendezvous').owned=true;assert.equal(action(s,'life-mother-presence-repay',{siteId:'pelagos'},api).ok,false);assert.equal(s.evolutionMother.advance.repaidAt,null);native(s);
});

test('kinship needs paid reciprocity and honored ordinary terms; distance needs genuine independence',()=>{
 const s=prepareMotherPresence();meetAll(s);assert.equal(action(s,'life-mother-presence-bond',{kind:'kinship'},api).ok,false);assert.equal(action(s,'life-mother-presence-bond',{kind:'separate'},api).ok,false);
 call(s,'advance',{sourceId:'rendezvous',siteId:'pelagos'});call(s,'repay',{siteId:'pelagos'});s.discoveries.push('lineage_memory');
 assert.equal(motherAction(s,'mother-pay',{siteId:'pelagos',sourceKind:'site'},api).ok,true);assert.equal(motherAction(s,'mother-parley',{siteId:'pelagos',sourceKind:'site',kind:'provision'},api).ok,true);
 for(let n=0;n<120;n++){s.elapsed++;motherTick(s,{siteRates:{pelagos:{maintenanceFactor:1}}},1,api);}assert.equal(s.lineage.compact.status,'active');
 call(s,'bond',{kind:'kinship'});assert.equal(s.evolutionMother.bond.kind,'kinship');native(s);assert.equal(action(s,'life-mother-presence-bond',{kind:'separate'},api).ok,false);
 const independent=prepareMotherPresence();meetAll(independent);independent.late.outcome={resolution:'separate'};call(independent,'bond',{kind:'separate'});native(independent);
});

test('native restoration rejects malformed, duplicate, unbacked or chronology-breaking Mother state',()=>{
 const s=prepareMotherPresence();call(s,'advance',{sourceId:'rendezvous',siteId:'pelagos'});native(s);
 for(const mutate of [q=>q.episodes[0].time=Infinity,q=>q.episodes[1].id=q.episodes[0].id,q=>q.advance.amount=121,q=>q.advance.repaidAt=s.elapsed,q=>q.extra=true,q=>q.episodes[0].evidence.health=2,q=>q.bond={kind:'kinship',time:0,siteId:'hollow'}]){const raw=copy(s.evolutionMother);mutate(raw);assert.throws(()=>restoreEvolutionMother(raw,s),/Invalid lifelong/);}
 assert.deepEqual(restoreEvolutionMother(undefined,s,true),createEvolutionMother());assert.throws(()=>restoreEvolutionMother(undefined,s),/Invalid lifelong/);
});

test('Mother panels are progressive and escaped; ending blocks every ordinary relationship action',()=>{
 const s=prepareMotherPresence();at(s,'pelagos').name='<img src=x>';const before=copy(s),html=evolutionMotherPanel(s,{evolutionMother:view(s)});assert.match(html,/Receive 120; owe 150/);assert.doesNotMatch(html,/<img src=x>/);assert.deepEqual(s,before);
 s.ending={kind:'inheritance',title:'Complete',body:'Earned'};assert.equal(action(s,'life-mother-presence-advance',{sourceId:'rendezvous',siteId:'pelagos'},api).ok,false);assert.doesNotMatch(evolutionMotherPanel(s,view(s)),/data-action=/);assert.equal(action(s,'unrelated',{},api),null);
});


test('receiving help confirms the advance before a separately closed repayment disclosure',()=>{
 const s=prepareMotherPresence(),offered=evolutionMotherPanel(s,view(s));
 assert.match(offered,/<details class="evolution-mother-aid" data-key="evolution-mother-advance">/);
 call(s,'advance',{sourceId:'rendezvous',siteId:'pelagos'});
 const received=copy(s),html=evolutionMotherPanel(s,view(s));
 assert.deepEqual(s,received,'Rendering the receipt cannot repay the advance');
 assert.match(html,/<section class="evolution-mother-aid" data-key="evolution-mother-received">/);
 assert.match(html,/<p role="status">120 biomass received; 150 remains owed/);
 const repayment=html.match(/<details data-key="evolution-mother-repayment">([\s\S]*?)<\/details>/);
 assert(repayment,'Repayment starts inside a new, closed, keyed disclosure');
 assert.match(repayment[1],/<summary>Review the 150-biomass repayment<\/summary>/);
 assert.match(repayment[1],/data-action="life-mother-presence-repay"/);
 assert.doesNotMatch(html.replace(repayment[0],''),/data-action="life-mother-presence-repay"/,'No repayment button replaces the receive action');
 assert.doesNotMatch(html,/data-action="life-mother-presence-advance"/);
 assert.equal(action(s,'life-mother-presence-advance',{sourceId:'rendezvous',siteId:'pelagos'},api).ok,false);
 assert.deepEqual(s,received,'A repeated receive action leaves the actual advance owed');
 assert.equal(s.evolutionMother.advance.repaidAt,null);assert.equal(at(s,'pelagos').biomass,2520);
});
