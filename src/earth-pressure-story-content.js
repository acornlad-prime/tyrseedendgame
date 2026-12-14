/** Authored campaigns over existing owners. Text never awards material, rights,
 * survivors or achievements. Every decision is bound by the companion module. */
const freeze = value => { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
export const EARTH_PRESSURE_CAMPAIGNS = freeze([
  {id:'pressure-antarctic',name:'The containment winter',siteId:'city',speakerId:'anika-rao',summary:"The station marks a research boundary. Keeping its right to refuse becomes harder as your body grows around it.",geography:'Frei–Escudero and nearby King George Island research ground. Station programs and environmental custodians retain their separate remits.'},
  {id:'pressure-coast',name:'The harbor that must still feed itself',siteId:'coast',speakerId:'ines-alarcon',summary:"At the port, fishers need living water, workers need reliable service and households weigh departure. Your usefulness and hunger enter each argument differently.",geography:'The Magellan network represents separate Chilean and Argentine ports. A local agreement is not authority over both countries or their entire fishery.'},
  {id:'pressure-granary',name:'The second planting',siteId:'granary',speakerId:'ruth-mensah',summary:"Emergency food gets people through an interval. Planting, protection and the price of remaining independent keep the arrangement in dispute afterward.",geography:'Indian state authorities, panchayats and agricultural cooperatives remain distinct. Ruth corresponds from her actual verified address; she cannot authorize Indian land or population transfers.'},
]);
const C=(id,label,semantic,description,extra={})=>({id,label,semantic,description,...extra});
const record=(label='Retain the measured result')=>C('record',label,'record','Keep this dated finding. Acknowledgment creates no food, trust, access or completed work.');
const care=()=>C('care','Keep habitat care supplied for two minutes','care',"Fund setup where needed, then keep paying for upkeep and service. Review may find that the work failed; earlier ecological losses remain.");
const food=()=>C('food','Allocate a finite civic food buffer','food',"Transfer the quoted amount from the consenting civic treasury. Relief counts as delivered only when residents receive it.");
const stop=()=>C('stop','Stop local harvesting for two minutes','stop',"Bind a local stop on routine harvest and destructive work. Existing destructive jobs must finish or be cancelled first. Your body still requires its usual upkeep.");
const service=kind=>C(kind,`Fund the ${kind==='water'?'water':kind==='remediation'?'contamination-control':'carbon'} installation`,'native', "Pay for the installation. It must still be built and supplied before it can deliver continuing output.",{actionSemantic:'fund-service',nativeBinding:{kind}});
const refuge=()=>C('refuge','Co-fund an actual protective refuge','native',"Choose the civic institution and fund the quoted shares. The protected building stays useful only with continued upkeep and access.",{actionSemantic:'fund-defense',filterFamily:'institution'});
const defense=()=>C('defend','Assign a supplied local defense','native',"Choose a local formation and commit 40 kg of its support. Its combat, losses and withdrawal remain in the force record.",{actionSemantic:'fund-defense',filterFamily:'defense'});
const evacuate=()=>C('evacuate','Co-fund a specific evacuation route','native',"Choose willing residents and a lawful receiving destination. Payment starts the journey; a confirmed arrival is still needed to establish escape.",{actionSemantic:'fund-evacuation'});
const safeguard=()=>C('safeguard','Pay for a limited independent inspection','safeguard',"Fund one local safeguard. Its civic inspector needs continuing payment and maintained work to observe. Agreement to these works grants no sovereignty.");
const cooperate=()=>C('cooperate','Accept the earned, site-scoped cooperation','cooperate',"Use the verified contract within this place and purpose. Earlier harm and objections from other constituencies remain in the account.");
const politics=()=>C('respond','Fund the actual local response under dispute','politics',"Choose a witnessed political demand and its corresponding plan. The cost, destination, force or delivery outcome keeps its own record.");
const regional=kind=>C(kind,kind==='granary_canals'?'Co-fund the existing irrigation repairs':kind==='granary_commons'?'Co-fund independent soil and food commons':'Co-fund local reconstruction','native',"Pay the quoted shares for this project. Construction still needs supplies, and the finished service must be maintained.",{actionSemantic:'fund-regional-work',nativeBinding:{kind}});
const S=(campaignId,order,title,kinds,body,choices,extra={})=>({id:`${campaignId}-${String(order).padStart(2,'0')}`,campaignId,order,title,siteId:EARTH_PRESSURE_CAMPAIGNS.find(c=>c.id===campaignId).siteId,kinds,minDelay:order===1?0:45,body,choices,...extra});
const A='pressure-antarctic',P='pressure-coast',G='pressure-granary';
export const EARTH_PRESSURE_STORY_SCENES=freeze([
S(A,1,'A sample with a heating bill',['cycle','service','care','disclosure'],`The specimen number is still yours. Rao sends it on the first page; on the second, a colored line follows the heat you have added to the station's utility bill. “Not a rounding error,” a technician has written beside it.

“We can study you,” Rao writes, “but we have to keep the station running.” At the recorded meeting they discuss waterworks, then habitat care. Someone asks which job will wait while the new work is done. You listen through the pause that follows. The station board has offered to discuss an installation, not to hand the station over.`,[service('water'),care(),record('Decline new work and retain the measured bill')]),
S(A,2,'The control tray',['care','service','cycle'],`The warm tray attracts attention. Rao keeps turning the discussion back to the cold one: its water came from somewhere else, and its exposure was different. She wants to run the comparison again.

For that she needs a stretch of ground left unharvested, or care kept supplied long enough to inspect. You would feel the first as hunger and the second as a steady drain. Above the warm pipe the cook has hung a pair of gloves to dry. Rao looks up at them before asking that an end date be written into the trial.`,[stop(),care(),record('Keep the inconclusive result without claiming a trial')]),
S(A,3,'The first containment line',['stop','care','service','harvest','harm'],`Weather has scoured the ground beside the painted line without quite removing the paint. Research staff want to work at the warm edge. Environmental officers measure a wider margin, allowing for the time between an alarm and an answer. Logistics needs its generator back for overhaul.

Rao reads your earlier reply into the minutes. Then she reads the disputed measurements. There is room to fund and inspect a local protection, if the parties can agree where it goes. Beyond it, the other Antarctic programs retain their own authority. On the old survey, what has already crossed the line is left in ink.`,[safeguard(),cooperate(),stop(),refuge(),record('Retain the disagreement without signing a new boundary')],{turningPoint:true}),
S(A,4,'Winter duty roster',['care','service','safeguard','cycle'],`Rao sends news of a failed kettle and a replacement seal. Someone is again trying to trade an early shift for a late one. Farther down the roster, your installation occupies a line every night.

She circles the intervals for which operation was actually paid. “Here,” she says. “When this runs out, somebody gets up and does the manual round.” You follow the marks across the sheet. They lead from your allocation to a person leaving a warm room in the dark. Another interval of care is available; the food request lies beside it.`,[care(),food(),record('Keep the actual duty record without another promise')]),
S(A,5,'Two copies of the warning',['political','resistance'],`Rao has clipped the original warning to the version now being circulated. The original names a local hazard and a funded response. In the other, every part of your body seems to be preparing the same attack.

At the station, people disagree over an armed guard. Some want a refuge stocked first. Rao sends the narrower document with its source intact, though she cannot promise anyone will trust it. You can answer the particular demand, supply defense, or help with shelter. Their objections continue down the open channel as you consider the cost.`,[politics(),refuge(),defense(),record('Acknowledge the exact warning without a new deployment')],{turningPoint:true}),
S(A,6,'What the instruments cannot name',['force-loss','harm','political','evacuation'],`The damage figures arrive before the answers from the roster. Rao lays the sheets together and begins calling names. There are shift changes, departures, calls that ring out.

At an empty workstation a mug has been left where its owner can reach it. Perhaps they transferred; perhaps they took an evacuation place. No one yet knows. Somebody starts a joke beside the recorder, hears how it sounds, and stops.

The station needs to decide about shelter and departures while the calls continue. The equipment losses are known. The people whose replies have not come remain unaccounted for.`,[evacuate(),refuge(),record('Retain the separate material and human accounts')]),
S(A,7,'A pump during the hearing',['service','evacuation','care','political'],`The pressure alarm sounds halfway through the hearing. A technician pushes back their chair and goes to answer it. They have spent the morning arguing against the arrangement.

Rao keeps the recorder running. When the technician returns, the discussion resumes at the same objection: needing the pump has not made its terms acceptable. Inspection and an alternative supply will both cost money. Food could give the board more time. Before renewing anything, they want to see the next interval kept working and the way out kept open.`,[safeguard(),food(),care(),record('Retain the contested account of a useful service')]),
S(A,8,'The harbor asks for the original',['safeguard','service','stop','cycle'],`The harbor office in Magellan asks for the first containment conditions, before the amendments. If living tissue arrives by ship, it wants to know what obligations arrive with it.

Rao sends the original decision and its changes. The station's permission ends here; the harbor will have to obtain its own, pay its own supply bill, arrange its own protection. She asks for failed intervals to be included alongside any successful ones. You can follow the work of each revision in the margins, where a neat early assumption has made room for a date, a cost, someone's objection.`,[record('Keep the full original terms in the regional account'),care(),stop()],{linkCampaignId:P}),
S(A,9,'The second winter estimate',['cycle','care','service','harm'],`Rao sends the second winter estimate. One task takes fewer hours now. Keeping the service that replaced it working takes more. The repair proposal stops at the limit of the ground that can still be recovered.

Beside “temporary,” she has put a date. Your earlier decision is printed on the facing page, worn at the fold from being carried into meetings. The board can renew support for another bounded period or ask you to reduce the exposure. They need your answer before drawing up the next duty sheet.`,[care(),stop(),food(),record('Accept the estimate without renewing a promise')]),
S(A,10,'The inspection that can say no',['safeguard','cooperation','political','service'],`The inspector strikes out “successful” and writes the dates of the observed interval. A little irritation passes around the room. Rao asks everyone to read the revised sentence before arguing about it.

The agreement covers work here. Other shores, farms and the bodies of station personnel remain outside it, and the damage already recorded remains in the file. The next question takes longer: if the station objects again, will its heat continue? They stay with that question after the signatures have been laid out.`,[cooperate(),safeguard(),stop(),record('Retain the inspected interval and its limits')]),
S(A,11,'The recorder goes back in its case',['care','service','evacuation','harm','cycle'],`Rao has mended the wrist loop again. Its thread moves across the edge of the recording while she sorts the maintenance papers: door closer, boot rack, a switch that could not be reached in gloves.

She asks you to keep these hours in the account too. Some people benefited from the work; others took on tasks decided at meetings they never attended. A renewed allocation would change tonight's duties, though the old costs would still be owed. The case closes over the recorder. Through it you hear a colleague asking about supper.`,[care(),food(),record('Keep the account of ordinary work and unresolved cost')]),
S(A,12,'A boundary with a next custodian',['cooperation','safeguard','care','stop','cycle'],`The packet ends with a handover form. Rao has listed the installation, the supplies it needs and the boundary the next custodian must learn. She has left room behind the form for any commitments that failed.

She leaves a line for the successor to object. There may be another two minutes of supplied care, another protected interval, or no further undertaking. You have reached the end of this account. Across the station, the next shift is preparing to take over.`,[care(),stop(),record('Close this chapter at its actual outcomes')],{final:true}),
S(P,1,'The catch beside the alien wake',['passage','arrival','cycle','harvest'],`Inés sends the catch-board photograph with the cooperative's notes. One boat landed less; another changed its grounds. Both the current and your work have changed since the earlier observation, and she wants another measurement.

Her wheelhouse clock is four minutes fast, as usual. She supplies the proper time separately. The harbor can protect productive water, pay for care, or draw on a finite food buffer while it waits for another catch sheet. Your arrival has been welcomed under its own terms. The surrounding fishery is still worked by people who have not offered it to you.`,[care(),food(),stop(),record('Keep the first catch observation without claiming a trend')]),
S(P,2,'The boats that stay ashore',['cycle','care','harvest','service'],`Before the auction, crews gather to discuss staying ashore. Their boats will still cost money at their moorings. Those who sail farther must buy fuel before finding out whether there are fish.

Inés listens to two crews argue and asks about their debts. The amounts explain some of the disagreement. A harvest stop would leave the grounds an interval to recover; food could help households through it. Care would need supplies of its own. Nobody offers you an unbounded harvest in exchange for feeding them from your tissue.`,[stop(),food(),care(),record('Retain the crews’ disagreement without a new allocation')]),
S(P,3,'Three signatures for one quay',['safeguard','political','service','cycle'],`Three spaces for signatures come back from the port office. Inés can accept her voyage. The works authority can approve its repair; the cooperative has a mandate from its members. The clerk has returned them as separate approvals.

Inés marks the channel in pencil. The proposed service is at this quay, with named payers and a review that can change its terms. Chilean and Argentine shores beyond the agreement remain outside it. She runs the pencil back along the channel and waits for you to choose which work you will fund.`,[safeguard(),service('remediation'),politics(),record('Keep the separate mandates unresolved')],{turningPoint:true}),
S(P,4,'The food line moves inland',['cycle','food-issued','migration','arrival'],`The queue for food reaches the bus stop. People with bags wait beside people carrying their work clothes. Some households are going inland; others have come toward the port, where there are still jobs.

Inés reads out the receiving destinations before asking about payment. Each journey needs somewhere willing to take its passengers, and arrival still has to be confirmed. A few fishers would prefer to stay if food can carry them through the interval. The relief request and the departure request remain on her desk together.`,[food(),evacuate(),refuge(),record('Keep departures and arrivals as separate outcomes')]),
S(P,5,'The warning at the ice plant',['resistance'],`Early-shift workers stop at the ice plant door to read the warning. An armed group is operating in the port network. On the radio it is called liberation. The person holding the door is trying to work out whether they will miss the bus home.

Inés turns the radio down to hear a compressor fault. Without cooling, the catch will spoil while it is being unloaded. Defense needs supplies; a refuge needs money; the local demand needs an answer. A worker photographs the notice for somebody at home and asks who will keep the exit open.`,[defense(),refuge(),politics(),record('Keep the exact threat visible without assigning a new force')],{turningPoint:true}),
S(P,6,'The afternoon after the clash',['force-loss'],`The harbor office opens late. An old schedule, turned backward, covers the broken window. Inés asks for the dispatch sheet and begins calling the missing shift numbers.

Equipment losses have been counted. The replies about people come slowly or not at all. She leaves those names uncrossed, without telling their families that silence means safety. In the next room someone is asking about the cold store. There are departures to arrange, shifts to finish, food to find. The afternoon's losses will stay in the account as that work resumes.`,[evacuate(),food(),safeguard(),record('Keep the verified losses and the unresolved names distinct')]),
S(P,7,'The invoice with an extra line',['food-issued','care','service','safeguard'],`The extra invoice line pays for port equipment kept ready during your intervention. When your body was doing the job cheaply, it seemed an easy expense to cut. After the interruption, Inés reads the line aloud twice.

The alternative still needs to be paid for on quiet days. Inspection could help preserve it, food could give people time, and another interval of care would draw steadily on supplies. Your earlier answer is attached to the bill. Inés waits while you compare the two.`,[safeguard(),care(),food(),record('Accept the cost of keeping an alternative')]),
S(P,8,'The Antarctic annex',['cycle','service','safeguard','cooperation'],`The King George Island packet is spread beside the port terms. Inés has underlined the name of whoever could stop the Antarctic trial. She asks the clerk to leave the original decisions in order.

Here, the port must authorize its own inspection or protected harvest interval. The station signed for itself. Separate copies go to the Magellan authorities, carrying the same useful question into several different offices. The clerk checks the addresses before sending them.`,[stop(),safeguard(),record('Retain the Antarctic comparison without importing its authority')],{linkCampaignId:A}),
S(P,9,'The next catch is not an apology',['cycle','care','harvest','food-issued'],`One catch is better. Inés asks for the fishing ground and the weather note before permitting an announcement of recovery. In the market, the extra landing is already being sorted.

The cooperative has a little room to decide: continue care, keep the harvest restriction, replenish the food buffer from willing civic funds. The bill for each is different. Earlier habitat loss remains on the survey, and the dead remain dead. Where an old buyer used to sign, the line on the sheet is still empty.`,[care(),stop(),food(),record('Record the changed catch without treating it as forgiveness')]),
S(P,10,'Who gets to reopen the quay',['cooperation','safeguard','political','regional'],`Inspectors are ready to discuss reopening. Pilots have questions of their own, and the workers returning to the quay must decide what risk they can accept.

Inés reads the cooperation clause slowly, including its place name and the kind of work it covers. Then she stops. Those are the terms on offer; access to another shore will require another agreement. If the paid inspection conditions have been met, this quay can become useful under that limited permission. The remaining objections are left with the reopening papers.`,[cooperate(),safeguard(),record('Retain the limited reopening without expanding its scope')]),
S(P,11,'A letter addressed inland',['migration','evacuation','arrival','cycle'],`A household letter comes back through the port office. Its old address is no longer right. Inés leaves the envelope closed and checks the movement record for a confirmed place to forward it.

People still waiting to leave may need another funded journey. Those staying may need food. Those who already departed have the costs of a new ordinary life, elsewhere; they are not passengers waiting to be rescued again. Inés lays the letter beside the record until the next address can be verified.`,[evacuate(),food(),record('Keep the verified movement account and the unanswered letter')]),
S(P,12,'A harbor beyond your timetable',['cooperation','cycle','care','service'],`The sailing schedule has several cancellations. Weather accounts for some. A crew member's wedding accounts for another. Inés includes the paid terms and unresolved claims with it, then the first catch sheet.

Her clock is still four minutes fast. The records use the proper times. You could pay for another interval of care or close this chapter where its work has brought you. On the schedule, boats are preparing voyages that use your help and voyages arranged without it.`,[care(),food(),record('Close the harbor chapter with its alternatives still visible')],{final:true}),
S(G,1,'The grain weighed twice',['cycle','harvest','regional','food-issued'],`Ruth reads the farm district's two weights from her own address. One is grain delivered; the other is grain promised. She places them side by side for the cooperative, whose treasurer has the seed purchase waiting.

For a while the discussion circles those columns. Then the farmers ask what your roots will take from the same ground. A buffer could feed people through an interval, irrigation repairs could serve the next crop, care could protect the soil. Ruth is helping them read the account. Indian land-use decisions remain with their own authorities.`,[food(),regional('granary_canals'),care(),record('Keep promised and delivered grain on separate lines')]),
S(G,2,'The canal gate at midnight',['regional','care','cycle','service'],`The irrigation gate failed at night. The crew's note names the person who found it, the section that lost water, and the repairs made with parts already in store. Alongside the damage is a fairly precise account of what they know how to mend.

Ruth relays their question about the proposed installation: will they still be able to maintain the old system? Canal repairs and less water-intensive food commons need different supplies. Food relief could give them longer to decide. Either project will still require their consent.`,[regional('granary_canals'),regional('granary_commons'),food(),record('Retain the actual repair record without commissioning new work')]),
S(G,3,'The protected field and the hungry body',['harvest','care','regional','cycle'],`From your regional view, the disputed strip is narrow. The cooperative sends a closer map. A pump can be reached across it; a crop rotates through it; an older farmer works there without having to cross the road.

You feel the available matter under these uses, and the need to draw it in. Ruth reads the proposed interval of protection, including its cost. You may stop local harvesting, keep care supplied, or leave the claim unsettled. The rest of the district has not agreed to become your reserve. On the closer map the road takes a long bend around the fields.`,[stop(),care(),food(),record('Keep the disputed use unresolved')],{turningPoint:true}),
S(G,4,'An emergency with a renewal box',['political','resistance','safeguard','cycle'],`A new date has been written in the emergency form's renewal box. Under it, the previous date can still be read. Ruth asks when the protection ends and who can object to its renewal.

She asks next about the service being supplied and the armed operation's own provisions. The councils give different answers. They may accept a bounded defense or an inspected agreement; having taken food earlier has not made their farms a protectorate. The form goes back through the discussion with its old date still showing.`,[safeguard(),defense(),politics(),record('Retain the emergency’s actual scope without renewing it')],{turningPoint:true}),
S(G,5,'The convoy that is not the harvest',['food-issued','migration','evacuation','political'],`The route report is on the desk when the crop report arrives, its envelope marked with mud. Ruth reads both before answering the telephone. What happened to the delivery is recorded in one; what the next planting needs is in the other.

A household preparing to leave counts the cost of beginning elsewhere. Another is counting seed. Food, a paid journey, and local production each have a request waiting. The journey needs a willing receiver and a confirmed arrival; the fields need work after the relief has gone.`,[food(),evacuate(),regional('granary_commons'),record('Keep relief, movement and production as distinct outcomes')]),
S(G,6,'What grew in the unworked strip',['care','stop','harvest','harm','cycle'],`The surveyor lifts soil from the unworked strip. It holds together in the hand. Surviving plants cast shade, and water no longer runs straight off. Beside these observations, the report lists what has not returned.

Ruth asks next about the families. She checks their addresses and asks whether anyone is being held against their will. Any confirmed deaths belong in a separate account. She reads the requests for care, restraint and departure, trying to match the next allocation to the people who need it.`,[care(),stop(),evacuate(),record('Retain the separate ecological, custody and loss accounts')]),
S(G,7,'The harbor lesson arrives by correspondence',['cycle','regional','safeguard','food-issued'],`The Magellan correspondence arrives without cargo. Cooperatives read it for the account of equipment kept ready while another service did its work. They want to know what that alternative cost.

Ruth attaches your earlier regional decisions and the outcomes, including any failures. Inspection here would have to examine this district's installation. Food commons would have to be built here, then maintained. Across the distance, the harbor has supplied something to ask about. The local bills are still waiting.`,[safeguard(),regional('granary_commons'),record('Retain the comparison without claiming an imported benefit')],{linkCampaignId:P}),
S(G,8,'The cost of saying no this season',['safeguard','cooperation','political','regional'],`The council's refusal remains in the minutes. So does the food estimate for tomorrow morning. Several people are impatient; Ruth records their objections without striking out the council's reasons.

A limited project could proceed under an earned local agreement. Relief could buy time for further discussion. The inspector asks for the bills and an appointment at the working installation. The proposed scope names this place, and those deciding it retain the right to refuse later work. They turn back to the food estimate.`,[cooperate(),food(),safeguard(),record('Retain the refusal and its real material difficulty')]),
S(G,9,'The standing order comes due',['care','regional','cycle','food-issued'],`The next request is a small one among messages from many louder places. The pump and soil work need another interval of support. Ruth places the original promise above the new bill.

You can trace what operated, what was offered, and what remains unpaid. Renewed care would last a definite period. Food would come in a finite allocation from its consenting owner. The district needs an answer in time to arrange the next ordinary shift.`,[care(),food(),record('Keep the standing costs visible without another promise')]),
S(G,10,'A protectorate on someone else’s map',['political','resistance','cooperation','harm'],`On a broadcast map, the district has become a protectorate. In the council papers, the questions are more particular. Can the guard be dismissed? Who has come home? Who remains held inside a body they cannot command?

Ruth keeps those questions beside the next proposal. A militia attack needs a practical response; an offered agreement needs its scope examined; people leaving need a receiver. She reads from the local account while the broadcast continues elsewhere.`,[politics(),safeguard(),evacuate(),record('Keep the signed terms and accounts of what happened instead of the slogan')],{turningPoint:true}),
S(G,11,'Seed retained for another planting',['regional','cycle','care','harvest'],`The packet ends with seed set aside for planting. Someone must leave that amount uneaten and unsold through the interval before it can be used. Your own harvest decision is waiting beside theirs.

Protection or continued care could preserve more choices for the coming season, at a cost to you now. The earlier claims remain attached. Where the field has been destroyed beyond recovery, the report marks it plainly. The seed allocation concerns the ground that remains.`,[stop(),care(),food(),record('Retain the actual remaining productive future')]),
S(G,12,'The district’s next argument',['cooperation','regional','cycle','care'],`The council is arguing over where to put a market shelter. Ruth includes the agenda with the closing packet. There are repair bills too, the departure book, and the names for which the district still wants answers.

You may pay for another interval of care or food, or leave this account at its present result. Some claims will remain unsettled. The shelter discussion has already moved on to access, shade, and where the stalls will stand when the next crop comes in.`,[care(),food(),record('Close the regional chapter without closing its people’s future')],{final:true}),
]);

/** Scene-specific institutional readings when no identified adult can presently
 * correspond. These never attribute new speech, presence or consent to a person. */
export const EARTH_PRESSURE_DOCUMENTARY_EXCERPTS=freeze({
'pressure-antarctic-01':`The oldest specimen label and the station utility sheet describe the same thing in different units. One has a drawer number. The other has a heating bill. Between them lies the change from something a station can store to something it must live beside.

A water installation could make that burden useful. Habitat care could protect some of the ground around it. Both would add work to future shifts. The bill leaves a practical question: which existing job can wait, and which cannot?`,
'pressure-antarctic-02':`The experimental diagram shows two trays, one warm and one cold. Small annotations complicate the obvious conclusion: different water, different exposure, an uncertain comparison. The promising result still needs a fair trial.

A pause in harvesting would leave a quieter interval to measure. Paid care would need its own operating record. In the margin, the exit condition has been underlined. A trial becomes harder to end once ordinary work has begun to depend on it.`,
'pressure-antarctic-03':`The containment map has three boundaries drawn over the same ground: the area needed for research, the wider environmental margin and the space needed to keep station equipment accessible. The lines almost meet. Almost is the difficulty.

A protected interval would give the ground time. An inspection could establish a narrower working agreement. A refuge would answer a different risk. None can settle every disagreement by moving one convenient line. The original version remains beneath the amendments.`,
'pressure-antarctic-04':`The duty sheet gives the installation a place among mundane tasks: a seal to check, a pressure reading, a manual round if the automatic system stops. There is no empty night simply because its sponsor has turned elsewhere.

Two more minutes of supplied care would cover a real interval of work. A finite food buffer would cover a different need. The question on this page is smaller than the original promise and more persistent: what will still be working on the next shift?`,
'pressure-antarctic-05':`The warning packet separates a located concern from the much larger argument around it. Its map is small. The possible responses are not interchangeable: a stocked refuge, an armed defense, or a funded answer to the institution raising the alarm.

Each would put different people and resources in motion. The station roster runs alongside the proposal, with ordinary maintenance still waiting to be done. Precaution has a cost before anything happens, and a poor precaution can create another emergency.`,
'pressure-antarctic-06':`The incident papers and the duty roster cannot be added together. A damage total answers one question. A departure entry or a confirmed reply answers another. The missing answers have been left visible rather than rounded into a comforting conclusion.

Shelter and transport remain practical choices. A route needs somewhere willing to receive its passengers; a refuge needs supplies after it opens. Neither decision requires the account to invent a fate for a name that has not yet been located.`,
'pressure-antarctic-07':`The hearing papers place the service schedule beside the objections to it. A useful pump can reduce a dangerous task while making its next failure harder to bear. The objection does not disappear because the water is needed.

Inspection could make the terms more accountable. Continued care would take ordinary supplies. Food could give the discussion a little time. The unresolved question is whether accepting the service leaves a meaningful way to refuse the arrangement around it.`,
'pressure-antarctic-08':`The station’s containment terms are filed beside the earlier harbor decision, with both original versions intact. Their resemblance is useful; their different addresses matter more. A boundary agreed on King George Island does not travel across the sea as permission.

The comparison identifies questions the next place can ask: who pays, who inspects, and who can stop the work? Any failed intervals belong beside the successful ones, with the conditions recorded for comparison.`,
'pressure-antarctic-09':`The second winter estimate has improved in one column and worsened in another. Less manual work can mean more dependence on an installation that must keep running. Where ground was lost, the repair estimate still has a limit.

The word “temporary” now sits beside a review date. Another interval of care or restraint would have a definite end and an ordinary bill. The first decision remains attached, so the station does not have to negotiate its whole history again.`,
'pressure-antarctic-10':`The inspection sheet certifies an observed interval. It does not certify every possible future. Its place name, cost and limits occupy more space than the word “cooperation.”

That narrow agreement could still be useful. It could permit work here while leaving another shore free to refuse. The final question concerns the next disagreement: can the station object without losing the very service that makes objection difficult? A durable arrangement needs an answer beyond the signatures.`,
'pressure-antarctic-11':`The maintenance papers include a door closer, a boot rack and a switch awkward to reach in gloves. Their modest repairs sit beside the larger containment decisions. The station has continued to be an ordinary workplace throughout the extraordinary argument.

Another support interval could change whose alarm sounds tonight. It would not settle every earlier claim. The small bills make that distinction tangible: a useful relationship is partly made of hours that never become an announcement.`,
'pressure-antarctic-12':`The handover form ends this packet without declaring the station’s future settled. It lists the installation, its operating burden and the boundary a new custodian needs to understand before taking a shift. Any failed commitments remain attached.

There is room for another bounded commitment, and room to stop at what was actually accomplished. The blank line at the bottom is for a successor’s objection. A relationship has to survive the people who first learned how to describe it.`,
'pressure-coast-01':`The catch sheet gives a landing weight, a date and a fishing ground. On its own, it cannot explain why the weight changed. Currents move; crews change routes; productive water can also be damaged by a hungry new neighbor.

Care or a pause in harvesting could protect a further interval. A finite food buffer could ease a different pressure ashore. The harbor’s first useful question is concrete: what can keep working while there is still enough time to find out what changed?`,
'pressure-coast-02':`The cooperative’s cost sheet follows a boat even when it stays ashore. Debt and maintenance do not stop with the engine. Sailing farther adds fuel before it adds any certainty about a catch.

Protecting productive water therefore carries an immediate burden as well as a possible later benefit. Food could bridge part of the interval; care would need continued supplies. The households do not all face the same choice, even when the map gives their boats the same harbor.`,
'pressure-coast-03':`Three signature spaces remain on the quay proposal. Pilotage, works approval and the cooperative’s mandate cover different decisions. Combining the pages does not combine the authority behind them.

A limited repair or inspected service could still be worth doing. Its useful scope is this work at this place, with a bill someone can read and a review someone can invoke. The channel boundary is marked in pencil. It has not become a border around every nearby shore.`,
'pressure-coast-04':`The movement papers run in both directions. Some households are leaving the port; others are arriving because work remains. The two columns cannot be cancelled into a story about the same people.

Food could keep a departure from becoming the only immediate option. A funded route could help people who want to go, provided a receiving place is ready. A berth, a bus seat and an occupied shelter are different stages of a journey. The paperwork keeps space for all three.`,
'pressure-coast-05':`The port warning identifies an armed operation in the network. The ice plant’s maintenance schedule makes clear why the surrounding argument matters: without cooling, a landed catch starts losing value while crews are still unloading it.

A supplied defense, a protective refuge and an answer to a civic demand would each address a different fear. The route out matters alongside the route in. Keeping the plant useful should not require treating everyone who works near it as part of the fighting.`,
'pressure-coast-06':`The dispatch account now includes losses from the clash. Lost material has a number; the questions about people need their own answers. An uncertain name has not been replaced by either a reassuring assumption or a death notice.

The cold store, departure routes and next shift still need decisions. Relief could buy time. An inspected agreement could change what happens next. Neither can make the afternoon disappear from the account, however much work resumes afterward.`,
'pressure-coast-07':`One line on the invoice concerns equipment kept available while the alien service did its work. The expense is easy to dismiss on a good day. An interruption makes its purpose clearer.

A second way to do a job costs money on the days it is not used. Inspection, food and continued care can each help preserve a little room to choose. The earlier promise sits beside the new invoice, allowing its practical cost to be judged after the excitement of the first bargain.`,
'pressure-coast-08':`The Antarctic containment terms sit beside the harbor’s own decision. Both retain their amendments and their original limits. The comparison draws attention to a small but decisive provision: who can stop the trial?

A protected interval or funded inspection here would need its own authority. The station’s experience can supply a useful question, not a borrowed signature. Keeping separate copies for separate institutions makes the arrangement less elegant and much harder to mistake for universal permission.`,
'pressure-coast-09':`The next catch sheet arrives with its weather note and fishing-ground details still attached. A changed landing is worth recording without turning one interval into a verdict on the whole fishery.

Any breathing room has competing uses. Care could continue. A harvest limit could remain in place. A finite buffer could be replenished for households ashore. A better market morning can help people through the day; it does not settle earlier losses or decide who owes whom an answer.`,
'pressure-coast-10':`The reopening papers have more than one place to sign. Inspection, pilotage and return to work concern different risks. A quay can be useful again before everyone agrees that the terms are acceptable.

The cooperation clause ends at a named place and a named kind of work. If its conditions have been met, that modest scope can make something possible. Nothing on the next page silently extends it to another shore. The remaining refusal is part of the arrangement, not a printing error.`,
'pressure-coast-11':`The forwarding instructions preserve an old address beside a possible new one. A departure and a confirmed arrival answer different parts of the problem; neither tells the office to guess where an individual can now be reached.

Another journey could help people still waiting to leave. Food could help those staying. The earlier passengers remain at their recorded destinations rather than becoming available for another rescue. Movement has changed the port through many small decisions that deserve to remain distinguishable.`,
'pressure-coast-12':`The sailing schedule has ordinary gaps alongside the exceptional ones. A harbor must leave room for weather, repairs, crew arrangements and plans that do not concern its largest neighbor.

The regional packet closes with the original catch sheet, the paid terms and the unresolved claims. Another interval of care is possible. So is leaving the chapter at its present result. A useful relationship would let the harbor make future plans that include the organism, and future plans that do not.`,
'pressure-granary-01':`The grain account has separate lines for delivery and promise. Their difference becomes urgent beside the next seed purchase. A quantity that has not arrived cannot be planted, eaten or paid to someone already waiting.

A finite buffer could ease the interval before the crop. Irrigation work could address the next season. Care could protect productive ground that your own hunger also uses. Each asks something different of the district, and each leaves a bill after the proposal has been read.`,
'pressure-granary-02':`The canal maintenance sheet divides the work into a damaged gate, the stretch it serves and the parts needed for repair. It describes a system with its own history of ordinary expertise, rather than an empty field awaiting a new owner.

Canal repairs and less water-intensive food commons have different costs and dependencies. Relief could give the discussion time. The practical test is whether the chosen work leaves local crews able to keep the district functioning when attention moves elsewhere.`,
'pressure-granary-03':`The field-use map and the regional view disagree about what looks small. A narrow strip can contain a season’s rotation, pump access and the easier route across a working farm. Its area alone does not explain its value.

Your appetite remains real. So do those uses. A bounded harvest stop would cost immediate growth; care would need supplies. Leaving the claim unresolved would also have consequences. None of these choices turns the whole district into a reserve its inhabitants have agreed to maintain for you.`,
'pressure-granary-04':`The emergency form has a renewal box with the previous date still visible beneath it. A protective arrangement can acquire the weight of government when its end becomes harder to specify than its beginning.

An inspected agreement and a supplied defense answer different needs. The documents ask who may object, what service is actually promised and when it will be reviewed. Accepting a food delivery does not answer all three. The district’s institutions retain separate positions on the next proposal.`,
'pressure-granary-05':`The delivery report and the crop report concern the same district but different futures. Relief can help people through the immediate interval. A viable next planting requires work that continues after the convoy has gone.

Households preparing to leave face the cost of starting elsewhere; households remaining face the cost of seed. Food, a funded departure and local production offer different kinds of help. A receiving authority must be ready for the journey, and somebody must keep the growing system working.`,
'pressure-granary-06':`The field survey lists what can still be supported and leaves the unrecovered losses visible beside it. Soil, water and surviving plants do not tell the whole story of a place. Families have departures, custody questions and known losses of their own.

Care or restraint could change the ground’s next interval. A funded route could help people who want to leave. The useful question is which help fits the condition here. Choosing a dramatic word for the district does not answer it.`,
'pressure-granary-07':`The harbor account reaches this chapter as a comparison, not a delivery. Its expensive lesson concerns keeping another way to do a necessary job. The distance between the two places has not disappeared because their papers can be read together.

An inspection here could test this district’s work. Food commons could reduce dependence if built and maintained. The earlier regional choices remain attached, including any commitments that failed. Their value is in what can be learned from them, rather than a benefit imported merely by retelling them.`,
'pressure-granary-08':`The council’s objection sits beside the food estimate for the following morning. A refusal does not make the shortage easy. The shortage does not settle the argument in favor of whoever can offer the fastest help.

An inspected local agreement could permit a limited project. A finite relief allocation could make more time for the decision. The conditions need a place, a purpose and a real way to object later. Those limits are what make the signature worth asking for.`,
'pressure-granary-09':`The next request is smaller than the first intervention: another operating interval, another supply allocation, the work required to keep a useful arrangement ordinary. It is easier to overlook while other regions ask louder questions.

The first promise remains above the request. Care could be renewed for a definite period. Food could be allocated in a finite amount. The steady bill is the part of cooperation that arrives after the ceremony, when there is nobody waiting to take a photograph.`,
'pressure-granary-10':`An outside description calls the district a protectorate. The local papers ask harder questions: which guard can be dismissed, which agreement can be refused, which service remains supplied and where people can choose to go.

A political response, a safeguard or an evacuation would change different parts of that situation. The name on someone else’s map cannot decide among them. The next decision still has to fit the people, authority and material conditions of this particular district.`,
'pressure-granary-11':`The seed allocation describes something useful that must not be eaten or sold immediately. Its value lies in a later planting. A protected harvest interval asks a related sacrifice of an organism that can otherwise turn productive ground into present growth.

Care, restraint or food could support the next decision at a real cost. Earlier losses remain on the survey. Keeping a future possible is worth distinguishing from a claim that everything lost has returned.`,
'pressure-granary-12':`The next council agenda has room for an ordinary market shelter. The regional account closes beside that smaller argument, with repair bills, departure entries and unresolved claims still attached.

Another bounded care interval or food allocation could help. Ending this chapter at its actual result is also a choice. A useful relationship need not settle every dispute to leave people able to plan another season. Their next planting is more than a verdict on the organism they encountered.`,
});
