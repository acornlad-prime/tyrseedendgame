import test from 'node:test';
import assert from 'node:assert/strict';
import {EARTH_OBSERVATIONS,createEarthObservers,earthObserverBodyRecords,earthObserversView} from '../src/earth-observers.js';
import {earthObserversPanel} from '../src/earth-observers-ui.js';
const fixture=()=>({elapsed:100,flags:{encounter:true},discoveries:['language'],sites:[{id:'hollow',owned:true,discovered:true,health:1,organs:{feeder:2,collector:2}}],campaign:{daughters:[]},earthObservers:{...createEarthObservers(),people:[],statements:[]}});
test('private installed anatomy is not a scientist observation until actually disclosed',()=>{
 const s=fixture(),d=EARTH_OBSERVATIONS.find(d=>d.id==='field-body');assert.equal(d.proof(s),null);
 s.earthObservers.disclosures=[{observerId:'ruth-mensah',siteId:'hollow',count:2,time:50}];assert.equal(d.proof(s),null);
 s.earthObservers.disclosures.push({observerId:'anika-rao',siteId:'hollow',count:2,time:101});assert.equal(d.proof(s),null);
 s.earthObservers.disclosures.at(-1).time=99;assert.equal(d.proof(s).amount,2,'private four-organ inventory is not reported');
});
test('actual consumption, identity end and captivity remain distinct internal consequences without invented testimony',()=>{
 const s=fixture();s.lifeAccount={receipts:['consumed','unified-living','captured-living'].map((outcome,i)=>({sourceSystem:'native',sourceId:'order-'+i,eventId:'outcome',siteId:'hollow',people:i+1,at:80+i,outcome}))};const before=structuredClone(s),view=earthObserversView(s);
 assert.equal(view.records.length,0);assert.equal(view.bodyRecords.length,3);assert(view.bodyRecords.every(r=>r.channel==='body-record'));
 const unified=view.bodyRecords.find(r=>r.title==='Independent identities ended');assert.match(unified.body,/no independent person survived/);assert.doesNotMatch(unified.body,/confirmed dead/);
 const captured=view.bodyRecords.find(r=>r.title==='People held alive');assert.match(captured.body,/not recorded as food already eaten/);
 assert.match(earthObserversPanel(view),/Organism records — not human broadcasts/);assert.deepEqual(s,before);
});
test('compacted actual planetary outcomes and new physical frontier appear without new named speakers or a false world-ending claim',()=>{
 const s=fixture();s.lifeAccount={sourceRanges:[{sourceSystem:'planetary-theaters',sourceId:'as_south.consume',endCursor:12,domainId:'asia',outcome:'consumed',people:12,lastAt:90}]};
 s.planetaryMetabolism={nodes:{as_south:{frontier:{id:'front-1',processedKg:1200,lastReceiptId:'harvest-7'}}}};
 const rows=earthObserverBodyRecords(s);assert.equal(rows.length,2);assert.match(rows.find(r=>r.current).body,/does not claim that the whole region has fallen/);assert.match(rows.find(r=>!r.current).evidence,/Accumulated source account/);assert.equal(s.earthObservers.people.length,0);
 s.planetaryMetabolism.nodes.as_south.frontier.processedKg=0;assert.equal(earthObserverBodyRecords(s).length,1);
});
test('body consequence output remains bounded and ignores future and zero-value receipts',()=>{
 const s=fixture();s.lifeAccount={receipts:Array.from({length:40},(_,i)=>({sourceSystem:'native',sourceId:'order-'+i,eventId:'loss',siteId:'hollow',people:1,at:i,outcome:'consumed'}))};assert.equal(earthObserverBodyRecords(s).length,12);
 s.lifeAccount.receipts=[{sourceSystem:'native',sourceId:'future',people:1,at:101,outcome:'consumed'},{sourceSystem:'native',sourceId:'empty',people:0,at:20,outcome:'consumed'}];assert.deepEqual(earthObserverBodyRecords(s),[]);
});
