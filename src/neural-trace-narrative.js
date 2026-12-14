import {cognitionConsequenceRecords} from './causal-body-narrative.js';
import {planetaryNeuralSupportStatus} from './planetary-neural-support.js';
const rows=x=>Array.isArray(x)?x:[],n=x=>Number.isFinite(x)&&x>0?x:0;
const passages=[
 ['The turn','As you send a command, attention turns another way. There is a sense of going home, though no street or doorway becomes clear. You hold the command until the turn has passed. No person returns with it.'],
 ['Inside the command','The command spreads through the body. Within it comes an impression of “I,” brief and local, drawing your attention away from the whole. You lose the sequence for a moment and take it up where you left off.'],
 ['Waiting','Your tissue moves, and with the movement comes a feeling of waiting for someone. No face follows it. You attend to the space where a face might have been until another command requires your attention.'],
];
const usedPassages={
 'warning-dispersal':'A small flinch interrupts your attention as the command to scatter passes through retained tissue. Farther out, the command continues into the much larger body. The flinch subsides before that movement is done.',
 'convoy-coordination':'You put urgent fuel ahead of other cargo. In the retained tissue the order feels familiar, as though you have gone through it before and left out one small thing. You check the sequence again while the cargo moves.',
 'deceptive-feint':'While you lay the misleading trail, a turn in the remembered pattern feels briefly like a way home. It gives you no address. You carry the pattern farther into the infiltration tissue.',
 'covert-feeding':'The screen settles over the feeding edge. Within the retained tissue a rhythm recurs, familiar without a place or a name attached to it. You attend to it through several motions of the feeding tissue.',
};
/** Authored internal impressions, not recovered intelligence or simulated people.
 * Existing source custody is the only admission: digestion and grown cortex alone
 * cannot supply a trace. Paid native support and the current command component determine present text.
 * Unknown connectivity is not permission to narrate a distant current sensation. */
function retainedCommunityReferences(s){
 const cases=new Map(rows(s.communityHunting?.cases).map(c=>[c.id,c])),out=new Map(),receipts=new Map(rows(s.lifeAccount?.receipts).filter(r=>r.sourceSystem==='community-hunts'&&r.eventId==='incorporated'&&r.outcome==='unified-living').map(r=>[r.sourceId,r]));
 for(const r of rows(s.communityHuntLedger?.records)){
  if(r.state!=='incorporated'||r.remaining!==0||r.rawInputKg!==0)continue;
  const e=receipts.get(r.caseId),c=cases.get(r.caseId);
  if(!e||c?.outcome!=='incorporated'||e.people!==r.count||e.siteId!==r.bodySiteId||e.at!==r.resolvedAt||!Number.isFinite(e.at)||e.at>s.elapsed)continue;
  const key=r.communityId+':'+r.bodySiteId,list=out.get(key)||[];list.push({caseId:r.caseId,siteId:r.bodySiteId,at:e.at});out.set(key,list);
 }
 return out;
}
export function neuralTraceNarrative(s,{api={},limit=3}={}) {
 const max=Math.max(0,Math.min(3,Math.floor(limit)));if(!max)return [];
 let graph;
 const connected=holder=>{graph??=api.planetaryCognitionComponents?.(s)||{byHolder:{}};return !!graph.homeComponentId&&graph.byHolder?.[holder]===graph.homeComponentId;};
 const used=cognitionConsequenceRecords(s,{api}),activeRows=[],historicalRows=[],nodes=s.planetaryNeuralHarvest?.nodes||{},holders=s.planetaryNeuralSupport?.holders||{},moved=new Map(),locations=new Map(),statuses=new Map(),community=retainedCommunityReferences(s);
 for(const [holder,h] of Object.entries(holders))for(const a of rows(h.retained)){if(!n(a.kg))continue;moved.set(a.sourceNodeId,(moved.get(a.sourceNodeId)||0)+a.kg);const places=locations.get(a.sourceNodeId)||new Map();places.set(holder,(places.get(holder)||0)+a.kg);locations.set(a.sourceNodeId,places);}
 const matches=(ref,source)=>{
  if(!Number.isFinite(ref.observedAt)||ref.observedAt<0||ref.observedAt>s.elapsed||ref.knowledge!=='human-habits'||ref.sourceSystem!==source.sourceSystem)return false;
  if(ref.sourceId===source.sourceId)return true;
  return source.sourceSystem==='community-hunts'&&rows(community.get(source.sourceId)).some(r=>r.caseId===ref.sourceId&&r.siteId===source.siteId&&r.at===ref.observedAt&&r.at>=source.firstAt&&r.at<=source.lastAt);
 };
 for(const [id,node] of Object.entries(nodes)){
  const sources=Object.values(node.sources||{}).filter(r=>n(r.people)&&Number.isFinite(r.firstAt)&&r.firstAt>=0&&r.firstAt<=s.elapsed&&Number.isFinite(r.lastAt)&&r.lastAt>=r.firstAt&&r.lastAt<=s.elapsed);
  if(!sources.length)continue;
  const places=new Map(locations.get(id));places.set(id,(places.get(id)||0)+Math.max(0,n(node.matureKg)-(moved.get(id)||0)));
  let supportedSources=[];
  for(const [holder,here] of places){
   if(!(here>0)||holder===id&&!(n(node.operatingFactor)>0))continue;
   if(!statuses.has(holder))statuses.set(holder,planetaryNeuralSupportStatus(s,holder,api));
   const status=statuses.get(holder);if(!(status.effectiveHumanRetainedEquivalentMinds>0))continue;
   // Read only native-owned memories already present at this real holder.
   // Rendering never rebuilds the global graph or re-ingests destroyed memory.
   const refs=[...rows(s.planetaryCognition?.knowledgeByHolder?.[holder]),...rows(holders[holder]?.knowledge)];
   supportedSources=sources.filter(source=>refs.some(ref=>matches(ref,source)));if(supportedSources.length&&connected(holder))break;supportedSources=[];
  }
  const active=supportedSources.length>0,[title,text]=passages[activeRows.length%passages.length],sourceRefs=(active?supportedSources:sources).slice(-3).map(r=>({sourceSystem:r.sourceSystem,sourceId:r.sourceId,firstAt:r.firstAt,lastAt:r.lastAt}));
  const use=active?used.find(u=>u.sourceRefs.some(ref=>supportedSources.some(source=>ref.sourceSystem===source.sourceSystem&&ref.sourceId===source.sourceId&&ref.observedAt>=source.firstAt&&ref.observedAt<=source.lastAt))):null;
  const row={id:'neural-trace:'+id,title:use?use.title:active?title:'Retained tissue, no present trace',channel:'internal-neural-trace',historical:!active,body:active?(use?`${use.place}: ${use.capability}. ${usedPassages[use.planKind]}`:text):'The record places these people in the neural meld, where their independent identities ended. Nothing from that tissue reaches you as a present trace.',evidence:(active?'Internal impression tied to supported retained-neural source custody.':'Retrospective identity-retention account only; no available trace is asserted.')+' These are internal impressions, not recovered biography; no location or usable intelligence is recovered, and no person is restored.',sourceRefs,...(use?{planId:use.planId,planKind:use.planKind}:{})};
  if(active)activeRows.push(row);else if(historicalRows.length<max)historicalRows.push(row);
  if(activeRows.length>=max)break;
 }
 return [...activeRows,...historicalRows].slice(0,max);
}
