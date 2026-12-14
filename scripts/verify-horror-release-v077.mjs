/** Exact-byte v0.77 release gate. This module never imports the browser runner.
 * Its direct CLI therefore has no circular top-level-await dependency. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {resolve,relative,isAbsolute,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fingerprintFiles,BUNDLED_ENTRYPOINTS} from './build.mjs';
import {createGame,restoreGame} from '../src/engine.js';
import {earthText} from '../src/earth-setting.js';
import {earthObserversView} from '../src/earth-observers.js';
import {HORROR_V077_NEWS_ARTICLES as ARTICLES} from '../src/world-news-horror-v077-catalog.js';
import {HORROR_V077_NEWS_INDEX as INDEX} from '../src/world-news-horror-v077-index.js';
import {HORROR_V077_NEWS_ARCS as ARCS,HORROR_V077_NEWS_ARC_ARTICLES as INSTALLMENTS} from '../src/horror-news-arcs-v077-content.js';
import {CREATURE_V077_HORROR_PASSAGES as CONTINUATIONS} from '../src/creature-horror-v077-content.js';
import {WORLD_BACKGROUND_V077_ARTICLES as BACKGROUND,WORLD_BACKGROUND_V077_INDEX as BACKGROUND_INDEX} from '../src/world-background-v077-content.js';
import {WORLD_GEOPOLITICS_V077_ARTICLES as GEOPOLITICS,WORLD_GEOPOLITICS_V077_INDEX as GEOPOLITICS_INDEX} from '../src/world-geopolitics-v077-content.js';
import {CREATURE_HORROR_PASSAGES as PREVIOUS_BODY} from '../src/creature-horror-content.js';
import {HORROR_NEWS_ARCS as PREVIOUS_ARCS} from '../src/horror-news-arcs-content.js';
import {WORLD_NEWS_ARCS as LEGACY_ARCS} from '../src/world-news-arcs-content.js';
import {createWorldNews,restoreWorldNews,newsRegionViable,newsPublicationCurrent} from '../src/world-news.js';
import {PLANETARY_NAMED_SITE_THEATERS} from '../src/planetary-theater-content.js';
import {selectNewsArc,recordNewsArc} from '../src/world-news-arcs.js';

export const HORROR_QA_V077='docs/qa/horror-release-v077';
export const HORROR_KIND_V077='horror-render-acceptance-v077';
export const HORROR_CASES_V077=['creature-current','creature-history','news-a','news-b','background-connected','archive-mixed','arc-continued','arc-disrupted','global-politics'];
export const HORROR_CHECKS_V077=HORROR_CASES_V077.flatMap(id=>[id+'-1440',id+'-390']);
export const HORROR_PROVENANCE_V077=Object.freeze({kind:'authored-finite-render-projection',earned:false,campaignAcceptance:false,nativeSeconds:0,syntheticEvidence:true,bodyRestoreClaim:false,newsRestoreClaim:'Exact full current-save roundtrip; only publication read flags change'});
export const HORROR_RECIPE_V077=[
 'scripts/verify-live-game-v077.py','tests/live-release-v077.test.js',
 'scripts/horror-browser-v077.mjs','scripts/verify-horror-release-v077.mjs','tests/horror-release-v077.test.js',
 'docs/GLOBAL-POLITICS-V077.md','docs/WORLD-BACKGROUND-V077.md','docs/HORROR-CHAINS-V077.md','docs/CREATURE-HORROR-V077.md',
 'scripts/later-mobile-browser-v053.mjs','scripts/planetary-invasion-browser-smoke.mjs','scripts/verify-planetary-mind-browser.mjs',
 'scripts/planetary-browser-routing.mjs','scripts/verify-planetary-invasion-browser.mjs',
 'tests/helpers/news-v077-projections.js','tests/fixtures/news-v077/legacy-history.json','tests/news-revamp-v077.test.js','scripts/horror-news-catalog-v077.mjs','scripts/horror-content-audit-v077.mjs','scripts/build.mjs','package.json','package-lock.json',
 '.github/workflows/pages.yml','.github/workflows/checkpoint.yml',
];
// Accepted v0.75 sources, recipes, workflows and evidence remain immutable.
export const PRESERVED_V075=Object.freeze({
 'scripts/horror-browser-v075.mjs':'cad3a2ce679dcd7b111134289cf28eed033014047b7c40358aabb8b732150fe3',
 'scripts/verify-horror-release-v075.mjs':'e50885e894385b3908960774d6f01900a6a311c4b50e764f54f7e2b3d5702415',
 'scripts/horror-news-catalog-v075.mjs':'21e75cd9bb1773056a68c4d42496448432fc585b3f690acfa920d8c887b55e06',
 'scripts/verify-live-game-v075.py':'1f82ccbf47020f60c7d5c204ba2b94e2d69eb23050d05595f045377c6fa07887',
 'src/creature-horror-content.js':'b3236c16802bb12ae017528e23cec71bbaa93a9d178a0604d232772d6e28d47a',
 'src/world-news-horror-catalog.js':'fcb36b15ed81a0ec6eed27a2f09efe09ad33ad5dfe3afdf16f9fc763517d6fa7',
 'src/world-news-horror-index.js':'67360ebbf173fddb18602590b070311a84f53c4bd21178fae941c9d54d6fb75e',
 'src/horror-news-arcs-content.js':'30a72cff2d57a88e87327989719ce865c8836737c1c28da6599a46aafeb2e66d',
 'content/news/horror-arcs-v075.json':'40da2069c1acd57179768763f85ca63921c2a072e77b646d5d629fd8b2c9807c',
 'content/news/horror-reports-a-v075.json':'f249dcab7aa123426f8fe71a2849cf3bb09ac36ff9bf058e2dc6ff4e79624812',
 'content/news/horror-reports-b-v075.json':'bc9ea93ca8d6da5a5b48313e85f76528b168da7fecade9ccb44f801f570b3fe6',
 '.github/workflows/pages.yml':'04ba7d383f693f69d518501f93eefc1f090c9c9c4f4feacc6e9c38fab6107d35',
 '.github/workflows/checkpoint.yml':'e54db7ec1e1ad576d24fbb0892970c5df8bb0d5b173cf38c0c0a19ee69e14e3d',
});
export const PRESERVED_V076=Object.freeze({
 "content/news/horror-arcs-v076.json": "b27f6757b44de8a0192785f7debadc0e5ad822a3a61ec095a79886f815f2ee63",
 "content/news/horror-reports-a-v076.json": "9565be1923de037b196f02cf862940965a1921d091b683922ca941a67397fea1",
 "content/news/horror-reports-b-v076.json": "400e7af44adc402228cfff485a1953693e7d1da501188b0fc87ef1177058c92b",
 "content/news/horror-reports-c-v076.json": "1688ce3a414d791a69a1a0431e58dfbc50940e209e8aa5888d5f8ef917479e69",
 "content/news/horror-reports-d-v076.json": "bac4598ae07fc6cf58cf6df432f1b3e3c0b62fd5bcd2aedf38f3c2ef1e78221c",
 "scripts/horror-browser-v076.mjs": "07ab1dd64a8a3661500f2c53fa740bf4d3eea5a3b0d65d7bc8de06f9338f8c50",
 "scripts/horror-content-audit-v076.mjs": "75a89a8b80b24878b7e77fa461353dff3461aacc4f330650366b1aa09a0fc609",
 "scripts/horror-news-catalog-v076.mjs": "61bf54120d3fe3316ffaac3e67a2b670da0c038066158b7b46ac8d8772f1ff00",
 "scripts/verify-horror-release-v076.mjs": "12634b85ecb9d6ebc7d4a6247991cfccf918e4a95f56f1bd9aab99c6bae9dd5b",
 "src/creature-horror-v076-content.js": "87838c9f6c1c43892e67e05dbcb325d7f0e854d402eb1d94cb3fa846456fc5b8",
 "src/horror-news-arcs-v076-content.js": "b4c032f35cdfa5ed8e66ad693ff14bfd43e3a280987ab8ca759e7bf56a3ce444",
 "src/world-news-horror-v076-catalog.js": "0f2816dc9e06b4e93a35fe28fd6b85162b6776f5f712e4fe4bb74b6f9c33e20d",
 "src/world-news-horror-v076-index.js": "10bbf2a45fa7fa4cb06663752cb63ff63883579dc437711218822026b5b16ecb",
 "tests/horror-release-v076.test.js": "1da65c40bb36a4403774fc7cd1bdc6e4b7b80acc13067b129eeefd7002630fa7"
});
export const PRESERVED_V076_EVIDENCE='c1559923c407ae6416c6d68566c3e4a45e76a2967dbb32954d830e6a1f488eb3';
export const PRESERVED_V075_EVIDENCE='ac77710454add690f197d48b40aeea126d8c60a9380d61497041ddbd99d64a2b';
export const hash=b=>createHash('sha256').update(b).digest('hex');
export const normalText=s=>String(s).normalize('NFC').replace(/\s+/gu,' ').trim();
export function inside(root,path){
 assert(typeof path==='string'&&path&&!isAbsolute(path)&&!path.includes('\\'),'Require a relative artifact path');
 const target=resolve(root,path),rel=relative(resolve(root),target);assert(rel&&!rel.startsWith('..')&&!isAbsolute(rel),'Artifact must stay inside declared root');return target;
}
const clock=t=>`${Math.floor(t/3600)}h ${Math.floor(t%3600/60)}m`;
function currentBody(){
 const s=createGame();s.paused=true;s.elapsed=1000;
 s.planetaryAwakening={stages:[{id:'cortex',mode:'active',components:[{theaterId:'sa_southern',startedAt:0,livingKg:100,targetKg:100,workKg:200,mineralKg:20}]}],pools:{sa_southern:{fuelKg:0,lostKg:0,receipts:[{id:'authored-paid-cortex',theaterId:'sa_southern',at:0,purpose:'planetary-awakening:cortex'}]}}};
 return s;
}
function historicalBody(){
 const s=createGame();s.paused=true;s.elapsed=1000;
 // Finite read-only projection, not a restorable earned population ledger.
 s.lifeAccount={receipts:[{sourceSystem:'authored-body-receipt',sourceId:'sa_southern',eventId:'observed-outcome',at:100,people:2,outcome:'consumed'}]};return s;
}
function standalone(articleId){
 const a=[...INDEX,...BACKGROUND_INDEX,...GEOPOLITICS_INDEX].find(a=>a.id===articleId),text=[...ARTICLES,...BACKGROUND,...GEOPOLITICS].find(a=>a.id===articleId);assert(a&&text,'Final catalog required: '+articleId);
 const s=createGame();s.paused=true;s.elapsed=100;s.worldNews=createWorldNews({elapsed:0});
 const reporter=a.publisherTheaterIds?.[0]||'eu_atlantic';
 const e={id:'authored-ui-'+a.id,trigger:a.trigger,at:80,theaterId:a.eventTheaterIds?.[0]||a.theaterIds[0]||'eu_central',witness:reporter,reporterTheaterId:reporter,capability:a.capability||null,eventKind:a.eventKinds?.[0]||null};
 const p={id:1,articleId:a.id,publishedAt:100,headline:text.headline,body:text.body,place:text.place,category:text.category,sourceLabel:'Authored surviving reporting desk',evidence:a.trigger==='world'?null:e,read:false};
 if(a.requiresEventSite)e.eventSiteId=Object.keys(PLANETARY_NAMED_SITE_THEATERS).find(id=>PLANETARY_NAMED_SITE_THEATERS[id]===e.theaterId);
 s.worldNews.publications=[p];s.worldNews.serial=1;s.worldNews.nextAt=110;s.worldNews.nextReactionAt=110;return s;
}
function chain(branch){
 const a=ARCS[0];assert.equal(a.id,'horror-v077-enclosed-street');assert.equal(a.kind,'causal');const s=createGame();s.paused=true;s.elapsed=100;const m=s.worldNews=createWorldNews({elapsed:0});
 // The scene uses the unchanged initial census, not invented population or a
 // callback that simply claims viability. Only the reporting receipts are authored.
 const city=s.sites.find(site=>site.id==='city'),origin=PLANETARY_NAMED_SITE_THEATERS.city;
 assert(city?.terrestrial&&city.population>0&&!city.ruined);assert(a.theaterIds.includes(origin));assert.equal(newsRegionViable(s,origin),true);
 for(const step of [a.steps[0],a.steps[1],a.resolutions[branch]]){
  const e={trigger:step.triggers[0],id:`${step.eventKinds?.[0]||'observation'}:authored-chain:${s.elapsed}`,at:s.elapsed,theaterId:origin,witness:city.id,reporterTheaterId:origin,capability:step.capability||null,eventKind:step.eventKinds?.[0]||null,eventSiteId:'city'};
  if(e.eventKind==='people-processed')e.proof={receiptId:'authored-loss-'+s.elapsed,people:2,sourceSiteId:'city',sourceDomainId:null,formationId:null,observationId:null,observationAt:s.elapsed};
  if(e.eventKind==='people-processed')e.id='people-processed:'+e.proof.receiptId;
  m.arcCursor=0;const c=selectNewsArc(s,m,{facts:[e],uses:new Map(),regionViable:newsRegionViable,reporterAlive:(state,e)=>newsRegionViable(state,e.reporterTheaterId)&&state.sites.some(site=>site.id===e.witness&&site.population>0&&site.industry>0&&!site.ruined)});assert.equal(c?.arc.id,a.id);
  const p={id:++m.serial,articleId:c.text.id,headline:c.text.headline,body:c.text.body,category:c.text.category,place:c.text.place,arc:c.arc,evidence:c.evidence,publishedAt:s.elapsed,sourceLabel:'Authored surviving reporting desk',read:false};m.publications.push(p);recordNewsArc(m,p,c.nextCursor);s.elapsed+=a.delaySeconds;
 }
 assert.equal(m.publications.at(-1).arc.branch,branch);assert.equal(new Set(m.publications.map(p=>p.evidence.id)).size,3);assert.equal(newsPublicationCurrent(s,m.publications.at(-1)),true,'Actual native source and reporter remain viable');m.nextAt=s.elapsed+10;m.nextWorldAt=s.elapsed+10;m.nextReactionAt=s.elapsed+10;m.nextArcAt=s.elapsed+10;return s;
}
function connectedBackground(){
 const first=BACKGROUND.find(a=>a.trigger==='world');assert(first);
 const s=standalone(first.id),related=BACKGROUND.find(a=>a.trigger==='world'&&a.id!==first.id&&a.worldSystemId===first.worldSystemId);assert(related);
 const p=standalone(related.id).worldNews.publications[0];p.id=2;s.worldNews.publications.push(p);s.worldNews.serial=2;return s;
}
function globalPolitics(){
 const s=standalone('G077001'),p=standalone('G077003').worldNews.publications[0];
 const opening=GEOPOLITICS_INDEX.find(a=>a.id==='G077001'),reaction=GEOPOLITICS_INDEX.find(a=>a.id==='G077003');
 assert.equal(opening.trigger,'world');assert.equal(reaction.trigger,'feeding');assert.equal(opening.worldSystemId,reaction.worldSystemId);
 assert(reaction.eventTheaterIds.includes(p.evidence.theaterId));assert(reaction.publisherTheaterIds.includes(p.evidence.reporterTheaterId));
 p.id=2;s.worldNews.publications.push(p);s.worldNews.serial=2;return s;
}
function mixedArchive(){
 const legacy=JSON.parse(readFileSync(new URL('../tests/fixtures/news-v077/legacy-history.json',import.meta.url),'utf8')).cases[0];
 const s=createGame(),p=standalone('N077007').worldNews.publications[0];s.paused=true;s.elapsed=legacy.state.elapsed;s.worldNews=restoreWorldNews(structuredClone(legacy.news),s);
 p.id=++s.worldNews.serial;p.publishedAt=s.elapsed;p.evidence.at=Math.max(0,s.elapsed-20);s.worldNews.publications.push(p);return s;
}
export function horrorSamplesV077(){
 assert.equal(ARTICLES.length,74,'Do not launch against provisional authoring');assert.equal(ARCS.length,12);assert.equal(INSTALLMENTS.length,48);assert.equal(CONTINUATIONS.length,60);
 const body=(id,input)=>{const before=structuredClone(input),expected=earthObserversView(input).bodyRecords.filter(r=>r.passageId);assert.deepEqual(input,before);assert(expected.length>0&&expected.length<=3);
  for(const r of expected){assert.equal(r.passageIds.length,1);assert(CONTINUATIONS.some(p=>p.id===r.passageIds[0]));assert(r.time>=0&&r.time<=input.elapsed);assert(r.sourceRefs.every(p=>p.observedAt===r.time));}
  return {id,kind:'creature',input,expected,provenance:{...HORROR_PROVENANCE_V077,projection:id}};};
 const news=(id,input)=>{assert.deepEqual(restoreWorldNews(input.worldNews,input),input.worldNews);assert.deepEqual(restoreGame(input),input);return {id,kind:'news',input,expected:input.worldNews.publications.map(p=>({articleId:p.articleId,headline:p.headline,body:p.body,publishedAt:p.publishedAt,evidenceAt:p.evidence?.at??null,arc:p.arc||null})),chainTitle:id.startsWith('arc-')?ARCS[0].title:null,provenance:{...HORROR_PROVENANCE_V077,projection:id,...(id.startsWith('arc-')?{sourceContext:'Unmodified initial-game terrestrial city and matching theater; native region viability. Event receipts and publications are authored, not earned.'}:{})}};};
 return [body('creature-current',currentBody()),body('creature-history',historicalBody()),news('news-a',standalone('N077007')),news('news-b',standalone('N077010')),news('background-connected',connectedBackground()),news('archive-mixed',mixedArchive()),news('arc-continued',chain('continued')),news('arc-disrupted',chain('disrupted')),news('global-politics',globalPolitics())];
}
export function assertHorrorRenderedV077(sample,rendered){
 const text=normalText(rendered);for(const r of sample.expected){
  const strings=sample.kind==='creature'?[earthText(r.title),earthText(r.body),earthText(r.evidence)]:[r.headline,r.body,r.evidenceAt===null?'Earth 2040 · World desk. Archived as published.':'Later events may have changed this account.'];
  for(const s of strings)assert(text.includes(normalText(s)),sample.id+': missing exact rendered source: '+s.slice(0,90));
  if(sample.kind==='creature'){const label=r.current?'Current body account':`Recorded at ${Math.floor(r.time)}s`;assert(text.toLocaleLowerCase('en-US').includes(normalText(label).toLocaleLowerCase('en-US')),sample.id+': missing current/historical source status');}
  if(sample.kind==='news')for(const date of [...(r.evidenceAt===null?[]:['source record dated '+clock(r.evidenceAt)]),'Published '+clock(r.publishedAt)])assert(text.toLocaleLowerCase('en-US').includes(normalText(date).toLocaleLowerCase('en-US')),sample.id+': missing exact date (CSS case ignored): '+date);
 }assert(!/\{[A-Za-z][A-Za-z0-9_:-]*\}/.test(rendered),'No unresolved authored placeholder');
}
export async function proveHorrorContentV077({root=process.cwd()}={}){
 execFileSync(process.execPath,['scripts/horror-news-catalog-v077.mjs'],{cwd:root,stdio:'pipe',timeout:10000});
 const audit=JSON.parse(execFileSync(process.execPath,['scripts/horror-content-audit-v077.mjs'],{cwd:root,encoding:'utf8',timeout:10000}));
 assert.equal(audit.version,'0.77.0');assert.equal(audit.new.total.texts,237);
 const preservedV076={};for(const [p,sha] of Object.entries(PRESERVED_V076)){preservedV076[p]=hash(await readFile(inside(root,p)));assert.equal(preservedV076[p],sha,'Preserve accepted v0.76 bytes: '+p);}
 assert.equal((await fingerprintFiles(inside(root,'docs/qa/horror-release-v076'))).sha256,PRESERVED_V076_EVIDENCE,'Preserve all accepted v0.76 evidence');
 const preserved={};for(const [p,sha] of Object.entries(PRESERVED_V075)){preserved[p]=hash(await readFile(inside(root,p)));assert.equal(preserved[p],sha,'Preserve accepted v0.75 bytes: '+p);}
 const evidence=await fingerprintFiles(inside(root,'docs/qa/horror-release-v075'));assert.equal(evidence.sha256,PRESERVED_V075_EVIDENCE,'Preserve all accepted v0.75 evidence');
 return {standaloneReports:74,backgroundReports:24,geopoliticsReports:31,investigationChains:12,investigationReports:48,creatureReplacements:60,stableBodyRecords:60,preservedV076,preservedV075:{files:preserved,evidenceSha256:evidence.sha256}};
}
export async function horrorIdentityV077({root=process.cwd()}={}){
 const catalog=await proveHorrorContentV077({root}),samples=horrorSamplesV077();
 const read=p=>readFile(inside(root,p)),source=await fingerprintFiles(resolve(root,'src')),content=await fingerprintFiles(resolve(root,'content'));
 const raw=await read('dist/build-manifest.json'),build=JSON.parse(raw),pkg=JSON.parse(await read('package.json'));
 assert.equal(pkg.version,'0.77.0');assert.equal(build.release,pkg.version);assert.equal(build.sourceSha256,source.sha256,'Build must match final source');
 assert.deepEqual(build.inputs,source.files.map(f=>({...f,path:'src/'+f.path})));assert.deepEqual(build.entrypoints,BUNDLED_ENTRYPOINTS);
 assert.equal(build.assetPath,'assets/'+build.assetSha256.slice(0,16));const assets=await fingerprintFiles(inside(root,'dist/'+build.assetPath));
 assert.equal(assets.sha256,build.assetSha256);assert.deepEqual(assets.files,build.outputs);
 const index=await read('dist/index.html'),sourceIndex=await read('index.html');
 assert.equal(index.toString(),sourceIndex.toString().replaceAll('./src/','./'+build.assetPath+'/').replace('</head>',`  <meta name="game-release" content="${build.release}" />\n</head>`));
 assert.equal(hash(await read('dist/favicon.svg')),hash(await read('favicon.svg')));assert.equal((await read('dist/.nojekyll')).length,0);
 const recipe={};for(const p of HORROR_RECIPE_V077)recipe[p]=hash(await read(p));
 const inputs=Object.fromEntries(samples.map(s=>[s.id,{inputSha256:hash(JSON.stringify(s.input)),expectedSha256:hash(JSON.stringify(s.expected)),provenanceSha256:hash(JSON.stringify(s.provenance))}]));
 return {release:pkg.version,catalog,sourceSha256:source.sha256,contentSha256:content.sha256,assetSha256:build.assetSha256,manifestSha256:hash(raw),indexSha256:hash(index),inputs,recipe};
}
export function assertHorrorExecutionV077(e){
 assert.match(e?.commit||'',/^[a-f0-9]{40}$/);assert(e.nodeVersion&&e.playwrightVersion&&e.browserVersion);
 assert(['cloud-local','github-actions'].includes(e.environment));
 if(e.environment==='github-actions'){
  assert.match(String(e.runId),/^[1-9][0-9]*$/);assert.match(String(e.runAttempt),/^[1-9][0-9]*$/);
  assert.equal(e.runUrl,'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/'+e.runId);assert.equal(e.branch,'refs/heads/development/connected-pacing-v043');
 }else{
  assert.equal(e.runId,null);assert.equal(e.runUrl,null);assert.equal(e.executablePath,'/usr/bin/chromium');
  for(const k of ['launcherSha256','browserBinarySha256'])assert.match(e[k],/^[a-f0-9]{64}$/);
 }
}
export function assertHorrorCheckV077(c,execution){
 const sample=horrorSamplesV077().find(s=>c.id===s.id+'-'+c.width);assert(sample,'Exact declared case/width');
 assert.equal(c.passed,true,c.id);assert.equal(c.authoredReadOnly,true);assert.equal(c.horizontalOverflow,false);assert.equal(c.elapsedBefore,sample.input.elapsed);assert.equal(c.elapsedBefore,c.elapsedAfter);assert.equal(c.physicalOwnersUnchanged,true);assert.equal(c.exactText,true);
 assertHorrorExecutionV077(c.execution);if(!c.carried)assert.deepEqual(c.execution,execution);
 const required=['input.json','expected.json','provenance.json','rendered.txt','rendered.html','top.png','detail.png','after.json'];
 if(sample.kind==='creature'){assert.equal(c.detailsToggle,true);assert.equal(c.sourceLimitsVisible,true);assert.equal(c.projectionStable,true);assert.deepEqual(c.recordIds,sample.expected.map(r=>r.id));assert.deepEqual(c.passageIds,sample.expected.map(r=>r.passageIds));assert.deepEqual(c.sourceDates,sample.expected.map(r=>r.time));}
 else {
  required.push('base-save.json');assert.equal(c.openerFocused,true);assert.equal(c.articleFocus,true);assert.equal(c.restoredArchiveReadState,true);assert.equal(c.archiveSearch,true);assert.equal(c.closeReopen,true);assert.equal(c.focusReturn,true);assert.equal(c.readSaveRoundtrip,true);assert.equal(c.exactSourceDates,true);assert.equal(c.unreadFilter,true);
  assert.equal(c.articlesRead,sample.expected.length);assert.deepEqual(c.visitedArticleIds,sample.expected.map(r=>r.articleId));
  for(const r of sample.expected)for(const ext of ['rendered.txt','rendered.html','top.png','detail.png'])required.push('article-'+r.articleId+'-'+ext);
  if(['background-connected','global-politics'].includes(sample.id)){assert.equal(c.worldRelatedReports,true);assert.deepEqual(c.worldRelatedNavigation,sample.expected.slice(1).map(r=>r.articleId));}
  if(sample.id.startsWith('arc-')){assert.equal(c.relatedReports,true);assert.equal(c.threadFilter,true);assert.equal(c.articlesRead,3);assert.deepEqual(c.relatedNavigation,sample.expected.slice(1).map(r=>r.articleId));}
 }
 for(const name of required)assert(c.artifacts.some(a=>a.path===c.id+'-'+name),c.id+' missing '+name);
}
export function assertHorrorReportV077(report,identity){
 assert.equal(report.kind,HORROR_KIND_V077);assert.equal(report.passed,true);assert.deepEqual(report.identity,identity,'Exact source, content, build, inputs and recipe identity');
 assert.equal(report.campaignAcceptance,false);assert.equal(report.nativeSeconds,0);assert.equal(report.authoredInputs,true);assert.deepEqual(report.provenance,HORROR_PROVENANCE_V077);assert.deepEqual(report.errors,[]);
 assert(report.durationMs>0&&report.durationMs<=180000,'Bounded renderer acceptance, not a campaign');assertHorrorExecutionV077(report.execution);
 assert.deepEqual(report.checks.map(c=>c.id),HORROR_CHECKS_V077);assert.equal(report.checks.length,18);
 for(const c of report.checks)assertHorrorCheckV077(c,report.execution);
 const carried=report.checks.filter(c=>c.carried).map(c=>c.id);if(carried.length){assert.equal(report.resume?.policy,'Exact-identity failed/unreached only');assert.deepEqual(report.resume.completedIds,carried);assert.match(report.resume.sha256,/^[a-f0-9]{64}$/);}
 return true;
}
export async function verifyHorrorArtifactsV077(report,dir){
 const paths=new Set();for(const c of report.checks.filter(c=>c.passed))for(const f of c.artifacts){
  assert(!paths.has(f.path),'Duplicate evidence artifact');paths.add(f.path);assert.match(f.sha256,/^[a-f0-9]{64}$/);
  const raw=await readFile(inside(dir,f.path));assert.equal(hash(raw),f.sha256,'Artifact hash '+f.path);
  if(f.path.endsWith('.png'))assert.equal(raw.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 }
}
export const HORROR_RESUME_V077=HORROR_QA_V077+'/resume.json';
export function assertHorrorCarryV077(prior,identity,plan=null){
 assert.equal(prior.kind,HORROR_KIND_V077,'No v0.75 evidence can stand in for new acceptance');assert.equal(prior.passed,false,'Never replay completed acceptance');
 assert.deepEqual(prior.provenance,HORROR_PROVENANCE_V077);assert.equal(prior.campaignAcceptance,false);assert.equal(prior.nativeSeconds,0);
 assert.deepEqual(prior.checks.map(c=>c.id),HORROR_CHECKS_V077.slice(0,prior.checks.length),'Prior cases are the ordered attempted prefix');
 assert(prior.checks.filter(c=>!c.passed).length<=1);if(prior.checks.some(c=>!c.passed))assert.equal(prior.checks.at(-1).passed,false);
 const carried=prior.checks.filter(c=>c.passed).map(c=>c.id);for(const c of prior.checks.filter(c=>c.passed))assertHorrorCheckV077(c,c.execution);
 if(!plan){assert.deepEqual(prior.identity,identity,'Changed source/build/recipe requires a reviewed changed-case plan');return true;}
 const {recipe:oldRecipe,...oldIdentity}=prior.identity,{recipe:newRecipe,...newIdentity}=identity;assert.deepEqual(newIdentity,oldIdentity,'No source, content, input, runtime, asset or build changes are eligible');
 assert.deepEqual(Object.keys(newRecipe).sort(),Object.keys(oldRecipe).sort());
 const changed=Object.keys(newRecipe).filter(p=>newRecipe[p]!==oldRecipe[p]).sort();assert(changed.length>0);
 assert(changed.every(p=>['scripts/horror-browser-v077.mjs','scripts/verify-horror-release-v077.mjs','tests/horror-release-v077.test.js'].includes(p)),'Only reviewed harness diagnostics can change');
 assert.equal(plan.kind,'v077-reviewed-harness-only-resume');assert.equal(plan.reviewedImpact,'No completed case is affected; execute only failed and unreached cases');assert(typeof plan.reason==='string'&&plan.reason.trim().length>30);
 assert.deepEqual(plan.priorIdentity,prior.identity);assert.deepEqual(plan.currentIdentity,identity);assert.deepEqual(plan.changedFiles,changed);
 assert.deepEqual(plan.carriedChecks,carried);assert.deepEqual(plan.executedChecks,HORROR_CHECKS_V077.filter(id=>!carried.includes(id)));return true;
}
export async function loadHorrorResumeV077(identity,{root=process.cwd(),explicitPath}={}){
 let raw;try{raw=await readFile(inside(root,HORROR_RESUME_V077));}catch(e){if(e.code!=='ENOENT')throw e;}
 const plan=raw?JSON.parse(raw):null,path=plan?.priorReport||explicitPath;if(!path)return null;
 if(plan)assert(!explicitPath||explicitPath===path,'Cannot bypass reviewed resume source');
 const bytes=await readFile(inside(root,path)),prior=JSON.parse(bytes);if(plan)assert.equal(hash(bytes),plan.priorReportSha256,'Immutable reviewed prior result');
 assertHorrorCarryV077(prior,identity,plan);await verifyHorrorArtifactsV077(prior,dirname(inside(root,path)));
 return {path,prior,sha256:hash(bytes),...(plan?{amendment:plan.kind,planSha256:hash(raw)}:{})};
}
export async function verifyHorrorReleaseV077({root=process.cwd(),reportPath=HORROR_QA_V077+'/browser/result.json'}={}){
 const identity=await horrorIdentityV077({root}),report=JSON.parse(await readFile(inside(root,reportPath)));
 assertHorrorReportV077(report,identity);const dir=dirname(inside(root,reportPath));await verifyHorrorArtifactsV077(report,dir);
 if(report.checks.some(c=>c.carried)){
  const carry=await loadHorrorResumeV077(identity,{root,explicitPath:report.resume.path});assert(carry,'Carried evidence needs its immutable prior result');
  assert.equal(report.resume.amendment,carry.amendment);assert.equal(report.resume.planSha256,carry.planSha256);assert.equal(report.resume.sha256,carry.sha256);
  for(const c of report.checks.filter(c=>c.carried))assert.deepEqual(c,{...carry.prior.checks.find(old=>old.id===c.id),carried:true},'Completed evidence remains exact');
 }
 for(const c of report.checks){const sample=horrorSamplesV077().find(s=>c.id===s.id+'-'+c.width),read=async name=>JSON.parse(await readFile(inside(dir,c.id+'-'+name)));
  assert.deepEqual(await read('input.json'),sample.input,'Exact authored input');assert.deepEqual(await read('expected.json'),sample.expected,'Exact current source text');assert.deepEqual(await read('provenance.json'),sample.provenance,'Explicit authored projection provenance');
  assertHorrorRenderedV077(sample,await readFile(inside(dir,c.id+'-rendered.txt'),'utf8'));
  const after=await read('after.json');if(sample.kind==='creature')assert.deepEqual(after,sample.input,'Renderer cannot change anatomy');
  else{
   const base=createGame();base.paused=true;base.openingGuidance.dismissed=true;assert.deepEqual(await read('base-save.json'),base,'Only disposable background guidance may be dismissed');
   assert.deepEqual(restoreGame(after),after,'Exact full current-save restore');const before=structuredClone(sample.input);for(const p of before.worldNews.publications)p.read=true;assert.deepEqual(after,before,'Only published report read flags may change');
   for(const expected of sample.expected)assertHorrorRenderedV077({...sample,expected:[expected]},await readFile(inside(dir,c.id+'-article-'+expected.articleId+'-rendered.txt'),'utf8'));
  }
 }
 return {passed:true,release:'0.77.0',kind:report.kind,checks:report.checks.length,execution:report.execution,sourceSha256:identity.sourceSha256,assetSha256:identity.assetSha256};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)console.log(JSON.stringify(await verifyHorrorReleaseV077(),null,2));
