import {devouringCampaignProof} from './devouring-campaign.js';
import {planetaryProgressionView} from './planetary-progression.js';
import {hungerPlanetaryOutcome} from './hunger-outcomes.js';
import {harvestSourceTotals} from './harvest-provenance.js';
import {hungerSwarmQualification} from './hunger-swarm.js';
import { commissioningView } from './continuation.js';
import { collectiveSettlement } from './settlement.js';
import { descendantsQualification } from './descendants.js';
import { dominionQualification } from './dominion.js';
import { territorialAccess, agreementAccess, daughterAt } from './governance.js';

export const RECIPROCAL_NETWORK = Object.freeze({ sites: 2, population: 100000, capital: 320, duration: 120 });
const at = (s,id) => s.sites.find(x => x.id === id);
const liveHome = (s,forecast) => s.sites.filter(t => t.act === 5).map(t => commissioningView(s,t,forecast)).filter(p => p.qualified);
const finite = (x,min=0,max=1e12) => typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max;

export function createConfigurations() { return { version: 2, serviceProofs: {}, fleetCursor: 0, hostDeliveries: [] }; }

// Evidence belongs to actual paid infrastructure and continuing rights, never a policy label.
export function reciprocalProjects(s, forecast = {}) {
  const result = [];
  const eligible = (site,partner) => !!site?.owned && site.population > 0 && site.health >= .9 && site.administration !== 'rule'
    && !!s.campaign.factions[partner] && !!territorialAccess(s,site)
    && s.campaign.factions[partner].relation >= 20 && (forecast.siteRates?.[site.id]?.service || 0) >= .999
    && !(s.forces?.occupations || []).some(o => o.siteId === site.id && o.actorId === 'player');
  for (const a of s.governance?.agreements || []) {
    const site = at(s,a.asset?.siteId), partner = a.participants?.find(id => id !== 'player');
    if (a.kind !== 'joint-project' || a.status !== 'active' || !a.asset || a.asset.lost || a.arrears > 0 || !eligible(site,partner)) continue;
    const player = a.contributions.filter(c => c.actorId === 'player').reduce((n,c)=>n+c.amount-c.refunded,0);
    const other = a.contributions.filter(c => c.actorId === partner).reduce((n,c)=>n+c.amount-c.refunded,0);
    if (player > 0 && other > 0) result.push({ id:`agreement:${a.id}`, siteId:site.id, partnerId:partner, kind:a.asset.kind, capital:Math.min(a.asset.capital,player+other), refuge:false });
  }
  for (const p of s.institutions?.projects || []) {
    const site = at(s,p.siteId);
    if (!p.joint || p.status !== 'active' || p.arrears > 0 || !eligible(site,p.actorId) || !(p.paid.player > 0) || !(p.paid.institution > 0)) continue;
    if (!['protected_refuge','orbital_guard','civic_utilities','independent_habitat','ecology_restoration'].includes(p.kind)) continue;
    result.push({id:`institution:${p.id}`,siteId:site.id,partnerId:p.actorId,kind:p.kind,capital:p.paid.player+p.paid.institution,refuge:['protected_refuge','orbital_guard','independent_habitat'].includes(p.kind)});
  }
  return result;
}
function reciprocalQualification(s,forecast,api = {}) {
  const all = reciprocalProjects(s,forecast), projects = all.filter(p => (s.configurations?.serviceProofs[p.id] || 0) >= RECIPROCAL_NETWORK.duration);
  const regional=(api.regionalDevelopmentView?.(s,forecast)?.reciprocalProjects || []).filter(p=>p.qualified&&p.paid.player>0&&p.paid.institution>0&&(forecast.siteRates?.[p.siteId]?.service||0)>=.999).map(p=>({id:`regional:${p.id}`,siteId:p.siteId,siteIds:p.path,partnerId:p.partnerId,kind:p.kind,capital:p.paid.player+p.paid.institution,refuge:false,serviceSeconds:p.serviceSeconds}));
  const hybrids=(s.federation?.records || []).filter(r=>{
    const site=at(s,r.siteId),daughter=daughterAt(s,r.siteId);
    return r.kind==='hybrid'&&r.status==='active'&&r.arrears===0&&r.uptime>=RECIPROCAL_NETWORK.duration
      &&r.consents.player&&r.consents.daughter&&r.consents.civic&&daughter?.id===r.daughterId&&daughter.loyalty>=60&&daughter.grievance<=35
      &&site?.owned&&site.owner===r.civicId&&site.population>0&&site.health>=.9&&site.administration!=='rule'
      &&territorialAccess(s,site)&&s.campaign.factions[r.civicId]?.relation>=20&&(forecast.siteRates?.[site.id]?.service || 0)>=.999
      &&['player',r.daughterId,r.civicId].every(actor=>r.contributions.some(c=>c.actorId===actor&&c.consumed>0));
  }).map(r=>({id:`federation:${r.id}`,siteId:r.siteId,partnerId:r.civicId,daughterId:r.daughterId,kind:'hybrid-grid',capital:Math.min(r.capital,r.contributions.reduce((n,c)=>n+c.consumed,0)),refuge:false,serviceSeconds:r.uptime}));
  projects.push(...regional,...hybrids);
  const sites = [...new Set(projects.flatMap(p=>p.siteIds || [p.siteId]))].filter(id=>at(s,id)?.population>0), population = sites.reduce((n,id)=>n+at(s,id).population,0), capital = projects.reduce((n,p)=>n+p.capital,0);
  const qualified = sites.length >= RECIPROCAL_NETWORK.sites && population >= RECIPROCAL_NETWORK.population && capital >= RECIPROCAL_NETWORK.capital;
  return { qualified, sites, population, capital, projects:[...all.map(p=>({...p,serviceSeconds:s.configurations?.serviceProofs[p.id] || 0})),...regional,...hybrids], route:projects.length && projects.every(p=>p.refuge)?'shared-refuges':'reciprocal-services', required:RECIPROCAL_NETWORK };
}
function connectedOccupation(s,base,api) {
  if (!base.qualified) return base;
  const sites = base.evidence.sites;
  const groups = sites.map(id => sites.filter(other => other === id || !!api.route?.(s,id,other)));
  const connected = groups.sort((a,b)=>b.length-a.length)[0] || [];
  const challenged = connected.some(id => s.dominion?.regions[id]?.challenged);
  return {...base, qualified:connected.length >= 3 && challenged, evidence:{...base.evidence,connected}, reason:connected.length>=3&&challenged?'':'Connect at least three sustained occupations by functioning, permitted supply routes and contain a challenge in that network.'};
}
export function configurationsView(s, api = {}, forecast = {}) {
  const homes = liveHome(s,forecast), homeIds = new Set(homes.map(p=>p.siteId));
  const delivered = (s.configurations?.hostDeliveries || []).filter(r => homeIds.has(r.targetId) && r.sourceId !== r.targetId && harvestSourceTotals(s,r.sourceId).consumed >= 600);
  const deliveredAmount = delivered.reduce((n,r)=>n+r.amount,0);
  const planetary=hungerPlanetaryOutcome(s,api,forecast),swarm=hungerSwarmQualification(s,forecast),currentGovernment=s.hungerSovereignty?.government;
  const host = { id:'host',name:s.hungerSovereignty?.strategy==='conversion'?'The Devouring Swarm':'The Migratory Host',qualified:deliveredAmount >= 300||swarm.qualified||planetary.harvest,reason:deliveredAmount>=300?'':'Sustain one million housed migrants for 120 seconds through two regional trips or two origin-linked offworld landings, backed by 1,000 km² operating anatomy; alternatively strip 600 feedstock and carry 300 harvested biomass into a different self-sustaining stellar home.',evidence:{homeIds:[...homeIds],delivered:deliveredAmount,deliveries:delivered,swarm},requirements:[{id:'depleted-migration',label:'Harvested reserve delivered to a viable new home',value:deliveredAmount,required:300,unit:'biomass',met:deliveredAmount>=300}] };
  const program = collectiveSettlement(s,null,forecast), network = reciprocalQualification(s,forecast,api);
  const partnership = {id:'partnership',name:'The Planetary Partnership',qualified:!!program || network.qualified,reason:program||network.qualified?'':'Sustain a funded 100,000-resident offworld settlement, or reciprocal services/refuges across two inhabited regions: 100,000 residents, 320 shared capital and 120 supplied seconds.',evidence:{programId:program?.id || null,siteId:program?.siteId || null,route:program?'collective-settlement':network.qualified?network.route:null},network};
  const commonwealth = {id:'commonwealth',name:'The Brood Commonwealth',...descendantsQualification(s,forecast)};
  const dominion = {id:'dominion',name:'The Living Dominion',...connectedOccupation(s,dominionQualification(s,forecast),api)};
  if(planetary.dominion)dominion.qualified=true;
  if(planetary.coexistence){partnership.qualified=true;if(s.campaign.daughters.some(d=>d.status==='independent')&&(s.governance?.agreements||[]).some(a=>a.kind==='daughter-compact'&&a.status==='active'))commonwealth.qualified=true;}
  if(s.hungerSovereignty?.strategy==='conversion'&&!host.qualified)host.reason='Maintain three converted feeding grounds, two paid brood nurseries, one actual conquest and an earned adaptation; or complete a planetary harvest.';
  for(const c of [partnership,commonwealth,dominion]){c.evidenceQualified=c.qualified;if(currentGovernment&&currentGovernment!==c.id){c.qualified=false;c.reason=`Historical ${c.name} infrastructure is recorded, but your current government is ${currentGovernment}.`;}}
  if(swarm.qualified||planetary.harvest)host.reason='';
  const progression=planetaryProgressionView(s,api,forecast);
  host.evidence.migration=progression.programmes.migration;
  if(progression.programmes.cooperation.qualified&&currentGovernment==='partnership')partnership.qualified=true;
  if(progression.programmes.dominion.qualified&&currentGovernment==='dominion')dominion.qualified=true;
  if(progression.programmes.migration.qualified||progression.programmes.conversion.qualified||progression.programmes.assimilation.qualified)host.qualified=true;
  const devouring=progression.devouring||devouringCampaignProof(s,{...api,legacyPlanetaryOutcome:planetary},forecast);
  host.evidence.devouring=devouring;
  host.evidence.routes=[...(swarm.qualified?['maintained-feeding-territory']:[]),...(planetary.harvest?['planetary-harvest']:[]),...(deliveredAmount>=300?['harvested-stellar-delivery']:[]),...(progression.programmes.migration.qualified?['living-migration']:[]),...(progression.programmes.conversion.qualified?['voluntary-living-unification']:[]),...(progression.programmes.assimilation.qualified?['forced-living-unification']:[])];
  if(!swarm.qualified&&!planetary.harvest&&(progression.programmes.conversion.qualified||progression.programmes.assimilation.qualified))host.name='The Unified Continuation';
  else if(!swarm.qualified&&!planetary.harvest&&progression.programmes.migration.qualified)host.name='The Migratory Host';
  if(!host.qualified&&['conversion','assimilation'].includes(progression.selectedProgramme))host.reason='Maintain the actual living unified tissue and its exact consent or coercion receipts. This continuation is not consumption and does not require a planetary harvest.';
  host.requirements=devouring.selected?swarm.proof.map(p=>({id:p.id,label:p.label,value:p.current,required:p.needed,unit:'native proof',met:p.met})):host.requirements;
  for(const c of [host,partnership,commonwealth,dominion]){if(c.qualified){c.reason='';c.evidenceQualified=true;}const nativePlanetary=c===host?planetary.harvest:c===dominion?planetary.dominion:planetary.coexistence;const maintainedProgramme=c===host?['migration','conversion','assimilation'].some(id=>progression.programmes[id].qualified):c===dominion?progression.programmes.dominion.qualified:c===partnership?progression.programmes.cooperation.qualified:false;c.planetaryQualified=c.qualified&&(nativePlanetary||progression.planetaryQualified&&maintainedProgramme);c.scale=c.planetaryQualified?'planetary':c===host&&devouring.selected?devouring.scope:progression.stage==='planetary'?'regional':progression.stage;c.scopeLabel=c.planetaryQualified?'Planetary-scale inheritance':'Smaller-scale continuation';}
  partnership.name=partnership.planetaryQualified?'The Planetary Partnership':'The Reciprocal Partnership';
  const configurations=[host,partnership,commonwealth,dominion],qualified=configurations.filter(c=>c.qualified).map(c=>c.id);
  const commitments = [];
  if (qualified.includes('partnership') && qualified.includes('commonwealth')) commitments.push('Shared civic work in a descendant’s territory requires both civic agreement and that mind’s assent. Neither contribution transfers ownership.');
  if (qualified.includes('host') && qualified.includes('commonwealth')) commitments.push('Migration orders can move only vessels whose controllers consent. Independent descendants keep their ships, cargo and destinations.');
  if (qualified.includes('host') && qualified.includes('partnership')) commitments.push('Protect inhabited service partners while finding other ground for depletion. Ending a promise does not evacuate its residents.');
  return {planetary,progression,configurations,options:configurations,qualified,hybrid:qualified.length>1,commitments,ready:qualified.length>0,reason:qualified.length?'':'Prove at least one sustained strategic configuration before resolving your relationship with Mother.',host,partnership,commonwealth,dominion};
}
export function configurationsTick(s,forecast = {},dt = 0) {
  if (!s.configurations || s.configurations.version === 1) s.configurations=createConfigurations();
  const c=s.configurations, projects=reciprocalProjects(s,forecast), valid=new Set(projects.map(p=>p.id));
  for (const id of Object.keys(c.serviceProofs)) if (!valid.has(id)) delete c.serviceProofs[id];
  for (const p of projects) c.serviceProofs[p.id]=Math.min(RECIPROCAL_NETWORK.duration,(c.serviceProofs[p.id] || 0)+dt);
  for (const e of s.fleet?.history || []) {
    const serial = typeof e.id === 'number' ? e.id : Number(String(e.id).match(/(\d+)$/)?.[1] || 0);
    if (serial <= c.fleetCursor) continue;
    if (e.kind === 'unloaded' && e.actorId === 'player') {
      for (const lot of e.detail?.sourceLots || []) {
        const sourceId=lot.harvestSourceId, targetId=e.targetId || e.siteId;
        const scar=harvestSourceTotals(s,sourceId);
        if (!scar || scar.consumed < 600 || sourceId === targetId || !at(s,targetId) || !finite(lot.hostCreditAmount,0)||!finite(lot.harvestedAmount,lot.hostCreditAmount)||!finite(lot.amount,lot.harvestedAmount)) continue;
        // The transported mass and the finite harvested credit are each counted only once.
        const credited=c.hostDeliveries.filter(r=>r.sourceId===sourceId).reduce((n,r)=>n+r.amount,0);
        const amount=Math.min(lot.hostCreditAmount,Math.max(0,scar.yielded-credited));
        if (amount>0) {
          const prior=c.hostDeliveries.find(r=>r.sourceId===sourceId&&r.targetId===targetId&&r.vesselId===e.vesselId);
          if (prior) prior.amount+=amount;
          else c.hostDeliveries.push({sourceId,targetId,vesselId:e.vesselId,amount,time:e.time});
        }
      }
    }
    c.fleetCursor=Math.max(c.fleetCursor,serial);
  }
}
export function recordConfigurationDeparture() {}
export function abandonConfigurationDeparture() {}
export function restoreConfigurations(raw,s,legacy=false) {
  const fail=()=>{throw new Error('Invalid strategic configuration record.');};
  if (legacy || raw?.version===1&&Object.keys(raw).length===1) return createConfigurations();
  if (!raw || raw.version!==2 || Object.keys(raw).sort().join(',')!=='fleetCursor,hostDeliveries,serviceProofs,version' || !Number.isSafeInteger(raw.fleetCursor) || raw.fleetCursor<0 || !raw.serviceProofs || typeof raw.serviceProofs!=='object' || Array.isArray(raw.serviceProofs) || !Array.isArray(raw.hostDeliveries) || raw.hostDeliveries.length>10000) fail();
  for (const [id,value] of Object.entries(raw.serviceProofs)) if (!/^(agreement|institution):[a-z0-9-]+$/.test(id)||!finite(value,0,RECIPROCAL_NETWORK.duration)) fail();
  const seen=new Set();
  for (const r of raw.hostDeliveries) {
    if (!r || Object.keys(r).sort().join(',')!=='amount,sourceId,targetId,time,vesselId' || !at(s,r.sourceId) || !at(s,r.targetId) || r.sourceId===r.targetId || typeof r.vesselId!=='string' || !r.vesselId || !finite(r.amount,0) || !finite(r.time,0,s.elapsed)) fail();
    const key=[r.sourceId,r.targetId,r.vesselId].join(':');if(seen.has(key))fail();seen.add(key);
  }

  return structuredClone(raw);
}

export function validateConfigurationFleetLinks(s) {
  const c=s.configurations;if(!s.fleet||!c||c.version!==2)return;
  const fail=()=>{throw new Error('Strategic migration evidence exceeds the actual vessel ledger.');};
  if(c.fleetCursor>s.fleet.serial)fail();
  for (const id of new Set(c.hostDeliveries.map(r=>r.sourceId))) if(c.hostDeliveries.filter(r=>r.sourceId===id).reduce((n,r)=>n+r.amount,0)>harvestSourceTotals(s,id).yielded+1e-7)fail();
  for(const id of new Set(c.hostDeliveries.map(r=>r.vesselId))){
    const vessel=s.fleet.vessels.find(v=>v.id===id);
    if(!vessel||c.hostDeliveries.filter(r=>r.vesselId===id).reduce((n,r)=>n+r.amount,0)>vessel.totals.delivered+1e-7)fail();
  }
}
