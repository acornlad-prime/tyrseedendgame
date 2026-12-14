/** Current physical holdings only. Historical imports/exports, derived mind
 * equivalents, in-situ geology and prepared-project aliases are not holdings. */
const rows=x=>Array.isArray(x)?x:[],vals=x=>Object.values(x||{}),n=x=>Number.isFinite(x)?Math.max(0,x):0;
export function planetaryMindPhysicalMaterial(s={}){
 const out={livingKg:0,travellingKg:0,developingKg:0,reserveAndFuelKg:0,mineralKg:0,waterKg:0,unprocessedCarbonKg:0};
 for(const r of vals(s.planetaryMetabolism?.nodes)){for(const a of rows(r.fixedAnatomy)){out.livingKg+=n(a.capitalKg);out.developingKg+=rows(a.broods).reduce((v,b)=>v+n(b.capitalKg),0);}out.reserveAndFuelKg+=rows(r.frontier?.perfusion?.cohorts).reduce((v,c)=>v+n(c.amountKg),0);}
 const addMaterials=(r,organic='livingKg')=>{out[organic]+=n(r?.organicKg);out.reserveAndFuelKg+=n(r?.fuelKg);out.mineralKg+=n(r?.mineralKg);out.waterKg+=n(r?.waterKg);};
 for(const h of vals(s.planetaryNeuralSupport?.holders)){const key=h.id?.startsWith('mobile:')?'travellingKg':'livingKg';out[key]+=n(h.supportKg)+n(h.grownKg);out.developingKg+=rows(h.broods).reduce((a,b)=>a+n(b.kg),0);}
 for(const r of vals(s.planetarySubstrate?.nodes)){
  for(const p of rows(r.preparedSources)){if(p.material==='mineralKg')out.mineralKg+=n(p.remainingKg);else if(p.material==='waterKg')out.waterKg+=n(p.remainingKg);}
  for(const p of rows(r.plants))addMaterials(p);
  for(const p of rows(r.projects).filter(p=>p.status==='working'))addMaterials(p,'developingKg');
  out.mineralKg+=n(r.mineralKg)+rows(r.fixedScaffolds).reduce((a,f)=>a+n(f.remainingKg),0);out.waterKg+=n(r.waterKg);
 }
 const awakening=s.planetaryAwakening;
 for(const stage of rows(awakening?.stages))for(const c of rows(stage.components)){out[c.status==='developing'?'developingKg':'livingKg']+=n(c.livingKg);out.mineralKg+=n(c.mineralKg);out.waterKg+=n(c.waterKg);}
 for(const p of vals(awakening?.pools))out.reserveAndFuelKg+=n(p.reserveKg)+n(p.fuelKg);
 for(const sortie of rows(awakening?.hunt?.sorties).filter(r=>!['returned','lost'].includes(r.status))){for(const loan of rows(sortie.loans)){out.travellingKg+=n(loan.livingKg);out.reserveAndFuelKg+=n(loan.fuelKg);}out.mineralKg+=n(sortie.cargo?.mineralKg);out.waterKg+=n(sortie.cargo?.waterKg);out.unprocessedCarbonKg+=n(sortie.cargo?.carbonKg);}
 out.mineralKg+=n(awakening?.hunt?.cargo?.mineralKg);out.waterKg+=n(awakening?.hunt?.cargo?.waterKg);out.unprocessedCarbonKg+=n(awakening?.hunt?.cargo?.carbonKg);
 const lunar=s.planetaryLunar;
 for(const place of [lunar?.earth,lunar?.moon])addMaterials(place?.stocks,'reserveAndFuelKg');
 for(const asset of rows(lunar?.assets))addMaterials(asset);
 for(const order of rows(lunar?.orders).filter(o=>o.kind==='build'&&o.status==='working'))addMaterials(order.materials,'developingKg');
 for(const e of rows(lunar?.expeditions)){out.travellingKg+=n(e.hullOrganicKg);out.reserveAndFuelKg+=n(e.fuelKg);addMaterials(e.cargo,'reserveAndFuelKg');addMaterials(e.kit,e.status==='preparing'?'developingKg':'travellingKg');}
 return out;
}
