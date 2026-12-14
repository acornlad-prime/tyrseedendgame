#!/usr/bin/env node
/** Small, provenance-explicit v055 browser inputs. No resource grants or campaign replay.
 * Run only after the final 400-article catalog lands:
 *   timeout 90s node scripts/world-news-inputs-v055.mjs
 */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createGame,restoreGame,act,step} from '../src/engine.js';
import {WORLD_NEWS_ARTICLES} from '../src/world-news-catalog.js';
import {createWorldNews,worldNewsEvidence,worldNewsView} from '../src/world-news.js';

const option=k=>process.argv.find(x=>x.startsWith(`--${k}=`))?.slice(k.length+3);
const out=option('output')||'docs/qa/v055-news-inputs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const json=v=>JSON.stringify(v);
const plain=v=>JSON.parse(json(v));
const sorted=v=>Array.isArray(v)?v.map(sorted):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sorted(v[k])])):v;
const withoutNews=s=>{const v=plain(s);delete v.worldNews;return v;};
const ownerHash=s=>sha(json(sorted(withoutNews(s))));
const sourceHashes=()=>Object.fromEntries(fs.readdirSync('src').filter(f=>f.endsWith('.js')).sort().map(f=>[`src/${f}`,sha(fs.readFileSync(`src/${f}`))]));
const beforeSources=sourceHashes();
assert.equal(WORLD_NEWS_ARTICLES.length,400,'Final catalog required; do not publish prototype input evidence.');
assert.equal(new Set(WORLD_NEWS_ARTICLES.map(a=>a.id)).size,400);
const importantArticle=WORLD_NEWS_ARTICLES.find(a=>a.id==='W001');
assert(importantArticle?.format==='expanded'&&importantArticle.body.split(/\s+/).length>=100,'W001 must be the real expanded catalog article.');
function exact(raw,label){const r=restoreGame(plain(raw));assert.deepEqual(plain(r),plain(raw),`${label}: strict restore must preserve all owners, including worldNews`);return r;}
function command(s,action,payload={}){const r=act(s,action,payload);assert(r.ok,`${action}: ${r.message}`);return {action,payload};}

console.log('v055 inputs: native fresh 140-second opening');
const live=createGame(),commands=[];
assert.equal(live.paused,false);assert.equal(live.elapsed,0);
for(let i=0;i<560;i++){
  assert(!live.paused&&!live.event&&!live.lifeStory?.pending&&!live.ending,`Stop at native decision before quarterstep ${i}`);
  const at=live.elapsed;step(live,.25);assert.equal(live.elapsed,at+.25,'No native microstep skipping');
}
assert.equal(live.elapsed,140);assert(live.worldNews.publications.length>=2);
assert.deepEqual(live.worldNews.publications.slice(0,2).map(p=>p.publishedAt),[10,130]);
assert(live.worldNews.publications.every(p=>p.articleId.startsWith('W')&&p.evidence===null));
commands.push(command(live,'pause'));assert.equal(live.paused,true);exact(live,'live');
assert(worldNewsView(live).current.length>=2&&worldNewsView(live).unread>=2);
assert(live.worldNews.publications.some(p=>p.articleId==='W001'&&!p.read));

console.log('v055 inputs: public read actions leave W001 unread');
const important=exact(live,'important starting input'),importantCommands=[];
for(const p of important.worldNews.publications)if(p.articleId!=='W001')importantCommands.push(command(important,'world-news-read',{id:p.id}));
assert.equal(important.worldNews.publications.filter(p=>!p.read).length,1);
assert.equal(important.worldNews.publications.find(p=>!p.read).articleId,'W001');
assert.deepEqual(withoutNews(important),withoutNews(live),'Read controls may alter only news owner');exact(important,'important');

const releasePath='docs/qa/hidden-bodies-v054-release.json';
const release=JSON.parse(fs.readFileSync(releasePath,'utf8'));
const source=option('terminal-source')||release.continuous.finalDesktop.path;
const sourceBytes=fs.readFileSync(source),envelope=JSON.parse(sourceBytes),terminalRaw=envelope.state||envelope;
if(!option('terminal-source'))assert.equal(sha(sourceBytes),release.continuous.finalDesktop.fileSha256,'Accepted terminal source bytes changed');
assert.equal(terminalRaw.ending?.kind,'planetary-organism','Must use the real earned terminal state, not an authored ending');
const terminal=restoreGame(plain(terminalRaw));
assert.deepEqual(withoutNews(terminal),withoutNews(terminalRaw),'Strict terminal import changed a non-news owner');
assert(terminal.paused,'Do not mutate terminal pause state for this display-only fixture');
const terminalOwnerHash=ownerHash(terminal),endingHash=sha(json(terminal.ending));
console.log('v055 inputs: terminal material owners retained; authoring news history only');
const stale=plain(terminal);
stale.worldNews={...createWorldNews(stale),startedAt:0,serial:live.worldNews.publications.length,publications:plain(live.worldNews.publications)};
exact(stale,'stale');
assert.equal(ownerHash(stale),terminalOwnerHash);assert.equal(sha(json(stale.ending)),endingHash);
assert.equal(worldNewsView(stale).current.length,0,'Historical items must not remain live after the terminal world state');
assert(stale.worldNews.publications.every(p=>stale.elapsed-p.publishedAt>300));
console.log('v055 inputs: bounded native continuation for an actual reactive publication');
const reactiveSource='tests/fixtures/planetary-mind-v045/earned-supported-half-billion-v1.json.gz.b64';
const reactiveSourceBytes=fs.readFileSync(reactiveSource),reactiveDecoded=gunzipSync(Buffer.from(reactiveSourceBytes.toString().replace(/\s+/g,''),'base64'));
const reactiveEnvelope=JSON.parse(reactiveDecoded),reactiveRaw=reactiveEnvelope.state||reactiveEnvelope,reactive=restoreGame(plain(reactiveRaw));
assert.deepEqual(withoutNews(reactive),withoutNews(reactiveRaw),'Reactive source import changed a non-news owner');
assert(!reactive.ending,'Reactive fixture must remain nonterminal');
const reactiveStart=reactive.elapsed,reactiveCommands=[],initialEvidence=worldNewsEvidence(reactive);let reactiveSteps=0;
assert(initialEvidence.length>0,'Earned source contains no actual received human evidence; do not synthesize a reaction');
if(reactive.paused)reactiveCommands.push(command(reactive,'pause'));
const currentReactive=()=>{const current=new Set(worldNewsView(reactive).current);return reactive.worldNews.publications.filter(p=>p.articleId.startsWith('R')&&p.evidence&&!p.read&&current.has(p.id));};
while(!currentReactive().length&&reactiveSteps<160){
 assert(!reactive.paused&&!reactive.event&&!reactive.lifeStory?.pending&&!reactive.ending,`Actual native decision blocked reaction after ${reactiveSteps} quartersteps; do not force continuation`);
 const at=reactive.elapsed;step(reactive,.25);assert.equal(reactive.elapsed,at+.25);reactiveSteps++;
}
assert(currentReactive().length>0,'No actual eligible reaction appeared within 40 native seconds; do not author one');
reactiveCommands.push(command(reactive,'pause'));assert(reactive.paused&&!reactive.ending);exact(reactive,'reactive');
const reactiveArticleIds=currentReactive().map(p=>p.articleId);
console.log('v055 inputs: actual reaction',reactiveArticleIds,'after',reactive.elapsed-reactiveStart,'native seconds');
assert.deepEqual(sourceHashes(),beforeSources,'Source changed during input construction; do not attribute to a mixed source');

const provenance={kind:'mixed-native-and-authored-ui',description:'Live and important are one fresh, unassisted 140-native-second opening and public news-read actions. Stale combines a separately earned v054 terminal state with explicitly authored historical news rows copied from that opening for UI coverage only. The reactive input is a separate bounded native continuation of the immutable earned supported checkpoint with actual received evidence. These inputs are not one continuous campaign; no grants or reconstructed ending are involved.'};
fs.mkdirSync(out,{recursive:true});const fixtures=[];
function write(id,state,encoding,extra){const text=json(state),stored=encoding==='gzip-base64'?gzipSync(Buffer.from(text),{level:9}).toString('base64')+'\n':text+'\n',file=path.join(out,id+(encoding==='gzip-base64'?'.json.gz.b64':'.json'));fs.writeFileSync(file,stored);fixtures.push({id,path:file,encoding,sha256:sha(stored),stateSha256:sha(text),canonicalOwnerSha256:ownerHash(state),elapsed:state.elapsed,publicationCount:state.worldNews.publications.length,currentArticleIds:state.worldNews.publications.filter(p=>worldNewsView(state).current.includes(p.id)).map(p=>p.articleId),...extra});}
write('live',live,'json',{provenance:{kind:'native-fresh-public-opening',description:'createGame at native time zero, initially unpaused; exactly 560 public step(state,0.25) calls with no intervening decision and no grants, then the public pause command. Real publications at native seconds 10 and 130.'},nativeSeconds:140,nativeQuartersteps:560,commands,noGrants:true,fullCampaign:false});
write('important',important,'json',{provenance:{kind:'native-public-command-derived',description:'The same actual 140-second opening; public world-news-read commands mark the other published articles read, leaving expanded W001 unread. No authored reactive event or resource change.'},importantArticleIds:['W001'],commands:importantCommands,noGrants:true,fullCampaign:false});
write('stale',stale,'gzip-base64',{provenance:{kind:'authored-news-display-only-on-earned-terminal',description:'All non-news physical and canonical owners are exactly the separately earned v054 planetary-organism terminal source. Only worldNews is authored: dated rows copied from the fresh live input test archive retention and absence from the live ticker. This is not the same campaign and is not earned historical publication.',source,sourceFileSha256:sha(sourceBytes),sourceStateSha256:sha(json(terminalRaw)),acceptedReleasePath:releasePath,acceptedReleaseSha256:sha(fs.readFileSync(releasePath)),terminalEndingSha256:endingHash,terminalCanonicalOwnerSha256:terminalOwnerHash},staleArticleIds:stale.worldNews.publications.map(p=>p.articleId),authoredOwners:['worldNews'],allOtherOwnersPreserved:true,sameCampaign:false});
write('reactive',reactive,'gzip-base64',{provenance:{kind:'earned-supported-native-reactive-continuation',description:'Strict import of the immutable earned supported checkpoint; at most 160 native quartersteps, stopping at the first actual current unread reactive publication, then public pause. Evidence and publication are produced by the native engine, never authored for this fixture. This is a separate life from the fresh opening and terminal display inputs.',source:reactiveSource,sourceFileSha256:sha(reactiveSourceBytes),sourceStateSha256:sha(json(reactiveRaw)),initialActualEvidenceCount:initialEvidence.length},reactiveArticleIds,nativeSeconds:reactive.elapsed-reactiveStart,nativeQuartersteps:reactiveSteps,commands:reactiveCommands,noGrants:true,authoredOwners:[],fullCampaign:false,sameCampaignAsOtherInputs:false});
const manifest={kind:'v055-world-news-inputs',version:1,provenance,sourceFiles:beforeSources,sourceFingerprint:sha(json(beforeSources)),generatorSha256:sha(fs.readFileSync(import.meta.filename)),catalogArticles:400,fixtures};
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({passed:true,manifest:path.join(out,'manifest.json'),fixtures:fixtures.map(({id,path,sha256,publicationCount})=>({id,path,sha256,publicationCount}))},null,2));
