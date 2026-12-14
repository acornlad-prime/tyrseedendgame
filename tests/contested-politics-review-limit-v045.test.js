import test from 'node:test';
import assert from 'node:assert/strict';
import {contestedPoliticsActionReason,contestedPoliticsAction,restoreContestedPolitics,CONTESTED_POLITICS_RULES as R} from '../src/contested-politics.js';

const api={nativeTargetVisible:()=>true};
function authoredReviewBoundary({cooperative=false,doctrine,revisions=R.revisions}){
  // Authored local-office boundary, not a campaign save or earned review.
  const evidence=[{id:'human-1',actorId:'cities',siteId:'city',witnessId:'city',kind:cooperative?'working-cooperation':'death',observedAt:0},
    {id:'human-2',actorId:'cities',siteId:'city',witnessId:'city',kind:'death',observedAt:90},
    {id:'human-3',actorId:'cities',siteId:'city',witnessId:'city',kind:'death',observedAt:95}];
  let current=cooperative?'joint-rescue':'evacuation';const changes=[];
  for(let n=0;n<revisions;n++){
    const next=n===revisions-1?doctrine:['containment','independent','joint-rescue'].find(d=>d!==current&&(n!==revisions-2||d!==doctrine));
    assert.notEqual(next,current);changes.push({at:n+1,from:current,to:next});current=next;
  }
  const office={id:'contested-politics-1',actorId:'cities',siteId:'city',witnessId:'city',createdAt:0,founderEvidenceId:'human-1',termStartedAt:0,turnoverCount:0,mandate:'local-protection',lastEventId:null,acknowledgedAt:0};
  const initiative={id:'contested-politics-2',actorId:'cities',siteId:'city',witnessId:'city',evidenceId:'human-1',createdAt:0,doctrine,paused:false,receipts:{inspect:null,alternative:null,evacuate:null,protect:null},demonstration:null,revisions:changes};
  return {elapsed:100,campaign:{act:3,factions:{cities:{biomass:100,spent:0}},policies:{mind:'central'}},
    sites:[{id:'city',owner:'cities',population:1000,industry:10,discovered:true,act:3}],humanAgendas:{serial:3,evidence,plans:[]},
    contestedPolitics:{version:R.version,createdAt:0,lastTickAt:100,nextDecisionAt:120,serial:2,humanBaselineSerial:0,seen:{'human-1':1,'human-2':1,'human-3':1},offices:[office],initiatives:[initiative],events:[],history:[]}};
}

test('review revision cap permits unchanged doctrine but blocks an extra actual change, including cooperative elections',()=>{
  for(const row of [
    {label:'ordinary election keeps evacuation at cap',kind:'election',doctrine:'evacuation',expected:'evacuation',allow:true},
    {label:'ordinary election cannot change independent at cap',kind:'election',doctrine:'independent',expected:'evacuation',allow:false},
    {label:'cooperative election keeps independent at cap',kind:'election',cooperative:true,doctrine:'independent',expected:'independent',allow:true},
    {label:'cooperative election cannot change containment at cap',kind:'election',cooperative:true,doctrine:'containment',expected:'independent',allow:false},
    {label:'confidence review keeps independent at cap',kind:'confidence',doctrine:'independent',expected:'independent',allow:true},
    {label:'confidence review cannot change containment at cap',kind:'confidence',doctrine:'containment',expected:'independent',allow:false},
    {label:'ordinary election uses its last available revision',kind:'election',doctrine:'independent',expected:'evacuation',revisions:R.revisions-1,allow:true},
    {label:'cooperative election uses its last available revision',kind:'election',cooperative:true,doctrine:'containment',expected:'independent',revisions:R.revisions-1,allow:true},
  ]){
    const s=authoredReviewBoundary(row),before=structuredClone(s),p={id:'contested-politics-1',kind:row.kind,confirm:true};
    assert.deepEqual(restoreContestedPolitics(s.contestedPolitics,s),s.contestedPolitics,row.label);
    const reason=contestedPoliticsActionReason(s,'contested-politics-review',p,api);
    assert.deepEqual(s,before,'Quoting the review stays read-only.');
    const result=contestedPoliticsAction(s,'contested-politics-review',p,api);
    if(!row.allow){
      assert.match(reason,/exhausted.*revisions/,row.label);assert.equal(result.ok,false,row.label);assert.deepEqual(s,before,row.label);continue;
    }
    assert.equal(reason,'',row.label);assert.equal(result.ok,true,row.label);
    const mandate=s.contestedPolitics.initiatives[0],office=s.contestedPolitics.offices[0];
    assert.equal(mandate.doctrine,row.expected,row.label);assert.equal(mandate.revisions.length,R.revisions,row.label);
    if(row.doctrine===row.expected)assert.deepEqual(mandate.revisions,before.contestedPolitics.initiatives[0].revisions,'An unchanged doctrine spends no extra revision.');
    assert.equal(s.campaign.factions.cities.biomass,100-R.reviewCost);assert.equal(s.campaign.factions.cities.spent,R.reviewCost);
    assert.equal(office.turnoverCount,1);assert.equal(office.acknowledgedAt,null);assert.equal(s.contestedPolitics.events.length,1);
    assert.deepEqual(s.humanAgendas,before.humanAgendas,'Paid review does not alter the independent evidence or native plans.');
    assert.deepEqual(restoreContestedPolitics(s.contestedPolitics,s),s.contestedPolitics,'The actual review boundary restores exactly.');
  }
});
