import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {quoteOriginalBodyOrder} from '../src/engine.js';
const path=new URL('./fixtures/planetary-mind-v045/earned-supported-half-billion-v1.json.gz.b64',import.meta.url);
function earned(){const bytes=gunzipSync(Buffer.from(readFileSync(path,'utf8'),'base64'));assert.equal(createHash('sha256').update(bytes).digest('hex'),'360c869d82a56b5c9330f17a2e3bbd58d49547179e49972e7637bfd50841fdb5');return JSON.parse(bytes);}
test('explicit original-body reviews use native actions without changing earned owners or identity',()=>{
 const s=earned(),before=JSON.stringify(s),site=s.sites.find(t=>t.id===s.microbialOrigin.siteId);
 const sleep=quoteOriginalBodyOrder(s,{mode:'reserve',organId:'feeder'});assert.equal(sleep.ok,true);assert.equal(sleep.action,'body-sleep');assert.equal(sleep.payload.amount,1);assert.equal(sleep.siteId,site.id);assert.equal(sleep.benefitIsPending,false);
 const reclaim=quoteOriginalBodyOrder(s,{mode:'reclaim',organId:'feeder'});assert.equal(reclaim.ok,true);assert.equal(reclaim.action,'reabsorb');assert.equal(reclaim.duration,15);assert.equal(reclaim.benefitIsPending,true);assert.equal(reclaim.cost,0);assert.equal(reclaim.originalIdentityPreserved,true);assert.equal(JSON.stringify(s),before);
 const repurpose=quoteOriginalBodyOrder(s,{mode:'repurpose',organId:'feeder'});assert.equal(repurpose.ok,false);assert.match(repurpose.reason,/body space/);assert.equal(JSON.stringify(s),before);
});
test('unavailable original body and invalid target never fall back to another owned body',()=>{
 const s=earned(),original=s.sites.find(t=>t.id===s.microbialOrigin.siteId);original.owned=false;
 assert.equal(quoteOriginalBodyOrder(s,{mode:'reclaim',organId:'feeder'}).ok,false);original.owned=true;
 assert.equal(quoteOriginalBodyOrder(s,{mode:'repurpose',organId:'invented'}).ok,false);
 assert.equal(quoteOriginalBodyOrder(s,{mode:'free-upgrade',organId:'feeder'}).ok,false);
 s.ending={kind:'planetary-organism'};assert.equal(quoteOriginalBodyOrder(s,{mode:'reclaim',organId:'feeder'}).ok,false);
});
