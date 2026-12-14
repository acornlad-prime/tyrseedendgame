import {planetaryRegionalWork,planetaryTheaterFeedingBlock,planetaryFeedingOrderOwner,workSection,workForm} from './planetary-regional-work.js';
import {planetaryWorkAction,planetaryWorkCard} from './planetary-work-ui.js';
import {formatMass} from './physical-scale.js';
import {formatNativeDuration,formatWorkAttention} from './planetary-operation-status.js';
import {AWAKENING_STAGES} from './planetary-awakening-content.js';
import {lazyDetails} from './lazy-details-ui.js';

const rows=value=>Array.isArray(value)?value:[];
const amount=value=>Number.isFinite(value)?Math.max(0,value):0;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=value=>amount(value).toLocaleString('en-US',{maximumFractionDigits:1});
const mass=value=>formatMass(amount(value));
const livePeople=pool=>amount(pool?.population)+amount(pool?.displaced)+amount(pool?.captured);
const source=pool=>amount(pool?.feedstockKg??pool?.stockKg);
const pending=pool=>livePeople(pool)>0||source(pool)>0;
const navigate=(label,theaterId,section='invasion-orders-start')=>`<button type="button" class="small-button secondary" ${theaterId?`data-invasion-open="${esc(theaterId)}"`:'data-tab="operations"'} data-section="${esc(section)}">${esc(label)}</button>`;
const inspectForm=(label,theaterId,formId)=>`<button type="button" class="small-button secondary" data-invasion-prepare="${esc(formId)}" data-invasion-theater-id="${esc(theaterId)}" data-invasion-values="{}">${esc(label)}</button>`;
const poolDescription=pool=>`${mass(source(pool))} source; ${number(pool.population)} independent, ${number(pool.displaced)} displaced, ${number(pool.captured)} captive${amount(pool.protectedPopulation)>0?`; ${number(pool.protectedPopulation)} protected residents within the independent count`:''}`;
const operationLabels={roundup:'Capture and custody',recon:'Reconnaissance',assault:'Territorial assault'};
const activeOperationStatuses=new Set(['deploying','preparing','fighting','custody','returning']);

/** A read-only index of reported owners. Never reconcile or sum overlapping
 * world, theater, regional or named accounts into a new population ledger. */
export function planetaryOperationsModel(v,{regionWork=null}={}){
 if(!v?.active)return null;
 const theaters=rows(v.theaters),byId=new Map(theaters.map(t=>[t.id,t]));
 const coarse=theaters.filter(pending).map(t=>({theaterId:t.id,name:t.name,pool:t}));
 const named=theaters.flatMap(t=>rows(t.namedSites).filter(s=>s.discovered&&pending(s)).map(site=>({theaterId:t.id,theaterName:t.name,site})));
 const unknown=theaters.map(t=>({theaterId:t.id,name:t.name,count:rows(t.namedSites).filter(s=>!s.discovered).length})).filter(t=>t.count);
 const regionalById=new Map();
 for(const t of theaters){
  const r=t.nativeRemainder,id=r?.domainId||t.domainId;
  if(!r||!id||!pending(r))continue;
  // A region may appear at several theaters. Prefer a present body as its
  // review destination, without multiplying the region's stock or people.
  if(!regionalById.has(id)||(!(regionalById.get(id).bodyKg>0)&&t.tissueKg>0))regionalById.set(id,{id,theaterId:t.id,name:r.name||'Earlier regional source',pool:r,bodyKg:amount(t.tissueKg)});
 }
 const work=regionWork||planetaryRegionalWork(v),deferredFrontiers=rows(v.frontier?.nodes).filter(f=>f.detailsStatus==='deferred').map(f=>f.theaterId);
 return {coarse,named,unknown,regional:[...regionalById.values()],work,deferredFrontiers,sourceProof:v.proof?.sourceExhaustion,worldReady:v.awakening?.world?.ready===true};
}

export function planetaryStageGuidance(v){
 const a=v?.awakening;if(!a?.visible)return null;
 const stages=AWAKENING_STAGES.map(d=>{
  const stage=rows(a.stages).find(s=>s.id===d.id),offer=rows(a.offers).find(o=>o.id===d.id);
  const components=rows(stage?.components),mature=components.filter(c=>c.mature).length;
  const status=!stage?'Not funded':stage.mode==='local'?'Preserved':stage.mode==='reclaim'?'Reclaiming':stage.repairNeeded?'Needs repair':!stage.complete?'Developing':stage.operatingFactor<.999?'Mature, partly supplied':'Mature and operating';
  const constraint=components.find(c=>c.operating?.factor<.999)?.operating?.reason;
  const detail=!stage?(offer?.quote?.reason||offer?.quote?.message||'Check each local store before building.'):stage.mode==='local'?'The tissue is preserved. Its integrated work is paused. Check attention and upkeep before resuming.':stage.mode==='reclaim'?'Reclamation is underway. This organ is not operating.':`${mature} of ${components.length} components biologically mature; ${number(amount(stage.operatingFactor)*100)}% current operation. ${stage.repairNeeded?'Check the surviving tissue and crust. ':''}${!stage.complete?'Already paid: construction and growth remain. Check the fuel before buying more tissue. ':''}${constraint||''}`;
  return {id:d.id,name:d.name,status,detail,funded:!!stage,complete:!!stage?.complete,mode:stage?.mode,section:`awakening-stage-${d.id}`};
 });
 const held=stages.find(s=>s.mode==='local'),unfinished=stages.find(s=>s.funded&&(!s.complete||s.status==='Needs repair'));
 const unsupported=rows(a.stages).find(s=>s.mode==='active'&&s.complete&&s.operatingFactor<=.5);
 const missing=stages.find(s=>!s.funded),blocked=a.world?.ready===false;
 let next;
 if(a.ready)next={title:'Review the final awakening',detail:'Earth is ready. Review the ending, then choose it.',section:'planetary-awakening'};
 else if(held)next={title:'Review preserved planetary organs',detail:'These organs are preserved. Restore their attention and fuel to resume integrated work.',section:held.section};
 else if(unfinished)next={title:'Inspect already-paid planetary work',detail:unfinished.detail,section:unfinished.section};
 else if(unsupported)next={title:'Restore current planetary support',detail:stages.find(s=>s.id===unsupported.id).detail,section:`awakening-stage-${unsupported.id}`};
 else if(missing)next={title:missing.name,detail:missing.detail,section:missing.section};
 else if(blocked)next={title:'Resolve the remaining Earth outcomes',detail:rows(a.world.blockers)[0]||a.world.reason||'Inspect the separate source and living accounts below.',section:'planetary-remaining-work'};
 else if(!a.hunt?.completed)next={title:a.hunt?.active?'Inspect the current hunt':'Review the first outward hunt',detail:'Find a target, send the hunt, then bring its catch home.',section:'planetary-awakening-hunt'};
 else next={title:'Inspect planetary integration',detail:'Keep the organs fed and connected while Earth learns to act as one.',section:'planetary-awakening-integration'};
 return {stages,next};
}

function namedNext(row,theaters,operations){
 const site=row.site,t=theaters.find(t=>t.id===row.theaterId),g=site.garrison;
 if(!(t?.tissueKg>0))return '<small class="blocked-reason">No mature local body can take this order. First bring a supplied body here.</small>';
 if(!site.controlled)return inspectForm('Inspect assault',row.theaterId,'stronghold-'+site.siteId);
 if(!g?.reservationId)return inspectForm('Inspect garrison',row.theaterId,'garrison-'+site.siteId);
 if(g.returnAt!=null||!g.arrived)return navigate('Inspect garrison journey',row.theaterId,'invasion-site-'+site.siteId);
 if(!g.supplied)return inspectForm('Inspect garrison supply',row.theaterId,'garrison-supply-'+site.siteId);
 if(site.captured>0)return inspectForm('Inspect captive processing',row.theaterId,'process-named-'+site.siteId);
 const duty=rows(operations).find(o=>o.kind==='roundup'&&activeOperationStatuses.has(o.status)&&o.targetTheaterId===row.theaterId&&!o.sourceDomainId&&o.strongholdSiteId===site.siteId);
 if(duty)return navigate('Inspect capture duty',row.theaterId,duty.id?`invasion-operation-${duty.id}`:'invasion-orders-start');
 // Only the native ordinary-eligible count can suggest an independent pool.
 // Protected identities stay with their separate owner and explicit controls.
 if(site.availablePopulation>0)return inspectForm('Inspect resident capture',row.theaterId,'roundup-named-'+site.siteId+'-population');
 if(site.displaced>0)return inspectForm('Inspect survivor capture',row.theaterId,'roundup-named-'+site.siteId+'-displaced');
 if(site.protectedPopulation>0)return `<button type="button" class="small-button secondary" data-tab="body" data-inspect-site="${esc(site.siteId)}">Inspect local people</button>`;
 if(site.population>0)return navigate('Inspect custody choices',row.theaterId,'invasion-site-'+site.siteId);
 if(source(site)>0)return t.standingHarvest?.sourceSiteId===site.siteId?planetaryWorkAction(planetaryFeedingOrderOwner(t).inspect):inspectForm('Inspect feeding',row.theaterId,'harvest-named-'+site.siteId);
 return navigate('Inspect custody choices',row.theaterId,'invasion-site-'+site.siteId);
}
function garrisonStatus(site){
 const g=site.garrison;
 if(!site.controlled)return 'Not currently controlled';
 if(!g?.reservationId)return 'Controlled, no assigned garrison';
 if(g.returnAt!=null)return 'Garrison returning; local support withdrawn';
 if(!g.arrived)return 'Controlled, garrison traveling';
 return g.supplied?'Controlled, arrived garrison supplied':'Controlled, garrison needs supply';
}
function localPlan(v,id){
 const t=rows(v.theaters).find(t=>t.id===id);if(!t)return '';
 const missing=['feeding','freight','synapse'].filter(role=>!(t.roles?.[role]>0));
 const developing=missing.filter(role=>rows(t.broods).some(b=>b.roles?.[role]>0));
 const component=rows(v.cognition?.attention?.components).find(c=>rows(c.holderIds).includes(id));
 const front=rows(v.frontier?.nodes).find(f=>f.theaterId===id),accessBlock=planetaryTheaterFeedingBlock(t);
 return `<details data-key="operations-local-plan-${esc(id)}"><summary>${esc(t.name)} · local preparation chain</summary><ol><li><strong>Arrived body:</strong> ${esc(mass(t.tissueKg))} mature; ${esc(mass(t.immatureKg))} developing. An army still needs feeding and hauling anatomy.</li><li><strong>Working anatomy:</strong> ${missing.length?`No mature ${esc(missing.map(r=>r==='synapse'?'synaptic':r).join(', '))} tissue.${developing.length?` ${esc(developing.map(r=>r==='synapse'?'Synaptic':r).join(', '))} development is already paid; inspect its work and age gates.`:''}`:'Feeding, freight and synaptic tissue are present. Fuel and shared work set the pace.'} ${t.tissueKg>0?inspectForm('Inspect working allocation',id,'allocate-'+id):navigate('Inspect arrival and supply',id)}</li><li><strong>Source and reserve:</strong> ${esc(mass(t.availableReserveKg??t.reserveKg))} spendable now; ${esc(mass(t.stockKg))} unprocessed source is not reserve. ${esc(t.harvestAccess?.reason||'Secure actual source access, then review a finite feeding order.')} ${t.tissueKg>0?(accessBlock?planetaryWorkAction(accessBlock.target):inspectForm('Inspect finite feeding',id,'harvest-'+id)):''}</li><li><strong>Command capacity:</strong> ${component?`${formatWorkAttention(component.demand)} demand / ${formatWorkAttention(component.capacity)} capacity in this connected body.`:'Current component details are not reported.'} Check the connection before growing more cortex. ${navigate('Inspect command connection',id,'invasion-command-route')}</li><li><strong>Bounded living growth:</strong> ${front?.detailsStatus==='deferred'?'Inspect this front for a current growth report.':front?.frontier?`${esc(front.frontier.status)}. ${esc(front.frontier.reason||'')}${amount(front.fixedImmatureKg)>0?' Committed tissue still needs to grow.':''}`:'No living growth is ordered here. Prepare the local body and supply first.'}</li></ol><p>Inspecting these controls does not pause time or issue an order. Refits, shipments, neural tissue and growth each have their own review and payment.</p></details>`;
}

/** Selected-region triage uses only reported accounts and actual active orders.
 * No hidden named ground is inspected, and independent owners are never summed. */
function sourceNext(t,pool,scope,operations=[]){
 const suffix=scope==='regional'?'remainder-'+t.id:t.id;
 const orderMatches=o=>o&&(scope==='regional'?o.sourceDomainId===pool.domainId:!o.sourceDomainId&&!o.sourceSiteId);
 const duty=rows(operations).find(o=>o.kind==='roundup'&&activeOperationStatuses.has(o.status)&&o.targetTheaterId===t.id&&(scope==='regional'?o.sourceDomainId===pool.domainId:!o.sourceDomainId&&!o.strongholdSiteId));
 if(pool.disabledReason)return planetaryWorkAction(workSection(t.id,'invasion-remainder-'+t.id,'Inspect regional access'));
 if(pool.captured>0)return inspectForm('Review captive processing',t.id,'process-'+suffix);
 if(duty?.id)return navigate('Inspect capture duty',duty.sourceTheaterId||t.id,'invasion-operation-'+duty.id);
 const accessBlock=scope!=='regional'&&source(pool)>0?planetaryTheaterFeedingBlock(t):null;
 if(accessBlock)return planetaryWorkAction(accessBlock.target);
 if(orderMatches(t.standingHarvest))return planetaryWorkAction(planetaryFeedingOrderOwner(t).inspect);
 if((pool.availablePopulation??pool.captureCapacity?.population?.people)>0)return inspectForm('Review resident capture',t.id,'roundup-'+suffix+'-population');
 if(pool.displaced>0)return inspectForm('Review survivor capture',t.id,'roundup-'+suffix+'-displaced');
 if(pool.population>0)return planetaryWorkAction(workSection(t.id,scope==='regional'?'invasion-remainder-'+t.id:'invasion-cognition-'+t.id,'Inspect resident eligibility'));
 if(source(pool)>0)return inspectForm('Review finite feeding',t.id,'harvest-'+suffix);
 return planetaryWorkAction(workSection(t.id,scope==='regional'?'invasion-remainder-'+t.id:'invasion-cognition-'+t.id,'Inspect protected commitments'));
}
export function planetaryDecisionModel(v,selectedId,{regionWork=null}={}){
 const t=rows(v?.theaters).find(t=>t.id===selectedId);if(!t)return null;
 const model=planetaryOperationsModel(v,{regionWork}),entries=[];
 const add=(id,priority,title,detail,action,work=null,reason=null)=>entries.push({id,priority,title,detail,action,work,reason});
 const work=model.work.filter(w=>w.theaterId===t.id||rows(w.relatedTheaterIds).includes(t.id));
 const active=rows(v.operations).filter(o=>activeOperationStatuses.has(o.status)&&o.targetTheaterId===t.id);
 const front=rows(v.frontier?.nodes).find(f=>f.theaterId===t.id),accessBlock=source(t)>0?planetaryTheaterFeedingBlock(t):null;
 for(const r of model.named.filter(r=>r.theaterId===t.id)){
  const site=r.site,g=site.garrison,duty=active.find(o=>o.kind==='roundup'&&!o.sourceDomainId&&o.strongholdSiteId===site.siteId),job=work.find(w=>w.id==='operation:'+duty?.id);
  const moving=g?.reservationId&&(!g.arrived||g.returnAt!=null),priority=moving?'progressing':g?.arrived&&!g.supplied?'blocked':site.captured>0?'decision':job?.priority||'decision';
  add('named:'+site.siteId,priority,site.name,`${garrisonStatus(site)}. ${poolDescription(site)}.`,namedNext(r,rows(v.theaters),v.operations));
 }
 if(pending(t)){
  const coarse=work.filter(w=>w.sourceScope?.kind==='theater'&&w.sourceScope.id===t.id),duty=active.find(o=>o.kind==='roundup'&&o.id&&!o.sourceDomainId&&!o.strongholdSiteId);
  // Match sourceNext's custody / capture / feeding order, rather than borrowing
  // a different owner's blocker just because its material shares this account.
  const custody=t.captured>0,selected=custody?coarse.find(w=>w.kind==='processing'):duty?coarse.find(w=>w.id==='operation:'+duty.id):coarse.find(w=>w.kind==='feeding'),separateAccess=accessBlock&&(custody||duty);
  const sourceBlock=separateAccess?null:accessBlock,priority=sourceBlock?'blocked':selected?.priority||'decision',reason=sourceBlock?.reason||selected?.reason||null;
  add('source:'+t.id,priority,'Theater account',`${poolDescription(t)}${reason?'. '+reason:''}`,sourceNext(t,t,'theater',v.operations),null,reason);
  if(separateAccess&&!coarse.some(w=>w.kind==='feeding'))add('feeding-access:'+t.id,'blocked','Ecological source',accessBlock.reason,planetaryWorkAction(accessBlock.target),null,accessBlock.reason);
 }
 for(const r of model.regional.filter(r=>r.theaterId===t.id||r.id===t.domainId)){
  const ordered=work.find(w=>w.sourceScope?.kind==='regional'&&w.sourceScope.id===r.id);
  add('regional:'+r.id,r.pool.disabledReason?'blocked':ordered?.priority||'decision',r.name,`${poolDescription(r.pool)}. ${r.pool.disabledReason||''}`,sourceNext(t,r.pool,'regional',v.operations));
 }
 for(const w of work)add(w.id,w.priority,w.title,`${w.status}. ${w.detail}`,planetaryWorkAction(w.target),w);
 const component=rows(v.cognition?.attention?.components).find(c=>rows(c.holderIds).includes(t.id));
 if(component?.demand>component?.capacity&&!work.some(w=>w.status==='Insufficient attention'))add('attention:'+t.id,'decision','Attention stretched','Existing work is asking more than this connected body can supply.',planetaryWorkAction(workSection(t.id,'invasion-command-route','Review shared attention',['selected-front-reference'])));
 if(t.tissueKg>0&&t.health===0&&!work.some(w=>w.priority==='blocked'))add('supply:'+t.id,'blocked','Local work stopped',t.workReason||'The local body has no operating supply.',planetaryWorkAction(workForm(t.id,'fuel-'+t.id,'Review local refuel')));
 const unknown=model.unknown.find(r=>r.theaterId===t.id);
 if(unknown)add('recon:'+t.id,'reconnaissance','Unlocated grounds',`${number(unknown.count)} contacts still need a survey.`,inspectForm('Inspect reconnaissance',t.id,'recon-'+t.id));
 // The headline and Next use the same first actionable blocked entry.
 const stopped=entries.find(e=>e.priority==='blocked'),stop=stopped?.work?.reason||stopped?.reason||stopped?.detail||null;
 return {theater:t,entries,work,stop,front};
}

function paidWorkSummary(v,m){
 if(!m.work.length)return '';
 const label=w=>{if(w.kind==='artery'){const l=rows(v.links).find(l=>l.id===w.linkId),peer=l&&(l.fromId===m.theater.id?l.toId:l.fromId),name=rows(v.theaters).find(t=>t.id===peer)?.name;return name?`${w.title} · ${name}`:w.title;}return w.sourceScope&&w.sourceScope.kind!=='theater'?`${w.title} · ${w.sourceScope.name}`:w.title;};
 return `<ul class="operations-paid-summary" aria-label="Paid work at this front">${m.work.map(w=>`<li data-paid-owner="${esc(w.id)}"><span><strong>${esc(label(w))}</strong> · ${esc(w.status)}</span>${planetaryWorkAction({...w.inspect||w.target,label:'Inspect'})}</li>`).join('')}</ul>`;
}

export function planetaryDecisionPanel(v,selectedId,{operationsPriority=null,supportControls='',regionWork=null}={}){
 const m=planetaryDecisionModel(v,selectedId,{regionWork});if(!m)return '';
 const t=m.theater,filters=[['decision','Needs your decision'],['progressing','Already progressing'],['blocked','Blocked'],['reconnaissance','Needs reconnaissance']];
 const initial=filters.some(([key])=>key===operationsPriority)?operationsPriority:filters.find(([key])=>m.entries.some(e=>e.priority===key))?.[0]||'decision';
 const next=m.entries.find(e=>e.priority==='blocked')||m.entries.find(e=>e.priority==='decision')||m.entries[0];
 const paid=m.work.length?`${m.work.length} local paid commitment${m.work.length===1?'':'s'}; ${m.work.filter(w=>w.priority==='blocked').length} waiting on a blocker.`:'No paid commitment is reported here.';
 return `<section class="operations-decision" data-key="operations-decision-${esc(t.id)}"><h3>${esc(t.name)} · what needs you</h3><p class="operations-stop"><strong>${m.stop?'Stopped here:':'Current constraint:'}</strong> ${esc(m.stop||'No local stop is reported.')}</p><p><strong>Already paid:</strong> ${esc(paid)}</p>${next?`<p><strong>Next:</strong> ${esc(next.title)}. ${next.action}</p>`:'<p>No remaining decision is reported in this region.</p>'}${paidWorkSummary(v,m)}${supportControls?`<div class="screen-work-links">${supportControls}</div>`:''}<fieldset class="operations-priority" data-key="operations-priority" data-operations-theater="${esc(t.id)}"><legend>Show local work</legend>${filters.map(([key,label])=>`<label><input type="radio" name="operations-priority-${esc(t.id)}" value="${key}" ${key===initial?'checked':''}> ${label} (${m.entries.filter(e=>e.priority===key).length})</label>`).join('')}</fieldset><div class="operations-priority-results" data-key="operations-priority-results">${filters.map(([key,label])=>`<div data-operation-priority="${key}"><h4>${label}</h4>${m.entries.filter(e=>e.priority===key).map(e=>e.work?planetaryWorkCard(e.work):`<article data-decision-id="${esc(e.id)}"><strong>${esc(e.title)}</strong><p>${esc(e.detail)}</p>${e.action}</article>`).join('')||'<p>Nothing reported in this group.</p>'}</div>`).join('')}</div><p class="operations-scope">Theater, named-ground and regional accounts stay separate. These counts are work items, not people or material to add together.</p></section>`;
}

/** Compact planning/navigation only. No quotes, commands, simulated ticks or
 * auto-purchases are issued by rendering or opening any of these controls. */
export function planetaryOperationsPanel(v,selectedId,{expanded=null,operationsPriority=null,supportControls='',regionWork=null}={}){
 const model=planetaryOperationsModel(v,{regionWork});if(!model)return '';
 const guidance=planetaryStageGuidance(v),theaters=rows(v.theaters),name=id=>theaters.find(t=>t.id===id)?.name||'Reported holder';
 const group=(key,title,render)=>lazyDetails(`operations-${key}`,esc(title),render,{expanded});
 const pools=group('coarse',`Theater source and living pools · ${model.coarse.length}`,()=>model.coarse.map(r=>`<p><strong>${esc(r.name)}</strong>: ${esc(poolDescription(r.pool))}. ${navigate('Inspect theater',r.theaterId)}</p>`).join('')||'<p>The theater accounts show no remaining source or residents. Named grounds, earlier regions and travelers have their own accounts.</p>');
 const named=group('named',`Known named grounds with remaining accounts · ${model.named.length}`,()=>model.named.map(r=>`<article><h4>${esc(r.site.name)} · ${esc(r.theaterName)}</h4><p>${esc(garrisonStatus(r.site))}. ${esc(poolDescription(r.site))}.</p>${namedNext(r,theaters,v.operations)}</article>`).join('')||'<p>No known named ground has remaining source or residents. Unlocated grounds still need a survey.</p>');
 const unknown=group('unlocated',`Unlocated named grounds · ${model.unknown.reduce((sum,r)=>sum+r.count,0)}`,()=>model.unknown.map(r=>`<p>${esc(r.name)}: ${number(r.count)} unlocated. ${inspectForm('Inspect paid reconnaissance',r.theaterId,'recon-'+r.theaterId)}</p>`).join('')||'<p>No unlocated named grounds are reported.</p>');
 const regional=group('regional',`Earlier regional remainders · ${model.regional.length}`,()=>model.regional.map(r=>`<p><strong>${esc(r.name)}</strong>, inspect through ${esc(name(r.theaterId))}: ${esc(poolDescription(r.pool))}. ${esc(r.pool.disabledReason||'')} ${sourceNext(theaters.find(t=>t.id===r.theaterId),r.pool,'regional',v.operations)}</p>`).join('')||'<p>No remaining source or residents are reported in earlier regions.</p>');
 const work=group('paid',`Already-paid work and orders · ${model.work.length}`,()=>model.work.map(r=>planetaryWorkCard(r)).join('')+`<p>Paid tissue needs both construction and time to mature.${model.deferredFrontiers.length?' Other fronts load their growth details when selected. Their work continues out of view.':''}</p>`);
 const stages=guidance?group('stages','Planetary stages · paid, developing and operating',()=>guidance.stages.map(s=>`<p><strong>${esc(s.name)}: ${esc(s.status)}.</strong> ${esc(s.detail)} ${navigate('Inspect stage',null,s.section)}</p>`).join('')):'';
 const sourceProof=model.sourceProof,sourceStatus=sourceProof?.complete===true?'Earth’s finite source is exhausted. Tiny accounting residues may still be shown.':sourceProof?.complete===false?'Earth still has finite source remaining.':'The source report is not available.';
 const unresolved=v.proof?.remainder?.totals?.independentEarthAndTransitPeople;
 return `<section id="planetary-remaining-work" class="invasion-world-harvest" data-key="planetary-remaining-work">${planetaryDecisionPanel(v,selectedId,{operationsPriority,supportControls,regionWork:model.work})}<h3>Remaining work across Earth</h3>${guidance?`<p><strong>${esc(guidance.next.title)}.</strong> ${esc(guidance.next.detail)} ${navigate('Inspect next step',null,guidance.next.section)}</p>`:''}<p>${esc(sourceStatus)}${Number.isFinite(unresolved)?` ${number(unresolved)} living people remain on Earth or in transit.`:''} Coarse theaters, named grounds and earlier regions are separate scopes, not totals to add together.</p>${localPlan(v,selectedId)}${pools}${named}${unknown}${regional}${work}${stages}<p>Navigation keeps time running if it is already running. Open a review to see its cost before committing.</p></section>`;
}
