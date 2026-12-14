#!/usr/bin/env node
/** Auditable string-site inventory. Never executes game code. Node 22 bundled Acorn. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
const REFS={v073:'01e25a43848cff5fd23c08deccbd65b3d83e8a51',v072:'5d12876404dcb6bdd69333d8ef05b1f2663cd2cc'};
const sandbox={exports:{},module:{}};vm.runInNewContext(process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'],sandbox);const {parse}=sandbox.exports;
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:128*1024*1024});
const hash=s=>createHash('sha256').update(s).digest('hex');
const normalize=s=>s.replace(/<[^>]*>/g,' ').replace(/&(?:[a-z]+|#\d+);/gi,' ').replace(/\s+/g,' ').trim();
const words=s=>(s.replace(/\{(?:value|expr:\d+)\}/g,' ').match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)||[]).length;
const applicable=new Set(['story','player_explanation','ui_copy','unresolved_prose']);
const categories={story:'Narrative field or scene helper argument; fictional action, reaction, voice or setting.',player_explanation:'Human-written descriptions, rules, requirements and status explanations. INCLUDED in applicable prose.',ui_copy:'Player labels, titles, accessibility text and UI-rendered prose. INCLUDED in applicable prose.',unresolved_prose:'Conservative readable-string fallback needing editorial review. INCLUDED, never silently discarded.',developer_constraint:'Explicit authoring contracts, news publication metadata, artwork production prompts. Not player narrative; retained separately.',mechanical_data:'Identifiers, selectors, URLs, paths or non-prose strings. Retained in full inventory.',generated_mirror:'Exact source-backed duplicate with canonical entry key; counted once at authoring source.'};
function classify(e){
 const {file,field,route,text}=e;
 if(/ACTION_SEMANTICS/.test(route)||['proof','requiredProof','extraProof','triggerIntent','revisitCondition','design_hooks','prerequisites','suppress_if','human_knowledge','expiry','nativeBinding','prompt','negative_prompt','negativePrompt'].includes(field))return ['developer_constraint','Explicit authoring/publication/production contract field'];
 if(file.startsWith('content/art/')&&!['title','alt','caption','description'].includes(field))return ['developer_constraint','Artwork production metadata (player titles/alt/captions retained)'];
 if(words(text)<2||!/[a-zA-Z]{2}/.test(text)||/^(?:https?:|data:|\.\.?\/)/.test(text)||(!/\s/.test(text)))return ['mechanical_data','Non-prose identifier/path or fewer than two words'];
 if(['body','outcome','opening','reaction','response','dilemma','identity','epilogue','dialogue','quote','aftermath','ending','narrative','scene','perspective','outcomeIntent','consequence','optionalDetail'].includes(field)&&!/-ui\.js$/.test(file))return ['story',`Narrative field: ${field}`];
 if(/\/call:(?:option|development)\/arguments\[(?:2|4)\]/.test(route))return ['story','Authored description/reaction helper-call argument'];
 if(['description','summary','detail','reason','hint','requirement','requirements','effectText','disabledReason','warning','message','geology','help','tooltip','intent'].includes(field))return ['player_explanation',`Human-written explanation field: ${field}`];
 if(['title','headline','label','name','alt','caption','eyebrow','signature'].includes(field)||/-ui\.js$/.test(file)||/<(?:div|p|span|button|section)\b/.test(e.raw))return ['ui_copy','Player-facing label/accessibility or rendering context'];
 return ['unresolved_prose','Readable text without a sufficiently specific field rule; retained for review'];
}
function extract(code,file,json=false){
 const ast=parse(json?'('+code+'\n)':code,{ecmaVersion:'latest',sourceType:'module',locations:true});const entries=[];const helpers=new Map();
 function discover(n){if(!n||typeof n!=='object')return;let name,fn;if(n.type==='VariableDeclarator'&&['ArrowFunctionExpression','FunctionExpression'].includes(n.init?.type)){name=n.id.name;fn=n.init;}if(n.type==='FunctionDeclaration'){name=n.id?.name;fn=n;}if(name)helpers.set(name,fn.params.map(p=>p.name??p.left?.name??''));for(const v of Object.values(n)){if(Array.isArray(v))v.forEach(discover);else if(v?.type)discover(v);}}
 discover(ast);
 // Local simple aliases such as `const C = choice` preserve the helper's authoring schema.
 function aliases(n){if(!n||typeof n!=='object')return;if(n.type==='VariableDeclarator'&&n.init?.type==='Identifier'&&helpers.has(n.init.name))helpers.set(n.id.name,helpers.get(n.init.name));for(const v of Object.values(n)){if(Array.isArray(v))v.forEach(aliases);else if(v?.type)aliases(v);}}
 aliases(ast);
 function walk(n,route,field='',record=''){
  if(!n||typeof n!=='object')return;
  if(n.type==='Property'){field=String(n.key.name??n.key.value);route+='/property:'+field;walk(n.value,route,field,record);return;}
  if(n.type==='VariableDeclarator'){walk(n.init,route+'/variable:'+(n.id.name??'pattern'),field,record);return;}
  if(n.type==='ObjectExpression'){
   const id=n.properties.find(p=>p.type==='Property'&&['id','key'].includes(p.key.name??p.key.value)&&p.value.type==='Literal');if(id)record=String(id.value.value);
  }
  if(n.type==='Literal'&&typeof n.value==='string'||n.type==='TemplateLiteral'){
   const template=n.type==='TemplateLiteral';const raw=template?n.quasis.map((q,i)=>(q.value.cooked??q.value.raw)+(i<n.expressions.length?`{expr:${i}}`:'')).join(''):n.value;
   const expressions=template?n.expressions.map(x=>(json?'('+code+'\n)':code).slice(x.start,x.end)):[];
   const text=normalize(raw);const e={key:file+':'+route,file,route,field,record,line:n.loc.start.line,column:n.loc.start.column,start:n.start-(json?1:0),end:n.end-(json?1:0),raw,text,words:words(text),expressions};
   [e.category,e.evidence]=classify(e);e.applicable=applicable.has(e.category);e.longPassage=e.words>=8&&/[.!?](?:[”’"']|\s|$)/.test(text);entries.push(e);
  }
  if(['ImportDeclaration','ExportAllDeclaration'].includes(n.type))return;
  for(const [k,v]of Object.entries(n)){
   if(['start','end','loc','raw','regex','quasis'].includes(k))continue;
   if(Array.isArray(v))v.forEach((child,i)=>{
    if(!child?.type)return;
    let tag=i;
    if(k==='properties'&&child.type==='Property')tag=String(child.key.name??child.key.value);
    if(k==='body'){
     const d=child.declaration??child;
     if(d.id?.name)tag=d.id.name;
     else if(d.type==='VariableDeclaration')tag=d.declarations.map(x=>x.id.name??'pattern').join(',');
    }
    if(child.type==='ObjectExpression'){
     const id=child.properties.find(p=>p.type==='Property'&&['id','key'].includes(p.key.name??p.key.value)&&p.value.type==='Literal');if(id)tag=String(id.value.value);
    }
    const call=n.type==='CallExpression'&&k==='arguments'?'/call:'+(n.callee.name??n.callee.property?.name??'anonymous'):'';
    const argumentField=call?helpers.get(n.callee.name)?.[i]:undefined;
    walk(child,route+call+'/'+k+'['+tag+']',argumentField||field,record);
   });else if(v?.type)walk(v,route+'/'+k,field,record);
  }
 }
 walk(ast,'root');assert.equal(new Set(entries.map(e=>e.key)).size,entries.length,`Duplicate AST keys in ${file}`);return entries;
}
function inventory(ref){
 const files=ref?git('ls-tree','-r','--name-only',ref,'src','content').trim().split('\n'):['src','content'].flatMap(root=>fs.readdirSync(root,{recursive:true}).filter(f=>fs.statSync(path.join(root,f)).isFile()).map(f=>root+'/'+f)).sort();
 const entries=[],fileHashes={},excludedFiles=[],mirrors={};
 for(const file of files){
  if(!/\.(?:js|json)$/.test(file)){excludedFiles.push({file,reason:/\.(webp|png|jpg|woff2?|ttf)$/.test(file)?'Binary image/font asset':file.endsWith('.css')?'Stylesheet, not authored story; CSS generated-content declarations reviewed separately':'License/non-runtime text, outside fictional/editorial prose'});continue;}
  const code=ref?git('show',ref+':'+file):fs.readFileSync(file,'utf8');fileHashes[file]=hash(code);entries.push(...extract(code,file,file.endsWith('.json')));
  const source=code.match(/Generated from (content\/[\w/.-]+\.json)/)?.[1];if(source)mirrors[file]=source;
 }
 Object.assign(mirrors,{'src/world-news-arcs-content.js':'content/news/arcs-v060.json','src/environment-art-manifest.js':'content/art/environment-v057.json'});
 const lookup=new Map();for(const e of entries.filter(e=>e.file.startsWith('content/')))lookup.set([e.file,e.record,e.field,e.text].join('\0'),e);
 for(const e of entries){const source=mirrors[e.file];if(!source)continue;const canonical=lookup.get([source,e.record,e.field,e.text].join('\0'));if(canonical){e.originalCategory=e.category;e.category='generated_mirror';e.applicable=false;e.canonicalKey=canonical.key;e.evidence='Exact field, record id and text match in declared authoring source';}}
 return {reference:ref??'working tree',fileHashes,excludedFiles,entries};
}
// Prose coverage compares static authored text only. Expression drift is reported
// separately: rewriting a nested literal must not count its unchanged parent twice.
const signature=e=>e.text;
function compare(before,after){
 const old=before.entries.filter(e=>e.category!=='generated_mirror'),now=after.entries.filter(e=>e.category!=='generated_mirror');const remaining=new Map(old.map(e=>[e.key,e]));const pending=[],rows=[];
 // Exact same-site first; exact moved text BEFORE changed-key pairing avoids shifted-array false edits.
 for(const e of now){const b=remaining.get(e.key);if(b&&signature(b)===signature(e)){rows.push({status:'unchanged',before:b,after:e,expressionsPreserved:JSON.stringify(b.expressions)===JSON.stringify(e.expressions)});remaining.delete(b.key);}else pending.push(e);}
 const pending2=[];for(const e of pending){const b=[...remaining.values()].find(b=>b.file===e.file&&signature(b)===signature(e));if(b){rows.push({status:'unchanged',before:b,after:e,expressionsPreserved:JSON.stringify(b.expressions)===JSON.stringify(e.expressions),moved:true});remaining.delete(b.key);}else pending2.push(e);}
 for(const e of pending2){const b=remaining.get(e.key);if(b){rows.push({status:'changed',before:b,after:e,expressionsPreserved:JSON.stringify(b.expressions)===JSON.stringify(e.expressions)});remaining.delete(b.key);}else rows.push({status:'added',after:e});}
 for(const b of remaining.values())rows.push({status:'removed',before:b});
 return rows;
}
function summarize(inv,rows){
 const counts={};for(const e of inv.entries){const c=counts[e.category]??={entries:0,words:0,longPassages:0};c.entries++;c.words+=e.words;if(e.longPassage)c.longPassages++;}
 const byCategory={},byFile={};for(const row of rows){const e=row.after??row.before;for(const [key,target]of [[e.category,byCategory],[e.file,byFile]]){const c=target[key]??={unchanged:0,changed:0,added:0,removed:0,applicableUnchanged:0,applicableChanged:0,applicableAdded:0,applicableRemoved:0};c[row.status]++;if(e.applicable||row.before?.applicable)c['applicable'+row.status[0].toUpperCase()+row.status.slice(1)]++;}}
 const authoredChanged=rows.filter(r=>r.status==='changed'&&(r.before.applicable||r.after.applicable));
 const authoredCoverage={changedSites:authoredChanged.length,changedBeforeWords:authoredChanged.reduce((n,r)=>n+r.before.words,0),changedAfterWords:authoredChanged.reduce((n,r)=>n+r.after.words,0),note:'Canonical authored sites, not distinct text values; generated mirrors excluded. Affected passage words are not individually rewritten words.'};
 return {counts,byCategory,byFile,authoredCoverage,templateExpressionChanges:rows.filter(r=>r.before&&r.after&&r.expressionsPreserved===false).map(r=>r.after.key)};
}
function legacyCohort(inv){return inv.entries.filter(e=>{
 const text=normalize(e.raw.replace(/\{expr:\d+\}/g,' {value} '));
 return e.file.startsWith('src/')&&words(text)>=8&&/[.!?](?:[”’"']|\s|$)/.test(text)&&/(?:content|story|narrative|finale|ending|world-news|campaign-memory|life-history)/.test(e.file)&&!/-ui\.js$/.test(e.file);
});}
function legacyCoverage(b72,b73,current,cumulative,incremental){
 const historical=compare(b72,b73),mapBefore=rs=>new Map(rs.filter(r=>r.before).map(r=>[r.before.key,r]));
 const historyByBefore=mapBefore(historical),cumulativeByBefore=mapBefore(cumulative),incrementalByBefore=mapBefore(incremental),incrementalByAfter=new Map(incremental.filter(r=>r.after).map(r=>[r.after.key,r]));
 const source=new Map(b72.entries.map(e=>[e.key,e])),cohort=legacyCohort(b72);
 const rows=cohort.map(original=>{
  const canonical=source.get(original.canonicalKey??original.key),h=historyByBefore.get(canonical?.key),c=cumulativeByBefore.get(canonical?.key);
  // Trace the original site through v0.73, including its exact-text move. A site absent
  // in v0.73 may be reintroduced; then the current comparison's added row is retained.
  const i=(h?.after&&incrementalByBefore.get(h.after.key))||(c?.after&&incrementalByAfter.get(c.after.key));
  const status=r=>r?.status??'missing';
  let incrementalStatus=status(i);
  if(!h?.after&&!c?.after&&h?.status==='removed'&&c?.status==='removed')incrementalStatus='absent_both';
  const e=c?.after;let unchangedReview;
  if(c?.status==='unchanged'){
   if(canonical.category==='developer_constraint')unchangedReview={kind:'developer_contract',reason:'Explicit proof/trigger/action/publication contract. Retention preserves implementation constraints; not evidence of unfinished fictional prose.'};
   else if(e.expressions.length>=2&&e.words<=40)unchangedReview={kind:'compact_dynamic_readout_candidate',reason:'Short interpolated passage with multiple runtime values. Check that a concise status readout is appropriate; no automatic editorial exemption.'};
   else unchangedReview={kind:canonical.category==='story'?'unchanged_story_requires_review':'unchanged_applicable_requires_review',reason:'Retained in the denominator. Unchanged wording is not automatically acceptable; a human must assess whether this specific passage already meets the intended voice.'};
  }
  return {original,canonicalBaseline:canonical,cumulative:c??null,historical:h??null,incremental:i??null,statuses:{v072ToV073:status(h),v073ToCurrent:incrementalStatus,v072ToCurrent:status(c)},unchangedReview};
 });
 const totals=rs=>{
  const result={entries:rs.length,baselineWords:rs.reduce((n,r)=>n+r.original.words,0),statuses:{unchanged:0,changed:0,added:0,removed:0,missing:0,absent_both:0},affectedWords:{changedBefore:0,changedAfter:0,added:0,removed:0}};
  return result;
 };
 function tally(label,comparison){
  const all=totals(rows),byCategory={};
  for(const row of rows){const category=row.canonicalBaseline?.category??'missing';const cat=byCategory[category]??=totals(rows.filter(r=>(r.canonicalBaseline?.category??'missing')===category));
   const state=row.statuses[label],r=row[comparison];
   for(const target of [all,cat]){target.statuses[state]++;if(state==='changed'){target.affectedWords.changedBefore+=r.before.words;target.affectedWords.changedAfter+=r.after.words;}else if(state==='added')target.affectedWords.added+=r.after.words;else if(state==='removed')target.affectedWords.removed+=r.before.words;}
  }
  return {...all,byCategory};
 }
 const additions=rs=>{const byCategory={};for(const r of rs.filter(r=>r.status==='added')){const c=byCategory[r.after.category]??={entries:0,words:0};c.entries++;c.words+=r.after.words;}return byCategory;};
 const overlap={};for(const r of rows){const key=Object.values(r.statuses).join(' / ');overlap[key]=(overlap[key]??0)+1;}
 const unchangedReview={};for(const r of rows.filter(r=>r.unchangedReview)){const {kind,reason}=r.unchangedReview;const x=unchangedReview[kind]??={entries:0,reason,samples:[]};x.entries++;if(x.samples.length<8)x.samples.push({file:r.canonicalBaseline.file,line:r.canonicalBaseline.line,text:r.canonicalBaseline.text,key:r.canonicalBaseline.key});}
 return {summary:{denominator:{reference:REFS.v072,entries:cohort.length,words:cohort.reduce((n,e)=>n+e.words,0),basis:'Fixed historical sites, with exact canonical mirror resolution. Later category/length threshold crossings do not remove a baseline site.',uniqueCanonicalSites:new Set(rows.map(r=>r.canonicalBaseline?.key)).size},cumulative:tally('v072ToCurrent','cumulative'),incremental:tally('v073ToCurrent','incremental'),historical:tally('v072ToV073','historical'),overlapOrder:['v072ToV073','v073ToCurrent','v072ToCurrent'],overlap,unchangedReview,addedSitesOutsideFixedCohort:{byCategory:{cumulative:additions(cumulative),incremental:additions(incremental)},cumulativeAllCanonical:cumulative.filter(r=>r.status==='added').length,incrementalAllCanonical:incremental.filter(r=>r.status==='added').length,note:'New sites cannot belong to a fixed v0.72 cohort. These separate counts include machine strings and are not a narrative-completion numerator.'},warning:'Changed-site counts and the full word totals of affected passages are NOT counts of individually rewritten words or certification of substantive editorial work.'},rows};
}

if(process.argv.includes('--self-test')){
 const a=extract("export const X=[{id:'a',body:`A quiet world ${count}.`},{id:'b',description:'Pay ten units for shelter.'}];",'src/test.js');
 const b=extract("export const X=[{id:'z',body:'A new voice arrives.'},{id:'a',body:`A colder world ${count}.`},{id:'b',description:'Pay ten units for shelter.'}];",'src/test.js');
 const rows=compare({entries:a},{entries:b});assert.equal(rows.filter(r=>r.status==='changed').length,1);assert.equal(rows.find(r=>r.status==='changed').expressionsPreserved,true);assert.equal(a.find(e=>e.field==='description').applicable,true);
 assert.equal(compare({entries:a},{entries:extract("export const X=[{id:'a',body:`A quiet world ${otherCount}.`},{id:'b',description:'Pay ten units for shelter.'}];",'src/test.js')}).find(r=>r.after?.field==='body').expressionsPreserved,false);
 assert.equal(words('A {expr:0} world'),2);assert.equal(a.find(e=>e.field==='body').expressions[0],'count');
 assert.equal(extract("const ACTION_SEMANTICS={a:{proof:'A paid job exists.'}};",'src/test.js').find(e=>e.field==='proof').category,'developer_constraint');
 const old=extract("const x=['A first sentence.','A second sentence.'];",'src/test.js'),shift=extract("const x=['A new sentence.','A first sentence.','A second sentence.'];",'src/test.js');assert.equal(compare({entries:old},{entries:shift}).filter(r=>r.status==='changed').length,0);
 assert.equal(extract('const x=option("id","A title","A choice changes lives.",{},"They speak at last.");','src/test.js').filter(e=>e.category==='story').length,2);
 const fixture=code=>({entries:extract(code,'src/story-content.js')});
 const x72=fixture("const x={body:'The original scene has more than eight authored words.'};"),x73=fixture("const x={body:'The revised scene has more than eight authored words.'};"),x74=fixture("const x={body:'Done.'};");
 const cov=legacyCoverage(x72,x73,x74,compare(x72,x74),compare(x73,x74));assert.equal(cov.summary.denominator.entries,1);assert.equal(cov.summary.cumulative.statuses.changed,1);assert.equal(cov.summary.incremental.statuses.changed,1);assert.equal(cov.summary.cumulative.affectedWords.changedAfter,1);assert.equal(cov.summary.overlap['changed / changed / changed'],1);
 const reverted=legacyCoverage(x72,x73,x72,compare(x72,x72),compare(x73,x72));assert.equal(reverted.summary.overlap['changed / changed / unchanged'],1);
 const canonical={...x72.entries[0],file:'content/news/example.json',key:'canonical'},mirror={...x72.entries[0],category:'generated_mirror',canonicalKey:'canonical'};const withMirror={entries:[canonical,mirror]};const mirrorCoverage=legacyCoverage(withMirror,withMirror,withMirror,compare(withMirror,withMirror),compare(withMirror,withMirror));assert.equal(mirrorCoverage.summary.denominator.entries,1);assert.equal(mirrorCoverage.summary.cumulative.statuses.unchanged,1);assert.equal(mirrorCoverage.rows[0].canonicalBaseline.key,'canonical');
 console.log('PASS: stable keyed insertion, shifted array reconciliation, template expressions, explanation inclusion, developer contracts, helper-call narrative.');process.exit(0);
}
const out=process.argv.find(a=>a.startsWith('--out='))?.slice(6)??'docs/qa/prose-v074';fs.mkdirSync(out,{recursive:true});
const current=inventory();fs.writeFileSync(path.join(out,'current.json.gz'),gzipSync(JSON.stringify(current),{level:9}));
const summary={method:'Field/context classification; unresolved readable prose retained. Changed means text-site difference, NOT editorial approval or substantive rewrite certification.',categories,sourceFingerprint:hash(JSON.stringify(current.fileHashes)),comparisons:{}};
let currentDelta;const inventories={},comparisons={};
for(const [label,ref]of Object.entries(REFS)){const baseline=inventory(ref),rows=compare(baseline,current);inventories[label]=baseline;comparisons[label]=rows;if(label==='v073')currentDelta=rows;fs.writeFileSync(path.join(out,label+'-baseline.json.gz'),gzipSync(JSON.stringify(baseline),{level:9}));fs.writeFileSync(path.join(out,label+'-comparison.json.gz'),gzipSync(JSON.stringify(rows),{level:9}));summary.comparisons[label]={reference:ref,...summarize(current,rows)};
 if(label==='v072'){
  const legacy=legacyCohort(baseline);
  const bridge={entries:legacy.length,words:legacy.reduce((n,e)=>n+e.words,0),byCategory:{}};
  for(const e of legacy){const canonical=e.canonicalKey?baseline.entries.find(x=>x.key===e.canonicalKey):e;const c=bridge.byCategory[canonical.category]??={entries:0,words:0,examples:[]};c.entries++;c.words+=e.words;if(c.examples.length<3)c.examples.push({file:e.file,line:e.line,field:e.field,text:e.text,canonicalKey:e.canonicalKey,evidence:canonical.evidence});}
  summary.legacy4081Bridge=bridge;
 }
}
const coverage=legacyCoverage(inventories.v072,inventories.v073,current,comparisons.v072,comparisons.v073);
assert.equal(coverage.summary.denominator.entries,4081,'Historical denominator drift');assert.equal(coverage.summary.denominator.words,130374,'Historical word denominator drift');
summary.legacyCohortCoverage=coverage.summary;
fs.writeFileSync(path.join(out,'legacy-cohort-comparison.json.gz'),gzipSync(JSON.stringify(coverage.rows),{level:9}));
fs.writeFileSync(path.join(out,'legacy-unchanged-review.json.gz'),gzipSync(JSON.stringify(coverage.rows.filter(r=>r.unchangedReview)),{level:9}));
fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary,null,2)+'\n');
const delta=currentDelta;fs.writeFileSync(path.join(out,'remaining-applicable.json.gz'),gzipSync(JSON.stringify(delta.filter(r=>r.status==='unchanged'&&r.after.applicable).map(r=>r.after)),{level:9}));
console.log(JSON.stringify({sourceFingerprint:summary.sourceFingerprint,counts:summary.comparisons.v073.counts,byCategory:summary.comparisons.v073.byCategory},null,2));
