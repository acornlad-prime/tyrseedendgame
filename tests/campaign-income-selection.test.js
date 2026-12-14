import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {advanceCampaign} from '../src/campaign.js';
import {dominionCivicId,dominionIndustry} from '../src/dominion.js';
import {BLOCS} from '../src/world-content.js';
const at=(s,id)=>s.sites.find(t=>t.id===id);
function fixture(){
  const s=createGame('hollow',{initializeMicrobial:false});
  s.campaign.act=4;s.campaign.city.status='aided';
  const first=s.campaign.factions.directorate;
  Object.assign(first,{biomass:2,treaty:true,relation:-49.999,
    project:{siteId:'plateau',kind:'industry',cost:80,progress:.75,duration:1}});
  Object.assign(at(s,'plateau'),{owned:true,population:100000,industry:20});
  Object.assign(at(s,'granary'),{owned:true,owner:null,population:100000,industry:30});
  s.forces.occupations.push({siteId:'granary',actorId:'player',previousOwner:'cities'});
  s.dominion.regions.granary={previousOwner:'combine',extraction:35,autonomy:'local'};
  Object.assign(at(s,'coast'),{owned:true,owner:null,population:100000,industry:25});
  s.dominion.regions.coast={previousOwner:'combine',extraction:15,autonomy:'local',termsAt:0};
  return s;
}
const neutral={regionalDevelopmentEffects:()=>({industryMultiplier:1}),institutionsEffects:()=>({industryMultiplier:1})};

test('cheap civic identity uses exactly the industry quote title precedence',()=>{
  const s=fixture();
  for(const site of s.sites){
    assert.equal(dominionCivicId(s,site),dominionIndustry(s,site,neutral).civicId);
    assert.equal(dominionCivicId(s,site.id),dominionIndustry(s,site.id,neutral).civicId);
  }
  assert.equal(dominionCivicId(s,'granary'),'cities','occupation precedes old region and current owner');
  assert.equal(dominionCivicId(s,'coast'),'combine','old civic title survives a parent-owned root');
  assert.equal(dominionCivicId(s,'missing'),null);
  s.forces.occupations=[];assert.equal(dominionCivicId(s,'granary'),'combine');
  s.dominion.regions.granary.previousOwner=null;at(s,'granary').owner='renewal';
  assert.equal(dominionCivicId(s,'granary'),'renewal','a later title change is read immediately');
});

test('selective quotes preserve faction mutation, payment and industry-completion order exactly',()=>{
  const baseline=fixture(),current=structuredClone(baseline),counts={baseline:0,current:0},seen={baseline:[],current:[]};
  const frame={siteRates:{plateau:{service:0}},treatyTransfers:[{from:'directorate',to:'plateau',amount:1000}]};
  const api=label=>({
    ...(label==='current'?{dominionCivicId}:{}),
    // Deliberately read earlier faction mutations in later output quotes. A
    // precomputed all-faction quote table would fail this exact-state test.
    dominionIndustry(s,t){
      counts[label]++;
      const first=s.campaign.factions.directorate;
      const q=dominionIndustry(s,t,{
        regionalDevelopmentEffects:()=>({industryMultiplier:1+first.biomass/100+at(s,'plateau').industry/100}),
        institutionsEffects:()=>({industryMultiplier:first.treaty?1.2:.8}),
      });
      if(q.civicId==='cities')seen[label].push({bank:first.biomass,treaty:first.treaty,industry:at(s,'plateau').industry});
      return q;
    },
    institutionsEffects:neutral.institutionsEffects,
    note(s,text,tone){s.log.push({text,tone});},
  });
  advanceCampaign(baseline,frame,1,api('baseline'));
  advanceCampaign(current,frame,1,api('current'));
  assert.deepEqual(current,baseline);
  assert.equal(current.campaign.factions.directorate.biomass,0,'treaty payment spends the actual available bank');
  assert.equal(current.campaign.factions.directorate.treaty,false,'grievances still suspend access before later factions');
  assert.equal(at(current,'plateau').industry,22,'the first faction finishes its actual project');
  assert.ok(seen.current.every(x=>x.bank===0&&!x.treaty&&x.industry===22));
  assert.ok(counts.current<counts.baseline);
  assert.equal(counts.baseline,baseline.sites.filter(t=>(t.act||1)<=baseline.campaign.act).length*BLOCS.length);
});

test('the pre-regional income path and callers without a title selector retain the same contract',()=>{
  for(const act of [1,2,3,4]){
    const a=fixture(),b=structuredClone(a);a.campaign.act=b.campaign.act=act;
    const api={dominionIndustry:(s,t)=>dominionIndustry(s,t,neutral),institutionsEffects:neutral.institutionsEffects,note(){}};
    advanceCampaign(a,{siteRates:{}},.25,api);
    advanceCampaign(b,{siteRates:{}},.25,{...api,dominionCivicId});
    assert.deepEqual(b,a);
  }
});
