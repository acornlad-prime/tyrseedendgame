import {arrivalPriority} from './campaign-priorities.js';
import { formatMass, formatMassRate } from './physical-scale.js';
import { actionPlanSummary } from './planning-ui.js';
import { fleetPanel } from './fleet-ui.js';
import { motherPanel } from './mother-ui.js';
import { HUNGER_MARINE_HABITATS } from './hunger-marine-content.js';
/** Planetary, stellar, and sibling controls populated by the simulation view. */
export function latePanel(state, view, helpers) {
  const { escape, num, icon, actionButton } = helpers;
  const late = view?.late;
  const act = Number(late?.act ?? view?.campaign?.act ?? state?.campaign?.act ?? 1);
  const text = value => value === null || value === undefined || value === '' ? '—' : escape(value);
  const quantity = (value, precision = 0) => typeof value === 'number' && Number.isFinite(value) ? num(value, precision) : '—';
  const row = (label, value) => `<div class="stat-line"><span>${escape(label)}</span><strong>${value}</strong></div>`;
  const reason = value => value ? `<p class="blocked-reason">${escape(value)}</p>` : '';
  const list = value => Array.isArray(value) ? value : [];
  const selected = state?.sites?.find(site => site.id === state.selectedSite);
  const government = view?.governance?.sites?.find(site => site.id === state.selectedSite);

  const sibling = view?.sibling;
  const deepSiblingHolding = list(sibling?.holdings).some(holding => HUNGER_MARINE_HABITATS.some(habitat => !habitat.sunlight && habitat.sites.includes(holding.siteId ?? holding)));
  const fusionWarning = sibling && !sibling.fused && list(sibling.holdings).length ? `<p data-key="sibling-fusion-upkeep">Joining brings another body’s upkeep with it. Check power: stored food cannot replace missing energy. ${deepSiblingHolding ? 'In the lightless deep, collectors and solar tissue produce no energy. ' : ''}Review the operating forecast before joining. Sleeping an organ costs local food and cuts upkeep. It stops producing and still needs preservation power.</p>` : '';
  const fusionForecast = sibling?.fusionPreview ? `<div data-key="sibling-fusion-forecast"><h3>Operating power after joining</h3>
    ${list(sibling.fusionPreview.rows).map(r => `<div class="stat-list"><p>${text(r.name)}</p>${row('Energy supply', `${quantity(r.before.supply, 2)} → ${quantity(r.after.supply, 2)}`)}${row('Anatomy upkeep', `${quantity(r.before.maintenance, 2)} → ${quantity(r.after.maintenance, 2)}`)}${row('After joining', r.after.deficit > 0 ? `${quantity(r.after.deficit, 2)} energy shortfall` : `${quantity(r.after.spare, 2)} energy after anatomy upkeep`)}${row('Fuel from local stock', formatMassRate(r.after.fuel))}</div>`).join('')}
    <p>Joined strategy: ${text(sibling.fusionPreview.policy || 'unchanged default')}. Remaining energy must still pay services and active work. ${text(sibling.fusionPreview.explanation)}</p></div>` : '';
  const siblingMarkup = act >= 3 && sibling ? `<div class="section-label">Another hunger</div>
    <section class="panel faction-card" data-key="sibling">
      <div class="faction-icon">${icon('cortex', 29)}</div>
      <div class="eyebrow">${sibling.fused ? 'A shared mind' : 'A mind beyond your authority'}</div>
      <h2>${text(sibling.name)}</h2>
      <p>${text(sibling.personality)}</p>
      ${sibling.perspective ? `<p>${text(sibling.name)} still favors ${text(sibling.perspective.preferredFeed === 'cultivate' ? 'cultivation' : 'decisive consumption')}. Shared loyalty: ${quantity(sibling.perspective.loyalty)}.</p>` : ''}
      <div class="stat-list">
        ${row('Relationship', quantity(sibling.relation))}
        ${row('Their biomass', formatMass(sibling.biomass))}
        ${row('Holdings', list(sibling.holdings).length ? sibling.holdings.map(site => text(site.name ?? site)).join(', ') : 'None')}
        ${row('Current project', text(sibling.projectLabel))}
      </div>
      ${fusionWarning}${fusionForecast}
      ${sibling.fused ? sibling.perspective?.proposal ? `<p>Bracken proposes changing the joined body's feeding policy to ${text(sibling.perspective.proposal)}.</p><div class="faction-actions">${actionButton('Accept the proposal', 'sibling-accept')}${actionButton('Keep your policy', 'sibling-decline', null, '', '', 'secondary')}</div>` : '' : `<div class="faction-actions">
        ${actionButton('Offer a gift', 'sibling-gift', null, sibling.giftReason)}
        ${actionButton('Propose a pact', 'sibling-pact', null, sibling.pactReason, '', 'secondary')}
        ${actionButton('Propose fusion', 'sibling-fuse', null, sibling.fuseReason, '', 'secondary')}
      </div>${reason(sibling.giftReason)}${reason(sibling.pactReason)}${reason(sibling.fuseReason)}`}
    </section>` : '';

  if (!late || act < 4) return siblingMarkup;

  const projectsMarkup = `<div class="section-label">Living infrastructure across the world</div>
    <p class="panel-description">Construction site: ${text(selected?.name ?? state?.selectedSite)}. Biomass is paid when work begins.</p>
    ${government?.landReason ? `<div class="site-authority-note">${text(government.landReason)}<div class="faction-actions" style="margin-top:10px"><button class="small-button secondary" data-tab="relations" data-inspect-site="${escape(state.selectedSite)}">Discuss land rights ${icon('arrow',13)}</button></div></div>` : ''}
    <div class="card-grid">${list(late.projects).map(project => {
      const blocked = project.complete ? 'Already established at this location.' : project.disabledReason;
      return `<article class="discovery-card" data-key="megaproject-${escape(project.id)}">
        <div class="discovery-top">${icon(project.complete ? 'check' : 'conduit', 25)}<span class="category">${project.complete ? 'COMPLETE' : 'PLANETARY ANATOMY'}</span></div>
        <h3>${text(project.name)}</h3>
        <p>${text(project.description)}</p>
        <div class="stat-list">
          ${row('Construction cost', `${formatMass(project.cost)}`)}
          ${row('Paid from', text(project.fundingSiteName ?? (project.cooperating ? null : selected?.name)))}
          ${row('Construction time', `${quantity(project.duration)} seconds`)}
        </div>
        ${project.cooperating ? `<p class="governance-note">Your contribution comes from ${text(project.fundingSiteName)}. ${text(government?.controllerName || 'The daughter')} supplies local energy and retains control of this anatomy and its benefits.</p>` : ''}
        <div class="organ-bottom">${actionButton(project.complete ? 'Complete' : 'Begin construction', 'megaproject', project.id, blocked, `data-site="${escape(state?.selectedSite ?? '')}"`, 'wide-button')}</div>
        ${actionPlanSummary(view,`megaproject:${project.id}`)}${project.complete ? '' : reason(blocked)}
      </article>`;
    }).join('')}</div>`;

  const ark = late.ark;
  const arrival = arrivalPriority({late});
  const mobility=view.mobility;
  const hold=mobility?.hold;
  const share=value=>hold?.capacity?Math.max(0,Math.min(100,(Number(value)||0)/hold.capacity*100)):0;
  const mobilityMarkup=mobility?`<section class="panel ark-manifest" data-key="ark-manifest" id="ark-manifest"><div class="cargo-heading"><div><div class="eyebrow">The finite body you carry</div><h2>The ark's manifest</h2></div><strong>${formatMass(hold?.used)} / ${formatMass(hold?.capacity)}</strong></div><p>Stored biomass, living formations and packed anatomy share the same hold. Packed organs take up room and stop working until transplanted.</p>
    <div class="cargo-meter" role="img" aria-label="${formatMass(hold?.used)} of ${formatMass(hold?.capacity)} capacity used"><i class="cargo-biomass" style="width:${share(hold?.biomass)}%"></i><i class="cargo-formation" style="width:${share(hold?.groups)}%"></i><i class="cargo-organ" style="width:${share(hold?.packed)}%"></i><i class="cargo-reserved" style="width:${share(hold?.reserved)}%"></i></div>
    <div class="cargo-key"><span><i style="background:#b6c894"></i>${formatMass(hold?.biomass)} stored biomass</span><span><i style="background:#8aada4"></i>${formatMass(hold?.groups)} formations and provision</span><span><i style="background:#b7a2c7"></i>${formatMass(hold?.packed)} packed organs</span><span><i style="background:#b59571"></i>${formatMass(hold?.reserved)} reserved for work</span><span>${formatMass(hold?.free)} free</span></div>
    <div class="stat-list">${row('Dormant anatomy upkeep',`${formatMassRate(mobility.dormantUpkeep)}`)}${row('Place under inspection',text(mobility.siteName))}</div>
    ${list(mobility.cargo).length?`<div class="manifest-grid">${mobility.cargo.map(cargo=>`<article class="manifest-item" data-key="cargo-${escape(cargo.id)}"><div class="manifest-item-header">${icon(cargo.organId,24)}<div><h3>${text(cargo.name)}</h3><div class="eyebrow">Packed anatomy · dormant</div></div></div><div class="stat-list">${row('Grown at',text(cargo.sourceName))}${row('Biomass in the organ',`${formatMass(cargo.capital)}`)}${row('Carried upkeep',`${formatMassRate(cargo.upkeep)}`)}${row('Transplanting fee',`${formatMass(cargo.unpackFee)}`)}${row('Paid from',text(cargo.feeSourceName))}${row('Transplanting time',`${quantity(cargo.unpackDuration)} seconds`)}</div>${actionButton('Transplant here','mobility-unpack',null,cargo.unpackReason,`data-cargo="${escape(cargo.id)}" data-site="${escape(mobility.siteId)}"`,'wide-button')}${reason(cargo.unpackReason)}</article>`).join('')}</div>`:'<p class="manifest-empty">No organs are packed. At the ark’s port, pack an installed organ to carry it elsewhere.</p>'}
    ${list(mobility.jobs).length?`<div class="section-label">Anatomy in transition</div><div class="manifest-grid">${mobility.jobs.map(job=>`<article class="manifest-item mobility-work" data-key="mobility-job-${escape(job.id)}"><div class="eyebrow">${text(job.siteName)}</div><h3>${text(job.name)}</h3><div class="mobility-progress"><span>${quantity(job.progress,1)} / ${quantity(job.duration)} seconds</span><span>${quantity(job.rate,2)} work/s</span></div><div class="progress-track"><i style="width:${Math.max(0,Math.min(100,(Number(job.progress)||0)/Math.max(1,Number(job.duration)||1)*100))}%"></i></div><div class="stat-list">${job.kind!=='strip'?row('Anatomy in the commitment',`${formatMass(job.capital)}`):''}${job.kind==='strip'?row('Feedstock processed',`${formatMass(job.processed)} / ${formatMass(job.stock)}`)+row('Biomass already recovered',formatMass(job.yielded)):''}${row('Committed fee',`${formatMass(job.fee)}`)}${row('Paid from',text(job.feeSourceName))}</div>${reason(job.reason)}<div class="faction-actions">${actionButton('Cancel work','mobility-cancel',job.id,job.cancelReason,'','secondary')}${job.abandonDescription?actionButton('Abandon committed material','mobility-abandon',job.id,job.abandonReason,'','secondary danger'):''}</div>${job.cancelDescription?`<p>${text(job.cancelDescription)}</p>`:''}${job.abandonDescription?`<p>${text(job.abandonDescription)}</p>`:''}${reason(job.cancelReason)}</article>`).join('')}</div>`:''}
    <details class="daughter-knowledge"><summary>Fold installed anatomy at ${text(mobility.siteName)}</summary><div class="manifest-grid">${list(mobility.packOptions).filter(option=>option.count>0).map(option=>`<article class="manifest-item" data-key="pack-${escape(option.id)}"><div class="manifest-item-header">${icon(option.organId,23)}<div><h3>${text(option.name)}</h3><div class="eyebrow">${quantity(option.count)} installed here</div></div></div><div class="stat-list">${row('Capital carried',`${formatMass(option.capital)}`)}${row('Packing fee',`${formatMass(option.fee)}`)}${row('Paid from',text(option.feeSourceName))}${row('Packing time',`${quantity(option.duration)} seconds`)}${row('Work requirements',`${quantity(option.energy)} energy · ${quantity(option.attention)} attention`)}</div>${actionButton('Pack one organ','mobility-pack',null,option.disabledReason,`data-organ="${escape(option.organId)}" data-site="${escape(mobility.siteId)}"`,'wide-button')}${reason(option.disabledReason)}</article>`).join('')||'<p class="manifest-empty">There is no installed anatomy to fold at this location.</p>'}</div></details>
  </section>${mobility.strip?`<section class="panel ark-manifest stripping-panel" data-key="stripping"><div class="eyebrow">A lasting change to ${text(mobility.siteName)}</div><h2>Strip the feeding ground</h2><p>Convert a finite portion of local feedstock into stored biomass. This leaves a permanent scar on the place; changing your feeding policy later does not restore it.</p><div class="stat-list">${row('Feedstock committed',`${formatMass(mobility.strip.stock)} of ${formatMass(mobility.strip.availableStock)} remaining`)}${row('Biomass recovered',`${formatMass(mobility.strip.yield)}`)}${row('Material fee',`${formatMass(mobility.strip.fee)}`)}${row('Paid from',text(mobility.strip.feeSourceName))}${row('Work',`${quantity(mobility.strip.duration)} seconds · ${quantity(mobility.strip.energy)} energy · ${quantity(mobility.strip.attention)} attention`)}${row('Regeneration after this work',`${quantity(mobility.strip.regenFactorAfter*100,1)}% of original`)}${row('Gathering capacity after this work',`${quantity(mobility.strip.capacityFactorAfter*100,1)}% of original`)}</div><div class="governance-note warning">Only uninhabited ground without civic industry can be stripped through this undertaking. Local authority and land-use consent are required.</div>${actionButton('Commit the stripping work','mobility-strip',null,mobility.strip.disabledReason,`data-site="${escape(mobility.siteId)}"`,'wide-button')}${reason(mobility.strip.disabledReason)}</section>`:''}`:'';
  const arkMarkup = ark ? fleetPanel(state,view,helpers)+`<div class="section-label">A body between worlds</div>
    <section class="panel faction-card" data-key="stellar-ark" id="stellar-ark">
      <div class="faction-icon">${icon('heart', 29)}</div>
      <h2>${ark.built ? 'The ark is alive' : 'A future beyond this world'}</h2>
      <div class="stat-list">
        ${row('Status', text(ark.status))}
        ${row('Construction site', text(ark.siteName))}
        ${row('Present location', text(ark.location))}
        ${row('Destination', text(ark.destination))}
        ${row('Biomass aboard', formatMass(ark.biomass))}
        ${row('Embarked formations and provision', formatMass(ark.groupCargo))}
        ${row('Shared hold used', `${formatMass(hold?.used??ark.usedCapacity)} / ${formatMass(hold?.capacity??ark.capacity)}`)}
        ${row('Passengers', quantity(ark.passengers))}
      </div>
      <div class="faction-actions">
        ${!ark.built ? actionButton('Mobilize the living ark', 'ark-mobilize', null, ark.mobilizeReason, `data-site="${escape(state.selectedSite)}"`) : ''}
        ${actionButton('Load biomass · up to 200 bm', 'ark-load', 'biomass', ark.loadReason || (!ark.built ? 'Complete an ark first.' : null))}
        ${actionButton(`Fill available cargo · ${formatMass(ark.loadAvailable)}`, 'ark-load', 'biomass', ark.loadReason || (!ark.built ? 'Complete an ark first.' : null), `data-amount="${escape(ark.loadAvailable)}"`, 'secondary')}
        ${actionButton(`Load above shore reserve · ${formatMass(ark.reserveLoadAvailable)}`, 'ark-load', 'biomass', ark.loadReason || (!ark.reserveLoadAvailable ? 'The shore reserve is protected.' : ''), `data-amount="${escape(ark.reserveLoadAvailable)}" data-reserve="${escape(ark.localReserve)}"`, 'secondary')}
        ${actionButton('Unload biomass · up to 200 bm', 'ark-unload', null, ark.unloadReason, '', 'secondary')}
        ${actionButton('Unload surplus · keep 500 kg aboard', 'ark-unload', null, ark.unloadReason || (ark.biomass<=500?'Keep the vessel’s 500-biomass reserve aboard.':''), `data-amount="${escape(ark.unloadAvailable)}" data-reserve="500"`, 'secondary')}
        ${actionButton(`Embark passengers · ${Number.isFinite(ark.passengerLoadAvailable) ? ark.passengerLoadAvailable.toLocaleString('en-US') : '—'} people`, 'ark-load', 'people', ark.passengerReason || (!ark.built ? 'Complete an ark first.' : null), '', 'secondary')}
        ${actionButton('Settle passengers · 150 bm', 'ark-settle', null, ark.settleReason || (!ark.built ? 'Complete an ark first.' : null), '', 'secondary')}
        ${ark.landingNeeded ? actionButton('Establish a landing · 200 bm', 'ark-found', null, ark.foundReason) : ''}
        ${ark.hostileShore ? `<button class="small-button" data-tab="operations" data-operation-site="${escape(ark.locationId)}" data-operation-kind="secure">Secure this shore ${icon('arrow',13)}</button>` : ''}
        ${ark.voyage ? actionButton('Return to departure port', 'cancel-voyage', null, ark.voyage.from === ark.voyage.to ? 'Already returning.' : '', '', 'secondary') : ''}
      </div>
      ${view.fleet?.selectedVesselId?['load','load-bulk','load-reserve','unload','unload-reserve','found'].map(kind=>actionPlanSummary(view,`fleet-${kind}:${view.fleet.selectedVesselId}`)).join(''):''}
      ${ark.built&&!ark.loadReason?`<p class="governance-note">Fill available cargo transfers up to ${formatMass(ark.loadAvailable)} from ${text(ark.location)}, leaving ${formatMass(Math.max(0,ark.localBiomass-ark.loadAvailable))} locally. This can empty the port’s reserve; use the 200-biomass load to keep more ashore.</p>`:''}
      ${arrival?`<div class="governance-note" data-key="arrival-blocker"><strong>${text(arrival.title)}</strong><p>${text(arrival.detail)}</p>${arrival.system==='mother'?'<button type="button" class="small-button secondary" data-tab="horizons" data-section="mother-negotiation">Review peaceful berth and compact terms</button>':''}</div>`:''}
      ${reason(ark.loadReason)}${reason(ark.unloadReason)}${reason(ark.passengerReason)}${reason(ark.arrivalReason)}${reason(ark.launchReason)}
      ${ark.landingNeeded ? reason(ark.foundReason) : ''}
      ${ark.hostileShore ? '<p class="blocked-reason">Your groups remain aboard. Commit an operation from this ark, carrying enough provision for the fight and another 200 biomass for the eventual root. The ark must stay to support its landing force.</p>' : ''}
    </section>${mobilityMarkup}
    <div class="card-grid">${list(late.destinations).map(destination => {
      const blocked = destination.disabledReason || ark.launchReason || (!ark.built ? 'Complete an ark first.' : null);
      return `<article class="discovery-card" data-key="voyage-${escape(destination.id)}">
        <div class="discovery-top">${icon('seed', 25)}<span class="category">A POSSIBLE DESTINATION</span></div>
        <h3>${text(destination.name)}</h3><p>${text(destination.description)}</p>${destination.hostile ? destination.serviceEntry ? '<p>Entry is not yet agreed. Request a scoped service landing before beginning a peaceful voyage.</p>' : '<p>A hostile shore. Your embarked force must secure it before you can spend 200 kg of cargo on a living root. Bring food for the fighting too.</p>' : ''}
        <div class="organ-bottom">${actionButton('Begin the voyage', 'voyage', destination.id, blocked, '', 'wide-button')}</div>${actionPlanSummary(view,`fleet-voyage:${view.fleet?.selectedVesselId}:${destination.id}`)}
        ${destination.serviceEntry?`<p>Ask your civic partner for a service landing at this port. Asking costs nothing. Permission covers the port, not its interior or ownership. Bring passage supplies and ${formatMass(200)} for the root.</p><button type="button" class="small-button secondary" data-action="agreement-request-entry" data-life-payload="${escape(JSON.stringify(destination.serviceEntry.payload))}"${destination.serviceEntry.ok?'':` disabled title="${escape(destination.serviceEntry.reason)}"`}>Request a scoped service landing</button>${reason(destination.serviceEntry.reason)}`:''}
        ${reason(blocked)}
      </article>`;
    }).join('')}</div>` : '';

  if (act < 5) return siblingMarkup + projectsMarkup + arkMarkup + settlementsPanel(state, view, helpers);

  const commissioning=late.commissioning;
  const observedPercent=(value,required)=>Math.max(0,Math.min(100,(Number(value)||0)/Math.max(1,Number(required)||1)*100));
  const requirementStatus=requirement=>{
    if(['home','maintenance','imports'].includes(requirement.id))return requirement.met?'Met':'Not met';
    if(requirement.unit==='fraction')return `${quantity(requirement.value*100)}% / ${quantity(requirement.required*100)}% required`;
    if (['biomass', 'biomass/s'].includes(requirement.unit)) {
      const format = requirement.unit === 'biomass/s' ? formatMassRate : formatMass;
      return `${format(requirement.value)}${Number.isFinite(requirement.required) ? ` / ${format(requirement.required)} required` : ''}`;
    }
    const precision=['cognition','nursery'].includes(requirement.id)?0:2;
    return Number.isFinite(requirement.value)?`${quantity(requirement.value,precision)}${Number.isFinite(requirement.required)?` / ${quantity(requirement.required,precision)} required`:''}${requirement.unit?` ${text(requirement.unit)}`:''}`:typeof requirement.value==='boolean'?requirement.value?'Present':'Absent':'';
  };
  const commissioningMarkup=commissioning?`<section class="panel commissioning-panel" data-key="commissioning" id="independent-home-proof"><div class="cargo-heading"><div><div class="eyebrow">A home that sustains itself</div><h2>${text(commissioning.siteName||'Choose your continuation')}</h2></div><span class="live-status">${icon(commissioning.qualified?'check':'heart',18)} ${commissioning.qualified?'SELF-SUSTAINING':commissioning.siteId?'UNDER OBSERVATION':'AWAITING A ROOT'}</span></div><p>To begin beyond Mother's reach, maintain the local requirements for at least ${quantity(commissioning.duration)} seconds and produce ${formatMass(commissioning.productionRequired)} net biomass here. Ordinary gifts and trade do not erase independence, but gifts do not count as production. Maintain viable local output and affordable, currently paid service contracts; unsupported subsidy dependence does not prove an independent home.</p>
    <div class="mobility-progress"><span>Uninterrupted operation</span><span>${quantity(commissioning.progress,1)} / ${quantity(commissioning.duration)} seconds</span></div><div class="progress-track"><i style="width:${observedPercent(commissioning.progress,commissioning.duration)}%"></i></div>
    <div class="mobility-progress"><span>Net biomass produced during observation</span><span>${formatMass(commissioning.produced)} / ${formatMass(commissioning.productionRequired)}</span></div><div class="progress-track"><i style="width:${observedPercent(commissioning.produced,commissioning.productionRequired)}%"></i></div>
    ${reason(commissioning.reason)}<ul class="commissioning-checks">${list(commissioning.requirements).map(requirement=>`<li class="${requirement.met?'met':''}"><span class="check-symbol" role="img" aria-label="${requirement.met?'Met':'Not met'}">${icon(requirement.met?'check':'close',13)}</span><div><strong>${text(requirement.label)}</strong>${requirementStatus(requirement)}</div></li>`).join('')}</ul>
    <div class="commissioning-rates"><div><span>Local gathering</span><strong>${formatMassRate(commissioning.rates?.gather)}</strong></div><div><span>Net local production</span><strong>${formatMassRate(commissioning.rates?.biomassRate)}</strong></div><div><span>Imported material</span><strong>${formatMassRate(commissioning.rates?.imports)}</strong></div><div><span>Local energy available</span><strong>${quantity(commissioning.rates?.energySupply,1)}</strong></div><div><span>Local energy demand</span><strong>${quantity(commissioning.rates?.energyDemand,1)}</strong></div><div><span>Anatomy maintenance</span><strong>${quantity(commissioning.rates?.maintenance,1)}</strong></div></div>
    ${commissioning.siteId?`<div class="faction-actions" style="margin-top:20px"><button class="small-button secondary" data-tab="map" data-inspect-site="${escape(commissioning.siteId)}">Inspect this continuation ${icon('arrow',13)}</button></div>`:''}</section>`:'';

  const mother = late.mother;
  const motherMarkup = mother ? `<div class="section-label">The voice beyond the dark</div>
    <section class="panel faction-card" data-key="mother">
      <div class="faction-icon">${icon('senses', 29)}</div>
      <h2>Mother</h2>
      <div class="stat-list">
        ${row('Encounter', text(mother.stage))}
        ${row('Relationship', typeof mother.relation === 'number' ? quantity(mother.relation) : text(mother.relation))}
        ${row('Demand', typeof mother.demand === 'number' ? `${formatMass(mother.demand)}` : text(mother.demand))}
        ${row('Arrival', typeof mother.arrivalIn === 'number' && Number.isFinite(mother.arrivalIn) ? `${quantity(mother.arrivalIn)} seconds` : text(mother.arrivalIn))}
        ${row('Current undertaking', text(mother.projectLabel))}
        ${mother.target ? row('Observed strength', mother.strength == null ? 'Not yet observed' : quantity(mother.strength,1)) + row('Committed provision', `${formatMass(mother.support)}`) : ''}
      </div>
      <div class="faction-actions">
        ${actionButton('Send 500 biomass', 'mother-pay', null, mother.payReason)}
        ${actionButton('Reject the demand', 'mother-oppose', null, mother.opposeReason, '', 'secondary')}
        <button class="small-button secondary" data-scroll-target="mother-negotiation">Review lineage terms</button>
        ${mother.targetId ? `<button class="small-button secondary" data-tab="operations" data-operation-site="${escape(mother.targetId)}" data-operation-kind="defend">Prepare a local defense ${icon('arrow',13)}</button>` : ''}
      </div>
      ${reason(mother.payReason)}${reason(mother.parleyReason)}
    </section>` : '';

  const inheritance = late.inheritance;
  const inheritanceGroup = (title, action, current, choices) => `<article class="panel faction-card">
    <div class="eyebrow">${escape(title)}</div>
    <div class="faction-actions" style="margin-top:14px" role="group" aria-label="${escape(title)}">
      ${choices.map(([id, label]) => actionButton(label, action, id, late.inheritanceReason, `aria-pressed="${current === id}"`, current === id ? '' : 'secondary')).join('')}
    </div>
  </article>`;
  const inheritanceMarkup = inheritance ? `<div class="section-label" id="inheritance-controls">What the next seed remembers</div>${reason(late.inheritanceReason)}
    <div class="card-grid">
      ${inheritanceGroup('First priority', 'inheritance-priority', inheritance.priority, [['cultivate', 'Cultivate'], ['consume', 'Consume'], ['explore', 'Explore']])}
      ${inheritanceGroup('Those already living there', 'inheritance-natives', inheritance.natives, [['partner', 'Partner'], ['rule', 'Rule'], ['avoid', 'Avoid']])}
      ${inheritanceGroup('Freedom of the new mind', 'inheritance-autonomy', inheritance.autonomy, [['free', 'Free'], ['bound', 'Bound']])}
    </div>` : '';

  const finales = list(late.finales);
  const finaleMarkup = finales.length ? `<div class="section-label">The inheritance you leave</div>
    <div class="card-grid">${finales.map(finale => `<article class="panel resolution-card" data-key="finale-${escape(finale.id)}">
      <h3>${text(finale.name)}</h3><p>${text(finale.description)}</p>
      ${actionPlanSummary(view,`finale:${finale.id}`)}${actionButton('Choose this future · 900 bm', 'finale', finale.id, finale.disabledReason, '', 'wide-button')}
      ${reason(finale.disabledReason)}
    </article>`).join('')}</div>` : '';

  return siblingMarkup + arkMarkup + settlementsPanel(state, view, helpers) + commissioningMarkup + motherMarkup + motherPanel(state,view,helpers) + inheritanceMarkup + finaleMarkup + (selected?.act === 5 ? '' : projectsMarkup);
}


/** Passenger origins and paid civic settlements never advance from being displayed. */
export function settlementsPanel(state, view, helpers) {
  const settlements = view?.settlements;
  if (!settlements || Number(view?.campaign?.act ?? state?.campaign?.act ?? 1) < 4) return '';
  const { escape, num, icon, actionButton } = helpers;
  const list = value => Array.isArray(value) ? value : [];
  const text = value => value === null || value === undefined || value === '' ? '—' : escape(value);
  const quantity = (value, precision = 0) => Number.isFinite(value) ? num(value, precision) : '—';
  const row = (label, value) => `<div class="stat-line"><span>${escape(label)}</span><strong>${value}</strong></div>`;
  const reason = value => value ? `<p class="blocked-reason">${escape(value)}</p>` : '';
  const percent = (value, total = 1) => Math.max(0, Math.min(100, (Number(value) || 0) / Math.max(1, Number(total) || 1) * 100));
  const statusLabel = value => ({building:'Taking shape',active:'In service',breached:'Agreement breached',cancelled:'Program cancelled',destroyed:'Body lost'}[value] || value);
  const consentLabel = value => value === 'voluntary' || value === true ? 'Voluntary passage recorded' : value === 'unknown' ? 'Unknown legacy consent' : value === false ? 'Consent unavailable' : 'No consent recorded';
  const cohorts = list(settlements.cohorts);
  const programs = list(settlements.programs);
  const options = list(settlements.options);
  const residents = list(settlements.residentSupport);
  return `<div class="section-label">People with a place of their own</div>
    <section class="panel passenger-ledger" data-key="passenger-ledger"><div class="cargo-heading"><div><div class="eyebrow">Passenger provenance</div><h2>Every arrival began somewhere</h2></div><span class="live-status">${quantity(cohorts.filter(cohort => cohort.location === 'ark').reduce((sum, cohort) => sum + cohort.count, 0))} ABOARD</span></div><p>Passengers keep their origin and civic authority through embarkation, arrival and settlement. Transporting people does not transfer their institution's property or make a collective agreement. Collective participation requires separate civic eligibility; an unavailable collective does not cancel recorded passage consent.</p>
      ${cohorts.length ? `<div class="cohort-grid">${cohorts.map(cohort => `<article class="cohort-card ${cohort.location === 'lost' ? 'lost' : ''}" data-key="cohort-${escape(cohort.id)}"><div class="governance-status"><span>${cohort.location === 'ark' ? 'Aboard the ark' : cohort.location === 'lost' ? 'Lost in transit' : 'Living ashore'}</span><span>${quantity(cohort.count)} people</span></div><h3>${text(cohort.originName)}</h3><div class="stat-list">${row('Civic authority', text(cohort.civicName))}${row('Passage consent', text(consentLabel(cohort.consent)))}${typeof cohort.willing === 'boolean' ? row('Collective participation', cohort.willing ? 'Civic eligibility confirmed' : 'Not currently eligible') : ''}${row('Present location', cohort.location === 'ark' ? 'The ark' : cohort.location === 'lost' ? 'Lives lost' : text(cohort.siteName))}</div>${cohort.location === 'site' && cohort.siteId ? `<button class="small-button secondary" data-tab="map" data-inspect-site="${escape(cohort.siteId)}">Inspect their home ${icon('arrow', 13)}</button>` : ''}</article>`).join('')}</div>` : '<p class="manifest-empty">No passenger cohorts have embarked. Use the ark at an inhabited port to request a consented passage.</p>'}
    </section>
    ${residents.length ? `<section class="panel" data-key="resident-support"><h2>Homes and supplies after landing</h2><p>The 150 kg landing fee pays for arrival, not housing or continuing supplies. Residents still need real habitat, local energy and material, even if a collective program ends.</p>${residents.map(r => `<article class="settlement-card" data-key="resident-support-${escape(r.siteId)}"><h3>${text(r.siteName)}</h3><div class="stat-list">${row('Residents / habitat places', `${quantity(r.population)} / ${quantity(r.habitatCapacity)}`)}${row('Without habitat', quantity(r.unhousedPopulation))}${row('Required local energy', quantity(r.serviceEnergy, 3))}${row('Material supplied / required', `${Number.isFinite(r.suppliedBiomass)?formatMassRate(r.suppliedBiomass):'—'} / ${Number.isFinite(r.serviceBiomass)?formatMassRate(r.serviceBiomass):'—'}`)}${row('Residents without full support', quantity(r.unsupportedPopulation))}</div>${reason(r.reason)}<p>A Civic canopy provides habitat; keep its body powered and stocked to sustain residents.</p><button class="small-button secondary" data-tab="map" data-inspect-site="${escape(r.siteId)}">Inspect housing and supplies ${icon('arrow',13)}</button></article>`).join('')}</section>` : ''}
    <div class="section-label" id="collective-settlements">A funded future together</div><p class="panel-description">A collective settlement moves eligible passengers ashore and reserves both contributions immediately. The program needs continuing local service and willing participants to prove it works.</p>
    <div class="settlement-grid">${options.map(option => `<article class="panel settlement-card" data-key="settlement-option-${escape(option.partnerId)}"><div class="eyebrow">A proposal with ${text(option.name)}</div><h3>Found a collective settlement</h3><div class="stat-list">${row('Destination', text(option.siteName))}${row('Passengers with recorded passage', quantity(option.passengers))}${row('Residents committed', quantity(option.population ?? settlements.requirements?.population))}${row('Your contribution', `${formatMass(option.playerCost)}`)}${Number.isFinite(option.setupCost) ? row('Included camp installation', `${formatMass(option.setupCost)} · nonrefundable`) : ''}${row('You pay from', text(option.fundingSourceName || 'The ark at this destination'))}${row('Their contribution', `${formatMass(option.partnerCost)} from ${text(option.name)}`)}${row('Construction', `${quantity(option.duration)} seconds`)}${row('Local work demand', `${quantity(option.energy)} energy · ${quantity(option.attention)} attention`)}${row('Ongoing local service', `${quantity(option.serviceEnergy)} energy · ${formatMassRate(option.serviceBiomass)}`)}${row('Required continuous service', `${quantity(option.qualificationDuration)} seconds`)}</div><div class="governance-note"><strong>Who controls this settlement?</strong> The civic institution keeps authority over its people and output. Control of your rooted anatomy stays unchanged.</div>${actionButton('Fund the settlement together', 'settlement-start', null, option.disabledReason, `data-site="${escape(option.siteId || '')}" data-partner="${escape(option.partnerId)}"`, 'wide-button')}${reason(option.disabledReason)}${option.pledge?`<p>Earmarked civic contribution: ${formatMass(option.pledge.held)} / ${formatMass(option.partnerCost)}. This money cannot be spent on other commitments.</p>${actionButton('Release civic pledge','civic-pledge-release',option.pledge.id,'','','secondary')}`:actionButton('Earmark their settlement share','settlement-pledge',null,option.pledgeReason,`data-site="${escape(option.siteId||'')}" data-partner="${escape(option.partnerId)}"`,'secondary')}</article>`).join('')}</div>
    ${programs.length ? `<div class="section-label">Collective settlements in the world</div><div class="settlement-grid">${programs.map(program => { const duration = program.qualificationDuration ?? settlements.requirements?.qualificationDuration ?? 120; const sustained = program.serviceSeconds ?? program.sustained; return `<article class="panel settlement-card ${escape(program.status)}" data-key="settlement-${escape(program.id)}"><div class="governance-status"><span>${text(program.partnerName)}</span><span class="state-label ${program.qualified ? 'qualified' : escape(program.status)}">${program.qualified ? 'LIVE PROOF EARNED' : text(statusLabel(program.status))}</span></div><h3>${text(program.siteName)}</h3><div class="stat-list">${row('Residents in this program', quantity(program.population))}${row('Civic participant', text(program.partnerName))}${row('Installed program capital', `${formatMass(program.capital)}`)}</div>
      <div class="contribution-ledger"><div><span>Your contribution</span><strong>${formatMass(program.playerContribution?.amount)}</strong><small>${formatMass(program.playerContribution?.refunded)} returned · ${formatMass(program.playerContribution?.lost)} lost</small></div><div><span>Their contribution · ${text(program.partnerName)}</span><strong>${formatMass(program.partnerContribution?.amount)}</strong><small>${formatMass(program.partnerContribution?.refunded)} returned · ${formatMass(program.partnerContribution?.lost)} lost</small></div></div>
      ${program.status === 'building' ? `<div class="mobility-progress"><span>Shared construction</span><span>${quantity(percent(program.progress), 1)}% · ${quantity(program.workRate, 2)} work/s</span></div><div class="progress-track" role="progressbar" aria-label="Shared settlement construction" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent(program.progress)}"><i style="width:${percent(program.progress)}%"></i></div><p class="founding-caption">${quantity(program.duration)} seconds of funded work. Residents are already ashore.</p>` : ''}
      <div class="proof-heading"><h4>Continuing service</h4><span class="live-status">${icon(program.qualified ? 'check' : 'nursery', 15)} ${program.qualified ? 'FUNCTIONING COLLECTIVE' : 'PROOF REQUIRED'}</span></div><div class="stat-list">${row('Local energy obligation', quantity(program.serviceEnergy))}${row('Actual / required biomass service', `${formatMassRate(program.serviceRate)} / ${formatMassRate(program.serviceBiomass)}`)}${row('Service shortfall', `${quantity(program.arrears, 1)} seconds`)}</div><div class="mobility-progress"><span>Uninterrupted service</span><span>${quantity(sustained, 1)} / ${quantity(duration)} seconds</span></div><div class="progress-track" role="progressbar" aria-label="Uninterrupted settlement service" aria-valuemin="0" aria-valuemax="${duration}" aria-valuenow="${Math.max(0, Math.min(duration, Number(sustained) || 0))}"><i style="width:${percent(sustained, duration)}%"></i></div>${reason(program.reason)}${program.breach ? `<div class="governance-note warning"><strong>Consent or service interrupted</strong>${text(program.breach)}</div>` : ''}
      <div class="faction-actions"><button class="small-button secondary" data-tab="map" data-inspect-site="${escape(program.siteId)}">Inspect the settlement ${icon('arrow', 13)}</button>${program.status === 'breached' ? actionButton('Repair the breach · 100 bm', 'settlement-compensate', program.id, program.compensateReason) : ''}${['building','active','breached'].includes(program.status) ? actionButton('End this program', 'settlement-cancel', program.id, program.cancelReason, '', 'secondary') : ''}</div>${program.status === 'breached' ? reason(program.compensateReason) : ''}${['building','active','breached'].includes(program.status) ? `<p class="founding-caption">${text(program.cancelDescription)}</p>${reason(program.cancelReason)}` : ''}
      ${list(program.history).length ? `<details class="daughter-knowledge"><summary>The participants' record</summary><ul class="governance-history">${program.history.slice(-4).map(entry => `<li>${text(typeof entry === 'string' ? entry : entry.text || entry.message)}</li>`).join('')}</ul></details>` : ''}</article>`; }).join('')}</div>` : ''}`;
}
