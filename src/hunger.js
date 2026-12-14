import {swarmRaidWork,swarmRaidWorkReason} from './swarm-raids.js';
import {livingEarthStoryHistory} from './living-earth-story.js';
import {livingPlanetBiomassDemand,livingPlanetServiceDemand} from './living-planet.js';
import {createLifeAccount,restoreLifeAccount} from './life-account.js';
import * as unification from './hunger-unification.js';
import * as incorporation from './hunger-incorporation.js';
import * as paths from './hunger-paths.js';
import * as communities from './hunger-communities.js';
import * as minds from './hunger-minds.js';
import * as ambitions from './hunger-ambitions.js';
import * as ocean from './hunger-ocean.js';
/** Integration surface. One allocator owns all construction, energy and upkeep. */
import * as domains from './hunger-domains.js';
import * as marine from './hunger-marine.js';
import * as services from './hunger-services.js';
import * as sovereignty from './hunger-sovereignty.js';
import * as swarm from './hunger-swarm.js';
import * as biosphere from './hunger-biosphere.js';
import * as response from './hunger-response.js';
import {createEarthObservers,restoreEarthObservers,earthObserversTick,earthObserversView} from './earth-observers.js';
const systems=[['hungerSovereignty','Sovereignty','life-hunger-policy-',sovereignty],['hungerServices','Services','life-hunger-service-',services],['hungerMarine','Marine','life-hunger-marine-',marine],['hungerSwarm','Swarm','life-hunger-swarm-',swarm],['hungerBiosphere','Biosphere','life-hunger-ecology-',biosphere],['hungerDomains','Domains','life-hunger-domain-',domains],['hungerResponse','Response','life-hunger-response-',response],['hungerCommunities','Communities','life-world-community-',communities],['hungerMinds','Minds','life-world-mind-',minds],['hungerAmbitions','Ambitions','life-world-ambition-',ambitions],['hungerOcean','Ocean','life-world-ocean-',ocean],['hungerIncorporation','Incorporation','life-incorporation-',incorporation],['hungerPaths','Paths','life-path-',paths],['hungerUnification','Unification','life-unification-',unification]];
export function createHunger(s){s.lifeAccount=createLifeAccount(s,{legacy:false});for(const[key,label,,mod]of systems)s[key]=mod[`createHunger${label}`](s);s.earthObservers=createEarthObservers(s);}
export function restoreHunger(raw,s,legacy){
  for(const[key,label,,mod]of systems){
    if(label==='Incorporation')s.lifeAccount=raw.version<24?createLifeAccount(s,{legacy:true}):restoreLifeAccount(raw.lifeAccount,s);
    s[key]=['Incorporation','Paths'].includes(label)&&raw.version<24?mod[`createHunger${label}`](s):legacy&&label==='Biosphere'?mod.createHungerBiosphere(s):mod[`restoreHunger${label}`](raw[key],s,['Communities','Minds','Ambitions','Ocean'].includes(label)?raw.version<23:legacy,label==='Minds'?{deferCrossOwnerValidation:true}:undefined);
  }
  s.earthObservers=legacy?createEarthObservers(s):restoreEarthObservers(raw.earthObservers,s);
}
export function hungerView(s,api,f){return {...Object.fromEntries(systems.map(([key,label,,mod])=>[key,mod[`hunger${label}View`](s,api,f)])),earthObservers:earthObserversView(s,api)};}
export function hungerAction(s,action,p,api){const x=systems.find(([, ,prefix])=>action.startsWith(prefix));return x?x[3][`hunger${x[1]}Action`](s,action,p,api):null;}
export function hungerTick(s,f,dt,api){for(const[,label,,mod]of systems)mod[`hunger${label}Tick`]?.(s,f,dt,api);earthObserversTick(s,f,dt);}
export function hungerRecord(s,id){return systems.flatMap(([key])=>[...(s[key]?.jobs||[]),...(s[key]?.structures||[]),...(s[key]?.passages||[]),...(s[key]?.arcs||[])]).find(j=>j.id===id);}
export function hungerWork(s){return [...swarmRaidWork(s).map(j=>({...j,hungerSystem:'SwarmRaids'})),...systems.flatMap(([,label,,mod])=>(mod[`hunger${label}Work`]?.(s)||[]).filter(j=>!j.civicRescue).map(j=>({...j,status:j.status||hungerRecord(s,j.id)?.status,hungerSystem:label})))];}
export function hungerWorkReason(s,j,api){if(j.hungerSystem==='SwarmRaids')return swarmRaidWorkReason(s,j,api);const x=systems.find(([,label])=>label===j.hungerSystem);return x?.[3][`hunger${x[1]}WorkReason`]?.(s,j,api)||'';}
export function hungerBiomassDemands(s,t){return {...Object.fromEntries(systems.map(([key,label,,mod])=>[`${key}Upkeep`,mod[`hunger${label}BiomassDemand`]?.(s,t)||0])),livingPlanetUpkeep:livingPlanetBiomassDemand(s,t)};}
export function hungerServiceDemand(s,t){return livingPlanetServiceDemand(s,t)+sovereignty.hungerSovereigntyEffects(s,t).serviceDemand+systems.reduce((n,[,label,,mod])=>n+(mod[`hunger${label}ServiceDemand`]?.(s,t)||0),0);}
export function hungerSpaceReserved(s,t){return systems.reduce((n,[,label,,mod])=>n+(mod[`hunger${label}SpaceReserved`]?.(s,t)||0),0);}
export function hungerHistory(s){const lines=systems.flatMap(([,label,,mod])=>(mod[`hunger${label}History`]?.(s)||[]).map(r=>typeof r==='string'?r:r.text||`${label}: ${r.to||r.kind||'recorded work'} ${r.outcome||r.status||'recorded'} at ${s.sites.find(t=>t.id===r.sourceId)?.name||r.siteId||'its actual location'}; ${Math.max(0,(r.cost||0)-(r.refunded||0))} kg committed.`));lines.push(...livingEarthStoryHistory(s));const st=s.hungerSovereignty,pair=st?.strategy&&st?.government&&sovereignty.HUNGER_PAIRINGS[`${st.strategy}-${st.government}`];if(pair)lines.push(`Current arrangement: ${pair.name}. ${pair.description}`);for(const q of Object.values(st?.tributes||{}))lines.push(`${s.sites.find(t=>t.id===q.siteId)?.name}: ${q.paid} kg tribute collected across ${q.cycles} feeding cycles; ${q.arrears} kg remains unpaid and ${q.forgiven} kg was forgiven. Its surviving people remain distinct.`);return lines;}
