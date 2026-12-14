#!/usr/bin/env node
/** Bounded, source/build/input-pinned v056 art evidence. No campaign acceptance. */
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir}from'node:fs/promises';import{resolve,dirname}from'node:path';import{fileURLToPath}from'node:url';import{gunzipSync}from'node:zlib';
import{restoreGame,getView,act}from'../src/engine.js';import{GAME_ART_MANIFEST}from'../src/game-art-manifest.js';import{gameArtContext}from'../src/game-art-ui.js';
import{fingerprintFiles,BUNDLED_ENTRYPOINTS}from'./build.mjs';import{sha256,inside,newsOwners}from'./verify-world-news-v055.mjs';
export{sha256,inside};
export const ART_INPUT_PATH='docs/qa/v056-art-inputs/manifest.json',ART_REPORT_PATH='docs/qa/game-art-v056/result.json',ART_RESUME_PATH='docs/qa/game-art-v056-resume.json';
export const ART_CHECKS=['microbial-portrait','rooted-body-and-organ','known-environment','mobile-body','hidden-phase','published-human-news','planetary-map-zoom-anatomy','actual-ending','reduced-motion-read-only-reload'];
export const ART_RECIPE_FILES=['scripts/game-art-browser-v056.mjs','scripts/verify-game-art-v056.mjs','scripts/prepare-game-art-inputs-v056.mjs','scripts/later-mobile-browser-v053.mjs','scripts/verify-planetary-mind-browser.mjs','scripts/build.mjs','scripts/serve.mjs','package-lock.json','.github/workflows/checkpoint.yml'];
/** UI selection/guidance/read flags are not material grants. Every other owner,
 * including elapsed time and the exact published article bodies, is compared. */
export function artOwners(state){const s=JSON.parse(JSON.stringify(state));delete s.selectedSite;delete s.openingGuidance;for(const p of s.worldNews?.publications||[])delete p.read;return s;}
const SOURCES=[
 ['microbial','tests/fixtures/cellular-opening/earned-v4-early-colony-20261022.json','tests/fixtures/cellular-opening/earned-v4-early-20261022.provenance.json','earned'],
 ['rooted','tests/fixtures/early-organism/earned-v1/connected-mixed-body.json','tests/fixtures/early-organism/earned-v1/provenance.json','earned'],
 ['world','docs/qa/v055-news-inputs/reactive.json.gz.b64','docs/qa/v055-news-inputs/reactive-locality-manifest.json','earned-derived; actual published reaction'],
 ['hidden','docs/qa/v054-hidden-inputs/implanted.json','docs/qa/v054-hidden-inputs/manifest.json','earned-derived paid native hidden body'],
 ['news','docs/qa/v056-art-inputs/published-human-news.json.gz.b64','docs/qa/v056-art-inputs/news-provenance.json','earned-derived 60-second native continuation; no authored evidence'],
 ['ending','docs/qa/v054-desktop-evidence/final-ending-40487192390/return.json','docs/qa/hidden-bodies-v054-release.json','actual accepted terminal ending'],
];
const decode=(bytes,path)=>JSON.parse(path.endsWith('.gz.b64')?gunzipSync(Buffer.from(bytes.toString().trim(),'base64')):bytes);
export async function prepareArtInputs({root=process.cwd(),writeManifest=false}={}){
 const fixtures={},entries=[];
 for(const[id,path,proofPath,kind]of SOURCES){const bytes=await readFile(inside(root,path)),envelope=decode(bytes,path),raw=envelope.state||envelope,state=restoreGame(structuredClone(raw));if(!state.paused)assert.equal(act(state,'pause').ok,true);assert.equal(state.paused,true);assert(!state.event&&!state.lifeStory?.pending,id+' must not skip a decision');
  const canonical=JSON.parse(JSON.stringify(state));assert.deepEqual(restoreGame(structuredClone(canonical)),state,id+' exact canonical restore');
  const entry={id,path,sha256:sha256(bytes),proofPath,proofSha256:sha256(await readFile(inside(root,proofPath))),kind,elapsed:state.elapsed,canonicalSha256:sha256(JSON.stringify(canonical)),ownersSha256:sha256(JSON.stringify(artOwners(canonical))),normalization:'Current native restore; actual pause command if needed. No other action, grant or time advancement.'};entries.push(entry);fixtures[id]={id,state:canonical,...entry};
 }
 const views=Object.fromEntries(Object.entries(fixtures).map(([id,f])=>[id,getView(f.state,{includePlanning:false})]));
 assert.equal(views.microbial.microbialOrigin.stage,'colony');assert.equal(fixtures.rooted.state.microbialOrigin.stage,'emerged');assert(views.rooted.organs.some(o=>o.id==='feeder'));
 assert(views.world.forces.groups.some(g=>g.player&&g.formId==='hive_crawler'&&g.capitalTotal>0));
 const environment=fixtures.world.state.sites.find(s=>s.id==='floodplain'&&gameArtContext('environment',{site:s}));assert(environment,'Known surviving ordinary place');
 assert(views.hidden.hiddenBodies.bodies.some(b=>b.status==='implanting'&&b.liveHosts>0));
 const human=fixtures.news.state.worldNews.publications.find(p=>gameArtContext('news',{state:fixtures.news.state,publication:p,archive:true}));assert(human);assert.equal(human.articleId,'R010');
 assert(views.world.planetaryInvasion?.active);assert(views.world.planetaryInvasion.theaters.some(t=>t.id==='as_south'&&t.tissueKg>0));assert.equal(fixtures.ending.state.ending.kind,'planetary-organism');
 const manifest={kind:'v056-art-browser-inputs',version:1,scope:'Six immutable native inputs for nine read-only desktop checks; not 72 played scenes, a campaign, or new ending acceptance.',fixtures:entries,selected:{environmentId:environment.id,newsPublicationId:human.id,newsArticleId:human.articleId,planetaryTheaterId:'as_south'}};
 if(writeManifest){await mkdir(resolve(root,'docs/qa/v056-art-inputs'),{recursive:true});await writeFile(inside(root,ART_INPUT_PATH),JSON.stringify(manifest,null,2)+'\n');}
 const bytes=await readFile(inside(root,ART_INPUT_PATH));assert.deepEqual(JSON.parse(bytes),manifest,'Pinned input metadata/bytes must match');return {fixtures,views,identity:{manifestPath:ART_INPUT_PATH,manifestSha256:sha256(bytes),...manifest}};
}
export async function createArtIdentity({root=process.cwd()}={}){
 const read=p=>readFile(inside(root,p)),mb=await read('dist/build-manifest.json'),m=JSON.parse(mb),source=await fingerprintFiles(resolve(root,'src'));
 assert.equal(m.sourceSha256,source.sha256);assert.deepEqual(m.inputs,source.files.map(f=>({...f,path:'src/'+f.path})));assert.deepEqual(m.entrypoints,BUNDLED_ENTRYPOINTS);
 const assets=await fingerprintFiles(inside(root,'dist/'+m.assetPath));assert.equal(assets.sha256,m.assetSha256);assert.deepEqual(assets.files,m.outputs);assert.equal(m.assetPath,'assets/'+m.assetSha256.slice(0,16));
 const sourceIndex=await read('index.html'),index=await read('dist/index.html'),pkg=await read('package.json');assert.equal(m.release,'0.56.0');assert.equal(JSON.parse(pkg).version,m.release);assert.equal(index.toString(),sourceIndex.toString().replaceAll('./src/','./'+m.assetPath+'/').replace('</head>',`  <meta name="game-release" content="${m.release}" />\n</head>`));
 assert.equal(GAME_ART_MANIFEST.length,72);assert(GAME_ART_MANIFEST.every(a=>a.status==='ready'&&a.src&&Number.isInteger(a.width)&&Number.isInteger(a.height)));
 const recipeFiles={};for(const p of ART_RECIPE_FILES)recipeFiles[p]=sha256(await read(p));
 return {release:m.release,sourceSha256:source.sha256,assetSha256:m.assetSha256,assetPath:m.assetPath,manifestSha256:sha256(mb),indexSha256:sha256(index),sourceIndexSha256:sha256(sourceIndex),packageSha256:sha256(pkg),recipeFiles};
}
export function validateArtCarry(prior,{identity,inputs}){assert.equal(prior.kind,'v056-game-art-browser');assert.deepEqual(prior.build,identity,'Resume requires identical final source/build/recipe');assert.deepEqual(prior.inputs,inputs,'Resume requires identical input bytes');assert.deepEqual(prior.errors,[]);assert.equal(new Set(prior.checks.map(c=>c.name)).size,prior.checks.length);for(const c of prior.checks){assert(ART_CHECKS.includes(c.name));assert(c.passed&&c.ownersUnchanged&&!c.horizontalOverflow);assert(c.artifacts.length>=3);}return prior.checks.map(c=>c.name);}
export function assertArtReport(report,{identity,inputs}){
 validateArtCarry(report,{identity,inputs});assert.equal(report.passed,true);assert.equal(report.ciExecution,true);assert.equal(report.browserChecksRun,true);assert.equal(report.campaignAcceptance,false);assert.equal(report.execution.provider,'github-actions');assert.match(report.execution.sourceCommit,/^[a-f0-9]{40}$/);assert.match(report.execution.runId,/^[1-9][0-9]*$/);
 assert.deepEqual(report.checks.map(c=>c.name).sort(),[...ART_CHECKS].sort());
 const expectedArt={'microbial-portrait':'O03','rooted-body-and-organ':'A02','known-environment':'E05','mobile-body':'O07','hidden-phase':'P07','published-human-news':'H03','planetary-map-zoom-anatomy':'O11','actual-ending':'T04','reduced-motion-read-only-reload':'O03'};
 for(const c of report.checks){assert.equal(c.width,1440);assert(c.art.some(a=>a.id===expectedArt[c.name]));assert(c.startupArtRequests.length<4);assert(c.art.length>0);assert(c.art.every(a=>a.complete&&a.naturalWidth>0&&a.loading==='lazy'&&a.decoding==='async'&&a.attributeWidth===a.naturalWidth&&a.attributeHeight===a.naturalHeight));assert(c.requestedArtIds.length<72,'No all-catalog eager download');assert(c.requestedArtIds.every(id=>GAME_ART_MANIFEST.some(a=>a.id===id&&a.status==='ready')));assert(c.controlsChecked>0);assert(c.artifacts.some(a=>a.kind==='screenshot')&&c.artifacts.some(a=>a.kind==='save'));}
 assert(report.checks.find(c=>c.name==='planetary-map-zoom-anatomy').regionalZoom);assert(report.checks.find(c=>c.name==='published-human-news').storedArticleExact);assert(report.checks.find(c=>c.name==='reduced-motion-read-only-reload').reloadVerified);assert(report.checks.find(c=>c.name==='reduced-motion-read-only-reload').reducedMotion);return true;
}
export async function verifyGameArt({root=process.cwd(),evidencePath=ART_REPORT_PATH}={}){
 const {fixtures,identity:inputs}=await prepareArtInputs({root}),identity=await createArtIdentity({root}),path=inside(root,evidencePath),report=JSON.parse(await readFile(path));assertArtReport(report,{identity,inputs});
 for(const c of report.checks)for(const a of c.artifacts){const bytes=await readFile(inside(dirname(path),a.path));assert.equal(sha256(bytes),a.sha256);if(a.kind==='screenshot')assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');if(a.kind==='save')assert.deepEqual(artOwners(JSON.parse(bytes)),artOwners(fixtures[c.fixtureId].state),c.name+' save owners');if(a.kind==='html')assert.match(bytes.toString(),/data-game-art=/);}
 if(report.resume){const bytes=await readFile(inside(dirname(path),report.resume.priorReport));assert.equal(sha256(bytes),report.resume.priorReportSha256);const prior=JSON.parse(bytes);validateArtCarry(prior,{identity,inputs});for(const c of report.checks.filter(c=>c.carried))assert.deepEqual(c,{...prior.checks.find(p=>p.name===c.name),carried:true});}
 return {release:identity.release,checks:report.checks.length,runUrl:report.execution.runUrl};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){if(process.argv.includes('--prepare-inputs'))console.log(JSON.stringify((await prepareArtInputs({writeManifest:true})).identity));else console.log(JSON.stringify(await verifyGameArt({evidencePath:process.argv.find(x=>x.startsWith('--evidence='))?.slice(11)||ART_REPORT_PATH})));}
