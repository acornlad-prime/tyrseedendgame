import {pressureEscape as e, pressureRows as rows, pressureLocal as local, pressureNumber as n, pressureTime as time, pressureAction, pressureHistory, pressurePlaceLinks} from './earth-pressure-ui.js';
const model = view => view?.predatoryCampaign;
const currentCampaigns = (s,view) => rows(model(view)?.campaigns).filter(c=>c.sourceId===s.selectedSite||c.siteId===s.selectedSite);
const status = c => c.stageName || 'Current stage not received';
export function predatoryCampaignNotice(s,view) {
  const p=model(view);if(!p?.visible)return '';
  return currentCampaigns(s,view).map(c=>`${c.siteName} · ${status(c)}${c.reason?`: ${c.reason}`:''}`).join('\n');
}
function metrics(list, detail=false) {
  const values=rows(list);if(!values.length)return '';
  const primary=new Set(['consumed','alive','population','food']);
  const display=items=>`<dl class="earth-pressure-metrics">${items.map(m=>`<div><dt>${e(m.label)}${m.recorded?' · recorded':m.current?' · current report':''}</dt><dd>${n(m.value)}${Number.isFinite(m.value)&&m.unit?` ${e(m.unit)}`:''}${m.note?`<small>${e(m.note)}</small>`:''}</dd></div>`).join('')}</dl>`;
  if(detail)return display(values);
  const head=values.filter(m=>primary.has(m.id)),rest=values.filter(m=>!primary.has(m.id));
  return display(head)+(rest.length?`<details><summary>More about lives, custody and payments</summary>${display(rest)}</details>`:'');
}
function campaignCard(c) {
  return `<article class="earth-pressure-current" data-key="predatory-campaign-${e(c.id)}"><div class="eyebrow">${e(c.siteName)}${c.sourceName?` · supplied from ${e(c.sourceName)}`:''}</div><h3>${e(status(c))}</h3><p>${e(c.summary)}</p>${c.reason?`<p class="blocked-reason">${e(c.reason)}</p>`:''}<div class="earth-pressure-actions">${rows(c.actions).map(pressureAction).join('')}</div>${metrics(c.metrics)}${pressureHistory(c.history,'This campaign’s dated record')}</article>`;
}
export function predatoryCampaignPanel(s,view) {
  const p=model(view);if(!p?.visible)return '';
  const campaigns=currentCampaigns(s,view),targets=rows(p.targets).filter(t=>t.sourceId===s.selectedSite||t.id===s.selectedSite);
  const elsewhere=pressurePlaceLinks(rows(p.campaigns).filter(c=>!campaigns.includes(c)).map(c=>({...c,siteId:c.sourceId,siteName:c.sourceName})),s.selectedSite,{tab:'operations',section:'operations-predatory-campaigns',label:'Campaigns supplied from other known bodies'});
  if(!campaigns.length&&!targets.length&&!elsewhere)return '';
  return `<section id="predatory-campaign-local" class="panel living-earth-panel earth-pressure-panel" aria-label="Staged local campaigns"><div class="panel-head"><h2>One community, a sequence of choices</h2><span>${campaigns.length} campaigns · ${targets.length} reachable communities</span></div><p>Cut a real approach, commit a supplied assault, then decide what happens to the people who survive. Every stage needs its own order.</p>${campaigns.map(campaignCard).join('')}${targets.length?`<details data-key="predatory-new-targets-${e(s.selectedSite)}"><summary>Review a new local objective · ${targets.length}</summary>${targets.map(target=>{const connection=rows(target.connections).find(c=>c.id===target.begin?.payload?.connectionId);return `<article data-key="predatory-target-${e(target.id)}"><h3>${e(target.name)}</h3>${connection?`<p>First objective: cut the approach from ${e(connection.name)}. Your attack route remains a separate connection.</p>`:''}${pressureAction(target.begin)}</article>`;}).join('')}</details>`:''}${elsewhere}</section>`;
}
export function predatoryCampaignTerritoryPanel(s,view) {
  const p=model(view);if(!p?.visible)return '';
  const campaigns=local(p.campaigns,s.selectedSite),target=rows(p.targets).find(t=>t.id===s.selectedSite),communities=local(p.communities,s.selectedSite);
  if(!campaigns.length&&!target&&!communities.length)return '';
  return `<section class="panel living-earth-panel earth-pressure-panel" aria-label="Campaign and interior life here"><h2>What is at stake here</h2>${campaigns.map(c=>`<p><strong>${e(status(c))}</strong>${c.reason?`: ${e(c.reason)}`:''}</p>${metrics(c.metrics)}<button type="button" class="small-button secondary" data-tab="operations" data-section="operations-predatory-campaigns"${c.sourceId?` data-inspect-site="${e(c.sourceId)}"`:''}>Review the campaign’s next step</button>`).join('')}${target?`<p>A staged objective is available for review from a currently known support body.</p><button type="button" class="small-button secondary" data-tab="operations" data-section="operations-predatory-campaigns" data-inspect-site="${e(target.sourceId)}">Review the local objective</button>`:''}${communities.length?`<p>${communities.length} incorporated ${communities.length===1?'community has':'communities have'} a current local record.</p><button type="button" class="small-button secondary" data-tab="life" data-section="life-world-incorporation">Read their demands and ways out</button>`:''}</section>`;
}
function communityActions(actions) {
  const direct=rows(actions).filter(a=>!['evacuate','coordinate'].includes(a.id)),choices=rows(actions).filter(a=>['evacuate','coordinate'].includes(a.id));
  return direct.map(pressureAction).join('')+(choices.length?`<details><summary>Physical exits and agreed work · ${choices.length} reviewed choices</summary>${choices.map(pressureAction).join('')}</details>`:'');
}
export function predatoryCommunityPanel(s,view) {
  const p=model(view);if(!p?.visible)return '';
  const communities=local(p.communities,s.selectedSite),people=[...new Map(communities.flatMap(c=>rows(c.people)).map(person=>[person.id,person])).values()];
  const elsewhere=pressurePlaceLinks(p.communities,s.selectedSite,{tab:'life',section:'life-world-incorporation',label:'Communities in other known bodies'});
  if(!communities.length&&!elsewhere)return '';
  return `<section id="predatory-interior-life" class="panel living-earth-panel earth-pressure-panel" aria-label="The lives of incorporated communities"><div class="panel-head"><h2>The people who remain themselves</h2><span>${communities.length} local ${communities.length===1?'community':'communities'}</span></div><p>Living support changes where people live. Their identities, loyalties and right to leave still matter.</p>${communities.map(c=>`<details data-key="predatory-community-${e(c.id)}"><summary>${e(c.name)} · ${n(c.alive)} alive · ${e(c.status)}</summary><p>${e(c.identity)}</p><p>${e(c.loyalty)}</p><dl class="earth-pressure-metrics"><div><dt>Actual surviving residents</dt><dd>${n(c.alive)}${Number.isFinite(c.alive)?' people':''}</dd></div><div><dt>Control over their lives</dt><dd>${e(c.autonomy || 'Not received')}</dd></div></dl><p>${e(c.resistance)}</p>${rows(c.demands).length?`<h3>What they ask of you</h3><ul>${rows(c.demands).map(d=>`<li>${e(d)}</li>`).join('')}</ul>`:''}${communityActions(c.actions)}${pressureHistory(c.history,'Their dated community record')}${rows(c.attempts).length?`<details><summary>Attempts to leave · ${c.attempts.length}</summary>${rows(c.attempts).slice(-12).reverse().map(a=>`<p>${time(a.at)} · ${e(a.reason || (a.nativeId?'An independent civic owner funded a physical departure.':'No completed departure is recorded.'))}</p>`).join('')}</details>`:''}</details>`).join('')}${people.length?`<details data-key="predatory-existing-households-${e(s.selectedSite)}"><summary>Individual lives and family contact · ${people.length} households</summary><p>These are separately recorded households, not additional members of the community counts above.</p>${people.map(person=>`<article data-key="predatory-person-${e(person.id)}"><h3>${e(person.name)}${person.companion?` and ${e(person.companion)}`:''}</h3><p>${e(person.status)}${person.mode==='compelled'?' · compulsory custody':''}</p>${person.note?`<p>${e(person.note)}</p>`:''}${rows(person.actions).filter(a=>a.id!=='mind-transfer').map(pressureAction).join('')}${rows(person.actions).some(a=>a.id==='mind-transfer')?`<details><summary>Review a physical household move</summary>${rows(person.actions).filter(a=>a.id==='mind-transfer').map(pressureAction).join('')}</details>`:''}${pressureHistory(person.history,'This household’s dated history')}</article>`).join('')}</details>`:''}${elsewhere}</section>`;
}
/** Do not sum overlapping campaign outcomes into a second population ledger. */
export function predatoryCampaignRecordPanel(s,view) {
  const p=model(view),campaigns=rows(p?.campaigns);if(!p?.visible||!campaigns.length)return '';
  return `<section class="panel living-earth-panel earth-pressure-panel" aria-label="The human account of campaigns"><details data-key="predatory-human-record"><summary>The human cost of campaigns · ${campaigns.length} recorded</summary><p>Consumption and movement are recorded events. Living incorporated residents are part of the local population. These overlapping figures must not be added together.</p>${campaigns.map(c=>`<article data-key="predatory-account-${e(c.id)}"><h3>${e(c.siteName)}</h3>${Number.isFinite(c.startedAt)?`<p class="knowledge-dateline">Campaign record began ${time(c.startedAt)} into this life.</p>`:''}${metrics(c.metrics,true)}${!rows(c.metrics).length?'<p>Current local figures have not been received.</p>':''}${pressureHistory(c.history,'Recorded campaign changes')}</article>`).join('')}</details></section>`;
}
