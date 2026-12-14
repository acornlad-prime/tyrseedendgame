import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {formatMass} from '../src/physical-scale.js';

// Exercise the exact pure markup helper without booting the browser entry point.
const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
const source=app.match(/function planetaryEndingAccount\(s\)\{[\s\S]*?\n\}/)?.[0];
assert(source,'The ending account stays a pure app markup helper.');
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(value,decimals=0)=>Number(value||0).toLocaleString('en-US',{maximumFractionDigits:decimals});
const render=new Function('escape','formatMass','num','time',`return (${source});`)(escape,formatMass,num,value=>`${value}s`);

test('planetary ending leads with the immutable global account and keeps local history secondary',()=>{
 const state={elapsed:3600,sites:[{owned:true},{owned:true},{owned:false}],totalGathered:9999999,ending:{kind:'planetary-devouring',planetary:{physicalAreaKm2:1234567,fleetKg:1e12,ecologyInputKg:8e12,retainedEarthFieldTissueKg:2e12,retainedEarthFieldReserveKg:3e12,retainedEarthFieldFuelKg:4e12,retainedUnfinishedFieldKg:500,populationOutcomes:{documentedConsumedPeople:1000,documentedOtherDeaths:22,independentEarthAndTransitPeople:7,captives:2,displaced:3,trackedEarthEscapees:100,identityEndedHiveLives:40,incorporatedLivingPeople:55,livingNeuralTissueEquivalentPeople:25,historicalNeuralIdentityEndedPeople:30,lostNeuralTissueEquivalentPeople:5},survivors:{}}}};
 const before=structuredClone(state),html=render(state),primary=html.split('<details')[0].replace(/<[^>]*>/g,'');
 assert.match(html,/id="planetary-ending-account"/);assert.match(primary,/Supplied Earth footprint at launch: 1,234,567 km²/);assert.match(primary,/Departing invasion wave: 1 Gt/);assert.match(primary,/Retained Earth anatomy: 2 Gt/);assert.match(primary,/Remaining Earth reserve: 3 Gt/);assert.match(primary,/Metabolic fuel: 4 Gt/);assert.match(primary,/Processed ecological source: 8 Gt/);
 assert.match(primary,/Documented consumption: 1,000 people. Other documented deaths: 22/);assert.match(primary,/Independent Earth and transit residents: 7/);assert.match(primary,/Living captives \(2\) and displaced survivors \(3\) are included/);assert.match(primary,/Tracked offworld escapees: 100/);assert.match(primary,/Unified hive tissue and memory: 40 former people without independent identity/);assert.match(primary,/Other living incorporation outcomes: 15/);assert.match(primary,/Neither is counted as consumption/);assert.match(primary,/includes 25 living retained-neural tissue equivalents/);assert.match(primary,/Historical neural identity ends: 30/);
 assert.doesNotMatch(primary,/2 roots|gathered history|9\.99/);assert.match(html,/<summary>Earlier local-body history<\/summary>/);assert.match(html,/2 owned native sites/);assert.match(html,/not global territory, the planetary harvest or the departing fleet/);assert.deepEqual(state,before);assert.equal(render(JSON.parse(JSON.stringify(state))),html,'Saved terminal snapshot renders the same account without temporary UI state.');
 assert.match(app,/escape\(endingBody\(state\)\)\}<\/p>\$\{planetaryEndingAccount\(state\)\}<details/);assert.match(app,/\['planetary-devouring','planetary-organism'\]\.includes\(e\.kind\)\?'':`<div class="ending-stats">/);
});

test('other endings retain their existing stats and a missing planetary snapshot never substitutes local totals',()=>{
 assert.equal(render({ending:{kind:'extinction'}}),'');
 const html=render({ending:{kind:'planetary-devouring'},elapsed:10,sites:[{owned:true}],totalGathered:500}),primary=html.split('<details')[0];assert.match(primary,/canonical planetary launch account is not available/);assert.doesNotMatch(primary,/500|1 roots|0 km²/);assert.match(app,/The first invasion wave has departed. The retained Earth body and its finite supply remain/);
});

test('planetary ending keeps its factual coda without unrelated older-path aftermath panels',()=>{
 const source=app.match(/function endingAftermathPanels\(s,view\)\{[\s\S]*?\n\}/)?.[0];assert(source);
 const calls=[],panel=name=>()=>{calls.push(name);return name;};
 const render=new Function('escape','num','icon','actionButton','lifeRhythmCodaPanel','evolutionAftermathReplacesLegacyPanels','experienceFinalesPanel','evolutionAftermathPanel','livingEarthStoryAftermathPanel',`return (${source});`)(escape,num,()=>'',()=>'',panel('canonical coda'),()=>true,panel('old experience'),panel('old evolution'),panel('old living Earth'));
 assert.equal(render({ending:{kind:'planetary-devouring'}},{}),'canonical coda');assert.deepEqual(calls,['canonical coda']);calls.length=0;
 assert.equal(render({ending:{kind:'inheritance'}},{}),'old evolutionold living Earth');assert.deepEqual(calls,['old evolution','old living Earth']);
 assert.match(app,/<summary>The full account of this life<\/summary>/);assert.match(app,/\$\{endingAftermathPanels\(state,currentView\)\}/);
});
