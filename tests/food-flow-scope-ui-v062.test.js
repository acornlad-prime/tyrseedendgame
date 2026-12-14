import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
import{loadInputs}from'../scripts/verify-gameplay-v061.mjs';import{getView}from'../src/engine.js';import{bodyStatusPanel}from'../src/body-workspace-ui.js';import{territoryStatusPanel}from'../src/territory-status-ui.js';
test('actual paused sector keeps home-target zero distinct from 4.8 projected network exports without state changes',async()=>{
 const prepared=await loadInputs(),s=structuredClone(prepared.fixtures['sector-post'].state);s.selectedSite='hollow';const before=JSON.stringify(s),v=getView(s),site=v.presentation.selectedSite;
 assert.equal(s.paused,true);assert.equal(v.siteRates.hollow.importRate,0);assert.equal(v.predatoryGrowth.economy.incomingKgPerSecond,4.8);assert.equal(v.predatoryGrowth.economy.netKgPerSecond,4.8);assert.deepEqual(v.transfers,[{from:'city',to:'hollow',rate:4.8}]);
 const body=bodyStatusPanel(site,v),territory=territoryStatusPanel(v);
 assert.match(body,/Projected incoming network transfers<\/dt><dd>4.8 kg\/s/);assert.match(body,/Net reserve flow \(projected\)<\/dt><dd>4.8 kg\/s/);assert.match(body,/While paused, no food moves/);assert.match(body,/zero while exports into home are positive/);
 assert.match(territory,/>Supplied \(forecast\)<\/dt><dd[^>]*>4.8 kg\/s in; Maintenance covered/);assert.match(territory,/4.8 kg\/s projected incoming network transfers/);assert.match(territory,/0 kg\/s projected reserve-target supply from home/);assert.match(territory,/excludes other bodies’ exports into home/);assert.doesNotMatch(territory,/actually arriving/);assert.equal(JSON.stringify(s),before);
 const unknown=structuredClone(v);unknown.presentation.selectedDetail='unknown';unknown.presentation.selectedSite.information={status:'unknown',current:false};const hidden=territoryStatusPanel(unknown);assert.doesNotMatch(hidden,/0 kg\/s projected|4.8 kg\/s/);const unmatched=structuredClone(v);unmatched.predatoryGrowth.siteId='elsewhere';assert.doesNotMatch(territoryStatusPanel(unmatched),/4.8 kg\/s/);
});
test('all affected current and legacy Territory captions retain forecast category, and feeding panel labels network forecasts',()=>{
 const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8'),predator=readFileSync(new URL('../src/predatory-growth-ui.js',import.meta.url),'utf8');
 assert.doesNotMatch(app,/Actual incoming supply|<span>Arriving supply<\/span>|Discovered means observed/);assert.match(app,/Known geography does not establish a received local observation/);assert.equal((predator.match(/Projected incoming \/ outgoing network transfers/g)||[]).length,2);
});
