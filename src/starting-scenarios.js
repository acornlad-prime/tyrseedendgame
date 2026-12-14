import {STARTING_SCENARIOS} from './starting-scenarios-content.js';
import {COLONY_FIELD_FAMILIES,COLONY_FIELD_SYSTEMS} from './colony-field-content.js';
export {STARTING_SCENARIOS};
const definition=id=>STARTING_SCENARIOS.find(d=>d.id===id);
export function startingScenarioOptions(id='glacier'){const d=definition(id);if(!d)throw Error('Choose a defined starting scenario.');return {originId:d.originId,initializeMicrobial:id==='glacier'};}
/** Called only during new-game initialization, before exposing the state to commands. */
export function initializeStartingScenario(s,id='glacier'){
 const d=definition(id);if(!d)throw Error('Choose a defined starting scenario.');
 if(id==='glacier')return s;
 const t=s.sites?.find(t=>t.id===d.originId),c=s.colonyFields;
 if(s.startingScenario||s.elapsed!==0||s.totalGathered!==0||Object.values(s.stats||{}).some(Boolean)||s.projects?.length||s.discoveries?.length||s.event||s.ending||!t?.owned||s.origins?.id!==d.originId||s.microbialOrigin?.stage!=='emerged'||!s.microbialOrigin.legacy||!c||c.patches.length||Object.values(t.organs).some(Boolean))throw Error('A scenario loadout can only initialize a new compact-body life.');
 t.biomass=d.bodyReserveKg;s.biomass=d.bodyReserveKg;t.organs[d.organ]=1;s.organs[d.organ]=1;t.organCosts[d.organ]=[d.organKg];
 const family=COLONY_FIELD_FAMILIES.find(f=>f.id===d.family),importedKg=d.patchKg+d.patchReserveKg;
 c.serial=1;c.totals.importedKg=importedKg;c.patches.push({id:'colony-1',siteId:t.id,parentId:null,family:d.family,habitat:d.habitat,links:[],density:'dense',createdAt:0,disturbance:0,scarredKg:0,selectivelyHarvestedKg:0,destructivelyHarvestedKg:0,anatomy:Object.fromEntries(COLONY_FIELD_SYSTEMS.map((k,i)=>[k,d.patchKg*family.parts[i]])),reserveKg:d.patchReserveKg,job:null,harvest:null,isolated:false,abandoned:false,importedKg,harvestedKg:0,exportedKg:0,wasteKg:0,lostKg:0,lastRates:null});
 s.startingScenario={version:1,id,at:0,kind:'authored-compact-body-start',initialKg:d.initialKg,bodyReserveKg:d.bodyReserveKg,organKg:d.organKg,patchKg:d.patchKg,patchReserveKg:d.patchReserveKg};
 if(s.log?.[0])s.log[0].text=`${d.name}. Authored compact-body scenario: ${d.initialKg} kg partitioned into existing anatomy and separate reserves. This is not an earned continuation of the frozen-cell opening.`;
 return s;
}
export function restoreStartingScenario(raw,s){if(raw===undefined)return undefined;const d=definition(raw?.id);if(!d||d.id==='glacier'||JSON.stringify(Object.keys(raw).sort())!==JSON.stringify(['version','id','at','kind','initialKg','bodyReserveKg','organKg','patchKg','patchReserveKg'].sort())||raw.version!==1||raw.at!==0||raw.kind!=='authored-compact-body-start'||['initialKg','bodyReserveKg','organKg','patchKg','patchReserveKg'].some(k=>raw[k]!==d[k])||raw.initialKg!==raw.bodyReserveKg+raw.organKg+raw.patchKg+raw.patchReserveKg)throw Error('Malformed authored starting material record.');if(s&&(s.origins?.id!==d.originId||s.microbialOrigin?.stage!=='emerged'||!s.microbialOrigin?.legacy))throw Error('Starting scenario does not match its compact-body origin.');return structuredClone(raw);}
export function startingScenarioView(s){const d=definition(s.startingScenario?.id||'glacier');return {...d,authoredLaterStart:!!s.startingScenario,material:s.startingScenario?{...s.startingScenario}:null};}
