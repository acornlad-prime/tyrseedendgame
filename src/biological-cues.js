/** Ephemeral sound triggers over the player's own dated outcomes. Never a save owner. */
const rows=x=>Array.isArray(x)?x:[];
const n=x=>Number.isFinite(x)?Math.max(0,x):0;
function events(s){return [
 ...rows(s.hiddenBodies?.bodies).flatMap(b=>rows(b.events).filter(e=>e.kind==='emergence').map(e=>({kind:'rupture',id:`rupture:${b.id}:${e.at}`,at:e.at,message:'The concealed exterior ruptures.'}))),
 ...rows(s.forces?.molting?.shells).map(r=>({kind:'molt',id:`molt:${r.id}`,at:r.createdAt,message:'The shed armor remains at the body’s former position.'}))
].filter(e=>Number.isFinite(e.at)&&e.at<=n(s.elapsed));}
export function createBiologicalCueTracker(initial={}){
 let seen=new Set(events(initial).map(e=>e.id)),lastElapsed=n(initial.elapsed),lastSerial=n(initial.serial),previous=null;
 function reset(s){seen=new Set(events(s).map(e=>e.id));lastElapsed=n(s.elapsed);lastSerial=n(s.serial);previous=null;}
 function update(s,environment,{connected=null}={}){
  if(n(s.elapsed)<lastElapsed||n(s.serial)<lastSerial){reset(s);return [];}
  const all=events(s),out=all.filter(e=>!seen.has(e.id)&&e.at>=lastElapsed);seen=new Set(all.map(e=>e.id));
  const next=environment?{id:environment.id,stage:environment.stage,working:environment.active===true,connected:typeof connected==='boolean'?connected:null}:null;
  if(previous&&next&&previous.id===next.id&&n(s.elapsed)>lastElapsed){
   const cue=(kind,message)=>out.push({kind,id:`${kind}:${next.id}:${s.elapsed}`,at:s.elapsed,message});
   if(next.stage==='exhausted'&&previous.stage!=='exhausted')cue('depletion','The selected source is exhausted.');
   else if(next.working&&!previous.working)cue('intake','The selected feeding surface is working.');
   if(previous.connected===true&&next.connected===false)cue('supplyLost','The selected body’s reported connection is interrupted.');
   if(previous.connected===false&&next.connected===true)cue('restored','The selected body’s reported connection is restored.');
  }
  previous=next;lastElapsed=n(s.elapsed);lastSerial=n(s.serial);return out;
 }
 return {update,reset};
}
