import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {restoreGame,step} from '../src/engine.js';
import {createHumanCoalitions,humanCoalitionsTick,humanCoalitionsView,validateHumanCoalitionReceipts} from '../src/human-coalitions.js';
import {createInstitutions,institutionResidentProjectQuote,institutionResidentProject,institutionRefugeCapacity} from '../src/institutions.js';

const fixture=new URL('./fixtures/planetary-mind-v045/earned-geological-anchors-interrupted-v1.json.gz.b64',import.meta.url);
const bytes=gunzipSync(Buffer.from(fs.readFileSync(fixture,'utf8'),'base64'));
const raw=JSON.parse(bytes);
const contribution=s=>s.humanCoalitions.contributions.find(r=>r.id==='human-coalition-44');
const project=s=>s.institutions.projects.find(p=>p.id==='institution-34');

test('the unchanged earned coalition factory payment restores as services, never as refuge capacity',()=>{
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'cd2b23e35dc70a6119c9ce607710a3cd45e543c013d67be398257841cae703c2');
  assert.equal(raw.elapsed,34331.25);
  const before=JSON.stringify(raw),r=contribution(raw),p=project(raw);
  assert.equal(r.kind,'refuge','Keep the original mislabeled historical receipt, not a repaired save.');
  assert.equal(r.createdAt,34321.25);
  assert.equal(p.kind,'alternative_factory');
  assert.equal(p.paid.institution,220);
  assert.equal(r.cost,p.paid.institution);
  assert.equal(p.progress,10);
  assert.equal(p.status,'building');
  assert.equal(institutionRefugeCapacity(raw,p),0);
  assert.equal(raw.humanCoalitions.admissions.some(a=>a.refugeIds.includes(p.id)),false);
  const restored=restoreGame(structuredClone(raw));
  assert.deepEqual(restored,raw);
  const projected=humanCoalitionsView(restored).aid.find(r=>r.id==='human-coalition-44');
  assert.equal(projected.name,'Independent civic services');
  assert.match(projected.why,/no refuge places or admission rights/);
  assert.equal(projected.kind,'refuge','The presentation explains the native owner without rewriting history.');
  assert.deepEqual(restored,raw,'Projection must remain read-only.');
  assert.equal(JSON.stringify(raw),before);
});

test('historical service compatibility still rejects counterfeit owner, payment, capacity and references',()=>{
  for(const [label,mutate] of [
    ['payer',s=>contribution(s).actorId='directorate'],
    ['beneficiary',s=>contribution(s).receivingActorId='directorate'],
    ['source',s=>contribution(s).sourceId='shield'],
    ['destination',s=>contribution(s).targetId='shield'],
    ['commitment time',s=>contribution(s).createdAt+=.25],
    ['receipt cost',s=>contribution(s).cost+=.001],
    ['shared invented cost',s=>{contribution(s).cost++;project(s).paid.institution++;}],
    ['native owner',s=>project(s).actorId='directorate'],
    ['native location',s=>project(s).siteId='shield'],
    ['native time',s=>project(s).startedAt-=.25],
    ['unsupported receipt kind',s=>contribution(s).kind='alternative'],
    ['unsupported native kind',s=>project(s).kind='production_concession'],
    ['claimed amount',s=>contribution(s).amount=1],
    ['player sponsorship',s=>project(s).paid.player=1],
    ['invented regional capacity',s=>project(s).regionalTier=2],
    ['invented residents',s=>project(s).plannedPopulation=1],
    ['factory as admission backing',s=>s.humanCoalitions.admissions[0].refugeIds.push('institution-34')],
    ['missing paid native owner',s=>s.institutions.projects=s.institutions.projects.filter(p=>p.id!=='institution-34')],
  ]){
    const counterfeit=structuredClone(raw);mutate(counterfeit);
    assert.throws(()=>restoreGame(counterfeit),/coalition|institution|civic/i,label);
  }
});

test('one native earned microstep retains the actual factory payment and construction lifecycle',()=>{
  const s=restoreGame(structuredClone(raw));
  // One quarter-second, not a resumed geological campaign or a replay.
  step(s,.25/s.speed);
  assert.equal(s.elapsed,raw.elapsed+.25);
  assert.equal(project(s).progress,project(raw).progress+.25);
  assert.equal(project(s).status,'building');
  assert.deepEqual(project(s).paid,project(raw).paid);
  assert.deepEqual(contribution(s),contribution(raw));
  assert.equal(institutionRefugeCapacity(s,project(s)),0);
  assert.deepEqual(restoreGame(structuredClone(s)),s);
});

function authoredCoalitionBoundary(threatSite){
  // Isolated authored controller state, not an earned game or new population.
  // Native institution quotes/actions below own every actual asset and debit.
  const s={elapsed:0,earthCensusProfile:'earth-2040-v030',campaign:{act:4,daughters:[],factions:Object.fromEntries(['directorate','cities','combine','renewal'].map(id=>[id,{biomass:10000,spent:0,earned:0,knownSites:[]}]))},
    sites:[{id:'shield',owner:'directorate',population:1000000,industry:10,neighbors:['meridian'],act:4},{id:'meridian',owner:'combine',population:1000000,industry:10,neighbors:['shield'],act:4}],
    humanAgendas:{evidence:[],plans:[]},institutions:createInstitutions(),forces:{occupations:[],operations:[]}};
  s.humanCoalitions=createHumanCoalitions(s);s.elapsed=30;
  s.humanAgendas.evidence.push({id:'human-1',actorId:threatSite==='shield'?'directorate':'combine',siteId:threatSite,witnessId:threatSite,kind:'death',people:1,amount:0,observedAt:30,source:{system:'life-account',id:'authored-death'}});
  return s;
}

test('refuge preparation rejects a zero-capacity factory before native quoting or payment',()=>{
  const s=authoredCoalitionBoundary('shield'),calls=[];
  humanCoalitionsTick(s,{},.25,{
    institutionResidentProjectQuote:(...args)=>{calls.push(args.slice(1));return institutionResidentProjectQuote(...args);},
    institutionResidentProject,
  });
  assert.equal(s.humanCoalitions.coalitions[0].stage,'refuge');
  assert.deepEqual(calls,[],'A non-refuge alternative is not even a refuge candidate.');
  assert.deepEqual(s.institutions.projects,[]);
  assert.equal(s.humanCoalitions.contributions.every(r=>r.kind==='information'),true);
  assert.equal(s.campaign.factions.combine.spent,8,'Only the real shared warning is charged.');
  assert.equal(s.campaign.factions.combine.biomass,9992);
  assert.deepEqual(s.humanCoalitions.admissions,[]);
  assert.equal(validateHumanCoalitionReceipts(s),true);
});

test('a real refuge still commissions through its native owner and exact coalition receipt',()=>{
  const s=authoredCoalitionBoundary('meridian');
  humanCoalitionsTick(s,{},.25,{institutionResidentProjectQuote,institutionResidentProject});
  assert.equal(s.institutions.projects.length,1);
  const p=s.institutions.projects[0],r=s.humanCoalitions.contributions.find(r=>r.nativeSystem==='institutions');
  assert.equal(p.kind,'protected_refuge');
  assert.equal(p.status,'building');
  assert.equal(p.paid.institution,160);
  assert.equal(s.campaign.factions.directorate.spent,168);
  assert.equal(s.campaign.factions.directorate.biomass,9832);
  assert.equal(r.kind,'refuge');
  assert.equal(r.nativeId,p.id);
  assert.equal(r.cost,p.paid.institution);
  assert.equal(r.createdAt,p.startedAt);
  assert.equal(institutionRefugeCapacity(s,p),0,'Paid construction does not mean completed receiving capacity.');
  assert.deepEqual(s.humanCoalitions.admissions,[]);
  assert.equal(validateHumanCoalitionReceipts(s),true);
});
