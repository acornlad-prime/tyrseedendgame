import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRealtimeClock} from '../src/realtime-clock.js';
const source=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
test('paid command admission precedes exact receipt and full durable save precedes report allocation',()=>{
 const command=source.slice(source.indexOf('function command('),source.indexOf('function actionButton'));
 assert(command.indexOf("act(state, action, payload)")<command.indexOf('captureCommandReceipt('));
 assert(command.includes("action==='planetary-sector-post'&&!projectionMatches(displayProjection?.meta)"),'Repeated old commit controls cannot repay');
 const tail=command.slice(command.indexOf('// Preserve the complete committed authority'));
 assert(tail.indexOf('saveGame()')<tail.indexOf('dispatchProjection()'));assert(tail.indexOf('dispatchProjection()')<tail.indexOf('render()'));
 assert(!tail.includes('setTimeout'),'Full authoritative save still completes synchronously');
});
test('command-only report priority retains native debt and ends at current-context paint',()=>{
 const dispatch=source.slice(source.indexOf('function dispatchNativeSlice()'),source.indexOf('function currentDisplayRequest()'));
 assert(dispatch.includes('if(commandReportPriority){dispatchProjection();return;}'));
 assert(!dispatch.includes('realtimeClock.reset'));
 assert(source.includes('commandReportPriority.epoch===projectionEpoch&&projectionMatches(frame.meta))commandReportPriority=null'));
 const clock=createRealtimeClock(),identity={};clock.observe(0,{active:true,speed:10,identity});clock.observe(150,{active:true,speed:10,identity});
 assert.equal(clock.available().seconds,.15);const generation=clock.available().generation;
 clock.observe(300,{active:true,speed:10,identity});assert.equal(clock.available().seconds,.3);assert(clock.consume(.025,generation));assert(Math.abs(clock.available().seconds-.275)<1e-12);
});

test('receipt is outside stale workspace but hidden and inert before modal early return',()=>{
 const modal=source.slice(source.indexOf('function renderModal()'),source.indexOf('async function toggleSound'));
 assert(modal.indexOf('receiptSlot.hidden=!!key;receiptSlot.inert=!!key')<modal.indexOf('if(key===modalKey)return'));
 assert(source.includes('slot.hidden=!!modalRoot.firstElementChild;slot.inert=slot.hidden'));
});
