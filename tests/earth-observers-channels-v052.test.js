import test from 'node:test';
import assert from 'node:assert/strict';
import {SITES} from '../src/content.js';
import {WORLD_SITES} from '../src/world-content.js';
import {createHungerSovereignty} from '../src/hunger-sovereignty.js';
import {createEarthObservers,earthObserversTick,earthObserversView,earthObserversAction,earthObserversRecordCorrespondence,restoreEarthObservers} from '../src/earth-observers.js';
import {earthObserversPanel} from '../src/earth-observers-ui.js';
const fixture=()=>{const s={elapsed:100,flags:{encounter:true},discoveries:['language'],actors:{directorate:{}},sites:[...SITES,...WORLD_SITES].map(t=>({...t,discovered:true,owned:['hollow','quarry'].includes(t.id),health:1,organs:{feeder:2,collector:2},population:t.id==='city'?180:0})),campaign:{daughters:[],factions:{}},governance:{agreements:[]},forces:{operations:[],occupations:[]},dominion:{regions:{}},hungerSovereignty:createHungerSovereignty(),lifeAccount:{receipts:[]}};s.earthObservers=createEarthObservers(s);return s;};
const tick=s=>{s.elapsed+=21;earthObserversTick(s,{},.25);};
test('private conversion, military loss and player surveys produce internal records without named people or statements',()=>{
 const setups=[s=>{s.hungerSwarm={jobs:[{id:'convert-1',siteId:'quarry',kind:'convert',status:'complete',processed:50,endedAt:100}]};},s=>{s.forces.operations=[{id:'op-1',actorId:'player',kind:'secure',targetId:'quarry',losses:20,startedAt:100}];},s=>{s.hungerBiosphere={domains:{africa:{surveyedAt:100,consumedArea:1200,convertedArea:800,lastChangedAt:100}}};}];
 for(const setup of setups){const s=fixture();setup(s);tick(s);const before=structuredClone(s),v=earthObserversView(s);assert.equal(v.records.length,0);assert.equal(v.archivedRecords.length,0);assert.equal(v.bodyRecords.length,1);assert.equal(v.bodyRecords[0].channel,'body-record');assert.equal(s.earthObservers.people.length,0);assert.equal(s.earthObservers.statements.length,0);assert.doesNotMatch(earthObserversPanel(v),/Scientist log|Local testimony|Regional observation desk|Dated human accounts/);assert.deepEqual(s,before);assert.deepEqual(restoreEarthObservers(s.earthObservers,s),s.earthObservers);}
});
test('actual disclosed capability keeps a received named account, even after later correspondent loss',()=>{
 const s=fixture();assert.equal(earthObserversAction(s,'earth-observer-disclose',{observerId:'anika-rao',siteId:'hollow',capabilityId:'feeder'}).ok,true);tick(s);let v=earthObserversView(s);assert.equal(v.records.length,1);assert.equal(v.records[0].id,'field-body');assert.match(v.records[0].author,/Anika Rao/);assert.equal(v.records[0].channel,'human-account');const old=structuredClone(v.records[0]);s.elapsed++;s.sites.find(t=>t.id==='city').population=0;earthObserversTick(s,{},.25);assert.deepEqual(earthObserversView(s).records[0],old);assert.deepEqual(restoreEarthObservers(s.earthObservers,s),s.earthObservers);
});
test('failed named acknowledgment never becomes a fictional regional observation desk',()=>{
 const s=fixture();s.earthObservers.disclosures=[{observerId:'anika-rao',siteId:'hollow',time:90,count:2}];s.sites.find(t=>t.id==='city').population=0;tick(s);const v=earthObserversView(s);assert.equal(v.records.length,0);assert.equal(v.bodyRecords[0].id,'field-body');assert.match(v.bodyRecords[0].body,/No current human reply/);assert.equal(s.earthObservers.people.length,0);assert.doesNotMatch(earthObserversPanel(v),/Regional observation desk|Dated human accounts/);
});
test('old attributed source-only records remain untouched but are explicitly unverified archives, not current witnesses',()=>{
 const s=fixture();s.hungerSwarm={jobs:[{id:'convert-1',siteId:'quarry',kind:'convert',status:'complete',processed:50,endedAt:100}]};tick(s);
 // Reproduce the exact older correspondence owner, which used a private deed as a source.
 assert(earthObserversRecordCorrespondence(s,'anika-rao',{system:'observation',id:'invasion-footprint',siteId:'quarry'}));const before=structuredClone(s.earthObservers);assert.deepEqual(restoreEarthObservers(before,s),before);const v=earthObserversView(s);assert.equal(v.records.length,0);assert.equal(v.archivedRecords.length,1);assert.match(v.archivedRecords[0].author,/Anika Rao.*historical attribution/);assert.match(earthObserversPanel(v),/Earlier attributed accounts — witness unverified/);assert.deepEqual(s.earthObservers,before);
});

test('pre-continuity legacy voices retain their original archival prose without asserting current witness verification',()=>{
 const s=fixture(),old={version:1,createdAt:0,records:[{id:'invasion-footprint',time:80,siteId:'quarry',evidenceId:'old-convert',amount:50,relatedName:''}]};s.earthObservers=restoreEarthObservers(old,s);const before=structuredClone(s.earthObservers),v=earthObserversView(s);assert.equal(v.records.length,0);assert.equal(v.archivedRecords.length,1);assert.match(v.archivedRecords[0].author,/Anika Rao.*historical attribution/);assert.match(v.archivedRecords[0].body,/conversion ledger/);assert.deepEqual(s.earthObservers,before);assert.deepEqual(restoreEarthObservers(before,s),before);
});
test('recorded aggregate deaths remain deaths without fabricating individual names or human testimony',()=>{
 const s=fixture();s.hungerSwarm={losses:[{siteId:'quarry',population:3,time:100,jobId:'loss-1'}]};tick(s);const v=earthObserversView(s);assert.equal(v.records.length,0);assert.match(v.bodyRecords[0].body,/3 residents died/);assert.match(v.bodyRecords[0].body,/does not identify their names/);assert.doesNotMatch(v.bodyRecords[0].body,/unconfirmed|does not identify each person’s fate/);
});
