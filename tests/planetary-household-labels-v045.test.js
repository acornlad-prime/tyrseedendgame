import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {planetaryHarvestOrderView} from '../src/planetary-harvest-command.js';

test('known households remain distinct without exposing undiscovered names or changing people',()=>{
 const path=new URL('./fixtures/planetary-mind-v045/earned-continental-cortex-complete-v1.json.gz.b64',import.meta.url);
 const s=JSON.parse(gunzipSync(Buffer.from(fs.readFileSync(path,'utf8'),'base64')));
 const before=JSON.stringify(s),view=planetaryHarvestOrderView(s);
 const householdRows=view.blockers.filter(r=>r.theaterId==='eu_central'&&r.reason.includes('2 residents still belong'));
 assert.equal(householdRows.length,2);
 assert.ok(householdRows.some(r=>r.reason.startsWith('South Holland delta:')));
 assert.ok(householdRows.some(r=>r.reason.startsWith('Ruhr industrial region:')));
 assert.equal(JSON.stringify(s),before);
 const hidden=s.sites.find(t=>t.id==='floodplain');hidden.discovered=false;
 assert.ok(!planetaryHarvestOrderView(s).blockers.some(r=>r.reason.includes('South Holland delta:')));
});
