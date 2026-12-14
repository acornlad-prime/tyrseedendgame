import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {lazyDetails} from '../src/lazy-details-ui.js';
const source=fs.readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
const operations=source.match(/function operationsView\(view\) \{([\s\S]*?)\n\}/)?.[0];
const navigation=source.match(/function revealRequestedRegionalOperations\(target,navigation=\{\}\)\{([\s\S]*?)\n\}/)?.[0];
assert(operations&&navigation);

test('planetary Operations does not assemble closed regional fallback and opening renders current data',()=>{
 const expanded=new Set();let calls=0;const regional=view=>{calls++;assert.equal(view.planetaryInvasion,null);return `<button data-actual-local-command>${view.generation}</button>`;};
 const render=new Function('planetaryInvasionPanel','lazyDetails','regionalOperationsView','expandedDisclosures','invasionSelection','invasionPreview',`${operations};return operationsView;`)(()=>'<section>Current planetary controls</section>',lazyDetails,regional,expanded,null,null);
 let html=render({planetaryInvasion:{active:true},generation:'first'});assert.equal(calls,0);assert.match(html,/Current planetary controls/);assert.match(html,/data-lazy-disclosure="planetary-local-controls"/);assert.match(html,/Local bodies, earlier commitments and fallback departures/);assert.doesNotMatch(html,/data-actual-local-command/);
 expanded.add('planetary-local-controls');html=render({planetaryInvasion:{active:true},generation:'current'});assert.equal(calls,1);assert.match(html,/data-actual-local-command>current/);assert.doesNotMatch(html,/>first</);
 expanded.clear();render({planetaryInvasion:{active:true},generation:'later'});assert.equal(calls,1);
});

test('before planetary invasion the existing regional controls remain directly rendered',()=>{
 let calls=0;const render=new Function('planetaryInvasionPanel','lazyDetails','regionalOperationsView','expandedDisclosures','invasionSelection','invasionPreview',`${operations};return operationsView;`)(()=>{throw Error('wrong mode');},lazyDetails,view=>{calls++;return view.command;},new Set(),null,null);
 assert.equal(render({planetaryInvasion:{active:false},command:'Real local commands'}),'Real local commands');assert.equal(calls,1);
});

test('explicit regional section, campaign, plan and local-operation links reveal fallback before lookup',()=>{
 const expanded=new Set(),currentView={planetaryInvasion:{active:true}},reveal=new Function('currentView','expandedDisclosures',`${navigation};return revealRequestedRegionalOperations;`)(currentView,expanded);
 for(const [dataset,request] of [[{},{}],[{},{section:'planetary-invasion'}],[{},{section:'invasion-nuclear-response'}],[{},{section:'shared-attention-priorities'}]]){expanded.clear();reveal({dataset},request);assert.equal(expanded.size,0);}
 for(const [dataset,request] of [[{campaignInspect:'front'},{}],[{operationSite:'local'},{}],[{},{key:'local-paid-plan'}],[{},{section:'campaign-command'}],[{},{section:'operations-predatory-campaigns'}]]){expanded.clear();reveal({dataset},request);assert(expanded.has('planetary-local-controls'));}
 currentView.planetaryInvasion.active=false;expanded.clear();reveal({dataset:{campaignInspect:'front'}});assert.equal(expanded.size,0);
 assert.match(source,/if\(target.dataset.campaignInspect\)\{[^\n]*revealRequestedRegionalOperations\(target\);render\(\)/);
 assert.match(source,/if\(tab==='operations'\)\{revealRequestedRegionalOperations\(target,navigation\);/);
});
