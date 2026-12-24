import test from 'node:test';import assert from 'node:assert/strict';
import {publicCommandPayloadMatches as matches} from '../scripts/helpers/public-command-matching.mjs';
import {regionalTransportPanel} from '../src/regional-transport-ui.js';
test('exact matching distinguishes the two intentional transport protection choices',()=>{
 const payload={batchId:'batch-1',fromId:'site:a',toId:'site:b',kind:'evacuate',amount:1000000,reserveKg:1000};
 const view={regionalTransport:{regions:[{id:'site:a',name:'Origin'},{id:'site:b',name:'Receiver'}],batches:[],orders:[],voyages:[],buildOptions:[],totals:{},routeOptions:[{payload,quote:{people:1000000,receivingHousing:1000000,provisionsKg:100,supportKg:100,protection:{coverage:1,reason:''},danger:0,residualDanger:0,reason:''}}]}};
 const html=regionalTransportPanel(view,'site:a');const candidates=[...html.matchAll(/data-action="regional-order" data-regional-payload="([^"]+)"/g)].map(m=>JSON.parse(m[1].replaceAll('&quot;','"')));
 assert.equal(candidates.length,2);assert.equal(candidates.filter(c=>matches(c,payload)).length,2);assert.deepEqual(candidates.filter(c=>matches(c,payload,{exact:true})),[payload]);
 assert.deepEqual(candidates.filter(c=>matches(c,{...payload,protection:'require'},{exact:true})),[{...payload,protection:'require'}]);
});


// Passenger availability is presentation, not the native command identity.
test('stellar passenger loading keeps its native action despite a dynamic count',async()=>{
 const {readFileSync}=await import('node:fs');
 const ui=readFileSync(new URL('../src/late-ui.js',import.meta.url),'utf8');
 assert.match(ui,/Embark passengers.*passengerLoadAvailable.*'ark-load', 'people', ark.passengerReason/);
});

