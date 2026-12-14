import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bodyStatusPanel} from '../src/body-workspace-ui.js';
import {detectionStrip} from '../src/opening-guidance-ui.js';
import {createGame} from '../src/engine.js';

test('body work summary shows supplied progress, honest conditional ETA, blocker and existing review destination',()=>{
 const site={id:'hollow',name:'Core',biomass:120,health:.8};
 const view={siteRates:{hollow:{connected:false,supply:10,demand:12}},projectRates:{one:{rate:.5,reason:'Growth limited by local energy'}}};
 const options={projects:[{id:'one',siteId:'hollow',name:'Listening tissue',progress:5,duration:20}]};
 const before=JSON.stringify({site,view,options}),html=bodyStatusPanel(site,view,options);
 assert.match(html,/Body reserve · spendable food/);assert.match(html,/Listening tissue: 50% · 5 \/ 20 supplied seconds · about 30 game seconds at current supply/);
 assert.match(html,/Tissue health 80%/);assert.match(html,/distant food is not available here/);
 assert.match(html,/data-tab="operations" data-section="known-work" data-inspect-site="hollow"/);
 assert.equal(JSON.stringify({site,view,options}),before);
 view.projectRates.one.rate=0;
 const blocked=bodyStatusPanel(site,view,options);assert.match(blocked,/supplied seconds · stalled/);assert.doesNotMatch(blocked,/about .*game seconds/);
 delete view.projectRates.one;
 assert.doesNotMatch(bodyStatusPanel(site,view,options),/Listening tissue:|30 game seconds/);
});

test('body summary includes native local tissue work progress without treating all-body stock as local',()=>{
 const html=bodyStatusPanel({id:'hollow',name:'Core',biomass:12},{biomass:900000,localHabitat:{siteId:'hollow',job:{name:'Trace nearby gradient',progress:2,duration:10}},siteRates:{hollow:{localHabitatWork:{rate:1}}}});
 assert.match(html,/Trace nearby gradient: 100% · 2 \/ 10 supplied seconds · about 8 game seconds/);assert.doesNotMatch(html,/900,000/);
});

test('food labels distinguish ground from spendable stores across body and received territory renderers',()=>{
 for(const file of ['body-cutaway-ui.js','campaign-body-history-ui.js','knowledge-presentation-ui.js']){
  const source=readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
  assert.match(source,/Ground food \(unabsorbed\)/,file);assert.doesNotMatch(source,/>Local food[ <]/,file);
 }
});

test('human response guidance uses Human front rather than unsupported legacy relations',()=>{
 const s=createGame();s.microbialOrigin.stage='emerged';s.campaign.act=3;
 const html=detectionStrip(s,{});assert.match(html,/data-tab="life">Review human responses/);assert.doesNotMatch(html,/data-tab="relations"|Review Others/);
 assert.doesNotMatch(readFileSync(new URL('../src/opening-guidance.js',import.meta.url),'utf8'),/Review Others/);
});


test('power request remains distinct from allocated use rather than forcing unequal native accounts to match',()=>{
 const site={id:'hollow',name:'Core',biomass:12},view={siteRates:{hollow:{supply:28,demand:14.45,used:13.23}}};
 const before=JSON.stringify(view),html=bodyStatusPanel(site,view);
 assert.match(html,/Power supplied \/ requested/);assert.match(html,/28 \/ 14.45/);assert.match(html,/header shows actual allocated use, which can be lower/);
 assert.doesNotMatch(html,/28 \/ 13.23/);assert.equal(JSON.stringify(view),before);
});

test('health, local work and blocker precede optional detailed accounts',()=>{
 const h=bodyStatusPanel({id:'a',name:'Core',health:.8},{siteRates:{a:{supply:2,demand:4,maintenanceDeficit:1}}},{tools:'<nav>TOOLS</nav>'});
 assert(h.indexOf('Health 80%')<h.indexOf('TOOLS'));assert(h.indexOf('Maintenance lacks 1 local power')<h.indexOf('TOOLS'));assert(h.indexOf('TOOLS')<h.indexOf('body-local-account'));
});
