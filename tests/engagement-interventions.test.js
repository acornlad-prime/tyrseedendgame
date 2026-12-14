import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,getView} from '../src/engine.js';
import {planetaryEngagementAction as action,planetaryEngagementTick as tick,planetaryEngagementView as view} from '../src/planetary-engagement.js';
import {planetaryScaleRegions} from '../src/planetary-scale.js';
import {planetaryCivilizationQuote,planetaryCivilizationAction} from '../src/civilization-scale.js';
import {campaignFrontiersView} from '../src/campaign-frontiers.js';
import {engagementPanel,engagementAction} from '../src/engagement-ui.js';
function fixture(){
 const s=createGame('hollow',{initializeMicrobial:false});s.campaign.act=4;s.event=null;s.campaign.policies.feed='mixed';
 const home=s.sites.find(t=>t.id==='hollow');home.biomass=1000;home.organs.cortex=2;s.organs.cortex=2;
 const g=s.sites.find(t=>t.id==='granary');g.discovered=true;g.population=1000;
 const api={planetaryScaleRegions,attention:()=>20,usedAttention:()=>1,authorityReason:()=>'',note:()=>{},frontierSpaceReason:()=>'',projectReason:(s,c,t)=>t.biomass<c?'Insufficient native reserve.':''};
 api.planetaryCivilizationQuote=(s,a,p)=>planetaryCivilizationQuote(s,a,p,api);api.planetaryCivilizationAction=(s,a,p)=>planetaryCivilizationAction(s,a,p,api);
 assert.equal(action(s,'life-engagement-start',{regionId:'site:granary',sourceSiteId:'hollow',kind:'cooperation'},api).ok,true);
 s.elapsed+=20;tick(s,20,api);const o=s.planetaryEngagement.operations[0];assert.equal(action(s,'life-engagement-choose',{id:o.id,choice:'pilot'},api).ok,true);assert.equal(action(s,'life-engagement-choose',{id:o.id,choice:'supply'},api).ok,true);
 return {s,home,o,api};
}
test('an offered native intervention spends actual local capital and creates real unfinished work',()=>{
 const {s,home,o}=fixture(),beforePeople=s.sites.map(t=>t.population),before=home.biomass;
 const v=getView(s,{includePlanning:false}),offers=v.engagement.operations.find(x=>x.id===o.id).interventions.choices;
 const c=offers.find(c=>c.ok&&c.payload.id==='first_rooms');assert.ok(c,JSON.stringify(offers));assert.equal(c.payload.choiceId,'working_threshold');
 assert.match(c.costLabel,/30 local biomass; 35 seconds/);assert.match(c.obligation,/0.025 biomass\/s/);
 assert.equal(act(s,c.action,c.payload).ok,true);assert.equal(home.biomass,before-30);assert.equal(s.campaignFrontiers.jobs.length,1);
 assert.equal(s.campaignFrontiers.jobs[0].status,'building');assert.equal(s.campaignFrontiers.jobs[0].progress,0);assert.equal(o.status,'implementation');
 assert.deepEqual(s.sites.map(t=>t.population),beforePeople);assert.equal(act(s,c.action,c.payload).ok,false);
 const next=getView(s,{includePlanning:false}).engagement.operations.find(x=>x.id===o.id).interventions;
 assert.ok(!next.choices.some(c=>c.payload.id==='first_rooms'));
});
test('native permission and affordability failures stay visible and are rechecked at dispatch',()=>{
 const {s,home,o,api}=fixture();home.biomass=0;
 const c=view(s,api).operations.find(x=>x.id===o.id).interventions.choices.find(c=>c.payload.id==='first_rooms');
 assert.equal(c.ok,false);assert.match(c.reason,/30 biomass/);assert.match(engagementAction(c),/disabled aria-disabled/);
 assert.equal(act(s,c.action,c.payload).ok,false);assert.equal(s.campaignFrontiers.jobs.length,0);
 home.biomass=1000;api.authorityReason=()=> 'An independent mind controls this body.';
 const denied=view(s,api).operations.find(x=>x.id===o.id).interventions.choices.find(c=>c.payload.id==='first_rooms');assert.equal(denied.ok,false);assert.match(denied.reason,/independent mind/);
});
test('context stays local, avoids unrelated quotes and never competes with pending decisions',()=>{
 const {s,o,api}=fixture();s.sites.find(t=>t.id==='marsh').discovered=true;
 const local=campaignFrontiersView(s,api,{}, {siteIds:new Set(['hollow'])});assert.deepEqual(local.regions.map(r=>r.siteId),['hollow']);
 const current=view(s,api).operations.find(x=>x.id===o.id).interventions;assert.ok(current.choices.every(c=>['first_rooms','nine_river_seasons'].includes(c.payload.id)));
 o.status='review';assert.equal(view(s,api).operations.find(x=>x.id===o.id).interventions,null);
});
test('intervention rendering preserves exact native payload and shows paid ongoing obligations',()=>{
 const {s,api}=fixture(),v={engagement:view(s,api)},before=structuredClone(v),html=engagementPanel({},v);
 assert.match(html,/Ways to advance this undertaking/);assert.match(html,/data-action="life-frontier-commit"/);assert.match(html,/&quot;choiceId&quot;:&quot;working_threshold&quot;/);
 assert.match(html,/does not itself satisfy the regional population target/);assert.match(html,/Continuing cost:/);assert.deepEqual(v,before);
 assert.equal(engagementAction({...v.engagement.operations[0].interventions.choices[0],action:'finale'}),'');
});
