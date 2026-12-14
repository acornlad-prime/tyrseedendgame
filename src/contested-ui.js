/** v0.29 choices are rendered only from current public reports. Inspection
 * cannot quote commands, spend supplies, or read another site's owner state. */
import {compactSections} from './compact-navigation-ui.js';
import {pressureEscape as e, pressureRows as rows, pressureAmount as amount, pressureTime as time, pressureParagraphs as paragraphs, pressureReason, pressureCost} from './earth-pressure-ui.js';

const domains = {
  freight: {key:'contestedFreight',title:'Deliveries & industry',tab:'map',section:'territory-contested-freight',parts:['Delivery agreements','Industry & customers']},
  body: {key:'contestedBody',title:'Thought & downstream effects',tab:'body',section:'body-contested-body',parts:['Local thought','Downstream forecast']},
  politics: {key:'contestedPolitics',title:'Human responses & leadership',tab:'relations',section:'relations-contested-politics',parts:['Human responses','Leadership & promises']},
  strategy: {key:'contestedStrategy',title:'Campaigns & shared agreements',tab:'operations',section:'operations-contested-strategy',parts:['Funded campaign plans','Shared agreement terms']},
};
const text = value => typeof value === 'string' ? value : '';
const siteId = row => row?.siteId || row?.id;
const projection = (view, domain) => view?.[domains[domain]?.key]?.visible === true ? view[domains[domain].key] : null;
const local = (s,p) => rows(p?.sites).find(row => siteId(row) === s.selectedSite);
const active = row => row && !['completed','cancelled','fulfilled','withdrawn','closed','ended','failed','rejected','superseded','lost','expired'].includes(row.status);
const waiting = row => active(row) && (row.reason || ['waiting','blocked','interrupted','suspended','paused','stalled','held','delayed','defaulted','isolated','disconnected'].includes(row.status));
const duration = seconds => seconds < 60 ? `${amount(seconds)} seconds` : `${Math.floor(seconds/60)} min${seconds%60 ? ` ${amount(seconds%60)} seconds` : ''}`;
const plain = value => Number.isFinite(value) ? amount(value) : text(value);
const unique = values => [...new Set(values.filter(Boolean))];
const status = value => ({'partial-breach':'Some terms broken',defaulted:'Delivery promise broken',staging:'Preparing',approach:'Travelling',objective:'At the destination',hold:'Keeping watch',recovery:'Returning and recovering',proposed:'Awaiting replies',counteroffered:'Changes requested',disconnected:'Out of contact',reconciling:'Sharing missed reports',unassigned:'No arrangement chosen',lost:'No longer available'}[value]||text(value).replaceAll('_',' ').replaceAll('-',' '));

function facts(list, className='contested-facts') {
  const known=rows(list).filter(row=>row&&text(row.label)&&plain(row.value)!=='');
  return known.length ? `<dl class="${className}">${known.map(row=>`<div><dt>${e(row.label)}</dt><dd>${e(plain(row.value))}${text(row.unit)?` ${e(row.unit)}`:''}</dd></div>`).join('')}</dl>` : '';
}

function recoveryLinks(row) {
  const links=[row.prerequisite,row.growth].filter(link=>link&&['body','map','operations','relations','life'].includes(link.tab)&&text(link.label));
  return links.length?`<div class="contested-recovery-links">${links.map(link=>`<button type="button" class="small-button secondary" data-tab="${e(link.tab)}"${link.section?` data-section="${e(link.section)}"`:''}${link.siteId?` data-inspect-site="${e(link.siteId)}"`:''}>${e(link.label)}</button>`).join('')}</div>`:'';
}

/** Keep precise quoted costs beside the click. Rendered payloads never grant
 * confirmation: the existing dispatcher adds it only after an explicit answer. */
export function contestedAction(row) {
  if (!row || row.hidden === true) return '';
  const payload=row.payload&&typeof row.payload==='object'&&!Array.isArray(row.payload)?{...row.payload}:null;
  const requiresConfirmation=!!row.requiresConfirmation||row.confirmation===true||payload?.confirm===true;
  if(payload)delete payload.confirm;
  const checked={...row,payload,requiresConfirmation,ok:row.ok===true};
  const reason=/^contested-(freight|body|politics|strategy)-[a-z-]+$/.test(row.action||'') ? pressureReason(checked) : 'This choice is not available in the current report.';
  const confirmation=text(row.confirmation).trim(),cost=pressureCost(checked),commitment=row.commitment;
  const finance=[
    ...(cost?[{label:commitment?'Pay now':'Cost',value:cost}]:[]),
    ...(row.payer&&(!cost||!cost.includes(row.payer))?[{label:'Paid by',value:row.payer}]:[]),
    ...(row.civicCost>0?[{label:'Civic funding',value:`${amount(row.civicCost)} kg`}]:[]),
    ...(row.partnerCost>0?[{label:'Partner funding',value:`${amount(row.partnerCost)} kg`}]:[]),
    ...(row.committed>0?[{label:'Supplies committed',value:`${amount(row.committed)} kg`}]:[]),
    ...(row.upkeep>0?[{label:row.upkeepPayer?`${row.upkeepPayer} upkeep`:'Ongoing cost',value:`${amount(row.upkeep)} kg per second`}]:[]),
    ...(Number.isFinite(row.reserve)?[{label:row.reserveLabel||'Keep in reserve',value:`${amount(row.reserve)} kg`}]:text(row.reserve)?[{label:row.reserveLabel||'Keep in reserve',value:row.reserve}]:[]),
    ...(row.capacity!==undefined?[{label:'Capacity',value:row.capacity}]:[]),
    ...(row.duration>0?[{label:'Required work',value:duration(row.duration)}]:[]),
    ...rows(commitment?.facts),
  ];
  const detail=commitment?unique([text(row.description),text(commitment.details)]).map(paragraphs).join(''):'';
  return `<article class="contested-action"><button type="button" class="small-button secondary" data-action="${e(row.action)}" data-life-payload="${e(JSON.stringify(payload||{}))}"${confirmation?` data-pressure-confirm="${e(confirmation)}"`:''}${reason?` disabled aria-disabled="true" title="${e(reason)}"`:''}>${e(row.label||'Review this choice')}</button>${commitment?paragraphs(commitment.summary):paragraphs(row.description)}${facts(finance,'contested-action-facts')}${commitment?.requirement?`<p class="contested-requirement"><strong>Requires:</strong> ${e(commitment.requirement)}</p>`:''}${commitment?.warning?`<p class="contested-funding-warning">${e(commitment.warning)}</p>`:''}${reason?`<p class="blocked-reason">${e(reason)}</p>`:''}${row.recovery?`<p class="contested-recovery">${reason?'To continue':'After commitment'}: ${e(row.recovery)}</p>`:''}${confirmation?`<p class="contested-consequence">${e(confirmation)}</p>`:''}${recoveryLinks(row)}${detail?`<details class="contested-action-details" data-key="contested-choice-${e(row.action)}-${e(JSON.stringify(payload||{}))}"><summary>Terms and background</summary>${detail}</details>`:''}</article>`;
}

function system(row) {
  const action=text(row.action);
  if(/contested-freight-(market|alternative|convert)/.test(action)||/contested-body-(watershed|support|care)/.test(action)||/contested-strategy-(clause|settlement|treaty|accord|propose|counteroffer|ratify|remedy|withdraw-settlement)/.test(action)||/contested-politics-(lead|succession|successor|promise|review|acknowledge)/.test(action))return 1;
  return 0;
}
function alternativeGroups(list,key) {
  if(list.length<=8)return `<div class="contested-choices">${list.map(contestedAction).join('')}</div>`;
  const groups=new Map();
  for(const row of list){
    const domain=text(row.action).split('-')[1],second=system(row);
    const label=domain==='strategy'&&row.payload?.objective?({relief:'Relief plans',escort:'Escort plans',rescue:'Rescue plans',conquest:'Conquest plans',tribute:'Tribute plans'}[row.payload.objective]||'Campaign plans')
      :domain==='freight'?['Delivery choices','Industry choices'][second]
      :domain==='body'?['Thought instructions','Upstream choices'][second]
      :domain==='politics'?['Human responses','Leadership choices'][second]
      :['Campaign plans','Shared agreements'][second];
    if(!groups.has(label))groups.set(label,[]);groups.get(label).push(row);
  }
  return [...groups].map(([label,group],i)=>{
    const pages=[];
    for(let start=0;start<group.length;start+=8){const page=group.slice(start,start+8);pages.push(`<details class="contested-choice-group" data-key="${e(key)}-group-${i}-${start}"><summary>${e(label)}${group.length>8?` · ${start+1}–${Math.min(start+8,group.length)} of ${group.length}`:` · ${group.length}`}</summary><div class="contested-choices">${page.map(contestedAction).join('')}</div></details>`);}
    return pages.join('');
  }).join('');
}
function choices(list,key,{all=false}={}) {
  const available=rows(list).filter(row=>row&&row.hidden!==true),ready=available.filter(row=>row.ok===true);
  if(!available.length)return '';
  if(all)return `<div class="contested-choices">${available.map(contestedAction).join('')}</div>`;
  const candidates=ready.length?ready:available,first=candidates[0],second=candidates.find(row=>row!==first&&system(row)!==system(first))||candidates[1];
  const next=[first,second].filter(Boolean),other=available.filter(row=>!next.includes(row));
  return `<div class="contested-next" aria-label="Next choices here">${next.map(contestedAction).join('')}</div>${other.length?`<details class="contested-alternatives" data-key="${e(key)}-alternatives"><summary>All other choices · ${other.length}</summary>${alternativeGroups(other,key)}</details>`:''}`;
}
function workItem(row,key) {
  const percent=Number.isFinite(row.progress)&&row.duration>0?Math.max(0,Math.min(100,row.progress/row.duration*100)):null;
  return `<article class="contested-work-item" data-key="${e(key)}-job-${e(row.id||row.name)}"><h4>${e(row.name||row.title||'Work underway')}</h4><p>${e(status(row.status)||'Underway')}${row.reason?`: ${e(row.reason)}`:''}</p>${percent!==null?`<p>${amount(percent)}% complete · ${duration(row.duration)} of supplied work needed.</p>`:''}${row.recovery?`<p class="contested-recovery">${row.objective?'Surviving formations':waiting(row)?'To continue':'Next'}: ${e(row.recovery)}</p>`:''}${choices(row.actions,`${key}-job-${row.id}`)}</article>`;
}
function work(list,key) {
  const current=rows(list).filter(active),exceptions=current.filter(waiting),remaining=current.filter(row=>!exceptions.includes(row));
  if(!current.length)return '';
  const urgent=exceptions.slice(0,3),folded=[...exceptions.slice(3),...remaining];
  return `${urgent.length?`<div class="contested-exceptions" aria-label="Work needing attention">${urgent.map(row=>workItem(row,key)).join('')}</div>`:''}${folded.length?`<details class="contested-work" data-key="${e(key)}-work"><summary>Work underway · ${folded.length}</summary>${folded.map(row=>workItem(row,key)).join('')}</details>`:''}`;
}
function records(list) {
  return rows(list).slice(-12).reverse().map(row=>`<article class="contested-record" data-key="contested-record-${e(row.id||row.at||row.time)}"><p class="knowledge-dateline">${time(row.at??row.time)}${row.siteName?` · ${e(row.siteName)}`:''}</p>${row.title?`<h4>${e(row.title)}</h4>`:''}${paragraphs(row.text||row.summary||row.outcome||row.description||row.label||'A change was recorded.')}</article>`).join('');
}
function history(list,key) {
  return rows(list).length?`<details class="contested-history" data-key="${e(key)}-history"><summary>Earlier changes here · ${list.length}</summary>${records(list)}</details>`:'';
}
function observations(row,key) {
  const list=[...rows(row.situations),...rows(row.scenes),...(row.scene?[row.scene]:[])].filter(item=>item&&(item.text||item.body||item.description));
  const first=list.find(item=>item.ready===true||item.urgent===true);
  return list.map(item=>`<details class="contested-scene" data-key="${e(key)}-scene-${e(item.id||item.title)}"${item===first?' open':''}><summary>${e(item.title||'What is happening here')}${item.ready===true?' · Waiting for your answer':''}</summary>${item.speaker?`<p class="eyebrow">${e(item.speaker)}</p>`:''}${paragraphs(item.text||item.body||item.description)}${item.reason?`<p class="blocked-reason">${e(item.reason)}</p>`:''}${choices(item.actions,`${key}-scene-${item.id}`,{all:true})}${item.consequences?`<p class="contested-consequence">${e(item.consequences)}</p>`:''}</details>`).join('');
}
function impactRows(row) {
  return [...rows(row.impacts),...rows(row.consequences).map(value=>typeof value==='string'?{description:value}:value)].filter(item=>item&&(item.description||item.text||item.summary));
}
function impacts(row,key) {
  const list=impactRows(row);if(!list.length)return '';
  return `<details class="contested-impacts" data-key="${e(key)}-impacts"${list.some(item=>item.urgent===true)?' open':''}><summary>What this changes elsewhere · ${list.length}</summary>${list.map(item=>`<article>${item.label||item.title?`<h4>${e(item.label||item.title)}</h4>`:''}${paragraphs(item.description||item.text||item.summary)}${item.tab&&['body','map','operations','relations','life'].includes(item.tab)?`<button type="button" class="small-button secondary" data-tab="${e(item.tab)}"${item.section?` data-section="${e(item.section)}"`:''}${item.siteId?` data-inspect-site="${e(item.siteId)}"`:''}>${e(item.linkLabel||'Review this effect')}</button>`:''}</article>`).join('')}</details>`;
}
function accountItem(row,key,depth=0) {
  if(typeof row==='string')return paragraphs(row);
  if(!row||typeof row!=='object')return '';
  const named=row.name||row.title||row.label||row.actorName||row.targetName;
  const details=[...rows(row.metrics),
    ...(row.leaderName?[{label:'Current leader',value:row.leaderName}]:[]),
    ...(row.government?[{label:'Government',value:row.government}]:[]),
    ...(row.mandate?[{label:'Mandate',value:row.mandate}]:[]),
    ...(row.continuity!==undefined?[{label:'Continuity',value:row.continuity}]:[]),
    ...(Number.isFinite(row.turnoverCount)?[{label:'Leadership changes',value:row.turnoverCount}]:[]),
    ...(Number.isFinite(row.paid)?[{label:'Funding used',value:`${amount(row.paid)} kg`}]:[]),
    ...(row.payer?[{label:'Paid by',value:row.payer}]:[]),
    ...(row.sourceName?[{label:'Supporting place',value:row.sourceName}]:[]),
    ...(row.targetName?[{label:'Destination',value:row.targetName}]:[]),
    ...(row.siteName?[{label:'Place',value:row.siteName}]:[]),
    ...(row.actorName?[{label:'Civic party',value:row.actorName}]:[]),
    ...(Number.isFinite(row.budget)?[{label:'Committed budget',value:`${amount(row.budget)} kg`}]:[]),
    ...(Number.isFinite(row.escrowSupport)?[{label:'Supply still set aside',value:`${amount(row.escrowSupport)} kg`}]:[]),
    ...(Number.isFinite(row.carriedSupply)?[{label:'Supply carried by surviving bodies',value:`${amount(row.carriedSupply)} kg`}]:[]),
    ...(Number.isFinite(row.playerPaid)?[{label:'Paid by your body',value:`${amount(row.playerPaid)} kg`}]:[]),
    ...(Number.isFinite(row.withdrawAt)&&row.objective?[{label:'Withdraw below surviving body mass',value:`${amount(row.withdrawAt*100)}%`}]:[]),
    ...(Number.isFinite(row.minReadiness)?[{label:'Minimum readiness',value:`${amount(row.minReadiness*100)}%`}]:[]),
    ...(Number.isFinite(row.maxSeconds)?[{label:'Maximum time',value:duration(row.maxSeconds)}]:[]),
    ...(Number.isFinite(row.holdSeconds)?[{label:'Promised watch',value:duration(row.holdSeconds)}]:[]),
    ...(row.type==='extraction'&&Number.isFinite(row.limit)?[{label:'Maximum extraction',value:`${amount(row.limit*100)}%`}]:[]),
    ...(row.type==='military-limit'&&Number.isFinite(row.limit)?[{label:'Maximum stationed bodies',value:row.limit}]:[]),
    ...(row.type==='dispute'&&Number.isFinite(row.limit)?[{label:'Required notice',value:duration(row.limit)}]:[]),
    ...(row.reserve!==undefined?[{label:'Reserve',value:Number.isFinite(row.reserve)?`${amount(row.reserve)} kg`:row.reserve}]:[]),
    ...(row.capacity!==undefined?[{label:'Capacity',value:row.capacity}]:[]),
    ...(Number.isFinite(row.delay)?[{label:'Delay',value:duration(row.delay)}]:[]),
    ...(Number.isFinite(row.localSeconds)?[{label:'Time apart',value:duration(row.localSeconds)}]:[]),
    ...(Number.isFinite(row.pressure)?[{label:'Upstream withdrawal pressure',value:`${amount(row.pressure*100)}%`}]:[]),
    ...(Number.isFinite(row.waterChange)?[{label:'Water change travelling downstream',value:`${amount(row.waterChange*100)}%`}]:Number.isFinite(row.pendingImpact)?[{label:'Water change travelling downstream',value:`${amount(row.pendingImpact*100)}%`}]:[]),
    ...(Number.isFinite(row.soilChange)?[{label:'Soil change travelling downstream',value:`${amount(row.soilChange*100)}%`}]:[]),
    ...(Number.isFinite(row.nextArrival)?[{label:'Next arrival',value:duration(row.nextArrival)}]:[]),
    ...(row.recovery!==undefined?[{label:'Recovery',value:Number.isFinite(row.recovery)?`${amount(row.recovery*100)}%`:row.recovery}]:[]),
    ...(Number.isFinite(row.delivered)?[{label:row.objective==='rescue'?'Willing residents arrived':'Delivered supplies',value:row.objective==='rescue'?row.delivered:`${amount(row.delivered)} kg`}]:[]),
    ...(Number.isFinite(row.shortage)?[{label:'Missed deliveries',value:`${amount(row.shortage)} kg`}]:[]),
    ...(Number.isFinite(row.defaults)?[{label:'Broken delivery promises',value:row.defaults}]:[]),
    ...(text(row.path)?[{label:'Current route',value:row.path}]:[]),
    ...(Number.isFinite(row.serviceSeconds)?[{label:'Supplied service',value:duration(row.serviceSeconds)}]:[]),
    ...(Number.isFinite(row.customerPaid)?[{label:'Customer payments',value:`${amount(row.customerPaid)} kg`}]:[]),
    ...(Number.isFinite(row.displacedWork)?[{label:'Local work replaced',value:row.displacedWork}]:[]),
    ...(row.alternative?[{label:'Independent substitute',value:row.alternative}]:[]),
    ...(text(row.evidence)?[{label:'Observed evidence',value:row.evidence}]:[]),
    ...(Number.isFinite(row.demonstratedSeconds)?[{label:'Working demonstration',value:duration(row.demonstratedSeconds)}]:[]),
  ];
  return `<article class="contested-account-item" data-key="${e(key)}-${e(row.id||named||'account')}">${named?`<h4>${e(named)}</h4>`:''}${row.status||row.stage||row.reason?`<p>${e(status(row.status)||row.stage||'')}${row.reason?`${row.status||row.stage?': ':''}${e(row.reason)}`:''}</p>`:''}${paragraphs(row.summary||row.description||row.text)}${text(row.scene)?paragraphs(row.scene):''}${text(row.consequence)?`<p class="contested-consequence">${e(row.consequence)}</p>`:''}${row.mode?`<p>Current arrangement: ${e({central:'Central direction',distributed:'Local discretion',care:'Protect local residents',unassigned:'No instruction assigned'}[row.mode]||row.mode)}</p>`:''}${facts(details)}${rows(row.participants).filter(value=>text(value)).length?`<p>Participants: ${e(row.participants.filter(value=>text(value)).join(', '))}.</p>`:''}${row.proofReason?`<p class="blocked-reason">${e(row.proofReason)}</p>`:''}${depth<2?rows(row.terms).map(value=>accountItem(value,`${key}-terms`,depth+1)).join(''):''}${depth<2&&rows(row.clauses).length?`<details class="contested-clauses" data-key="${e(key)}-${e(row.id)}-clauses"><summary>Exact agreement terms · ${row.clauses.length}</summary>${row.clauses.map(value=>accountItem(value,`${key}-clause`,depth+1)).join('')}</details>`:''}${rows(row.replies).length?`<div class="contested-replies">${row.replies.map(reply=>`<p>${reply.actorName?`${e(reply.actorName)}: `:''}${e(status(reply.response)||'Response pending')}${reply.reason?`. ${e(reply.reason)}`:''}</p>`).join('')}</div>`:''}${choices(row.actions,`${key}-${row.id||'account'}`)}</article>`;
}
function accounts(row,key,domain) {
  const c=domains[domain];
  const groups=domain==='freight'?[rows(row.agreements),rows(row.markets)]
    :domain==='body'?[row.network?[row.network]:rows(row.mandates),rows(row.downstream)]
    :domain==='politics'?[rows(row.doctrines),[...rows(row.governments),...rows(row.leadership),...rows(row.leaders),...rows(row.promises)]]
    :[[...rows(row.plans),...rows(row.theaters)], [...rows(row.clauses),...rows(row.settlements),...rows(row.agreements)]];
  const described=new Set([text(row.description),...groups.flat().map(item=>text(item.description))]);
  const notes=unique(rows(row.descriptions).filter(value=>text(value)&&!described.has(value))).map(paragraphs).join('');
  const content=notes+facts(row.metrics)+groups.map((list,i)=>list.length?`<section class="contested-account-group" aria-label="${e(c.parts[i])}"><h4>${e(c.parts[i])}</h4>${list.map(item=>list.length>3?`<details class="contested-account-entry" data-key="${e(key)}-account-${e(item.id||item.name||item.actorName)}"><summary>${e(item.name||item.title||item.label||item.actorName||'Recorded commitment')}${item.status?` · ${e(status(item.status))}`:''}</summary>${accountItem(item,`${key}-${i}`)}</details>`:accountItem(item,`${key}-${i}`)).join('')}</section>`:'').join('');
  return content?`<details class="contested-account" data-key="${e(key)}-account"><summary>Local account & terms</summary>${content}</details>`:'';
}
function elsewhere(s,p,domain) {
  const c=domains[domain],list=rows(p?.sites).filter(row=>siteId(row)!==s.selectedSite&&siteId(row)&&row.siteName);
  if(!list.length)return '';
  return `<details class="contested-elsewhere" data-key="${c.section}-elsewhere"><summary>Other known places · ${list.length}</summary><div class="contested-place-links">${list.map(row=>`<button type="button" class="small-button secondary" data-tab="${c.tab}" data-section="${c.section}" data-inspect-site="${e(siteId(row))}">${e(row.siteName)}</button>`).join('')}</div></details>`;
}

export function contestedPanel(s,view,domain) {
  const c=domains[domain],p=projection(view,domain);if(!c||!p)return '';
  const row=local(s,p),others=elsewhere(s,p,domain);if(!row&&!others)return '';
  const key=`${c.section}-${s.selectedSite}`;
  return `<section class="panel contested-panel" aria-label="${e(c.title)}">${row?`<div class="contested-heading"><h3>${e(row.siteName||'This known place')}</h3>${row.current!==true?'<span class="knowledge-dateline">Current report needed</span>':''}</div>${paragraphs(row.description)}${row.current===true?`${row.summary?`<p class="contested-summary">${e(row.summary)}</p>`:''}${work(row.jobs,key)}${choices(row.actions,key)}${impacts(row,key)}${observations(row,key)}${accounts(row,key,domain)}${history(rows(row.history).length?row.history:rows(p.history).filter(item=>item.siteId===s.selectedSite),key)}`:''}`:''}${others}</section>`;
}
export function contestedNotice(s,view,domain) {
  const row=local(s,projection(view,domain));if(!row)return '';
  if(row.current!==true)return 'A current report is needed before making changes here.';
  const jobs=rows(row.jobs).filter(waiting),urgent=impactRows(row).filter(item=>item.urgent===true);
  const messages=unique([...jobs.map(job=>`${job.name||job.title||'Waiting work'}: ${job.reason||status(job.status)}`),...urgent.map(item=>item.description||item.text||item.summary)]);
  if(!messages.length)return text(row.summary);
  return messages.slice(0,3).join('\n')+(messages.length>3?`\n${messages.length-3} other items need attention. Open this section to review them.`:'');
}
export function contestedSections(s,view,area) {
  const list=Object.entries(domains).filter(([,c])=>c.tab===area);
  return compactSections(list.map(([domain,c])=>({id:c.section,title:c.title,open:false,notice:contestedNotice(s,view,domain),html:contestedPanel(s,view,domain)})),'Current commitments & choices');
}
export function contestedRecordSections(s,view) {
  return compactSections(Object.entries(domains).map(([domain,c])=>{
    const list=rows(projection(view,domain)?.history);
    return {id:`chronicle-contested-${domain}`,title:c.title,count:list.length,html:list.length?`<section class="panel contested-panel"><p>Dated reports of earlier changes. Showing the latest ${Math.min(12,list.length)}.</p>${records(list)}</section>`:''};
  }),'Dated changes');
}
export function contestedNavigation(view) {
  const reachable=domain=>rows(projection(view,domain)?.sites).length>0;
  return {relations:reachable('politics'),operations:reachable('strategy')};
}
