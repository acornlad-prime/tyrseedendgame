import { BODY_SPECIALIZATIONS } from './life-body.js';
import { LIFE_PATHS } from './life-politics-content.js';
import { LIFE_AMBITIONS, LIFE_DISCOVERIES } from './life-world-content.js';
import { lifeStoryEpilogue } from './life-story.js';
const at=(s,id)=>s.sites?.find(x=>x.id===id);
const named=(xs,id)=>xs.find(x=>x.id===id)?.name||id;
const place=(s,id)=>at(s,id)?.name||'an unrecorded place';
/** Completed records and retained anatomy only. No intention becomes history. */
export function lifeExpansionHistory(s){
 const lines=[];
 const layouts=(s.lifeBody?.layouts||[]).filter(r=>at(s,r.siteId)?.owned&&!at(s,r.siteId)?.ruined);
 if(layouts.length)lines.push(`The living anatomy retains ${layouts.slice(0,8).map(r=>`${named(BODY_SPECIALIZATIONS,r.specializationId)} at ${place(s,r.siteId)}`).join('; ')}${layouts.length>8?`; and ${layouts.length-8} further paid arrangements`:''}. These remain actual installed arrangements, with their operating demands.`);
 const scars=s.lifeBody?.scars||[];if(scars.length)lines.push(`${scars.length} anatomical scars or restructurings remain in the atlas. Your birthplace, ${place(s,s.lifeBody.originId)}, remains its named point of origin.`);
 lines.push(...lifeStoryEpilogue(s));
 for(const [id,p] of Object.entries(s.lifePolitics?.projects||{})){
  const title=LIFE_PATHS[id]?.project||id;
  if(p.status==='completed')lines.push(`${title} reached its final recorded milestone. Its named assets, inhabitants and owners retain their separate history.`);
  else if(p.stage>0)lines.push(`${title} reached ${p.stage} recorded milestones; the undertaking remained unfinished.`);
 }
 const paid=Object.values(s.lifePolitics?.policies||{}).filter(p=>p.paid>0);
 if(paid.length)lines.push(`Continuing political commitments received ${Math.floor(paid.reduce((n,p)=>n+p.paid,0)).toLocaleString('en-US')} actual biomass in paid upkeep and support. Changing the configuration did not erase those commitments.`);
 const discoveries=s.lifeWorld?.discoveries||[];
 if(discoveries.length)lines.push(`This life also learned ${discoveries.map(r=>named(LIFE_DISCOVERIES,r.id)).join('; ')} through its recorded paid inquiries.`);
 const ambitions=Object.values(s.lifeWorld?.ambitions||{}).filter(p=>p.stage>0);
 if(ambitions.length)lines.push(`Human institutions built their own futures: ${ambitions.map(p=>`${named(LIFE_AMBITIONS,p.id)} at ${place(s,p.siteId)} reached ${p.stage}/3 funded stages${p.status==='lost'?' before its loss':''}`).join('; ')}.`);
 const y=s.lifeWorld?.young;
 if(y&&y.status!=='unseen'){
  const states={offered:'its first question remained unanswered',guided:'you endowed a nursery with an assigned purpose',questioning:'it refused that assigned purpose and awaited your reply',released:'you paid to leave its future in its own hands',independent:'you funded its independent sanctuary'};
  const assets=(s.lifeWorld.assets||[]).filter(a=>a.ownerId==='young');
  lines.push(`At ${place(s,y.siteId)}, a younger mind encountered you as the older being: ${states[y.status]||'its recorded choice remains'}.${assets.some(a=>a.status==='destroyed')?' Its lost nursery capital was not restored by this ending.':''}`);
 }
 return lines;
}
export function personalExpansionMemory(s){
 const y=s.lifeWorld?.young;if(y&&y.status!=='unseen')return y.status==='questioning'?'You remember the little mind that asked why it had to become what you wanted. Its unanswered refusal belongs in this final quiet.':'You remember being the immense stranger above a younger mind. The terms you actually gave it remain part of what you became.';
 const thread=s.lifeStory?.threads?.find(t=>t.status==='complete');if(thread)return `One completed correspondence stays with you: ${place(s,thread.siteId)} and the encounters that changed what you owed each other.`;
 const completed=Object.entries(s.lifePolitics?.projects||{}).find(([,p])=>p.status==='completed');if(completed)return `${LIFE_PATHS[completed[0]]?.project||completed[0]} is part of this life now. You let its particular people and places remain larger than the milestone.`;
 return '';
}
