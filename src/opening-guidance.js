import {firstContactView} from './first-contact.js';
/** Contextual guidance is saved per life, never a purchase or simulation reward. */
export const OPENING_LESSONS = ['awakening','first-organs','first-senses','first-contact','colony-flow','staged-orders'];
export function createOpeningGuidance(){return {version:1,seen:[],dismissed:false};}
export function restoreOpeningGuidance(raw,s={}){
 if(raw && raw.version===1) return {version:1,seen:[...new Set((Array.isArray(raw.seen)?raw.seen:[]).filter(x=>OPENING_LESSONS.includes(x)))],dismissed:raw.dismissed===true};
 // Existing established bodies do not receive obsolete onboarding on load.
 const established=Object.values(s.organs||{}).some(n=>n>0)||(s.campaign?.act||1)>1;
 return {...createOpeningGuidance(),seen:established?[...OPENING_LESSONS]:[]};
}
export function nextOpeningLesson(s){
 const g=s.openingGuidance;if(!g||g.dismissed||s.ending||(s.campaign?.act||1)>1)return null;
 const seen=new Set(g.seen),stage=s.microbialOrigin?.stage||'emerged';
 if(stage!=='emerged'&&!seen.has('awakening'))return 'awakening';
 if(stage==='emerged'&&!seen.has('first-organs'))return 'first-organs';
 if(stage==='emerged'&&s.organs?.senses&&!seen.has('first-senses'))return 'first-senses';
 if(stage==='emerged'&&(s.flags?.encounter||s.communityHunting?.cases?.some(c=>c.status!=='opportunity'&&!c.external))&&!seen.has('first-contact'))return 'first-contact';
 return null;
}
export function markOpeningLesson(s,id){if(!OPENING_LESSONS.includes(id))return false;s.openingGuidance??=createOpeningGuidance();if(!s.openingGuidance.seen.includes(id))s.openingGuidance.seen.push(id);return true;}
export function openingLesson(s,id){
 const place=s.sites?.find(t=>t.id===(s.microbialOrigin?.siteId||s.selectedSite));
 const location=place?.name||'your birthplace';
 const lessons={
 awakening:{title:'Find food before you grow',body:`You are a dormant cell in the ice at ${location}. Thaw, then choose a nutrient film. Everything you grow must come from somewhere.`,steps:['Stored food pays for growth. Living tissue is what you have already become.','After awakening, inspect nearby patches. Food, oxygen, salt and light favor different metabolisms and body shapes; each change spends stored food.','Feeding continues without repeated clicks. Light offsets energy demand, never creates free food. Other cells can become food or paid living adaptations. Time is paused while this explanation is open.','Cell-stage hazards remove growth rather than end this life. Free rest and trace feeding provide recovery. After emergence, sustained power failure can destroy tissue; losing the last viable heart without another survival route ends this life.'],tab:'body',action:'Inspect my food and growth'},
 'first-organs':{title:'Choose your first organs',body:'Your small body still gathers food through its original film. A feeding tendril improves intake; listening tissue reveals nearby opportunities and gives earlier warnings.',steps:['The food rate is what enters your reserve each second. Open the food account to see its source.','Check power before adding organs. Work attention sets how much you can do at once; exposure tells you what humans can notice.','Compare a feeding tendril with listening tissue. Construction spends local food, takes time, and creates the organ only when finished.'],tab:'body',action:'Compare organ choices'},
 'first-senses':{title:'Use your new senses',body:'Your new tissue listens beyond the body. It can find nearby places and hear an attack coming. Send a scout to reach what it finds.',steps:['Grow a Farwalker scout to carry your senses beyond this body, then open Territory and choose an adjacent place to explore.','Check the requirements for exploration or roots before committing food.','Return to Organism to build more anatomy. Patterns develops capabilities once you have a nerve chamber.'],tab:'map',action:'Inspect nearby territory'},
 'first-contact':{title:'Humans can respond',body:'Someone has met you. What they saw, and whether they returned, will matter. Exposure measures the traces you leave.',steps:['The detection strip remains visible above the page. Open it to see your exposure, known threats and countermeasures.','Before contact, concealment can break a feeding trail at a real harvesting cost. A missing-person search can lose an unlocated trail, but lowering exposure never erases a witnessed location.','Chronicle keeps the consequences. If you consumed the visitor, it records both the food and the death.'],tab:'body',action:'Review my exposure'}
 };
 if(s.microbialOrigin?.version===4){
  lessons.awakening.steps[1]='After awakening, food use changes oxygen, waste and nearby life. Read the current pressure first, then compare metabolism, shape or patch as a response. A colony can divide its real tissue among digestion, transport, protection and sensing.';
  lessons.awakening.steps[2]='Feeding continues without repeated clicks. Light offsets energy demand, never creates free food. Paid tissue remodeling takes time; balanced tissue does not gain specialization just by waiting. You may emerge early or stay to develop useful functions. Time is paused while this explanation is open.';
  lessons['first-organs'].steps[0]='The cellular body you kept is shown above your organ choices. Its tissue shares change food intake, energy maintenance, traces, defense and sensing. Compare those lasting strengths and costs before choosing anatomy.';
  lessons['first-contact'].steps[0]='Your retained protective and sensory tissue still affects traces, defense and detection. Check the cellular template beside your anatomy, then review the visible detection strip for the current threat.';
 }
 return lessons[id]||lessons[s.microbialOrigin?.stage==='emerged'?'first-organs':'awakening'];
}
export function survivalExplanation(s){
 return s.microbialOrigin?.stage && s.microbialOrigin.stage!=='emerged' ? 'Cell-stage hazards remove growth rather than end this life. Use free rest and trace feeding to recover; scarce food can slow development.' : 'After emergence, sustained maintenance failure can destroy a body. A surviving heart or other valid survival route can preserve the life; losing the last one ends it. Empty food alone is not the defeat condition.';
}
export function detectionStatus(s,view={}){
 const d=s.actors?.directorate||{},exposure=Math.max(0,Math.min(100,Number(s.exposure)||0));
 let located=d.awareness===true||(d.knownSites||[]).length>0;
 const late=!!s.campaign?.path&&(s.campaign?.act||1)>=3;
 let label=d.defeated?'Response stood down':d.assault>0?'Attack being prepared':located?'Located':d.investigation>0?'Search underway':exposure>=35?'Traces accumulating':'Not located';
 let detail=d.defeated?'The regional response has stood down. Other human groups may still act.':d.assault>0?`An armed response is being prepared: ${Math.ceil(d.assault)} seconds remaining. Prepare defenses or a surviving second heart.`:located?'Humans know a location. Concealment cannot erase that knowledge; protect your tissue and preserve a route to survive.':d.investigation>0?`A funded investigation is underway: ${Math.ceil(d.investigation)} seconds until it identifies a target. Lowering exposure does not cancel a search already committed.`:exposure>=35?'You have left enough traces to follow. Humans can investigate once they have the supplies. Conceal the feeding edge or prepare to fight.':'They have not found you. Concealment buys time to grow; faster feeding leaves more traces.';
 let contact=firstContactView(s);
 if(contact&&!d.assault&&!d.defeated){label=contact.label;detail=contact.detail+' '+contact.counterplay;}
 const model=view.communityHunting, owner=s.communityHunting;
 const cases=model?.cases||owner?.cases||[], armed=(model?.armedResponses||owner?.armedResponses||[]).filter(r=>r.status==='committed');
 const current=cases.find(c=>c.id===s.event?.caseId)||cases.find(c=>c.bodySiteId===s.selectedSite&&['opportunity','contact'].includes(c.status))||cases.find(c=>['opportunity','contact'].includes(c.status));
 const searches=cases.filter(c=>c.status==='search'&&c.searchRemaining>0);
 const localKnown=cases.some(c=>c.locationKnown||c.evidence?.witness>0||c.status==='located')||(owner?.communities||[]).some(c=>c.knownBodySiteIds?.length);
 const recurring=!!owner && (cases.length>0||!contact);
 let investigation=Math.max(0,d.investigation||0),assault=Math.max(0,d.assault||0);
 if(recurring){
  contact=null;located=located||localKnown;investigation=searches.length?Math.min(...searches.map(c=>c.searchRemaining)):Math.max(0,d.investigation||0);
  assault=Math.max(0,d.assault||armed[0]?.remaining||0);
  label=armed.length?'Community armed response':assault>0?'Armed response underway':searches.length?'Community search underway':investigation>0?'Search underway':located?'A body is known':current?'A local hunting route':'Communities remain watchful';
  detail=armed.length?`A community has paid for ${armed.length} armed deployment${armed.length===1?'':'s'}. Defeating an earlier expedition does not cancel this response. Review the exact threatened body and preserve a surviving heart.`:assault>0?'An existing funded armed response is approaching. Review its exact target; local concealment cannot cancel the commitment.':searches.length?`${searches.length} funded search${searches.length===1?' is':'es are'} following physical evidence. Missing people remain recorded; clearing residue cannot erase a witness or refund response supplies.`:investigation>0?'An existing funded investigation is underway. New local routines do not cancel it; inspect the responding institution and its target.':located?'A community knows at least one exact body. Concealment does not erase that knowledge, and a relocated heart remains a separate location.':current?'Inspect this community’s actual route, group, check-ins and paid preparations before inviting contact. Other cases and missing people persist between hunts.':'A new routine requires real people, a reachable body and time. Communities retain their records and funded precautions; a quiet interval is not a reset.';
 }
 if(s.event?.id==='assault'){label='Armed team at your body';detail='The attack is here. Time is paused for the confrontation. Concealment is too late for these attackers.';}
 else if(s.event?.id==='community-hunt'){label='People at the feeding route';detail='Time is paused for this encounter. Capture keeps them alive. Processing kills them; their bodies must then pass through digestion.';}
 else if(late&&!recurring){label='Wider human response';detail='Regional stealth is no longer the whole conflict. Review Human front for human responses and Operations for orders.';}
 return {label,detail,exposure,located,investigation,assault,contact,recurring,currentCaseId:current?.id||null};
}
