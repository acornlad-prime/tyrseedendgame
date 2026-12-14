import test from 'node:test';import assert from 'node:assert/strict';
import {act,getView,restoreGame,step} from '../src/engine.js';
import {dominionApproachCheckpoint} from './helpers/interlocking-approach-checkpoint.js';
import {loadCampaignCheckpoint} from '../scripts/helpers/campaign-checkpoint-catalog.mjs';
import {dominionCampaignsPanel} from '../src/dominion-campaigns-ui.js';
import {hungerUnificationPanel} from '../src/hunger-unification-ui.js';
const exact=s=>assert.deepEqual(restoreGame(structuredClone(s)),s);
const helpers={escape:x=>String(x).replaceAll('"','&quot;'),num:String};
function renderedEnabled(html,action,predicate=()=>true){
 for(const match of html.matchAll(/<button\b([^>]*)>/g)){
  const attributes=match[1];if(!attributes.includes(`data-action="${action}"`)||/\bdisabled\b/.test(attributes))continue;
  const encoded=attributes.match(/data-life-payload="([^"]*)"/);if(!encoded)continue;
  const payload=JSON.parse(encoded[1].replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&amp;','&').replaceAll('&lt;','<').replaceAll('&gt;','>'));
  if(predicate(payload))return payload;
 }
 assert.fail(`Missing enabled ${action}`);
}

test('rendered jurisdiction opening commits native force and payment then reloads exactly',()=>{
 const {state:s}=loadCampaignCheckpoint('interlocking-dominion-authored');exact(s);const view=getView(s,{includePlanning:false}),html=dominionCampaignsPanel(s,view,helpers),payload=renderedEnabled(html,'jurisdiction-open'),source=s.sites.find(t=>t.id===payload.sourceId),before=source.biomass;
 const result=act(s,'jurisdiction-open',payload);assert(result.ok,result.message);assert.equal(source.biomass,before-120);assert.equal(s.dominionCampaigns.campaigns.length,1);assert.equal(s.forces.operations.find(o=>o.id===result.operationId).initialSupport,120);assert.equal(s.forces.occupations.length,0);exact(s);
 const hidden=structuredClone(s);hidden.sites.find(t=>t.id===payload.approachId).discovered=false;const projected=getView(hidden,{includePlanning:false}).dominionCampaigns;assert.equal(projected.campaigns[0].stage,'unreceived');assert.equal(projected.campaigns[0].sustained,null);
});

test('paid exact-identity petition uses native allocator without granting consent or population',()=>{
 const {state:s}=loadCampaignCheckpoint('interlockingUnificationPetition');exact(s);const v=getView(s,{includePlanning:false});
 const row=v.hungerUnification.actions.find(a=>a.action==='life-unification-petition'&&a.quote.ok);assert(row);const html=hungerUnificationPanel(s,v,helpers),payload=renderedEnabled(html,row.action),source=s.sites.find(t=>t.id===payload.siteId),before={biomass:source.biomass,population:source.population};
 const result=act(s,row.action,payload);assert(result.ok,result.message);assert.equal(source.biomass,before.biomass-row.quote.cost);assert.equal(source.population,before.population);assert.equal(s.hungerUnification.decisions.length,0);const job=s.hungerUnification.jobs.at(-1);assert.equal(job.kind,'petition');exact(s);
 const allocated=getView(s,{includePlanning:false}).hungerRates[job.id];assert(allocated.rate>0,allocated.reason);if(s.paused)assert(act(s,'pause').ok);step(s,.25);assert(job.progress>0,'Native engine allocator must advance paid work');assert.equal(s.hungerUnification.decisions.length,0);exact(s);
});

test('rendered two-shore duty spends the independent civic owner and preserves native receipt on reload',async()=>{
 const {createCooperationCheckpoint}=await import('./helpers/cooperation-checkpoint.js');const {cooperationProgrammesPanel}=await import('../src/cooperation-programmes-ui.js');
 const {state:s}=loadCampaignCheckpoint('interlocking-cooperation-authored');exact(s);let v=getView(s,{includePlanning:false}),html=cooperationProgrammesPanel(v.cooperationProgrammes);let payload=renderedEnabled(html,'cooperation-propose',p=>p.order==='grid-first');assert(act(s,'cooperation-propose',payload).ok);
 v=getView(s,{includePlanning:false});html=cooperationProgrammesPanel(v.cooperationProgrammes);payload=renderedEnabled(html,'cooperation-commit');assert.equal(payload.key,'grid');const before=s.campaign.factions.cities.biomass;
 const result=act(s,'cooperation-commit',payload);assert(result.ok,result.message);assert(s.campaign.factions.cities.biomass<before);const duty=s.cooperationProgrammes.programmes[0].duties[0];assert.equal(duty.nativeSystem,'institutions');assert(s.institutions.projects.some(p=>p.id===duty.nativeId));exact(s);
 const hidden=structuredClone(s);hidden.sites.find(t=>t.id===duty.siteId).discovered=false;const projection=getView(hidden,{includePlanning:false}).cooperationProgrammes;assert(!projection.programmes.length||projection.programmes[0].duties[0].status==='unknown');
});

test('rendered hosted Migration homes spend Mother material without granting residences',async()=>{
 const {migrationHostCheckpoint}=await import('../scripts/helpers/migration-host-checkpoint.mjs');const {migrationCampaignPanel}=await import('../src/migration-campaign-ui.js');const {motherMaterialBank}=await import('../src/mother.js');
 const {state:s}=loadCampaignCheckpoint('interlocking-migration-authored');exact(s);const view=getView(s,{includePlanning:false}),html=migrationCampaignPanel(s,view),payload=renderedEnabled(html,'migration-host-homes',p=>p.siteId==='rendezvous'),bank=motherMaterialBank(s,payload.siteId),before=bank.biomass,people=s.sites.find(t=>t.id===payload.siteId).population;
 const result=act(s,'migration-host-homes',payload);assert(result.ok,result.message);assert.equal(before-bank.biomass,400);assert.equal(s.lineage.jobs.find(j=>j.kind==='habitat').progress,0);assert.equal(s.sites.find(t=>t.id===payload.siteId).population,people);exact(s);
 const hidden=structuredClone(s);hidden.sites.find(t=>t.id==='rendezvous').discovered=false;assert(!(getView(hidden,{includePlanning:false}).migrationCampaign.hostOffers||[]).some(o=>o.siteId==='rendezvous'));
});

test('rendered domain petition pays its native district without moving gateway residents',async()=>{
 const {domainUnificationPanel}=await import('../src/domain-unification-ui.js');const {state:s}=loadCampaignCheckpoint('interlocking-domain-authored');exact(s);const v=getView(s,{includePlanning:false}),payload=renderedEnabled(domainUnificationPanel(s,v,helpers),'domain-unification-petition',p=>p.count===1000),d=s.planetaryScale.districts.find(d=>d.id===payload.districtId),before=d.biomass,census=s.sites.map(t=>t.population);
 const result=act(s,'domain-unification-petition',payload);assert(result.ok,result.message);assert.equal(before-d.biomass,300);assert.deepEqual(s.sites.map(t=>t.population),census);assert.equal(s.domainUnification.decisions.length,0);assert.equal(s.domainUnification.jobs[0].kind,'petition');exact(s);
 const hidden=structuredClone(s);hidden.sites.find(t=>t.id===d.sourceSiteId).discovered=false;assert.equal(getView(hidden,{includePlanning:false}).domainUnification.domains.length,0);
});

test('rendered scalable feeding pays exact native local work without early consumption',()=>{
 const {state:s}=loadCampaignCheckpoint('interlocking-feeding-earned');exact(s);
 const v=getView(s,{includePlanning:false}),payload=renderedEnabled(hungerUnificationPanel(s,v,helpers),'life-incorporation-feed-series',p=>p.siteId==='coast'&&p.count===1),source=s.sites.find(t=>t.id===payload.siteId),before={population:source.population,biomass:source.biomass};
 const result=act(s,'life-incorporation-feed-series',payload);assert(result.ok,result.message);assert.equal(before.biomass-source.biomass,62);assert.equal(source.population,before.population);
 const r=s.hungerIncorporation.feedSeries[0];assert.equal(r.work.processingMode,'local');assert.equal(r.work.duration,60.25);assert.equal(r.consumed,0);assert.equal(r.work.count,1);exact(s);
 const hidden=structuredClone(s);hidden.sites.find(t=>t.id==='coast').discovered=false;const masked=getView(hidden,{includePlanning:false}).hungerIncorporation;assert(!masked.feedSeries.some(r=>r.siteId==='coast'));assert(!masked.jobs.some(j=>j.seriesId===r.id));
});
