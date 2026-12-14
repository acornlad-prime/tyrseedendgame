import {PLANETARY_NEURAL_SUPPORT as N} from './planetary-neural-support-content.js';
import {PLANETARY_METABOLISM as M} from './planetary-metabolism-content.js';
import {PLANETARY_THEATERS} from './planetary-theater-content.js';
const rows=x=>Array.isArray(x)?x:[],values=x=>Object.values(x||{}),sum=a=>a.reduce((n,x)=>n+x,0);
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===k.split(' ').sort().join('|');
const finite=x=>Number.isFinite(x)&&x>=0&&x<=1e18,integer=x=>Number.isSafeInteger(x)&&x>=0;
const neuralNumber=id=>{const m=/^neural-support:([1-9][0-9]*)$/.exec(id);return m?Number(m[1]):0;};
const fuelNumber=r=>{const m=/^awakening:([1-9][0-9]*):fuel:(.+)$/.exec(r.id);return m&&m[2]===r.theaterId?Number(m[1]):0;};
const age=kind=>kind==='support'?N.supportMaturationSeconds:N.grownMaturationSeconds;
const empty=()=>({version:1,neural:{throughSerial:0,records:[]},awakeningFuel:{}});
export function planetaryExportHistory(s){return s.planetaryMetabolism?.exportHistory;}
export function archivedNeuralInputs(s){return rows(planetaryExportHistory(s)?.neural?.records);}
export function archivedPlanetaryExportKg(s){const h=planetaryExportHistory(s);return sum(archivedNeuralInputs(s).map(r=>r.amountKg))+sum(values(h?.awakeningFuel).map(r=>r.amountKg));}
export function archivedPlanetaryExportId(s,id){const h=planetaryExportHistory(s),n=neuralNumber(id);if(n&&n<=(h?.neural.throughSerial||0))return true;const m=/^awakening:([1-9][0-9]*):fuel:(.+)$/.exec(id);return !!m&&Number(m[1])<=(h?.awakeningFuel[m[2]]?.throughSerial||0);}
/** Read-only plan. Settled payment age never completes its recipient's paid work. */
export function planetaryExportCompactionPlan(s){
 const m=s.planetaryMetabolism,remove=new Set(),neural=[],fuel=[];if(!m||m.exports.length<192)return {remove,neural,fuel};
 const h=m.exportHistory,byNumber=new Map(m.exports.filter(r=>neuralNumber(r.id)).map(r=>[neuralNumber(r.id),r]));
 let next=(h?.neural.throughSerial||0)+1;
 while(next<=s.planetaryNeuralSupport?.serial){const r=byNumber.get(next),kind=r?.purpose?.slice('neural-support:'.length);if(!r||!['neural-support:support','neural-support:grown'].includes(r.purpose)||!Number.isFinite(r.at)||r.at+age(kind)>s.elapsed)break;neural.push(r);remove.add(r.id);next++;}
 const pinned=new Set(rows(s.planetaryAwakening?.maintenance?.lastResults).map(r=>r.receiptId));
 for(const [id,p] of Object.entries(s.planetaryAwakening?.pools||{})){
  const candidates=rows(p.receipts).filter(r=>r.purpose==='planetary-awakening:fuel');
  for(const r of candidates.slice(0,-8)){if(pinned.has(r.id)||!fuelNumber(r))continue;const donor=m.exports.find(e=>e.id===r.id);if(!donor||JSON.stringify(donor)!==JSON.stringify(r))continue;fuel.push(r);remove.add(r.id);}
 }
 return {remove,neural,fuel};
}
export function planetaryExternalExportSlots(s){const m=s.planetaryMetabolism;if(!m)return 0;return Math.max(0,M.maxExternalExports-m.exports.length+planetaryExportCompactionPlan(s).remove.size-rows(m.shipments).filter(r=>r.kind==='native-body-supply'&&r.status==='travelling').length);}
/** Call only after all admission checks succeeded; changes history representation, never matter/time/work. */
export function compactPlanetaryExports(s){
 const m=s.planetaryMetabolism,p=planetaryExportCompactionPlan(s);if(!p.remove.size)return 0;const h=m.exportHistory??=empty();
 for(const r of p.neural){const kind=r.purpose.slice('neural-support:'.length);let a=h.neural.records.find(a=>a.theaterId===r.theaterId&&a.kind===kind);if(!a){a={theaterId:r.theaterId,kind,count:0,amountKg:0,lastAt:0};h.neural.records.push(a);}a.count++;a.amountKg+=r.amountKg;a.lastAt=Math.max(a.lastAt,r.at);h.neural.throughSerial=neuralNumber(r.id);}
 for(const r of p.fuel){const a=h.awakeningFuel[r.theaterId]??={theaterId:r.theaterId,count:0,amountKg:0,lastAt:0,throughSerial:0,retainedIds:[]};a.count++;a.amountKg+=r.amountKg;a.lastAt=Math.max(a.lastAt,r.at);a.throughSerial=Math.max(a.throughSerial,fuelNumber(r));}
 for(const id of new Set(p.fuel.map(r=>r.theaterId))){const pool=s.planetaryAwakening.pools[id];pool.receipts=pool.receipts.filter(r=>!p.remove.has(r.id));h.awakeningFuel[id].retainedIds=pool.receipts.filter(r=>r.purpose==='planetary-awakening:fuel'&&fuelNumber(r)<=h.awakeningFuel[id].throughSerial).map(r=>r.id);pool.fuelReceiptHistory=structuredClone(h.awakeningFuel[id]);}
 m.exports=m.exports.filter(r=>!p.remove.has(r.id));return p.remove.size;
}
/** Strict donor aggregate shape/age/namespace proof. Recipient owners independently reconcile their totals. */
export function validPlanetaryExportHistory(h,m,elapsed){
 if(h===undefined)return true;
 if(!exact(h,'version neural awakeningFuel')||h.version!==1||!exact(h.neural,'throughSerial records')||!integer(h.neural.throughSerial)||!Array.isArray(h.neural.records)||h.neural.records.length>PLANETARY_THEATERS.length*2||!h.awakeningFuel||typeof h.awakeningFuel!=='object'||Array.isArray(h.awakeningFuel)||Object.keys(h.awakeningFuel).length>PLANETARY_THEATERS.length)return false;
 const keys=new Set();let count=0;
 for(const r of h.neural.records){const k=r.theaterId+':'+r.kind;if(!exact(r,'theaterId kind count amountKg lastAt')||!m.nodes[r.theaterId]||!['support','grown'].includes(r.kind)||keys.has(k)||!integer(r.count)||r.count<1||!finite(r.amountKg)||r.amountKg<=0||!finite(r.lastAt)||r.lastAt+age(r.kind)>elapsed)return false;keys.add(k);count+=r.count;}
 if(count!==h.neural.throughSerial||m.exports.some(r=>neuralNumber(r.id)&&neuralNumber(r.id)<=h.neural.throughSerial))return false;
 for(const [id,r]of Object.entries(h.awakeningFuel))if(!validOrganFuelHistory(r,id,elapsed)||!m.nodes[id]||r.retainedIds.some(key=>!m.exports.some(e=>e.id===key&&e.theaterId===id&&e.purpose==='planetary-awakening:fuel'))||m.exports.some(e=>e.purpose==='planetary-awakening:fuel'&&e.theaterId===id&&fuelNumber(e)<=r.throughSerial&&!r.retainedIds.includes(e.id)))return false;
 return true;
}
export function validOrganFuelHistory(r,id,elapsed){return exact(r,'theaterId count amountKg lastAt throughSerial retainedIds')&&r.theaterId===id&&integer(r.count)&&r.count>0&&finite(r.amountKg)&&r.amountKg>0&&finite(r.lastAt)&&r.lastAt<=elapsed&&integer(r.throughSerial)&&r.throughSerial>=r.count&&Array.isArray(r.retainedIds)&&r.retainedIds.length<=9&&r.count+r.retainedIds.length<=r.throughSerial&&new Set(r.retainedIds).size===r.retainedIds.length&&r.retainedIds.every(key=>{const n=fuelNumber({id:key,theaterId:id});return n>0&&n<=r.throughSerial;});}
export function neuralExportSerial(id){return neuralNumber(id);}
export function organFuelExportSerial(r){return fuelNumber(r);}

export function planetaryOrganReceiptSlots(s,id){const p=s.planetaryAwakening?.pools?.[id];if(!p)return 256;const plan=planetaryExportCompactionPlan(s);return 256-p.receipts.length+plan.fuel.filter(r=>r.theaterId===id).length;}
