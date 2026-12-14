import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {sha256} from '../verify-gameplay-v061.mjs';
import {serializeStoredSnapshot} from '../../src/save-serialization.js';

// Runs only after all timed game checks, in an inert same-origin document.
// Browser tracing perturbs timing; only raw IPC sizes are interpreted here.
export async function runStorageDiagnosticV061({browser,currentUrl,out,commandProbes}){
 const probe=commandProbes.probes.find(p=>p.mode==='paused'&&p.receiptInputPath&&p.terminalPath);
 if(!probe)return {completed:false,scope:'No actual paired native saves available; diagnostic not run.'};
 const before=JSON.parse(await readFile(join(out,probe.receiptInputPath))),after=JSON.parse(await readFile(join(out,probe.terminalPath)));
 const variants=[{name:'plain',before:JSON.stringify(before),after:JSON.stringify(after)},{name:'escaped',before:serializeStoredSnapshot(before),after:serializeStoredSnapshot(after)}];
 for(const v of variants){assert.deepEqual(JSON.parse(v.before),before);assert.deepEqual(JSON.parse(v.after),after);}
 const context=await browser.newContext(),page=await context.newPage();let cdp;
 try{
  await page.route('**/__storage_diagnostic__',route=>route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Isolated storage byte diagnostic</title>'}));
  await page.goto(currentUrl+'/__storage_diagnostic__');cdp=await context.newCDPSession(page);
  await cdp.send('Tracing.start',{categories:'toplevel,blink.user_timing,disabled-by-default-devtools.timeline',transferMode:'ReturnAsStream'});
  for(const v of variants)await page.evaluate(async({name,before,after})=>{
   const key='v061-storage-byte-diagnostic-'+name;
   localStorage.setItem(key,before);await new Promise(ok=>setTimeout(ok,250));
   performance.mark('v061-storage-'+name+'-change');localStorage.setItem(key,after);
   if(localStorage.getItem(key)!==after)throw Error('Stored string differs');
   await new Promise(ok=>setTimeout(ok,250));performance.mark('v061-storage-'+name+'-settled');
  },v);
  const done=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve));await cdp.send('Tracing.end');const {stream}=await done;
  const chunks=[];let size=0;for(;;){const row=await cdp.send('IO.read',{handle:stream}),b=Buffer.from(row.data,row.base64Encoded?'base64':'utf8');size+=b.length;assert(size<=16*1024*1024);chunks.push(b);if(row.eof)break;}await cdp.send('IO.close',{handle:stream});
  const bytes=Buffer.concat(chunks),path='storage-byte-diagnostic-trace.json';await writeFile(join(out,path),bytes);
  const events=JSON.parse(bytes).traceEvents,marks=events.filter(e=>e.name?.startsWith('v061-storage-')).map(({name,ts})=>({name,ts}));
  const ipc=events.filter(e=>e.args?.chrome_mojo_event_info?.mojo_interface_tag==='blink.mojom.StorageAreaObserver').map(e=>({ts:e.ts,name:e.name,payloadBytes:e.args.chrome_mojo_event_info.payload_size,dataBytes:e.args.chrome_mojo_event_info.data_num_bytes}));
  return {completed:true,scope:'Isolated same-origin inert document after timed acceptance; no game scripts or simulation. Compare actual complete native save strings, ordinary JSON.parse exact. Traced timing is not acceptance. All StorageAreaObserver messages reported, including seed writes.',inputPath:probe.receiptInputPath,afterPath:probe.terminalPath,variants:variants.map(v=>{const start=marks.find(m=>m.name==='v061-storage-'+v.name+'-change')?.ts,end=marks.find(m=>m.name==='v061-storage-'+v.name+'-settled')?.ts;return {name:v.name,beforeCharacters:v.before.length,afterCharacters:v.after.length,beforeWideUnits:(v.before.match(/[\u0100-\uffff]/g)||[]).length,afterWideUnits:(v.after.match(/[\u0100-\uffff]/g)||[]).length,jsonParseExact:true,changeWindowMessages:ipc.filter(e=>e.ts>=start&&e.ts<=end)};}),marks,allStorageMessages:ipc,artifacts:[{kind:'diagnostic-trace',path,sha256:sha256(bytes)}]};
 }finally{await cdp?.detach();await context.close();}
}
