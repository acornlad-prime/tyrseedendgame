import test from 'node:test';
import assert from 'node:assert/strict';
import{readFileSync}from'node:fs';
import{restoreGame,getView}from'../src/engine.js';
import{bodyStatusPanel,bodyOrganQuote}from'../src/body-workspace-ui.js';
import{transactionMarkup,actionPlanSummary}from'../src/planning-ui.js';
import{hiveCommandPanel}from'../src/hive-command-ui.js';
import{contextualMovementPanel}from'../src/contextual-movement-ui.js';
test('earned regional payer quote and body process preserve source and distinguish stocks from rates',()=>{
 const s=restoreGame(JSON.parse(readFileSync(new URL('./fixtures/early-organism/earned-v1/connected-mixed-body.json',import.meta.url)))),before=JSON.stringify(s),v=getView(s),p=v.planning.plans.find(p=>p.kind==='research'&&!p.complete&&p.sourceAccount),site=s.sites.find(t=>t.id===p.sourceId);
 assert.equal(p.sourceAccount.storedKg,site.biomass);assert.equal(p.sourceAccount.exportReserveKg,site.reserve||0);const html=transactionMarkup(p);assert(html.includes(site.name));assert.match(html,/not an extra pool/);assert.match(html,/learned pattern, not another body/);assert.match(actionPlanSummary({...v,uiDisclosures:new Set()},p.key),/research-current-commitment/);assert.match(bodyStatusPanel(site,v),/How this body feeds and powers its work/);assert.equal(JSON.stringify(s),before);
});
test('remote work and payer are separately named; missing local telemetry is not invented',()=>{
 const plan={kind:'research',cost:20,sourceName:'Rear body',duration:10,energy:2,attention:1,sourceAccount:{storedKg:80,exportReserveKg:30,workSiteName:'Remote work',powerSupply:8,powerDemand:6,freeAttention:3}};const h=transactionMarkup(plan);assert.match(h,/Rear body holds 80 kg/);assert.match(h,/Remote work supplies 8 local power against 6/);assert.match(bodyOrganQuote({cost:20},plan),/Paid here: Rear body/);delete plan.sourceAccount.powerSupply;assert.doesNotMatch(transactionMarkup(plan),/supplies .*local power/);
 const site={id:'unknown',name:'Unreported',biomass:5},v={siteRates:{unknown:{biomassRate:-1}}};const body=bodyStatusPanel(site,v);assert.match(body,/Local reserve change before transfers/);assert.doesNotMatch(body,/Incoming supply|Local usable food production/);
});
test('hive and travel explanations preserve real location custody without a second material pool',()=>{
 const model={visible:true,summary:'Current native bodies',bodies:[{id:'rear',name:'Rear',reserve:80,protected:30,net:-2,incoming:1,outgoing:3,jobCount:0,jobs:[],allocations:[],reason:'Reserve shrinking'}],commitments:[],conditions:[],news:[],background:{title:'Archive',label:'Independent',place:'Elsewhere',text:'A concert.'}};
 const h=hiveCommandPanel(model);assert.match(h,/1 kg\/s currently enters/);assert.match(h,/3 kg\/s leaves/);assert.match(h,/data-inspect-site="rear"/);assert.match(h,/Installed tissue is not included as usable food/);
 const state={selectedSite:'rear',organs:{},sites:[{id:'rear',name:'Rear',neighbors:['front']}]},view={forces:{groups:[{id:'moving',player:true,location:{kind:'travel',from:'rear',to:'front',duration:30,progress:10},locationName:'Rear to front',name:'Scout',biomass:8}]}};
 const travel=contextualMovementPanel(state,view);assert.match(travel,/20 full-supply travel seconds remain/);assert.match(travel,/own travelling reserve/);
});
