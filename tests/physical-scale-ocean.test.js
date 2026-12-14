// Prepared receipt fixtures isolate the physical read model. They are not an
// earned ocean campaign, and do not claim native-save validation coverage.
import test from 'node:test';
import assert from 'node:assert/strict';
import { physicalScaleView } from '../src/physical-scale.js';
import { OCEAN_CHOICES } from '../src/hunger-ocean-content.js';
const source=()=>({id:'abyss',owned:true,owner:null,health:1,ruined:false,biomass:1000,organCosts:{},infrastructureCost:0});
const fixture=()=>({sites:[source()],campaign:{daughters:[]},hungerOcean:{structures:[],jobs:[]},projects:[]});
function equipment(s,choiceId='plain-reserve',status='building'){
 const d=OCEAN_CHOICES.find(d=>d.id===choiceId),j={id:`hunger-ocean-${s.hungerOcean.structures.length+1}`,choiceId,siteId:'abyss',ownerAtStart:null,status,cost:d.cost,duration:d.duration,progress:status==='building'?0:d.duration,reserveInitial:d.reserve,reserveRemaining:d.reserve,repairSpent:0,recoveryKind:null,recoveryRemaining:0};
 s.sites[0].biomass-=d.cost+d.reserve;s.hungerOcean.structures.push(j);return j;
}
const total=v=>v.livingMassKg+v.storedFoodKg+v.constructionMassKg+v.workReserveKg;
test('sealed ocean reserve leaves the local bank and enters escrow exactly once; building is not living tissue',()=>{
 const s=fixture(),j=equipment(s),snapshot=structuredClone(s);let v=physicalScaleView(s);
 assert.equal(v.availableFoodKg,855);assert.equal(v.escrowFoodKg,80);assert.equal(v.storedFoodKg,935);assert.equal(v.constructionMassKg,65);assert.equal(v.livingMassKg,0);assert.equal(total(v),1000);assert.deepEqual(s,snapshot);
 j.progress=j.duration/2;v=physicalScaleView(s);assert.equal(v.constructionMassKg,65);assert.equal(v.livingMassKg,0);
 j.progress=j.duration;j.status='active';v=physicalScaleView(s);assert.equal(v.livingMassKg,65);assert.equal(v.constructionMassKg,0);assert.equal(v.escrowFoodKg,80);assert.equal(total(v),1000);
 j.status='suspended';assert.equal(total(physicalScaleView(s)),1000);assert.equal(physicalScaleView(s).livingMassKg,65);
});
test('retired and lost ocean equipment cannot duplicate returned food or resurrect historical reserves',()=>{
 const s=fixture(),j=equipment(s,'trench-refuge','active');assert.equal(physicalScaleView(s).escrowFoodKg,120);
 s.sites[0].biomass+=j.reserveRemaining;j.reserveRemaining=0;j.status='retired';j.refund=120;let v=physicalScaleView(s);assert.equal(v.availableFoodKg,905);assert.equal(v.escrowFoodKg,0);assert.equal(v.livingMassKg,0);
 const lost=equipment(s,'trench-refuge','active');lost.status='lost';lost.lostReserve=120;lost.reserveRemaining=0;v=physicalScaleView(s);assert.equal(v.escrowFoodKg,0);assert.equal(v.livingMassKg,0);assert.equal(v.constructionMassKg,0);
});
test('ocean stock belongs only to its surviving commanded original gateway, even before its loss tick',()=>{
 for(const change of [s=>s.sites[0].owned=false,s=>s.sites[0].health=0,s=>s.sites[0].ruined=true,s=>s.sites[0].owner='sibling',s=>s.sites[0].owner='cities',s=>s.campaign.daughters.push({status:'independent',holdings:['abyss']})]){
  const s=fixture();equipment(s,'plain-reserve','active');change(s);const v=physicalScaleView(s);assert.equal(v.livingMassKg,0);assert.equal(v.escrowFoodKg,0);assert.equal(v.constructionMassKg,0);
 }
 const s=fixture(),j=equipment(s,'plain-reserve','suspended');s.sites[0].owner='cities';j.ownerAtStart='cities';assert.equal(physicalScaleView(s).livingMassKg,65);assert.equal(physicalScaleView(s).escrowFoodKg,80);
});
test('new construction coexists with existing equipment until retirement without copying either reserve',()=>{
 const s=fixture(),old=equipment(s,'plain-reserve','active'),next=equipment(s,'trench-refuge');let v=physicalScaleView(s);assert.equal(v.livingMassKg,65);assert.equal(v.constructionMassKg,95);assert.equal(v.escrowFoodKg,200);
 old.status='retired';s.sites[0].biomass+=old.reserveRemaining;old.reserveRemaining=0;next.status='suspended';next.progress=next.duration;v=physicalScaleView(s);assert.equal(v.livingMassKg,95);assert.equal(v.constructionMassKg,0);assert.equal(v.escrowFoodKg,120);
});
test('withdrawal and recovery consume work instead of accumulating permanent ocean tissue',()=>{
 const s=fixture(),old=equipment(s,'plain-reserve','active'),recovery=equipment(s,'plain-withdraw');recovery.progress=recovery.duration/2;let v=physicalScaleView(s);assert.equal(v.livingMassKg,65);assert.equal(v.workReserveKg,8);assert.equal(v.constructionMassKg,0);
 old.status='retired';s.sites[0].biomass+=old.reserveRemaining;old.reserveRemaining=0;recovery.status='completed';recovery.progress=recovery.duration;v=physicalScaleView(s);assert.equal(v.livingMassKg,0);assert.equal(v.workReserveKg,0);
 const fan=equipment(s,'surface-open','suspended');fan.repairSpent=180;fan.recoveryKind='storm';fan.recoveryRemaining=15;v=physicalScaleView(s);assert.equal(v.livingMassKg,50);assert.equal(v.workReserveKg,9);fan.recoveryKind=null;fan.recoveryRemaining=0;assert.equal(physicalScaleView(s).workReserveKg,0);assert.equal(physicalScaleView(s).livingMassKg,50);
});
test('ocean equipment does not duplicate separate marine tissue or count completed studies as bodies',()=>{
 const s=fixture();equipment(s,'plain-reserve','active');s.hungerMarine={structures:[{status:'active',cost:320}],passages:[]};s.hungerOcean.jobs.push({status:'completed',cost:1000,reserveInitial:500,repairSpent:100});s.hungerOcean.heldMaterial=80;
 const v=physicalScaleView(s);assert.equal(v.livingMassKg,385);assert.equal(v.escrowFoodKg,80);assert.equal(v.constructionMassKg,0);
});
