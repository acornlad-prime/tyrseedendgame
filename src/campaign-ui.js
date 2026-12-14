import {diplomacyAccessPreview} from './diplomacy-preview.js';
import {hungerIdentitySummary} from './hunger-narrative.js';
import {formatMass} from './physical-scale.js';
import { actionPlanSummary } from './planning-ui.js';
/** Supplemental campaign controls. All displayed assets come from the engine view. */
export function campaignPanel(state, view, helpers) {
  const campaign = view?.campaign;
  if (!campaign || Number(campaign.act) < 2) return '';
  const { escape, num, icon, actionButton } = helpers;
  const act = Number(campaign.act);
  const policies = campaign.policies || {};
  const governance = view.governance;
  const factions = Array.isArray(campaign.factions) ? campaign.factions : [];
  const daughters = Array.isArray(governance?.daughters) ? governance.daughters : Array.isArray(campaign.daughters) ? campaign.daughters : [];
  const delegateSites = Array.isArray(campaign.delegateSites) ? campaign.delegateSites : [];
  const text = value => value === null || value === undefined || value === '' ? '—' : escape(value);
  const quantity = (value, precision = 0) => typeof value === 'number' && Number.isFinite(value) ? num(value, precision) : '—';
  const row = (label, value) => `<div class="stat-line"><span>${escape(label)}</span><strong>${value}</strong></div>`;
  const reason = value => value ? `<p class="blocked-reason">${escape(value)}</p>` : '';
  const displayValue = value => typeof value === 'number' ? quantity(value, 1) : text(value);
  const statusLabel = value => ({entrusted:'Entrusted authority',delegated:'Entrusted authority',independent:'Independent',integrated:'Consensually integrated',recalled:'Authority returned',lost:'Holdings lost',active:'In force',building:'Taking shape',completed:'Concluded',breached:'Agreement breached',expired:'Expired',terminated:'Terminated'}[value] || String(value || 'Entrusted authority').replaceAll('_',' '));
  const seconds = value => Number.isFinite(value) ? value >= 60 ? `${num(value/60,1)} minutes` : `${num(value)} seconds` : '—';

  const policyGroup = (title, action, current, options) => `<article class="panel faction-card">
    <div class="eyebrow">${escape(title)}</div>
    <p>${action==='policy-feed'?'Cultivation: 80% gathering, triple regeneration. Consumption: 160% gathering, no regeneration. Mixed keeps normal rates.':action==='policy-authority'?'Establishing a root in negotiated territory costs 80 biomass after a separate 100-biomass access treaty. Tribute costs 180 and increases payments while eroding relations. Direct rule requires a successful supplied operation, a continuing local garrison and 2 service energy. Existing rights do not change automatically.':'New compacts under Commonwealth cap contributions at 0.20 biomass/s instead of 0.35. Existing agreements keep their negotiated terms. Trust recovers faster under Commonwealth.'}</p>
    <div class="faction-actions" style="margin-top:14px" role="group" aria-label="${escape(title)}">
      ${options.map(([id, label]) => actionButton(escape(label), action, id, null, `aria-pressed="${current === id}"`, current === id ? '' : 'secondary')).join('')}
    </div>
  </article>`;

  const policyMarkup = state.hungerSovereignty?`<section class="panel faction-card"><h3>Feeding and political arrangements</h3><p>${escape(hungerIdentitySummary(state)||'Choose how you feed and how other minds live alongside you. Funded changes take time and preserve existing obligations.')}</p><button class="small-button" data-tab="life">Open Political life</button></section>`:`<div class="section-label">The shape of your authority</div>
    <p class="panel-description">Choose how your body treats productive land, human authority, and its own minds.${campaign.path ? ` Current direction: ${escape(String(campaign.path).replace(/[_-]/g, ' '))}.` : ''}</p>
    <div class="card-grid">
      ${policyGroup('Land and appetite', 'policy-feed', policies.feed ?? policies.feeding, [['cultivate', 'Cultivate'], ['mixed', 'Mixed'], ['consume', 'Consume']])}
      ${policyGroup('Human authority', 'policy-authority', policies.authority, [['negotiated', 'Negotiated'], ['tribute', 'Tribute'], ['rule', 'Direct rule']])}
      ${policyGroup('Minds within you', 'policy-mind', policies.mind, [['central', 'Central mind'], ['commonwealth', 'Commonwealth']])}
    </div>`;

  const daughterMarkup = `<div class="section-label">The minds that grew beside you</div>
    <p class="panel-description">Each mind keeps her own places, knowledge and history. Independence changes who may give an order; cooperation needs an agreement both sides can sustain.</p>
    ${daughters.length ? `<div class="daughter-grid">${daughters.map(daughter => {
      const holdings=Array.isArray(daughter.holdings)?daughter.holdings: daughter.siteName?[{id:daughter.siteId,name:daughter.siteName}]:[];
      const knowledge=Array.isArray(daughter.knowledge)?daughter.knowledge:[];
      const history=Array.isArray(daughter.history)?daughter.history:[];
      const controls=daughter.controls!==false;
      return `<article class="panel daughter-card ${escape(daughter.status||'delegated')}" data-key="daughter-${escape(daughter.id)}">
      <div class="governance-status">${icon('cortex',25)}<span class="state-label ${escape(daughter.status||'')}">${escape(statusLabel(daughter.status))}</span></div><h3>${text(daughter.name)}</h3>
      <div class="eyebrow">${controls?'Places she governs':'Places in her history'}</div><div class="daughter-holdings">${holdings.map(holding=>`<button data-tab="map" data-inspect-site="${escape(holding.id)}" title="Inspect ${escape(holding.name)}">${escape(holding.name)}${controls&&Number.isFinite(holding.biomass)?` · ${quantity(holding.biomass,1)} bm`:''} ${icon('arrow',11)}</button>`).join('')||'<span class="blocked-reason">No surviving holdings</span>'}</div>
      <div class="stat-list">${row('Mandate',text(daughter.mandate))}${row('Trust',`${quantity(daughter.loyalty)} / 100`)}${controls?row('Her reserve',`${quantity(daughter.biomass,1)} biomass`):''}${row('Her current plan',text(daughter.projectLabel))}${row('Material contributed',`${quantity(daughter.contributed,1)} biomass`)}</div>
      ${controls?`<div class="governance-note ${daughter.grievance>35?'warning':''}"><strong>Unresolved grievances · ${quantity(daughter.grievance)} / 100</strong>${daughter.grievance>=65?'Sustained grievances can lead her to withdraw consent.':daughter.grievance>0?'Material concessions and keeping her people supplied can repair trust.':'She has no unresolved grievance.'}</div>`:''}
      ${controls&&daughter.secession>0?`<div class="governance-note warning"><strong>Her consent is under strain</strong>${seconds(daughter.secession)} of sustained grievance toward a three-minute independence claim.</div>`:''}
      ${knowledge.length?`<details class="daughter-knowledge"><summary>Knowledge she holds · ${knowledge.length} patterns</summary><div class="knowledge-tags">${knowledge.map(pattern=>{const id=typeof pattern==='string'?pattern:pattern.id;return `<span>${text(view.discoveries?.find(d=>d.id===id)?.name||(typeof pattern==='string'?pattern.replaceAll('_',' '):pattern.name))}</span>`;}).join('')}</div></details>`:''}
      ${controls?`<div class="faction-actions" role="group" aria-label="Mandate for ${escape(daughter.name)}">${[['cultivate','Cultivate'],['expand','Expand'],['shelter','Shelter']].map(([id,label])=>actionButton(label,`mandate-${id}`,daughter.id,daughter.mandateReasons?.[id],`aria-pressed="${daughter.mandate===id}"`,daughter.mandate===id?'':'secondary')).join('')}</div>${reason(daughter.mandateReasons?.[daughter.mandate])}
      <div class="faction-actions">${actionButton('Recognize independence','daughter-independence',daughter.id,daughter.independenceReason)}${actionButton('Negotiate a compact · 60 bm','daughter-compact',daughter.id,daughter.compactReason,'','secondary')}${actionButton('Send 60 biomass','daughter-gift',daughter.id,daughter.giftReason,'data-amount="60"','secondary')}${actionButton('Seek integration · 80 bm','recall',daughter.id,daughter.recallReason,'','secondary')}</div>
      ${[...new Set([daughter.independenceReason,daughter.compactReason,daughter.giftReason,daughter.recallReason].filter(Boolean))].map(reason).join('')}`:''}
      ${history.length?`<div class="eyebrow" style="margin-top:20px">Her remembered history</div><ul class="governance-history">${history.slice(-4).map(entry=>`<li>${text(typeof entry==='string'?entry:entry.text||entry.message)}</li>`).join('')}</ul>`:''}</article>`;
    }).join('')}</div>` : `<section class="panel"><div class="panel-head"><span class="panel-title">One mind, for now</span>${icon('cortex',20)}</div><p class="empty-state">No daughter mind has taken responsibility for a region.</p></section>`}
    ${delegateSites.length ? `<div class="section-label">Entrust a region</div><div class="card-grid">${delegateSites.map(location => `<article class="discovery-card" data-key="delegate-${escape(location.id)}">
      <div class="discovery-top">${icon('heart', 24)}<span class="category">A place for another mind</span></div>
      <h3>${text(location.name)}</h3>
      <p>180 local biomass · 90 seconds · 2 attention. Local organs, reserves and stationed groups become hers to direct.</p>
      <div class="organ-bottom">${actionButton('Create a daughter', 'delegate', null, location.reason, `data-site="${escape(location.id)}"`, 'wide-button')}</div>
      ${reason(location.reason)}
    </article>`).join('')}</div>` : ''}`;

  const factionMarkup = act >= 3 ? `<div class="section-label">Institutions of the living world</div>
    <p class="panel-description">A treaty leaves an institution in control of its territory and reserves. Cooperation commits support; it does not transfer ownership of its assets to you.</p>
    <div class="faction-grid">${factions.map(faction => {
      const awareness = typeof faction.awareness === 'boolean' ? faction.awareness ? 'Confirmed' : 'Unaware' : displayValue(faction.awareness);
      const access = diplomacyAccessPreview(state, faction.id, {homeId:view.homeId || view.planning?.homeId, reason:faction.treatyReason});
      const treaty = access?.status || (typeof faction.treaty === 'boolean' ? faction.treaty ? 'In force' : 'No agreement' : text(faction.treaty));
      return `<section class="panel faction-card" data-key="campaign-faction-${escape(faction.id)}">
        <div class="faction-icon">${icon('envoy', 29)}</div>
        <h2>${text(faction.name)}</h2>
        <p>${text(faction.description)}</p>
        <div class="stat-list">
          ${row('Relationship', displayValue(faction.relation))}
          ${row('Private stores',Number.isFinite(faction.biomass)?formatMass(faction.biomass):'Not shared')}
          ${row('Territories held', quantity(faction.territoryCount))}
          ${row('Awareness', awareness)}
          ${row('Your sites identified', quantity(faction.knownSites))}
          ${row('Capabilities understood', quantity(faction.knownCapabilities))}
          ${row('Current project', text(faction.projectLabel))}
          ${row('Access agreement', treaty)}
        </div>
        ${access ? `<section class="diplomacy-access-preview" aria-label="Negotiation terms"><p><strong>${escape(access.status)}.</strong>${access.treatySiteNames.length ? ` Treaty sites: ${access.treatySiteNames.map(escape).join(', ')}.` : ''}${access.limitedSiteNames.length ? ` Limited service sites: ${access.limitedSiteNames.map(escape).join(', ')}.` : ''}${access.pending ? ' Paid talks are underway; this is not a new permission yet.' : ''}</p>${access.repeatWarning ? `<p>${escape(access.repeatWarning)}</p>` : ''}${access.limitedSiteNames.length ? `<p class="governance-note">${escape(access.scope)}</p>` : ''}<p><strong>Before paying:</strong> ${formatMass(access.costKg)} from ${escape(access.payerName)}${Number.isFinite(access.availableKg) ? ` (${formatMass(access.availableKg)} available)` : ''} · ${access.duration} supplied seconds · ${access.attention} shared attention · ${access.energy} local construction energy.</p><p>${escape(access.roleRequirement)}</p><p>${escape(access.outcome)}</p>${!access.treaty && !access.limitedSiteNames.length ? `<p class="governance-note">${escape(access.scope)}</p>` : ''}<details><summary>Continuing obligations and refusal risk</summary><p>${escape(access.treatyTerms)}</p><p>${escape(access.risk)}</p></details></section>` : ''}
        <div class="faction-actions">
          ${actionButton('Fund access negotiations · 100 kg', 'treaty', faction.id, faction.treatyReason)}

          <button class="small-button secondary" data-tab="operations">Plan an operation ${icon('arrow',13)}</button>
        </div>
        <div class="eyebrow">One-time civic grants</div>
        <p>Paid from your primary body into their unrestricted reserves, available for construction or upkeep. Each delivery improves relations by at most 15 and has a 30-second cooldown. Grants do not increase recurring income.</p>
        <div class="faction-actions" role="group" aria-label="Civic grants for ${escape(faction.name)}">${(faction.giftQuotes||[{amount:60,reason:faction.giftReason}]).map(quote=>`<div>${actionButton(`Send ${quantity(quote.amount)} biomass`, 'diplomatic-gift', faction.id, quote.reason, `data-amount="${quote.amount}"`, 'secondary')}${Number.isFinite(quote.available)?`<p>Cost: ${quantity(quote.amount)} biomass from ${text(quote.sourceName)} · ${quantity(quote.available,2)} available · ${quote.affordable?'Affordable':'Not affordable'}</p>`:''}${reason(quote.reason)}</div>`).join('')}</div>
        ${actionPlanSummary(view,`treaty:${faction.id}`)}${reason(faction.treatyReason)}
      </section>`;
    }).join('')}</div>` : '';

  const selected=state.sites.find(site=>site.id===state.selectedSite);
  const localGovernment=governance?.sites?.find(site=>site.id===state.selectedSite);
  const partnerName=id=>daughters.find(d=>d.id===id)?.name||factions.find(f=>f.id===id)?.name||'A local partner';
  const agreementNames={'water-service':'Saint Orison water service','access':'Territorial access','daughter-compact':'Transit and contribution compact','land-permission':'Land-use consent','joint-project':'A jointly owned work'};
  const governanceMarkup=governance?`<div class="section-label">Promises with a place in the world</div>
    <section class="panel governance-context"><div><div class="eyebrow">The place under discussion</div><h2>${text(selected?.discovered||selected?.owned?selected.name:'Unfamiliar ground')}</h2><p>${text(localGovernment?.authorityReason||'Local authority, material ownership, and permission to change the land are separate commitments.')}</p></div><label class="eyebrow" for="governance-site">Choose a place<select id="governance-site" class="site-picker" aria-label="Agreement location">${!selected?.discovered&&!selected?.owned?'<option value="" disabled selected>Choose a known place</option>':''}${state.sites.filter(site=>site.discovered||site.owned).map(site=>`<option value="${escape(site.id)}" ${site.id===state.selectedSite?'selected':''}>${escape(site.name)}</option>`).join('')}</select></label></section>
    <p class="governance-note">Institutional reserves are organic provisions and material committed to these operations, not national wealth, population or equipment tonnage.</p><div class="governance-grid">${(governance.jointOptions||[]).map(project=>`<article class="panel governance-card" data-key="joint-option-${escape(project.id)}"><div class="eyebrow">A shared undertaking with ${text(partnerName(project.partnerId))}</div><h3>${text(project.name)}</h3><p>${text(project.description)}</p><div class="stat-list">${row('Your contribution',`${quantity(project.cost)} biomass`)}${row('Their contribution',`${quantity(project.partnerCost)} biomass`)}${row('Construction',seconds(project.duration))}${row('Continuing local energy',quantity(project.energy,1))}</div>${actionButton('Commit your share','joint-project',project.id,project.disabledReason,`data-site="${escape(project.siteId)}" data-partner="${escape(project.partnerId||'')}"`,'wide-button')}${reason(project.disabledReason)}${project.pledge?`<p>Earmarked: ${quantity(project.pledge.held,1)} / ${quantity(project.partnerCost)} biomass. This money cannot fund other plans.</p>${actionButton('Release their pledge','civic-pledge-release',project.pledge.id,'','','secondary')}`:actionButton('Earmark their contribution','joint-pledge',project.id,project.pledgeReason,`data-site="${escape(project.siteId)}" data-partner="${escape(project.partnerId||'')}"`,'secondary')}</article>`).join('')}</div>
    <div class="section-label">Permission to change the land</div><p class="panel-description">Compensation goes to the local authority. Permission admits new starts for ten minutes. Each paid, approved construction retains its named footprint through completion unless consent is breached or its scope changes; it does not transfer control of a daughter's reserves.</p><div class="card-grid">${(governance.permissions||[]).map(permission=>`<article class="panel governance-card" data-key="permission-${escape(permission.purpose)}"><div class="eyebrow">${text(partnerName(permission.partnerId))}</div><h3>${text(permission.name)}</h3><p>${permission.purpose==='consume'?'Conversion rights require the residents and their authority to accept the loss of the existing landscape.':permission.purpose==='ark'?'Agree the footprint of a living ark before committing its anatomy.':'Agree the footprint and purpose of a large permanent structure.'}</p><div class="organ-bottom"><span class="organ-cost">${quantity(permission.cost)} biomass</span>${actionButton('Seek consent','land-permission',null,permission.disabledReason,`data-site="${escape(permission.siteId)}" data-partner="${escape(permission.partnerId||'')}" data-purpose="${escape(permission.purpose)}"`)}</div>${reason(permission.disabledReason)}</article>`).join('')}</div>
    <div class="section-label">Your recorded agreements</div><div class="agreement-ledger">${(governance.agreements||[]).map(agreement=>{
      const terms=agreement.terms||{},progress=Math.max(0,Math.min(1,Number(agreement.progress)||0)),building=!!agreement.project&&!agreement.asset,active=agreement.status==='active';
      const obligations=[terms.energy?`${quantity(terms.energy,2)} local energy while service is due`:null,terms.paymentRate?`${quantity(terms.paymentRate,2)} biomass/s from their reserves at each serviced territory`:null,terms.contributionRate?`Voluntary exports capped at ${quantity(terms.contributionRate,2)} biomass/s per holding`:null].filter(Boolean);
      const benefitActive=active&&!building&&(agreement.arrears||0)<30;
      return `<article class="panel governance-card" data-key="agreement-${escape(agreement.id)}"><div class="governance-status"><span>${text(agreement.partnerName)}</span><span class="state-label ${escape(agreement.status)}">${building&&active?'Taking shape':escape(statusLabel(agreement.status))}</span></div><h3>${escape(agreementNames[agreement.kind]||'Recorded agreement')}</h3><p>${(agreement.siteNames||[]).map(text).join(' · ')||'No currently known location'}</p><div class="stat-list">${obligations.map(obligation=>row('Continuing obligation',text(obligation))).join('')}${row('Service shortfall',`${quantity(agreement.arrears,1)} seconds`)}${row('Duration',terms.duration?active?`${seconds(Math.max(0,terms.duration-agreement.elapsed))} remaining`:`${seconds(terms.duration)} agreed`:'Until terminated or breached')}${row('Breach compensation',`${quantity(terms.compensation)} biomass`)}</div>
      ${(agreement.contributions||[]).length?`<div class="eyebrow">Paid material, by owner</div><div class="stat-list">${agreement.contributions.map(contribution=>row(contribution.actorId==='player'?'Your share':agreement.partnerName,`${quantity(contribution.amount,1)} biomass${contribution.refunded?` · ${quantity(contribution.refunded,1)} returned`:''}`)).join('')}</div>`:''}
      ${building?`<div class="governance-timing"><span>Shared construction</span><span>${Math.floor(progress*100)}%</span></div><div class="progress-track"><i style="width:${progress*100}%"></i></div>`:''}
      <div class="agreement-benefits"><strong>${benefitActive?'Current benefit':building&&active?'Benefit after construction':'Benefit suspended'}</strong><br>${text(agreement.benefit)}</div>${agreement.breach?`<div class="governance-note ${agreement.status==='breached'?'warning':''}"><strong>${agreement.status==='breached'?'The broken term':'Record of conclusion'}</strong>${text(agreement.breach)}</div>`:''}
      ${agreement.unobservedLocations?'<p>Other recorded locations are not currently observed.</p>':''}
      ${agreement.kind==='access'?`<p>${terms.paymentRate?'You may permanently waive future biomass payments for this whole agreement, including locations not currently observed. Their treasury keeps the material; scoped access and your local energy service remain.':'Future biomass payments waived. Scoped access and local energy service remain.'}</p>`:''}
      <div class="faction-actions">${agreement.kind==='access'?actionButton('Waive future payments','agreement-waive-payment',agreement.id,agreement.waivePaymentReason,'','secondary'):''}${agreement.status==='breached'?actionButton(`Repair the breach · ${quantity(terms.compensation)} bm`,'agreement-compensate',agreement.id,agreement.compensateReason):''}${agreement.kind==='water-service'?actionButton('Move filtration to selected root · 100 bm','water-service-relocate',null,governance.waterRelocate?.disabledReason,`data-site="${escape(governance.waterRelocate?.siteId||'')}"`,'secondary'):''}${actionButton('End this agreement','agreement-terminate',agreement.id,agreement.terminateReason,'','secondary')}</div>${agreement.status==='breached'?reason(agreement.compensateReason):''}</article>`;
    }).join('')||'<section class="panel"><p class="empty-state">No binding agreements have been recorded. A negotiated treaty or a daughter compact begins the record.</p></section>'}</div>`:'';

  const city = campaign.city;
  const cityMarkup = act >= 3 && city ? `<div class="section-label">The city and your body</div>
    <section class="panel faction-card" data-key="campaign-city">
      <div class="faction-icon">${icon('nursery', 27)}</div>
      <h2>${escape({unresolved:'Leth awaits your answer',building:'A future taking shape',deferred:'Time to prepare',sheltered:'The city beneath your canopy',claiming:'Leth’s ground awaits its residents’ departure',claimed:'The empty city',evacuating:'Leth’s residents are leaving along funded routes',evacuated:'The people found another home',aided:'An independent city endures',consumed:'Where a city once stood'}[city.status]||city.status)}</h2>
      <div class="stat-list">
        ${row('Civic leader', text(city.leader))}
        ${row('Population', quantity(city.population))}
        ${row('Unmet obligations', quantity(city.arrears, 1))}
      </div>
    </section>` : '';

  const daughtersRelevant=daughters.length||state.discoveries.includes('delegation');
  const promisesRelevant=(governance?.agreements||[]).length||act>=3;
  return `${policyMarkup}${daughtersRelevant?daughterMarkup+descendantsPanel(state,view,helpers):`<details class="future-controls" data-key="future-daughters"><summary>Later possibilities: daughters and descendants</summary>${daughterMarkup}${descendantsPanel(state,view,helpers)}</details>`}${factionMarkup}${promisesRelevant?governanceMarkup:`<details class="future-controls" data-key="future-agreements"><summary>Later possibilities: territorial construction agreements</summary>${governanceMarkup}</details>`}${cityMarkup}`;
}


/** Materially founded minds and their observed local lives. Rendering is read-only. */
export function descendantsPanel(state, view, helpers) {
  const descendants = view?.descendants;
  if (!descendants || Number(view?.campaign?.act ?? state?.campaign?.act ?? 1) < 4) return '';
  const { escape, num, icon, actionButton } = helpers;
  const list = value => Array.isArray(value) ? value : [];
  const text = value => value === null || value === undefined || value === '' ? '—' : escape(value);
  const quantity = (value, precision = 0) => Number.isFinite(value) ? num(value, precision) : '—';
  const row = (label, value) => `<div class="stat-line"><span>${escape(label)}</span><strong>${value}</strong></div>`;
  const reason = value => value ? `<p class="blocked-reason">${escape(value)}</p>` : '';
  const percent = (value, total) => Math.max(0, Math.min(100, (Number(value) || 0) / Math.max(1, Number(total) || 1) * 100));
  const status = value => ({independent:'Independent mind',entrusted:'Entrusted authority',delegated:'Entrusted authority',lost:'Body lost',integrated:'Consensually integrated',recalled:'Authority returned'}[value] || String(value || 'Awaiting a body').replaceAll('_', ' '));
  const inheritance = value => `<div class="inheritance-snapshot"><span>Priority <strong>${text(value?.priority)}</strong></span><span>Native lives <strong>${text(value?.natives)}</strong></span><span>Her freedom <strong>${value?.autonomy === 'free' ? 'Independent from birth' : value?.autonomy === 'bound' ? 'Entrusted authority' : '—'}</strong></span></div>`;
  const meter = (label, value, total, unit) => `<div class="mobility-progress"><span>${escape(label)}</span><span>${quantity(value, 1)} / ${quantity(total)} ${escape(unit)}</span></div><div class="progress-track" role="progressbar" aria-label="${escape(label)}" aria-valuemin="0" aria-valuemax="${Number(total) || 1}" aria-valuenow="${Math.max(0, Math.min(Number(total) || 1, Number(value) || 0))}"><i style="width:${percent(value, total)}%"></i></div>`;
  const requirementValue = item => {
    if (typeof item.value === 'boolean') return item.met ? 'Met' : 'Not met';
    if (!Number.isFinite(item.value)) return item.met ? 'Met' : 'Not met';
    if (item.unit === 'fraction') return `${quantity(item.value * 100)}%${Number.isFinite(item.required) ? ` / ${quantity(item.required * 100)}% required` : ''}`;
    return `${quantity(item.value, 2)}${Number.isFinite(item.required) ? ` / ${quantity(item.required, 2)} required` : ''}${item.unit ? ` ${text(item.unit)}` : ''}`;
  };
  const create = descendants.create;
  const jobs = list(descendants.jobs);
  const records = list(descendants.records);
  return `<div class="section-label">A lineage of living bodies</div>
    <section class="panel lineage-summary" data-key="descendant-summary" id="descendant-founding"><div><div class="eyebrow">Brood Commonwealth · observed continuations</div><h2>${quantity(descendants.qualifiedCount)} / ${quantity(descendants.requiredCount)} independently viable descendants</h2><p>Each new mind needs her own funded body and a sustained local metabolism. Delegating an existing region alone does not prove a new descendant can live independently.</p></div><span class="state-label ${descendants.commonwealthQualified ? 'qualified' : ''}">${descendants.commonwealthQualified ? 'LIVE REQUIREMENTS MET' : 'BECOMING A COMMONWEALTH'}</span>${reason(descendants.reason)}</section>
    ${create ? `<section class="panel founding-panel" data-key="descendant-create"><div class="cargo-heading"><div><div class="eyebrow">The body under consideration</div><h2>Found a mind at ${text(create.siteName)}</h2></div><button class="small-button secondary" data-tab="map" data-inspect-site="${escape(create.siteId || '')}">Inspect this body ${icon('arrow', 13)}</button></div><label class="founding-location" for="descendant-site">Body to allocate<select id="descendant-site" class="site-picker">${state.sites.filter(site => site.owned).map(site => `<option value="${escape(site.id)}" ${site.id === create.siteId ? 'selected' : ''}>${text(site.name)}</option>`).join('')}</select></label><p>Choose an uninhabited, noncivic body you command, with a living heart and nursery. Keep another commanded heart alive. This work grows a new cortex before the local organs, reserves and stationed groups become hers.</p>
      <div class="founding-costs"><div><span>Grown cortex</span><strong>${quantity(create.capital)} <small>bm</small></strong></div><div><span>Founding work</span><strong>${quantity(create.fee)} <small>bm</small></strong></div><div><span>Her opening reserve</span><strong>${quantity(create.provision)} <small>bm</small></strong></div><div><span>Total from this body</span><strong>${quantity(create.cost)} <small>bm</small></strong></div></div>
      <div class="stat-list">${row('Material source', text(create.siteName))}${row('Construction', `${quantity(create.duration)} seconds`)}${row('Local work demand', `${quantity(create.energy)} energy · ${quantity(create.attention)} attention`)}</div>
      <div class="eyebrow">Instructions committed at the start</div>${inheritance(create.inheritance)}<p class="founding-caption">Her inherited priorities are fixed when this work begins. Later changes apply to future descendants.</p>
      <div class="governance-note"><strong>Her body and property</strong>Completion transfers this actual body, its remaining reserve and stationed groups. A free mind begins independent; an entrusted mind uses the ordinary compact for shared rights. Your other holdings stay yours to command.</div>
      <div class="faction-actions">${actionButton('Commit this body to a new mind', 'descendant-create', null, create.disabledReason, `data-site="${escape(create.siteId || '')}"`)}<button class="small-button secondary" data-tab="horizons" data-section="inheritance-controls" ${Number(view?.campaign?.act ?? state?.campaign?.act ?? 1) < 5 ? 'disabled title="Future inheritance becomes available in Act V."' : ''}>Choose future inheritance ${icon('arrow', 13)}</button></div>${reason(create.disabledReason)}</section>` : ''}
    ${jobs.length ? `<div class="section-label">New minds taking shape</div><div class="descendant-grid">${jobs.map(job => `<article class="panel descendant-card founding-work" data-key="descendant-job-${escape(job.id)}"><div class="eyebrow">${text(job.siteName)} · funded founding</div><h3>A mind waits for her body</h3>${meter('Founding work', job.progress, job.duration, 'seconds')}<div class="stat-list">${row('Actual work rate', `${quantity(job.rate, 2)} work/s`)}${row('Reserved cortex', `${quantity(job.capital)} biomass`)}${row('Reserved founding fee', `${quantity(job.fee)} biomass`)}${row('Her reserved provision', `${quantity(job.provision)} biomass`)}</div>${inheritance(job.inheritance)}${reason(job.reason)}<div class="faction-actions">${actionButton('Cancel founding', 'descendant-cancel', job.id, job.cancelReason, '', 'secondary')}${job.abandonDescription ? actionButton('Abandon this commitment', 'descendant-abandon', job.id, job.abandonReason, '', 'secondary danger') : ''}</div><p class="founding-caption">${text(job.cancelDescription)}</p>${job.abandonDescription ? `<p class="founding-caption">${text(job.abandonDescription)}</p>` : ''}${reason(job.cancelReason)}</article>`).join('')}</div>` : ''}
    ${records.length ? `<div class="section-label">The bodies your descendants inherited</div><div class="descendant-grid">${records.map(record => { const proof = record.proof || {}; return `<article class="panel descendant-card ${escape(record.status || '')}" data-key="descendant-${escape(record.id)}"><div class="governance-status"><span>${icon('seed', 22)} Material descendant</span><span class="state-label ${proof.qualified ? 'qualified' : ''}">${escape(status(record.status))}</span></div><h3>${text(record.name)}</h3><p>Founded by ${text(record.parentName)} at ${text(record.siteName)}.</p><div class="daughter-holdings">${list(record.holdings).map(holding => `<button data-tab="map" data-inspect-site="${escape(holding.id)}">${text(holding.name)}${Number.isFinite(holding.biomass) ? ` · ${quantity(holding.biomass, 1)} bm` : ''} ${icon('arrow', 11)}</button>`).join('') || '<span class="blocked-reason">No surviving holdings</span>'}</div><div class="stat-list">${row('Paid founding cortex', `${quantity(record.capital)} biomass`)}${row('Opening provision given to her', `${quantity(record.provision)} biomass`)}${row('Body capital at founding', `${quantity(record.bodyCapital)} biomass`)}</div><div class="eyebrow">Her inherited instructions</div>${inheritance(record.inheritance)}${record.ancestry ? `<details class="daughter-knowledge"><summary>The history she received at birth</summary><p>${text(record.ancestry)}</p></details>` : ''}
      <div class="proof-heading"><h4>Her observed local life</h4><span class="live-status">${icon(proof.qualified ? 'check' : 'heart', 15)} ${proof.qualified ? 'SELF-SUSTAINING' : 'NOT YET PROVEN'}</span></div>${proof.siteName ? `<p class="founding-caption">Observed at ${text(proof.siteName)}. Moving the proof to another holding starts a fresh observation.</p>` : ''}${meter('Uninterrupted local operation', proof.progress, proof.duration, 'seconds')}${meter('Net biomass produced', proof.produced, proof.productionRequired, 'biomass')}<div class="stat-list">${row('Net local production', `${quantity(proof.rates?.biomassRate, 2)} bm/s`)}${row('Imported material', `${quantity(proof.rates?.imports, 2)} bm/s`)}</div>${reason(proof.reason)}<details class="daughter-knowledge"><summary>Requirements for an independent life</summary><ul class="commissioning-checks">${list(proof.requirements).map(item => `<li class="${item.met ? 'met' : ''}"><span class="check-symbol" aria-label="${item.met ? 'Met' : 'Not met'}">${icon(item.met ? 'check' : 'close', 13)}</span><div><strong>${text(item.label)}</strong>${requirementValue(item)}</div></li>`).join('')}</ul></details><p class="founding-caption">Only completed simulation steps count. Imports or a failed requirement interrupt this proof; ownership and consent still apply after it is earned.</p></article>`; }).join('')}</div>` : ''}`;
}
