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

// A scenario's disclosure is part of its public UI target. The unification
// front and swarm panel intentionally share the same native foothold command.
test('paid browser scenarios honor their declared disclosure before matching native controls',async()=>{
 const {readFileSync}=await import('node:fs');
 const source=readFileSync(new URL('../scripts/hunger-browser-smoke.mjs',import.meta.url),'utf8');
 const body=source.slice(source.indexOf('async function paidScenario('),source.indexOf('// v0.27 uses'));
 assert.match(body,/const controls=controlScope\?page\.locator\(controlScope\):page/);
 assert.match(body,/await openDetails\(controls\)/);
 assert.match(body,/revealCommand\(controls,f\.action,f\.payload\)/);
 assert.match(body,/visibleCommand\(controls,f\.action,f\.payload\)/);
 assert.match(source,/paidScenario\(page,'swarm',\{section:'world',controlScope:'\[data-key="hunger-swarm-work-options"\]'\}\)/);
});

// Passenger availability is presentation, not the native command identity.
test('stellar passenger browser assertion targets the native load action despite dynamic count',async()=>{
 const {readFileSync}=await import('node:fs');
 const source=readFileSync(new URL('../scripts/hunger-browser-smoke.mjs',import.meta.url),'utf8');
 assert(source.includes(`page.locator('button[data-action="ark-load"][data-id="people"]')`));
 assert(source.includes("assert.equal(await embark.count(),1"));
 assert(source.includes("assert.equal(await embark.isEnabled(),false,'Restricted entry cannot load the original residents')"));
 const ui=readFileSync(new URL('../src/late-ui.js',import.meta.url),'utf8');
 assert.match(ui,/Embark passengers.*passengerLoadAvailable.*'ark-load', 'people', ark.passengerReason/);
});

test('browser scenarios fail on network and runtime errors before continuing',async()=>{
 const {readFileSync}=await import('node:fs');
 const source=readFileSync(new URL('../scripts/hunger-browser-smoke.mjs',import.meta.url),'utf8');
 const check=source.slice(source.indexOf('async function check('),source.indexOf('async function noOverflow('));
 assert.match(check,/await work\(\);await noOverflow\(page,label,width\);assert.deepEqual\(errors,\[\]/);
 assert(check.indexOf('assert.deepEqual(errors')<check.indexOf('completedChecks.push'));
});
