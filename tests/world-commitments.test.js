import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, getView, restoreGame } from '../src/engine.js';
import { createAccessAgreement, bindConstructionConsent, constructionConsentReason, governanceTick } from '../src/governance.js';
import { civicCommitmentsTick, civicPledge, payCivicShare } from '../src/civic-commitments.js';
import { institutionsTick } from '../src/institutions.js';
import { addGroup, launchOperation, forcesTick } from '../src/forces.js';
const at = (s,id) => s.sites.find(x=>x.id===id);
function ready() { const s=createGame();s.campaign.act=4;at(s,'hollow').biomass=5000;const x=at(s,'orbital');Object.assign(x,{owned:true,discovered:true,biomass:1000});s.campaign.factions.directorate.relation=60;createAccessAgreement(s,'directorate');return s; }
test('a funded named construction outlives calendar expiry but actual consent breaches and scope changes suspend it',()=>{
  const s=ready();assert.equal(act(s,'land-permission',{siteId:'orbital',purpose:'infrastructure'}).ok,true);
  const p={kind:'megaproject',target:'orbital_nursery',siteId:'orbital'};bindConstructionConsent(s,p);
  const a=s.governance.agreements.find(a=>a.kind==='land-permission');s.elapsed=601;governanceTick(s,{siteRates:{orbital:{service:1}}},601);
  assert.equal(a.status,'completed');assert.equal(constructionConsentReason(s,p),'');
  assert.match(getView(s).governance.permissions.find(x=>x.purpose==='infrastructure').disabledReason,/local authority|local institution|participating|Choose|Discover|no participating/i);
  const old=p.target;p.target='crown_array';assert.match(constructionConsentReason(s,p),/materially changed/);p.target=old;
  s.campaign.factions.directorate.treaty=false;assert.match(constructionConsentReason(s,p),/breached/);
  s.campaign.factions.directorate.treaty=true;a.status='terminated';assert.match(constructionConsentReason(s,p),/withdrawn/);
});
test('a civic pledge isolates partial funds, fills from real income, pays its exact shared work once, and survives saves',()=>{
  const s=ready(),x=at(s,'orbital'),bank=s.campaign.factions.directorate;bank.biomass=35;s.selectedSite=x.id;
  assert.equal(act(s,'joint-pledge',{id:'joint-grid',siteId:x.id}).ok,true);const pledge=civicPledge(s,'directorate','joint',x.id,'joint-grid');
  assert.equal(pledge.held,35);assert.equal(bank.biomass,0);const before=structuredClone(s);assert.equal(act(s,'joint-pledge',{id:'joint-grid',siteId:x.id}).ok,false);assert.deepEqual(s,before);
  institutionsTick(s,{},30,{});assert.equal(pledge.held,35);assert.equal(bank.biomass,0);
  bank.biomass+=100;bank.earned+=100;civicCommitmentsTick(s);assert.equal(pledge.held,120);assert.equal(bank.biomass,15);
  assert.equal(act(s,'joint-project',{id:'joint-grid',siteId:x.id}).ok,true);assert.equal(pledge.status,'committed');assert.equal(pledge.held,0);assert.equal(bank.biomass,15);assert.equal(bank.spent,120);
  assert.deepEqual(restoreGame(structuredClone(s)),s);
  assert.equal(payCivicShare(s,'directorate','joint',x.id,'joint-grid',120),false);
});
test('releasing an unused pledge returns only its escrow, without recording earnings or a refund twice',()=>{
  const s=ready();s.campaign.factions.directorate.biomass=150;assert.equal(act(s,'joint-pledge',{id:'watershed',siteId:'orbital'}).ok,true);
  const p=s.civicCommitments.pledges[0];assert.equal(s.campaign.factions.directorate.biomass,50);assert.equal(act(s,'civic-pledge-release',{id:p.id}).ok,true);assert.equal(s.campaign.factions.directorate.biomass,150);assert.equal(act(s,'civic-pledge-release',{id:p.id}).ok,false);
  const raw=structuredClone(s);raw.civicCommitments.pledges[0].held=1;assert.throws(()=>restoreGame(raw));
});
test('institutional defense retains its identity beyond a timed assignment and pays more only under threat',()=>{
  const s=ready(),bank=s.campaign.factions.directorate;bank.biomass=1000;const site=at(s,'plateau');site.discovered=true;
  const g=addGroup(s,{actorId:'directorate',formId:'warden',capital:[70],siteId:site.id,readiness:1});
  assert.equal(launchOperation(s,{actorId:'directorate',kind:'defend',sourceId:site.id,siteId:site.id,groupIds:[g.id],support:70,withdrawAt:.4},{}).ok,true);
  const o=s.forces.operations[0],id=o.id;for(let n=0;n<40;n++){s.elapsed+=10;forcesTick(s,{},10,{militaryStrategy:()=>null,motherHasSupport:()=>false});}
  assert.equal(o.status,'holding');assert.equal(o.id,id);assert.equal(s.forces.operations.length,1);assert.ok(o.support>0);assert.match(o.reason,/peacetime/);assert.ok(bank.spent<100);
  const quiet=o.support;const hostile={...o,id:'o999',actorId:'player',kind:'secure',status:'moving',groupIds:[]};s.forces.operations.push(hostile);forcesTick(s,{},1,{militaryStrategy:()=>null,motherHasSupport:()=>false});assert.ok(quiet-o.support>.03);assert.match(o.reason,/located threat/);
});

test('a standing civic defense does not turn itself into a new offensive assignment',()=>{
 const s=ready(),site=at(s,'metropolis');site.discovered=true;const bank=s.campaign.factions.cities;bank.biomass=1000;const g=addGroup(s,{actorId:'cities',formId:'warden',capital:[70],siteId:site.id,readiness:1});assert.equal(launchOperation(s,{actorId:'cities',kind:'defend',sourceId:site.id,siteId:site.id,groupIds:[g.id],support:50,withdrawAt:.75},{}).ok,true);const o=s.forces.operations[0];s.elapsed+=30;forcesTick(s,{},30,{militaryStrategy:()=>({kind:'secure',sourceId:'metropolis',targetId:'granary',formId:'warden',desiredGroups:1,support:50,withdrawAt:.75}),motherHasSupport:()=>false});assert.equal(o.status,'holding');assert.equal(s.forces.operations.length,1);
});
test('a newly approved replacement permit rebinds the same paid ark construction after withdrawal without recharging its capital',()=>{
  const s=ready();s.discoveries.push('mobility','closed_ecology','mobile_body','heavy_frame','vacuum');
  // Use the shared paid-start boundary with a named record; production and ownership
  // remain those of an already reserved construction, not a second build action.
  assert.equal(act(s,'land-permission',{siteId:'orbital',purpose:'ark'}).ok,true);
  const p={id:'p1',kind:'build',target:'ark',name:'Living ark',cost:1200,duration:420,progress:23,siteId:'orbital',attention:1,energy:2,blockedReason:''};
  s.projects.push(p);s.serial=1;bindConstructionConsent(s,p);const old=p.landConsent.agreementId;
  assert.equal(act(s,'agreement-terminate',{id:old}).ok,true);assert.match(constructionConsentReason(s,p),/approve/);
  const capital=p.cost,progress=p.progress,payer=at(s,'hollow').biomass,spent=s.stats.spent;
  assert.equal(act(s,'land-permission',{siteId:'orbital',purpose:'ark'}).ok,true);
  assert.notEqual(p.landConsent.agreementId,old);assert.equal(constructionConsentReason(s,p),'');assert.equal(p.progress,progress);assert.equal(p.cost,capital);assert.equal(s.projects[0],p);assert.equal(at(s,'hollow').biomass,payer-100);assert.equal(s.stats.spent,spent+100);
});
