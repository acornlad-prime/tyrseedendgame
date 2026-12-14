// Authored, finite gate projections. No earned actions or campaign time claimed.
import {createWorldNews} from '../../src/world-news.js';
import {PLANETARY_THEATERS,PLANETARY_NAMED_SITE_THEATERS} from '../../src/planetary-theater-content.js';
export function newsState(at=100){return {elapsed:at,ending:null,sites:Object.keys(PLANETARY_NAMED_SITE_THEATERS).map(id=>({id,population:100,industry:1})),planetaryTheaters:{theaters:Object.fromEntries(PLANETARY_THEATERS.map(t=>[t.id,{population:100,initialPopulation:100,initialAreaKm2:100,controlledAreaKm2:0}]))},worldNews:createWorldNews({elapsed:0})};}
export function receipt(a,step,at,prior=null){
 const theaterId=a.theaterIds?.find(id=>Object.values(PLANETARY_NAMED_SITE_THEATERS).includes(id))||'an_refuges',eventKind=step.eventKinds?.[0]||null,eventSiteId=Object.keys(PLANETARY_NAMED_SITE_THEATERS).find(id=>PLANETARY_NAMED_SITE_THEATERS[id]===theaterId);
 const e={id:`${eventKind||'observation'}:authored-operation:${at}`,trigger:step.triggers[0],at,theaterId,witness:'eu_atlantic',reporterTheaterId:'eu_atlantic',capability:step.capability||null,eventKind,...(eventSiteId?{eventSiteId}:{})};
 if(eventKind==='people-processed'){const receiptId=`loss-${at}`;e.id='people-processed:'+receiptId;e.proof={receiptId,people:e.trigger==='catastrophe'?100000:10,sourceSiteId:eventSiteId||null,sourceDomainId:eventSiteId?null:PLANETARY_THEATERS.find(t=>t.id===theaterId).domainId,formationId:eventSiteId?null:'observer',observationId:eventSiteId?null:'observation',observationAt:at};}
 if(e.trigger.startsWith('food-'))e.proof={institutionId:step.newInstitution?'planetary:na_us':step.link==='food-source'?(prior?.proof?.institutionId==='planetary:eu_central'?'planetary:eu_atlantic':'planetary:eu_central'):prior?.proof?.institutionId||'planetary:eu_atlantic',receiptIds:['food-digestion-1','food-digestion-2'],jobId:e.trigger==='food-deployment'?'food-job-1':null,reportId:e.trigger==='food-report'||prior?.proof?.reportId?'planetary-report-1':null};
 return e;
}
