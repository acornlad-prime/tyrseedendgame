import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {act,getView,restoreGame} from '../src/engine.js';
import {campaignPanel} from '../src/campaign-ui.js';
import {massText} from '../src/physical-scale.js';
import {horizonsControls} from '../src/horizons-ui.js';
import {progressiveView} from '../src/progressive-ui.js';
import {knownPlanningState} from '../src/knowledge-presentation-ui.js';
import {civicEntryRequestPanel} from '../src/civic-powers-ui.js';
import {prepareStellarConsentBrowserFixtures,expectedStellarAction,assertRestrictedStellar,stellarSite} from '../scripts/helpers/stellar-consent-browser-fixtures.mjs';
let prepared;const fixtures=()=>prepared??=prepareStellarConsentBrowserFixtures();
test('prepared stellar stages pay real voyage, root, independent inspection and exact extension',()=>{
 const f=fixtures();for(const fixture of Object.values(f)){assert.equal(fixture.preparedFixture,true);assert.equal(fixture.fullCampaign,false);assert.deepEqual(restoreGame(structuredClone(fixture.state)),fixture.state);}
 const request=expectedStellarAction(f.stellarEntry);assertRestrictedStellar(request);assert.equal(stellarSite(request).owned,false);
 const root=f.stellarRoot.state;assertRestrictedStellar(root);assert(root.fleet.history.some(e=>e.kind==='founded'&&e.siteId==='lunar_refuge'&&e.amount===200));
 const probation=expectedStellarAction(f.stellarSafeguard);assert.deepEqual(probation,f.stellarProbation.state);assertRestrictedStellar(probation);
 const contract=probation.humanAgendas.contracts.find(c=>c.id===f.stellarProbation.payload.id);assert.equal(contract.playerPaid,45);assert.equal(contract.inspectionPaid,18);assert.equal(contract.verifiedSeconds,0);assert.equal(act(probation,f.stellarProbation.action,f.stellarProbation.payload).ok,false);
 assert.deepEqual(expectedStellarAction(f.stellarInspected),f.stellarExtension.state);
 const paid=expectedStellarAction(f.stellarExtension);assert.equal(stellarSite(f.stellarExtension.state).biomass-stellarSite(paid).biomass,100);assert.deepEqual(paid.governance.agreements[0].siteIds,['orbital','lunar_refuge']);const before=structuredClone(paid);assert.equal(act(paid,f.stellarExtension.action,f.stellarExtension.payload).ok,false);assert.deepEqual(paid,before);
});
test('undiscovered named destination exposes only contact in Horizons, never local internals',()=>{
 const s=fixtures().stellarEntry.state,v=getView(s,{includePlanning:false});assert.equal(stellarSite(s).discovered,false);
 const control=v.late.destinations.find(d=>d.id==='lunar_refuge').serviceEntry;assert.equal(control.ok,true);assert.deepEqual(control.payload,fixtures().stellarEntry.payload);
 const helpers={escape:v=>String(v??'').replaceAll('"','&quot;'),num:v=>String(v??0),icon:()=>'',actionButton:()=>''};
 const render=(state,view)=>horizonsControls(state,progressiveView(knownPlanningState(state,view),view),helpers);const html=render(s,v);assert.match(html,/Request a scoped service landing/);assert.match(html,/data-action="agreement-request-entry"/);assert.match(html,/Contact does not survey the interior/);assert.equal((html.match(/data-action="agreement-request-entry"/g)||[]).length,1);assert.doesNotMatch(html,/24 personnel|987654321/);assert.match(readFileSync(new URL('../src/app.js',import.meta.url),'utf8'),/controls=horizonsControls\(state,view,helpers\)/);
 assert.equal(civicEntryRequestPanel({...s,selectedSite:'lunar_refuge'},v),'');
 const known=structuredClone(s);stellarSite(known).discovered=true;known.selectedSite='lunar_refuge';const local=civicEntryRequestPanel(known,getView(known,{includePlanning:false}));assert.match(local,/Permission request only; no payment is taken now/);assert.doesNotMatch(local,/source not specified/);
 const blocked=structuredClone(v);blocked.presentation.late.destinations.find(d=>d.id==='lunar_refuge').serviceEntry={...control,ok:false,reason:'No lawful vessel is present.'};assert.match(render(s,blocked),/disabled title="No lawful vessel is present\."/);
 const requested=expectedStellarAction(fixtures().stellarEntry);assert.equal(stellarSite(requested).discovered,false);assert.equal(stellarSite(requested).owned,false);
});
test('existing CI runner includes one staged stellar scenario at desktop and mobile widths',()=>{
 const s=readFileSync(new URL('../scripts/hunger-browser-smoke.mjs',import.meta.url),'utf8');assert.equal(s.split("await check(page,'prepared-stellar-civic-consent',").length-1,1);assert.match(s,/widths=\[1440,390\]/);assert.match(s,/stellar-entry-request/);assert.match(s,/stellar-funded-inspection/);assert.match(s,/stellar-exact-extension/);assert.match(s,/stellar-extension-repeat/);assert.doesNotMatch(s,/localStorage|sessionStorage|addInitScript|setContent|window\.state/);
});

test('stellar browser locators retain physical mass labels and exact paid amounts',()=>{
 const source=readFileSync(new URL('../scripts/hunger-browser-smoke.mjs',import.meta.url),'utf8');
 assert.equal(massText('Request service landing (200 biomass aboard)'), 'Request service landing (200 kg aboard)');
 assert.equal(massText('Load biomass · up to 200 bm'), 'Load biomass · up to 200 kg');
 assert(source.includes('/Request a scoped service landing/'));
 assert(source.includes("name:'Load biomass · up to 200 kg',exact:true"));
 assert(source.includes('assert.equal(loaded.late.ark.biomass,2500)'));
});

test('extended stellar agreement exposes waiver through received app projection and preserves native scope on reload',()=>{
 const s=expectedStellarAction(fixtures().stellarExtension),before=structuredClone(s),helpers={escape:String,num:String,icon:()=>'',actionButton:(label,action,id,why)=>`<button data-action="${action}" data-id="${id}" ${why?'disabled':''}>${label}</button>`};
 const render=()=>{const v=progressiveView(knownPlanningState(s,getView(s,{includePlanning:false})),getView(s,{includePlanning:false})),p=v.presentation;return campaignPanel(knownPlanningState(s,v),{...v,campaign:p.campaign,governance:p.governance},helpers);};
 assert.match(render(),/data-action="agreement-waive-payment" data-id="agreement-1" >/);assert.equal(act(s,'agreement-waive-payment',{id:'agreement-1'}).ok,true);assert.deepEqual(s.governance.agreements[0].siteIds,before.governance.agreements[0].siteIds);assert.deepEqual(s.governance.agreements[0].rights,before.governance.agreements[0].rights);assert.equal(stellarSite(s).biomass,stellarSite(before).biomass);assert.deepEqual(s.late.commissioning,before.late.commissioning);assert.equal(s.governance.agreements[0].terms.paymentRate,0);assert.deepEqual(restoreGame(structuredClone(s)),s);assert.match(render(),/data-action="agreement-waive-payment" data-id="agreement-1" disabled/);
 const source=readFileSync(new URL('../scripts/hunger-browser-smoke.mjs',import.meta.url),'utf8');assert.match(source,/stellar-payment-waived/);assert.match(source,/await waiver.click\(\)/);assert.match(source,/await waiver.isDisabled\(\)/);
});
