import test from 'node:test';
import assert from 'node:assert/strict';
import {hiddenBodiesAction as act,hiddenBodiesQuote as quote,tickHiddenBodies,restoreHiddenBodies,hiddenBodiesHeldMaterial,consumeHiddenAccess,compactHiddenBodies} from '../src/hidden-bodies.js';
import {communityHuntCapture,communityHuntProcessReason,communityHuntReleaseReason,communityHuntBodyLost,restoreCommunityHuntLedger} from '../src/community-hunt-ledger.js';
import {createLifeAccount} from '../src/life-account.js';
import {hiddenBodyNativeJobQuote,finishHiddenBodyNativeJob} from '../src/hidden-body-operations.js';
// Authored native-owner scenarios; people are actually debited by community custody.
function fixture(){
 const s={elapsed:0,stats:{spent:0},flags:{},campaign:{act:1,factions:{}},actors:{cities:{supplies:0}},sites:[{id:'x',name:'Held body',owner:null,owned:true,discovered:true,health:1,population:0,biomass:10000,organs:{feeder:2},neighbors:['y']},{id:'y',name:'Human station',owner:'cities',owned:false,discovered:true,health:1,population:100,industry:1,biomass:0,organs:{},neighbors:['x']}],communityHunting:{cases:[]},forces:{groups:[]}};
 s.lifeAccount=createLifeAccount(s);capture(s);return s;
}
function capture(s){const c={id:'community-hunt-'+(s.communityHunting.cases.length+1),external:false,communityId:'y',bodySiteId:'x',count:1,outcome:null,missing:0,evidence:{witness:0}};s.communityHunting.cases.push(c);assert.equal(communityHuntCapture(s,{caseId:c.id,communityId:'y',bodySiteId:'x',count:1}).ok,true);c.outcome='captured';return c.id;}
const api={supportFactor:()=>1,jobQuote:hiddenBodyNativeJobQuote,finishJob:finishHiddenBodyNativeJob,emergeGroup(s,p){const groupId='g'+(s.forces.groups.length+1);s.forces.groups.push({id:groupId,formId:'hidden_composite',hiddenSourceId:p.hiddenId,capital:[p.capitalKg],biomass:p.reserveKg,adaptation:null});return {ok:true,groupId};}};
function tick(s,n,a=api){for(let i=0;i<n*4;i++){s.elapsed+=.25;tickHiddenBodies(s,.25,a);}}
function start(s,mode='impersonator',caseId=s.communityHunting.cases.at(-1).id){const r=act(s,'hidden-establish',{caseId,mode,reserveKg:100},api);assert.equal(r.ok,true,r.reason);return s.hiddenBodies.bodies.at(-1);}
function exact(s){assert.deepEqual(restoreHiddenBodies(s.hiddenBodies,s),s.hiddenBodies);assert.deepEqual(restoreCommunityHuntLedger(s.communityHuntLedger,s),s.communityHuntLedger);}
function command(s,action,p){const r=act(s,action,p,api);assert.equal(r.ok,true,r.reason);return r;}
test('paid custody is exclusive, repeated aborted implantation roundtrips',()=>{
 const s=fixture(),before=s.sites[0].biomass,b=start(s);assert.equal(before-s.sites[0].biomass,104);assert.equal(s.sites[1].population,99);assert.match(communityHuntProcessReason(s,b.caseId),/reserved/);assert.match(communityHuntReleaseReason(s,b.caseId),/reserved/);exact(s);command(s,'hidden-abandon',{id:b.id});start(s);exact(s);
});
test('movement interruption and starvation clean all transient work',()=>{
 const s=fixture(),b=start(s);tick(s,20);command(s,'hidden-move',{id:b.id,targetId:'y'});s.sites[1].ruined=true;tick(s,35);assert.equal(b.route.progress,0);exact(s);tick(s,3300);assert.equal(b.status,'purged');assert.equal(b.route,null);exact(s);
});
test('paid local recon is carried then returned, sabotage spends finite industry, access once',()=>{
 const s=fixture(),b=start(s);tick(s,120);command(s,'hidden-move',{id:b.id,targetId:'y'});tick(s,30);command(s,'hidden-job',{id:b.id,kind:'recon'});tick(s,25);assert.equal(b.receipts[0].receivedAt,null);exact(s);command(s,'hidden-job',{id:b.id,kind:'sabotage'});tick(s,40);assert.equal(s.sites[1].industry,.875);command(s,'hidden-job',{id:b.id,kind:'access'});tick(s,30);assert.equal(consumeHiddenAccess(s,b.id,'ordinary','x','y').ok,true);assert.equal(consumeHiddenAccess(s,b.id,'other','x','y').ok,false);command(s,'hidden-move',{id:b.id,targetId:'x'});tick(s,30);assert.ok(b.receipts[0].receivedAt>0);exact(s);
});
test('destructive emergence accounts host once, supports native splits and rejects duplicate capital',()=>{
 const s=fixture(),b=start(s);tick(s,120);command(s,'hidden-emerge',{id:b.id});assert.equal(s.lifeAccount.receipts.length,1);assert.equal(b.rawRemainingKg,45);exact(s);tick(s,30);assert.equal(b.status,'emerged');assert.ok(Math.abs(s.forces.groups[0].capital[0]-41.25)<1e-7);assert.ok(Math.abs(b.wasteKg-15.75)<1e-7);assert.equal(hiddenBodiesHeldMaterial(s),0);exact(s);const g=s.forces.groups[0];g.capital=[20];s.forces.groups.push({...structuredClone(g),id:'split',capital:[21.25]});exact(s);s.forces.groups[1].capital=[22];assert.throws(()=>restoreHiddenBodies(s.hiddenBodies,s));
});
test('destruction during conversion preserves death without immortal or duplicated anatomy',()=>{
 const s=fixture(),b=start(s);tick(s,20);command(s,'hidden-emerge',{id:b.id});tick(s,10);s.sites[0].ruined=true;tick(s,1);assert.equal(b.status,'destroyed');assert.equal(s.forces.groups.length,0);assert.equal(s.lifeAccount.receipts.length,1);exact(s);
});
test('human inspection is locally funded and does not travel with hosts',()=>{
 const s=fixture(),b=start(s);tick(s,120);command(s,'hidden-move',{id:b.id,targetId:'y'});tick(s,30);s.actors.cities.supplies=100;b.evidence=1;tick(s,1);assert.equal(s.actors.cities.supplies,92);assert.equal(b.inspection.siteId,'y');command(s,'hidden-move',{id:b.id,targetId:'x'});assert.equal(b.inspection,null);tick(s,30);exact(s);
});
test('funded inspection rescues same people while source-body destruction cannot duplicate them',()=>{
 const s=fixture(),b=start(s);tick(s,120);command(s,'hidden-move',{id:b.id,targetId:'y'});tick(s,30);s.sites[0].ruined=true;communityHuntBodyLost(s,'x');assert.equal(b.hostFate,'alive');s.actors.cities.supplies=100;b.evidence=1;tick(s,56);assert.equal(b.status,'purged');assert.equal(s.sites[1].population,100);exact(s);
});
test('impossible maturity and fabricated unpaid or untyped reports rejected',()=>{
 const s=fixture(),b=start(s),fake=structuredClone(s.hiddenBodies);Object.assign(fake.bodies[0],{status:'concealed',implantSeconds:20,developmentWork:100,parasiteKg:12,foodKg:92});assert.throws(()=>restoreHiddenBodies(fake,s));b.receipts.push({kind:'recon',targetId:'y',at:0,expiresAt:300,receivedAt:0,consumedAt:null,details:{secrets:'all'}});assert.throws(()=>restoreHiddenBodies(s.hiddenBodies,s));
});
test('resupply requires current source authority, physical repair consumes paid food',()=>{
 const s=fixture(),b=start(s);tick(s,120);const blocked={...api,establishReason:()=> 'Entrusted to another mind'};assert.equal(quote(s,'hidden-supply',{id:b.id,amountKg:1},blocked).ok,false);const before=b.foodKg;b.parasiteKg-=1;b.lostKg+=1;tick(s,13);assert.ok(b.parasiteKg>11.99);assert.ok(b.foodKg<before-1);exact(s);
});
test('bounded abandoned history preserves custody and physical totals',()=>{
 const s=fixture();for(let i=0;i<70;i++){const b=start(s);command(s,'hidden-abandon',{id:b.id});}compactHiddenBodies(s);assert.equal(s.hiddenBodies.bodies.length,64);assert.equal(s.hiddenBodies.archive.count,6);exact(s);
});

test('interrupted route can retreat the actual distance without arrival or teleport',()=>{
 const s=fixture(),b=start(s);tick(s,20);command(s,'hidden-move',{id:b.id,targetId:'y'});tick(s,10);s.sites[1].ruined=true;tick(s,5);assert.equal(b.route.progress,10);command(s,'hidden-return',{id:b.id});assert.equal(b.route.duration,10);tick(s,9);assert.ok(b.route);exact(s);tick(s,1);assert.equal(b.route,null);assert.equal(b.locationSiteId,'x');exact(s);
});
test('rooted colony is a separately paid local cell and cannot transport after work',()=>{
 const s=fixture(),b=start(s,'colony');tick(s,140);command(s,'hidden-move',{id:b.id,targetId:'y'});tick(s,30);command(s,'hidden-job',{id:b.id,kind:'recon'});tick(s,25);assert.equal(b.rooted,true);assert.equal(quote(s,'hidden-move',{id:b.id,targetId:'x'},api).ok,false);assert.equal(b.receipts[0].receivedAt,null);exact(s);
});
test('injured paused work and failed composite admission remain legal without immortality',()=>{
 const s=fixture(),b=start(s);tick(s,120);command(s,'hidden-hold',{id:b.id});while(b.foodKg>6.2)tick(s,.25);command(s,'hidden-job',{id:b.id,kind:'prepare'});tick(s,10);assert.equal(b.status,'working');assert.ok(b.parasiteKg<12);exact(s);command(s,'hidden-emerge',{id:b.id});const blocked={...api,emergeGroup:()=>({ok:false,reason:'Native group capacity full'})};tick(s,2000,blocked);assert.equal(b.status,'destroyed');exact(s);
});

test('own recon follows surviving composite home but never broadcasts from a dead or travelling carrier',()=>{
 const s=fixture(),b=start(s);tick(s,120);command(s,'hidden-move',{id:b.id,targetId:'y'});tick(s,30);command(s,'hidden-job',{id:b.id,kind:'recon'});tick(s,25);const r=b.receipts[0],stamp=r.at,expiry=r.expiresAt;assert.equal(r.receivedAt,null);command(s,'hidden-emerge',{id:b.id});tick(s,30);const g=s.forces.groups[0];g.actorId='player';g.location={kind:'site',siteId:'y'};tick(s,1);assert.equal(r.receivedAt,null);
 const dead=structuredClone(s);dead.forces.groups=[];tick(dead,1);assert.equal(dead.hiddenBodies.bodies[0].receipts[0].receivedAt,null);
 g.location={kind:'travel',from:'y',to:'x'};tick(s,1);assert.equal(r.receivedAt,null);g.location={kind:'site',siteId:'x'};tick(s,1,{...api,supportFactor:()=>0});assert.equal(r.receivedAt,null);
 const beforeReceive=s.elapsed;tick(s,1,{...api,reportConnected:()=>true});assert.equal(r.receivedAt,beforeReceive+.25);assert.equal(r.delivery.siteId,'x');assert.equal(r.delivery.via,'returned');assert.equal(r.at,stamp);assert.equal(r.expiresAt,expiry);exact(s);const delivered=r.receivedAt;s.forces.groups=[];tick(s,1);assert.equal(r.receivedAt,delivered,'received historical fact survives later carrier death');exact(s);
});
