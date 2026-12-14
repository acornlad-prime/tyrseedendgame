import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,act,restoreGame} from '../src/engine.js';
import {motherAction,motherTick,restoreMotherEconomy} from '../src/mother.js';
import {createEvolutionMother,evolutionMotherAction} from '../src/evolution-mother.js';
import {createEvolutionAftermath,restoreEvolutionAftermath,evolutionAftermathAction as action,evolutionAftermathTick as tick,evolutionAftermathView as view,evolutionAftermathHistory,evolutionAftermathAllowsEndedAction as allows,evolutionAftermathBlocksOtherEndingAction as blocks,evolutionAftermathReplacesLegacyPanels as replaces} from '../src/evolution-aftermath.js';
import {evolutionAftermathPanel} from '../src/evolution-aftermath-ui.js';
import {preparePublishedAftermath,prepareMotherPresence,evolutionAt as at,evolutionApi as api} from './helpers/evolution-mother-aftermath-fixtures.js';
import {mobileBody,command,run,fundInstitution} from './helpers/mobility-fixture.js';
const copy=x=>structuredClone(x);
const published=JSON.parse(readFileSync(new URL('./fixtures/published-v20-completed-life.json',import.meta.url),'utf8'));
const earned=()=>preparePublishedAftermath(copy(published));
const call=(s,a,p={})=>{const r=action(s,'life-aftermath-'+a,p,api);assert.equal(r.ok,true,r.message);return r;};
const native=s=>assert.deepEqual(restoreEvolutionAftermath(copy(s.evolutionAftermath),s),s.evolutionAftermath);
const visit=s=>call(s,'visit',{siteId:s.evolutionAftermath.places[0].siteId});
const complete=s=>call(s,'legacy',{choice:view(s).choices[0].id});
const syntheticEnd=s=>{s.ending={kind:'inheritance',title:'Prepared ending',body:'An explicit prepared state for this focused payment test.'};s.paused=true;return s;};

test('the genuinely published completed-life fixture plays three choices without rewriting any old fact',()=>{
 const s=earned(),original=copy(s);assert.equal(replaces(s),true);call(s,'start');assert.equal(s.evolutionAftermath.route,'consumption');assert.ok(s.evolutionAftermath.obligations.some(o=>o.kind==='service'));native(s);
 const snapshot=copy(s);tick(s,{},300,api);assert.deepEqual(s,snapshot,'the aftermath never runs the economic simulation');
 visit(s);const o=s.evolutionAftermath.obligations.find(o=>o.kind==='service');call(s,'obligation',{id:o.id,choice:'retain'});complete(s);native(s);
 assert.equal(s.evolutionAftermath.status,'completed');assert.deepEqual(s.ending,original.ending);assert.deepEqual(s.late.outcome,original.late.outcome);assert.deepEqual(s.sites,original.sites);assert.deepEqual(s.stats,original.stats);assert.deepEqual(s.mobility,original.mobility);assert.equal(s.elapsed,original.elapsed);assert.equal(evolutionAftermathHistory(s).length,3);
 assert.equal(action(s,'life-aftermath-start',{},api).ok,false);assert.equal(action(s,'life-aftermath-obligation',{id:o.id,choice:'retain'},api).ok,false);
 assert.equal(restoreGame(copy(s)).ending.body,original.ending.body);
});

test('the exact allowed-ended actions cannot start a campaign, select a finale, grow bodies or advance time',()=>{
 for(const name of ['start','visit','obligation','legacy','leave'])assert.equal(allows('life-aftermath-'+name),true);
 for(const name of ['build','next','pause','mother-clause-pay','life-aftermath-tick','life-aftermath-build','life-finale-work'])assert.equal(allows(name),false);
 const s=createGame();s.evolutionAftermath=createEvolutionAftermath();const before=copy(s);assert.equal(action(s,'life-aftermath-start',{},api).ok,false);assert.deepEqual(s,before);assert.equal(view(s).available,false);assert.equal(evolutionAftermathPanel(s,view(s)),'');assert.equal(action(s,'other'),null);
});

test('a final personal repayment is a real one-time transfer and leaves the earned ending untouched',()=>{
 const s=prepareMotherPresence();assert.equal(evolutionMotherAction(s,'life-mother-presence-advance',{sourceId:'rendezvous',siteId:'pelagos'},api).ok,true);syntheticEnd(s);
 const original=copy(s.ending),world=s.elapsed,local=at(s,'pelagos').biomass,mother=s.late.mother.biomass;
 call(s,'start');visit(s);const o=s.evolutionAftermath.obligations.find(o=>o.kind==='advance');call(s,'obligation',{id:o.id,choice:'pay',siteId:'pelagos'});
 assert.equal(at(s,'pelagos').biomass,local-150);assert.equal(s.late.mother.biomass,mother+150);assert.equal(s.evolutionAftermath.response.amount,150);assert.equal(s.evolutionMother.advance.repaidAt,world);native(s);assert.deepEqual(restoreMotherEconomy(copy(s.lineage),s),s.lineage);
 const after=copy(s);assert.equal(action(s,'life-aftermath-obligation',{id:o.id,choice:'pay',siteId:'pelagos'},api).ok,false);assert.deepEqual(s,after);complete(s);assert.deepEqual(s.ending,original);assert.equal(s.elapsed,world);native(s);
});

test('an existing provision installment uses Mother’s own handler and cannot prepay twice',()=>{
 const s=prepareMotherPresence();s.discoveries.push('lineage_memory');assert.equal(motherAction(s,'mother-pay',{siteId:'pelagos',sourceKind:'site'},api).ok,true);assert.equal(motherAction(s,'mother-parley',{siteId:'pelagos',sourceKind:'site',kind:'provision'},api).ok,true);
 for(let n=0;n<120;n++){s.elapsed++;motherTick(s,{siteRates:{pelagos:{maintenanceFactor:1}}},1,api);}syntheticEnd(s);
 const c=s.lineage.compact,amount=c.terms.amount,received=s.lineage.received;call(s,'start');visit(s);const o=s.evolutionAftermath.obligations.find(o=>o.kind==='provision');call(s,'obligation',{id:o.id,choice:'pay',siteId:'pelagos'});assert.equal(c.deliveries,1);assert.equal(s.lineage.received,received+amount);assert.equal(c.nextDueAt,c.ratifiedAt+2*c.terms.period);native(s);assert.deepEqual(restoreMotherEconomy(copy(s.lineage),s),s.lineage);
});

test('compensation goes to the existing civic institution and does not fabricate completed service',()=>{
 const s=mobileBody();command(s,'ark-load',{id:'people'});for(let n=0;n<5;n++)command(s,'ark-load',{id:'biomass'});command(s,'voyage',{id:'cinderbelt'});run(s,240);fundInstitution(s,'directorate',200);command(s,'settlement-start',{partnerId:'directorate'});
 const p=s.settlements.programs[0];p.status='breached';p.arrears=60;p.breach='Prepared service breach';at(s,p.siteId).biomass=500;s.evolutionMother=createEvolutionMother();s.evolutionAftermath=createEvolutionAftermath();syntheticEnd(s);
 const bank=s.campaign.factions[p.partnerId].biomass,progress=p.progress;call(s,'start');visit(s);const o=s.evolutionAftermath.obligations.find(o=>o.kind==='settlement');call(s,'obligation',{id:o.id,choice:'pay',siteId:p.siteId});
 assert.equal(s.campaign.factions[p.partnerId].biomass,bank+100);assert.equal(at(s,p.siteId).biomass,400);assert.equal(p.progress,progress);assert.equal(p.status,'building');assert.equal(p.sustained,0);assert.match(s.evolutionAftermath.response.detail,/still needs/);native(s);
});

test('payments recheck resources and ownership; an unresolved obligation remains a valid answer',()=>{
 const s=prepareMotherPresence();evolutionMotherAction(s,'life-mother-presence-advance',{sourceId:'rendezvous',siteId:'pelagos'},api);syntheticEnd(s);call(s,'start');visit(s);const o=s.evolutionAftermath.obligations.find(o=>o.kind==='advance');at(s,'pelagos').biomass=10;
 const before=copy(s);assert.equal(action(s,'life-aftermath-obligation',{id:o.id,choice:'pay',siteId:'pelagos'},api).ok,false);assert.deepEqual(s,before);call(s,'obligation',{id:o.id,choice:'retain'});complete(s);assert.equal(s.evolutionMother.advance.repaidAt,null);assert.equal(s.evolutionAftermath.response.amount,0);native(s);
});

test('route-specific legacy options follow factual achieved configurations, not selectable labels',()=>{
 for(const [route,change] of [
 ['commonwealth',s=>{s.late.outcome.configurations=['commonwealth'];}],
 ['migration',s=>{s.late.outcome.configurations=[];s.mobility.stripped={};}],
 ['partnership',s=>{s.late.outcome.configurations=['partnership'];s.late.outcome.resolution='bargain';s.mobility.stripped={};}],
 ['dominion',s=>{s.late.outcome.configurations=['dominion'];s.late.outcome.resolution='resist';s.mobility.stripped={};}],
 ['lineage',s=>{s.late.outcome.configurations=[];s.late.outcome.resolution='join';s.mobility.stripped={};}],
 ['extinction',s=>{s.ending={kind:'extinction',title:'Prepared loss',body:'No living reply.'};}],
 ]){const s=earned();change(s);call(s,'start');assert.equal(s.evolutionAftermath.route,route);visit(s);const o=s.evolutionAftermath.obligations[0];call(s,'obligation',{id:o?.id||'none',choice:'retain'});assert.equal(action(s,'life-aftermath-legacy',{choice:'invented'},api).ok,false);complete(s);native(s);}
});

test('an extinction record never permits a payment or invents a surviving witness',()=>{
 const s=prepareMotherPresence();evolutionMotherAction(s,'life-mother-presence-advance',{sourceId:'rendezvous',siteId:'pelagos'},api);s.ending={kind:'extinction',title:'Lost',body:'All viable hearts lost.'};call(s,'start');visit(s);const o=s.evolutionAftermath.obligations[0];assert.equal(action(s,'life-aftermath-obligation',{id:o.id,choice:'pay',siteId:'pelagos'},api).ok,false);call(s,'obligation',{id:o.id,choice:'retain'});complete(s);assert.match(s.evolutionAftermath.legacy.detail,/Nobody absent/);native(s);
});

test('three steps are ordered, bounded, and can be left without resolving or refunding earlier work',()=>{
 const s=earned();call(s,'start');const before=copy(s);assert.equal(action(s,'life-aftermath-legacy',{choice:'source'},api).ok,false);assert.deepEqual(s,before);visit(s);assert.equal(action(s,'life-aftermath-visit',{siteId:s.evolutionAftermath.places.at(-1).siteId},api).ok,false);call(s,'leave');assert.equal(s.evolutionAftermath.status,'left');assert.equal(s.evolutionAftermath.response,null);native(s);assert.equal(action(s,'life-aftermath-start',{},api).ok,false);
});

test('existing personal endings are preserved, and a new aftermath suppresses competing final choices',()=>{
 const old=earned();old.lifeRhythm.coda={choice:'remember',at:old.elapsed};const before=copy(old);assert.equal(view(old).available,false);assert.equal(replaces(old),false);assert.equal(action(old,'life-aftermath-start',{},api).ok,false);assert.deepEqual(old,before);
 const s=earned();s.experienceFinales.aftermath={siteIds:['hollow'],visited:[],selectedId:null,choice:null,finished:false};call(s,'start');assert.equal(replaces(s),true);for(const name of ['life-finale-aftermath','life-finale-visit','life-finale-personal','life-finale-end','life-rhythm-coda'])assert.equal(blocks(s,name),true);assert.equal(blocks(s,'life-finale-keep-ending'),false);call(s,'leave');assert.equal(blocks(s,'life-finale-visit'),true);assert.equal(blocks(s,'life-rhythm-coda'),true);native(s);
 const pending=earned();pending.ending=null;assert.equal(replaces(pending),false);
});

test('native restoration rejects forged terminal outcomes, receipts, phases and unbounded histories',()=>{
 const s=earned();call(s,'start');visit(s);const o=s.evolutionAftermath.obligations[0];call(s,'obligation',{id:o.id,choice:'retain'});complete(s);native(s);
 for(const mutate of [q=>q.archive.ending.body='Forged',q=>q.archive.elapsed++,q=>q.route='migration',q=>q.response.choice='pay',q=>q.response.amount=999,q=>q.visit.siteId='absent',q=>q.obligations.push(copy(q.obligations[0])),q=>q.status='active',q=>q.legacy.detail='Forged legacy']){const raw=copy(s.evolutionAftermath);mutate(raw);assert.throws(()=>restoreEvolutionAftermath(raw,s),/Invalid bounded/);}
 assert.deepEqual(restoreEvolutionAftermath(undefined,s,true),createEvolutionAftermath());assert.throws(()=>restoreEvolutionAftermath(undefined,s),/Invalid bounded/);
});

test('aftermath views and HTML are pure, progressive, escaped and show exact costs',()=>{
 const s=prepareMotherPresence();evolutionMotherAction(s,'life-mother-presence-advance',{sourceId:'rendezvous',siteId:'pelagos'},api);syntheticEnd(s);at(s,'pelagos').name='<script>bad()</script>';call(s,'start');visit(s);const before=copy(s),html=evolutionAftermathPanel(s,{evolutionAftermath:view(s,api)});assert.match(html,/Pay 150 biomass/);assert.match(html,/What remains unfinished/);assert.doesNotMatch(html,/<script>/);assert.deepEqual(s,before);
});

test('the original rendered ending account is archived before any repayment and restored unchanged',()=>{
 const s=prepareMotherPresence();evolutionMotherAction(s,'life-mother-presence-advance',{sourceId:'rendezvous',siteId:'pelagos'},api);syntheticEnd(s);
 const archiveApi={...api,endingAccount:state=>({body:`Original body: debt ${state.evolutionMother.advance.repaidAt===null?'unpaid':'paid'}`,ledger:`Original spending ${state.stats.spent}`})};
 const expected=archiveApi.endingAccount(s);assert.equal(action(s,'life-aftermath-start',{},archiveApi).ok,true);visit(s);const o=s.evolutionAftermath.obligations.find(o=>o.kind==='advance');call(s,'obligation',{id:o.id,choice:'pay',siteId:'pelagos'});assert.notDeepEqual(archiveApi.endingAccount(s),expected);assert.deepEqual(s.evolutionAftermath.archive.account,expected);native(s);
 const raw=copy(s.evolutionAftermath);raw.archive.account.body=3;assert.throws(()=>restoreEvolutionAftermath(raw,s),/Invalid bounded/);
 const standalone=earned();call(standalone,'start');assert.equal(standalone.evolutionAftermath.archive.account,null,'standalone module fixtures do not invent rendered history');
});
