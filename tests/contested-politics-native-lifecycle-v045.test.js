import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {restoreGame,step} from '../src/engine.js';
import {createContestedPolitics,contestedPoliticsTick,contestedPoliticsSources,contestedPoliticsPinnedInstitutionIds} from '../src/contested-politics.js';
import {createInstitutions,institutionResidentProject} from '../src/institutions.js';
import {earthPressureReceiptIds} from '../src/earth-pressure-retention.js';

const fixture=new URL('./fixtures/planetary-mind-v045/earned-geological-anchors-interrupted-v2.json.gz.b64',import.meta.url);
const bytes=gunzipSync(Buffer.from(fs.readFileSync(fixture,'utf8'),'base64')),raw=JSON.parse(bytes);
const initiative=s=>s.contestedPolitics.initiatives.find(i=>i.id==='contested-politics-12');
const oldAsset=s=>s.institutions.projects.find(p=>p.id==='institution-32');
const replacement=s=>s.institutions.projects.find(p=>p.id==='institution-35');
const rebuilding=s=>s.humanAgendas.plans.find(p=>p.id==='human-57');

test('earned retired demonstration and separately paid rebuilding plan restore without exchanging histories',()=>{
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'a9ddb17afe49592271bf15bf15ad43ffbb3bbc2ca09456f6b8f7c6c9bcc8314e');
  assert.equal(raw.elapsed,34391.25);
  const before=JSON.stringify(raw),d=initiative(raw).demonstration,p=oldAsset(raw),q=replacement(raw),a=rebuilding(raw);
  assert.equal(d.projectId,p.id);assert.equal(d.startedAt,31171.5);
  assert.equal(p.status,'abandoned');assert.equal(p.endedAt,33493);
  assert.equal(p.paid.institution,240);assert.equal(p.paid.institutionLost,240);
  assert.equal(a.startedAt,34321.25);assert.equal(a.cost,24);assert.equal(a.resultId,q.id);
  assert.equal(q.startedAt,34332.75);assert.equal(q.paid.institution,240);
  assert.equal(q.status,'building');assert.equal(q.uptime,0);
  assert.deepEqual(restoreGame(structuredClone(raw)),raw);
  assert.equal(contestedPoliticsSources(raw).find(i=>i.id===initiative(raw).id).stage,'interrupted');
  assert.equal(JSON.stringify(raw),before,'Neither original trial nor rebuilt owner may be rewritten on load or projection.');
});

test('political restoration rejects counterfeit replacement owners and impossible trial chronology',()=>{
  for(const [label,mutate] of [
    ['old trial relabeled as new asset',s=>initiative(s).demonstration.projectId='institution-35'],
    ['future trial',s=>initiative(s).demonstration.startedAt=s.elapsed+.25],
    ['trial after original retirement',s=>initiative(s).demonstration.startedAt=33493.25],
    ['overlapping original and replacement',s=>oldAsset(s).endedAt=replacement(s).startedAt+.25],
    ['replacement predates paid plan',s=>replacement(s).startedAt=rebuilding(s).startedAt-.25],
    ['future replacement',s=>replacement(s).startedAt=s.elapsed+.25],
    ['replacement owner',s=>replacement(s).actorId='combine'],
    ['replacement location',s=>replacement(s).siteId='city'],
    ['replacement service kind',s=>replacement(s).kind='alternative_factory'],
    ['replacement payment',s=>replacement(s).paid.institution=0],
    ['replacement player share',s=>replacement(s).paid.player=1],
    ['replacement missing',s=>s.institutions.projects=s.institutions.projects.filter(p=>p.id!=='institution-35')],
    ['original asset missing',s=>s.institutions.projects=s.institutions.projects.filter(p=>p.id!=='institution-32')],
    ['old loss erased',s=>oldAsset(s).paid.institutionLost=0],
    ['old trial uptime credited to replacement',s=>replacement(s).uptime=oldAsset(s).uptime],
    ['trial baseline exceeds original owner',s=>initiative(s).demonstration.baselineUptime=oldAsset(s).uptime+1],
    ['plan claims historical original',s=>rebuilding(s).resultId=oldAsset(s).id],
    ['plan source changed',s=>rebuilding(s).sourceId='city'],
  ]){const counterfeit=structuredClone(raw);mutate(counterfeit);assert.throws(()=>restoreGame(counterfeit),/mandate|institution|human|civic/i,label);}
});

test('one earned microstep preserves both distinct native owners and exact restoration',()=>{
  const s=restoreGame(structuredClone(raw));step(s,.25/s.speed);
  assert.equal(s.elapsed,raw.elapsed+.25);
  assert.deepEqual(initiative(s).demonstration,initiative(raw).demonstration);
  assert.deepEqual(oldAsset(s),oldAsset(raw));
  assert.deepEqual(replacement(s).paid,replacement(raw).paid);
  assert.ok(replacement(s).progress>=replacement(raw).progress);
  assert.equal(rebuilding(s).resultId,replacement(s).id);
  assert.deepEqual(restoreGame(structuredClone(s)),s);
});

function authoredTrialBoundary(status='abandoned'){
  // Isolated controller fixture, deliberately not an earned campaign state.
  const s={elapsed:0,campaign:{act:4,factions:{cities:{biomass:1000,spent:144}}},sites:[{id:'city',owner:'cities',population:1000,industry:10,act:3,neighbors:['coast']},{id:'coast',owner:'cities',population:1000,industry:10,act:3,neighbors:['city']}],humanAgendas:{serial:3,evidence:[],plans:[]},institutions:{projects:[]}};
  s.contestedPolitics=createContestedPolitics(s);s.elapsed=100;s.contestedPolitics.nextDecisionAt=120;
  s.humanAgendas.plans.push({id:'human-1',kind:'inspect',actorId:'cities',siteId:'city',sourceId:'city',evidenceId:'human-3',startedAt:10,endedAt:70,status:'completed',cost:18},
    {id:'human-2',kind:'alternative',actorId:'cities',siteId:'city',sourceId:'city',evidenceId:'human-3',startedAt:20,status:'committed',resultId:'institution-1',cost:24});
  s.contestedPolitics.initiatives.push({id:'contested-politics-1',actorId:'cities',siteId:'city',witnessId:'city',evidenceId:'human-3',createdAt:0,doctrine:'independent',paused:false,receipts:{inspect:'human-1',alternative:'human-2',evacuate:null,protect:null},demonstration:null,revisions:[]});
  s.institutions.projects.push({id:'institution-1',actorId:'cities',kind:'civic_utilities',siteId:'city',targetId:null,status,joint:false,startedAt:30,endedAt:status==='abandoned'?90:null,paid:{institution:120,player:0},uptime:0,upkeepPaid:0});
  return s;
}

test('trial writer refuses retired or future assets while a live paid owner gets its own fresh baseline',()=>{
  for(const future of [false,true]){
    const s=authoredTrialBoundary(future?'building':'abandoned');if(future)s.institutions.projects[0].startedAt=101;
    contestedPoliticsTick(s,{},.25);
    assert.equal(s.contestedPolitics.initiatives[0].demonstration,null);
  }
  const s=authoredTrialBoundary('building');contestedPoliticsTick(s,{},.25);
  assert.deepEqual(s.contestedPolitics.initiatives[0].demonstration,{projectId:'institution-1',startedAt:100,baselineUptime:0,baselineUpkeep:0});
});

test('receipt attachment cannot silently move an existing trial to another neighboring service',()=>{
  const s=authoredTrialBoundary('building'),i=s.contestedPolitics.initiatives[0],p=s.humanAgendas.plans[1];
  i.demonstration={projectId:'institution-1',startedAt:80,baselineUptime:0,baselineUpkeep:0};i.receipts.alternative=null;
  p.sourceId='coast';p.resultId=null;p.status='preparing';
  contestedPoliticsTick(s,{},.25);
  assert.equal(i.receipts.alternative,null);assert.equal(i.demonstration.projectId,'institution-1');
});

test('native institutional trimming retains both bounded political proofs, not unrelated retired assets',()=>{
  const pinned=earthPressureReceiptIds(raw,'institution');
  assert.equal(pinned.has('institution-32'),true);assert.equal(pinned.has('institution-35'),true);
  assert.ok(contestedPoliticsPinnedInstitutionIds(raw).includes('institution-35'));
  // Authored retention pressure only: terminal records exercise the native
  // project's real trim path, not a fabricated earned continuation or ledger.
  const s={elapsed:40000,campaign:{act:4,daughters:[],factions:Object.fromEntries(['directorate','cities','combine','renewal'].map(id=>[id,{biomass:10000,spent:0,earned:0}]))},sites:[{id:'shield',owner:'directorate',population:1000,industry:10,act:4,neighbors:[]}],institutions:createInstitutions(),humanAgendas:{plans:[structuredClone(rebuilding(raw))]},contestedPolitics:{initiatives:[structuredClone(initiative(raw))]}};
  const retiredReplacement=structuredClone(replacement(raw));retiredReplacement.status='abandoned';retiredReplacement.endedAt=s.elapsed;retiredReplacement.paid.institutionLost=retiredReplacement.paid.institution;
  s.institutions.serial=2000;
  s.institutions.projects=[structuredClone(oldAsset(raw)),retiredReplacement,...Array.from({length:319},(_,n)=>({...structuredClone(oldAsset(raw)),id:`institution-${1000+n}`}))];
  const result=institutionResidentProject(s,'directorate','protected_refuge','shield');
  assert.equal(result.ok,true);assert.equal(s.campaign.factions.directorate.spent,160);
  assert.equal(s.institutions.projects.length,320);
  assert.ok(s.institutions.projects.some(p=>p.id==='institution-32'));
  assert.ok(s.institutions.projects.some(p=>p.id==='institution-35'));
  assert.equal(s.institutions.projects.some(p=>p.id==='institution-1000'),false);
  assert.equal(s.institutions.projects.some(p=>p.id==='institution-1001'),false);
  assert.ok(s.institutions.projects.some(p=>p.id===result.projectId));
});
