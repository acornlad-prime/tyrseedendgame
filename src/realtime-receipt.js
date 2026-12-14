// One-use acknowledgement of an already published native snapshot. This store
// does not schedule work, advance time, or decide whether main accepts a result.
export function createRealtimeReceiptStore(){
 let receipt=null;
 return {
  publish(id,value){receipt={id,value};},
  take(id){const current=receipt;receipt=null;return current&&current.id===id?current.value:null;},
  clear(){receipt=null;}
 };
}
