/** Composition only. Native owners retain all people, material and formations. */
import * as coalitions from './human-coalitions.js';
import * as logistics from './human-coalition-logistics.js';
import * as institutions from './institutions.js';
import * as agendas from './human-agendas.js';
import * as domains from './hunger-domains.js';

export function wireHumanCooperationApi(api) {
  Object.assign(api, {
    humanCoalitionAllies:coalitions.humanCoalitionAllies,
    areCoalitionAllies:coalitions.humanCoalitionAllies,
    humanCoalitionAdmission:(s,a,from,to,p={})=>coalitions.humanCoalitionAdmission(s,a,from,to,p,api),
    commitHumanCoalitionAdmission:(s,permit,count,p={})=>coalitions.commitHumanCoalitionAdmission(s,permit,count,p,api),
    humanCoalitionPassengerArrivalReason:(s,id,manifest)=>coalitions.humanCoalitionPassengerArrivalReason(s,id,manifest,api),
    humanCoalitionDispatchQuote:(s,p)=>logistics.humanCoalitionDispatchQuote(s,p,api),
    dispatchHumanCoalition:(s,p)=>logistics.dispatchHumanCoalition(s,p,api),
    humanCoalitionReceipt:logistics.humanCoalitionReceipt,
    humanPassengerTransport:logistics.humanPassengerTransport,
    departHumanPassengers:(s,p)=>institutions.departHumanPassengers(s,p,api),
    arriveHumanPassengers:(s,id,target)=>institutions.arriveHumanPassengers(s,id,target,api),
    loseHumanPassengers:(s,id,reason)=>institutions.loseHumanPassengers(s,id,reason,api),
    institutionResidentProjectQuote:(s,actor,kind,site)=>institutions.institutionResidentProjectQuote(s,actor,kind,site,api),
    institutionResidentProject:(s,actor,kind,site)=>institutions.institutionResidentProject(s,actor,kind,site,api),
    institutionProjectTerms:institutions.institutionProjectTerms,
    institutionRefugeCapacity:institutions.institutionRefugeCapacity,
    humanAgendaPlanQuote:(s,p)=>agendas.humanAgendaPlanQuote(s,p,api),
    quoteHungerDomainCivicAid:(s,p)=>domains.quoteHungerDomainCivicAid(s,p,api),
    debitHungerDomainCivicAid:(s,p)=>domains.debitHungerDomainCivicAid(s,p,api),
    returnHungerDomainCivicAid:domains.returnHungerDomainCivicAid,
  });
  return api;
}
export function createHumanCooperation(s) {
  s.humanCoalitionLogistics=logistics.createHumanCoalitionLogistics(s);
  s.humanCoalitions=coalitions.createHumanCoalitions(s);
}
export function prepareHumanCooperationRestore(raw,s) {
  delete s.humanCoalitions;delete s.humanCoalitionLogistics;
  if(raw.version>=31){
    if(!raw.humanCoalitions||!raw.humanCoalitionLogistics)throw new Error('The current memory is missing its human cooperation owners.');
    s.humanCoalitions=coalitions.restoreHumanCoalitions(raw.humanCoalitions,s,{deferNative:true});
  }
}
export function finishHumanCooperationRestore(raw,s,api) {
  s.humanCoalitionLogistics=logistics.restoreHumanCoalitionLogistics(raw.version<31?undefined:raw.humanCoalitionLogistics,s,raw.version<31);
  if(raw.version<31)s.humanCoalitions=coalitions.createHumanCoalitions(s);
  institutions.validateInstitutionPassengerReceipts(s,api);
  domains.validateHungerDomainCivicAidLinks(s);
  coalitions.validateHumanCoalitionReceipts(s,api);
}
export function humanCooperationTick(s,f,dt,api) {
  if(s.ending)return;
  logistics.humanCoalitionLogisticsTick(s,f,dt,api);
  coalitions.humanCoalitionsTick(s,f,dt,api);
}
export function humanCooperationView(s,api) {
  return {humanCoalitions:coalitions.humanCoalitionsView(s,api),humanCoalitionLogistics:logistics.humanCoalitionLogisticsView(s,api)};
}
export const humanCooperationAction=(s,a,p,api)=>coalitions.humanCoalitionsAction(s,a,p,api);
