/** Versioned authored native-owner checkpoint, not an earned campaign or pacing claim.
 * Starting reserves/access/body ownership are authored setup. All service projects,
 * formations, inspections and elapsed operating proof are earned by native owners.
 * No population or completed utility is granted during segment execution. */
import {createGame,act as publicAct} from '../../src/engine.js';
import {createAccessAgreement} from '../../src/governance.js';
import {institutionsTick,transferCivicPopulation} from '../../src/institutions.js';
import {regionalDevelopmentTick} from '../../src/regional-development.js';
import {cooperationProgrammesTick as tick} from '../../src/cooperation-programmes.js';
export const COOPERATION_CHECKPOINT_VERSION=1;
export const cooperationCheckpointApi={note(){},nativeTargetVisible:()=>true,transferPopulation:transferCivicPopulation};
const api=cooperationCheckpointApi;
const at=(s,id)=>s.sites.find(t=>t.id===id);
export function createCooperationCheckpoint(){const s=createGame('hollow',{initializeMicrobial:false});s.campaign.act=4;s.elapsed=10;s.discoveries.push('language');
 for(const t of s.sites){if(t.act<=4)t.discovered=true;}
 for(const id of ['metropolis','saltfront','granary','floodplain']){const t=at(s,id);t.owned=true;t.biomass=100000;t.health=1;}
 for(const [id,b] of Object.entries(s.campaign.factions)){b.biomass=100000;b.relation=60;createAccessAgreement(s,id,{civicPowersRequestAccess:()=>({broad:true})});const a=s.governance.agreements.at(-1);a.terms.paymentRate=0;s.institutions.plans[id].cooldown=90;}
 publicAct(s,'speed',{value:1});return s;}
export function advanceCooperationCheckpoint(s,n){for(let i=0;i<n;i++){for(const plan of Object.values(s.institutions.plans))plan.cooldown=90;s.elapsed++;const f={siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{maintenanceFactor:1,service:1,gather:0}])),regionalDevelopmentRates:Object.fromEntries(s.regionalDevelopment.projects.map(p=>[p.id,{rate:1}]))};institutionsTick(s,f,1,api);regionalDevelopmentTick(s,f,1,api);tick(s,f,1,api);}}
