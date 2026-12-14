import {compactOperationsView} from './display-projection.js';
import {displayStateFor} from './display-state.js';
import {getDisplayView,ENGINE_BUILD} from './engine.js?v=20261024-pacing43';

// This worker owns only an isolated display snapshot. It never advances time,
// performs actions, writes saves, or sends a state back for authority adoption.
// Immutable display rows can share same-report allocations without constructing
// independent native quote rows and then interning them again after the fact.
self.onmessage=({data})=>{
  const {id,state,options,requestSignature,snapshotRevision}=data;
  try{
    const phases=[],started=performance.now(),view=getDisplayView(state,{...options,immutableDisplay:true,profile:(phase,ms)=>phases.push({phase,ms})}),projectionMs=performance.now()-started;
    const display=displayStateFor(state,view,options?.displayRequest);
    self.postMessage({id,state:display.state,displayStateMode:display.mode,view:display.mode==='compact'?compactOperationsView(view):view,requestSignature,snapshotRevision,projectionMs,engineBuild:ENGINE_BUILD,phases:phases.sort((a,b)=>b.ms-a.ms).slice(0,12)});
  }catch(error){
    self.postMessage({id,requestSignature,snapshotRevision,error:error?.message||'The world report could not be prepared.'});
  }
};
