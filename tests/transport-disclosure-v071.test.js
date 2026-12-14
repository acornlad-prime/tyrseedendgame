import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('transport accounting closes before the surrounding review and its action footer',()=>{
 const source=readFileSync(new URL('../src/planetary-invasion-ui.js',import.meta.url),'utf8');
 const start=source.indexOf('function transportEstimate('),end=source.indexOf('\nexport function planetaryIntakeQuotePreview',start),body=source.slice(start,end);
 assert.equal((body.match(/<details\b/g)||[]).length,1);
 assert.equal((body.match(/<\/details>/g)||[]).length,1);
 assert.match(body,/<\/details><\/div>`;\n}\n$/);
});

test('ordinary transport and source labels use player language',()=>{
 const source=readFileSync(new URL('../src/planetary-invasion-ui.js',import.meta.url),'utf8');
 assert.doesNotMatch(source,/original native body|Finite native source limit|Maximum native source to consume|Native-body supply to/);
 assert.match(source,/Available source limit/);assert.match(source,/Maximum source to consume/);assert.match(source,/Local-body supply to/);
});

test('final awakening does not imply Earth leaves with the fleet',()=>{
 const source=readFileSync(new URL('../src/planetary-invasion-ui.js',import.meta.url),'utf8');assert.doesNotMatch(source,/The fleet carries it outward/);assert.match(source,/The planet remains here; its hunting limbs can reach outward/);
});

test('nursery generic accounting and guard release do not duplicate their specialized review',()=>{
 const source=readFileSync(new URL('../src/planetary-invasion-ui.js',import.meta.url),'utf8');assert.match(source,/!nursery&&Number.isFinite\(q.workKg\)/);assert.match(source,/!nursery&&Number.isFinite\(q.attentionDemand\)/);assert.match(source,/'planetary-awakening-prepare-stop'\].includes\(p.action\)&&q.ok\?'':/);assert.doesNotMatch(source,/native local biomass units|paid native project|existing native control/);assert.match(source,/local biomass units/);assert.match(source,/growth begins after payment/);
});
