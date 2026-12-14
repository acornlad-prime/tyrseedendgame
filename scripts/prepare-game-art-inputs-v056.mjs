#!/usr/bin/env node
/** One bounded native continuation for a real published human-news illustration.
 * Existing fixtures are reused unchanged. No resource, population or fact grants. */
import fs from 'node:fs';import assert from 'node:assert/strict';import {gunzipSync,gzipSync}from'node:zlib';import{createHash}from'node:crypto';
import{restoreGame,act,step}from'../src/engine.js';import{gameArtContext}from'../src/game-art-ui.js';
const sha=x=>createHash('sha256').update(x).digest('hex'),dir='docs/qa/v056-art-inputs';
const source='docs/qa/v055-news-inputs/reactive.json.gz.b64',bytes=fs.readFileSync(source),raw=JSON.parse(gunzipSync(Buffer.from(bytes.toString().trim(),'base64'))),s=restoreGame(raw),start=s.elapsed;
assert.equal(sha(bytes),'79b9b8d984afc62d31a6e71d83f438cc24773caf6d0558e9a6ea2899f33ff02d');assert.equal(s.paused,true);assert(!s.event&&!s.ending&&!s.lifeStory?.pending);
const commands=[],r=act(s,'pause');assert(r.ok);commands.push({at:start,action:'pause'});let publication=null,steps=0;
while(s.elapsed-start<60&&!publication){assert(!s.paused&&!s.event&&!s.ending&&!s.lifeStory?.pending,'Stop at any genuine native decision');const prior=s.elapsed;step(s,.25);assert.equal(s.elapsed,prior+.25);steps++;publication=s.worldNews.publications.find(p=>gameArtContext('news',{state:s,publication:p,archive:true}));}
assert(publication,'No H-family report within bounded 60 native seconds; do not fabricate one');assert.equal(act(s,'pause').ok,true);commands.push({at:s.elapsed,action:'pause'});assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
const path=dir+'/published-human-news.json.gz.b64';assert(!fs.existsSync(path),'Do not overwrite immutable input');fs.mkdirSync(dir,{recursive:true});const encoded=gzipSync(Buffer.from(JSON.stringify(s)),{level:9}).toString('base64')+'\n';fs.writeFileSync(path,encoded);
const proof={kind:'v056-art-native-news-input',source,sourceSha256:sha(bytes),path,sha256:sha(encoded),stateSha256:sha(JSON.stringify(s)),startedAt:start,elapsed:s.elapsed,nativeSeconds:s.elapsed-start,quartersteps:steps,commands,publicationId:publication.id,articleId:publication.articleId,trigger:publication.evidence.trigger,noGrants:true,noAuthoredEvidence:true,fullCampaign:false};fs.writeFileSync(dir+'/news-provenance.json',JSON.stringify(proof,null,2)+'\n');console.log(JSON.stringify(proof));
