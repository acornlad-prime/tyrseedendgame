import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync,mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {FreshPathDriver,digest} from '../scripts/helpers/fresh-path-driver.mjs';
import {forkAssistedCheckpoint,grantSiteBiomass,VALIDATION_MODE,preserveParentEvidence} from '../scripts/helpers/resource-assisted-continuation.mjs';
test('assistance forks immutable earned evidence and reconciles external-only funding',()=>{
 const root=mkdtempSync(join(tmpdir(),'lh-assisted-'));
 try {
 const source=join(root,'earned'), output=join(root,'assisted');
 const earned=new FreshPathDriver({rowId:'cultivation-partnership',output:source});
 const checkpoint=readFileSync(earned.checkpoint), journal=readFileSync(earned.events);
 assert.throws(()=>grantSiteBiomass(earned,{siteId:'hollow',amount:100,reason:'test'}));
 forkAssistedCheckpoint({source,output});
 const d=new FreshPathDriver({rowId:earned.row.id,output,resume:true});
 assert.equal(d.record.provenance.runId,earned.record.provenance.runId);
 assert.equal(d.record.assistance.parent.checkpointSha256,digest(checkpoint));
 assert.equal(d.summary().validationMode,VALIDATION_MODE);
 const before=structuredClone(d.state),entry=grantSiteBiomass(d,{siteId:'hollow',amount:123,reason:'Bypass gathering for actual public build.'});
 before.sites.find(x=>x.id==='hollow').biomass+=123; before.biomass+=123;
 assert.deepEqual(d.state,before,'Only store and central aggregate may change');
 assert.equal(entry.amount,123);assert.equal(entry.afterStateSha256,digest(JSON.stringify(d.state)));
 assert.equal(d.record.assistance.totalExternalBiomass,123);
 assert.deepEqual(readFileSync(earned.checkpoint),checkpoint);assert.deepEqual(readFileSync(earned.events),journal);
 assert.throws(()=>grantSiteBiomass(d,{siteId:'marsh',amount:1,reason:'unowned'}));
 assert.throws(()=>grantSiteBiomass(d,{siteId:'hollow',amount:Infinity,reason:'invalid'}));
 new FreshPathDriver({rowId:d.row.id,output,resume:true});
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('later journal tail requires explicit exclusion and remains untouched',()=>{
 const root=mkdtempSync(join(tmpdir(),'lh-assisted-'));
 try {
 const source=join(root,'earned'),output=join(root,'assisted');
 const d=new FreshPathDriver({rowId:'migratory-unified',output:source});
 d.log('uncheckpointed-inspection',{note:'Not replayable'});
 const journal=readFileSync(d.events);
 assert.throws(()=>forkAssistedCheckpoint({source,output}),/explicit exclusion/);
 forkAssistedCheckpoint({source,output,allowExcludedTail:true});
 const fork=new FreshPathDriver({rowId:d.row.id,output,resume:true});
 assert.equal(fork.record.assistance.excludedJournalTail.events,1);
 assert.deepEqual(readFileSync(d.events),journal);
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('fork preserves relative sources and audits, excludes stale reports',()=>{
 const root=mkdtempSync(join(tmpdir(),'lh-assisted-'));
 try {
 const source=join(root,'earned'),output=join(root,'nested','assisted');
 const d=new FreshPathDriver({rowId:'migratory-unified',output:source});
 mkdirSync(join(source,'planetary-sources'));
 const snapshot=Buffer.from('immutable compressed fixture bytes');
 writeFileSync(join(source,'planetary-sources','native.json.gz'),snapshot);
 writeFileSync(join(source,'recovery-audit.json'),'audit');
 d.record.progress.planetaryAcceptance={sourceFiles:[{file:'planetary-sources/native.json.gz'}]};d.save();
 forkAssistedCheckpoint({source,output});
 assert.deepEqual(readFileSync(join(output,'planetary-sources','native.json.gz')),snapshot);
 assert.equal(readFileSync(join(output,'recovery-audit.json'),'utf8'),'audit');
 assert(!existsSync(join(output,'report.json')));
 const manifest=preserveParentEvidence({source,output});
 assert.equal(manifest.files.length,2);
 assert.equal(manifest.files.find(x=>x.file.endsWith('.gz')).sha256,digest(snapshot));
 writeFileSync(join(output,'recovery-audit.json'),'conflict');
 assert.throws(()=>preserveParentEvidence({source,output}),/Refusing to overwrite/);
 assert.equal(readFileSync(join(source,'recovery-audit.json'),'utf8'),'audit');
 }finally{rmSync(root,{recursive:true,force:true});}
});
