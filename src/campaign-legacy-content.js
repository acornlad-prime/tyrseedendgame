/** Family correspondence belongs to existing minds. Text is derived from real
 * bodies, founding records and the answers already in their own account. */
export const LEGACY_ARCS = Object.freeze([
 {id:'voice',name:'A voice of her own',stages:['The name beneath the instructions','Her first counterproposal','What the new voice actually built']},
 {id:'promise',name:'The promise under strain',stages:['What, exactly, did you promise?','A promise needs a material answer','The difference between a promise and a delivery']},
 {id:'boundary',name:'The distance between hearts',stages:['A door she can close','A visit across the boundary','The shape of coming back']},
 {id:'obligation',name:'What one generation owes another',stages:['The third name in the letter','Who pays the second half?','What arrived, and what did not']},
]);
export const LEGACY_SCENES = Object.freeze(LEGACY_ARCS.flatMap((a,i)=>a.stages.map((title,j)=>({index:i*3+j,arc:a.id,arcName:a.name,title,closing:j===2}))));
export const legacyAt=(s,id)=>s.sites?.find(x=>x.id===id);
export const legacyMind=(s,id)=>s.campaign?.daughters?.find(x=>x.id===id);
export const legacyLiving=d=>!!d&&['entrusted','independent'].includes(d.status);
const recent=(s,id,index)=>(s.campaignLegacy?.records||[]).find(r=>r.daughterId===id&&r.index===index);
const birth=(s,p)=>s.descendants?.records?.find(r=>r.id===p.originId);
export function legacyOpening(s,p){
 const b=birth(s,p),place=legacyAt(s,p.siteId)?.name||p.siteId;
 return b?`She was materially born at ${place}: ${b.fee} biomass paid for differentiation, ${b.capital} for her own nerve chamber, and ${b.provision} became her starting reserve. She woke in a body already grown, with inherited instructions for ${b.inheritance.priority}, ${b.inheritance.natives} relations, and ${b.inheritance.autonomy} autonomy.`:`She first appears in this account with entrusted authority at ${place}. The body and daughter already existed when you entrusted them with authority. No new birth was funded. The first mandate entered here was ${p.mandate}.`;
}
export function legacyLetterBody(s,p,t,outcome=''){
 const d=legacyMind(s,t.daughterId),name=d?.name||t.daughterId,place=legacyAt(s,t.siteId)?.name||t.siteId;
 const voice=recent(s,t.daughterId,0),work=recent(s,t.daughterId,1),promise=recent(s,t.daughterId,3),boundary=recent(s,t.daughterId,6),obligation=recent(s,t.daughterId,9);
 const inherited=birth(s,p),origin=legacyOpening(s,p),policy=`Your present government is ${t.mind} and ${t.authority}; its feeding policy is ${t.feed}.`;
 const own=`${name} writes from her actual holding at ${place}. She currently ${t.status==='independent'?'governs independently':'holds entrusted decision authority'} and follows a ${t.mandate} mandate.`;
 const disagreement=t.feed==='consume'&&t.mandate!=='expand'?'You ask her to preserve living ground while she watches your own body consume it. She has put the two instructions side by side and asks which you intend to keep.':t.authority==='rule'?'She asks where she can refuse you if your government claims authority to rule others. She wants an answer that will still hold when you disagree.':t.mind==='commonwealth'?'She wants to know which rights a member of your commonwealth can exercise separately. She has left space for them beneath the name.':'With the older mind still setting the terms, she asks what part of the work she can choose for herself.';
 const sister=legacyMind(s,t.otherId),sisterPlace=legacyAt(s,t.otherSiteId)?.name||t.otherSiteId;
 const peer=(s.campaignRivals?.lives||[]).find(x=>x.actorId===t.daughterId);
 const peerText=peer?` Her separately recorded plans also name ${String(peer.agendaId).replaceAll('_',' ')}. You have made no new commitment toward those plans.`:'';
 const beginning=inherited?`She was born at ${legacyAt(s,p.siteId)?.name||p.siteId}, inside tissue you had grown before she woke. Her nerve chamber was paid for, and a starting reserve was left in her keeping. She remembers the instructions beside that gift: ${inherited.inheritance.priority}, ${inherited.inheritance.natives} relations with the people around her, and ${inherited.inheritance.autonomy} autonomy.`:`You entrusted her with a living region at ${legacyAt(s,p.siteId)?.name||p.siteId}. Responsibility for the place came first; she had to learn who she would be while carrying it. Her earliest recorded work was to ${p.mandate==='shelter'?'shelter the people there':p.mandate==='expand'?'find room to grow':'cultivate the ground'}.`;
 switch(t.index){
 case 0:return `${own}

${beginning}\n\n“I can still feel the instructions I woke with,” she writes. “You had already finished giving them when I began to hear them.” ${inherited?.inheritance.autonomy==='bound'?'She has drawn a line beneath bound and left a wide margin there for your answer.':inherited?'Her beginning was free. She asks what you expected to happen when she began using that freedom.':'Beside the old words as if you were me, she has written her own name, then crossed out the instruction.'}

${disagreement} She asks you to name something you would leave in her care even knowing she might choose another use for it.`;
 case 1:return `${own}

She returns to your answer: ${voice?.choiceId==='recognize'?'you recognized her independence':voice?.choiceId==='redirect'?'you redirected the work she had chosen':voice?.choiceId==='compact'?'you asked for an agreement between your separate homes':voice?.choiceId==='withdraw'?'you let the old claim of passage end':'you left reserves in her keeping without requiring another right in exchange'}. Now she sends a drawing. ${t.mandate==='expand'?'She has traced branches carrying power toward the ground where she hopes to grow.':'She has traced loops that circulate water through the ground she intends to protect.'}\n\nTwo plans cover the page: water in one, power in the other. She asks you to read the lines she drew before offering to redraw them. ${voice&&['recognize','endow'].includes(voice.choiceId)?'Beside the plans, she has marked how she could tend a wound with material saved in her own body.':''}\n\nUnder her signature she leaves a space for the work you are willing to share. The rest of the drawing remains in her hand.`;
 case 2:return `${name} returns the drawing with the corrections still visible. The unsuccessful parts have been marked rather than removed. ${outcome}

${work?.choiceId==='repair'?'She has circled the repaired tissue and entered the reserve she spent beside it. “I had enough for this part,” she writes.':'The drawing carries both signatures at the same level, hers beside yours.'}\n\nShe asks you to keep this version, with the work she chose recorded on it. No further question follows. You fold the letter with its return address facing outward.`;
 case 3:return `${own}\n\nThe first drawing returns with her letter. Repeated folding has softened one corner. ${disagreement}\n\nShe asks which future you offered: a place that would continue living, or a place that would continue supplying you. ${work?.receipt?.kind==='agreement'?'She marks the undertaking you began together, including unfinished sections and work that failed. Those marks are part of her question.':'She marks the tissue she repaired from her own stores. The wound has closed; she asks what she should rely on if another opens.'}\n\nBelow the drawing she has left room to enter a change in your work, a contribution, or a claim you will release. She is waiting to see which you can do.`;
 case 4:return `${own}

Your answer to the dispute was ${promise?.choiceId==='release'?'to let the named shared agreement end':promise?.choiceId==='compensate'?'to pay what the broken agreement required':promise?.choiceId==='cultivate'?'to change the way you feed':'to put more of your reserves in her care'}. She has copied it into the margin beside the question it answered.\n\n${promise?.choiceId==='release'?'She begins drawing a different project on the next sheet. She would consider working together again, provided the new account keeps the date and cause of the earlier break.':'On the next sheet she draws a station at each end of a route. She wants material to be able to travel either way, so her home can send help as well as wait for it.'}\n\nBeneath the drawing she lists a smaller possibility: a parcel you can spare, for her to use as she decides. She asks you to commit only what you can deliver.`;
 case 5:return `${name} lays the second promise beside the account of what followed it. ${outcome}\n\nThe earlier disagreement is still there in the margin. She writes that she had wanted a promise she could rely on without being asked to forget why she doubted it.\n\nShe has dated the new account and signed it. You can see the attempts to continue together in the order they happened.`;
 case 6:return `${own}\n\nShe has drawn the same doorway from inside and outside. ${t.status==='independent'?'Between the two homes she draws a passage, then a possible closure across it. She can discuss either. If you want to ask about coming back, she asks you to address that question to her, the mind living at the other end.':'Her sketch outlines the boundary of her home. She asks how she will recognize a visit if your authority never leaves the place between visits.'}

${disagreement}${peerText}\n\nAt the end she recalls waking for the first time. She remembers what you gave her then and asks you to consider what she is asking for now.`;
 case 7:return `${own}

${boundary?.choiceId==='recognize'?'Her next letter carries the address that recognition placed beyond your command.':boundary?.choiceId==='compact'?'Beside her copy of the compact she has drawn the door its terms concern.':boundary?.choiceId==='withdraw'?'Although the former passage has closed, another letter reaches you from her home.':'She records the endowment, then asks again who has the right to enter her home.'}\n\nShe asks that you arrange a visit with her before coming. There may be a passage to negotiate, a parcel she can spare, or another gift she can receive on her own terms.\n\nThe letter gives you ways to approach. At the end of each, she has left room for her answer.`;
 case 8:return `${name} puts her address at the head of the page once more. ${outcome}

${d?.status==='independent'?'She still governs that address independently. Neither passage rights nor a parcel delivered to your heart transferred it to you.':d?.status==='integrated'?'By her choice, command has joined with yours. You keep the letters under the separate name she signed.':d?.status==='lost'?'No living heart remains at that address. You retain the name and leave the place for a reply empty.':'Her authority remains entrusted on its existing terms. The gift made no change to that arrangement.'}\n\nYou read again her request that coming back be something chosen between you. The record of your answer remains attached to that request.`;
 case 9:return `${own}

${sister?`There is a third name on the page: ${sister.name}, who governs ${sisterPlace}. She writes that a sister has a home and decisions of her own, and should be able to ask for help without surrendering either. ${name} asks you to send that sister a parcel. If it arrives, she offers a parcel from her own stores back toward your heart.`:'She writes about what you provided before she woke and asks where that contribution’s claim on her future ends. There is no second living daughter to receive a parcel here. The question concerns what passes between her home and yours.'}

There is another possibility: help ${name} herself. She speaks only for her own home. At the foot of the page she asks you to leave the recipient room to decide what accepting the help means.${peerText}`;
 case 10:return `${own}

${obligation?.choiceId==='sister-aid'?`She asks what happened to the parcel for ${legacyMind(s,obligation.otherId)?.name||obligation.otherId}. ${outcome} If the parcel reached her sister, she is ready to discuss sending the return she offered.`:`She asks what happened to the first parcel between generations. ${outcome} She asks whether to send a return or pass another parcel onward.`}\n\nShe wants to know when the obligation will be complete. She does not want an entry for a gift to remain open until it governs everything the recipient does.\n\nHer proposal names two journeys with an end to each. Any later journey will need its own agreement.`;
 case 11:return `${name} places the two letters together for you to read. ${outcome}\n\nYou offered help across a generation. She considered what she could send in return. The route between your homes could carry the material, hold it up, or fail beneath the journey.\n\nBelow her signature she has entered both names separately, with space between them. She asks you to preserve them that way.`;
 default:return '';
 }
}
