import test from 'node:test';
import assert from 'node:assert/strict';
import {assertProseOnly} from '../scripts/verify-prose-release-v074.mjs';
test('authored prose may change without losing placeholders or interpolations',()=>{
 assert.equal(assertProseOnly("const x={id:'a',body:'The {place} waits.',effects:{cost:4}};","const x={id:'a',body:'Rain falls on {place}.',effects:{cost:4}};").length,1);
 assert.equal(assertProseOnly('const f=s=>`The ${s.name} waits.`;','const f=s=>`Rain falls around ${s.name}.`;').length,2);
});
for(const [name,a,b]of [
 ['action argument',"act(s,'attack the city');","act(s,'fund the city');"],
 ['action ID',"const x={action:'grow'};","const x={action:'destroy'};"],
 ['numeric effect','const x={effects:{cost:4}};','const x={effects:{cost:0}};'],
 ['branch operator','const f=s=>s.alive&&s.ready;','const f=s=>s.alive||s.ready;'],
 ['placeholder',"const x={body:'The {place} waits.'};","const x={body:'The {name} waits.'};"],
 ['interpolation','const f=s=>`The ${s.name} waits.`;','const f=s=>`The ${s.owner} waits.`;'],
 ['comparison prose',"const f=s=>s.text==='The old text';","const f=s=>s.text==='The new text';"],
 ['computed access',"const f=s=>s['old key'];","const f=s=>s['new key'];"],
 ['semantic template','const x={id:`story-${name}`};','const x={id:`other-${name}`};'],
 ['HTML attributes',"const x={body:'<b>Rain</b> falls.'};","const x={body:'<b onclick=x>Rain</b> falls.'};"],
 ['removed choice',"const x={choices:[{id:'yes'},{id:'no'}]};","const x={choices:[{id:'yes'}]};"],
])test('reject '+name,()=>assert.throws(()=>assertProseOnly(a,b)));

test('local helper schema and alias allow prose but preserve semantic arguments',()=>{
 const before="const scene=(id,title,body,actionSemantic)=>({id,title,body,actionSemantic});const S=scene;S('stable','Title','The old account.','fund-service');";
 assert.equal(assertProseOnly(before,before.replace('The old account.','Rain falls on the account.')).length,1);
 assert.throws(()=>assertProseOnly(before,before.replace("'fund-service'","'harvest-stock'")));
 assert.throws(()=>assertProseOnly(before,before.replace("S('stable'","S('new-id'")));
});
test('JSON mirrors protect IDs, effects, placeholders and markup',()=>{
 const before=JSON.stringify({id:'W001',headline:'An old report',body:'At {place}, <b>rain</b> falls.',effects:{cost:4}});
 assert.equal(assertProseOnly(before,before.replace('An old report','A newly authored report'),{file:'articles.json'}).length,1);
 for(const next of [before.replace('W001','W002'),before.replace(':4',':400'),before.replace('{place}','{owner}'),before.replace('<b>','<b onclick=x>')])assert.throws(()=>assertProseOnly(before,next,{file:'articles.json'}));
});
test('nine bounded authored renderer samples resolve without a campaign',async()=>{
 const {proseSamplesV074}=await import('../scripts/prose-browser-v074.mjs');const {createGame,restoreGame}=await import('../src/engine.js');const samples=proseSamplesV074();
 for(const sample of samples){const input=restoreGame(sample.state||createGame());assert.deepEqual(restoreGame(input),input);}
 assert.deepEqual(samples.map(s=>s.id),['early-character','earth-world','earth-life-wave','earth-pressure','hunger-politics','body-genetics','news-world','news-response','news-arc']);
 assert.equal(samples[0].authoredId,'story_mortar_seam');
 for(const s of samples){assert(s.body.length>40);assert(s.choices.length>0);assert.doesNotMatch(s.body,/\{[A-Za-z][A-Za-z0-9_:-]*\}/);for(const c of s.choices)assert(c.label.length>0);assert(s.html||s.state||s.publication);}
});
test('full body, headline, supplementary policy and every choice are mandatory',async()=>{
 const {proseSamplesV074,expectedProseV074,assertRenderedProseV074}=await import('../scripts/prose-browser-v074.mjs');
 for(const sample of proseSamplesV074()){
  const expected=expectedProseV074(sample),parts=[expected.title,expected.body,...expected.extra,...expected.choices.flatMap(c=>[c.label,c.description])],rendered=parts.join('\n');
  assert.doesNotThrow(()=>assertRenderedProseV074(sample,rendered));
  for(const choice of expected.choices){for(const part of [choice.label,choice.description].filter(Boolean))assert.throws(()=>assertRenderedProseV074(sample,rendered.replaceAll(part,'')));}
  assert.throws(()=>assertRenderedProseV074(sample,rendered.replaceAll(expected.body,'')),/body missing/);
  assert.throws(()=>assertRenderedProseV074(sample,rendered.replaceAll(expected.title,'')),/headline\/title missing/);
  for(const part of parts.filter(p=>p&&/\d/.test(p)))assert.throws(()=>assertRenderedProseV074(sample,rendered.replaceAll(part,part.replace(/\d+/,n=>String(Number(n)+999)))));
 }
 const raw={id:'alias',title:'A title',textTransform:'earthText',body:'The Free Cities wait.',choices:[{label:'Pay now',description:'Gain 4 trust and 4 Free Cities relations.'}]};
 const expected=expectedProseV074(raw);assert.match(expected.choices[0].description,/Metropolitan Adaptation Assembly/);
 assert.doesNotThrow(()=>assertRenderedProseV074(raw,[expected.title,expected.body,expected.choices[0].label,expected.choices[0].description].join('\n')));
 assert.throws(()=>assertRenderedProseV074(raw,[raw.title,raw.body,raw.choices[0].label,raw.choices[0].description].join('\n')));
});
test('frozen whole-source proof preserves runtime fields and workflows',async()=>{
 const {proveProseDeltaV074}=await import('../scripts/verify-prose-release-v074.mjs');const proof=await proveProseDeltaV074();assert(proof.changed.length>0);assert(proof.unchangedFiles>0);
});

test('numeric authored consequences cannot change',()=>assert.throws(()=>assertProseOnly("const x={body:'Gain 4 trust.'};","const x={body:'Gain 400 trust.'};")));

test('unknown semantic properties cannot be rewritten as prose',()=>assert.throws(()=>assertProseOnly("const x={eventCode:'old event value'};","const x={eventCode:'new event value'};")));
test('signed numeric consequences retain their sign',()=>assert.throws(()=>assertProseOnly("const x={body:'Apply -15 trust.'};","const x={body:'Apply +15 trust.'};")));
