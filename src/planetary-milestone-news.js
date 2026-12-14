import {PLANETARY_AWAKENING as C} from './planetary-awakening-content.js';
import {awakeningComponentReadiness} from './planetary-awakening-anatomy.js';
import {planetaryTheaterDefinition} from './planetary-theater-content.js';
import {predatoryLineagePassages} from './predatory-lineage-history.js';
const types=['cortex','senses','predation'],rows=x=>Array.isArray(x)?x:[],fmt=x=>x.toLocaleString('en-US',{maximumFractionDigits:0});
const mass=x=>{for(const [scale,label] of [[1e15,'quadrillion'],[1e12,'trillion'],[1e9,'billion'],[1e6,'million']])if(x>=scale)return `${(x/scale).toLocaleString('en-US',{maximumFractionDigits:2})} ${label}`;return fmt(x);};
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===keys.split(' ').sort().join('|');
const finite=x=>Number.isFinite(x)&&x>=0;
// Null timestamps suppress already-mature legacy stages; no historical time is invented.
export function initializeAwakeningMilestones(s){
 const m=s.planetaryAwakening;if(m.firstMaturations!==undefined)return;
 const prior={elapsed:m.lastTickAt};
 m.firstMaturations=rows(m.stages).filter(r=>types.includes(r.id)&&r.components.some(c=>awakeningComponentReadiness(prior,c).mature||['mature','deployed','reclaimed'].includes(c.status))).map(r=>({stageId:r.id,at:null}));
}
// Human observations record humans detecting the organism, not intelligence received
// by the organism. They cannot authorize reporting private enemy strength/economy.
// Existing humanContext receipts remain immutable and restore-valid below, but
// new maturation receipts contain only the body's paid, locally known outcome.
export function recordAwakeningMilestone(s,r,c){
 const m=s.planetaryAwakening;if(!types.includes(r.id)||m.firstMaturations.some(e=>e.stageId===r.id))return;
 const ready=awakeningComponentReadiness(s,c);if(!ready.mature)return;
 m.firstMaturations.push({stageId:r.id,at:s.elapsed,theaterId:c.theaterId,matureKg:ready.matureKg,humanContext:null});
}
export function validAwakeningMilestones(raw,s){
 if(raw.firstMaturations===undefined)return true;
 const list=raw.firstMaturations;if(!Array.isArray(list)||list.length>3||new Set(list.map(e=>e?.stageId)).size!==list.length)return false;
 return list.every(e=>{
  const r=rows(raw.stages).find(r=>r.id===e?.stageId);if(!r||!types.includes(e.stageId))return false;
  if(e.at===null)return exact(e,'stageId at');
  if(!exact(e,'stageId at theaterId matureKg humanContext')||!finite(e.at)||e.at>s.elapsed||e.at>raw.lastTickAt||!finite(e.matureKg)||e.matureKg<=0)return false;
  const c=r.components.find(c=>c.theaterId===e.theaterId);if(!c||e.at<c.startedAt+C.maturitySeconds||e.matureKg>c.targetKg||!rows(raw.pools?.[c.theaterId]?.receipts).some(x=>x.purpose===`planetary-awakening:${r.id}`&&x.at===c.startedAt))return false;
  // Historical mature mass can subsequently be lost, reclaimed or deployed.
  if(raw.pools[c.theaterId].workKg+Math.max(1,e.matureKg*1e-10)<e.matureKg*C.workPerKg)return false;
  const h=e.humanContext;if(h===null)return true;
  return exact(h,'classification observationId observedAt observationKind formationId personnel alarm productionActive')&&h.classification==='known-invasion'&&/^planetary-observation-[1-9][0-9]*$/.test(h.observationId)&&/^planetary-formation-[1-9][0-9]*$/.test(h.formationId)&&finite(h.observedAt)&&h.observedAt<=e.at&&['attack','harvest','occupation','neural'].includes(h.observationKind)&&finite(h.personnel)&&h.personnel>0&&finite(h.alarm)&&h.alarm>0&&h.alarm<=3&&h.productionActive===1;
 });
}
export function planetaryMilestoneNews(s){
 const result=[];
 const anchors=Object.values(s.planetarySubstrate?.nodes||{}).flatMap(n=>rows(n.orders).filter(o=>o.kind==='reconfigure'&&o.status==='completed'&&Number.isFinite(o.completedAt)).map(o=>({o,n,f:rows(n.fixedScaffolds).find(f=>f.orderId===o.id)}))).filter(x=>x.f).sort((a,b)=>a.o.completedAt-b.o.completedAt||a.o.id.localeCompare(b.o.id));
 const anchor=anchors[0];if(anchor){const {o,n,f}=anchor;result.push({at:o.completedAt,place:planetaryTheaterDefinition(n.theaterId)?.name,title:'The crust now holds your outward-reaching body',channel:'body-record',sourceLabel:'Body material record',message:`${mass(f.preparedKg)} kg of local rock has become a deep anchor beneath ${fmt(f.footprintKm2)} km² of remade ground. The load settles. Rock that once carried a landscape now braces a muscle. The anchor is ready; the outward limb still has to grow.`});}
 for(const e of rows(s.planetaryAwakening?.firstMaturations)){
  if(e.at===null)continue;
  const copy={cortex:['The first cortical mantle matures',`${mass(e.matureKg)} kg of cortical tissue has matured into a mantle across this ground. The folds close over one another. Signals pass through the wet seams where supplied arteries still connect them. The new folds are grown cortex, empty of human memories.`],senses:['The first continental senses mature',`${mass(e.matureKg)} kg of sensory tissue has matured here. The ground has a receiving surface now. Its signals travel inward along living connections; beyond a broken route, nothing answers.`],predation:['The first predatory mantle matures',`${mass(e.matureKg)} kg of contractile tissue has matured over the deep mineral anchor. The folds tighten against the buried anchor. A limb lies along the continent, ready to lift when fuel reaches it. Its first prey is still ahead of it.`]}[e.stageId];
  const message=`${copy[1]}`;
  result.push({at:e.at,place:planetaryTheaterDefinition(e.theaterId)?.name,title:copy[0],channel:'body-record',sourceLabel:'Body development record',message});
 }
 return result.map(item=>{
  const milestone=rows(s.planetaryAwakening?.firstMaturations).find(e=>e.at===item.at&&planetaryTheaterDefinition(e.theaterId)?.name===item.place);
  const lineage=predatoryLineagePassages(s,{at:item.at,context:milestone?.stageId||'anchor',limit:1})[0];
  return lineage?{...item,message:`${item.message}\n\nEarlier in this life: ${lineage.text}`,lineageReceipts:lineage.receipts}:item;
 });
}
