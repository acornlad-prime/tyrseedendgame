// Authored finite source-shaped boundaries; not earned campaigns or restore fixtures.
export function sample(trigger,id='sa_southern'){
 const s={elapsed:1000},api={planetaryCognitionComponents:()=>({homeComponentId:'home',byHolder:{[id]:'away'}})};
 const stage=['cortex','senses','predation','circulation'].includes(trigger)?trigger:'cortex';
 const c={theaterId:id,startedAt:0,livingKg:100,targetKg:100,workKg:200,mineralKg:20};
 const p={fuelKg:10,lostKg:0,receipts:[{id:'paid-'+id,theaterId:id,at:0,purpose:'planetary-awakening:'+stage}]};
 const r={id:stage,mode:'active',components:[c]};
 if(['cortex','senses','predation','circulation','developing','repair','damaged','scaffold','local','reclaim','disconnected','starving'].includes(trigger)){
  s.planetaryAwakening={stages:[r],pools:{[id]:p}};
  if(trigger!=='disconnected')api.planetaryCognitionComponents=()=>({homeComponentId:'home',byHolder:{[id]:'home'}});
  if(trigger==='developing')c.workKg=0;
  if(trigger==='repair'){c.pendingRepair={livingKg:1,workKg:0,startedAt:900,receiptId:'repair-'+id};p.receipts.push({id:'repair-'+id,theaterId:id,at:900,purpose:'planetary-awakening:cortex'});}
  if(trigger==='damaged'){c.livingKg=80;p.lostKg=20;}
  if(trigger==='scaffold')c.scaffoldDamagedKg=1;
  if(trigger==='local'||trigger==='reclaim')r.mode=trigger;
  if(trigger==='starving')p.fuelKg=0;
 }
 if(trigger==='anchor')s.planetarySubstrate={nodes:{[id]:{theaterId:id,orders:[{id,kind:'reconfigure',status:'completed',completedAt:20}],fixedScaffolds:[{orderId:id,preparedKg:10}]}}};
 if(trigger==='departure'||trigger==='arrival')s.planetaryLunar={expeditions:[{id,theaterId:id,initialHullOrganicKg:100,departedAt:10,status:trigger==='arrival'?'arrived':'travelling',arrivedAt:trigger==='arrival'?610:null}],assets:trigger==='arrival'?[{sourceExpeditionId:id,kind:'landing',completedAt:610}]:[]};
 if(trigger==='returned')s.planetaryAwakening={hunt:{sorties:[{id,status:'returned',startedAt:0,endedAt:800,loans:[{returnedKg:10}]}]}};
 if(trigger==='consumed'||trigger==='incorporated')s.lifeAccount={receipts:[{sourceSystem:'test-native-receipt',sourceId:id,eventId:'outcome',at:100,people:2,outcome:trigger==='consumed'?'consumed':'unified-living'}]};
 if(trigger==='artery')s.planetaryMetabolism={links:[{id,fromId:id,toId:'eu_central',lostKg:1,createdAt:10}]};
 if(trigger==='fieldHunger')s.planetaryMetabolism={lastTickAt:1000,nodes:{[id]:{roles:{feeding:10},fuelKg:0,operatingFactor:0}}};
 return {s,api};
}
