import {planetaryTheaterDefinition} from './planetary-theater-content.js';
import {formatMass} from './physical-scale.js';
const rows=x=>Array.isArray(x)?x:[],n=x=>Number.isFinite(x)?Math.max(0,x):0;
const place=id=>planetaryTheaterDefinition(id)?.name||'Recorded source';
/** A read-only comparison of existing owners, never another progress account.
 * Tactical human rows require a currently observable, dated moving formation.
 * Population outcomes remain the canonical ledger, not inferred casualties. */
export function planetaryDeparturePressures(s,proof,maintenance){
 if(!s.planetaryAwakening)return [];
 const result=[],components=rows(proof.stages).flatMap(r=>rows(r.components).map(c=>({...c,stageId:r.id})));
 const developing=components.filter(c=>c.livingKg>0&&!c.mature);
 if(developing.length)result.push({kind:'development',title:'The body is paid for, not ready',text:`${developing.length} organ sites are still developing. Their construction takes local work from supply and repair. They cannot guide the hunt yet.`,theaterId:developing[0].theaterId,target:`awakening-stage-${developing[0].stageId}`,linkLabel:'Inspect developing organ'});
 const wounded=components.filter(c=>c.mature&&c.operating?.factor<.5);
 if(wounded.length)result.push({kind:'interruption',title:'A living part cannot carry its share',text:`${place(wounded[0].theaterId)}: ${wounded[0].operating.reason}`,theaterId:wounded[0].theaterId,target:`awakening-stage-${wounded[0].stageId}`,linkLabel:'Inspect organ support'});
 const short=rows(maintenance?.sources).filter(r=>Number.isFinite(r.runwaySeconds)).sort((a,b)=>a.runwaySeconds-b.runwaySeconds)[0];
 if(short)result.push({kind:'maintenance',title:'Fuel here or fuel away',text:`${place(short.theaterId)} has ${Math.floor(short.runwaySeconds).toLocaleString('en-US')} seconds of organ fuel at this setting. A carried reserve leaves these same pools; refilling them spends local material that could become repair tissue.`,theaterId:short.theaterId,formId:`awakening-fuel-${short.theaterId}`,linkLabel:'Inspect this source’s organ supply',huntTarget:proof.hunt?.observed&&!proof.hunt?.completed?'planetary-awakening-hunt':null});
 const known=Object.values(s.planetaryMetabolism?.nodes||{}).map(b=>({b,t:s.planetaryTheaters?.theaters?.[b.theaterId]})).filter(({b,t})=>b.fuelKg>0&&b.roles?.synapse>0&&t?.stockKg>0&&t.controlledAreaKm2>0).sort((a,b)=>b.t.stockKg-a.t.stockKg)[0];
 if(known)result.push({kind:'source',title:'Food still within the occupied region',text:`${place(known.b.theaterId)} retains ${formatMass(known.t.stockKg)} of regional source. Only the accessible share can be taken. Feeding, freight and new growth still compete for the local body's work.`,theaterId:known.b.theaterId,formId:`harvest-${known.b.theaterId}`,linkLabel:'Inspect local feeding'});
 const moving=rows(s.planetaryWar?.formations).filter(f=>{const b=s.planetaryMetabolism?.nodes?.[f.theaterId];return f.status==='moving'&&!f.returningTransit&&Number.isFinite(f.startedAt)&&f.playerObservedDepartureAt===f.startedAt&&f.arrivesAt>s.elapsed&&b?.fuelKg>0&&b.roles?.synapse>0;});
 if(moving.length)result.push({kind:'human-transit',title:'People are still on the road',text:`${moving.length} observed human ${moving.length===1?'column is':'columns are'} travelling. Time spent preparing the hunt also advances these journeys. Departure is observed; arrival and survival are still unsettled.`,theaterId:moving[0].theaterId,formId:`operational-cut-route-${moving[0].theaterId}`,values:{transitFormationId:moving[0].id},linkLabel:'Inspect witnessed departure'});
 const people=proof.world?.populationOutcomes;
 if(n(people?.independentEarthAndTransitPeople)>0)result.push({kind:'people',title:'Lives outside this body',text:`${Math.floor(people.independentEarthAndTransitPeople).toLocaleString('en-US')} independent residents remain in the Earth and transit account. Their existing custody, evacuation and resistance outcomes must resolve separately; fuel allocation decides none of them by itself.`,target:'planetary-remaining-work',linkLabel:'Inspect remaining living accounts'});
 return result;
}
/** Exact local depletion only. No epsilon exhaustion and no invented timestamp,
 * people, memories or unseen human response. Rendering never creates a receipt. */
export function planetaryDepletionNews(s){
 return Object.values(s.planetaryTheaters?.theaters||{}).filter(t=>t.stockKg===0&&t.initialStockKg>0&&t.withdrawnKg>0&&t.materialEvents>0&&Number.isFinite(t.lastMaterialAt)&&t.lastMaterialAt<=s.elapsed&&s.planetaryMetabolism?.nodes?.[t.id]).map(t=>({at:t.lastMaterialAt,place:place(t.id),title:'The mouths reach the end of the source',message:'The local organic account is empty. The feeding tissue remains, opening against ground that has nothing left to give. Fuel must come from stored material or somewhere else.',channel:'body-record',sourceLabel:'Local material account',receipt:{owner:'planetaryTheaters.theaters',theaterId:t.id,materialEvents:t.materialEvents,at:t.lastMaterialAt}}));
}
