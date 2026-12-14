/** Explicit one-run continuation. Never alters default release coverage. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const sha=(algorithm,bytes)=>createHash(algorithm).update(bytes).digest('hex');
export function validateBrowserTailEvidence(manifest,prior,labels){
 assert.equal(manifest.sourceRunId,39839529771);assert.equal(manifest.sourceCommit,'422f901c3f4e213c942c70e420e860e4a2e245b0');
 assert.equal(manifest.artifactId,12451679030);
 assert.deepEqual(manifest.scenarioLabels,labels,'Scenario catalog changed since prior evidence');
 assert.equal(prior.passed,false);assert.equal(prior.stage,'prepared-stellar-civic-consent-1440');
 assert.equal(prior.message,'Only explicitly absent expansion owners can adopt action-continuation history');
 assert.equal(prior.browserChecksRun,true);assert.deepEqual(prior.runtimeErrors,[]);
 const index=labels.indexOf('prepared-stellar-civic-consent');assert.equal(index,31);assert.equal(labels.length,33);
 assert.deepEqual(prior.completedChecks,labels.slice(0,index).map(label=>({label,width:1440})),'Prior evidence must prove the entire exact desktop prefix');
 return prior.completedChecks;
}
export function loadBrowserTailResume({root,labels,mode='none'}){
 assert(['none','stellar-desktop-tail'].includes(mode),'Unknown browser resume mode');
 if(mode==='none')return null;
 const directory=join(root,'docs/qa/v034/browser-tail-evidence');
 const manifestBytes=readFileSync(join(directory,'manifest.json'));
 assert.equal(sha('sha256',manifestBytes),'6044ab801685595ed7bb5906a9278782f645d37364d868907d670eb437c5cac4','Reviewed prior evidence manifest checksum');
 const manifest=JSON.parse(manifestBytes);
 const bytes=readFileSync(join(directory,'prior-result.json'));
 assert.equal(sha('sha256',bytes),manifest.resultSha256,'Prior result evidence checksum');
 const inheritedChecks=validateBrowserTailEvidence(manifest,JSON.parse(bytes),labels);
 for(const {path,gitBlobSha} of manifest.unchangedInputs){
  const content=readFileSync(join(root,path));
  assert.equal(sha('sha1',Buffer.concat([Buffer.from('blob '+content.length+'\0'),content])),gitBlobSha,'Prior evidence invalidated by changed runtime/cache input: '+path);
 }
 return {mode,sourceRunId:manifest.sourceRunId,sourceCommit:manifest.sourceCommit,sourceUrl:manifest.sourceUrl,artifactId:manifest.artifactId,artifactZipSha256:manifest.artifactZipSha256,resultSha256:manifest.resultSha256,verifiedUnchangedInputs:manifest.unchangedInputs.length,inheritedChecks};
}

export function validateCompletedBrowserEvidence(mandatory,result,labels,resumeEvidence){
 const all=[1440,390].flatMap(width=>labels.map(label=>({label,width})));
 assert.equal(mandatory.passed,true);assert.equal(mandatory.browserChecksRun,true);
 assert.equal(mandatory.campaignAcceptance,false);
 assert.deepEqual(mandatory.inheritedChecks,resumeEvidence.inheritedChecks);
 assert.deepEqual(mandatory.resumeEvidence,resumeEvidence);
 assert.deepEqual(mandatory.completedChecks,all.slice(31));
 assert.deepEqual(mandatory.combinedChecks,all);
 assert.deepEqual([...mandatory.inheritedChecks,...mandatory.completedChecks],all);
 assert.equal(result.passed,false);assert.equal(result.stage,'optional-stellar-pacing-390');
 assert.equal(result.browserChecksRun,true);assert.deepEqual(result.runtimeErrors,[]);
 assert.deepEqual(result.completedChecks,mandatory.completedChecks);
 assert.deepEqual(result.inheritedChecks,mandatory.inheritedChecks);
 assert.deepEqual(result.resumeEvidence,resumeEvidence);
 return all;
}
export function loadCompletedBrowserEvidence({root,labels,resumeEvidence}){
 const directory=join(root,'docs/qa/v034/browser-completed-evidence');
 const read=(name,expected)=>{
  const bytes=readFileSync(join(directory,name));
  assert.equal(sha('sha256',bytes),expected,'Completed browser evidence checksum: '+name);
  return JSON.parse(bytes);
 };
 const mandatory=read('mandatory-checks.json','2c68b75182496d6e52b3cc6f935082a23ca6fa9bdba2384baf098a4f46ecd1ca');
 const result=read('optional-failure.json','8923f12562ad2ffc5c6f11adede441c285e59219d510c40d91afa476d2584bfd');
 const combinedChecks=validateCompletedBrowserEvidence(mandatory,result,labels,resumeEvidence);
 return {sourceRunId:39842549385,sourceCommit:'c32a1ce50fb248a2803410f0293e974948c0bd24',
  sourceUrl:'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/39842549385',
  artifactId:12454141718,artifactZipSha256:'79bcc3a822c60650a522d4028db62a8df19d10f9da8f6aa69e9b6c07dbdf978f',
  mandatorySha256:'2c68b75182496d6e52b3cc6f935082a23ca6fa9bdba2384baf098a4f46ecd1ca',
  verifiedUnchangedInputs:resumeEvidence.verifiedUnchangedInputs,priorEvidence:resumeEvidence,
  combinedChecks,optionalPacingPassed:false};
}
