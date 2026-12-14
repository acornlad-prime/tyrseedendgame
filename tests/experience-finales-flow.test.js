/** Prepared late bodies isolate the nine authored sequences from the already
 * covered earned campaign. All new construction, gifts, voyages, defenses and
 * actual actor consent use public commands and the ordinary simulation. */
import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,step,getView,DISCOVERIES} from '../src/engine.js';
import {createExperienceFinales,experienceFinalesAction,experienceFinalesTick,experienceFinalesHandoff,restoreExperienceFinales,experienceFinalesProjectCompleted} from '../src/experience-finales.js';
import {createAccessAgreement} from '../src/governance.js';
import {restoreFleet} from '../src/fleet-save.js';
import {restoreMotherEconomy,motherCapability} from '../src/mother.js';
import {anatomy} from './helpers/mobility-fixture.js';
import {paidGroup} from './helpers/force-fixtures.js';
import {resolveSupplementalStory,useSupplementalStoryDriver} from './helpers/story-driver.js';
// These dedicated sequences retain pending endings; legacy route tests bypass them.
const restoreStoryPolicy=useSupplementalStoryDriver(s=>!!s.experienceFinales?.resolution?.pendingEnding&&!s.event&&!s.lifeStory?.pending);
after(()=>restoreStoryPolicy());
const at=(s,id)=>s.sites.find(t=>t.id===id);
const hooks={command:act,note(){},route:(s,a,b)=>a===b||at(s,a)?.neighbors.includes(b)?[a,b]:null};
function fresh(){const s=createGame();s.experienceFinales=createExperienceFinales(s);s.campaign.act=5;s.campaign.path='partnership';s.campaign.city.status='aided';s.actors.directorate.defeated=true;s.flags={encounter:true,echo:true,pactOffered:true};s.discoveries=DISCOVERIES.map(x=>x.id);s.late.mother.stage='demands';at(s,'hollow').biomass=50000;anatomy(s,'hollow',{cortex:6,solar:2});for(const a of Object.values(s.campaign.factions))a.cooldown=10000;return s;}
function body(s,id,owner=null){Object.assign(at(s,id),{owned:true,discovered:true,health:1,biomass:10000,owner,reserve:240});anatomy(s,id,{heart:1,nursery:1,collector:2,cortex:2,solar:1,feeder:2});return at(s,id);}
function ship(s,source){const v=s.fleet.vessels[0];Object.assign(v.body,{built:true,capital:2200,siteId:source,location:source,biomass:1500,launched:true});return v;}
function ordinary(s,action,p={}){const r=act(s,action,p);assert.equal(r.ok,true,`${action}: ${r.message}`);return r;}
function call(s,action,p={}){const integrated=s.version>=19;const r=integrated?act(s,action,p):experienceFinalesAction(s,action,p,hooks);assert.equal(r.ok,true,`${action} ${JSON.stringify(p)}: ${r.message}`);return r;}
function run(s,seconds){const integrated=s.version>=19;for(let t=0;t<seconds;t++){resolveSupplementalStory(s);if(s.event){const c=s.event.choices.find(x=>['listen','consider','continue'].includes(x.id))||s.event.choices[0];ordinary(s,'choice',{id:c.id});}if(s.experienceFinales.aftermath)break;const pending=s.projects.slice();s.paused=false;step(s,1);if(!integrated)for(const p of pending)if(p.progress>=p.duration&&!s.projects.includes(p))experienceFinalesProjectCompleted(s,p);if(!integrated)experienceFinalesTick(s,getView(s,{includePlanning:false}),1,hooks);}}
function earned(s,kind){const ending={kind:'inheritance',title:`Prepared earned ${kind}`,body:'Exact original conclusion, earned before this additional undertaking.'};s.ending=ending;s.late.outcome={resolution:kind,siteId:'pelagos',time:s.elapsed};assert.equal(experienceFinalesHandoff(s,{id:'p200'}),true);return {r:s.experienceFinales.resolution,ending};}
function native(s){assert.deepEqual(restoreExperienceFinales(structuredClone(s.experienceFinales),s),s.experienceFinales);}
function finishVisits(s,ending){const a=s.experienceFinales.aftermath;assert.ok(a);assert.equal(s.ending,null);assert.ok(a.siteIds.length>=2);call(s,'life-finale-visit',{siteId:a.siteIds[0]});call(s,'life-finale-visit',{siteId:a.siteIds[1]});call(s,'life-finale-personal',{choice:'listen'});call(s,'life-finale-end');assert.deepEqual(s.ending,ending);assert.equal(a.finished,true);native(s);}
function compact(s,kind){body(s,'pelagos');ship(s,'pelagos');s.selectedSite='pelagos';at(s,'rendezvous').discovered=true;ordinary(s,'mother-pay',{siteId:'pelagos'});if(kind==='join')ordinary(s,'mother-pay',{siteId:'pelagos'});ordinary(s,kind==='join'?'mother-compact':'mother-parley',{id:'join',kind:'provision',siteId:'pelagos'});run(s,125);assert.equal(s.lineage.compact?.status,'active');}

test('separate: assemble, carry, protect, land and sustain a real refuge before visiting its result',()=>{
 const s=fresh();body(s,'cinderbelt');body(s,'pelagos');ship(s,'cinderbelt');const g=paidGroup(s,'warden','cinderbelt',{biomass:80}),{r,ending}=earned(s,'separate');call(s,'life-finale-configure',{id:r.id,sourceId:'cinderbelt',targetId:'pelagos',vesselId:'vessel-1'});call(s,'life-finale-work',{id:r.id,step:'load'});call(s,'life-finale-work',{id:r.id,step:'embark',groupId:g.id});call(s,'life-finale-work',{id:r.id,step:'sail'});run(s,245);assert.equal(s.late.ark.location,'pelagos');for(let i=0;i<4;i++)call(s,'life-finale-work',{id:r.id,step:'unload'});call(s,'life-finale-work',{id:r.id,step:'disembark'});run(s,65);assert.equal(r.status,'completed',r.reason);assert.ok(r.delivered>=600);assert.equal(g.location.siteId,'pelagos');finishVisits(s,ending);
});

test('resist: actual new bulwark and funded defense consume time and material, then keep both homes',()=>{
 const s=fresh();body(s,'pelagos');body(s,'cinderbelt');const group=paidGroup(s,'colossus','pelagos',{count:3,biomass:80}),{r,ending}=earned(s,'resist'),before=s.stats.spent;call(s,'life-finale-configure',{id:r.id,sourceId:'pelagos',targetId:'cinderbelt'});call(s,'life-finale-work',{id:r.id,step:'wall'});call(s,'life-finale-work',{id:r.id,step:'defense',groupId:group.id});assert.equal(r.status,'active');run(s,250);assert.equal(r.status,'completed',r.reason);assert.ok(at(s,'pelagos').organs.bulwark>0);const op=s.forces.operations.find(o=>o.id===r.receipts.find(x=>x.step==='defense').refId);assert.equal(op.status,'won');assert.ok(s.stats.spent>before+320);finishVisits(s,ending);
});

test('join: freshly carried contribution reaches the actual consenting port and balances Mother’s ledgers',()=>{
 const s=fresh();compact(s,'join');const {r,ending}=earned(s,'join');call(s,'life-finale-configure',{id:r.id,sourceId:'pelagos',targetId:'rendezvous',vesselId:'vessel-1'});call(s,'life-finale-work',{id:r.id,step:'load'});call(s,'life-finale-work',{id:r.id,step:'sail'});run(s,245);assert.equal(s.late.ark.location,'rendezvous');const balance=s.late.mother.biomass,received=s.lineage.received,aboard=s.late.ark.biomass;call(s,'life-finale-work',{id:r.id,step:'handover'});assert.equal(s.late.mother.biomass,balance+300);assert.equal(s.lineage.received,received+300);assert.equal(s.late.ark.biomass,aboard-300);assert.equal(experienceFinalesAction(s,'life-finale-work',{id:r.id,step:'handover'},hooks).ok,false);assert.deepEqual(restoreMotherEconomy(structuredClone(s.lineage),s),s.lineage);const oldFleet=structuredClone(s.fleet);assert.deepEqual(restoreFleet(oldFleet,s),oldFleet);run(s,65);assert.equal(r.status,'completed',r.reason);finishVisits(s,ending);
});

test('bargain: new consenting civic work and a fresh contractual installment sustain the negotiated society',()=>{
 const s=fresh();body(s,'metropolis','cities');s.campaign.factions.cities.biomass=3000;s.campaign.factions.cities.relation=80;createAccessAgreement(s,'cities');compact(s,'autonomy');const {r,ending}=earned(s,'bargain');call(s,'life-finale-configure',{id:r.id,sourceId:'metropolis'});call(s,'life-finale-work',{id:r.id,step:'water'});call(s,'life-finale-work',{id:r.id,step:'clause',paymentSiteId:'pelagos'});run(s,240);assert.equal(r.status,'completed',r.reason);assert.equal(s.lineage.compact.deliveries,1);const asset=s.governance.agreements.find(a=>a.id===r.receipts.find(x=>x.step==='water').refId);assert.equal(asset.asset.kind,'watershed');assert.equal(asset.contributions.length,2);finishVisits(s,ending);
});

test('replace: the captured nursery gains actual newly paid productive organs after victory',()=>{
 const s=fresh();ordinary(s,'mother-oppose');for(const id of ['cradle','rendezvous']){body(s,id);at(s,id).administration='rule';}run(s,1);assert.equal(motherCapability(s).defeated,true);const {r,ending}=earned(s,'replace');const old=Object.fromEntries(['collector','feeder','nursery'].map(id=>[id,at(s,'cradle').organs[id]]));call(s,'life-finale-configure',{id:r.id,sourceId:'cradle'});for(const id of Object.keys(old))call(s,'life-finale-work',{id:r.id,step:id});run(s,160);assert.equal(r.status,'completed',r.reason);for(const id of Object.keys(old))assert.equal(at(s,'cradle').organs[id],old[id]+1);assert.equal(s.late.mother.opposed,true);finishVisits(s,ending);
});
