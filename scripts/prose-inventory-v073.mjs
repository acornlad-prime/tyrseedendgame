#!/usr/bin/env node
/** Reproducible authored text inventory; no game code executes. Node >=22. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {gzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const BASE='5d12876404dcb6bdd69333d8ef05b1f2663cd2cc';
// Node bundles Acorn. Use that exact parser, avoiding an undeclared install/network dependency.
const acornSource=process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'];
if(!acornSource) throw Error('This Node runtime does not expose its bundled Acorn parser. Use Node 22.');
const sandbox={exports:{},module:{}}; vm.runInNewContext(acornSource,sandbox); const {parse}=sandbox.exports;
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:64*1024*1024});
const baseline=process.argv.find(a=>a.startsWith('--baseline='))?.split('=')[1]||BASE;
const out=process.argv.find(a=>a.startsWith('--out='))?.slice(6)||'docs/qa/prose-v073';
const baselineOnly=process.argv.includes('--baseline-only');
const words=s=>(s.replace(/\{value\}/g,' ').match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)||[]).length;
const normalize=s=>s.replace(/<[^>]*>/g,' ').replace(/&(?:[a-z]+|#\d+);/gi,' ').replace(/\s+/g,' ').trim();
function inventory(ref){
 const files=ref?git('ls-tree','-r','--name-only',ref).split('\n').filter(f=>/^src\/.*\.js$/.test(f)):fs.readdirSync('src',{recursive:true}).filter(f=>f.endsWith('.js')).map(f=>'src/'+f).sort();
 const entries=[]; const allStrings=new Map(); const fileHashes={}; let literals=0;
 for(const file of files){
  const code=ref?git('show',`${ref}:${file}`):fs.readFileSync(file,'utf8');
  fileHashes[file]=createHash('sha256').update(code).digest('hex');
  const ast=parse(code,{ecmaVersion:'latest',sourceType:'module',locations:true});
  function walk(node,route,context=''){
   if(!node||typeof node!=='object')return;
   let raw;
   if(node.type==='Literal'&&typeof node.value==='string')raw=node.value;
   if(node.type==='TemplateLiteral')raw=node.quasis.map(q=>q.value.cooked??q.value.raw).join(' {value} ');
   if(raw!==undefined){
    literals++;
    const text=normalize(raw); const count=words(text);
    allStrings.set(file+':'+route,{key:file+':'+route,file,line:node.loc.start.line,category:'outside_inventory',words:count,text});
    // Human-readable candidates must have spaces, letters, and at least three words.
    // Reject code/URLs/CSS-only literals, retaining both sentences and short labels.
    if(count>=3 && /\s/.test(text) && /[a-zA-Z]{2}/.test(text) && !/^(?:https?:|\.\/|\.\.\/|data:)/.test(text) && !/^[-\w.#\[\]=:(),>+~*\s]+\{[^}]*\}$/.test(text)){
     const passage=count>=8 && /[.!?](?:[”’"']|\s|$)/.test(text);
     const narrativeSurface=/(?:content|story|narrative|finale|ending|world-news|campaign-memory|life-history)/.test(file) && !/-ui\.js$/.test(file);
     const category=passage?(narrativeSurface?'narrative_passage':'other_passage'):'short_text';
     entries.push({key:file+':'+route,file,line:node.loc.start.line,category,words:count,text});
    }
   }
   for(const [key,value]of Object.entries(node)){
    if(['start','end','loc','raw','regex','quasis'].includes(key))continue;
    if(node.type==='Property'&&key==='key')continue;
    if(node.type==='ImportDeclaration'||node.type==='ExportAllDeclaration')continue;
    if(Array.isArray(value))value.forEach((child,i)=>{
     if(child&&typeof child==='object'){
      let identity=i;
      if(child.type==='ObjectExpression'){
       const id=child.properties.find(p=>p.type==='Property'&&['id','key'].includes(p.key.name??p.key.value)&&p.value.type==='Literal');
       if(id)identity=String(id.value.value);
      }
      walk(child,`${route}/${key}[${identity}]`,context);
     }
    });
    else if(value&&typeof value==='object'){
     let next=key;
     if(node.type==='Property'&&key==='value')next='property:'+String(node.key.name??node.key.value);
     if(node.type==='VariableDeclarator'&&key==='init')next='variable:'+node.id.name;
     walk(value,`${route}/${next}`,context);
    }
   }
  }
  walk(ast,'root');
 }
 const counts={}; for(const cat of ['narrative_passage','other_passage','short_text']){const rows=entries.filter(x=>x.category===cat);counts[cat]={entries:rows.length,words:rows.reduce((s,x)=>s+x.words,0)};}
 return Object.defineProperty({reference:ref||'working tree',files:files.length,literals,counts,entries,fileHashes},'allStrings',{value:allStrings});
}
function compare(before,after){
 const prior=new Map(before.entries.map(x=>[x.key,x]));const current=new Map(after.entries.map(x=>[x.key,x]));
 const result={unchanged:[],changed:[],added:[],removed:[]};
 for(const entry of after.entries){const old=prior.get(entry.key)??before.allStrings?.get(entry.key);if(!old)result.added.push(entry);else if(old.text===entry.text)result.unchanged.push(entry);else result.changed.push({before:old,after:entry});}
 for(const entry of before.entries)if(!current.has(entry.key)){
  const replacement=after.allStrings?.get(entry.key);
  if(replacement)result.changed.push({before:entry,after:replacement});
  else result.removed.push(entry);
 }
 // Structural indices can shift after insertions. Match exact same-file text first,
 // preventing an unchanged moved entry from being reported as a new/removed pair.
 for(let i=result.added.length-1;i>=0;i--){const a=result.added[i];const j=result.removed.findIndex(r=>r.file===a.file&&r.text===a.text);if(j>=0){result.unchanged.push(a);result.added.splice(i,1);result.removed.splice(j,1);}}
 return {counts:Object.fromEntries(Object.entries(result).map(([k,v])=>[k,v.length])),...result};
}
function impact(delta){
 const sum=rows=>rows.reduce((total,row)=>total+row.words,0);
 const changedBeforeWords=sum(delta.changed.map(row=>row.before));
 const changedAfterWords=sum(delta.changed.map(row=>row.after));
 const addedWords=sum(delta.added), removedWords=sum(delta.removed);
 const byFile={};
 for(const kind of ['changed','added','removed'])for(const row of delta[kind]){
  const file=(row.after??row).file;
  const tally=byFile[file]??={changed:0,added:0,removed:0,changedBeforeWords:0,changedAfterWords:0,addedWords:0,removedWords:0};
  tally[kind]++;
  if(kind==='changed'){tally.changedBeforeWords+=row.before.words;tally.changedAfterWords+=row.after.words;}
  else tally[kind+'Words']+=row.words;
 }
 return {words:{changedBeforeWords,changedAfterWords,addedWords,removedWords,
  affectedBeforeWords:changedBeforeWords+removedWords,
  affectedAfterWords:changedAfterWords+addedWords,
  netWordGrowth:changedAfterWords-changedBeforeWords+addedWords-removedWords},
  byFile:Object.fromEntries(Object.entries(byFile).sort(([a],[b])=>a.localeCompare(b)))};
}
if(process.argv.includes('--self-test')){
 const assert=(ok,message)=>{if(!ok)throw Error(message);};
 const row=(key,text)=>({key,file:'src/example.js',text,category:'short_text',words:words(text)});
 const first={entries:[row('a','The original text.'),row('b','A moved entry.'),row('d','An entry removed.')]};
 const last={entries:[row('a','The revised text.'),row('c','A moved entry.'),row('e','A new entry.')]};
 const delta=compare(first,last);
 assert(JSON.stringify(delta.counts)===JSON.stringify({unchanged:1,changed:1,added:1,removed:1}),'Comparison classification');
 const stats=impact(delta);
 assert(stats.words.changedBeforeWords===3&&stats.words.changedAfterWords===3&&stats.words.addedWords===3&&stats.words.removedWords===3&&stats.words.netWordGrowth===0,'Affected-word totals');
 assert(stats.byFile['src/example.js'].changed===1&&stats.byFile['src/example.js'].added===1&&stats.byFile['src/example.js'].removed===1,'Per-file counts');
 assert(impact(compare(first,first)).words.affectedAfterWords===0,'Unchanged words excluded');
 const qualified=row('t','A longer title'); const short=row('t','Title');short.category='outside_inventory';
 const crossedOut=compare({entries:[qualified],allStrings:new Map([['t',qualified]])},{entries:[],allStrings:new Map([['t',short]])});
 assert(crossedOut.counts.changed===1&&crossedOut.counts.removed===0&&impact(crossedOut).words.changedAfterWords===1,'Threshold exit is an edit, not removal');
 const crossedIn=compare({entries:[],allStrings:new Map([['t',short]])},{entries:[qualified],allStrings:new Map([['t',qualified]])});
 assert(crossedIn.counts.changed===1&&crossedIn.counts.added===0,'Threshold entry is an edit, not addition');
 assert(words('Three authored words {value}')===3,'Template placeholders must not count as words');
 assert(normalize('<p>Hello,  world.</p>')==='Hello, world.','HTML/whitespace normalization');
 assert(Object.keys(compare(first,first).changed).length===0,'Identity comparison');
 console.log('PASS: comparison, moved-entry reconciliation, placeholder word count, HTML normalization, identity, affected-word totals, per-file counts, unchanged-word exclusion, threshold exits, threshold entries');
 process.exit(0);
}
fs.mkdirSync(out,{recursive:true});
const before=inventory(baseline);fs.writeFileSync(path.join(out,'baseline.json.gz'),gzipSync(JSON.stringify(before),{level:9}));
const summary={baseline:before.reference,baselineCounts:before.counts,baselineFiles:before.files};
if(!baselineOnly){const after=inventory();const delta=compare(before,after);fs.writeFileSync(path.join(out,'current.json.gz'),gzipSync(JSON.stringify(after),{level:9}));fs.writeFileSync(path.join(out,'changes.json'),JSON.stringify({...delta,unchanged:undefined},null,2)+'\n');summary.currentCounts=after.counts;summary.qualifyingInventoryWordChange=Object.values(after.counts).reduce((n,c)=>n+c.words,0)-Object.values(before.counts).reduce((n,c)=>n+c.words,0);summary.changeCounts=delta.counts;const stats=impact(delta);summary.affectedWords=stats.words;summary.changedFiles=stats.byFile;summary.byCategory={};for(const category of [...Object.keys(before.counts),'outside_inventory']){summary.byCategory[category]=Object.fromEntries(['unchanged','changed','added','removed'].map(k=>[k,delta[k].filter(e=>(e.after??e).category===category).length]));}}
fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary,null,2));
