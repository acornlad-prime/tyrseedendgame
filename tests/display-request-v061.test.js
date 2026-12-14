import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {displayRequestSignature,displayReplyMatches,displayNeedsRefresh} from '../src/display-request.js';
const request={version:1,tab:'operations',siteId:'hollow',theaterId:'australia',openSections:[],drafts:{support:40}};
const signature=displayRequestSignature(request),meta={id:8,requestSignature:signature,snapshotRevision:10};
const reply={...meta};
test('display signature covers screen, site, theater, disclosure and draft changes deterministically',()=>{
 assert.equal(signature,displayRequestSignature({drafts:{support:40},openSections:[],theaterId:'australia',siteId:'hollow',tab:'operations',version:1}));
 for(const change of [{tab:'body'},{siteId:'marsh'},{theaterId:'china'},{openSections:['invasion-plans-australia']},{drafts:{support:50}}])assert.notEqual(signature,displayRequestSignature({...request,...change}));
});
test('only visible matching request and snapshot revision can publish a display reply',()=>{
 assert.equal(displayReplyMatches(meta,reply,{revision:10,signature}),true);
 for(const response of [{...reply,id:7},{...reply,snapshotRevision:9},{...reply,requestSignature:'old'}])assert.equal(displayReplyMatches(meta,response,{revision:10,signature}),false);
 assert.equal(displayReplyMatches(meta,reply,{revision:11,minimumRevision:9,signature}),true,'elapsed-only native advancement does not starve compatible reports');
 assert.equal(displayReplyMatches(meta,reply,{revision:11,minimumRevision:11,signature}),false,'older reports cannot replace a newer displayed revision');
 assert.equal(displayReplyMatches(meta,reply,{revision:9,signature}),false,'a future snapshot cannot be admitted');
 assert.equal(displayReplyMatches(meta,reply,{revision:10,signature:'changed'}),false);
 assert.equal(displayReplyMatches(meta,reply,{revision:10,signature,visible:false}),false);
});
test('display worker never adopts authority and coordinator tracks plan disclosure requests',()=>{
 const worker=readFileSync(new URL('../src/view-worker.js',import.meta.url),'utf8'),app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 assert.match(worker,/displayStateFor\(state,view,options\?\.displayRequest\)/);
 assert.doesNotMatch(worker,/adoptSimulationSnapshot|advance\(|act\(|localStorage/);
 assert.match(app,/displayReplyMatches\(meta,data/);
 assert.match(app,/requestSignature:meta.requestSignature,snapshotRevision:meta.snapshotRevision/);
 assert.match(app,/invasion-\(plans\|substrate\)-/);
 assert.match(app,/const workspaceBlocked=!projectionPaintable\(\)/);
});

test('first-paint selection normalization schedules a fresh report even when native time is unchanged',()=>{
 const first={...request,selection:{bodyWorkspace:null}},resolved={...request,selection:{bodyWorkspace:{tool:'ground',category:'all',organId:null}}};
 const old={requestSignature:displayRequestSignature(first)};
 assert(displayNeedsRefresh(old,{signature:displayRequestSignature(resolved),elapsed:10},10));
 const current={requestSignature:displayRequestSignature(resolved)};
 assert.equal(displayNeedsRefresh(current,{signature:current.requestSignature,elapsed:10},10),false);
 assert(displayNeedsRefresh(current,{signature:current.requestSignature,elapsed:11},10));
 const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 assert.match(app,/paintProjection\(displayProjection\);\s*projectionWanted=displayNeedsRefresh/);
});
