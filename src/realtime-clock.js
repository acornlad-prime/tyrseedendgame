// Unsaved foreground work owed to the simulation. This is not game time:
// only the engine may turn it into native microsteps and advance elapsed.
export function createRealtimeClock(){
  let last=null,active=false,speed=null,identity=null,pending=0,generation=0;
  return {
    observe(now,next){
      const same=active&&next.active&&speed===next.speed&&identity===next.identity;
      if(same&&last!==null)pending+=Math.max(0,now-last)/1000;
      else {pending=0;generation++;}
      last=now;active=next.active;speed=next.speed;identity=next.identity;
    },
    reset(){generation++;last=null;active=false;speed=null;identity=null;pending=0;},
    available(){return {seconds:active?pending:0,generation};},
    consume(seconds,expectedGeneration){
      if(!active||generation!==expectedGeneration)return false;
      pending=Math.max(0,pending-seconds);return true;
    },
    advance(run){
      if(!active)return;
      // Exactly one call per browser turn. The engine consumes only the time
      // needed for one native step, leaving the rest for later input turns.
      const consumed=run(pending);
      pending=Math.max(0,pending-consumed);
    },
  };
}
