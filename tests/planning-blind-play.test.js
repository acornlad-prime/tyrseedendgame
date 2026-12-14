import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,getView,act} from '../src/engine.js';
import {planningGoalState,planningPanel,transactionMarkup,planningText} from '../src/planning-ui.js';
import {campaignCommandPanel} from '../src/campaign-command-ui.js';
import {anatomy} from './helpers/mobility-fixture.js';

// Authored UI/unit boundary, not an earned campaign or modified user checkpoint.
function prepared(){
 const s=createGame('hollow',{initializeMicrobial:false});
 s.hungerSovereignty.strategy='conversion';s.sites[0].biomass=2000;
 anatomy(s,'hollow',{feeder:1,collector:3,senses:1,cortex:2});
 return s;
}
const plan=(v,key)=>v.planning.plans.find(p=>p.key===key);
test('fulfilled organ goal does not report the next-copy shortage as missing work',()=>{
 const s=prepared();s.sites[0].biomass=0;const v=getView(s),p=plan(v,'build:senses');
 assert.equal(p.complete,true);assert(p.requirements.some(r=>r.id==='material'&&!r.met));
 assert.equal(planningGoalState(s,v,p).status,'Goal fulfilled');
 const html=planningPanel(s,v,p.key);assert.match(html,/Goal fulfilled/);assert.match(html,/Optional: cost of another copy/);assert.doesNotMatch(html,/<h3>What you still need<\/h3>/);
 const beforeRepeat=html.split('planning-repeat-purchase')[0];assert.doesNotMatch(beforeRepeat,/requirement still needed|requirements still needed/);
});
test('paid organ goal identifies original cost and work without a second purchase requirement',()=>{
 const s=prepared();s.discoveries.push('rooting');const q=plan(getView(s),'build:heart');assert.equal(act(s,'build',{id:'heart'}).ok,true);
 const v=getView(s),p=plan(v,'build:heart'),status=planningGoalState(s,v,p);
 assert.equal(status.kind,'working');assert.equal(status.project.cost,q.cost);
 const html=planningPanel(s,v,p.key);assert.match(html,/Already committed:/);assert.match(html,/No second payment is needed/);assert.doesNotMatch(html,/<h3>What you still need<\/h3>/);
});
test('completed one-time transition routes to main Operations and never offers a repeat quote',()=>{
 const s=prepared();s.campaign.act=3;s.campaign.path='exodus';const v=getView(s),p=plan(v,'resolve:exodus');
 assert.deepEqual(p.navigation,{tab:'operations',siteId:'hollow',key:'resolve:exodus',section:'campaign-command'});
 assert.equal(planningGoalState(s,v,p).kind,'complete');
 const html=planningPanel(s,v,p.key);assert.match(html,/Goal fulfilled/);assert.doesNotMatch(html,/planning-repeat-purchase|What you still need/);
});
test('campaign research uses the native selected method price, work time, payer and actual payment',()=>{
 for(const id of ['defense','mobility','alien_digest']){
  const s=prepared();s.campaign.act=id==='alien_digest'?3:2;
  s.discoveries=id==='mobility'?['rooting','defense','language','sovereignty']:id==='alien_digest'?['rooting','defense','language','sovereignty','mobility','canopy','cartography','delegation','continental','planetary_metabolism','modular_bodies']:['rooting'];
  const v=getView(s),a=v.devouringCampaign.actions.find(a=>a.action==='research'&&a.payload.id===id),d=v.discoveries.find(d=>d.id===id);
  assert(a,`offered ${id}`);assert.equal(a.cost,d.cost);assert.equal(a.duration,d.duration);assert.equal(a.sourceId,'hollow');assert.equal(a.sourceName,s.sites[0].name);assert.equal(a.payload.routeId,d.routeId);
  if(!a.disabledReason){const before=s.sites[0].biomass;const result=act(s,'research',a.payload);assert.equal(result.ok,true,result.message);assert.equal(before-s.sites[0].biomass,a.cost);assert.equal(s.projects.at(-1).duration,a.duration);}
 }
});
test('campaign exploration names its real target before the immediate command',()=>{
 const s=prepared(),v=getView(s);const offered=v.devouringCampaign.actions.filter(a=>a.action==='explore');assert(offered.length);
 for(const a of offered)assert(a.label.includes(s.sites.find(t=>t.id===a.payload.siteId).name));
});
test('exporting payer account explains a competing reserve policy and links the correct body',()=>{
 const html=transactionMarkup({kind:'research',cost:126,sourceId:'hollow',sourceName:'Collins',sourceAccount:{storedKg:120,exportReserveKg:120,exportRate:.8},requirements:[]});
 assert.match(html,/Automatic exports currently send/);assert.match(html,/Keep food reserve/);assert.match(html,/data-inspect-site="hollow"/);
});
test('saving command scope is labelled as an immediate state change, not a review',()=>{
 const html=campaignCommandPanel({sites:[]},{campaignTheaters:{visible:true,theaters:[],commandForms:[{id:'scope',label:'Scope',action:'campaign-theater-add-front',payload:{name:'Bounded scope'},fields:[{name:'name',label:'Name',type:'text'}]}]}});
 assert.match(html,/Save command scope/);assert.match(html,/saves the named command scope immediately/);assert.doesNotMatch(html,/Review exact native command/);
});

test("planning prose uses catalog names while preserving unknown identifiers",()=>{assert.equal(planningText("closed_ecologies / ark_design / void_adaptation"),"A small world, kept alive / Room for what you carry / Life without a surrounding world");assert.equal(planningText("unknown_future_id"),"unknown_future_id");});

test('root and exploration campaign offers identify the primary payer independently of supporting body',()=>{
 const s=prepared();s.discoveries.push('rooting');s.sites.find(t=>t.id==='marsh').discovered=true;
 const a=getView(s).devouringCampaign.actions.filter(a=>['colonize','explore'].includes(a.action));assert(a.some(a=>a.action==='colonize'));
 for(const offer of a){assert.equal(offer.sourceId,'hollow');assert.equal(offer.sourceName,s.sites[0].name);}
});
test('wandering-body prerequisite names the actual scenario relay',()=>{
 const s=prepared();s.campaign.act=2;s.sites.find(t=>t.id==='ridge').name='King George Island relay';
 const p=plan(getView(s),'resolve:exodus');assert(p);assert(p.requirements.some(r=>r.label.includes('King George Island relay')));assert(!p.requirements.some(r=>r.label.includes('listening ridge')));
});
test('available Farwalker is an optional repeat purchase rather than campaign next-step loop',async()=>{
 const {paidGroup}=await import('./helpers/force-fixtures.js');const s=prepared();paidGroup(s,'scout','hollow');
 const v=getView(s),a=v.devouringCampaign.actions.find(a=>a.action==='creature'&&a.payload.id==='scout');assert(a.optionalRepeat);
 const html=campaignCommandPanel(s,v);assert.doesNotMatch(html.match(/class="campaign-next-action"[\s\S]*?<\/section>/)?.[0]||'',/Grow a Farwalker/);
});

test('completed planetary research points to actual body requirements rather than another research payment',()=>{
 const s=prepared();s.campaign.act=4;s.discoveries.push('planetary_metabolism');
 const v=getView(s),p=plan(v,'research:planetary_metabolism');assert(p.complete);
 const before=structuredClone(s),html=planningPanel(s,v,p.key);
 assert.match(html,/research prerequisite is complete/);
 assert.match(html,/required learned genetic patterns/);
 assert.match(html,/data-tab="operations" data-section="planetary-invasion"/);
 assert.doesNotMatch(html,/planning-repeat-purchase|What you still need/);
 assert.deepEqual(s,before);
 assert.deepEqual(p.dependencies,['research:continental','research:alien_digest','research:cultivated_ecology']);
});
