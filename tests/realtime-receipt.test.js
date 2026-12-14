import test from 'node:test';
import assert from 'node:assert/strict';
import {createRealtimeReceiptStore} from '../src/realtime-receipt.js';

test('a published fake native graph is reusable exactly once by its accepted id',()=>{
 const mailbox=createRealtimeReceiptStore(),graph={elapsed:12,body:{biomass:4}};
 mailbox.publish(7,graph);
 assert.equal(mailbox.take(7),graph);
 assert.equal(mailbox.take(7),null);
 assert.equal(graph.elapsed,12);
});
test('a mismatched acknowledgement cannot resume an unpublished or older graph',()=>{
 const mailbox=createRealtimeReceiptStore();
 assert.equal(mailbox.take(undefined),null);
 mailbox.publish(1,{elapsed:1});mailbox.publish(2,{elapsed:2});
 assert.equal(mailbox.take(1),null);
 assert.equal(mailbox.take(2),null);
});
test('discard clears a queued result before a later resume',()=>{
 const mailbox=createRealtimeReceiptStore();
 mailbox.publish(1,{elapsed:1});mailbox.clear();
 assert.equal(mailbox.take(1),null);
 const fresh={elapsed:9};mailbox.publish(2,fresh);
 assert.equal(mailbox.take(2),fresh);
});
test('fake accepted-result roundtrip preserves aliases and applies navigation before work',()=>{
 const mailbox=createRealtimeReceiptStore(),body={biomass:4};
 const graph={elapsed:1,selectedSite:'a',body,vessel:{body}};
 mailbox.publish(4,graph);
 const resumed=mailbox.take(4);resumed.selectedSite='b';
 assert.equal(resumed.body,resumed.vessel.body);
 assert.equal(resumed.selectedSite,'b');
 assert.equal(resumed.elapsed,1);
 mailbox.publish(5,resumed);
 assert.equal(mailbox.take(5),graph);
});
