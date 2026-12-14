import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryInvasionPanel,planetaryInvasionFormPayload,planetaryNeuralConstructionPresets} from '../src/planetary-invasion-ui.js';
import {planetaryStarterBudgetPanel} from '../src/planetary-starter-budget-ui.js';
import {createInvasionDraftStore} from '../src/invasion-drafts.js';
import {createPlanetaryMetabolism} from '../src/planetary-metabolism.js';
import {planetaryNeuralSupportQuote,PLANETARY_NEURAL_SUPPORT as C} from '../src/planetary-neural-support.js';

// Read real rendered form attributes and inputs. The small DOM adapter only
// supplies the selectors used by the existing draft store and payload parser.
// No browser, native progression or independent invented form schema is used.
const decode=x=>x.replace(/&(amp|lt|gt|quot|#39);/g,(_,key)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"})[key]);
const attributes=text=>Object.fromEntries([...text.matchAll(/([\w-]+)="([^"]*)"/g)].map(([,key,value])=>[key,decode(value)]));
function renderedForm(html,id){
 const opens=[...html.matchAll(/<div\b([^>]*)>/g)],matches=opens.filter(m=>attributes(m[1])['data-invasion-form-id']===id);
 assert.equal(matches.length,1,`Rendered form ${id} must be unique`);const open=matches[0];
 assert.ok(open,`Rendered form ${id} must exist`);
 const attrs=attributes(open[1]);let depth=1,end=-1;const tags=/<\/?div\b[^>]*>/g;tags.lastIndex=open.index+open[0].length;
 for(let tag;(tag=tags.exec(html));){depth+=tag[0].startsWith('</')?-1:1;if(!depth){end=tag.index;break;}}
 assert.ok(end>open.index,'Rendered form must close');
 const body=html.slice(open.index+open[0].length,end),form={dataset:{invasionFormId:attrs['data-invasion-form-id'],invasionForm:attrs['data-invasion-form'],invasionBase:attrs['data-invasion-base']}};
 form.fields=[...body.matchAll(/<input\b([^>]*)>/g)].map(m=>attributes(m[1])).filter(a=>a['data-invasion-field']).map(a=>({dataset:{invasionField:a['data-invasion-field']},value:a.value,checked:false,type:a.type,tagName:'INPUT',closest:()=>form}));
 form.querySelectorAll=selector=>selector==='[data-invasion-field]'?form.fields:[];form.field=name=>{const field=form.fields.find(f=>f.dataset.invasionField===name);assert.ok(field,`Actual input ${name} must exist`);return field;};return form;
}
const root=forms=>({querySelectorAll:selector=>selector==='[data-invasion-field]'?forms.flatMap(f=>f.fields):[]});
function model({id='eu_atlantic',reserve=1e6,demand=220,support=10}={}){const t={id,name:'Selected body',tissueKg:100,reserveKg:reserve,availableReserveKg:reserve,roles:{freight:50,synapse:50},neighborIds:[],namedSites:[]},h={id,humanRetainedEquivalentMinds:10,supportEquivalentMinds:support,effectiveEquivalentMinds:10},v={visible:true,active:true,theaters:[t],neuralSupport:{coefficients:C,holders:[h]},cognition:{attention:{components:[{id:'local',holderIds:[id],demand,capacity:20}]}}};return {v,t};}
const neuralForms=m=>{const html=planetaryInvasionPanel(m.v,{selectedId:m.t.id});return ['support','cortex'].map(kind=>renderedForm(html,`neural-${kind}-${m.t.id}`));};

for(const kind of ['support','cortex'])test(`real ${kind} form preserves edited amount across changed suggestions and optional placement`,()=>{
 const m=model(),owner={},drafts=createInvasionDraftStore(),first=neuralForms(m).find(f=>f.dataset.invasionFormId===`neural-${kind}-${m.t.id}`),edited='98765.4321';
 first.field('amountKg').value=edited;drafts.remember(first.field('amountKg'),owner);
 m.t.reserveKg=m.t.availableReserveKg=500000;const changed=neuralForms(m);assert.notEqual(changed.find(f=>f.dataset.invasionFormId===first.dataset.invasionFormId).field('amountKg').value,edited);drafts.restore(root(changed),owner,{refresh:true});assert.equal(changed.find(f=>f.dataset.invasionFormId===first.dataset.invasionFormId).field('amountKg').value,edited);
 m.v.cognition.attention.components[0].demand=20;const optionalHtml=planetaryInvasionPanel(m.v,{selectedId:m.t.id});assert.match(optionalHtml,/Custom neural expansion · optional/);const optional=renderedForm(optionalHtml,first.dataset.invasionFormId);drafts.restore(root([optional]),owner,{refresh:true});assert.equal(optional.field('amountKg').value,edited);
 m.v.cognition.attention.components[0].demand=220;const returned=neuralForms(m);drafts.restore(root(returned),owner,{refresh:true});const selected=returned.find(f=>f.dataset.invasionFormId===first.dataset.invasionFormId),actual=planetaryInvasionFormPayload(selected.field('amountKg'));assert.equal(actual.payload.amountKg,Number(edited));assert.equal(actual.payload.holderId,m.t.id);assert.equal(actual.action,kind==='support'?'planetary-neural-support-grow':'planetary-neural-cortex-grow');
 const s={elapsed:1000,sites:[]};s.planetaryMetabolism=createPlanetaryMetabolism(s);s.planetaryMetabolism.nodes[m.t.id]={theaterId:m.t.id,roles:{freight:1e6,synapse:1e6},reserveKg:1e12,fuelKg:1e12,operatingFactor:1,broods:[]};const before=JSON.stringify(s),q=planetaryNeuralSupportQuote(s,actual.action,actual.payload);assert.equal(q.ok,true,q.reason);assert.equal(q.amountKg,Number(edited));assert.equal(JSON.stringify(s),before);
});

test('real neural drafts remain separate for different holders',()=>{const drafts=createInvasionDraftStore(),owner={},a=neuralForms(model())[0];a.field('amountKg').value='999.125';drafts.remember(a.field('amountKg'),owner);const b=neuralForms(model({id:'eu_central'}))[0],before=b.field('amountKg').value;drafts.restore(root([b]),owner,{refresh:true});assert.equal(b.field('amountKg').value,before);});

test('actual neural panel suppresses negligible marginal display without changing planner arithmetic',()=>{const m=model({demand:40,support:10+2.683e-11}),before=JSON.stringify(m),p=planetaryNeuralConstructionPresets(m.v,m.t);assert.ok(p.presets.find(p=>p.id==='cortex').marginalEquivalentMinds>0);const html=planetaryInvasionPanel(m.v,{selectedId:m.t.id});assert.doesNotMatch(html,/0\.00000000002683|0\.00000000005366/);assert.match(html,/Once mature and supplied: \+0 attention/);assert.equal(JSON.stringify(m),before);});

function seedModel(cap=100){const id='eu_atlantic';return {id,tissueKg:100,commitment:'hold',starterBudget:{offers:[{id:'refit',action:'planetary-metabolism-allocate',payload:{theaterId:id,profile:'balanced'},quote:{ok:true,movedKg:10,costKg:1}},{id:'seed',action:'planetary-metabolism-harvest',payload:{theaterId:id,commitment:'resupply',maxSourceKg:cap,confirm:true},quote:{ok:true,costKg:1}}],missingRoles:[],seedCapBasis:'Authored editable example.',reserveKg:1e6,reserveFloorKg:0,availableReserveKg:1e6,reserveFloorShortfallKg:0,fuelKg:1e5,sourceKg:1e6}};}
const seedForm=t=>renderedForm(planetaryStarterBudgetPanel({},t),`starter-seed-${t.id}`);
test('actual seed cap draft survives changing suggestions and paid-order disappearance without changing commitment context',()=>{
 const drafts=createInvasionDraftStore(),owner={},t=seedModel(),a=seedForm(t),edited='1234.56789';a.field('maxSourceKg').value=edited;drafts.remember(a.field('maxSourceKg'),owner);
 t.starterBudget.offers[1].payload.maxSourceKg=200;const b=seedForm(t);drafts.restore(root([b]),owner,{refresh:true});assert.equal(b.field('maxSourceKg').value,edited);
 t.standingHarvest={enabled:true,limitKg:200,processedKg:10};t.commitment='resupply';assert.doesNotMatch(planetaryStarterBudgetPanel({},t),/data-invasion-review="starter-seed-/);t.standingHarvest.enabled=false;t.starterBudget.offers[1].payload.maxSourceKg=300;const returned=seedForm(t);drafts.restore(root([returned]),owner,{refresh:true});assert.equal(returned.field('maxSourceKg').value,edited);
 const actual=planetaryInvasionFormPayload(returned.field('maxSourceKg'));assert.deepEqual(actual.payload,{theaterId:t.id,commitment:'resupply',confirm:true,maxSourceKg:Number(edited)});
 t.starterBudget.offers[1].payload.commitment='expand';const differentContext=seedForm(t);drafts.restore(root([differentContext]),owner,{refresh:true});assert.equal(differentContext.field('maxSourceKg').value,'300');
});
