import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {restoreGame,act,step} from '../src/engine.js';
import {commandReceiptPostIds,captureCommandReceipt,receiptMarkup} from '../src/command-receipt.js';
const action='planetary-sector-post',payload={theaterId:'oc_australia',sectorId:'interior',defenseKg:1000000,fuelKg:30000,reserveKg:10000};
const fixture=()=>restoreGame(JSON.parse(readFileSync(new URL('../docs/qa/gameplay-v061/input-sector-post.json',import.meta.url))));
function paid(){const state=fixture(),priorPostIds=commandReceiptPostIds(state),result=act(state,action,payload);assert.equal(result.ok,true);return {state,priorPostIds,result};}
test('native paid order receipt records actual debited material and distinct source/target without mutating authority',()=>{
 const state=fixture(),initial=JSON.stringify(state),priorPostIds=commandReceiptPostIds(state),sourceBefore=structuredClone(state.planetaryMetabolism.nodes[payload.theaterId]);assert.equal(JSON.stringify(state),initial);
 const result=act(state,action,payload);assert.equal(result.ok,true);const before=JSON.stringify(state),receipt=captureCommandReceipt(state,action,{...payload,defenseKg:7,fuelKg:9,reserveKg:1},result,{priorPostIds});
 assert(receipt);assert.equal(receipt.postId,result.postId);assert.equal(receipt.elapsed,state.elapsed);assert.equal(receipt.createdAt,state.elapsed);
 assert.equal(receipt.sourceSectorId,'east');assert.equal(receipt.currentSectorId,'east');assert.equal(receipt.targetSectorId,'interior');assert.notEqual(receipt.sourceSectorName,receipt.targetSectorName);assert(!receipt.theaterName.includes('oc_australia'));
 assert.equal(receipt.status,'deploying');assert.equal(receipt.arrivedAt,null);assert.equal(receipt.pathIndex,0);assert.equal(receipt.edgeProgress,0);
 const source=state.planetaryMetabolism.nodes[payload.theaterId];assert.equal(receipt.paid.tissueKg,sourceBefore.roles.defense-source.roles.defense);assert.equal(receipt.paid.fuelKg,sourceBefore.fuelKg-source.fuelKg);assert.equal(receipt.paid.reserveKg,sourceBefore.reserveKg-source.reserveKg);
 assert.deepEqual(receipt.paid,{defenseKg:1000000,infiltrationKg:0,tissueKg:1000000,fuelKg:30000,reserveKg:10000});
 assert.equal(JSON.stringify(state),before);assert.deepEqual(restoreGame(state),state);assert(Object.isFrozen(receipt)&&Object.isFrozen(receipt.paid)&&Object.isFrozen(receipt.path));assert.throws(()=>receipt.paid.fuelKg=0,TypeError);
 const markup=receiptMarkup(receipt);assert.match(markup,/id="native-command-receipt"/);assert(markup.includes(`data-native-post-id="${result.postId}"`));assert.match(markup,/At commitment: deploying/);assert.match(markup,/Detailed report is updating/);assert.match(markup,/data-dismiss-command-receipt/);assert.match(markup,/data-command-report-state/);assert.match(markup,/Committed from the source/);assert(!markup.replace(/<[^>]*>/g,'').includes(result.postId));assert.doesNotMatch(markup,/data-invasion-commit|data-action=|<form/);
});
test('refused commands, old posts, mismatched results and display state never produce optimistic receipts',()=>{
 const state=fixture(),priorPostIds=commandReceiptPostIds(state),result=act(state,action,{...payload,defenseKg:1});assert.equal(result.ok,false);assert.equal(captureCommandReceipt(state,action,payload,result,{priorPostIds}),null);
 const paidOrder=paid(),s=paidOrder.state,r=paidOrder.result,ids=paidOrder.priorPostIds;
 for(const [a,p,out,options] of [[action,payload,{...r,ok:false},{priorPostIds:ids}],[action,payload,{...r,error:'failed'},{priorPostIds:ids}],[action,payload,{ok:true,postId:'invented'},{priorPostIds:ids}],[action,payload,r,{priorPostIds:commandReceiptPostIds(s)}],[action,payload,r,{}],['planetary-sector-post-withdraw',payload,r,{priorPostIds:ids}],[action,{...payload,sectorId:'west'},r,{priorPostIds:ids}]])assert.equal(captureCommandReceipt(s,a,p,out,options),null);
 assert.equal(captureCommandReceipt({...s,__displayOnly:1},action,payload,r,{priorPostIds:ids}),null);
 const missing=structuredClone(s);missing.planetaryMetabolism.reservations=[];assert.equal(captureCommandReceipt(missing,action,payload,r,{priorPostIds:ids}),null);
});
test('receipt remains an immutable commitment snapshot across later native travel; capture cannot acknowledge a stale result',()=>{
 const {state,priorPostIds,result}=paid(),receipt=captureCommandReceipt(state,action,payload,result,{priorPostIds}),before=JSON.stringify(receipt);state.paused=false;state.speed=1;step(state,.25);
 assert.equal(JSON.stringify(receipt),before);assert.equal(captureCommandReceipt(state,action,payload,result,{priorPostIds}),null);assert.deepEqual(restoreGame(state),state);
});
test('capture requires exactly one newly created post; renderer escapes every native string',()=>{
 const {state,priorPostIds,result}=paid(),receipt=captureCommandReceipt(state,action,payload,result,{priorPostIds});const another=act(state,action,payload);assert.equal(another.ok,true);assert.equal(captureCommandReceipt(state,action,payload,another,{priorPostIds}),null);
 const attack='<img src=x onerror="bad()">',html=receiptMarkup({...receipt,postId:attack,theaterName:attack,sourceSectorName:attack,currentSectorName:attack,targetSectorName:attack,status:attack});assert(!html.includes(attack));assert(!html.includes('<img'));assert.match(html,/&lt;img/);assert.equal(receiptMarkup(null),'');
});
