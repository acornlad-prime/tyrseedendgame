import test from 'node:test';
import assert from 'node:assert/strict';
import {assertProseOnly} from '../scripts/verify-prose-release-v073.mjs';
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
test('frozen runtime delta preserves every non-prose AST field and workflow byte',async()=>{
 const {proveProseDeltaV073}=await import('../scripts/verify-prose-release-v073.mjs');
 const proof=await proveProseDeltaV073();assert(proof.changed.length>0);assert(proof.unchangedRuntimeFiles>0);
});
test('actual story contexts restore and all six production renderer samples resolve',async()=>{
 const {proseSamplesV073}=await import('../scripts/prose-browser-v073.mjs');const samples=proseSamplesV073();
 assert.deepEqual(samples.map(s=>s.id),['early-character','late-character','early-world','late-world','life-character','ending']);
 assert.equal(samples[0].authoredId,'story_word_for_hunger');assert.equal(samples[0].state.story.pending.contact,'Ilya');assert.equal(samples[0].state.flags.visitorLost,false);assert.match(samples[0].body,/Ilya/);
 assert.equal(samples[1].authoredId,'story_contact_last_bottle');assert.equal(samples[1].state.story.pending.contact,'Sora');assert.equal(samples[1].state.flags.visitorLost,true);assert.match(samples[1].body,/Sora/);
 for(const s of samples){assert(s.body.length>40);assert(s.choices.length>0);assert.doesNotMatch(s.body,/\{[A-Za-z][A-Za-z0-9_:-]*\}/);for(const c of s.choices)assert(c.label.length>0);if(s.html)assert(s.html.includes(s.title));else assert(s.state.story.pending);}
});
test('description acceptance applies the production Earth aliases without omitting any prose',async()=>{
 const {proseSamplesV073,expectedProseV073,assertRenderedProseV073}=await import('../scripts/prose-browser-v073.mjs');
 const sample=proseSamplesV073()[0],expected=expectedProseV073(sample);
 assert.equal(sample.choices[0].description,'Gain 4 trust and 4 Free Cities relations.');
 assert.equal(expected.choices[0].description,'Gain 4 trust and 4 Metropolitan Adaptation Assembly relations.');
 const rendered=[expected.body,...expected.choices.flatMap(c=>[c.label,c.description])].join('\n');
 assert.doesNotThrow(()=>assertRenderedProseV073(sample,rendered));
 assert.throws(()=>assertRenderedProseV073(sample,rendered.replace(expected.choices[0].description,'')),/description missing/);
 assert.throws(()=>assertRenderedProseV073(sample,rendered.replace('Gain 4 trust','Gain 400 trust')),/description missing/);
 assert.throws(()=>assertRenderedProseV073(sample,[sample.body,...sample.choices.flatMap(c=>[c.label,c.description])].join('\n')),/description missing/);
 const life=proseSamplesV073().find(s=>s.id==='life-character');assert.equal(life.textTransform,'earthText');assert(!life.html.includes('Free Cities'));
});
