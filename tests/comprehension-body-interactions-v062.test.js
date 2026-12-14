import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdtemp,rm,mkdir,symlink} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {restoreGame,getView,act,advanceRealtime,realtimeStepSeconds} from '../src/engine.js';
import {microbialOriginPanel} from '../src/microbial-origin-ui.js';
import {localOrganismPanel} from '../src/local-organism-ui.js';
import {distributedBodyPanel} from '../src/distributed-body-ui.js';
import {livingBodyNetworkPanel} from '../src/living-organism-ui.js';
import {compactSections} from '../src/compact-navigation-ui.js';
import {loadInputs,sha256} from '../scripts/verify-gameplay-v061.mjs';
import {BODY_INTERACTION_CHECKS,pendingBodyInteractionChecks,tissueRemodelCompleted,loadBodyInteractionResume,openPaidAdultMoltForm} from '../scripts/helpers/comprehension-body-interactions-v062.mjs';

const opening=async id=>{
 const catalog=JSON.parse(await readFile('tests/fixtures/cellular-opening/reactive-catalog.json'));
 const row=catalog.checkpoints.find(r=>r.id===`earned-v4-${id}-20261022`),bytes=await readFile(row.path),proof=await readFile(row.provenancePath);
 assert.equal(row.kind,'earned');assert.equal(sha256(bytes),row.sha256);assert.equal(sha256(proof),row.provenanceSha256);assert.deepEqual(JSON.parse(proof).assistance,[]);
 return restoreGame(JSON.parse(bytes));
};
test('earned mid-remodel exposes every feeding priority and exact browser payloads',async()=>{
 const s=await opening('specialist-mid-remodel');assert(act(s,'pause').ok);const job=s.microbialOrigin.physiology.jobs.find(j=>j.status==='building');assert(job);
 for(const id of ['reserve','growth','sense','conceal','rest']){
  assert(act(s,'life-microbe-allocation',{id}).ok);const v=getView(s),html=microbialOriginPanel(s,v);
  assert.equal(v.microbialOrigin.allocation,id);assert.equal(s.microbialOrigin.physiology.jobs[0].cost,job.cost);assert.equal(job.progress,1);
  assert(html.includes('data-key="micro-feeding-controls"'));assert(html.includes('data-micro-help="tissue"'));assert(html.includes('data-micro-help="priority"'));
  assert(html.includes(`&quot;id&quot;:&quot;${id}&quot;`));assert.equal(s.elapsed,289);
 }
});
test('earned late source contains real inspection, replacement and per-body draft controls',async()=>{
 const {fixtures}=await loadInputs(),f=fixtures['sector-post'];assert.equal(f.provenance.kind,'earned-source-current-native-continuation');
 const s=restoreGame(f.state);for(const id of ['hollow','city']){
  s.selectedSite=id;const v=getView(s),draft=distributedBodyPanel(s,v);
  assert(draft.includes(`data-key="body-instinct-${id}"`));assert(draft.includes('data-instinct-field="budget"'));
 }
 s.selectedSite='hollow';const v=getView(s),local=localOrganismPanel(s,v,null,null,{compact:true});
 for(const id of ['feeding','digestion','transport'])assert(local.includes(`data-local-organ="${id}"`));
 assert(livingBodyNetworkPanel(v,'hollow').includes('data-living-molt="hollow"'));
 assert(act(s,'living-body-molt',{siteId:'hollow',fromOrganId:'feeder',organId:'senses',confirm:true}).ok);
 const job=s.livingBodyNetwork.jobs.at(-1);assert.equal(job.status,'building');assert.equal(job.progress,0);assert.equal(job.duration,24);
 assert.equal(s.sites.find(t=>t.id==='hollow').organs.feeder,5,'A committed molt has not magically completed or removed its paid source tissue');
});

test('remodel completion follows the actual paid microbial physiology job',async()=>{
 const s=await opening('specialist-mid-remodel'),expected=structuredClone(s.microbialOrigin.physiology.jobs.find(j=>j.status==='building'));
 assert(expected);assert.equal(tissueRemodelCompleted(s,expected),false);
 const start=s.elapsed;if(s.paused)assert(act(s,'pause').ok);
 for(let i=0;i<80&&!tissueRemodelCompleted(s,expected);i++){
  assert(!s.event&&!s.lifeStory?.pending&&!s.ending&&!s.paused);
  advanceRealtime(s,realtimeStepSeconds(s));
 }
 assert.equal(s.elapsed-start,19);assert(tissueRemodelCompleted(s,expected));
 assert.equal(s.microbialOrigin.physiology.plan,'digestive');assert.deepEqual(s.microbialOrigin.physiology.shares,[.55,.25,.12,.08]);
 const job=s.microbialOrigin.physiology.jobs.find(j=>j.startedAt===expected.startedAt);
 assert.equal(job.cost,expected.cost);assert.equal(job.completedAt,308);assert.equal(job.status,'completed');
 assert.equal(tissueRemodelCompleted(s,{...expected,cost:expected.cost+1}),false,'A different or invented job does not count');
 const html=microbialOriginPanel(s,getView(s));assert(html.includes('<strong>Digestion 55%</strong>'));
});

test('resume selects failed or unreached checks while retaining the exact five successes',()=>{
 const successful=['opened-first-use-tooltip','all-feeding-priority-tradeoffs','running-settings-resumes-same-context','draft-close-reopen-body-isolation','opened-work-priority-change'];
 const prior={checks:Object.keys(BODY_INTERACTION_CHECKS).map(name=>({name,passed:successful.includes(name)}))};
 assert.deepEqual(pendingBodyInteractionChecks(prior),['actual-screen-unlock','paid-remodel-completion','installed-and-damaged-local-anatomy','paid-adult-remodel-interruption','research-completion-prompt']);
 assert.deepEqual(pendingBodyInteractionChecks(),Object.keys(BODY_INTERACTION_CHECKS));
 assert.deepEqual(pendingBodyInteractionChecks({checks:Object.keys(BODY_INTERACTION_CHECKS).map(name=>({name,passed:true}))}),[]);
});

test('resume validates immutable report/input/artifact bytes and runtime, then rebases only artifact references',async()=>{
 const root=await mkdtemp(join(tmpdir(),'lh-body-resume-unit-'));
 try{
  const build={release:'0.63.0',sourceSha256:'source',assetSha256:'asset',assetPath:'assets/asset',manifestSha256:'manifest',recipe:{helper:'old'}},s=await opening('specialist-mid-remodel');
  const input=JSON.stringify(s),png=Buffer.from('unit-test artifact, not browser evidence');
  await writeFile(join(root,'body-input-remodel.json'),input);await writeFile(join(root,'retained-failure.png'),png);
  const prior={kind:'v062-body-interaction-gaps',build,checks:[{name:'opened-first-use-tooltip',passed:true},{name:'paid-remodel-completion',passed:false}],inputs:[{id:'remodel',artifactPath:'body-input-remodel.json',sha256:sha256(input)}],artifacts:[{path:'body-input-remodel.json',sha256:sha256(input)},{path:'retained-failure.png',sha256:sha256(png)}],preparationBlockers:[]};
  const bytes=JSON.stringify(prior),resumeFrom=join(root,'body-result.json');await writeFile(resumeFrom,bytes);
  const args={resumeFrom,out:join(root,'unused-fresh-output'),build:{...build,recipe:{helper:'new'}},retainedArtifactPrefix:'../retained/body/'};
  const resumed=await loadBodyInteractionResume(args);
  assert.equal(resumed.identity.sha256,sha256(bytes));assert.deepEqual(resumed.inputs.remodel.state,JSON.parse(input));
  assert.deepEqual(resumed.identity.successfulChecks,['opened-first-use-tooltip']);assert(!resumed.identity.retryChecks.includes('opened-first-use-tooltip'));
  assert.deepEqual(resumed.rebase({png:'retained-failure.png',text:'This retained-failure.png is prose'}),{png:'../retained/body/retained-failure.png',text:'This retained-failure.png is prose'});
  assert.equal(await readFile(resumeFrom,'utf8'),bytes);assert.deepEqual(await readFile(join(root,'retained-failure.png')),png);
  await assert.rejects(loadBodyInteractionResume({...args,build:{...build,sourceSha256:'changed'}}),/exact original runtime/);
  await writeFile(join(root,'retained-failure.png'),'changed');
  await assert.rejects(loadBodyInteractionResume(args),/Retained bytes changed/);
 }finally{await rm(root,{recursive:true,force:true});}
});

// A small structural parser for trusted generated test markup. It never executes
// UI or starts a browser, and records actual nesting rather than source selectors.
function markupTree(html){
 const root={tag:'root',attrs:{},children:[]},stack=[root];let end=0;
 for(const m of html.matchAll(/<\/?[A-Za-z][^>]*>/g)){
  stack.at(-1).text=(stack.at(-1).text||'')+html.slice(end,m.index);end=m.index+m[0].length;
  const token=m[0],tag=token.match(/^<\/?([\w:-]+)/)[1].toLowerCase();
  if(token.startsWith('</')){assert.equal(stack.at(-1).tag,tag);stack.pop();continue;}
  const attrs=Object.fromEntries([...token.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
  const node={tag,attrs,children:[],parent:stack.at(-1)};stack.at(-1).children.push(node);
  if(!/\/>$/.test(token)&&!['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'].includes(tag))stack.push(node);
 }
 assert.equal(stack.length,1);return root;
}
function findMarkup(node,predicate){return [...(predicate(node)?[node]:[]),...node.children.flatMap(child=>findMarkup(child,predicate))];}

test('earned paid-molt form is inside a lazy outer disclosure and its own named inner disclosure',async()=>{
 const {fixtures}=await loadInputs(),state=restoreGame(fixtures['sector-post'].state),view=getView(state);
 const rows=[{id:'body-arrangements',title:'Living anatomy & senses',html:()=>livingBodyNetworkPanel(view,'hollow')}];
 const closed=markupTree(compactSections(rows,'Organism sections',new Set()));
 assert.equal(findMarkup(closed,n=>n.attrs['data-living-molt']==='hollow').length,0,'The form is absent until the public lazy disclosure renders');
 const tree=markupTree(compactSections(rows,'Organism sections',new Set(['body-arrangements-details'])));
 const forms=findMarkup(tree,n=>n.attrs['data-living-molt']==='hollow');assert.equal(forms.length,1);
 const form=forms[0],disclosure=form.parent;assert.equal(disclosure.tag,'details');
 assert.equal(disclosure.children[0].tag,'summary');assert.equal(disclosure.children[0].text,'Preview paid growth and interruption');
 assert.equal(disclosure.parent.attrs['data-key'],'living-body-network');
 const outer=disclosure.parent.parent.parent;assert.equal(outer.tag,'details');assert.equal(outer.attrs['data-key'],'body-arrangements-details');assert.equal(outer.attrs['data-lazy-disclosure'],'body-arrangements-details');
 assert.deepEqual(findMarkup(form,n=>n.tag==='select').map(n=>n.attrs.name),['sourceOrgan','targetOrgan']);
 assert.equal(findMarkup(form,n=>n.attrs['data-action']==='living-body-review-molt').length,1);
});

test('paid-molt opening awaits lazy attachment before looking up the inner public disclosure',async()=>{
 const events=[],outerDom={tagName:'DETAILS',open:false},innerDom={open:false};let attached=false;
 const source={waitFor:async options=>{assert.equal(options.state,'visible');assert(innerDom.open);events.push('source visible');}};
 const innerSummary={innerText:async()=> 'Preview paid growth and interruption',click:async()=>{innerDom.open=true;events.push('inner summary clicked');}};
 const inner={evaluate:async fn=>fn(innerDom),locator:selector=>{assert.equal(selector,':scope > summary');return innerSummary;}};
 const form={waitFor:async options=>{assert.equal(options.state,'attached');assert(outerDom.open);attached=true;events.push('form attached after lazy render');},locator:selector=>{assert(attached,'Do not inspect form ancestry before the lazy render');if(selector==='xpath=ancestor::details[1]')return inner;assert.equal(selector,'[name="sourceOrgan"]');return source;}};
 const outer={evaluate:async fn=>fn(outerDom),locator:selector=>{if(selector==='xpath=ancestor::details')return {all:async()=>[]};if(selector===':scope > summary')return {click:async()=>{outerDom.open=true;events.push('outer summary clicked');}};assert.equal(selector,'[data-living-molt="hollow"]');return form;}};
 const page={locator:selector=>{assert.equal(selector,'[data-key="body-arrangements-details"]');return outer;}};
 assert.equal(await openPaidAdultMoltForm(page,'hollow'),form);
 assert.deepEqual(events,['outer summary clicked','form attached after lazy render','inner summary clicked','source visible']);
});

test('nested resume accepts only paths inside an explicit sealed evidence root',async()=>{
 const root=await mkdtemp(join(tmpdir(),'lh-body-nested-resume-unit-'));
 try{
  const sealed=join(root,'attempt2'),priorDir=join(sealed,'body-resume'),originalDir=join(sealed,'retained','body');
  await mkdir(priorDir,{recursive:true});await mkdir(originalDir,{recursive:true});
  const build={release:'0.63.0',sourceSha256:'source',assetSha256:'asset',assetPath:'assets/asset',manifestSha256:'manifest'};
  const input=JSON.stringify(await opening('specialist-mid-remodel')),inputPath='../retained/body/body-input-remodel.json',originalReport=JSON.stringify({kind:'original-unit-report'});
  await writeFile(join(originalDir,'body-input-remodel.json'),input);await writeFile(join(originalDir,'body-result.json'),originalReport);
  const prior={kind:'v062-body-interaction-gaps',build,checks:Object.keys(BODY_INTERACTION_CHECKS).map(name=>({name,passed:name!=='paid-adult-remodel-interruption'})),inputs:[{id:'remodel',artifactPath:inputPath,sha256:sha256(input)}],artifacts:[{path:inputPath,sha256:sha256(input)},{path:'../retained/body/body-result.json',sha256:sha256(originalReport)}],preparationBlockers:[]};
  const resumeFrom=join(priorDir,'body-result.json'),bytes=JSON.stringify(prior);await writeFile(resumeFrom,bytes);
  const args={resumeFrom,out:join(root,'fresh-output'),build,retainedArtifactPrefix:'../attempt2/body-resume/'};
  await assert.rejects(loadBodyInteractionResume(args),/explicit sealed evidence root/);
  const result=await loadBodyInteractionResume({...args,evidenceRoot:sealed});
  assert.deepEqual(result.identity.retryChecks,['paid-adult-remodel-interruption']);assert.equal(result.identity.successfulChecks.length,9);
  assert.equal(result.artifacts.find(x=>x.sha256===sha256(input)).path,'../attempt2/retained/body/body-input-remodel.json');
  assert.equal(await readFile(resumeFrom,'utf8'),bytes);assert.equal(await readFile(join(originalDir,'body-result.json'),'utf8'),originalReport);
  const changedBuild={...build,sourceSha256:'changed-source',assetSha256:'changed-asset',assetPath:'assets/changed',manifestSha256:'changed-manifest'},rerunChecks=['installed-and-damaged-local-anatomy'];
  await assert.rejects(loadBodyInteractionResume({...args,evidenceRoot:sealed,build:changedBuild,retainedBuild:build,rerunChecks}),/verified source bridge/);
  const sourceBridge={fromSourceSha256:build.sourceSha256,toSourceSha256:changedBuild.sourceSha256,sha256:'a'.repeat(64),description:'One verified public inspector landing handler'};
  const bridged=await loadBodyInteractionResume({...args,evidenceRoot:sealed,build:changedBuild,retainedBuild:build,sourceBridge,rerunChecks});
  assert.deepEqual(bridged.identity.retryChecks,['installed-and-damaged-local-anatomy','paid-adult-remodel-interruption']);assert.equal(bridged.identity.successfulChecks.length,8);
  assert.equal(bridged.identity.build.sourceSha256,'source');assert.deepEqual(bridged.identity.sourceBridge,sourceBridge);assert.deepEqual(bridged.identity.affectedRerunChecks,rerunChecks);
  await assert.rejects(loadBodyInteractionResume({...args,evidenceRoot:sealed,build:changedBuild,retainedBuild:build,sourceBridge:{...sourceBridge,toSourceSha256:'wrong'},rerunChecks}));
  await writeFile(join(root,'outside.json'),input);await symlink(join(root,'outside.json'),join(priorDir,'escape.json'));
  const escaped={...prior,artifacts:[{path:'escape.json',sha256:sha256(input)}]};await writeFile(resumeFrom,JSON.stringify(escaped));
  await assert.rejects(loadBodyInteractionResume({...args,evidenceRoot:sealed}),/explicit sealed evidence root/);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('earned damaged-route capture opens its own condition card, not the healthy Body header',async()=>{
 const {fixtures}=await loadInputs(),state=restoreGame(fixtures['sector-post'].state),view=getView(state);
 const damaged=view.localHabitat.nodes.filter(n=>n.known!==false&&n.connected&&n.health<.995).sort((a,b)=>a.health-b.health)[0];assert(damaged);assert.equal(damaged.id,'borehole');
 const tree=markupTree(localOrganismPanel(state,view,damaged.id,null,{compact:true})),cards=findMarkup(tree,n=>n.attrs.id===`local-source-${damaged.id}`);assert.equal(cards.length,1);
 const condition=findMarkup(cards[0],n=>n.attrs['data-key']===`local-maintenance-${damaged.id}`);assert.equal(condition.length,1);assert.equal(condition[0].children[0].text,'Source conditions & route care');
 const labels=findMarkup(condition[0],n=>n.tag==='dt'),values=findMarkup(condition[0],n=>n.tag==='dd'),index=labels.findIndex(n=>n.text==='Connection health');assert(index>=0);assert.equal(values[index].text,`${Math.round(damaged.health*100)} / 100`);assert.equal(values[index].text,'99 / 100');
});
