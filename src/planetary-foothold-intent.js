/** A bounded local intent, not a conquest planner. Every commitment belongs to
 * an existing native owner; this record owns only permission and receipts. */
import {planetaryEngagementPending} from './planetary-engagement.js';
import {planetaryRegionalCleanupPlan,planetaryRegionalCleanupAccess} from './planetary-harvest-command.js';
import {planetaryMetabolismQuote,planetaryMetabolismAction,planetaryMetabolismReserveFloor} from './planetary-metabolism.js';
import {planetaryWarHarvestAccess,planetaryWarNativePursuitTargets} from './planetary-war.js';
import {planetaryTheaterDefinition} from './planetary-theater-content.js';
import {planetaryTheaterNamedSites} from './planetary-theaters.js';
import {planetaryNeuralSupportQuote,planetaryNeuralSupportAction,planetaryNeuralSupportStatus} from './planetary-neural-support.js';
import {PLANETARY_METABOLISM as M} from './planetary-metabolism-content.js';
import {PLANETARY_NEURAL_SUPPORT as N} from './planetary-neural-support-content.js';
const good=x=>({ok:true,reason:'',...x}),bad=reason=>({ok:false,reason}),rows=x=>Array.isArray(x)?x:[],finite=x=>Number.isFinite(x)&&x>=0;
const record=s=>s.planetaryInvasion?.footholdIntent,body=(s,id)=>s.planetaryMetabolism?.nodes?.[id],context=api=>({planetaryWarHarvestAccess,...api});
const known=(s,id)=>planetaryTheaterNamedSites(s,id).filter(x=>x.discovered).map(x=>x.siteId).sort().join('|');
const signature=h=>h?JSON.stringify([h.startedAt,h.sourceSiteId,h.sourceDomainId,h.limitKg]):null;
const pending=h=>h?.enabled&&h.processedKg<h.limitKg;
function source(s,p,api){return planetaryRegionalCleanupPlan(s,p.theaterId,api).sources.find(x=>x.key===p.sourceKey);}
function guard(s,p,api){
 if(!s.planetaryInvasion||s.ending)return bad('Open an unfinished planetary invasion first.');
 if(s.event||s.lifeStory?.pending||planetaryEngagementPending(s)||s.livingEarthStory?.pending||s.earthPressureStory?.pending)return bad('Resolve the current moment first.');
 const gate=planetaryRegionalCleanupAccess(s,p.theaterId,api);if(!gate.ok)return gate;
 const t=source(s,p,api);if(!t)return bad('This source is unknown or no longer available. Review the ground again.');
 if(planetaryWarNativePursuitTargets(s,p.theaterId,api).some(x=>t.kind!=='named'||x.siteId===t.id))return bad('Local defenders remain. Choose how to confront them first.');
 if(t.kind==='named'&&(!t.controlled||!t.garrison?.arrived||!t.garrison?.supplied))return bad('A supplied garrison must reach this source first.');
 if(t.protectedPeople>0||t.captured>0)return bad('Protected residents or captives need your separate decision first.');
 if(s.planetaryInvasion.harvestOrder?.enabled||s.planetaryInvasion.harvestOrder?.stopping)return bad('Stop the existing cleanup order before staging this foothold.');
 const b=body(s,p.theaterId);if(b.processingOrder&&b.processingOrder.processedPeople<b.processingOrder.requestedPeople)return bad('Finish or stop the local captive order first.');
 if(b.frontier?.status==='active'||b.district?.status==='active')return bad('Stop the existing frontier or rooted district before changing its feeding source.');
 if(b.reserveKg<Math.max(p.reserveFloorKg,planetaryMetabolismReserveFloor(s,p.theaterId)))return bad('The body has reached its retained reserve floor.');
 return good({source:t});
}
const sourceParams=t=>t.kind==='named'?{siteId:t.id}:t.kind==='native'?{sourceDomainId:t.id}:{};
function step(s,m,api){
 const p=m.plan,b=body(s,p.theaterId),t=source(s,p,api);
 if(m.stage==='refit')return {action:'planetary-metabolism-allocate',p:{theaterId:p.theaterId,profile:p.profile},next:'feed'};
 if(m.stage==='feed')return {action:'planetary-metabolism-harvest',p:{theaterId:p.theaterId,...sourceParams(t),maxSourceKg:p.maxSourceKg,commitment:'resupply',confirm:true},next:p.supportKg>0?'support':p.cortexKg>0?'cortex':'waiting',workFuelKg:p.maxSourceKg*M.processingFuelKgPerRawKg};
 if(['support','cortex'].includes(m.stage)){const support=m.stage==='support',amountKg=support?p.supportKg:p.cortexKg;return {action:support?'planetary-neural-support-grow':'planetary-neural-cortex-grow',p:{theaterId:p.theaterId,amountKg},next:support&&p.cortexKg>0?'cortex':'waiting',reserveKg:amountKg,workFuelKg:amountKg*N.workPerKg*M.processingFuelKgPerRawKg};}
 return null;
}
const quoteStep=(s,x,api)=>x.action.startsWith('planetary-neural-')?planetaryNeuralSupportQuote(s,x.action,x.p,api):planetaryMetabolismQuote(s,x.action,x.p,api);
const actStep=(s,x,api)=>x.action.startsWith('planetary-neural-')?planetaryNeuralSupportAction(s,x.action,x.p,api):planetaryMetabolismAction(s,x.action,x.p,api);
export function planetaryFootholdIntentQuote(s,action,p={},api={}){
 if(!['planetary-foothold-start','planetary-foothold-stop'].includes(action))return null;
 if(action==='planetary-foothold-stop')return record(s)?good({costKg:0}):bad('No foothold intent exists.');
 if(record(s)?.enabled)return bad('This foothold is already underway.');
 const plan={theaterId:p.theaterId,sourceKey:p.sourceKey||`theater:${p.theaterId}`,maxSourceKg:p.maxSourceKg??1000,spendCapKg:p.spendCapKg??10000,reserveFloorKg:p.reserveFloorKg??planetaryMetabolismReserveFloor(s,p.theaterId),profile:p.profile||null,neuralEquivalents:p.neuralEquivalents??0};
 if(!['maxSourceKg','spendCapKg','reserveFloorKg','neuralEquivalents'].every(k=>finite(plan[k]))||!(plan.maxSourceKg>0)||!(plan.spendCapKg>0)||!Number.isSafeInteger(plan.neuralEquivalents))return bad('Choose finite source, spending and reserve limits.');
 const ctx=context(api),neural=planetaryNeuralSupportStatus(s,plan.theaterId,ctx);
 plan.initialSupportKg=neural.supportKg;plan.initialCortexKg=neural.grownKg;
 plan.supportKg=plan.neuralEquivalents>0?Math.max(0,plan.neuralEquivalents-neural.supportEquivalentMinds-neural.developingSupportKg/N.supportKgPerEquivalent)*N.supportKgPerEquivalent:0;
 plan.cortexKg=plan.neuralEquivalents>0?Math.max(0,plan.neuralEquivalents-neural.humanRetainedEquivalentMinds-neural.grownEquivalentMinds-(neural.developingKg||0)/M.personRawKg-neural.developingGrownKg/N.grownKgPerEquivalent)*N.grownKgPerEquivalent:0;
 const g=guard(s,plan,ctx);if(!g.ok)return g;
 const b=body(s,plan.theaterId);if(pending(b.standingHarvest))return bad('Hold the existing feeding order first.');
 if(plan.maxSourceKg>g.source.availableStockKg)return bad('The chosen feeding amount exceeds the known available source.');
 let stage=plan.profile&&plan.profile!==b.profile?'refit':'feed',total=0;const quotes=[];
 const forecast=structuredClone(s);
 while(stage!=='waiting'){const x=step(forecast,{plan,stage},ctx),q=quoteStep(forecast,x,ctx);if(!q?.ok)return q||bad('The cost of this step is unavailable.');const committedKg=q.costKg+(x.workFuelKg||0);total+=committedKg;quotes.push({action:x.action,costKg:q.costKg,workFuelKg:x.workFuelKg||0});const simulated=actStep(forecast,x,ctx);if(!simulated?.ok)return simulated;stage=x.next;}
 const reserveCost=plan.supportKg+plan.cortexKg;
 if(b.reserveKg-reserveCost<Math.max(plan.reserveFloorKg,planetaryMetabolismReserveFloor(s,plan.theaterId)))return bad('The paired neural construction would cross the retained reserve floor.');
 if(total>plan.spendCapKg)return bad('The known setup, material and work bill exceeds this spending cap.');
 return good({name:'Establish a feeding foothold here',costKg:0,plan,quotedCommitmentKg:total,quotes,description:'The body already here will feed on this ecological source, then grow the chosen neural tissue. The cap covers setup, neural material and work fuel; upkeep costs more. This order authorizes no capture, conquest or travel. Growth still needs time and supply.'});
}
function stop(s,m,reason,api){
 const b=body(s,m.plan.theaterId);if(pending(b?.standingHarvest)&&signature(b.standingHarvest)===m.harvestSignature){const q=planetaryMetabolismAction(s,'planetary-metabolism-hold',{theaterId:m.plan.theaterId},context(api));if(!q?.ok){m.reason=q?.reason||'The feeding order could not be stopped.';return false;}}
 m.enabled=false;m.stage='stopped';m.reason=reason;return true;
}
export function planetaryFootholdIntentAction(s,action,p={},api={}){
 const q=planetaryFootholdIntentQuote(s,action,p,api);if(!q?.ok)return q;
 if(action==='planetary-foothold-stop'){const m=record(s);return stop(s,m,'Foothold stopped. Spent work stays spent; paid neural broods keep their own development.',api)?good({message:m.reason}):bad(m.reason);}
 if(p.confirm!==true)return bad('Confirm this source, spending cap and retained reserve.');
 s.planetaryInvasion.footholdIntent={version:1,enabled:true,plan:q.plan,stage:q.plan.profile&&q.plan.profile!==body(s,q.plan.theaterId).profile?'refit':'feed',committedKg:0,startedAt:s.elapsed,knownSources:known(s,q.plan.theaterId),harvestSignature:null,receipts:[],reason:'The body is here. Its first step is ready to fund.'};return good({message:'Foothold staged for this source only.'});
}
export function planetaryFootholdIntentTick(s,dt,api={}){
 const m=record(s);if(!m?.enabled||!(dt>0))return;const ctx=context(api),p=m.plan,b=body(s,p.theaterId),g=guard(s,p,ctx);
 // Exhaustion of our own finite order is completion, not a new source choice.
 const feedDone=m.harvestSignature&&signature(b?.standingHarvest)===m.harvestSignature&&b.standingHarvest.processedKg>=b.standingHarvest.limitKg;
 if(!g.ok&&!(feedDone&&g.reason==='This source is unknown or no longer available. Review the ground again.')){stop(s,m,g.reason,ctx);return;}
 if(known(s,p.theaterId)!==m.knownSources){stop(s,m,'Local discovery changed. Review the new contact before continuing.',ctx);return;}
 if(m.harvestSignature&&signature(b.standingHarvest)!==m.harvestSignature){stop(s,m,'The local feeding order changed. Review it before continuing.',ctx);return;}
 if(m.harvestSignature&&!feedDone&&!b.standingHarvest.enabled){stop(s,m,'The feeding order was held. Review it before continuing.',ctx);return;}
 if(m.stage==='waiting'){
  const developing=rows(s.planetaryNeuralSupport?.holders?.[p.theaterId]?.broods).some(x=>m.receipts.some(r=>r.receiptId===`neural-support:${x.id.replace('neural-support-','')}`));
  if(feedDone&&!developing){const h=s.planetaryNeuralSupport?.holders?.[p.theaterId];if(p.supportKg+p.cortexKg>0&&((h?.supportKg||0)+1e-7<p.initialSupportKg+p.supportKg||(h?.grownKg||0)+1e-7<p.initialCortexKg+p.cortexKg)){stop(s,m,'Feeding finished, but the paid neural tissue did not survive to its planned mature size.',ctx);return;}m.enabled=false;m.stage='complete';m.reason=p.supportKg+p.cortexKg>0?'The finite feeding pass is finished; paid neural construction has matured.':'The finite feeding pass is finished.';}else m.reason='Feeding and paid development are still underway.';return;
 }
 const x=step(s,m,ctx),q=quoteStep(s,x,ctx);if(!q?.ok){stop(s,m,q?.reason||'This step cannot begin yet.',ctx);return;}
 const committedKg=q.costKg+(x.workFuelKg||0);
 if(m.committedKg+committedKg>p.spendCapKg){stop(s,m,'The next step costs more than the remaining spending cap.',ctx);return;}
 if(b.reserveKg-(x.reserveKg||0)<Math.max(p.reserveFloorKg,planetaryMetabolismReserveFloor(s,p.theaterId))){stop(s,m,'The next step would cross the retained reserve floor.',ctx);return;}
 const out=actStep(s,x,ctx);if(!out?.ok){stop(s,m,out?.reason||'This step could not begin.',ctx);return;}
 m.committedKg+=committedKg;m.receipts.push({action:x.action,costKg:q.costKg,workFuelKg:x.workFuelKg||0,at:s.elapsed,receiptId:q.receiptId||null});if(m.stage==='feed')m.harvestSignature=signature(b.standingHarvest);m.stage=x.next;m.reason='Paid. Feeding and growth now share this body’s work.';
}
export function planetaryFootholdIntentView(s){return record(s)?structuredClone(record(s)):null;}
export function restorePlanetaryFootholdIntent(raw,s){
 if(raw==null)return null;const fail=()=>{throw new Error('Invalid bounded foothold intent.');},exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(' ')===keys.split(' ').sort().join(' ');
 if(!exact(raw,'version enabled plan stage committedKg startedAt knownSources harvestSignature receipts reason')||raw.version!==1||typeof raw.enabled!=='boolean'||!['refit','feed','support','cortex','waiting','complete','stopped'].includes(raw.stage)||raw.enabled&&['complete','stopped'].includes(raw.stage)||!finite(raw.startedAt)||raw.startedAt>s.elapsed||!finite(raw.committedKg)||typeof raw.reason!=='string'||raw.reason.length>2000||typeof raw.knownSources!=='string'||raw.knownSources.length>10000||raw.harvestSignature!==null&&typeof raw.harvestSignature!=='string')fail();
 const p=raw.plan;if(!exact(p,'theaterId sourceKey maxSourceKg spendCapKg reserveFloorKg profile neuralEquivalents supportKg cortexKg initialSupportKg initialCortexKg')||!body(s,p.theaterId)||typeof p.sourceKey!=='string'||!['theater:','native:','named:'].some(k=>p.sourceKey.startsWith(k))||!['maxSourceKg','spendCapKg','reserveFloorKg','neuralEquivalents','supportKg','cortexKg','initialSupportKg','initialCortexKg'].every(k=>finite(p[k]))||!Number.isSafeInteger(p.neuralEquivalents)||!(p.maxSourceKg>0)||!(p.spendCapKg>0)||raw.committedKg>p.spendCapKg||p.profile!==null&&!['balanced','feeding','assault','infiltration','defense'].includes(p.profile))fail();
 if(!Array.isArray(raw.receipts)||raw.receipts.length>4||raw.receipts.some(r=>!exact(r,'action costKg workFuelKg at receiptId')||!['planetary-metabolism-allocate','planetary-metabolism-harvest','planetary-neural-support-grow','planetary-neural-cortex-grow'].includes(r.action)||![r.costKg,r.workFuelKg,r.at].every(finite)||r.at>s.elapsed||r.receiptId!==null&&typeof r.receiptId!=='string')||Math.abs(raw.receipts.reduce((n,r)=>n+r.costKg+r.workFuelKg,0)-raw.committedKg)>1e-6)fail();
 const definition=planetaryTheaterDefinition(p.theaterId);if(!definition||!([`theater:${p.theaterId}`,`native:${definition.domainId}`].includes(p.sourceKey)||planetaryTheaterNamedSites(s,p.theaterId).some(x=>`named:${x.siteId}`===p.sourceKey)))fail();
 const actions=raw.receipts.map(r=>r.action),rank=x=>['planetary-metabolism-allocate','planetary-metabolism-harvest','planetary-neural-support-grow','planetary-neural-cortex-grow'].indexOf(x);
 if(actions.some((x,i)=>i>0&&rank(x)<=rank(actions[i-1]))||p.supportKg>p.neuralEquivalents*N.supportKgPerEquivalent||p.cortexKg>p.neuralEquivalents*N.grownKgPerEquivalent)fail();
 const has=x=>actions.includes(x),fed=has('planetary-metabolism-harvest');if(fed!==(raw.harvestSignature!==null)||has('planetary-neural-support-grow')&&!fed||has('planetary-neural-cortex-grow')&&(!fed||p.supportKg>0&&!has('planetary-neural-support-grow')))fail();
 if(raw.enabled){const expected=!fed?(has('planetary-metabolism-allocate')?'feed':raw.stage):p.supportKg>0&&!has('planetary-neural-support-grow')?'support':p.cortexKg>0&&!has('planetary-neural-cortex-grow')?'cortex':'waiting';if(raw.stage!==expected||!fed&&!['refit','feed'].includes(raw.stage))fail();}
 return structuredClone(raw);
}
