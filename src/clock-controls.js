// Bounded work holds the ordinary clock paused between native worker slices.
// Its UI activity therefore cannot be inferred from state.paused alone.
export function clockControls(state,{nextAdvance=null,waitingFor=null,blocked=false}={}){
 if(!blocked&&nextAdvance)return {status:'ADVANCING TO NEXT EVENT',label:'Stop advancing',paused:false};
 if(!blocked&&waitingFor)return {status:waitingFor.action==='advance-until-step'?'ADVANCING TO CHOSEN CONDITION':'ADVANCING SELECTED WORK',label:waitingFor.action==='advance-until-step'?'Pause bounded advance':'Stop waiting',paused:false};
 return {status:state.paused||blocked?'TIME SUSPENDED':'THE WORLD IS TURNING',label:state.paused||blocked?'Resume':'Pause',paused:state.paused||blocked};
}

// Native decision handlers may resume their ordinary clock. A bounded run is
// an explicit promise to stop, so keep that intent until an explicit Resume.
// Identity scoping prevents an imported/new life from inheriting this latch.
export function createBoundedClockIntent(){
 const held=new WeakSet();
 return {
  hold(state){held.add(state);},
  afterCommand(state,action,result){
   if(!result?.ok)return;
   if(action==='pause'&&!state.paused){held.delete(state);return;}
   if(held.has(state))state.paused=true;
  },
 };
}
