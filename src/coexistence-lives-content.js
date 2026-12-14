/** Authored correspondence. These people and collectives keep their native
 * identity owners; no scene creates a resident, permission, resource or pardon. */
const freeze=o=>{if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
const native=(id,label,semantic,kind,stance='cooperative')=>({id,label,mode:'native',semantic,kind,stance});
const watch=(id,label,stance='cooperative')=>({id,label,mode:'watch',stance});
const refuse=(id,label,stance='independent')=>({id,label,mode:'boundary',stance});
const service=(kind='water',label='Fund a separate public water service')=>native(kind,label,'fund-service',kind);
const civic=(kind,label,stance='independent')=>native(kind,label,'institution',kind,stance);
const backup=()=>native('backup','Pay for the workers’ independent fallback','fund-civic-backup','', 'independent');
const inspect=()=>native('inspect','Pay for the current open inspection','publish-inspection','');
const promise=(kind,label)=>native(`promise-${kind}`,label,'city-promise',kind,'independent');
const repair=()=>native('repair','Pay for repair and resident inspection','city-repair','restitution','independent');
const occupy=(kind,label)=>native(kind,label,'occupation',kind,'independent');
const release=()=>native('release','Release the surviving custody cohort','release-living-custody','release','independent');
const relief=()=>native('relief','Cancel only the outstanding quota arrears','relieve-quota','','independent');
const scene=(role,order,title,kinds,body,choices,extra={})=>({id:`lives-${role}-${order}`,role,order,title,kinds,body,choices,minDelay:30,...extra});
export const COEXISTENCE_LIVES_ROLES=freeze([
 {id:'scientist',name:'The first scientist',description:'The station contact desk keeps Rao’s methods at work as the organism changes and the evidence accumulates.'},
 {id:'dockworkers',name:'The harbor shifts',description:'The harbor shifts write about the work beside your body; tug captain Inés Alarcón sometimes carries their words.'},
 {id:'survivors',name:'Those who will not forgive',description:'The loss register records useful help alongside the harm, under the authority of people who may never forgive.'},
 {id:'miri',name:'Learning to live around you',description:'Miri Sen learns the unfamiliar work beside you while making room for a life beyond it.'},
]);
export const COEXISTENCE_LIVES_SCENES=freeze([
 scene('scientist',1,'The second label',['service','disclosure'],`The station sends back a sample sheet with two labels. Chemistry occupies the first. On the second, beneath the names of those allowed to handle the sample, a space has been left for your answer. The researchers want to repeat the useful result while your attention is elsewhere.

{scientist} has attached an amended chart and the mistaken original. You follow the same measurement across both pages until you find the error.

“Yours must be checkable too.”

A public water trial would provide a comparison. Independent station utilities would leave more equipment in the researchers’ hands. You could decline the collaboration; the sample sheet provides for that. For now, both versions of the chart remain in front of you.`,[service(),watch('first-test','Arrange a short, supplied service trial'),civic('civic_utilities','Co-fund the independently run station utilities'),refuse('separate','Decline the shared research recommendation')]),
 scene('scientist',2,'A cup beside the instruments',['service','city','regional'],`Beside the clean-water reading in the latest log, the night crew has recorded its finishing time. Someone added “always on time,” then crossed out the first word. The crossing-out is still legible.

The administrator would hold the report until the station has a tidier run. {scientist} asks to publish this one with both annotations. There are people waiting to see it, including harbor workers who want to know what reliable equipment has done to the length of their shifts.

You could supply another trial. With an independent fallback, the crew could compare the service against something it controls. Or the station could continue its observations without recommending a closer partnership. The next blank row in the log has room for the hour as well as the reading.`,[watch('repeat','Offer another measured interval of service'),backup(),refuse('distance','Keep the research advisory relationship separate')]),
 scene('scientist',3,'The room inside a body',['body','city'],`At the contact desk, the plan of the inhabited galleries has been laid beside Miri’s maintenance notes. A penciled escape passage runs through a wall you are capable of moving. Your sense of that wall is pressure and living tissue; on the drawing it is a place people must get through.

{scientist} asks where the door handle will be. Miri’s notes ask whether a shift can finish when your attention is elsewhere.

Someone has marked a room PRIVATE. Funding a public boundary could make that marking binding. An independently controlled refuge would offer other shelter, and an inspection would let another observer check the passage. The channel can also withdraw its recommendation for closer habitation. The pencil line alone settles none of this.`,[promise('homes','Pay for a binding boundary around their homes'),civic('protected_refuge','Co-fund an independently controlled refuge'),inspect(),refuse('no-room','Withdraw this channel’s recommendation for closer habitation','refusing')]),
 scene('scientist',4,'What the experiment cannot say',['harm','coercion','occupation','cooperation','service'],`{route}

“The population adapted” has disappeared from the draft. In its place, {scientist} has written questions about particular people and the choices they were allowed. The administrator wants a caption short enough to fit beneath the figure. The amended questions run down the margin.

The researchers could recommend shelter under separate authority. They could ask for the release of people still held in forced custody, or judge a limited trial of service. Withdrawing their recommendation remains possible.

Where an interview cannot be obtained, the draft leaves a gap. The archived recordings are kept with their dates; nobody has cut an old answer into the place reserved for a new one.`,[release(),civic('protected_refuge','Fund shelter under its separate civic owner'),watch('narrow','Offer a limited, service review'),refuse('witness','Accept the channel’s refusal to sponsor joint work','refusing')]),
 scene('scientist',5,'An argument with the harbor',['service','city','regional','cooperation'],`Grease marks the edge of the harbor’s scanned timetable. A line across it shows where the dockworkers expected to stop; the station’s proposed repeat measurement falls on the other side. Each office had thought the other understood.

{scientist} writes the objection into the experimental record. The shift office replies with the cost of a spare pump.

With a fallback under their own control, the workers could stop without leaving the service to fail behind them. An open inspection could examine the arrangement as it stands. The offices could also retain separate files and decline a joint recommendation. You read back through the timetable, this time following the hours of work rather than the intervals between measurements.`,[inspect(),backup(),refuse('separate-files','Keep separate files and decline the joint recommendation')],{link:{role:'dockworkers',order:2}}),
 scene('scientist',6,'The repair that changes the question',['restoration','regional'],`The works office has space for one photograph. The loss register has asked for two: the repaired ground and the same place before the harm. In the new image, recovery and permanent change are difficult to distinguish at a glance.

{scientist} circles RESTORED in the caption. “What can live here now?”

The photographs could be made smaller. There is no need to discard the older one.

You could fund independently tended habitat, protect what remains through a public promise, or repair a broken undertaking. Another service trial would provide further evidence. The research endorsement can still be withheld. Both images accompany the question, their edges showing enough of the surrounding ground to locate the place.`,[promise('habitat','Pay for a public promise to protect the remaining habitat'),repair(),civic('ecology_restoration','Co-fund ecological restoration'),watch('test-repair','Review another interval of maintained service'),refuse('no-endorsement','Withhold the research endorsement of closer integration','refusing')]),
 scene('scientist',7,'The notebook remains open',['service','cooperation','restoration','city'],`The notebook will not close flat. Corrections, measurements and withdrawn recommendations have accumulated in it, along with an answer that would have helped more if it had arrived sooner. {scientist} changes its proposed title from “What We Learned to Trust” to “What We Can Check.”

The remaining questions concern the next duty crew: its instruments, the doors it can close, the service it will need through a tiring shift. Independent utilities would need funding. A further review would need another interval of work before anyone could judge it. You could also end this collaboration with the station’s authority intact.

The sample labels have not been replaced to match the new title. Each still belongs to the material it first described.`,[civic('civic_utilities','Endow the current independent utility project'),watch('last-test','Accept one last independently judged service interval'),refuse('archive-separate','Close this exchange with separate authority intact')]),
 scene('dockworkers',1,'The hook that comes back empty',['passage','arrival','service','city'],`A boot print on the drawing extends beyond the safe edge of the quay. The dockworkers have measured the backward step of a loader carrying a hook and chain; your new surface has changed the available room.

The shift office welcomes the warmth, then asks you to move the edge. Both requests are on the same sheet.

{harbor}

You could pay for a protected way out, help fund utilities under the harbor’s control, or offer a limited trial of the service already there. Declining the shared-work proposal is possible too. The drawing follows the chain from the hook to the loader’s hands, leaving enough space to show where the next step ought to land.`,[promise('withdrawal','Pay to keep a working way out'),civic('civic_utilities','Co-fund the harbor’s own working utilities'),watch('trial-shift','Offer a short service trial'),refuse('ordinary-port','Decline the shared shift recommendation')]),
 scene('dockworkers',2,'Who signs the stopping time',['service','city','occupation'],`The stopping time in the shift report is red. A loader stayed late because shutting down the warm conduit had become too disruptive. The supervisor has called it an exception; on the next page the workers have listed three such evenings.

Their reply includes the diagram again, with a request to put the spare pump on it. Before the next cargo, they want to know who will be able to stop the line.

An independent fallback could give them that choice without sacrificing the service. Inspection would make the present record public. They also ask for a protected way out during a dispute. If you decline closer work, the recommendation ends, with the late hours still entered against their dates.`,[backup(),inspect(),refuse('own-clock','Keep the shift book outside your operating schedule')]),
 scene('dockworkers',3,'The spaces on the manifest',['passage','arrival'],`The clerk has redone the harbor manifest. Cargo weight now occupies a separate column from passenger places. An empty seat had helped the earlier total balance; the correction leaves a discrepancy for the morning meeting to examine.

{route}

The shift office wants a place to wait outside the machinery, with lighting that does not require someone to keep working. Independently owned shelter could provide it. The workers may accept another limited service agreement, or refuse the recommendation for closer work.

The clerk checks the arrival names against the places again. Recorded voices can remain in the archive, but none will be entered as a passenger newly delivered to shore.`,[civic('protected_refuge','Co-fund the independent harbor refuge'),watch('keep-shore','Support another measured shore-service interval'),refuse('no-signature','Accept the workers’ refusal to recommend closer work','refusing')]),
 scene('dockworkers',4,'A map with two signatures',['service','city','body','regional'],`The station’s map comes back from the dockworkers with another route drawn on it. This one leads away from a job without leading out of town. Beside it they have marked the workshop that closed when your heat became cheaper.

{harbor}

An independent workplace would need its own orders, wages and bills paid. It could employ people who had no wish for closer ties with you. Funding it would give the new line somewhere to lead; inspection could make the current arrangement easier to question.

The two offices can also keep separate maps. The workers have signed beneath their addition and asked that the signature remain there, attached to the route they mean rather than to an invitation written by someone else.`,[civic('alternative_factory','Co-fund an independently owned alternative workplace'),inspect(),refuse('separate-lines','Retain the separate map and decline integration')],{link:{role:'scientist',order:2}}),
 scene('dockworkers',5,'The shift after the loss',['harm','coercion','occupation','service','city'],`{route}

The form comes back unsigned. The shift office has left the acknowledgment of improved conditions in place and struck through the clause that would settle its complaint. You can still read the deleted words.

The accompanying letter asks what happens to the people and accounts involved. Surviving captives could be released. Outstanding quota arrears could be forgiven. Where civic authority can be restored by agreement, the garrison could cease to decide for the town.

The workers may take practical help and continue organizing against your rule. A limited service review would not promise reconciliation, and they may refuse this shared-work proposal altogether. The space for their signature remains empty while you consider the crossed-out clause.`,[release(),relief(),occupy('reconcile','Pay to return civic authority'),watch('work-only','Offer bounded service without claiming reconciliation','independent'),refuse('organize','Accept a refusal of further shared-work sponsorship','refusing')]),
 scene('dockworkers',6,'A harbor that can route around you',['restoration','regional','service','city'],`In the waterfront report, the shift office has marked the parts of the latest working result that remain useful when your contribution falls: the separate pump meter, the workshop key, the clerk’s ability to enter a refusal and keep the job.

{harbor}

There are still costs to meet. An independent alternative needs money; where occupation continues, protection for the clerks must be backed by the administration’s terms. A limited service contract could continue without drawing the harbor into a closer partnership.

The margin describes the hoped-for port as boring. You turn back to the marked entries. These are the arrangements the workers want to rely on during a day when nobody has time to argue with you.`,[occupy('protect','Fund generous services and protection for the clerks'),backup(),civic('alternative_factory','Pay the share of an independent alternative'),watch('separate-contract','Keep a measured contract without closer integration','independent'),refuse('bypass','Choose a harbor relationship built on alternatives')]),
 scene('dockworkers',7,'The ordinary return',['arrival','passage','service','city'],`The workers compare the next report with their first letter. Against the drawing of a boot outside the safe line, they can set an ordinary completed result: a finished shift, a service that ran, or an arrival at the named destination.

{harbor}

A note beside the old drawing says that the hook must come back. There is room beneath it for the next measurement.

You could accept another bounded service review or help fund the harbor’s separately owned utilities. The exchange can also end here, leaving future invitations to each port. Tomorrow’s crew will still have to handle the chain, judge its reach and decide how much room it needs.`,[watch('repeat-contract','Accept the next measured harbor service review'),civic('civic_utilities','Co-fund the independent harbor utilities'),refuse('independent-return','Finish with independent work and separate future invitations')]),
 scene('survivors',1,'Do not put our names under thank you',['harm'],`Someone has ruled through “Reconciliation” at the top of your proposed heading. The loss register returns it with a request to keep offers of help under a separate heading.

{survivor}

Tonight’s need is shelter. A refuge under independent authority would keep its own keys; a binding public promise could protect homes from another decision to feed. The community may accept a useful interval of service without a ceremony attached.

It may also refuse the offer. The register does not give you names to approach again in search of a different answer. Before the requests about beds and boundaries, it retains the page for the lives that ended.`,[promise('homes','Pay to make the home boundary binding'),civic('protected_refuge','Co-fund shelter without a reconciliation condition'),watch('help-without-pardon','Offer service without asking forgiveness','independent'),refuse('refuse-pardon','Accept refusal and close this channel’s joint-work offer','refusing')]),
 scene('survivors',2,'The delivery is not the answer',['service','city','arrival','regional'],`A separate column in the register acknowledges what has arrived or continued to work since the first reply. The distribution clerk is preparing for the next queue. Will people who criticized you have the same access as those who did not?

{survivor}

The receiving community asks about a fallback it controls and utilities that can operate without a favorable interview. These arrangements can be accepted where the institutions can meet their share of the cost. The sponsorship proposal can also end.

The clerk wants the answer in time to apply it to tomorrow’s distribution. The acknowledgment of useful work stays in its column; nobody has authorized moving it over the older objection.`,[backup(),civic('civic_utilities','Fund the receiving community’s separate utilities'),refuse('no-balance','Keep the independent offer and refuse a common balance','refusing')]),
 scene('survivors',3,'A living person is not a receipt',['coercion','occupation','cooperation','service'],`Beside the loss account, the register places the words of a living speaker in a maintained chamber. The two records require different answers. A person still alive may ask to be released; people who were consumed cannot be asked to accept what replaced them.

{route}

The reply asks that the living speaker be allowed to finish. Release could remove a surviving cohort’s compulsory custody. Shelter under another institution could provide a separate door. The proposed partnership may be refused.

The register keeps the speaker’s continued support in the account, together with the circumstances of that support. It will not enter this voice in place of another, or change a compulsory arrangement to voluntary by changing its name.`,[release(),civic('protected_refuge','Support separate shelter for eligible living residents'),refuse('no-substitution','Refuse a joint recommendation based on substituted lives','refusing')]),
 scene('survivors',4,'The witness and the applicant',['service','city','regional','cooperation'],`The register has returned the researchers’ checking method with a new field on the form. A witness applying for help must be able to give evidence against the provider. The administrator objects to its tone. The clerk leaves the field in place.

An open inspection could let people challenge the current arrangement. With a fallback outside your control, they would risk less by doing so. A broken public undertaking would need repair beyond the altered form. Refusal of a joint recommendation is also possible.

The clerk will need to process applications and witness statements from the same town. The revised method asks how those papers can pass through the office without one being held until the other is withdrawn.`,[repair(),inspect(),backup(),refuse('witness-first','Keep the witness independent of your proposed partnership','refusing')]),
 scene('survivors',5,'What grows beside the missing place',['restoration','regional'],`The repair crew has framed a photograph of the new growth. The old warning sign sits at its edge. When the crew asks to remove it, the loss register suggests a different camera position, one that will show the growth and the place where the sign stands.

{survivor}

Habitat under independent care could preserve living space beyond your body. A further service interval could give the community time for its other decisions. Repairing a broken boundary could make a public promise usable again. None would bring the missing people into the photograph.

The register is willing to describe the repair by its own name and record what succeeds. A reconciliation bargain is not part of that permission.`,[civic('ecology_restoration','Co-fund independently owned ecological repair'),watch('practical-time','Offer another useful interval without a pardon','independent'),refuse('missing-place','Keep the repair outside a reconciliation bargain','refusing')]),
 scene('survivors',6,'An ally for this one task',['occupation','cooperation','service','city'],`The new letter is about a pump. Its proposed agreement has an end date, and the clerk has underlined the task it would cover. There may be enough common interest to work together for that interval.

A supplied service trial would still have to earn the community’s cooperation. Independent utilities would let it use the help without entering a deeper relationship. If the garrison remains in authority, returning the town to its civic government would answer a different part of the dispute. The community may continue to refuse.

Attached is the first page of the loss register. The clerk asks that it remain attached when you return the pump proposal, so that the limited agreement can be read with its conditions.`,[occupy('reconcile','Pay to return the town to its civic authority'),watch('one-task','Seek cooperation for one verified service interval'),civic('civic_utilities','Fund the useful task under independent authority'),refuse('still-no','Accept continued refusal of the shared proposal','refusing')]),
 scene('survivors',7,'No final word of forgiveness',['arrival','restoration','service','city','cooperation'],`The community has sent its last letter in this exchange. It concerns unfinished work and disagreements among people who will go on judging what happens. It offers no final verdict on you and no promise of forgiveness.

{survivor}

You could undertake another limited, measured task. Independently owned shelter could be funded while the argument continues. Or the proposal could end at the present distance. The register gives none of these choices the approval of the dead.

Its dates remain intact as the letter closes. If a useful relationship continues beyond this page, the people maintaining it will include those who still refuse to forgive.`,[watch('continue-limited','Continue with a single measured, limited undertaking','independent'),civic('protected_refuge','Leave independently owned shelter funded'),refuse('no-final-pardon','Close the proposal without promising forgiveness','refusing')]),
 scene('miri',1,'The blue cup and the new wall',['household','service','city'],`The water-work plans come out of Miri’s bag beside a blue cup. Rhea has repaired the handle twice and still prefers the first repair. Miri sets the cup down by the unfamiliar plan.

She knows how to work on the old pumps. The wall beside these drawings is alive, and she asks how to tell you to hold still while she works. She would rather not call a diplomatic meeting each time.

Independent utilities could keep familiar controls in the crew’s hands. A short service trial could give her time to learn the new ones. She can decline the partnership instead. She has arrived with a trade already learned and questions about the next part of it.`,[civic('civic_utilities','Co-fund the utility where the household works'),watch('learn-operation','Offer a measured interval for learning the real service'),refuse('own-trade','Keep Miri’s trade independent of a shared-work offer')]),
 scene('miri',2,'The sound that is not a valve',['service','body','city','regional'],`Miri listens after the valves have closed. She can recognize a failing valve, but some of the rhythms in your body continue beneath that familiar silence. The latest readings have given her more to learn, and she asks whether what she hears is meant to happen.

Rhea told her to learn the failure path before the shortcut. An independent fallback would give her somewhere to apply that lesson. Inspection could bring another crew to check her observations, while a binding home boundary would keep mistakes at work from opening the household to interference.

Miri could keep her work independent. For the present entry in the log, she needs permission to write that she does not yet know.`,[promise('homes','Pay to keep the homes beyond the work boundary'),backup(),inspect(),refuse('unknown','Keep independent work and the right not to know')]),
 scene('miri',3,'The second tool bag',['interruption','harm','coercion','service','city'],`There is a second tool bag where Miri used to carry supper. Rhea calls the extra work temporary. Miri wants to know how they will recognize the day it ends.

{route}

The new machinery has been useful. It has also become the subject of a household argument over who must stay beside it. Independently owned shelter would give them somewhere separate to go after a shift. A supplied, bounded trial could show whether the service works without repeated favors. Miri can decline closer integration of home and work.

She writes that she wanted to learn the machinery, not become its indispensable part. The blue cup has stayed at home while the meeting goes on.`,[civic('protected_refuge','Co-fund separate shelter under the civic owner'),watch('short-shift','Offer a bounded review of the supplied service','independent'),refuse('not-all-day','Decline closer integration of work and home')]),
 scene('miri',4,'The page Rhea leaves changed',['handover','service','city'],`Miri alters the first page of the night-valve book. Rhea reads the change, draws breath and lets it stand. The household’s account records the work that at last allowed a shorter shift; now the book has passed to its new keeper.

Your reply arrives after the small handover is over. Miri’s next question is about Tuesday.

Independent utilities could carry some of the continuing load. A binding promise about the homes would set a limit to her job. Another service trial could be judged against her readings. She could keep her working authority apart from the proposed partnership. Tuesday’s entries will be made by the person holding the book, under the changed first page.`,[promise('homes','Pay to keep homes separate from the shift'),civic('civic_utilities','Co-fund the independently run works'),watch('new-keeper','Accept the new keeper’s service review'),refuse('her-page','Keep Miri’s working authority separate')]),
 scene('miri',5,'The letter she does not inherit',['service','city','cooperation','regional'],`In the older correspondence, Miri recognizes problems she now meets on her own shift. She has read the answers too. Rhea liked the first arrangement, she writes, but Rhea is not doing this work for her.

An inspection could test the present service rather than the remembered one. An independent fallback would leave another set of controls available. Ending quota collection, where it still reaches this home, would alter what refusal costs. Miri can decline the closer partnership.

She keeps the family cup and uses the valve book. The useful things handed down to her have not supplied an answer to this letter. She is writing that herself.`,[occupy('end-quota','End the current quota collection'),inspect(),backup(),refuse('new-answer','Respect a separate answer to the partnership proposal')],{anyLink:[{role:'scientist',order:3},{role:'dockworkers',order:3}]}),
 scene('miri',6,'Useful and unwanted',['occupation','cooperation','restoration','service','city'],`Miri’s letter describes a useful day at work and then the part of her home where she does not want you. She has put both in the account without trying to reconcile them for you.

{route}

She could accept a temporary service agreement. An independent workplace would let her practice the trade outside your body. If a public boundary was broken, repairing it would give her something firmer to rely on than another assurance. She can also refuse closer integration.

You read the two parts again. She is asking for separate choices about the work and the home, so that accepting help in one place will not be treated as an invitation into the other.`,[repair(),watch('bounded-ally','Accept a temporary alliance judged by service'),civic('alternative_factory','Co-fund an independently owned working alternative'),refuse('outside','Accept Miri’s preference for work outside the organism')]),
 scene('miri',7,'A life with other things in it',['handover','service','city'],`“Send the readings to the office. I will look tomorrow.”

Miri’s last letter is brief. There is work waiting in the night-valve book, the blue cup has gone home, and she has something else to do.

Another bounded undertaking is possible. You could support the community’s independent utilities. She could also end this sequence of partnership offers and leave the shared work at its present extent. None of these choices requires her to decide what she will think of you for the rest of her life.

You wait a moment before answering. The message can wait until tomorrow with the readings. Beyond the office are plans she has made without you.`,[watch('ordinary-future','Accept one more bounded practical undertaking','independent'),civic('civic_utilities','Co-fund the independent utility’s next project'),refuse('her-life','End the partnership offers and leave her own future open')]),
]);
