import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,restoreGame} from '../src/engine.js';
import {activityGroups,activityImportance} from '../src/activity.js';
import {waitableProjects,importantWaitSnapshot,importantWaitChange} from '../src/project-wait.js';
const at=(s,id='hollow')=>s.sites.find(x=>x.id===id);
function quiet(){const s=createGame();s.flags={encounter:true,echo:true,pactOffered:true};s.actors.directorate.defeated=true;return s;}
function growing(){const s=quiet();at(s).biomass=100;assert.equal(act(s,'build',{id:'feeder'}).ok,true);return s;}

test('selected waits continue across execution slices and finish the funded job without another payment',()=>{
 const s=growing(),ref=waitableProjects(s)[0].ref,paid=s.stats.spent;s.paused=true;
 const first=act(s,'wait-project',{id:ref,seconds:2});assert.equal(first.waiting,true);assert.equal(s.elapsed,2);assert.equal(s.paused,true);
 const result=act(s,'wait-project',{id:ref});assert.equal(result.completed,true);assert.equal(s.elapsed,14);assert.equal(at(s).organs.feeder,1);assert.equal(s.stats.spent,paid);assert.equal(s.paused,true);assert.deepEqual(restoreGame(structuredClone(s)),s);
});

test('a stopped selected project is surfaced immediately rather than advancing five more minutes',()=>{
 const s=growing();at(s).baseEnergy=0;const elapsed=s.elapsed;
 const result=act(s,'wait-project',{id:waitableProjects(s)[0].ref});assert.equal(result.interrupted,true);assert.equal(result.waiting,false);assert.match(result.message,/stopped/);assert.equal(s.elapsed,elapsed);
});

test('a decision interrupts selected waiting at its actual time',()=>{
 const s=growing();s.actors.directorate.defeated=false;s.actors.directorate.awareness=true;s.actors.directorate.assault=2;s.actors.directorate.knownSites=['hollow'];
 const result=act(s,'wait-project',{id:waitableProjects(s)[0].ref});assert.equal(result.interrupted,true);assert(s.event);assert(s.elapsed<14);assert.equal(at(s).organs.feeder,0);
});

test('routine defense refreshes and other arrivals do not enter the important interruption snapshot',()=>{
 const s=growing(),before=importantWaitSnapshot(s);
 s.log.push({id:++s.serial,text:'The Free Cities commits 40 biomass and 1 groups to defend Saint Orison.',tone:'warning'});
 s.forces.groups.push({id:'test-group',actorId:'player',formId:'scout',capital:[40],location:{kind:'site',siteId:'hollow'}});
 assert.equal(importantWaitChange(before,importantWaitSnapshot(s)),'');
 const snapshot=importantWaitSnapshot(s);s.forces.groups[0].capital=[];
 assert.match(importantWaitChange(snapshot,importantWaitSnapshot(s)),/losses/);
});

test('unknown warnings and actual supply exhaustion remain prominent while routine defense is collapsible',()=>{
 const logs=[{text:'The Cities commits 40 biomass and 1 groups to defend Leth.',tone:'warning'},{text:'The Cities: defend at Leth is complete. The assigned defense interval is complete.',tone:'warning'},{text:'The Cities: defend at Leth ends in withdrawal. Its committed supply is exhausted.',tone:'warning'},{text:'An unfamiliar danger has arrived.',tone:'warning'}];
 assert.equal(activityGroups(logs).routine.length,2);assert.equal(activityGroups(logs).important.length,2);assert.equal(activityImportance(logs[2]),'important');
});
