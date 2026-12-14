import { restoreRevelation } from './revelation.js';
import { ORGANS, SITES, DISCOVERIES } from './content.js';
import { LATE_ORGANS, LATE_DISCOVERIES } from './late-content.js';
import { BLOCS, WORLD_SITES, STAR_SYSTEMS } from './world-content.js';
import { CAMPAIGN_EVENT_CHOICES, CAMPAIGN_PATTERNS, createCampaign } from './campaign.js';
import { DAUGHTER_PATTERNS } from './governance.js';

/** Restore campaign data without accepting authored definitions from the save. */
export function restoreCampaign(raw, s, validators) {
  const { numeric, boolean, string, fail } = validators;
  const campaign = createCampaign();
  const siteIds = new Set([...SITES, ...WORLD_SITES, ...STAR_SYSTEMS].map(site => site.id));
  const organIds = new Set([...ORGANS, ...LATE_ORGANS].map(organ => organ.id));
  const factionIds = new Set(BLOCS.map(bloc => bloc.id));
  const eventIds = new Set(Object.keys(CAMPAIGN_EVENT_CHOICES));

  function shape(value, required, optional = []) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) fail();
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) fail();
    const permitted = new Set([...required, ...optional]);
    if (Object.keys(value).some(key => !permitted.has(key)) || required.some(key => !Object.hasOwn(value, key))) fail();
    return value;
  }
  function integer(value, min = 0, max = 1e12) {
    const result = numeric(value, min, max);
    if (!Number.isSafeInteger(result)) fail();
    return result;
  }
  function choice(value, choices) {
    if (!choices.includes(value)) fail();
    return value;
  }
  function identity(value, allowed) {
    if (typeof value !== 'string' || !allowed.has(value)) fail();
    return value;
  }
  function identities(value, allowed) {
    if (!Array.isArray(value) || value.length > allowed.size || new Set(value).size !== value.length) fail();
    return value.map(id => identity(id, allowed));
  }
  function progress(project, keys) {
    shape(project, keys);
    const duration = numeric(project.duration, 0.25, 10000);
    return { cost: numeric(project.cost, 1, 1e6), duration, progress: numeric(project.progress, 0, duration) };
  }

  shape(raw, Object.keys(campaign).filter(k=>k!=='revelation'),['revelation']);
  if(!validators.legacyRevelation&&!Object.hasOwn(raw,'revelation'))fail();
  campaign.act = integer(raw.act, 1, 5);
  campaign.path = choice(raw.path, [null, 'partnership', 'dominion', 'exodus']);
  campaign.enteredAt = numeric(raw.enteredAt, 0, s.elapsed);
  campaign.publicCause = string(raw.publicCause, 500);
  shape(raw.policies, ['feed', 'authority', 'mind']);
  campaign.policies = {
    feed: choice(raw.policies.feed, ['cultivate', 'mixed', 'consume']),
    authority: choice(raw.policies.authority, ['negotiated', 'tribute', 'rule']),
    mind: choice(raw.policies.mind, ['central', 'commonwealth']),
  };
  campaign.eventsSeen = identities(raw.eventsSeen, eventIds);

  const city = shape(raw.city, ['status', 'leader', 'population', 'arrears', 'serviceSeconds'], ['retryAt','regionalServiceTier']);
  campaign.city = {
    status: choice(city.status, ['unresolved', 'building', 'deferred', 'sheltered', 'claimed', 'claiming', 'evacuating', 'evacuated', 'aided', 'consumed', 'refused']),
    leader: string(city.leader, 150),
    population: integer(city.population),
    arrears: numeric(city.arrears),
    serviceSeconds: numeric(city.serviceSeconds),
  };
  if(Object.hasOwn(city,'regionalServiceTier'))campaign.city.regionalServiceTier=integer(city.regionalServiceTier,1,448);
  if (Object.hasOwn(city, 'retryAt')) campaign.city.retryAt = numeric(city.retryAt);
  else if (city.status === 'deferred') fail();

  shape(raw.factions, [...factionIds]);
  const factionProjectIds = new Set();
  for (const id of factionIds) {
    const faction = shape(raw.factions[id], Object.keys(campaign.factions[id]));
    let project = null;
    if (faction.project !== null) {
      const saved = faction.project;
      const work = progress(saved, ['id', 'kind', 'name', 'siteId', 'cost', 'progress', 'duration']);
      const projectId = string(saved.id, 80);
      if (!/^f[1-9]\d*$/.test(projectId) || factionProjectIds.has(projectId)) fail();
      factionProjectIds.add(projectId);
      project = {
        id: projectId,
        kind: choice(saved.kind, ['investigate', 'industry']),
        name: string(saved.name, 150),
        siteId: identity(saved.siteId, siteIds),
        cost: work.cost,
        progress: work.progress,
        duration: work.duration,
      };
    }
    campaign.factions[id] = {
      biomass: numeric(faction.biomass),
      relation: numeric(faction.relation, -100, 100),
      treaty: boolean(faction.treaty),
      awareness: boolean(faction.awareness),
      knownSites: identities(faction.knownSites, siteIds),
      knownCapabilities: identities(faction.knownCapabilities, organIds),
      project,
      cooldown: numeric(faction.cooldown, 0, 10000),
      giftCooldown: numeric(faction.giftCooldown, 0, 30),
      completed: integer(faction.completed),
      spent: numeric(faction.spent),
      earned: numeric(faction.earned),
      lost: numeric(faction.lost),
    };
  }

  if (!Array.isArray(raw.daughters) || raw.daughters.length > 512) fail();
  const daughterIds = new Set();
  const daughterSites = new Set();
  const discoveries = new Set([...DISCOVERIES, ...LATE_DISCOVERIES, ...CAMPAIGN_PATTERNS, ...DAUGHTER_PATTERNS].map(x=>x.id));
  const legacy = !!validators.legacyDaughters;
  campaign.daughters = raw.daughters.map(saved => {
    const oldKeys = ['id', 'name', 'siteId', 'mandate', 'loyalty', 'contributed', 'project', 'decisions'];
    const extraKeys = ['status','holdings','discoveries','grievance','secession','earned','spent','lost','history'];
    // Older saves may contain only the old fields. Already upgraded fixtures can
    // retain their validated fields; no legacy path grants material or knowledge.
    const upgrade = legacy && !Object.hasOwn(saved,'status');
    shape(saved, upgrade ? oldKeys : [...oldKeys,...extraKeys]);
    const id = string(saved.id, 80);
    const siteId = identity(saved.siteId, siteIds);
    const status = upgrade ? 'entrusted' : choice(saved.status,['entrusted','independent','integrated','lost']);
    const controls = ['entrusted','independent'].includes(status);
    const holdings = upgrade ? [siteId] : identities(saved.holdings,siteIds);
    if (!/^daughter-[A-Za-z0-9_-]+$/.test(id) || daughterIds.has(id) || controls && (!holdings.length || holdings.some(siteId=>daughterSites.has(siteId)||!s.sites.some(site=>site.id===siteId&&site.owned)))) fail();
    if (!legacy && controls && !s.sites.some(site => holdings.includes(site.id) && site.owned && (site.core || site.organs.heart || site.organs.stellar_heart))) fail();
    daughterIds.add(id);
    if(controls)for(const holding of holdings)daughterSites.add(holding);
    let project = null;
    if (saved.project !== null) {
      if(!controls)fail();
      const work = progress(saved.project, upgrade ? ['target','cost','duration','progress'] : ['kind','target','siteId','cost','duration','progress']);
      const kind = upgrade ? 'build' : choice(saved.project.kind,['build','research','expand']);
      const target = kind==='build'?identity(saved.project.target,organIds):kind==='expand'?identity(saved.project.target,siteIds):identity(saved.project.target,new Set(DAUGHTER_PATTERNS.map(x=>x.id)));
      const sourceId = upgrade ? siteId : identity(saved.project.siteId,new Set(holdings));
      if(kind==='expand'&&(work.cost!==200||work.duration!==100||!s.sites.find(x=>x.id===sourceId).neighbors.includes(target)))fail();
      if(kind==='research'){const def=DAUGHTER_PATTERNS.find(x=>x.id===target);if(work.cost!==def.cost||work.duration!==def.duration)fail();}
      project = { kind,target,siteId:sourceId,cost:work.cost,duration:work.duration,progress:work.progress };
    }
    const history = upgrade ? [{time:s.elapsed,text:'An existing daughter and her paid commitments are preserved under explicit autonomy terms.'}] : saved.history;
    if(!Array.isArray(history)||history.length>40)fail();
    const personalKnowledge = upgrade ? [...s.discoveries] : identities(saved.discoveries,discoveries);
    if(project?.kind==='research'&&personalKnowledge.includes(project.target))fail();
    return {
      id,
      name: string(saved.name, 80),
      siteId, status, holdings,
      mandate: choice(saved.mandate, ['cultivate', 'expand', 'shelter']),
      loyalty: numeric(saved.loyalty, 0, 100),
      contributed: numeric(saved.contributed),
      project,
      decisions: integer(saved.decisions),
      discoveries:personalKnowledge,grievance:upgrade?0:numeric(saved.grievance,0,100),secession:upgrade?0:numeric(saved.secession,0,180),earned:upgrade?0:numeric(saved.earned),spent:upgrade?0:numeric(saved.spent),lost:upgrade?0:numeric(saved.lost),
      history:history.map(entry=>{shape(entry,['time','text']);return{time:numeric(entry.time,0,s.elapsed),text:string(entry.text,1000)};}),
    };
  });
  campaign.revelation=restoreRevelation(raw.revelation,{...s,campaign},!!validators.legacyRevelation,!!validators.legacyRevelationEffects);
  return campaign;
}
