import {planetaryDepletionNews} from './planetary-departure-pressures.js';
import {PLANETARY_THEATERS} from './planetary-theater-content.js';
import {planetaryMilestoneNews} from './planetary-milestone-news.js';
const rows=x=>Array.isArray(x)?x:[],n=x=>Number.isFinite(x)?Math.max(0,x):0;
// A human witness noticing the organism is not the organism observing a human
// factory or journey. Do not publish internal enemy economy as omniscient news.
// Only a dated, explicitly observed departure proves the departure below.
function reportable(s,e){
 if(!Number.isFinite(e.at)||e.at>s.elapsed)return false;
 if(e.kind.startsWith('human-')||e.kind==='coalition-arrived'){
  if(!['human-evacuate','human-retreat','human-reinforce'].includes(e.kind))return false;
  const f=rows(s.planetaryWar?.formations).find(f=>f.id===e.formationId);
  return f?.playerObservedDepartureAt===e.at;
 }
 return true;
}
export function planetaryNews(s){const war=rows(s.planetaryWar?.events).filter(e=>reportable(s,e)).slice(-20).map(e=>{const place=PLANETARY_THEATERS.find(t=>t.id===(e.theaterId||e.toTheaterId))?.name||'A connected front',people=Math.floor(n(e.personnel)).toLocaleString('en-US');const copy={
 'swarm-captured':['Living captives are brought behind the front',`${Math.floor(n(e.people)).toLocaleString('en-US')} people were taken alive behind a boundary that was itself alive. They were captives, not rescued passengers. Their fate after capture belongs to later records.`],
 'captives-escaped':['Captives escape failing custody',`${Math.floor(n(e.people)).toLocaleString('en-US')} people escaped the failing enclosure at this recorded moment. They passed beyond the failing boundary. This report ends there.`],
 'swarm-recon':['The swarm searches the occupied theater','Dedicated infiltration bodies leave their other duties to locate nearby settlements and defended contact grounds.'],
 'swarm-recon-arrived':['Settlements emerge from the survey',`${Math.floor(n(e.contactCount)).toLocaleString('en-US')} contact grounds have been located by the arriving reconnaissance tissue. The scouts have found them. They still have to return.`],
 'swarm-recon-returned':['The scouts rejoin the organism','The surviving scouts have returned. Places that were beyond your reach now have positions on your map.'],
 'swarm-recon-withdrawn':['The survey is abandoned','The reconnaissance body turns back. The unfinished search leaves places you still cannot see.'],
 'swarm-recon-defeated':['The reconnaissance body is lost','The scouts could not return. The anatomy sent ahead will not rejoin you.'],
 'human-interdict':['A patrol moves against the living supply line','The regional command has paid for an interdiction patrol against a witnessed route or feeding frontier. Its arrival can interrupt cargo, expose developing tissue and prevent repairs.'],
 'human-scorch':['Defenders prepare to deny the harvest','A supplied formation commits conventional stores to destroying threatened organic sources. The ground is not recorded as burned until that operation completes.'],
 'human-deployed':['National forces deploy',`${people} personnel have been equipped and supplied from surviving regional production and reserves. These are people withdrawn from civilian work to hold a line. Their equipment and supplies come from the same finite economy that must keep households alive.`],
 'swarm-assault':['The living front advances',`${Math.floor(n(e.massKg)).toLocaleString('en-US')} kg of your body moves toward this ground. To you, what lies ahead can become food and further reach. To anyone in its path, it is the place they would have to leave.`],
 'swarm-won':[n(e.securedAreaKm2)>0?'A bounded foothold is secured':'The paid operation reaches its objective',`${n(e.securedAreaKm2)>0?n(e.securedAreaKm2).toLocaleString('en-US')+' km² was secured by this operation.':'The operation reached its objective; no new ground was secured.'} People and resistance may remain in this region.`],
 'swarm-withdrawn':['The swarm withdraws from the approach',e.reason||'Surviving tissue disengages. Lost anatomy and spent supply do not return with it.'],
 'human-evacuate':['Evacuation columns depart',`${Math.floor(n(e.people)).toLocaleString('en-US')} residents leave with a supplied escort, putting distance between their homes and the advancing body. Their destination has not received them yet. The road ahead is still part of the danger.`],
 'human-retreat':['Defenders abandon the forward line','Surviving personnel and carried equipment withdraw toward a neighboring supply base.'],
 'human-reinforce':['Reinforcements leave their home front','A formation leaves to reinforce another region. The same personnel and equipment cannot protect both places; the sending front must go on without them.'],
 'human-arrived':['The column reaches its destination','The column and its surviving passengers have reached the receiving front.'],
 'coalition-arrived':['Allied reinforcements arrive',`${people} surviving personnel and their carried equipment have reached the receiving front. Their original region no longer has that formation.`],
 'human-returned':['The evacuation turns back','The destination could not receive the column. Its surviving travellers have returned to their actual source.'],
 'feeding-interdicted':['Defenders strike the feeding frontier',`${Math.floor(n(e.lostKg)).toLocaleString('en-US')} kg of exposed anatomy was destroyed by a supplied patrol. The feeding edge has been cut back. Your next advance depends on what survived and what can still reach it.`],
 'corridor-strike-held':['The guard takes the strike',`${Math.floor(n(e.lostKg)).toLocaleString('en-US')} kg of tissue assigned to corridor guard was destroyed before the strike reached the artery. ${n(e.remainingStrikeKg)>0?'Part of the strike passed through to the route.':'The strike spent itself in the guard tissue. The artery was spared this blow.'}`],
 'artery-interdicted':['A living supply route is struck',`${Math.floor(n(e.lostKg)).toLocaleString('en-US')} kg of artery tissue was destroyed. The artery opens along the supply line. Food and repair tissue must cross the wound; cargo still on the route remains exposed.`],
 'human-scorched':['Defenders burn the feeding ground',`${Math.floor(n(e.amountKg)).toLocaleString('en-US')} kg of accessible organic source was destroyed in a paid denial operation. It cannot feed the organism. Denying it also leaves less living ground behind the defense.`],
 'human-production-collapsed':['Regional production falls silent','Military production has stopped. The remaining workers, machinery and supplies cannot keep it running.'],
 'human-production-resumed':['Supply works resume output','Surviving workers and real inputs have restarted output for the defense. A resumed shift is not a restored country.'],
 'swarm-clearance-authorized':['You authorize repeated pursuit','You authorize attack after attack against the local defenses you can find, until the standing limits stop you. For the people holding those positions, the first assault need not be the last.'],
 'swarm-clearance-held':['Further pursuit is held','You stop sending fresh pursuit. Those already on the road still have to return. Silence at this front does not undo what happened there.'],
 'swarm-clearance-loss-limit':['The pursuit reaches its loss limit','The losses have reached the limit you set. Further attacks stop; surviving tissue must find its way back. The ground beyond the front remains beyond your grasp.'],
 'swarm-clearance-sortie':['Another pursuit leaves the body','Another detachment leaves to pursue a surviving local defense. The organism can send another body; the defenders must face another approach.'],
 'paid-breach-opened':['A temporary opening is cut','Infiltration tissue has cut a temporary opening in the approach. The position beyond it is still contested. The opening was made for the next part of you to enter.'],
 'feint-exposed':['The false front is exposed','Local investigation has exposed the feint. The misleading front is still made of your flesh, but it no longer has the same hold on the defenders’ attention.'],
 'isolated-body-resupplied':['An isolated body receives its supply','Supply has reached the isolated tissue. The part of you that was cut off can continue here. Separation alone did not make it safe to wait for you to die.'],
 'native-force-interdicted':['A local defense is struck','The operation struck a local defense. Its position was one obstacle between your body and the ground beyond, not the whole human world.'],
 'swarm-defeated':['A living invasion front is destroyed','This part of the invasion could not sustain the fight. The body sent to take the ground has been destroyed.']};const c=copy[e.kind];if(!c)return null;const human=e.kind.startsWith('human-')||e.kind==='coalition-arrived';return {at:e.at,place,title:c[0],message:c[1],channel:human?'observed-human-report':'body-record',sourceLabel:human?'Observed departure':'Body record'};}).filter(Boolean);return [...war,...planetaryMilestoneNews(s),...planetaryDepletionNews(s)].sort((a,b)=>a.at-b.at).slice(-20);}
