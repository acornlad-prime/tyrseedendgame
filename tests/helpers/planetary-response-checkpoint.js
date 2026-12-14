/** Authored bounded input boundary, not an earned campaign. No grants after
 * creation. Every later plan/project/payment/transfer uses its native owner. */
import { createHumanCoalitions, humanCoalitionsTick } from '../../src/human-coalitions.js';
import { humanAgendaPlanQuote,humanAgendasAction,humanAgendasActionReason,humanAgendasTick,humanAgendaAccess,humanAgendaObserver } from '../../src/human-agendas.js';
import { institutionResidentProject,institutionResidentProjectQuote,institutionsTick,transferCivicPopulation } from '../../src/institutions.js';
import { createPlanetaryResponseNetwork,planetaryResponseNetworkTick,planetaryResponseNetworkAction,planetaryResponseProjectWork,planetaryResponsePlanPreference } from '../../src/planetary-response-network.js';
export const responseCheckpointProvenance=Object.freeze({classification:'authored',sourceCommit:'e4cff1f27f76ae910113f253a50a981de25fa161',nativeStep:.25,assistance:[],purpose:'Bounded paid actor response and neighbor-cascade segments; not a full campaign or pacing result.'});
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const checkpointBytes=readFileSync(new URL('../fixtures/planetary-response/authored-v1.json',import.meta.url),'utf8');
const provenance=JSON.parse(readFileSync(new URL('../fixtures/planetary-response/authored-v1.provenance.json',import.meta.url),'utf8'));
if(createHash('sha256').update(checkpointBytes).digest('hex')!==provenance.sha256)throw new Error('The immutable planetary response checkpoint hash changed.');
export function responseFixture(){return JSON.parse(checkpointBytes);}
export const responseApi={nativeTargetVisible:(s,id)=>s.sites.find(t=>t.id===id)?.discovered===true,transferPopulation:transferCivicPopulation,humanAgendaAccess,humanAgendaObserver,planetaryResponseProjectWork,planetaryResponsePlanPreference,
 humanAgendaPlanQuote:(s,p)=>humanAgendaPlanQuote(s,p,responseApi),humanAgendasAction:(s,a,p)=>humanAgendasAction(s,a,p,responseApi),humanAgendasActionReason:(s,a,p)=>humanAgendasActionReason(s,a,p,responseApi),institutionResidentProject:(s,a,k,id)=>institutionResidentProject(s,a,k,id,responseApi),institutionResidentProjectQuote:(s,a,k,id)=>institutionResidentProjectQuote(s,a,k,id,responseApi)};
export function responseEvidence(s,{actorId='cities',siteId='coast',witnessId=siteId,kind='death',people=10,amount=0}={}){const e={id:`human-${++s.humanAgendas.serial}`,actorId,siteId,witnessId,kind,people,amount,occurredAt:s.elapsed,observedAt:s.elapsed,source:{system:'checkpoint-witness',id:`dated-${s.humanAgendas.serial}`,event:kind}};s.humanAgendas.evidence.push(e);return e;}
export function responseStep(s,seconds){for(let i=0;i<seconds*4;i++){s.elapsed+=.25;s.humanAgendas.nextDecisionAt=s.elapsed+30;for(const p of Object.values(s.institutions.plans))p.cooldown=30;institutionsTick(s,{siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{maintenanceFactor:1}]))},.25,responseApi);humanAgendasTick(s,{},.25,responseApi);planetaryResponseNetworkTick(s,{},.25,responseApi);}}
export function responseFund(s,e,kind,extra={}){return planetaryResponseNetworkAction(s,'planetary-response-fund',{actorId:e.actorId,siteId:e.siteId,evidenceId:e.id,kind,...extra},responseApi);}
export function responsePermission(s){humanCoalitionsTick(s,{},.25,{});return s.humanCoalitions.coalitions[0];}
