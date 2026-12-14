/** Explicit authored native starting body. Not earned gameplay or pacing.
 * No population, completed operation, occupation, consent or service proof is
 * granted by the segment. Native formation capital is paid by its fixture owner. */
import {createGame} from '../../src/engine.js';
import {anatomy} from './mobility-fixture.js';
import {paidGroup} from './force-fixtures.js';
export function dominionApproachCheckpoint(){
 const s=createGame('hollow',{initializeMicrobial:false});s.campaign.act=4;s.discoveries=['language'];s.actors.directorate.defeated=true;s.flags={encounter:true,echo:true,pactOffered:true};
 s.sites.find(t=>t.id==='hollow').biomass=10000;anatomy(s,'hollow',{cortex:6,solar:2});
 const t=s.sites.find(t=>t.id==='city');Object.assign(t,{owned:true,discovered:true,health:1,biomass:10000});anatomy(s,'city',{heart:1,nursery:1,solar:2,cortex:2,feeder:2});
 paidGroup(s,'colossus','city',{count:1,biomass:100});s.selectedSite='city';return s;
}
