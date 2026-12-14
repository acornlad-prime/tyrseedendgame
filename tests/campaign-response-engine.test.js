/** Earned-derived recurring response continuation. No resource, population,
 * consent, construction, travel or military grants. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {act,step,restoreGame,createGame,getView} from '../src/engine.js';
const plain=s=>JSON.parse(JSON.stringify(s)),exact=s=>assert.deepEqual(restoreGame(plain(s)),plain(s));
const command=(s,a,p)=>{const r=act(s,a,p);assert.ok(r.ok,r.message);return r;};
test('A11/A32 earned renewed witness funds a real multi-edge civic operation and restores the exact journey',()=>{
 const bytes=readFileSync('tests/fixtures/early-organism/earned-hunt-v2-targeted/aftermath.json');assert.equal(createHash('sha256').update(bytes).digest('hex'),'7b6a09c1c73be848ded65bdac7ad4d37cd9ea736d1878578438dd7e1b222c0e2');
 const s=restoreGame(JSON.parse(bytes));
 command(s,'build',{id:'feeder',siteId:'hollow'});let prepared=false,exposed=false;
 for(let i=0;i<1600&&!s.event;i++){
  if(s.lifeStory?.pending)command(s,'life-story-defer');if(s.paused)command(s,'pause');
  const c=s.communityHunting?.cases.find(c=>!c.external&&c.status==='opportunity');
  if(c&&!prepared){const r=act(s,'community-hunt',{id:'direct',caseId:c.id});if(r.ok)prepared=true;}
  if(c?.method&&!exposed){command(s,'stance',{id:'balanced'});exposed=true;}step(s,.25);
 }
 assert.equal(s.event?.id,'community-hunt');const c=s.communityHunting.cases.find(c=>c.id===s.event.caseId),source=s.sites.find(t=>t.id===c.communityId),bank=s.campaign.factions[source.owner],before=bank.biomass,population=source.population;exact(s);
 command(s,'choice',{id:'display'});const r=s.communityHunting.armedResponses.find(r=>r.caseId===c.id);assert.ok(r,'a current located witness commissions the native response immediately');assert.equal(before-bank.biomass,r.cost);assert.ok(r.cost>=40);assert.equal(source.population,population);assert.equal(s.actors.directorate.assault,0);
 const op=s.forces.operations.find(o=>o.id===r.operationId);assert.ok(op);assert.equal(op.sourceId,c.communityId);assert.equal(op.targetId,c.bodySiteId);assert.deepEqual(op.communityRoute.siteIds,[...c.routePath].reverse());assert.equal(r.actorId,source.owner);exact(s);
 const legs=new Set();for(let i=0;i<400&&['moving','returning'].includes(op.status);i++){
  if(s.lifeStory?.pending)command(s,'life-story-defer');if(s.paused)command(s,'pause');assert.equal(s.event,null);step(s,.25);
  const g=s.forces.groups.find(g=>op.groupIds.includes(g.id));if(g?.location.kind==='travel')legs.add(`${g.location.from}:${g.location.to}`);if(i%20===0)exact(s);
 }
 assert.ok(legs.size>=2,'the real formation must traverse both edges, not teleport to the body');assert.equal(s.communityHunting.armedResponses.filter(x=>x.caseId===c.id).length,1);exact(s);
});
test('A23/A24 engine dependency uses native capacity, severed links and actual endpoint energy',()=>{
 // Authored physical boundary, not an earned route or anatomy claim.
 const s=createGame('hollow',{initializeMicrobial:false});s.event=null;s.paused=false;s.campaign.act=3;s.discoveries.push('rooting','mobility','sovereignty');
 for(const id of ['hollow','quarry']){const t=s.sites.find(t=>t.id===id);Object.assign(t,{owned:true,owner:null,discovered:true,health:1,biomass:2000});for(const [organ,cost]of [['collector',30],['cortex',45],['heart',100]]){t.organs[organ]=1;t.organCosts[organ]=[cost];}}
 const dependent=command(s,'campaign-theater-create',{name:'Native dependency',scale:'regional',sourceId:'quarry',targetId:'quarry',supplySiteIds:['hollow','quarry']}),independent=command(s,'campaign-theater-create',{name:'Independent source',scale:'regional',sourceId:'hollow',targetId:'hollow'});
 const links=getView(s).logisticsLinks;assert.ok(links.some(l=>l.ids.includes('hollow')&&l.ids.includes('quarry')&&l.capacity>0));
 s.livingConflict.cuts.push({id:'authored-native-cut',fromId:'hollow',toId:'quarry',status:'severed'});command(s,'stance',{id:s.stance});step(s,.25);const fronts=s.campaignTheaters.theaters.flatMap(t=>t.fronts),a=fronts.find(f=>f.id===dependent.frontId),b=fronts.find(f=>f.id===independent.frontId);assert.equal(a.status,'isolated');assert.equal(b.status,'active');assert.match(a.reason,/interrupt|cut|sever/i);
 s.livingConflict.cuts[0].status='repaired';command(s,'stance',{id:s.stance});command(s,'campaign-theater-resume',{frontId:a.id});
 const target=s.sites.find(t=>t.id==='quarry');target.baseEnergy=0;for(const organ of ['collector','heart']){target.organs[organ]=0;target.organCosts[organ]=[];}command(s,'stance',{id:s.stance});step(s,.25);assert.equal(a.status,'isolated');assert.equal(b.status,'active');assert.match(a.reason,/power|capacity/i);
});
