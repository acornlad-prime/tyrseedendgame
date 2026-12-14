import {hungerIdentitySummary} from './hunger-narrative.js';
import {microbialOriginHistory} from './microbial-origin.js';
import {hungerHistory} from './hunger.js';
import { evolutionHistory } from './evolution.js';
import { campaignLegacyEpilogue } from './campaign-legacy.js';
import { campaignRivalsHistory } from './campaign-rivals.js';
import { campaignFrontiersHistory } from './campaign-frontiers.js';
import { campaignResidentsHistory } from './campaign-residents.js';
import { campaignCrisesHistory } from './campaign-crises.js';
import { motherQuestionCallback } from './narrative-cohesion.js';
import { STORY_EVENTS } from './story-content.js';
import { experienceWorldHistory } from './experience-world.js';
import { experienceBondsEpilogue } from './experience-bonds.js';
import { experienceFinalesHistory } from './experience-finales.js';
import { lifeExpansionHistory, personalExpansionMemory } from './life-history.js';
import { BLOCS } from './world-content.js';

// A read-only account of executed history. Neither an intention, a live project,
// an imported legacy badge nor a missing record is evidence of an achievement.
const at = (s, id) => (s.sites || []).find(x => x.id === id);
const place = (s, id) => at(s, id)?.name || 'an unrecorded place';
const number = n => Math.floor(n || 0).toLocaleString('en-US');
const party = (s, id) => id === 'player' ? s.name : id === 'mother' ? 'Mother' : id === 'sibling' ? s.sibling?.name || 'Bracken' : (s.campaign?.daughters || []).find(d => d.id === id)?.name || BLOCS.find(b => b.id === id)?.name || id;
const viable = site => site?.owned && !site.ruined && site.health > 0 && (site.core || site.organs?.heart || site.organs?.stellar_heart);
const list = words => words.length < 3 ? words.join(' and ') : `${words.slice(0, -1).join(', ')}, and ${words.at(-1)}`;
const metSora = s => !!s.flags?.pactOffered || (s.story?.records || []).some(r => r.eventId === 'story_unreturned_bottle');
const unique = records => [...new Map(records.filter(Boolean).map(r => [r.id, r])).values()];
// lateComplete freezes this paragraph while its real supply forecast is available.
// A later render or an old save must not infer a maintained planetary achievement.
const planetaryEndingAccount = s => s.ending?.kind === 'inheritance'
  ? (s.ending.body || '').split('\n\n').find(p => p.startsWith('Earth at this ending: ')) || '' : '';

function people(s) {
  const result = [];
  if(s.visitorCustody?.state==='held')result.push('Ilya remains alive in your custody. Her absence from ordinary life is captivity, not a death or a voluntary visit.');
  else if(s.visitorCustody?.state==='incorporated')result.push('Ilya’s living tissue was incorporated into your neural anatomy. Her independent identity ended; the tissue is not a surviving correspondent or a death recorded as consumption.');
  else if (s.flags?.visitorLost) result.push(`Ilya never returned from your first encounter. Her absence belongs to this history.${metSora(s) ? ' Sora carried the record into the conversations that followed.' : ' No later meeting with Sora is recorded.'}`);
  else if (s.flags?.encounter) result.push(`Ilya was the first person to set water beside your roots.${s.identity?.chosenAt !== null && s.identity?.chosenAt !== undefined ? ` The being she met came to answer to ${s.name}.` : ''}`);
  const city = s.campaign?.city, leth = at(s, 'metropolis');
  if (!city || city.status === 'unresolved') return result;
  const unified=(s.hungerUnification?.tissues||[]).filter(t=>t.siteId==='metropolis'&&t.status!=='lost').reduce((n,t)=>n+t.count,0);
  if(leth?.population===0&&unified>0){result.push(`Mara Venn's former city has no independent local residents remaining. ${number(unified)} former residents remain incorporated as unified tissue; their independent identities have ended, not become an autonomous civic assembly. Buildings, stores and external institutional claims remain with their native owners; this aggregate transition does not establish Mara's individual fate.`);return result;}
  const residents = number(leth?.population ?? city.population);
  const endings = {
    sheltered: `Mara Venn's Leth still holds ${residents} residents beneath your living roof. ${leth?.administration === 'rule' ? 'Its civic autonomy is contested under your direct rule.' : 'Its civic assembly remains distinct from your body.'}${city.arrears > 0 ? ' Shelter service is in arrears; survival is still an unfinished obligation.' : ` The record contains ${number(city.serviceSeconds)} seconds of maintained shelter service.`}`,
    consumed: 'Leth was consumed. Mara Venn and the city she spoke for remain in your history as a responsibility you destroyed, not a community carried into this future. The record does not establish Mara’s individual fate.',
    evacuated: 'Leth’s evacuation finished through actual civic journeys. Mara Venn’s city survives in its displaced people; the emptied streets are not proof that those people vanished.',
    claimed: 'Your claim to Leth became possession only after its residents left. Mara Venn’s former city remains part of their history as well as your territory.',
    evacuating: `Mara Venn authorized evacuation, but ${residents} residents still remain in Leth. An announced departure is not a completed rescue.`,
    claiming: `Your claim to Leth remains disputed by the presence of ${residents} residents. The inhabited city has not become empty ground.`,
    aided: `Mara Venn’s Leth received your limited aid. ${residents} residents remain; that intervention did not create a maintained living shelter.`,
    building: 'Mara Venn’s answer is still becoming a material commitment. Work at Leth remains unfinished.',
    deferred: 'Mara Venn’s request remains deferred. Leth received no completed answer from this decision.',
  };
  if (endings[city.status]) result.push(endings[city.status]);
  return result;
}
function daughters(s) {
  return (s.campaign?.daughters || []).map(d => {
    const birth = (s.descendants?.records || []).find(r => r.daughterId === d.id);
    const origin = birth ? `a materially founded descendant born at ${place(s, birth.siteId)}` : `a daughter entrusted with the existing body at ${place(s, d.siteId)}`;
    const holdings = (d.holdings || []).filter(id => viable(at(s, id))).map(id => place(s, id));
    const coerced = (s.daughterPlans?.records || []).some(r => r.daughterId === d.id && r.kind === 'coerce' && r.status === 'completed');
    const fate = d.status === 'independent' ? `sets her own priorities${holdings.length ? ` at ${list(holdings)}` : ', without a surviving viable holding'}`
      : d.status === 'entrusted' ? `keeps entrusted decision rights${holdings.length ? ` at ${list(holdings)}` : ', without a surviving viable holding'}`
      : d.status === 'integrated' ? coerced ? 'was forced back into your command; her retained identity is not evidence of consent' : 'agreed to rejoin your command; her remembered identity remains'
      : 'has no surviving autonomous body; her name remains in the record';
    return `${d.name}, ${origin}, ${fate}.`;
  });
}
function sibling(s) {
  const b = s.sibling; if (!b?.awakened) return [];
  const result = [];
  if (b.fused) result.push(`${b.name || 'Bracken'} joined your anatomy by fusion. Its ${b.personality} perspective remains a separate voice${b.perspective ? `, with ${number(b.perspective.accepted)} accepted and ${number(b.perspective.refused)} refused proposals` : ''}; joining did not make past disagreements disappear.`);
  else {
    const holdings = (b.holdings || []).filter(id => at(s, id)?.owner === 'sibling' && !at(s, id)?.ruined).map(id => place(s, id));
    result.push(holdings.length ? `${b.name || 'Bracken'} remains another mind at ${list(holdings)}, with its own ${b.personality} outlook.` : `${b.name || 'Bracken'} has no surviving recorded shore holding.${(s.fleet?.vessels || []).some(v => v.ownerId === 'sibling' && v.body?.built) ? ' Its independently owned vessels still carry its continuation.' : ' The record does not turn its absence into your achievement.'}`);
  }
  const exchanges=b.rivalry?.exchanges||[];
  for(const e of exchanges)result.push(e.count===1
    ? `Bracken kept the territorial exchange: ${place(s,e.sourceId)} passed to you with ${number(e.cededStock)} stored and ${number(e.cededCapital)} embodied biomass after its replacement at ${place(s,e.targetId)} was ready.`
    : `Bracken kept ${number(e.count)} territorial exchanges from ${place(s,e.sourceId)} to replacements at ${place(s,e.targetId)}, transferring a recorded total of ${number(e.cededStock)} stored and ${number(e.cededCapital)} embodied biomass to you.`);
  for (const p of unique([...(b.rivalry?.history || []), ...(b.rivalry?.records || []), b.rivalry?.plan])) {
    if (p.status === 'completed' && p.response === 'compromise' && exchanges.some(e=>e.sourceId===p.sourceId&&e.targetId===p.targetId))continue;
    if (p.status === 'completed' && p.response === 'compromise') result.push(`Bracken kept the territorial exchange: ${place(s, p.sourceId)} passed to you with ${number(p.cededStock)} stored and ${number(p.cededCapital)} embodied biomass after its replacement at ${place(s, p.targetId)} was ready.`);
    else if (p.status === 'abandoned') result.push(`Bracken’s funded claim at ${place(s, p.targetId)} ended without completion${p.lost > 0 ? `, losing ${number(p.lost)} biomass` : ''}.`);
    else if (['travel', 'claiming'].includes(p.status) && p.response === 'compromise') result.push(`The exchange of ${place(s, p.sourceId)} for a refuge at ${place(s, p.targetId)} remains a promise under construction.`);
  }
  return result;
}
function passengers(s) {
  return (s.settlements?.cohorts || []).map(c => {
    const representation = c.civicId ? `, represented by ${party(s, c.civicId)}` : ', with no recorded civic representative';
    const consent = c.consent === 'voluntary' ? 'voluntary passengers' : 'passengers whose consent was not recorded';
    const fate = c.location === 'lost' ? 'were lost; their names are not replaced by a successful arrival'
      : c.location === 'site' ? `now live at ${place(s, c.siteId)}`
      : `remain aboard ${vesselName(s.fleet?.vessels?.find(v => v.id === c.vesselId))}; passage is not settlement`;
    return `${number(c.count)} ${consent} from ${place(s, c.originId)}${representation}, ${fate}.`;
  });
}
function agreements(s) {
  const result = [];
  if (s.actors?.cities?.pact) result.push(`The early Free Cities water pact remains active, with ${number(s.actors.cities.pactUptime)} seconds of service in its record.`);
  for (const a of s.governance?.agreements || []) {
    const partners = list((a.participants || []).filter(id => id !== 'player').map(id => party(s, id)));
    const places = (a.siteIds || []).map(id => place(s, id));
    const subject = `${a.kind.replaceAll('-', ' ')} with ${partners}${places.length ? ` at ${list(places)}` : ''}`;
    if (a.status === 'active') result.push(`The ${subject} remains active${a.arrears > 0 ? ', with an unmet obligation still in arrears' : ''}.`);
    else if (a.status === 'breached') result.push(`The ${subject} was breached${a.breach ? `: ${a.breach}` : '.'}`);
    else if (a.status === 'terminated') result.push(`The ${subject} ended. An ended agreement is not automatically a betrayal.`);
    else if (a.status === 'completed') result.push(`The ${subject} was completed under its recorded terms.`);
    else if (a.status === 'expired') result.push(`The ${subject} expired; its former rights are not permanent permission.`);
  }
  const compact = s.lineage?.compact;
  if (compact) result.push(`Mother’s accepted ${compact.kind === 'join' ? 'belonging' : 'autonomy'} compact is ${compact.status}${compact.arrears > 0 ? ', with obligations outstanding' : ''}. Its actual terms${compact.terms?.id ? ` (${compact.terms.id})` : ''} remain part of this inheritance.`);
  else result.push(`No compact with Mother was accepted.${s.late?.mother?.opposed ? ' You declared opposition to her claim.' : ' This future does not invent her consent.'}`);
  return result;
}
const vesselName = v => v ? `${v.role === 'carrier' ? 'harvest carrier' : v.role === 'brood' ? 'brood vessel' : 'inhabited ark'} ${v.id}` : 'a living vessel';
function fleet(s) {
  return (s.fleet?.vessels || []).filter(v => v.body?.built || v.lostAt !== null && v.lostAt !== undefined).map(v => {
    const title = `${vesselName(v)} belonging to ${party(s, v.ownerId)}`;
    if (v.lostAt !== null && v.lostAt !== undefined) return `The ${title} was lost after ${number(v.totals?.unloaded)} biomass had actually been unloaded from it. Its passengers remain individually accounted for in their cohorts.`;
    return `The ${title} ${v.body.voyage ? `is still travelling from ${place(s, v.body.voyage.from)} toward ${place(s, v.body.voyage.to)}` : `remains at ${place(s, v.body.location)}`}. It has actually unloaded ${number(v.totals?.unloaded)} biomass; its cargo is not counted as a completed shore project.`;
  });
}
function consequences(s) {
  const result = [];
  for (const p of s.institutions?.projects || []) {
    if (p.movedPopulation > 0) result.push(`${party(s, p.actorId)}${p.joint ? ' and your funded cooperation' : ''} moved ${number(p.movedPopulation)} people from ${place(s, p.siteId)} to ${place(s, p.targetId)}. These arrivals, rather than the original evacuation target, are the lives this effort actually moved.`);
    if (['abandoned', 'disrupted'].includes(p.status)) result.push(`The ${p.kind.replaceAll('_', ' ')} project at ${place(s, p.siteId)} was ${p.status}${p.reason ? `: ${p.reason}` : '.'}`);
  }
  for (const p of s.strategicOperations?.records || []) if (['failed', 'aborted'].includes(p.status)) result.push(`The ${p.kind} from ${place(s, p.sourceId)}${p.targetId ? ` toward ${place(s, p.targetId)}` : ''} ${p.status === 'failed' ? 'failed' : 'was called off'}.`);
  for (const p of s.settlements?.programs || []) result.push(`The shared settlement at ${place(s, p.siteId)} is ${p.status}${p.arrears > 0 ? ', with service still owed' : ''}.`);
  for (const p of s.regionalDevelopment?.projects || []) {
    result.push(`The ${p.kind.replaceAll('_', ' ')} at ${place(s, p.siteId)}, funded with ${party(s, p.partnerId)}, is ${p.status}${p.arrears > 0 ? ', with service interrupted' : ''}.`);
    if (p.movedPopulation > 0) result.push(`Its actual founding moved ${number(p.movedPopulation)} people from ${place(s, p.targetId)} to ${place(s, p.siteId)} under their civic charter.`);
  }
  for (const m of s.regionalDevelopment?.migrations || []) if (m.count > 0) result.push(`${number(m.count)} residents moved from ${place(s, m.fromId)} to ${place(s, m.toId)}. The recorded cause: ${m.reason}`);
  for (const p of s.sibling?.agenda?.inherited || []) result.push(`Bracken’s inherited commitment with ${party(s, p.actorId)} between ${place(s, p.sourceId)} and ${place(s, p.targetId)} is ${p.status}${p.arrears > 0 ? ', with unmet obligations' : ''}. Fusion retained this other participant’s claim.`);
  const ruined = (s.sites || []).filter(x => x.ruined).map(x => x.name);
  if (ruined.length) result.push(`Lost living ground remains on the map: ${list(ruined)}.`);
  if (s.stats?.lost > 0) result.push(`${number(s.stats.lost)} biomass is recorded as lost. That loss remains in the body’s account.`);
  return result;
}

export function rememberedLife(s) {
  return [...people(s), ...daughters(s), ...sibling(s), ...fleet(s), ...passengers(s), ...agreements(s), ...consequences(s), ...lifeExpansionHistory(s), ...experienceBondsEpilogue(s), ...experienceWorldHistory(s), ...experienceFinalesHistory(s), ...campaignLegacyEpilogue(s), ...campaignRivalsHistory(s), ...campaignFrontiersHistory(s).map(row=>row.text), ...campaignResidentsHistory(s), ...campaignCrisesHistory(s), ...evolutionHistory(s),...hungerHistory(s),...microbialOriginHistory(s),...[planetaryEndingAccount(s)].filter(Boolean)];
}
export function inheritanceAccount(s) {
  const instruction = s.late?.outcome?.inheritance || s.late?.inheritance;
  if (!instruction) return '';
  const born = s.descendants?.records || [];
  const pending = s.descendants?.jobs?.length || 0;
  return `The next inheritance asks for ${instruction.priority}, ${instruction.natives} relations with native civilizations, and ${instruction.autonomy === 'free' ? 'the right to become independent' : 'a continuing lineage bond'}. These are instructions for intended descendants, not proof of their birth. ${born.length ? `${number(born.length)} materially founded ${born.length === 1 ? 'descendant has' : 'descendants have'} actually been born, with individual birth instructions retained.` : 'No materially founded descendant has yet been born; entrusted daughters are remembered separately.'}${pending ? ` ${number(pending)} paid birth ${pending === 1 ? 'commitment remains' : 'commitments remain'} unfinished.` : ''}`;
}
/** The complete factual account stays available behind the ending's disclosure.
 * The emotional first page selects from this life; it never deletes its ledger. */
export function endingLedger(s) {
  if(s.evolutionAftermath?.archive?.account)return s.evolutionAftermath.archive.account.ledger;
  if (!s.ending) return '';
  return [...rememberedLife(s), ...(s.ending.kind === 'inheritance' ? [inheritanceAccount(s)] : [])].filter(Boolean).join('\n\n');
}
const storyThreads = new Map(STORY_EVENTS.map(e=>[e.id,e.thread]));
const countActor = (s, actorId, thread) => (s.story?.records || []).filter(r=>(s.campaign?.daughters||[]).some(d=>d.id===actorId)?r.daughterId===actorId:thread&&storyThreads.get(r.eventId)===thread).length
  + (s.lifeStory?.records || []).filter(r=>r.actorId===actorId).length
  + (s.experienceBonds?.records || []).filter(r=>r.actorId===actorId).length
  + (s.campaignLegacy?.records || []).filter(r=>r.daughterId===actorId).length;
function definingRelationship(s) {
 const candidates=[];
 if(s.flags?.encounter) candidates.push({id:'contact',score:2+countActor(s,s.flags.visitorLost?'sora':'ilya','contact'),text:s.visitorCustody?.state==='held'?'You remember Ilya setting water beside the roots. She is still alive in your custody, without the freedom to end her stay.':s.visitorCustody?.state==='incorporated'?'You remember Ilya setting water beside the roots. Her independent identity ended in your living neural tissue. No reply from her follows the memory.':s.flags.visitorLost
  ?`Ilya never returned. ${metSora(s)?'Sora came afterward with Ilya’s record. You remember the care with which she kept it, and the pauses before her own replies.':'You remember the first offered water and the place beside the roots. No later visitor is recorded there.'}`
  :'You remember Ilya lowering water beside the first roots. You reached for it before you knew what to call the person waiting there.'});
 for(const d of s.campaign?.daughters||[]) {
  const coerced=(s.daughterPlans?.records||[]).some(r=>r.daughterId===d.id&&r.kind==='coerce'&&r.status==='completed');
  const born=(s.descendants?.records||[]).some(r=>r.daughterId===d.id);
  const beginning=born?`You remember ${d.name} beginning in the body you helped found.`:`You remember entrusting the familiar body at ${place(s,d.siteId)} to ${d.name}.`;
  const now=d.status==='lost'?'The channel no longer answers. You return to her last recorded decisions and reach their end.'
   :d.status==='integrated'?coerced?'You brought her back by force. In the shared body, her history includes the decisions she made before you took command of them.':'She agreed to return. You remember receiving her account of the days apart, following decisions you had not made.'
   :d.status==='independent'?'She became independent. You remember sending a question and having to wait for her answer.'
   :'She took up the entrusted decisions at the old place. You remember recognizing its familiar details in an account ordered differently from your own.';
  candidates.push({id:d.id,score:3+countActor(s,d.id)+(coerced||d.status==='lost'?2:0),text:`${beginning} ${now}`});
 }
 const status=s.campaign?.city?.status;
 if(status&&status!=='unresolved')candidates.push({id:'mara',score:2+countActor(s,'mara','mara'),text:status==='consumed'
  ?'Leth was consumed. You return to the civic archive, where Mara Venn was arranging work for the next day. The record ends with that work still before her; it does not establish her individual fate.'
  :['evacuated','claimed'].includes(status)?'You follow Leth’s departures through Mara Venn’s assembly record. Its people carried the city’s names to new addresses, leaving the old streets behind.'
  :status==='sheltered'?'Mara Venn asked for shelter. Afterward came requests for supplies, night rosters, decisions from the assembly. You remember returning to Leth’s affairs while work elsewhere continued to call for you.'
  :status==='aided'?'You gave Leth the limited aid you promised. In Mara Venn’s record it has a place among the city’s other work, some finished, some still waiting.'
  :'Mara Venn’s request remains unfinished. You find it where you left it, with the city’s continuing needs set out beneath her name.'});
 if(s.sibling?.awakened)candidates.push({id:'sibling',score:2+countActor(s,'sibling','sibling'),text:s.sibling.fused
  ?'In the shared body, Bracken recalls home from the other side of the old boundary. You remember comparing the two accounts, returning to places where they differed.'
  :'Bracken answered from beyond the boundary in a signal close to yours. You remember how long you spent describing the same ground to each other.'});
 return candidates.sort((a,b)=>b.score-a.score)[0]||{id:'origin',score:0,text:`You remember the first pressure of the world at ${place(s,s.origins?.id||'hollow')}. Cold pressed against the small body. You reached through the seam before you had a name for what lay beyond it.`};
}
function irreversibleCost(s,relationship) {
 const lost=(s.campaign?.daughters||[]).find(d=>d.status==='lost');
 const coerced=(s.daughterPlans?.records||[]).find(r=>r.kind==='coerce'&&r.status==='completed');
 if(s.flags?.visitorLost&&relationship!=='contact')return 'Ilya never returned from the first encounter. In its record, the place where a later meeting might have gone remains empty.';
 if(s.campaign?.city?.status==='consumed'&&relationship!=='mara')return 'Leth was consumed. You retain its name and records, but no life is restored by reading them. Mara’s individual fate remains unknown.';
 if(lost&&relationship!==lost.id)return `${lost.name} lost her autonomous body. You still know the name to address, though no answer is recorded.`;
 if(coerced&&relationship!==coerced.daughterId){const d=(s.campaign?.daughters||[]).find(d=>d.id===coerced.daughterId);if(d)return `${d.name} was forced back into your command. The family record retains her earlier decisions and the coercion that ended her authority.`;}
 const passengers=(s.settlements?.cohorts||[]).filter(c=>c.location==='lost').reduce((n,c)=>n+(c.count||0),0);
 if(passengers)return `${number(passengers)} passengers were lost in passage. Their journey ends before the destination named in the account.`;
 const ruined=(s.sites||[]).find(x=>x.ruined);if(ruined)return `${ruined.name} is lost living ground. You remember the reach of tissue there before the loss.`;
 if(s.stats?.lost>0)return `${number(s.stats.lost)} biomass was lost along the way. The body’s account carries the loss into this ending.`;
 if(s.flags?.visitorLost)return 'Ilya’s absence remains at the beginning of the record, before the many decisions that followed.';
 if(s.campaign?.city?.status==='consumed')return 'Leth’s preserved records end without establishing Mara’s individual fate. The consumed city is not restored.';
 if(lost)return 'Her autonomous body is still lost. You reach the last entry about her and stop there.';
 if(coerced)return 'The return was forced. You keep the record of that act beside the account of the shared body.';
 if(s.campaign?.city?.status==='evacuated'||s.campaign?.city?.status==='claimed')return 'The people of Leth departed. Their journeys remain in the record with the places they left and the places they reached.';
 return 'You return through the record to the earliest decisions. The body that made them was smaller; you remember how far each reach seemed then.';
}
function answerToMother(s) {
 const resolution=s.late?.outcome?.resolution;
 const answers={
  join:'You chose to join Mother’s lineage. Older minds know the crossing ahead, and you have agreed to take up your part in supplying the family. You keep your own history with the terms of that agreement.',
  resist:'You chose to hold a boundary against Mother. The old command still has its place in your memory. Beyond the boundary lie the older bodies it once told you to prepare for.',
  bargain:'You bargained with Mother. The agreement names what you will provide, what you may keep, and where each obligation ends. You return to those terms after the last exchange.',
  replace:'You took responsibility for the old nursery. You turn your attention to its provisions and to the instructions waiting for the next young body.',
  separate:'You chose a beginning beyond Mother’s reach. In preparing it, you come again to food, shelter, and the words a younger mind will first receive.',
 };
 const response=s.ending?.kind==='inheritance'?answers[resolution]||'You chose a future. Some of the questions raised in preparing it remain open in the record.'
  :s.late?.mother?.stage&&s.late.mother.stage!=='distant'?'Mother’s claim is part of the life that ended here. This ending makes no new agreement with her.'
  :s.flags?.echo?'PREPARE THE WORLD remains in the old signal. This life ended before it could supply a final answer.' :'';
 return [response,motherQuestionCallback(s)].filter(Boolean).join(' ');
}
function inheritanceClosing(s) {
 if(s.ending?.kind!=='inheritance')return '';
 const i=s.late?.outcome?.inheritance||s.late?.inheritance;if(!i)return '';
 const priority={consume:'instructions to take food where it is found',cultivate:'instructions to cultivate food through successive seasons',explore:'instructions to explore beyond the first horizon',shelter:'instructions to shelter other lives'}[i.priority]||`the priority you named ${i.priority}`;
 const autonomy=i.autonomy==='free'?'room to become independent':'a continuing bond to the lineage';
 const natives={partner:'seek partners among native civilizations',rule:'seek authority over native civilizations',avoid:'keep its distance from native civilizations'}[i.natives]||'follow the native-relations instructions you chose';
 return `The prepared inheritance offers ${priority}, and ${autonomy}. It asks the next mind to ${natives}. ${(s.descendants?.records||[]).length?'The descendants already born retain their own beginnings; these instructions do not rewrite them.':'No descendant has yet been born from these preparations.'}`;
}
export function endingPortrait(s) {
 if(!s.ending)return null;
 const relationship=definingRelationship(s);
 return {relationshipId:relationship.id,relationship:relationship.text,cost:irreversibleCost(s,relationship.id),mother:answerToMother(s),inheritance:inheritanceClosing(s)};
}
export function endingBody(s) {
 if(['planetary-devouring','planetary-organism'].includes(s.ending?.kind))return `${s.name||'The unnamed'}: ${s.ending.body}`;
  if(s.evolutionAftermath?.archive?.account)return s.evolutionAftermath.archive.account.body;
 if(!s.ending)return '';
 const p=endingPortrait(s),resolution=s.late?.outcome?.resolution;
 const destinations={join:'a place in the greater lineage',resist:'an independent boundary',bargain:'a negotiated inheritance',replace:'responsibility for the old nursery',separate:'a beginning beyond Mother’s reach'};
 const opening=s.ending.kind==='inheritance'
  ?`${s.name||'The unnamed'} chose ${destinations[resolution]||'a future'} at ${place(s,s.late?.outcome?.siteId)}.`
  :`${s.name||'The unnamed'}: ${s.ending.body}`;
 return [opening,hungerIdentitySummary(s),planetaryEndingAccount(s),p.relationship,p.cost,p.mother,p.inheritance].filter(Boolean).join('\n\n');
}

// A bounded birth-time snapshot stored in the daughter's existing history, not
// an achievement or mutable future promise. Later events cannot rewrite it.
export function inheritedHistory(s) {
  const contact = s.visitorCustody?.state==='held'?'Ilya remained alive in custody':s.visitorCustody?.state==='incorporated'?'Ilya’s independent identity ended in neural incorporation':s.flags?.visitorLost ? `Ilya was lost${metSora(s) ? '; Sora carried her record' : '; no later Sora meeting was recorded'}` : s.flags?.encounter ? 'Ilya offered the first water' : 'no first visitor was recorded';
  const daughters = (s.campaign?.daughters || []).map(d => d.name);
  const birthCount = s.descendants?.records?.length || 0;
  return `Inherited from ${s.name || 'The unnamed'}: ${contact}. Leth: ${s.campaign?.city?.status || 'unresolved'}. Earlier minds: ${daughters.slice(0, 12).join(', ') || 'none'}${daughters.length > 12 ? ` and ${daughters.length - 12} others` : ''}. ${birthCount} earlier materially founded births. ${s.sibling?.fused ? 'Bracken joined by fusion.' : s.sibling?.awakened ? 'Bracken lived separately.' : 'No sibling contact was recorded.'} ${s.lineage?.compact ? `Mother compact: ${s.lineage.compact.status}.` : 'No Mother compact was accepted.'} ${number(s.stats?.lost)} biomass had been lost before this birth.`.slice(0, 1000);
}

/** A short imagined closing encounter, grounded only in the recorded life.
 * It grants no survival, forgiveness, consent, reunion or material achievement.
 * The player chooses what to attend to after the outcome, not another outcome.
 */
export function personalClosingEncounter(s) {
  if (!s.ending) return null;
  if(['planetary-devouring','planetary-organism'].includes(s.ending.kind)){
    if(s.ending.kind==='planetary-organism'){const choice=s.lifeRhythm?.coda?.choice;return {title:'The world they cannot return to',body:'The first hunting appendages have returned with their cargo. You review the outcome account before turning to what came back. Consumed lives and ended identities remain lost; any recorded survivors remain separate from your body. Their survival records no forgiveness.',choice:choice||null,response:({witness:'The outcome account remains open, including independent survivors and recorded deaths.',remember:'You attend to the recorded lives. The cargo contains no restoration of the people consumed or the identities ended.',leave:'The first return is recorded. No later conquest is claimed.'})[choice]||'',choices:[{id:'witness',label:'Keep the outcome account'},{id:'remember',label:'Remember what was taken'},{id:'leave',label:'Leave the next hunt unrecorded'}]};}
    const choice=s.lifeRhythm?.coda?.choice;
    const responses={witness:'The recorded deaths, consumption, retained lives and escapes remain distinct. Launching does not change those outcomes.',remember:'The recorded history carried by this invasion does not restore the independent people whose identities ended. It is not their surviving voices.',leave:'The first wave departs. What remains on Earth still depends on its finite body and supply.'};
    return {title:'Beyond the consumed world',body:'The vessels depart on the next invasion. Behind them, Earth’s surviving body draws on its remaining reserves, with fuel to account for and anatomy still unfinished. You return to the outcome record: only the survivors established there are carried into this ending.',choice:choice||null,response:responses[choice]||'',choices:[{id:'witness',label:'Keep the outcome account'},{id:'remember',label:'Remember what was taken'},{id:'leave',label:'Follow the departing wave'}]};
  }
  const daughter=(s.campaign?.daughters||[]).find(d=>d.status==='independent')||(s.campaign?.daughters||[])[0];
  const cohort=(s.settlements?.cohorts||[]).find(c=>c.location==='site'&&c.settledAt!==null&&c.settledAt!==undefined)||(s.settlements?.cohorts||[]).find(c=>c.location==='lost');
  const first=s.visitorCustody?.state==='held'?'In memory, Ilya is beside the first roots. In the present account she remains alive in your custody, unable to leave by her own decision.':s.visitorCustody?.state==='incorporated'?'You remember Ilya beside the first roots. Her independent identity ended in the neural meld. You reach the end of the remembered encounter without receiving a new reply.':s.flags?.visitorLost?'You remember the water Ilya set down and the roots reaching toward it. She never returned. You linger over the small distance between the water and her hand.'
    :s.flags?.encounter?'In memory, Ilya lowers water beside the first roots. You reach slowly toward it while she waits.'
    :`You return, in memory, to ${at(s,s.origins?.id||'hollow')?.name||'your first rooted place'}. You remember the pressure against your roots; no first visitor is recorded there.`;
  const second=daughter?`${daughter.name} comes to mind by name. ${daughter.status==='independent'?'You leave her next decisions to her.':daughter.status==='lost'?'Her autonomous body remains lost.':daughter.status==='integrated'?'You recall her return to your command as it was recorded.':'Her entrusted decisions remain part of this life.'}`
    :cohort?`${number(cohort.count)} people from ${place(s,cohort.originId)} ${cohort.location==='lost'?'were lost in passage; you follow the record as far as their journey went':`actually arrived at ${place(s,cohort.siteId)}; the record of their journey ends with that arrival`}.`
    :s.campaign?.city?.status&&s.campaign.city.status!=='unresolved'?`Mara Venn’s Leth remains ${s.campaign.city.status}. You return to the account of the city and read its recorded outcome.`
    :s.sibling?.awakened?`${s.sibling.name||'Bracken'} comes to mind at the old boundary, describing the ground from the other side. You listen again to the remembered account.`
    :'You follow the record through its completed work and pause at the promises still unfinished.';
  const choice=s.lifeRhythm?.coda?.choice;
  const responses={witness:'You keep the account open to the people and minds who bore its consequences. Nothing in the record is erased.',remember:`You hold onto ${daughter?daughter.name:s.flags?.encounter?'Ilya':cohort?place(s,cohort.originId):s.name||'this life'} for one quiet moment. Then you let the memory settle.`,leave:'You reach the last space in the record and leave it empty.'};
  return {title:'One last small thing',body:[first,second,personalExpansionMemory(s)].filter(Boolean).join('\n\n'),choice:choice||null,response:responses[choice]||'',choices:[{id:'witness',label:'Keep their account'},{id:'remember',label:'Stay with the memory'},{id:'leave',label:'Leave a quiet space'}]};
}
