import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {createHungerDomains,hungerDomainsPrerequisites,hungerDomainsQuote,hungerDomainsView} from '../src/hunger-domains.js';
import {hungerDomainsPanel} from '../src/hunger-domains-ui.js';
import {anatomy} from './helpers/mobility-fixture.js';
import {addGroup} from '../src/forces.js';
const setup=()=>{const s=createGame('hollow',{initializeMicrobial:false});s.campaign.act=4;s.event=null;s.selectedSite='ridge';const t=s.sites.find(t=>t.id==='ridge');Object.assign(t,{owned:true,discovered:true,health:1,biomass:10000});s.hungerDomains=createHungerDomains(s);return {s,t,p:{domainId:'antarctica',mode:'harvest',siteId:'ridge',groupIds:[],areaKm2:.001}};};
const api={frontierSpaceReason:()=>''};
const check=(r,id)=>r.find(r=>r.id===id);
test('continental preflight exposes simultaneous research, same-gateway passage, groups and local funding',()=>{
 const {s,t,p}=setup(),before=JSON.stringify(s),r=hungerDomainsPrerequisites(s,p,api);
 for(const id of ['research','passage','groups','strength','funding','space'])assert(check(r,id),id);
 assert.equal(check(r,'research').met,false);assert.equal(check(r,'passage').met,false);assert.equal(check(r,'groups').met,false);
 assert.match(check(r,'research').label,/The circulation of a living world/);assert.match(check(r,'passage').label,/same gateway/);assert.match(check(r,'groups').label,/35% readiness/);
 assert.match(check(r,'funding').label,/Keep food setting/);assert.equal(JSON.stringify(s),before);
 assert.match(hungerDomainsQuote(s,p,api).message,/The circulation of a living world/);
});
test('a lung at a different body cannot be described as fulfilling the gateway passage',()=>{
 const {s,p}=setup();s.discoveries.push('planetary_metabolism');anatomy(s,'ridge',{worldroot:1});s.lifeWorld.assets.push({id:'authored-lung',siteId:'marsh',kind:'osmotic_lung',status:'active'});
 assert.equal(check(hungerDomainsPrerequisites(s,p,api),'passage').met,false);
 s.lifeWorld.assets[0].siteId='ridge';assert.equal(check(hungerDomainsPrerequisites(s,p,api),'passage').met,true);
 s.lifeWorld.assets[0].status='suspended';assert.equal(check(hungerDomainsPrerequisites(s,p,api),'passage').met,false);
});
test('ready-group requirement is separate from exact cumulative strength and reserve floor',()=>{
 const {s,t,p}=setup();const g=addGroup(s,{formId:'warden',siteId:t.id,capital:[40],biomass:3});p.groupIds=[g.id];
 let r=hungerDomainsPrerequisites(s,p,api);assert.equal(check(r,'groups').met,true);assert.match(check(r,'strength').label,/selected military strength.*required/);
 const lower=check(r,'funding').label;t.reserve=6000;r=hungerDomainsPrerequisites(s,p,api);assert.notEqual(check(r,'funding').label,lower);assert.match(check(r,'funding').label,/6,000 kg kept/);
 p.groupIds=[g.id,g.id];assert.equal(check(hungerDomainsPrerequisites(s,p,api),'groups').met,false);
});
test('domain UI exposes full prerequisites without a payment and links real supporting screens',()=>{
 const {s}=setup(),v={hungerDomains:hungerDomainsView(s,api)},html=hungerDomainsPanel(s,v);
 assert.match(html,/id="continental-fronts"/);assert.match(html,/All known prerequisites/);assert.match(html,/data-plan-key="research:planetary_metabolism"/);assert.match(html,/data-section="marine-transport"/);assert.match(html,/survival floor including this body/);
});
