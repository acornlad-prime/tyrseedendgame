import test from 'node:test';
import assert from 'node:assert/strict';
import {renderMap,renderCampaignMapOverlay} from '../src/visuals.js';

const sites=()=>[
 {id:'a',name:'First body',x:150,y:150,owned:true,discovered:true,neighbors:['b']},
 {id:'b',name:'Second body',x:300,y:180,owned:true,discovered:true,neighbors:['a','c']},
 {id:'c',name:'Known objective',x:450,y:180,discovered:true,neighbors:['b']},
 {id:'d',name:'Independent support',x:180,y:290,owned:true,discovered:true,neighbors:['e']},
 {id:'e',name:'Independent body',x:400,y:300,owned:true,discovered:true,neighbors:['d']},
];
const campaign=()=>({theaters:[{id:'scope',name:'Named scope',fronts:[
 {id:'front-one',name:'First front',sourceId:'b',targetId:'c',supplySiteIds:['a','b'],status:'active',activeOrders:1},
 {id:'front-two',name:'Independent front',sourceId:'e',targetId:'e',supplySiteIds:['d','e'],status:'active',activeOrders:0},
]}]});

test('existing map renders actual projected supply edges and accessible front inspection badges',()=>{
 const html=renderMap({sites:sites(),campaignTheatersView:campaign()});
 assert.match(html,/lh-campaign-supply-route" data-campaign-front="front-one" data-from="a" data-to="b" data-status="active"/);
 assert.match(html,/data-campaign-inspect="front-one" data-campaign-role="Supporting body" data-campaign-status="active" role="button" tabindex="0"/);
 assert.match(html,/data-campaign-inspect="front-one" data-campaign-role="Observed objective"/);
 assert.match(html,/data-campaign-inspect="front-two" data-campaign-role="Source and objective"/);
 assert.match(html,/A command dependency is not territorial control/);
 assert.equal((html.match(/<svg /g)||[]).length,1);
});

test('fog and other map scales never expose hidden dependency edges or objective identities',()=>{
 const list=sites();list[2].discovered=false;list[2].name='SECRET OBJECTIVE';
 const view=campaign();view.theaters[0].fronts[0].supplySiteIds=['a','c','b'];
 const overlay=renderCampaignMapOverlay(list,view);
 assert.doesNotMatch(overlay.routes,/front-one/);
 assert.doesNotMatch(overlay.badges,/SECRET OBJECTIVE|Observed objective/);
 assert.match(overlay.badges,/Supporting body/);
 const partial=renderMap({sites:list,presentation:{partial:true},campaignTheatersView:view});
 assert.doesNotMatch(partial,/data-campaign-inspect|data-campaign-front/);
 assert.deepEqual(renderCampaignMapOverlay(list,{...view,partial:true}),{routes:'',badges:'',legend:''});
 assert.doesNotMatch(renderMap({sites:list.filter(s=>['a','d','e'].includes(s.id)),campaignTheatersView:view}),/data-campaign-inspect="front-one"/);
});

test('severing one projected dependency changes only that front and never invents a shortcut',()=>{
 const original=campaign(),before=renderCampaignMapOverlay(sites(),original);
 const afterSites=sites();afterSites[0].neighbors=[];afterSites[1].neighbors=['c'];
 const interrupted=campaign();interrupted.theaters[0].fronts[0].status='isolated';
 const after=renderCampaignMapOverlay(afterSites,interrupted);
 assert.match(after.routes,/data-campaign-front="front-one"[^>]*data-status="isolated"[^>]*stroke-dasharray="7 5"/);
 assert.match(after.badges,/data-campaign-inspect="front-one"[^>]*data-campaign-status="isolated"/);
 const otherPath=html=>html.match(/<path[^>]*data-campaign-front="front-two"[\s\S]*?<\/path>/)?.[0];
 assert.ok(otherPath(before.routes));assert.equal(otherPath(after.routes),otherPath(before.routes));
 assert.doesNotMatch(after.routes,/data-from="a" data-to="c"/);
});

test('current isolated and withdrawn state is distinct without fabricated territory or raw enemy data',()=>{
 const view=campaign();view.theaters[0].fronts[0].status='isolated';view.theaters[0].fronts[1].status='withdrawn';
 const html=renderMap({sites:sites(),campaignTheatersView:view,campaignTheaters:{secret:'PRIVATE'},forces:{operations:[{name:'SECRET ENEMY'}]}});
 assert.match(html,/data-status="isolated"[^>]*stroke-dasharray="7 5"/);
 assert.match(html,/data-status="withdrawn"[^>]*stroke-dasharray="2 6"/);
 assert.doesNotMatch(html,/PRIVATE|SECRET ENEMY|campaign-territory|campaign-border/);
 assert.match(html,/Open this front in Campaign command/);
});

test('names and front identifiers remain escaped in SVG attributes and labels',()=>{
 const view=campaign();view.theaters[0].fronts[0].id='bad" onclick="alert(1)';view.theaters[0].fronts[0].name='<script>bad</script>';
 const overlay=renderCampaignMapOverlay(sites(),view);
 assert.doesNotMatch(overlay.badges,/<script>|data-campaign-inspect="bad" onclick=/);
 assert.match(overlay.badges,/&lt;script&gt;bad&lt;\/script&gt;/);
 assert.match(overlay.badges,/bad&quot; onclick=&quot;alert\(1\)/);
});


test('projected explicit supply paths survive omitted generic map adjacency without inferring new edges',()=>{
 const list=sites().map(s=>({...s,neighbors:[]})),overlay=renderCampaignMapOverlay(list,campaign());
 assert.match(overlay.routes,/data-campaign-front="front-one" data-from="a" data-to="b"/);
 assert.doesNotMatch(overlay.routes,/data-from="b" data-to="c"/);
 assert.equal((overlay.routes.match(/class="lh-campaign-supply-route"/g)||[]).length,2);
});

test('gateway tract label separates historic affected area from currently maintained paid tissue',()=>{
 const view=campaign(),front=view.theaters[0].fronts[0];
 front.domainJobs=[
  {id:'maintained',status:'returned',effective:true,maintainedSeconds:140,affectedArea:.25,frontCapital:120},
  {id:'new',status:'working',effective:true,maintainedSeconds:30,affectedArea:.1,frontCapital:50},
  {id:'lost',status:'lost',effective:false,maintainedSeconds:0,affectedArea:.4,frontCapital:0},
 ];
 const before=structuredClone(view),overlay=renderCampaignMapOverlay(sites(),view);
 assert.match(overlay.badges,/0.75 km² actually affected/);
 assert.match(overlay.badges,/0.25 km² sustained by 120 kg of maintained paid front tissue/);
 assert.match(overlay.badges,/class="lh-campaign-tract-label"[^>]*>M 0.25 km² · 120 kg paid tissue/);
 assert.match(overlay.badges,/Historical affected ground is not current ownership/);
 assert.deepEqual(view,before);
 front.domainJobs[0].effective=false;
 const lost=renderCampaignMapOverlay(sites(),view);
 assert.match(lost.badges,/0.75 km² actually affected. 0 km² sustained by 0 kg/);
 assert.doesNotMatch(lost.badges,/0.25 km² sustained/);
});

test('only explicitly observed opposition locations appear, with unknown strength and supply preserved',()=>{
 const view=campaign();view.theaters[0].fronts[0].opposition=[
  {id:'observed',observedSiteIds:['b'],status:'fighting',groupCount:2,strengthKnown:false,supplyKnown:false,supplied:true,sourceName:'PRIVATE SOURCE'},
  {id:'unlocated',status:'moving',sourceId:'a',targetId:'b',groupCount:30},
  {id:'hidden',observedSiteIds:['secret'],status:'moving',groupCount:99},
 ];
 const overlay=renderCampaignMapOverlay(sites(),view);
 assert.equal((overlay.badges.match(/class="lh-campaign-badge lh-campaign-opposition"/g)||[]).length,1);
 assert.match(overlay.badges,/data-observed-site="b"/);
 assert.match(overlay.badges,/total strength unknown; supply unknown/);
 assert.doesNotMatch(overlay.badges,/PRIVATE SOURCE|30 groups|99 groups|data-observed-site="a"|data-observed-site="secret"/);
 assert.match(overlay.badges,/Observed: 1 operation/);
});

test('dense shared gateways show the selected front and bounded aggregates instead of overlapping all fronts',()=>{
 const template=campaign().theaters[0].fronts[0];
 const view={selectedFrontId:'dense-37',theaters:[{id:'dense',fronts:Array.from({length:48},(_,i)=>({...template,id:`dense-${i}`,name:`Front ${i}`}))}]};
 const overlay=renderCampaignMapOverlay(sites(),view);
 assert.equal((overlay.badges.match(/class="lh-campaign-badge"/g)||[]).length,2,'One displayed front at source and objective');
 assert.equal((overlay.badges.match(/lh-campaign-aggregate/g)||[]).length,2);
 assert.equal((overlay.badges.match(/data-campaign-count="48"/g)||[]).length,2);
 assert.equal((overlay.badges.match(/data-campaign-inspect="dense-37"/g)||[]).length,2);
 assert.match(overlay.badges,/\+47 fronts/);
 assert.equal((overlay.routes.match(/lh-campaign-supply-route/g)||[]).length,1);
 assert.match(overlay.routes,/data-campaign-front="dense-37"/);
 assert.ok(overlay.badges.length<4500,'Dense front count does not expand into dozens of overlapping marker nodes');
});

test('a shared source/objective retains the selected front once and aggregates opposition once',()=>{
 const f=campaign().theaters[0].fronts[1],enemy={id:'same-operation',observedSiteIds:['e'],status:'holding',groupCount:1,strengthKnown:true,supplyKnown:true,supplied:false};
 const view={selectedFrontId:'chosen',theaters:[{fronts:[{...f,id:'first',opposition:[enemy]},{...f,id:'chosen',opposition:[enemy]}]}]};
 const overlay=renderCampaignMapOverlay(sites(),view);
 assert.equal((overlay.badges.match(/data-campaign-role="Source and objective"/g)||[]).length,1);
 assert.match(overlay.badges,/data-campaign-inspect="chosen" data-campaign-role="Source and objective"/);
 assert.match(overlay.badges,/Observed: 1 operation/);
 assert.match(overlay.badges,/1 groups; supply depleted/);
});
