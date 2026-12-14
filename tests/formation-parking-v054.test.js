import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,step,restoreGame,getView,ORGANS} from '../src/engine.js';
import {validateParkedCustody,groupEffects,forcesFormationAttention,groupsAvailable,groupParkingReason,forcesAction,restoreForces,loseSiteGroups} from '../src/forces.js';
import {forcesPanel} from '../src/forces-ui.js';
function fixture(){
 const s=createGame('hollow',{initializeMicrobial:false});s.event=null;s.paused=false;s.flags.encounter=true;
 const t=s.sites.find(t=>t.id==='hollow');t.biomass=2000;
 for(const [id,count]of Object.entries({collector:4,senses:1,nursery:1})){t.organs[id]=count;t.organCosts[id]=Array(count).fill(ORGANS.find(o=>o.id===id).cost);}
 return s;
}
function command(s,a,p){const r=act(s,a,p);assert.equal(r.ok,true,a+': '+r.message);return r;}
function run(s,seconds){for(let i=0;i<seconds*4;i++){s.paused=false;step(s,.25);}}
test('legal scout-first restores attention by parking actual tissue, then grows cortex and resumes',()=>{
 const s=fixture();command(s,'creature',{id:'scout',siteId:'hollow'});run(s,40);const g=s.forces.groups.find(g=>g.formId==='scout');assert.ok(g);
 assert.equal(forcesFormationAttention(s),.25);assert.equal(act(s,'build',{id:'cortex',siteId:'hollow'}).ok,false);
 const mass=g.capital.reduce((a,b)=>a+b,0),energy=groupEffects(s,'hollow').energy;
 command(s,'group-park',{groupId:g.id});assert.equal(forcesFormationAttention(s),0);assert.equal(groupEffects(s,'hollow').scout,0);assert.equal(groupEffects(s,'hollow').energy,energy);assert.equal(groupsAvailable(s).length,0);assert.equal(g.capital.reduce((a,b)=>a+b,0),mass);
 assert.deepEqual(restoreGame(structuredClone(s)),s);
 command(s,'build',{id:'cortex',siteId:'hollow'});assert.equal(act(s,'group-resume',{groupId:g.id}).ok,false,'occupied project attention cannot be spent twice');run(s,40);
 command(s,'group-supply',{groupId:g.id,amount:1});const before=g.biomass;command(s,'group-resume',{groupId:g.id});assert.ok(Math.abs(before-g.biomass-mass*.01)<1e-7);assert.equal(forcesFormationAttention(s),.25);assert.ok(groupEffects(s,'hollow').scout>0);assert.deepEqual(restoreGame(structuredClone(s)),s);
});
test('cortex-first remains available without parking or extra admission costs',()=>{
 const s=fixture();command(s,'build',{id:'cortex',siteId:'hollow'});run(s,40);command(s,'creature',{id:'scout',siteId:'hollow'});run(s,40);const g=s.forces.groups.find(g=>g.formId==='scout');assert.ok(g&&!g.parked);assert.ok(groupEffects(s,'hollow').scout>0);assert.equal(act(s,'build',{id:'cortex',siteId:'hollow'}).ok,true);
});
test('park cannot discard travel, reservations, operations, projects or authority',()=>{
 const s=fixture();command(s,'creature',{id:'scout',siteId:'hollow'});run(s,40);const g=s.forces.groups[0];
 for(const mutate of [()=>g.operationId='busy',()=>g.location={kind:'travel',from:'hollow',to:'marsh',progress:0,duration:30},()=>s.projects.push({groupId:g.id}),()=>s.forces.reservations.push({groupIds:[g.id]})]){const copy=structuredClone(s);mutate();assert.equal(act(s,'group-park',{groupId:g.id}).ok,false);Object.assign(s,copy);Object.assign(g,s.forces.groups[0]);s.forces.groups[0]=g;}
 assert.match(groupParkingReason(s,g,{authorityReason:()=> 'Not your body'}),/command/);
 assert.match(groupParkingReason(s,g,{groupParkingSupportReason:()=> 'No support'}),/support/);
 command(s,'group-park',{groupId:g.id});assert.equal(act(s,'group-split',{groupId:g.id,count:1}).ok,false);assert.equal(act(s,'group-adapt',{groupId:g.id,id:'fleet'}).ok,false);
 const tampered=structuredClone(s);tampered.forces.groups[0].location={kind:'travel',from:'hollow',to:'marsh',duration:30,progress:0};assert.throws(()=>restoreGame(tampered));
});

test('parked bodies remain physically vulnerable and UI names exact maintenance and resume tradeoff',()=>{
 const s=fixture();command(s,'creature',{id:'scout',siteId:'hollow'});run(s,40);const g=s.forces.groups[0];command(s,'group-park',{groupId:g.id});
 const view=getView(s),helpers={escape:String,num:(x)=>String(x),icon:()=>'',actionButton:(label,action,id,why,attrs='')=>'<button data-action="'+action+'" '+attrs+'>'+label+'</button>'};
 const html=forcesPanel(s,view,helpers,{kind:'secure',siteId:'',groupIds:[]});assert.match(html,/group-resume/);assert.match(html,/normal upkeep remain/);assert.match(html,/0.25 attention/);
 const before=s.stats.lost;loseSiteGroups(s,'hollow');assert.equal(s.forces.groups.length,0);assert.ok(s.stats.lost>=before+40);
});

test('post-owner restore custody proof rejects parked rescue and stranded escorts',()=>{
 const s=fixture();s.forces.groups=[{id:'g1',parked:true}];
 for(const r of [{status:'rescuing',rescue:{groupIds:['g1']}},{status:'stranded',remaining:1,groupIds:['g1'],rescue:null,escortReleased:false},{status:'failed',kitCapital:1,carriedYield:0,groupIds:['g1'],rescue:null,escortReleased:false}]){s.swarmRaids.records=[r];assert.throws(()=>validateParkedCustody(s),/parked body/);}
 s.swarmRaids.records[0].escortReleased=true;assert.doesNotThrow(()=>validateParkedCustody(s));
});
