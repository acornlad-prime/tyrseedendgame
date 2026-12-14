import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {communityHuntingPanel} from '../src/community-hunting-ui.js';

function model() {
  return {
    label: 'Communities remember', detail: 'Hunts recur; the people and their cases persist.',
    communities: [
      {id: 'station', name: 'Ice station', population: 28, missing: 2, threat: 3, threatLabel: 'Repeated disappearances', threatDetail: 'Two routes now pose a risk.', knowledgeLabel: 'Physical traces', knowledgeDetail: 'A witness has not located the body.', capacity: {supplies: 43, searchCost: 40, canSearch: true, detail: 'One more search can be funded.'}, protections: [{id: 'buddy', label: 'Travel in pairs', active: true}, {id: 'traps', label: 'Trapped outlet', active: false}]},
      {id: 'shelter', name: 'Meltwater shelter', population: 8, missing: 0, threatLabel: 'Quiet', knowledgeLabel: 'No local evidence', capacity: {supplies: 12, searchCost: 40, canSearch: false}, protections: []},
    ],
    opportunity: {caseId: 'case-3', communityId: 'station', communityName: 'Ice station', bodyName: 'Buried body', count: 2, companions: 1, route: 'Paired check along the ice', checkInSeconds: 20, escorted: true, trapped: true, status: 'approach', remaining: 35, observed: true, preparation: {kind: 'ambush', label: 'Concealed restraint', remaining: 10}, actions: [{id: 'direct', label: 'Brace feeding tendrils', description: 'A stronger strike leaves more evidence.', costKg: 10, duration: 30, reason: 'Grow two feeding tendrils first.'}], attackReason: 'Finish preparation before striking.'},
    cases: [
      {id: 'case-1', communityId: 'station', bodyName: 'Buried body', count: 1, missing: 1, status: 'evaded', statusLabel: 'Search lost the physical trail', evidence: {feeding: 0, residue: 0, witness: 0}, searchRemaining: 0, suppliesCommitted: 40, reopenCount: 0, actions: []},
      {id: 'case-2', communityId: 'station', bodyName: 'Buried body', count: 1, missing: 1, status: 'search', statusLabel: 'Funded search', evidence: {feeding: 3, residue: 6, witness: 0}, searchRemaining: 58, suppliesCommitted: 40, reopenCount: 1, actions: [{id: 'purge', label: 'Bury this trail', description: 'Only this case’s physical evidence changes.', costKg: 3, reason: ''}]},
    ],
    escalation: {label: 'Toward convoys and settlements', detail: 'End-of-early-game raids need native formations, transport and a return route.', action: null},
  };
}
const render = (m = model(), selected) => communityHuntingPanel({}, {communityHunting: m}, selected);
const decode = value => value.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

test('renderer is pure and separates actual threat, known evidence and paid capacity', () => {
  const m = model(), before = structuredClone(m), html = render(m);
  assert.deepEqual(m, before);
  for (const text of ['Threat to this community', 'Repeated disappearances', 'Known evidence', 'Physical traces', 'Response capacity', '43 supplies', '40 per search', 'One more search can be funded.', '28 living residents', '2 missing', 'Current funded response:', '58 seconds remaining']) assert.ok(html.includes(text), text);
});

test('only one selected community detail appears and inspection buttons do not issue native actions', () => {
  const html = render(model(), 'shelter');
  assert.equal((html.match(/data-community-detail=/g) || []).length, 1);
  assert.match(html, /data-community-detail="shelter"/);
  assert.doesNotMatch(html, /data-community-opportunity=/);
  assert.match(html, /data-community-inspect="shelter" aria-pressed="true"/);
  assert.match(html, /Another community currently has the next observed opportunity/);
  const buttons = [...html.matchAll(/<button[^>]*data-community-inspect=[^>]*>/g)];
  assert.equal(buttons.length, 2);
  for (const [button] of buttons) assert.doesNotMatch(button, /data-action|data-life-payload/);
});

test('opportunity explains companions, check-ins, route precautions and committed preparation', () => {
  const html = render();
  for (const text of ['2 · 1 companion', 'Paired check along the ice', 'Check-in interval', '20 seconds', '35 seconds', 'The route has an escort.', 'trapped this route', 'Concealed restraint: 10 seconds remaining', 'Paid material is already committed.', 'This route has been observed.', 'Travel in pairs']) assert.ok(html.includes(text), text);
  assert.doesNotMatch(html, /Trapped outlet/);
});

test('gameplay actions pass exact native case payloads with native cost and blocked reasons', () => {
  const html = render();
  const action = html.match(/<button[^>]+data-id="direct"[^>]+>/)[0];
  assert.match(action, /data-action="community-hunt"/);
  assert.match(action, /disabled title="Grow two feeding tendrils first\."/);
  assert.deepEqual(JSON.parse(decode(action.match(/data-life-payload="([^"]+)"/)[1])), {id: 'direct', caseId: 'case-3'});
  assert.match(html, /10 kg biomass · 30 seconds/);
  assert.match(html, /data-case-id="case-2"/);
  assert.match(html, /Burying a physical trail does not erase a missing-person case/);
});

test('older unresolved cases persist in a keyed disclosure instead of being reset', () => {
  const m = model();
  m.cases.unshift({...m.cases[0], id: 'case-0'});
  const html = render(m);
  assert.match(html, /<details class="community-older-cases" data-key="community-older-cases-station"><summary>Earlier cases \(1\)/);
  assert.match(html, /data-community-case="case-0"/);
  assert.match(html, /1 person remains missing · 40 response supplies committed/);
  assert.match(html, /reopened 1 time/);
});

test('live captive choices stay visible even when there are newer cases', () => {
  const m = model();
  m.cases.unshift({...m.cases[0], id: 'held-old', status: 'held', statusLabel: 'A person held alive', actions: [{id: 'process', label: 'Process captive', description: 'Kills this person; raw material must pass through digestion.'}, {id: 'release', label: 'Release alive', description: 'The witness returns with knowledge of the body.'}]});
  const html = render(m);
  assert.match(html, /class="community-hunt-case has-captive" data-key="community-hunt-case-held-old"/);
  assert.ok(html.indexOf('data-community-case="held-old"') < html.indexOf('community-hunt-escalation'));
  assert.match(html, /data-id="process" data-case-id="held-old"/);
  assert.match(html, /data-id="release" data-case-id="held-old"/);
  assert.match(html, /raw material must pass through digestion/);
});

test('next opportunity keeps persistent history visible between hunts', () => {
  const m = model(); m.opportunity = null;
  m.communities[0].nextOpportunityDetail = 'The next paired route opens in 30 seconds.';
  const html = render(m);
  assert.match(html, /next paired route opens in 30 seconds/);
  assert.match(html, /data-community-case="case-2"/);
  assert.match(html, /data-community-case="case-1"/);
  assert.doesNotMatch(html, /data-community-opportunity=/);
});

test('unavailable larger raids never invent a launch button; native actions are preserved when supplied', () => {
  const m = model();
  assert.doesNotMatch(render(m), /data-action="hunger-raid-target"/);
  assert.match(render(m), /End-of-early-game raids need native formations/);
  m.escalation = {label: 'Larger raids', detail: 'Inspect native deployment.', action: 'hunger-raid-target', payload: {id: 'convoy-1'}, actionLabel: 'Inspect this convoy'};
  const html = render(m);
  assert.match(html, /data-action="hunger-raid-target" data-life-payload="\{&quot;id&quot;:&quot;convoy-1&quot;\}"/);
  assert.match(html, /Inspect this convoy/);
});

test('names, descriptive text and JSON payloads are HTML-escaped', () => {
  const m = model(); m.communities[0].name = '<img src=x onerror="bad()">'; m.opportunity.caseId = 'case"<&'; m.opportunity.actions[0].label = '<script>bad()</script>';
  const html = render(m);
  assert.doesNotMatch(html, /<img|<script>/);
  assert.match(html, /&lt;script&gt;/);
  const action = html.match(/<button[^>]+data-id="direct"[^>]+>/)[0];
  assert.deepEqual(JSON.parse(decode(action.match(/data-life-payload="([^"]+)"/)[1])), {id: 'direct', caseId: 'case"<&'});
});

test('hidden, partial and absent models do not expose a fabricated community', () => {
  assert.equal(communityHuntingPanel({}, {}), '');
  assert.equal(communityHuntingPanel({}, {communityHunting: {communities: []}}), '');
  assert.equal(communityHuntingPanel({}, {communityHunting: model(), presentation: {partial: true}}), '');
});

test('responsive stylesheet stays in normal flow with wrapped, touch-sized controls', () => {
  const css = readFileSync(new URL('../src/community-hunting.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /position:\s*(?:sticky|fixed)/);
  assert.match(css, /position:static/);
  assert.match(css, /min-height:44px/);
  assert.match(css, /@media\(max-width:420px\).*grid-template-columns:1fr/);
  assert.match(css, /white-space:normal/);
});


test('unknown community census is not presented as zero or leaked from an unavailable estimate', () => {
  const m = model(); m.communities[0].population = null; m.communities[0].populationKnown = false;
  const html = render(m);
  assert.match(html, /Resident count not yet observed/);
  assert.doesNotMatch(html, /0 living residents|null living residents/);
});

test('each selected community exposes its own route rather than the global primary route', () => {
  const m=model();m.opportunities=[m.opportunity,{...m.opportunity,caseId:'shelter-route',communityId:'shelter',bodyName:'Second heart',route:'Observed shelter route'}];
  const html=render(m,'shelter');assert.match(html,/data-community-opportunity="shelter-route"/);assert.match(html,/Observed shelter route/);assert.doesNotMatch(html,/data-community-opportunity="case-3"/);
});
test('paid military deployments remain visible alongside or instead of local searches', () => {
  const m=model();m.armedResponses=[{communityId:'station',bodyName:'Second heart',status:'committed',remaining:22,cost:30}];
  let html=render(m);assert.match(html,/Search at Buried body: 58 seconds remaining/);assert.match(html,/Armed deployment at Second heart: 22 seconds remaining · 30 supplies paid/);
  m.cases=[];html=render(m);assert.match(html,/Armed deployment/);assert.doesNotMatch(html,/No funded/);
});
test('cancelled paid tissue and bounded retained history are explained without refund claims', () => {
  const m=model();Object.assign(m.cases[0],{capitalState:'lost',spentCapitalKg:11});m.history={shown:64,total:500,omitted:400,archivedAvoided:36};
  const html=render(m);assert.match(html,/11 kg of paid preparation was lost, not refunded/);assert.match(html,/Showing 64 of 500 cases/);assert.match(html,/Missing-person records remain/);
});
test('unfinished preparation at contact is visibly paused and not described as ready', () => {
  const m=model();m.opportunity.preparation.paused=true;
  assert.match(render(m),/Work is paused at contact; unfinished preparation cannot be used/);
});
test('native strategic review explains prerequisites and provides a command navigation without spending', () => {
  const m=model();m.escalation={label:'Settlement operations',detail:'Real native controls.',action:'community-hunt-raid-review',payload:{sourceId:'hollow',siteId:'station'},readinessReason:'Grow a supplied formation first.'};
  const html=render(m);assert.match(html,/Grow a supplied formation first/);assert.match(html,/data-action="community-hunt-raid-review"/);assert.match(html,/data-tab="operations" data-section="campaign-command"/);
});

test('living return travel and exact rescue destinations are not immediate census restoration',()=>{const m=model();Object.assign(m.cases[1],{returnJourney:{status:'blocked',destinationName:'Actual shelter',currentPlace:'Lost body',remaining:45},rescueOptions:[{siteId:'shelter',name:'Actual shelter',label:'Walk to actual shelter',duration:45,action:'community-hunt',payload:{id:'release',caseId:'case-2',destinationId:'shelter'},reason:''}]});const html=render(m);assert.match(html,/People are not counted at the destination until they arrive/);assert.match(html,/Returning elsewhere does not erase/);const b=html.match(/<button[^>]+data-id="release-destination"[^>]+>/)[0];assert.deepEqual(JSON.parse(decode(b.match(/data-life-payload="([^"]+)"/)[1])),{id:'release',caseId:'case-2',destinationId:'shelter'});});

test('archived resolved outcomes alone retain an explicit history and accounting explanation', () => {
  const m=model();m.history={shown:3,total:43,omitted:0,archivedAvoided:0,archivedResolved:40};
  const html=render(m);assert.match(html,/Showing 3 of 43 cases/);assert.match(html,/40 older resolved outcomes are summarized/);assert.match(html,/Missing-person records remain in the account, alongside witness, cost and material totals/);
});


test('living community captives offer exact native neural retention next to existing outcomes',()=>{
 const m=model();m.cases.unshift({id:'held-case',communityId:'station',count:2,missing:2,status:'held',actions:[{id:'process',label:'Process captives'},{id:'release',label:'Release alive'}]});
 const action={source:'community',caseId:'held-case',siteId:'ice',action:'planetary-neural-harvest-local',payload:{source:'community',caseId:'held-case',confirm:true},quote:{ok:true,people:2,retainedKg:90,foodKg:0,minimumMaturationSeconds:90,maturationWorkKg:180,developmentEnergyDemand:1,upkeepEnergyDemand:.16}};
 const view={communityHunting:m,neuralHarvest:{actions:[action,{...action,caseId:'not-visible',payload:{...action.payload,caseId:'not-visible'}}]}},before=structuredClone(view),html=communityHuntingPanel({},view,'station');
 const buttons=[...html.matchAll(/<button[^>]+data-action="planetary-neural-harvest-local"[^>]+>/g)];assert.equal(buttons.length,1);assert.deepEqual(JSON.parse(decode(buttons[0][0].match(/data-life-payload="([^"]+)"/)[1])),action.payload);assert.match(html,/90 kg retained living tissue · 0 kg food/);assert.match(html,/permanently ends the selected independent identities/);assert.match(html,/data-id="process" data-case-id="held-case"/);assert.deepEqual(view,before);
 const other=communityHuntingPanel({},view,'shelter');assert.doesNotMatch(other,/planetary-neural-harvest-local|held-case/);
 action.quote={ok:false,reason:'The actual body lacks native energy.'};assert.match(communityHuntingPanel({},view,'station'),/disabled title="The actual body lacks native energy/);
});
