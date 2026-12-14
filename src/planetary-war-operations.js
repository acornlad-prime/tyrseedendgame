/** Bounded extensions of existing paid war reservations, not another force owner. */
export const PLANETARY_OPERATION_MODES=Object.freeze({
 'standard':{name:'Territorial assault'},
 'phased-breach':{name:'Infiltration-led breach',description:'Infiltration first spends work and tissue opening a temporary approach. Assault then uses that opening before it closes.'},
 'extracting-raid':{name:'Strike supply and extract',description:'Damage a bounded industrial frontage, then return. No occupation or civilian capture.'},
 'guarded-feeding':{name:'Guard the feeding column',description:'Reserve actual guards. The column feeds at a slower protected pace while guards absorb contact, then withdraws at its cap.'},
 'hold-corridor':{name:'Hold a living corridor',description:'Reserve actual local guards until the chosen artery develops or the paid time cap is reached.'},
 'rescue-body':{name:'Resupply an isolated body',description:'Escort a bounded actual fuel pack to an existing neighboring body, unload it, and bring surviving guards home.'},
 'cut-route':{name:'Cut an observed transit route',description:'Place a paid local column against one actually observed moving formation. Its real journey is delayed while contact and guards survive; the geographic route is not deleted.'},
 'physical-feint':{name:'Expose an expendable feint',description:'Send real paid tissue/activity that local witnesses may respond to. Investigation can expose it; no response is guaranteed.'},
});
const n=x=>Number.isFinite(x)?Math.max(0,x):0,rows=x=>Array.isArray(x)?x:[];
export const nonConquestMode=mode=>['extracting-raid','guarded-feeding','hold-corridor','rescue-body','physical-feint','cut-route'].includes(mode);
export const localServiceMode=mode=>['guarded-feeding','hold-corridor','rescue-body','physical-feint','cut-route'].includes(mode);
export function observedOperationTactic(s,e){
 const o=rows(s.planetaryWar?.assaults).find(o=>o.id===e.sourceId);
 if(o?.operationMode==='physical-feint'&&o.feintExposedAt!=null)return null;
 if(e.kind==='artery')return 'route';if(e.kind==='harvest')return 'feeding';
 if(e.kind==='attack')return o?.operationMode==='phased-breach'?'infiltration':o?.objective==='industry'?'industry':'frontal';
 return null;
}
export function recordObservedTactic(s,e){
 const tactic=observedOperationTactic(s,e);if(!tactic)return;
 const m=s.planetaryWar,at=n(s.elapsed);m.tacticMemory??={};const a=m.tacticMemory[e.theaterId]??={};
 const old=a[tactic];if(old&&(old.lastSourceId===e.sourceId||rows(old.sourceIds).includes(e.sourceId)||at-old.lastAt<45))return;
 const prior=old?Math.max(0,old.weight-(at-old.lastAt)/300):0;
 a[tactic]={weight:Math.min(4,prior+1),lastAt:at,lastSourceId:e.sourceId,receipts:Math.min(8,n(old?.receipts)+1),sourceIds:[...rows(old?.sourceIds),e.sourceId].slice(-8)};
}
export function observedCountermeasure(s,theaterId){
 const records=s.planetaryWar?.tacticMemory?.[theaterId];if(!records)return null;
 const a=Object.entries(records).map(([tactic,r])=>({tactic,weight:Math.max(0,r.weight-(s.elapsed-r.lastAt)/300),lastAt:r.lastAt})).filter(r=>r.weight>=1.8&&s.elapsed-r.lastAt>=30).sort((a,b)=>b.weight-a.weight)[0];
 return a?{...a,kind:['route','feeding'].includes(a.tactic)?'interdict':a.tactic==='industry'?'defend-industry':'defend-refuge'}:null;
}
export function validateOperationalExtensions(raw,s,bad){
 const num=(x,max=1e18)=>{if(!Number.isFinite(x)||x<0||x>max)bad();};
 if(raw.tacticMemory!==undefined){if(!raw.tacticMemory||Array.isArray(raw.tacticMemory)||Object.keys(raw.tacticMemory).length>28)bad();for(const [id,a]of Object.entries(raw.tacticMemory)){if(!raw.accounts[id]||!a||Array.isArray(a)||Object.keys(a).length>5)bad();for(const [t,r]of Object.entries(a)){if(!['route','feeding','industry','infiltration','frontal'].includes(t)||!r||typeof r.lastSourceId!=='string'||!r.lastSourceId)bad();if(!Array.isArray(r.sourceIds)||!r.sourceIds.length||r.sourceIds.length>8||new Set(r.sourceIds).size!==r.sourceIds.length||r.sourceIds.some(id=>typeof id!=='string'||!id))bad();num(r.weight,4);num(r.lastAt,s.elapsed);if(!Number.isInteger(r.receipts)||r.receipts<1||r.receipts>8)bad();}}}
 for(const o of raw.assaults)if(o.reconFinding!==undefined){const f=o.reconFinding;if(!f||typeof f.id!=='string'||!f.id||f.targetTheaterId!==o.targetTheaterId||typeof f.question!=='string'||!['supply','approach','landing','site'].includes(f.question)||typeof f.signal!=='string'||f.signal.length>2000)bad();num(f.observedAt,o.startedAt);num(f.returnedAt,o.startedAt);if(f.returnedAt<f.observedAt)bad();}
 for(const o of raw.assaults){if(o.operationMode===undefined)continue;if(!PLANETARY_OPERATION_MODES[o.operationMode]||o.kind!=='assault')bad();for(const k of ['feedingBaselineKg','harvestedWhileGuardingKg','serviceSeconds','workedSeconds','breachWorkKg','breachRequiredKg','deliveredFuelKg'])num(o[k]);if(o.serviceSeconds>600||localServiceMode(o.operationMode)&&o.serviceSeconds<30||o.breachWorkKg>o.breachRequiredKg+1e-6||o.breachRequiredKg>o.initialMassKg*.5+1e-6)bad();if(o.feintGoal!==null&&o.feintGoal!==undefined&&!['distract','evacuation-window'].includes(o.feintGoal))bad();if(o.observedEvacuationPeople!==undefined)num(o.observedEvacuationPeople);if(o.operationMode==='cut-route'){if(typeof o.transitFormationId!=='string'||!raw.formations.some(f=>f.id===o.transitFormationId))bad();num(o.transitDelayedSeconds);if(o.transitDelayedSeconds>o.workedSeconds+1e-6)bad();}const escrow=rows(s.planetaryMetabolism?.reservations).find(r=>r.id===o.reservationId);if(escrow&&Math.abs(n(escrow.deliveredFuelKg)-o.deliveredFuelKg)>1e-6)bad();for(const k of ['breachOpenedAt','feintExposedAt'])if(o[k]!==null)num(o[k],s.elapsed);if(o.corridorId!==null&&typeof o.corridorId!=='string')bad();if(o.holdStageId!==null&&o.holdStageId!==undefined&&!rows(s.planetaryAwakening?.stages).some(r=>r.id===o.holdStageId&&rows(r.components).some(c=>c.theaterId===o.sourceTheaterId)))bad();if(nonConquestMode(o.operationMode)&&o.securedAreaKm2)bad();if(o.operationMode==='rescue-body'){num(o.rescueFuelKg);if(o.deliveredFuelKg>o.rescueFuelKg+1e-6)bad();}}
 for(const f of raw.formations){if(f.playerObservedDepartureAt!==undefined){num(f.playerObservedDepartureAt,s.elapsed);if(f.playerObservedDepartureAt!==f.startedAt)bad();}}
 for(const f of raw.formations)if(f.countermeasure){const c=f.countermeasure;if(!['route','feeding','industry','infiltration','frontal'].includes(c.tactic)||!['interdict','defend-industry','defend-refuge'].includes(c.kind))bad();for(const k of ['paidSupplyUnits','paidFuelUnits','startedAt','readyAt','untilAt'])num(c[k]);if(c.startedAt>s.elapsed||c.readyAt!==c.startedAt+30||c.untilAt!==c.readyAt+120)bad();}
}
export function operationalView(s,id,allocation){
 const ops=rows(s.planetaryWar?.assaults).filter(o=>o.operationMode&&o.targetTheaterId===id&&['deploying','fighting','returning'].includes(o.status));
 return {modes:Object.entries(PLANETARY_OPERATION_MODES).filter(([id])=>id!=='standard').map(([id,x])=>({id,...x})),operations:ops.map(o=>({...o,allocation:allocation(o.reservationId)})),explanation:'Every operation reserves existing tissue and fuel. A raid, escort or feint does not award territory. Local witnesses can adapt to repeated observed tactics; hidden enemy preparation is not revealed.'};
}
