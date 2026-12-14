import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const source=fs.readFileSync(new URL('../scripts/planetary-paired-runtime-v050.mjs',import.meta.url),'utf8');
test('prior sanity changes only sample count and labels, not strict input timing or sustained duration',()=>{
 const config=source.slice(source.indexOf('const sanityOnly='),source.indexOf('const sha='));
 for(const [args,expected]of [[['--sustained'],{rounds:3,speeds:[10],duration:60,inputCount:12,sanityOnly:false}],[['--sustained','--sanity-only'],{rounds:1,speeds:[10],duration:60,inputCount:12,sanityOnly:true}],[['--sustained','--paired-once'],{rounds:1,speeds:[10],duration:60,inputCount:12,sanityOnly:false}]]){const c={process:{argv:args}};vm.createContext(c);vm.runInContext(config+'globalThis.result={rounds,speeds,duration,inputCount,sanityOnly}',c);assert.deepEqual(JSON.parse(JSON.stringify(c.result)),expected);}
 assert.match(source,/report.samples.length===speeds.length\*rounds\*\(sanityOnly\?1:2\)/);
 assert.match(source,/report.kind='planetary-v054-final-source-sanity'/);
 assert.match(source,/r.inputLatency.p95<200&&r.inputLatency.max<500/);
});

test('one controlled pair retains both arms, exact runtime source gate and predeclared no-repeat rule',()=>{
 assert.match(source,/pairedRounds:sanityOnly\?0:rounds/);assert.match(source,/if\(pairedOnce\)report.kind='planetary-v054-controlled-prior-pair'/);
 const workflow=fs.readFileSync(new URL('../.github/workflows/active-audit.yml',import.meta.url),'utf8'),wrapper=fs.readFileSync(new URL('../scripts/planetary-runtime-v054.mjs',import.meta.url),'utf8');
 assert.match(workflow,/git diff --exit-code 31121797766271ca8c720ba18d4527532af56fd5 -- src package.json package-lock.json scripts\/build.mjs/);assert.match(workflow,/--baseline-commit=8d2f3fa329c62a3e7ce4a8fb0acd87747aa73046 .*--paired-once/);assert.match(wrapper,/do not repeat until green/);
 const config=source.slice(source.indexOf('const sanityOnly='),source.indexOf('const sha=')),c={process:{argv:['--paired-once','--sanity-only']}};vm.createContext(c);assert.throws(()=>vm.runInContext(config,c),/not both/);
});
