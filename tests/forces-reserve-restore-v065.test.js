import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createGame,restoreGame} from '../src/engine.js';
import {launchOperation,forcesAction,restoreForces} from '../src/forces.js';
import {paidGroup} from './helpers/force-fixtures.js';

const checkpoint=new URL('../artifacts/playthrough-v064-recovery/recovered_27_v065_565m52_export.json',import.meta.url);
test('earned 565:52 checkpoint restores unchanged accumulated operational reserves',()=>{
 const bytes=readFileSync(checkpoint);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'462a0ac282ce613c343a9ce669e70cbfb81c55c01da168cf8915969861a84a49');
 const raw=JSON.parse(bytes),original=structuredClone(raw),s=restoreGame(raw);
 assert.deepEqual(raw,original);
 assert.equal(s.forces.groups.find(g=>g.id==='g58').biomass,12368.837949996529);
 assert.deepEqual(s.forces.groups.map(g=>g.biomass),raw.forces.groups.map(g=>g.biomass));
 assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
});
test('paid native withdrawal may cross 10000 kg without losing or creating material',()=>{
 // Authored unit fixture only; never a replacement for the earned campaign.
 const s=createGame();s.event=null;const home=s.sites.find(x=>x.id==='hollow');home.biomass=20000;
 const g=paidGroup(s,'warden','hollow',{biomass:9990});
 const total=()=>home.biomass+g.biomass+s.forces.operations.reduce((n,o)=>n+o.support,0);
 const before=total();
 const started=launchOperation(s,{actorId:'player',kind:'defend',sourceId:'hollow',siteId:'hollow',groupIds:[g.id],support:40,withdrawAt:.35});
 assert.equal(started.ok,true,started.message);assert.equal(total(),before);
 const o=s.forces.operations.at(-1),result=forcesAction(s,'operation-withdraw',{id:o.id});
 assert.equal(result.ok,true,result.message);assert.equal(g.biomass,10030);assert.equal(o.support,0);assert.equal(total(),before);
 assert.deepEqual(restoreForces(structuredClone(s.forces),s),s.forces);
 for(const bad of [-1,NaN,Infinity,1e12+1]){const raw=structuredClone(s.forces);raw.groups[0].biomass=bad;assert.throws(()=>restoreForces(raw,s),/creature and operations memory/);}
});
