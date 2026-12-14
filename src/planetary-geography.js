import {planetaryPreparedSourceView,planetaryPreparedClaimQuote,claimPlanetaryPreparedSource,setPlanetaryPreparedIntakeBudget,intakePlanetaryPreparedSource} from './planetary-substrate.js';
/** Situated extensions of the existing awakening owner. No global stock or new currency. */
import {planetaryTheaterDefinition} from './planetary-theater-content.js';
import {planetaryTheaterNamedSites} from './planetary-theaters.js';
import {exportPlanetaryMetabolismQuote,exportPlanetaryMetabolismMaterial,planetaryMetabolismOperationalArteries} from './planetary-metabolism.js';
const rows=x=>Array.isArray(x)?x:[],n=x=>Number.isFinite(x)?Math.max(0,x):0,good=x=>({ok:true,...x}),bad=reason=>({ok:false,reason,message:reason});
const body=(s,id)=>s.planetaryMetabolism?.nodes?.[id],owner=s=>s.planetaryAwakening?.geography,now=s=>n(s.elapsed);
export const PLANETARY_GATEWAYS=Object.freeze([
 {id:'foundry',name:'Central European industrial gateway',theaterId:'eu_central',fuelBudgetKg:1200,organicKg:100000},
 {id:'coast',name:'Southern Atlantic port gateway',theaterId:'sa_southern',fuelBudgetKg:720,organicKg:60000},
 {id:'metropolis',name:'South Asian industrial gateway',theaterId:'as_south',fuelBudgetKg:1800,organicKg:150000},
]);
export const PLANETARY_ORGAN_CORRIDORS=Object.freeze([
 {id:'african-monsoon-direct',name:'West-Asian gateway to North Africa',sourceId:'as_south',anchorId:'af_north',mode:'direct',path:['as_south','as_west','af_north']},
 {id:'african-monsoon-sheltered',name:'Guarded Indian and east-African rim',sourceId:'as_south',anchorId:'af_north',mode:'protected',path:['as_south','ocn_indian','af_east_south','af_north']},
 {id:'atlantic-direct',name:'Atlantic exposed crossing',sourceId:'sa_southern',anchorId:'eu_atlantic',mode:'direct',path:['sa_southern','ocn_s_atlantic','ocn_n_atlantic','eu_atlantic']},
 {id:'atlantic-sheltered',name:'Long guarded American rim',sourceId:'sa_southern',anchorId:'eu_atlantic',mode:'protected',path:['sa_southern','sa_andes','na_mexico','na_us','ocn_n_atlantic','eu_atlantic']},
 {id:'monsoon-direct',name:'Exposed west-Asian land bridge',sourceId:'as_south',anchorId:'eu_atlantic',mode:'direct',path:['as_south','as_west','af_north','eu_atlantic']},
 {id:'monsoon-sheltered',name:'Long guarded southern-ocean passage',sourceId:'as_south',anchorId:'eu_atlantic',mode:'protected',path:['as_south','ocn_indian','af_east_south','ocn_s_atlantic','ocn_n_atlantic','eu_atlantic']},
]);
const gateway=id=>PLANETARY_GATEWAYS.find(d=>d.id===id),corridor=id=>PLANETARY_ORGAN_CORRIDORS.find(d=>d.id===id);
const fresh=()=>({version:1,serial:0,gateways:{},corridors:{},receipts:[],originalOrders:[]});
function held(s){return s.planetaryAwakening.geography??=fresh();}
function source(s,d){return planetaryTheaterNamedSites(s,d.theaterId).find(t=>t.siteId===d.id&&t.discovered&&t.controlled);}
export function planetaryCorridorStatus(s,d,knownLinks=null,selectedPassages=null){
 if(!d)return {operational:false,reason:'Choose an authored existing geographic passage.'};
 const links=knownLinks||planetaryMetabolismOperationalArteries(s),missing=[],passages=selectedPassages||(owner(s)?.corridors[d.sourceId]===d.id?owner(s)?.corridorPassages?.[d.sourceId]:null)||d.path.slice(1).map(()=>'surface');
 for(let i=1;i<d.path.length;i++){const a=d.path[i-1],b=d.path[i],l=links.find(l=>[l.fromId,l.toId].includes(a)&&[l.fromId,l.toId].includes(b)&&(l.passageId||'surface')===passages[i-1]);if(!l?.operational)missing.push(`${planetaryTheaterDefinition(a)?.name} → ${planetaryTheaterDefinition(b)?.name}`);}
 const guarded=d.path.every(id=>n(body(s,id)?.roles?.defense)>=Math.max(1000,n(body(s,id)?.roles?.freight)*.02));
 const operational=!missing.length&&(d.mode!=='protected'||guarded);
 return {operational,guarded,missing,passages,reason:missing.length?'A paid supplied artery is missing: '+missing.join('; '):d.mode==='protected'&&!guarded?'Keep actual local boundary tissue along every protected leg (2% of freight, at least1t).':'Every chosen leg is paid, supplied and connected.',workFactor:operational?(d.mode==='protected'?.85:1):0,exposureFactor:d.mode==='protected'&&operational?.5:1.25};
}
export function planetaryOrganGeographyFactor(s,id,read={}){const d=corridor(owner(s)?.corridors[id]);if(!d)return 1;read.geographyLinks??=planetaryMetabolismOperationalArteries(s);return planetaryCorridorStatus(s,d,read.geographyLinks).workFactor;}
/** Prospective throughput only: work still consumes native shared capacity and fuel. */
export function planetaryOrganGeographyConstructionRate(s,id,read={}){const d=corridor(owner(s)?.corridors[id]);if(!d||d.mode!=='direct')return 1;read.geographyLinks??=planetaryMetabolismOperationalArteries(s);return planetaryCorridorStatus(s,d,read.geographyLinks).operational?1.2:1;}
export function planetaryOrganGeographyExposure(s,id){const d=corridor(owner(s)?.corridors[id]);return d?planetaryCorridorStatus(s,d).exposureFactor:1;}
export function planetaryGatewayService(s,id){
 const d=gateway(id),g=owner(s)?.gateways[id],b=d&&body(s,d.theaterId),stock=planetaryPreparedSourceView(s,id);if(!d||!g||!b)return {factor:1,staff:0,mode:'absent',reason:'No paid local intake anatomy.',stock};
 const mature=g.replacementKg>=d.organicKg&&g.workKg>=g.replacementKg*2-Math.max(1e-7,g.replacementKg*2e-10)&&now(s)-g.startedAt>=300,available=!!source(s,d),active=g.mode==='replacement'&&mature&&available&&g.fuelKg>0&&n(b.operatingFactor)>0;
 return {factor:1,staff:0,mode:g.mode,mature,active,stock,intakeKgPerSecond:active?g.replacementKg*.1:0,reason:!available?'Local control or surviving physical source is missing.':!mature?'Paid intake tissue is still developing; residents grant no work bonus.':g.mode!=='replacement'?'Activate mature intake anatomy and choose a finite source cap.':!g.fuelKg?'Intake has exhausted its carried fuel.':stock?.remainingKg<=0?'Finite prepared source exhausted; choose native geology or another source.':'Paid intake bypasses completed extraction work only; it never multiplies other biological work.'};
}
export function planetaryGatewayWorkFactor(){return 1;}
function transferQuote(s,d,amountKg,purpose){const receiptId=`geography:${n(owner(s)?.serial)+1}:${d.id}:${purpose}`;return exportPlanetaryMetabolismQuote(s,d.theaterId,{amountKg,receiptId,purpose:`planetary-geography:${purpose}`});}
export function planetaryGeographyQuote(s,action,p={},api={}){
 if(!['planetary-awakening-gateway','planetary-awakening-corridor','planetary-awakening-original'].includes(action))return null;
 if(s.ending||!s.planetaryInvasion)return bad('Use an unfinished planetary campaign with actual local bodies.');
 if(action==='planetary-awakening-original')return api.quoteOriginalBodyOrder?.(s,p)||bad('The original native-body transition is unavailable.');
 if(action==='planetary-awakening-corridor'){
  const d=corridor(p.corridorId);if(!d||!body(s,d.sourceId)||!body(s,d.anchorId))return bad('Establish the actual corridor endpoints first.');
  const passages=d.path.slice(1).map((_,i)=>p['passage'+i]||'surface');if(passages.some(id=>!['surface','burrow','submerged'].includes(id)))return bad('Major organ passages require a physical bulk-carrying artery, not a permeable scout mesh.');const q=planetaryCorridorStatus(s,d,null,passages);if(!q.operational)return bad(q.reason);
  const cortex=rows(s.planetaryAwakening?.stages).find(r=>r.id==='cortex');if(!rows(cortex?.components).some(c=>c.theaterId===d.anchorId&&c.livingKg>0))return bad('This passage must terminate at its actual living cortical anchor.');
  return good({name:d.name,corridorId:d.id,theaterId:d.sourceId,costKg:0,description:`Bind this source’s major organs to the actual ${d.path.length-1}-leg passage. ${d.mode==='protected'?'Guarded transit gives 85% baseline work speed and halves externally applied organ exposure while every leg remains defended.':'The shorter passage requests up to 120% baseline construction throughput, paid from the same local work and fuel; mature capacity and the biological minimum age are unchanged. External exposure is ×1.25.'} Missing any chosen artery stops integrated organ work; other connections are not silently substituted. No artery or guard tissue is created.`,...q});
 }
 const d=gateway(p.gatewayId),g=owner(s)?.gateways[p.gatewayId];if(!d||!body(s,d.theaterId))return bad('Choose an actual supplied gateway front.');
 if(p.mode==='source-intake'){
  const stock=planetaryPreparedSourceView(s,d.id),amount=p.amountKg;if(!stock?.known||!stock.accessible||!Number.isFinite(amount)||amount<0||amount>(stock.claimed?stock.remainingKg:stock.claimableKg))return bad('Choose a finite cap within the known accessible prepared stock; zero holds an existing intake.');
  if(amount===0&&(!g||!stock.claimed))return bad('There is no existing claimed intake to hold.');
  const claim=stock.claimed||amount===0?null:planetaryPreparedClaimQuote(s,d.id);if(claim&&!claim.ok)return claim;
  const claimKg=claim?Math.max(1,claim.amountKg*.00001):0,replacementKg=amount>0?Math.max(0,d.organicKg-n(g?.replacementKg)):0,fuelKg=amount>0?Math.max(0,amount*.00002+d.fuelBudgetKg-n(g?.fuelKg)-claimKg):0,totalKg=claimKg+replacementKg+fuelKg,paid=totalKg?transferQuote(s,d,totalKg,'source-intake-total'):good({amountKg:0});if(!paid.ok)return paid;
  const serial=n(owner(s)?.serial),claimPayment=claim?{amountKg:claimKg,receiptId:'geography:'+(serial+1)+':'+d.id+':claim',purpose:'planetary-geography:claim'}:null,setupKg=replacementKg+fuelKg,setupPayment=setupKg?{amountKg:setupKg,receiptId:'geography:'+(serial+(claim?2:1))+':'+d.id+':source-intake',purpose:'planetary-geography:source-intake'}:null;
  const payments=[claimPayment,setupPayment].filter(Boolean);if(rows(owner(s)?.receipts).length+payments.length>256)return bad('The bounded source-transfer receipt account is full.');const preview={...s,planetaryMetabolism:{...s.planetaryMetabolism,nodes:{...s.planetaryMetabolism.nodes,[d.theaterId]:{...body(s,d.theaterId)}},exports:[...rows(s.planetaryMetabolism.exports)]}};for(const payment of payments){const check=exportPlanetaryMetabolismQuote(preview,d.theaterId,payment);if(!check.ok)return check;preview.planetaryMetabolism.nodes[d.theaterId].reserveKg-=payment.amountKg;preview.planetaryMetabolism.exports.push({id:payment.receiptId});}
  return good({gatewayId:d.id,theaterId:d.theaterId,mode:p.mode,intakeKg:amount,replacementKg,fuelKg:claimKg+fuelKg,amountKg:totalKg,costKg:totalKg,claimPayment,setupPayment,workKg:Math.max(0,(n(g?.replacementKg)+replacementKg)*2-n(g?.workKg)),maturationSeconds:replacementKg?300:Math.max(0,300-(now(s)-n(g?.startedAt))),name:amount?'Grow and run bounded biological intake':'Hold biological intake',description:'One paid order: '+replacementKg+'kg missing intake anatomy, '+(claimKg+fuelKg)+'kg carried access/pumping fuel, and a cap of '+amount+'kg '+stock.material+'. Existing paid anatomy is reused. Missing anatomy must complete actual shared work and300native seconds before intake begins. Existing source, supply, fuel and work limits remain; exhausted material does not refill. '+stock.preparation+' '+stock.purpose});
 }
 if(!['preserve','replace','replacement','refuel','claim','intake'].includes(p.mode))return bad('Choose paid source access, intake anatomy, fuel or a finite intake cap.');
 if(p.mode==='preserve'&&!source(s,d))return bad('Discover and physically control the actual named material source first.');

 if(p.mode==='replace'&&(!g||g.replacementKg>0))return bad('Preserve a gateway first, and finish its existing paid substitute before another purchase.');
 if(p.mode==='replacement'&&(!g||!planetaryGatewayService(s,d.id).mature))return bad('Finish real replacement work and300native seconds of development first.');
 if(p.mode==='refuel'&&!g)return bad('Fund the gateway service first.');
 if(['claim','intake'].includes(p.mode)){
  if(!g)return bad('Fund actual local source access first.');
  const stock=planetaryPreparedSourceView(s,d.id);
  if(p.mode==='claim'){const q=planetaryPreparedClaimQuote(s,d.id);if(!q.ok)return q;const paid=transferQuote(s,d,Math.max(1,q.amountKg*.00001),'claim');if(!paid.ok)return paid;return good({...paid,gatewayId:d.id,theaterId:d.theaterId,mode:p.mode,replacementKg:0,fuelKg:paid.amountKg,costKg:paid.amountKg,name:'Establish finite prepared-source access',description:q.preparation+' '+q.purpose+' Partition '+q.amountKg+'kg once from uncommitted local geology. Residents grant no labor.'});}
  if(!stock?.claimed||!Number.isFinite(p.amountKg)||p.amountKg<0||p.amountKg>stock.remainingKg)return bad('Choose zero to hold or a finite cap no larger than the remaining prepared stock.');
  return good({gatewayId:d.id,theaterId:d.theaterId,mode:p.mode,amountKg:0,intakeKg:p.amountKg,name:'Set bounded biological intake',description:'Collect at most '+p.amountKg+'kg using actual mature tissue, carried fuel and shared work. Stop at the cap, missing access or exhaustion. Output is '+stock.material+', never food.'});
 }
 const replacementKg=p.mode==='replace'?d.organicKg:0,fuelKg=['preserve','replace','refuel'].includes(p.mode)?d.fuelBudgetKg:0,amountKg=replacementKg+fuelKg;
 const q=amountKg?transferQuote(s,d,amountKg,p.mode):good({amountKg:0});if(!q.ok)return q;
 return good({...q,gatewayId:d.id,theaterId:d.theaterId,mode:p.mode,replacementKg,fuelKg,costKg:amountKg,workKg:replacementKg*2,maturationSeconds:replacementKg?300:0,name:p.mode==='replace'?'Grow actual intake anatomy':p.mode==='replacement'?'Activate mature intake anatomy':p.mode==='refuel'?'Fund local intake fuel':'Establish local source access',description:'Residents are not commanded workers and grant no work or haul bonus. Paid intake anatomy handles finite previously extracted mineral or contained water, spending local shared work and carried fuel. Minerals and water are not organic food. Native geology remains an alternative after exhaustion.'});
}
export function planetaryGeographyAction(s,action,p={},api={}){
 const q=planetaryGeographyQuote(s,action,p,api);if(!q?.ok)return q;if(p.confirm!==true)return bad('Confirm the actual situated commitment.');
 const m=held(s);
 if(action==='planetary-awakening-original'){const r=api.actOriginalBodyOrder?.(s,p);if(!r?.ok)return r;m.originalOrders.push({at:now(s),mode:p.mode,organId:p.organId,siteId:q.siteId,projectId:r.projectId||null});m.originalOrders=m.originalOrders.slice(-32);return r;}
 if(action==='planetary-awakening-corridor'){m.corridors[q.theaterId]=q.corridorId;m.corridorPassages??={};m.corridorPassages[q.theaterId]=q.passages;return good({message:q.description});}
 if(q.mode==='source-intake'){
  for(const payment of [q.claimPayment,q.setupPayment].filter(Boolean)){const paid=exportPlanetaryMetabolismMaterial(s,q.theaterId,payment);if(!paid.ok)return paid;m.receipts.push(paid.receipt);m.serial++;}
  if(q.claimPayment){const claim=claimPlanetaryPreparedSource(s,q.gatewayId,q.claimPayment.receiptId);if(!claim.ok)return claim;}
  const g=m.gateways[q.gatewayId]??={mode:'replacement',inputKg:0,replacementKg:0,fuelKg:0,spentKg:0,workKg:0,workFuelKg:0,startedAt:now(s)};g.inputKg+=q.amountKg;g.replacementKg+=q.replacementKg;g.fuelKg+=q.fuelKg;if(q.replacementKg)g.startedAt=now(s);g.mode='replacement';const capped=setPlanetaryPreparedIntakeBudget(s,q.gatewayId,q.intakeKg);return capped.ok?good({message:q.description}):capped;
 }
 if(q.mode==='intake')return setPlanetaryPreparedIntakeBudget(s,q.gatewayId,q.intakeKg);
 if(q.amountKg){const r=exportPlanetaryMetabolismMaterial(s,q.theaterId,q);if(!r.ok)return r;m.receipts.push(r.receipt);m.serial++;}
 if(q.mode==='claim'){const claim=claimPlanetaryPreparedSource(s,q.gatewayId,q.receiptId);if(!claim.ok)return claim;}
 const g=m.gateways[q.gatewayId]??={mode:'preserve',inputKg:0,replacementKg:0,fuelKg:0,spentKg:0,workKg:0,workFuelKg:0,startedAt:now(s)};
 g.inputKg+=q.amountKg;g.fuelKg+=q.fuelKg;g.replacementKg+=q.replacementKg;if(q.mode==='replace')g.startedAt=now(s);if(['preserve','replacement'].includes(q.mode))g.mode=q.mode;
 return good({message:q.name});
}
export function planetaryGeographyWorkDemand(s,id){return PLANETARY_GATEWAYS.filter(d=>d.theaterId===id).reduce((a,d)=>{const g=owner(s)?.gateways[d.id];const service=g?planetaryGatewayService(s,d.id):null,stock=service?.stock,intake=service?.active?Math.min(service.intakeKgPerSecond,Math.max(0,n(stock.budgetKg)-n(stock.collectedKg)),n(stock.remainingKg),g.fuelKg/.00002)*.0002:0;return a+intake+(g?Math.min(Math.max(0,g.replacementKg*2-g.workKg),d.organicKg*2/300):0);},0);}
export function planetaryGeographyTick(s,dt,api={}){
 const m=owner(s);if(!m)return;
 for(const d of PLANETARY_GATEWAYS){const g=m.gateways[d.id];if(!g)continue;const b=body(s,d.theaterId),service=planetaryGatewayService(s,d.id);if(service.active){const intake=intakePlanetaryPreparedSource(s,d.id,Math.min(service.intakeKgPerSecond*dt,g.fuelKg/.00002),dt,api),spent=intake.amountKg*.00002;g.fuelKg-=spent;g.spentKg+=spent;}
  const request=Math.min(Math.max(0,g.replacementKg*2-g.workKg),d.organicKg*2/300*dt);if(request>0&&b?.operatingFactor>0&&g.fuelKg>0){const r=api.takePlanetaryConstructionCapacity?.(s,d.theaterId,request,dt),paid=Math.min(request,n(r?.amountKg));g.workKg+=paid;g.workFuelKg+=paid*.008;}
 }
}
// Exact visibility predicate for the closed geography disclosure; no prospective
// service or corridor detail is required to decide whether its root exists.
export function planetaryGeographyAvailable(s){
 return !!(s.sites||[]).find(t=>t.id===s.microbialOrigin?.siteId)?.owned||
  PLANETARY_ORGAN_CORRIDORS.some(d=>body(s,d.sourceId)&&body(s,d.anchorId))||
  PLANETARY_GATEWAYS.some(d=>body(s,d.theaterId)&&planetaryTheaterNamedSites(s,d.theaterId).some(t=>t.siteId===d.id&&t.discovered));
}
export function planetaryGeographyDisplaySummary(s){
 // A reviewed intake remains visible after closing this disclosure. Preserve its
 // observed material description without building corridor choices or services.
 const gateways=PLANETARY_GATEWAYS.filter(d=>body(s,d.theaterId)&&planetaryTheaterNamedSites(s,d.theaterId).some(t=>t.siteId===d.id&&t.discovered)).map(d=>{const stock=planetaryPreparedSourceView(s,d.id);return {id:d.id,service:{stock:stock?{material:stock.material,preparation:stock.preparation,purpose:stock.purpose}:stock}};});
 return {detailsStatus:'deferred',available:planetaryGeographyAvailable(s),gateways};
}
export function planetaryGeographyView(s){
 const m=owner(s),availableCorridors=PLANETARY_ORGAN_CORRIDORS.filter(d=>body(s,d.sourceId)&&body(s,d.anchorId)),links=availableCorridors.length?planetaryMetabolismOperationalArteries(s):[],original=(s.sites||[]).find(t=>t.id===s.microbialOrigin?.siteId);
 return {baseline:{workFactor:1,exposureFactor:1,description:'Unselected: existing dynamic connectivity, 100% baseline work and exposure. No new cost or route requirement. Selected direct: up to 120% paid construction throughput, 125% exposure; selected protected: 85% work, 50% exposure. Neither bypasses shared capacity, source fuel or biological minimum age.'},gateways:PLANETARY_GATEWAYS.filter(d=>body(s,d.theaterId)&&planetaryTheaterNamedSites(s,d.theaterId).some(t=>t.siteId===d.id&&t.discovered)).map(d=>({...d,...(m?.gateways[d.id]||{}),service:planetaryGatewayService(s,d.id)})),corridors:availableCorridors.map(d=>({...d,...planetaryCorridorStatus(s,d,links),selected:m?.corridors[d.sourceId]===d.id,passageChoices:d.path.slice(1).map((to,i)=>[...new Set(['surface',...links.filter(l=>[l.fromId,l.toId].includes(d.path[i])&&[l.fromId,l.toId].includes(to)).map(l=>l.passageId||'surface').filter(p=>p!=='permeable')])])})),original:original?{siteId:original.id,name:original.name,owned:!!original.owned,organs:[...new Set([...Object.keys(original.organs||{}).filter(id=>original.organs[id]>0),'collector','senses','cortex','conduit'])].map(id=>({id,count:original.organs?.[id]||0})),orders:rows(m?.originalOrders)}:null};
}
export function validPlanetaryGeography(s,m){
 if(m===undefined)return true;const finite=x=>Number.isFinite(x)&&x>=0,near=(a,b)=>Math.abs(a-b)<=Math.max(1e-7,Math.abs(a)*1e-10);
 const record=o=>o&&typeof o==='object'&&!Array.isArray(o);
 const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===keys.split(' ').sort().join('|');
 if(!exact(m,'version serial gateways corridors receipts originalOrders'+(m.corridorPassages===undefined?'':' corridorPassages'))||m.version!==1||!Number.isSafeInteger(m.serial)||m.serial<0||!record(m.gateways)||!record(m.corridors)||!Array.isArray(m.receipts)||m.receipts.length>256||!Array.isArray(m.originalOrders)||m.originalOrders.length>32)return false;
 if(!m.receipts.every(r=>record(r)&&finite(r.amountKg)))return false;
 for(const [id,g]of Object.entries(m.gateways)){const d=gateway(id);if(!d||!exact(g,'mode inputKg replacementKg fuelKg spentKg workKg workFuelKg startedAt')||!['preserve','replacement'].includes(g.mode)||!['inputKg','replacementKg','fuelKg','spentKg','workKg','workFuelKg','startedAt'].every(k=>finite(g[k]))||g.startedAt>now(s)||g.replacementKg>d.organicKg||g.workKg>g.replacementKg*2+1e-6||g.workFuelKg>n(body(s,d.theaterId)?.fuelSpentKg)+1e-5||!near(g.workFuelKg,g.workKg*.008)||!near(g.inputKg,g.replacementKg+g.fuelKg+g.spentKg))return false;const receipts=m.receipts.filter(r=>r.theaterId===d.theaterId);if(!near(receipts.reduce((a,r)=>a+r.amountKg,0),g.inputKg))return false;}
 if(m.corridorPassages!==undefined&&(!record(m.corridorPassages)||!Object.entries(m.corridorPassages).every(([id,a])=>Array.isArray(a)&&a.length===corridor(m.corridors[id])?.path.length-1&&a.every(p=>['surface','burrow','submerged'].includes(p)))))return false;
 for(const [id,value]of Object.entries(m.corridors))if(corridor(value)?.sourceId!==id)return false;
 if(new Set(m.receipts.map(r=>r.id)).size!==m.receipts.length||m.serial!==m.receipts.length)return false;
 if(!near(m.receipts.reduce((a,r)=>a+r.amountKg,0),Object.values(m.gateways).reduce((a,g)=>a+g.inputKg,0)))return false;
 for(const r of m.receipts){const d=PLANETARY_GATEWAYS.find(d=>d.theaterId===r.theaterId);if(!d||!m.gateways[d.id])return false;const original=rows(s.planetaryMetabolism?.exports).find(e=>e.id===r.id);if(!original||JSON.stringify(original)!==JSON.stringify(r)||!String(r.purpose).startsWith('planetary-geography:'))return false;}
 return m.originalOrders.every(r=>exact(r,'at mode organId siteId projectId')&&finite(r.at)&&r.at<=now(s)&&['reserve','repurpose','reclaim'].includes(r.mode)&&typeof r.organId==='string'&&r.siteId===s.microbialOrigin?.siteId);
}

export function planetaryGeographyProof(s){const gs=Object.values(owner(s)?.gateways||{}),total=k=>gs.reduce((a,g)=>a+n(g[k]),0),inputKg=total('inputKg'),heldKg=total('replacementKg')+total('fuelKg'),spentKg=total('spentKg');return {inputKg,heldKg,spentKg,replacementKg:total('replacementKg'),fuelKg:total('fuelKg'),workKg:total('workKg'),workFuelKg:total('workFuelKg'),conserved:Math.abs(inputKg-heldKg-spentKg)<=Math.max(1e-7,inputKg*1e-10)};}
