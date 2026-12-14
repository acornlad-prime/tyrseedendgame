import {creatureHorrorNarrative} from './creature-horror.js';
import {planetaryCognitionEffects,planetaryCognitionComponents} from './planetary-cognition.js';
import {PLANETARY_COGNITION_PLANS} from './planetary-cognition-content.js';
import {planetaryGatewayService,PLANETARY_GATEWAYS} from './planetary-geography.js';
import {planetaryTheaterDefinition} from './planetary-theater-content.js';
import {formatMass} from './physical-scale.js';

const rows=x=>Array.isArray(x)?x:[],positive=x=>Number.isFinite(x)&&x>0;
const dated=(s,x)=>Number.isFinite(x)&&x>=0&&x<=s.elapsed;
const effects={'warning-dispersal':'warningResponse','convoy-coordination':'convoyCoordination','deceptive-feint':'deceptiveFeint','covert-feeding':'covertFeeding'};
const uses={
 'warning-dispersal':['Dispersal pattern','warning and dispersal','The remembered response gives your dispersal command a pattern to follow through the larger body.'],
 'convoy-coordination':['Fuel ahead of cargo','urgent supply','Along this artery, urgent fuel moves ahead of other cargo using a sequence learned from human habits.'],
 'deceptive-feint':['The misleading trail','a misleading trail','You arrange infiltration tissue along the old local patterns, making its purpose harder to read.'],
 'covert-feeding':['Screened feeding tissue','concealed feeding','You fold remembered habits into a screen over part of the feeding tissue.'],
};
function originalSource(s,ref){
 if(ref.knowledge!=='human-habits'||!dated(s,ref.observedAt))return null;
 if(ref.kind==='life-receipt')return rows(s.lifeAccount?.receipts).find(r=>r.sourceSystem===ref.sourceSystem&&r.sourceId===ref.sourceId&&r.eventId===ref.eventId&&r.at===ref.observedAt&&r.siteId===ref.siteId&&r.domainId===ref.domainId&&positive(r.people)&&['consumed','unified-living'].includes(r.outcome));
 if(ref.kind==='life-range')return rows(s.lifeAccount?.sourceRanges).find(r=>r.sourceSystem===ref.sourceSystem&&r.sourceId===ref.sourceId&&r.siteId===ref.siteId&&r.domainId===ref.domainId&&ref.cursor>r.startCursor&&ref.cursor<=r.endCursor&&ref.observedAt>=r.firstAt&&ref.observedAt<=r.lastAt&&positive(r.people)&&['consumed','unified-living'].includes(r.outcome));
 return null;
}
const sourcePlace=(s,ref)=>rows(s.sites).find(t=>t.id===ref.siteId)?.name||planetaryTheaterDefinition(ref.theaterId)?.name||'the recorded source';
/** Current use of an already recorded source, not a newly dated story event.
 * Native effects validate memory custody, work, fuel, attention and present use.
 * No inference about professions, private orders or a source's biography. */
export function cognitionConsequenceRecords(s,{api={},limit=4}={}){
 const result=[],cache=new Map();let graph;
 for(const p of rows(s.planetaryCognition?.plans).slice().reverse()){
  if(result.length>=limit)break;
  if(!uses[p.kind]||!(p.activeSeconds>0)||!dated(s,p.lastPaidAt)||!positive(p.workKg)||!positive(p.fuelKg))continue;
  graph??=(api.planetaryCognitionComponents||planetaryCognitionComponents)(s,api);
  if(!graph.homeComponentId||graph.byHolder?.[p.theaterId]!==graph.homeComponentId)continue;
  if(!cache.has(p.theaterId))cache.set(p.theaterId,planetaryCognitionEffects(s,p.theaterId,{},api));
  const effect=cache.get(p.theaterId);if(!effect.planIds.includes(p.id)||!positive(effect[effects[p.kind]]))continue;
  const sources=rows(p.sources).map(ref=>({ref,source:originalSource(s,ref)})).filter(r=>r.source);if(!sources.length)continue;
  const [title,capability,after]=uses[p.kind],place=planetaryTheaterDefinition(p.theaterId)?.name||'this body';
  const origins=[...new Set(sources.map(({ref,source})=>`${sourcePlace(s,ref)}: ${source.outcome==='consumed'?'people consumed':'independent identities ended in living neural tissue'}`))];
  const plan=PLANETARY_COGNITION_PLANS.find(d=>d.id===p.kind);
  result.push({id:'body-thought:'+p.id,channel:'body-record',kind:'body',causal:true,current:true,time:p.lastPaidAt,title,place,
   body:`${origins.join('; ')}. In ${place}, you use those remembered habits for ${capability}. ${after}${p.kind==='covert-feeding'?` ${formatMass(effect.covertFeedingTissueKg)} of feeding tissue is screened now.`:''}`,
   evidence:`${plan.name}. Paid work: ${formatMass(p.workKg)}; fuel spent: ${formatMass(p.fuelKg)}. Old habits lose reliability with age. They do not reveal present human orders.`,
   sourceRefs:sources.map(({ref})=>({sourceSystem:ref.sourceSystem,sourceId:ref.sourceId,siteId:ref.siteId,observedAt:ref.observedAt})),planId:p.id,planKind:p.kind,capability});
 }
 return result;
}
/** A named human-built stock becomes an actually used intake. Pooled cargo is
 * never attributed to a later organ: its native owner does not retain that link.
 * The claim date is retained; current totals are explicitly an as-of account. */
export function infrastructureConsequenceRecords(s,{limit=3}={}){
 const result=[];
 for(const d of PLANETARY_GATEWAYS){
  if(result.length>=limit)break;
  const g=s.planetaryAwakening?.geography?.gateways?.[d.id];if(!g)continue;
  const q=planetaryGatewayService(s,d.id),stock=q.stock;
  if(!stock?.known||!stock.accessible||!stock.claimed||!positive(stock.collectedKg)||!positive(g.spentKg)||!q.mature||!dated(s,stock.claimedAt))continue;
  const receipt=rows(s.planetaryMetabolism?.exports).find(r=>r.id===stock.claimReceiptId&&r.theaterId===d.theaterId&&r.purpose==='planetary-geography:claim'&&r.at===stock.claimedAt);
  if(!receipt)continue;
  const place=rows(s.sites).find(t=>t.id===d.id)?.name||d.name,water=stock.material==='waterKg';
  result.push({id:'body-intake:'+receipt.id,channel:'body-record',kind:'body',causal:true,current:true,time:stock.claimedAt,place,
   title:water?'Water through the port':'Minerals through the intake',
   body:`At ${place}, ${formatMass(g.replacementKg)} of grown intake anatomy has drawn ${formatMass(stock.collectedKg)} from ${stock.name.toLowerCase()}. ${water?'Your pumping tissue has drawn water from the port’s old impoundment.':'Minerals prepared here for construction have passed through the grown intake.'} ${formatMass(stock.remainingKg)} remains in the source. ${q.active&&stock.remainingKg>0&&stock.budgetKg>stock.collectedKg?'The intake is working.':'The intake is stopped.'}`,
   evidence:`Source access paid at ${stock.claimedAt}s; cumulative intake shown now. ${formatMass(g.spentKg)} pumping fuel spent, ${formatMass(stock.workKg)} intake work. This account records material use, not any resident's fate.`,sourceRefs:[{sourceSystem:'planetary-substrate',sourceId:d.id,receiptId:receipt.id,observedAt:stock.claimedAt}]});
 }
 return result;
}
export function causalBodyNarrative(s,{api={},limit=6}={}){
 const max=Math.max(0,Math.min(8,Math.floor(limit)));if(!max)return [];
 const creature=creatureHorrorNarrative(s,{api,limit:Math.min(3,max)});
 return [...creature,...cognitionConsequenceRecords(s,{api}),...infrastructureConsequenceRecords(s)].slice(0,max);
}
