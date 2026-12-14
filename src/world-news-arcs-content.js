// Authored fictional-2040 institutional reporting. Publication changes no simulation economy.
export const WORLD_NEWS_ARCS = [
  {
    "id": "water-debt",
    "title": "Who owns the repaired water main?",
    "kind": "world",
    "theaterIds": [
      "as_south"
    ],
    "startTriggers": [],
    "escalationTriggers": [],
    "articleIds": [
      "N001",
      "N002",
      "N003",
      "N004"
    ],
    "delaySeconds": 240
  },
  {
    "id": "solar-access",
    "title": "The evening power contract",
    "kind": "world",
    "theaterIds": [
      "af_west"
    ],
    "startTriggers": [],
    "escalationTriggers": [],
    "articleIds": [
      "N005",
      "N006",
      "N007",
      "N008"
    ],
    "delaySeconds": 240
  },
  {
    "id": "port-concession",
    "title": "The last mile concession",
    "kind": "world",
    "theaterIds": [
      "sa_andes"
    ],
    "startTriggers": [],
    "escalationTriggers": [],
    "articleIds": [
      "N009",
      "N010",
      "N011",
      "N012"
    ],
    "delaySeconds": 240
  },
  {
    "id": "care-contract",
    "title": "A wage floor for care work",
    "kind": "world",
    "theaterIds": [
      "eu_central"
    ],
    "startTriggers": [],
    "escalationTriggers": [],
    "articleIds": [
      "N013",
      "N014",
      "N015",
      "N016"
    ],
    "delaySeconds": 240
  },
  {
    "id": "seed-license",
    "title": "Who may keep the seed?",
    "kind": "world",
    "theaterIds": [
      "na_us"
    ],
    "startTriggers": [],
    "escalationTriggers": [],
    "articleIds": [
      "N017",
      "N018",
      "N019",
      "N020"
    ],
    "delaySeconds": 240
  },
  {
    "id": "public-compute",
    "title": "The municipal machine room",
    "kind": "world",
    "theaterIds": [
      "as_china"
    ],
    "startTriggers": [],
    "escalationTriggers": [],
    "articleIds": [
      "N021",
      "N022",
      "N023",
      "N024"
    ],
    "delaySeconds": 240
  },
  {
    "id": "evidence-pool",
    "title": "Who owns the first pictures?",
    "kind": "reactive",
    "theaterIds": [],
    "startTriggers": [
      "discovery"
    ],
    "escalationTriggers": [
      "catastrophe",
      "nuclear"
    ],
    "articleIds": [
      "N025",
      "N026",
      "N027",
      "N028"
    ],
    "delaySeconds": 240
  },
  {
    "id": "absence-leave",
    "title": "When a missed return becomes unpaid leave",
    "kind": "reactive",
    "theaterIds": [],
    "startTriggers": [
      "anomaly"
    ],
    "escalationTriggers": [
      "consumption",
      "captivity"
    ],
    "articleIds": [
      "N029",
      "N030",
      "N031",
      "N032"
    ],
    "delaySeconds": 240
  },
  {
    "id": "marine-contract",
    "title": "The price of a stopped fishing day",
    "kind": "reactive",
    "theaterIds": [],
    "startTriggers": [
      "marine"
    ],
    "escalationTriggers": [
      "supply_disruption",
      "nuclear"
    ],
    "articleIds": [
      "N033",
      "N034",
      "N035",
      "N036"
    ],
    "delaySeconds": 240
  },
  {
    "id": "claim-records",
    "title": "Accounts after witnessed consumption",
    "kind": "reactive",
    "theaterIds": [],
    "startTriggers": [
      "consumption"
    ],
    "escalationTriggers": [
      "catastrophe",
      "nuclear"
    ],
    "articleIds": [
      "N037",
      "N038",
      "N039",
      "N040"
    ],
    "delaySeconds": 240
  },
  {
    "id": "displaced-vote",
    "title": "Representation beyond the lost district",
    "kind": "reactive",
    "theaterIds": [],
    "startTriggers": [
      "territorial_loss"
    ],
    "escalationTriggers": [
      "catastrophe",
      "retreat"
    ],
    "articleIds": [
      "N041",
      "N042",
      "N043",
      "N044"
    ],
    "delaySeconds": 240
  },
  {
    "id": "supply-appeals",
    "title": "What belongs in an emergency consignment?",
    "kind": "reactive",
    "theaterIds": [],
    "startTriggers": [
      "supply_disruption"
    ],
    "escalationTriggers": [
      "territorial_loss",
      "nuclear"
    ],
    "articleIds": [
      "N045",
      "N046",
      "N047",
      "N048"
    ],
    "delaySeconds": 240
  }
];
export const WORLD_NEWS_ARC_ARTICLES = [
  {
    "id": "N001",
    "arcId": "water-debt",
    "stage": 1,
    "branch": null,
    "headline": "Chennai water bond puts household debt on the ballot",
    "body": "Chennai voters will be asked whether replacing municipal water pipes should be funded through household bills or a levy on commercial land. The coalition's proposed bond exposes unequal ways of avoiding the cost: large developments can finance private storage, while tenants cannot choose their building's supply contract. A residents' federation wants protection from disconnection over a landlord's debt. Business associations argue that occupied shops would pay a levy while vacant investment sites pursued valuation appeals. The mayor has published repayment schedules showing the years of fastest bill increases. Neither option offers immediately cheaper water. The ballot will allocate the risk of repairs that the next council must inherit.",
    "place": "Chennai, India",
    "category": "public services",
    "format": "expanded"
  },
  {
    "id": "N002",
    "arcId": "water-debt",
    "stage": 2,
    "branch": null,
    "headline": "Water campaign discovers a dispute inside the tenant coalition",
    "body": "A rebate offered to owners replacing internal water pipes has divided tenant organizers. Some see the quickest way to reach rented rooms; others would withhold payment until rents are protected. Public campaign meetings now display both amendments, so the coalition logo cannot be presented as proof that its members agree.",
    "place": "Chennai, India",
    "category": "public services",
    "format": "brief"
  },
  {
    "id": "N003",
    "arcId": "water-debt",
    "stage": 3,
    "branch": "continued",
    "headline": "Water bond passes with a landlord-debt exemption",
    "body": "The approved water bond retains protection from household disconnection, but supporters lost a separate vote limiting commercial valuation appeals. Tenant organizers are distributing the exemption form without celebrating the package as a whole. Shopkeepers are preparing to challenge their first assessments as the new financing arrangements take effect.",
    "place": "Chennai, India",
    "category": "public services",
    "format": "brief"
  },
  {
    "id": "N004",
    "arcId": "water-debt",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Water creditors face a billing boycott at their surviving offices",
    "body": "Copies of unpaid bills lie across the entrance to the bond's surviving lenders as tenant groups demand a moratorium during the regional emergency. Property companies seek emergency guarantees. The creditors' association has offered individual applications, refusing a blanket freeze. Protest organizers say advice sessions will be boycotted until collective negotiations begin.",
    "place": "Surviving reporting district",
    "category": "public services",
    "format": "brief"
  },
  {
    "id": "N005",
    "arcId": "solar-access",
    "stage": 1,
    "branch": null,
    "headline": "Dakar’s evening power auction divides factories from households",
    "body": "Dakar's proposed evening electricity auction would let export manufacturers book predictable supplies months ahead. Neighborhood cooperatives want that assurance for cold rooms, refrigeration and workshops too small to bid on their own. The grid commission would allow aggregators to combine customers, but its registration bond would exclude the cooperatives shortest of cash. Banks say the bond protects against unpaid bills. Cooperatives point to customers who already pay at the meter before using power. A public hearing will compare those credit risks. The industrial expansion coalition must now decide how smaller businesses could obtain the dependable evening supply sought by its manufacturers.",
    "place": "Dakar, Senegal",
    "category": "energy policy",
    "format": "expanded"
  },
  {
    "id": "N006",
    "arcId": "solar-access",
    "stage": 2,
    "branch": null,
    "headline": "Power hearing accepts prepaid accounts as collateral",
    "body": "Verified prepaid balances can count toward an aggregator's registration bond, the grid commission has agreed. Cooperatives have not won a guaranteed evening allocation. Factories welcome preserved competition; shop owners still lack assurance that cold rooms can run reliably. The revised contract's first page now distinguishes access to bidding from a promise of supply.",
    "place": "Dakar, Senegal",
    "category": "energy policy",
    "format": "brief"
  },
  {
    "id": "N007",
    "arcId": "solar-access",
    "stage": 3,
    "branch": "continued",
    "headline": "Evening auction opens, but its smallest bidders share one broker",
    "body": "Neighborhood cooperatives have combined their purchases through one broker as the evening auction opens. The arrangement meets outstanding entry requirements but makes them reliant on the same intermediary. Brokerage fees are capped and no household block is reserved. After consumers discovered cancellation charges buried in draft terms, the commission ordered monthly fee disclosure.",
    "place": "Dakar, Senegal",
    "category": "energy policy",
    "format": "brief"
  },
  {
    "id": "N008",
    "arcId": "solar-access",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Emergency power debate shuts small workshops out of the meeting",
    "body": "Workshop cooperatives are holding an open meeting outside an emergency hearing from which they have been excluded. Following the regional warning, the surviving contract committee admitted only large customers and public-service operators. Repairers argue that hospitals also depend on small suppliers and refuse to recognize the hearing's result. The committee calls the exclusion temporary; those outside recognize an older hierarchy in it.",
    "place": "Surviving reporting district",
    "category": "energy policy",
    "format": "brief"
  },
  {
    "id": "N009",
    "arcId": "port-concession",
    "stage": 1,
    "branch": null,
    "headline": "Antofagasta rail concession makes the last mile a public question",
    "body": "Maintenance of streets around Antofagasta's rail terminals would be bundled with freight scheduling in the next concession. Mining exporters favor one contractor coordinating queues. Neighbors fear school and bus routes would receive repairs only when export schedules permit. Bidders earn points for shorter truck waits, but none for keeping a pedestrian crossing open through works. A transport union wants all road-closure hours published, including subcontracted work. Port managers object that some commercial schedules must remain private; the municipality says terminal use does not make a public street confidential. The tender deadline has been extended while the parties argue over what must be disclosed.",
    "place": "Antofagasta, Chile",
    "category": "trade and labor",
    "format": "expanded"
  },
  {
    "id": "N010",
    "arcId": "port-concession",
    "stage": 2,
    "branch": null,
    "headline": "Rail bidders must price public-road access separately",
    "body": "Bidders must now price continued public access during terminal works separately in the revised tender. The city is not obliged to purchase it. Residents welcome knowing the cost, while unions fear access will be the first concession cut in negotiations. Exporters want delay penalties to apply to municipal permits as well as contractors.",
    "place": "Antofagasta, Chile",
    "category": "trade and labor",
    "format": "brief"
  },
  {
    "id": "N011",
    "arcId": "port-concession",
    "stage": 3,
    "branch": "continued",
    "headline": "Cheapest rail bid wins without the full access option",
    "body": "Antofagasta's winning concession includes overnight work notices but omits the costliest daytime access guarantees. Council supporters say buying them would have taken funding from other bus services. Neighborhood groups are appealing the scoring, not opposing the railway. Closure notices must now be published together with the contractor's promised alternative route.",
    "place": "Antofagasta, Chile",
    "category": "trade and labor",
    "format": "brief"
  },
  {
    "id": "N012",
    "arcId": "port-concession",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Commodity exchange suspends concession-linked trading",
    "body": "Trading in concession-linked contracts has been suspended by the surviving commodity exchange after receipt of the disruption report. Brokers seek a swift reopening to price firms' exposure. Labor organizations support suspension and oppose public emergency guarantees for private losses. Traders outside the exchange disagree sharply on value, but none will buy at yesterday's price.",
    "place": "Surviving reporting district",
    "category": "trade and labor",
    "format": "brief"
  },
  {
    "id": "N013",
    "arcId": "care-contract",
    "stage": 1,
    "branch": null,
    "headline": "Bologna care tender tests who pays for time between visits",
    "body": "A journey assigned between Bologna home-care visits is unpaid under a contract workers are challenging. The municipality says its tender follows national purchasing guidance. Unions argue that travel cannot count as workers' leisure simply because no patient is present. Families at the hearing describe familiar carers disappearing from rounds as agencies compress schedules and rearrange appointments. The largest contractor proposes an attendance bonus instead of travel pay. Smaller cooperatives say they cannot compete with unpaid intervals unless they copy them. Council members are considering scoring continuity alongside the number of visits bidders offer, giving weight to who arrives at the door as well as how often.",
    "place": "Bologna, Italy",
    "category": "labor and care",
    "format": "expanded"
  },
  {
    "id": "N014",
    "arcId": "care-contract",
    "stage": 2,
    "branch": null,
    "headline": "Care tender hearing rejects an attendance bonus substitute",
    "body": "An attendance bonus cannot substitute for travel pay, the purchasing panel has ruled. It warns that counting all assigned journeys means the current budget will purchase fewer contracted hours. Families want reductions broken down by service before the award. Workers say openly accounting for time is safer than making unpaid labor look like available capacity.",
    "place": "Bologna, Italy",
    "category": "labor and care",
    "format": "brief"
  },
  {
    "id": "N015",
    "arcId": "care-contract",
    "stage": 3,
    "branch": "continued",
    "headline": "Care contract pays travel but leaves families a narrower timetable",
    "body": "Assigned travel is paid work in the new care contract, and an absent regular carer must have a named replacement. Routine visits, however, may be requested within narrower hours. Council approved the exchange despite objections from late-shift families. The union welcomes the pay protection without describing the shorter timetable as additional care.",
    "place": "Bologna, Italy",
    "category": "labor and care",
    "format": "brief"
  },
  {
    "id": "N016",
    "arcId": "care-contract",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Care agencies refuse overtime guarantees as emergency calls grow",
    "body": "Households seeking contingency care have inundated surviving agencies with calls after the regional reports. Contractors will not guarantee overtime rates beyond current terms. The surviving agencies want municipal backing for new commitments before changing their rosters. Unions are arranging shared childcare so staff can attend emergency meetings. Family organizations are demanding seats in the negotiations.",
    "place": "Surviving reporting district",
    "category": "labor and care",
    "format": "brief"
  },
  {
    "id": "N017",
    "arcId": "seed-license",
    "stage": 1,
    "branch": null,
    "headline": "Public seed collection faces a private testing contract",
    "body": "New storage equipment for a public seed collection outside Cleveland could be funded by commercial testing, at the price of exclusive access to some results. Managers say seed packets would remain public. Farmers' associations ask how growers can choose a packet when its performance data are withheld. A university consortium offers publication after a delay; the company seeks protection until its product applications are finished. Gardeners and tribal agricultural organizations have joined meetings usually attended by laboratory buyers. They want the collection's founding promise examined: does public access include only seed, or also the knowledge needed to use it? No transfer has been authorized.",
    "place": "Cleveland, United States",
    "category": "agriculture",
    "format": "expanded"
  },
  {
    "id": "N018",
    "arcId": "seed-license",
    "stage": 2,
    "branch": null,
    "headline": "Seed collection publishes the exclusivity clauses",
    "body": "Failed trials as well as successful ones would fall under the seed-testing contract's exclusivity clause, disclosed after an access-to-records appeal. Public breeders say withheld failures can lead others to repeat expensive work. The company says publication would expose its research strategy. Trustees have postponed their vote and requested a nonexclusive price.",
    "place": "Cleveland, United States",
    "category": "agriculture",
    "format": "brief"
  },
  {
    "id": "N019",
    "arcId": "seed-license",
    "stage": 3,
    "branch": "continued",
    "headline": "Seed trustees reject exclusivity and postpone new equipment",
    "body": "Trial results will remain public after trustees rejected the exclusive testing agreement, leaving new equipment unfunded. Staff are preparing a smaller replacement schedule. Growers welcome avoiding private control over data from a public collection; researchers seeking immediate capacity are disappointed. Both acknowledge that the equipment still needs maintenance.",
    "place": "Cleveland, United States",
    "category": "agriculture",
    "format": "brief"
  },
  {
    "id": "N020",
    "arcId": "seed-license",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Researchers challenge private claims over the seed archive’s copies",
    "body": "Public researchers are projecting disputed seed-data license clauses at university meetings in an open-reading campaign intensified by the regional crisis. Commercial partners want access to copies held elsewhere suspended until ownership is resolved. Growers' associations support the campaign, arguing that practical knowledge becomes more valuable in an emergency and less defensible as an exclusive holding.",
    "place": "Surviving reporting district",
    "category": "agriculture",
    "format": "brief"
  },
  {
    "id": "N021",
    "arcId": "public-compute",
    "stage": 1,
    "branch": null,
    "headline": "Chengdu’s public compute pool sets a price on the overnight queue",
    "body": "Commercial users of Chengdu's municipal compute pool may be charged for priority overnight access to help replace hardware. Hospitals, universities and small manufacturers compete under queue rules drawn up for lower demand. Researchers fear that repeated small fees could become necessary to finish publicly funded work. Toolmakers seek a protected share for firms unable to buy their own capacity. Hospital administrators want emergency work defined specifically, rather than exempting every medical-account submission. The revised draft now asks every applicant to explain the urgency of a submitted job in terms that can be independently checked. A reviewer would assess the job's need instead of treating the sending institution's reputation as evidence.",
    "place": "Chengdu, China",
    "category": "technology and labor",
    "format": "expanded"
  },
  {
    "id": "N022",
    "arcId": "public-compute",
    "stage": 2,
    "branch": null,
    "headline": "Compute pool rejects prestige as a priority rule",
    "body": "Urgent compute requests must identify a deadline and the consequence of missing it, an appeals panel has ruled; an institution's name is insufficient. Universities welcome the written standard but oppose storing rejected applications for audit. Small manufacturers want decisions published with proprietary designs removed so they can understand how urgency is judged.",
    "place": "Chengdu, China",
    "category": "technology and labor",
    "format": "brief"
  },
  {
    "id": "N023",
    "arcId": "public-compute",
    "stage": 3,
    "branch": "continued",
    "headline": "Priority fees fund maintenance, with a public queue ledger",
    "body": "Priority fees have been adopted at the municipal compute pool, with waiting times publicly recorded by customer category. Emergency requests remain unpaid but reviewable. Manufacturers won a small-business allocation below what they sought. Operators defend the settlement as workable; researchers will judge it by whether ordinary unpaid jobs remain practicable.",
    "place": "Chengdu, China",
    "category": "technology and labor",
    "format": "brief"
  },
  {
    "id": "N024",
    "arcId": "public-compute",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Emergency compute committee cuts commercial priority privileges",
    "body": "Ordinary commercial work can no longer purchase priority after the regional warning, the surviving compute oversight committee has decided. Hospitals support the suspension; small manufacturers argue that their orders also serve public needs. Rejected urgency claims must receive plain-language explanations. Staff representatives want trained reviewers for those decisions, not another compulsory night shift.",
    "place": "Surviving reporting district",
    "category": "technology and labor",
    "format": "brief"
  },
  {
    "id": "N025",
    "arcId": "evidence-pool",
    "stage": 1,
    "branch": null,
    "headline": "Newsrooms share a verification desk and argue over who gets paid",
    "body": "Local contributors to organism coverage are being asked to identify landmarks, explain terms and answer calls long after selling an image. At a new common verification desk, larger outlets call that routine follow-up; the contributors' association calls it paid reporting and seeks fees when material is licensed again. Small publishers fear losing affordable access to reliable coverage. Public broadcasters offer a shared fund if readers can inspect the source log. Editors also question whether live interviews inform a frightened audience or encourage competition to put shaken witnesses on air first. The desk has agreed on one limit so far: no exclusive bids for someone's immediate account.",
    "place": "Surviving reporting district",
    "category": "media and science",
    "format": "expanded"
  },
  {
    "id": "N026",
    "arcId": "evidence-pool",
    "stage": 2,
    "branch": null,
    "headline": "Contributors refuse unpaid follow-up shifts at the shared news desk",
    "body": "Editors must book interview slots rather than expect contributors to answer messages through the night, their association has instructed members. Unpaid follow-up shifts are not to be accepted. Two commercial outlets have left, calling the arrangement too rigid for breaking news. Public broadcasters will fund a duty editor to consolidate routine questions instead of repeatedly contacting every contributor.",
    "place": "Surviving reporting district",
    "category": "media and science",
    "format": "brief"
  },
  {
    "id": "N027",
    "arcId": "evidence-pool",
    "stage": 3,
    "branch": "continued",
    "headline": "Shared desk adopts a pay floor and loses a television partner",
    "body": "Repeated use of contributors' reporting now carries a minimum payment at the shared desk. One television partner has withdrawn to offer its own subscription service. Remaining outlets will keep basic captions and the source log free. Freelancers welcome the floor and want enforcement tracked when clips are repackaged, particularly for overseas audiences.",
    "place": "Surviving reporting district",
    "category": "media and science",
    "format": "brief"
  },
  {
    "id": "N028",
    "arcId": "evidence-pool",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Severe new reports split broadcasters over compulsory pooled coverage",
    "body": "Surviving broadcasters proposed compulsory common alerts after the severe new reports, but independent editors rejected one desk deciding every station's output. Shared alerts may now run if distinguished from stations' own reporting. Emergency shifts will be paid; commercial partners have not committed to how long funding will continue.",
    "place": "Surviving reporting district",
    "category": "media and science",
    "format": "brief"
  },
  {
    "id": "N029",
    "arcId": "absence-leave",
    "stage": 1,
    "branch": null,
    "headline": "Reported absences turn factory rosters into a family dispute",
    "body": "Workers accompanying relatives to briefings and advice appointments after the reported missed returns may have to use annual leave. Unions are seeking paid time away instead. Small employers warn that an unexpected absence can stop a production line. At the labor-office hearing, renewals are particularly disputed: workers may have to explain the same unresolved family circumstances to a supervisor every week. Employers propose fixed application periods and a shared fund. Unions want immediate paid leave followed by independent review. Workplace representatives outside the hearing are exchanging spare-shift lists so colleagues can provide cover without placing the whole arrangement under management control.",
    "place": "Surviving reporting district",
    "category": "labor and public records",
    "format": "expanded"
  },
  {
    "id": "N030",
    "arcId": "absence-leave",
    "stage": 2,
    "branch": null,
    "headline": "Labor office backs initial leave without a supervisor interview",
    "body": "A proposed short period of absence-related leave would use labor-office confirmation instead of requiring a private conversation with a supervisor. Employers seek public reimbursement from the first day, while unions want workplaces to bear the initial cost. Casual-worker representatives say neither version helps those without a continuing contract.",
    "place": "Surviving reporting district",
    "category": "labor and public records",
    "format": "brief"
  },
  {
    "id": "N031",
    "arcId": "absence-leave",
    "stage": 3,
    "branch": "continued",
    "headline": "Absence leave becomes paid, but casual workers lose the final vote",
    "body": "Contracted staff have won paid absence-related leave, but council rejected coverage for casual workers. Employers will pay into a common fund after the initial period. Union delegates disagree over endorsing the compromise. The casual-workers' association plans to bring members' schedules to demonstrations at the next budget hearing, challenging claims that their work is independent.",
    "place": "Surviving reporting district",
    "category": "labor and public records",
    "format": "brief"
  },
  {
    "id": "N032",
    "arcId": "absence-leave",
    "stage": 3,
    "branch": "disrupted",
    "headline": "New witness reports turn the leave dispute into a strike threat",
    "body": "Employers have refused to finance an open-ended leave extension after subsequent witness reports intensified demands. Unions are organizing a strike ballot and legal-advice meetings outside working hours. Casual-worker representatives will attend, although several workplaces deny them a vote, renewing the dispute over whose family responsibilities the agreement protects.",
    "place": "Surviving reporting district",
    "category": "labor and public records",
    "format": "brief"
  },
  {
    "id": "N033",
    "arcId": "marine-contract",
    "stage": 1,
    "branch": null,
    "headline": "Coastal crews refuse to finance the waiting time after marine warnings",
    "body": "Canceled sailings following the marine observations have put coastal crews, vessel owners and insurers into a pay dispute. Owners say contracts cover weather and mechanical faults, not an unfamiliar biological hazard. Insurers require detailed warning logs before discussing claims. Crews still have rent to meet. Fish-market traders have joined talks because lost shifts also reach ice suppliers, auction halls and food stalls. The harbor mediator proposes payment by owners first, with reimbursement sought afterward. Smaller operators say their businesses survive from invoice to invoice and could fail under that requirement. Crew representatives say households share that vulnerability without comparable assets to borrow against.",
    "place": "Surviving reporting district",
    "category": "maritime labor",
    "format": "expanded"
  },
  {
    "id": "N034",
    "arcId": "marine-contract",
    "stage": 2,
    "branch": null,
    "headline": "Harbor talks stall over who pays before the insurer decides",
    "body": "Owners have rejected paying crews first and seeking reimbursement later, stalling harbor negotiations. Crews refuse loans against future wages as an alternative. Market traders want representation because their lost hours remain unaddressed. The mediator has moved the next session from the owners' association office to a public hall.",
    "place": "Surviving reporting district",
    "category": "maritime labor",
    "format": "brief"
  },
  {
    "id": "N035",
    "arcId": "marine-contract",
    "stage": 3,
    "branch": "continued",
    "headline": "Crews win limited stand-down pay, with a hard expiry date",
    "body": "A limited spell of stand-down pay replaces proposed wage loans in the harbor settlement, but unions failed to remove its hard expiry date. Larger firms will pay directly; smaller operators can seek a common fund. Market traders receive no matching protection and their association has refused to sign the closing statement.",
    "place": "Surviving reporting district",
    "category": "maritime labor",
    "format": "brief"
  },
  {
    "id": "N036",
    "arcId": "marine-contract",
    "stage": 3,
    "branch": "disrupted",
    "headline": "New disruption reports bring a refusal of emergency shift extensions",
    "body": "Participating crews are jointly refusing emergency shift extensions after new disruption reports. They will negotiate the stand-down agreement, but reject unpaid waiting as a replacement. Owners accuse unions of using uncertainty; market traders say both neglect shore workers. Separate meetings have been called by the mediator to avoid another departure from the hall.",
    "place": "Surviving reporting district",
    "category": "maritime labor",
    "format": "brief"
  },
  {
    "id": "N037",
    "arcId": "claim-records",
    "stage": 1,
    "branch": null,
    "headline": "Mourning groups reject funeral charges tied to recovered remains",
    "body": "Ceremonies offered only with burial or cremation packages have drawn objections after the witnessed consumption reports. Civic groups seek public places to mourn without purchasing either service. Religious leaders disagree about adapting established rites, while secular organizers oppose giving one religious body control. At a municipal hearing, undertakers defended charges as payment for preparation and staff. Volunteer groups warned against making grief an emergency sales opportunity. Council is considering free public halls, including separate sessions for communities that do not want a common ceremony. Funeral associations, household advocates and religious groups remain divided over who should arrange a farewell and what people must pay to take part.",
    "place": "Surviving reporting district",
    "category": "law and public records",
    "format": "expanded"
  },
  {
    "id": "N038",
    "arcId": "claim-records",
    "stage": 2,
    "branch": null,
    "headline": "Council offers mourning halls but rejects a single official ceremony",
    "body": "Public halls will be available free for remembrance, but there will be no single official ceremony. Groups can choose their own forms within ordinary safety rules. Funeral businesses fear subsidized competition and seek a volunteer-events-only limit. Organizers have responded by publishing every charge still included in commercial packages.",
    "place": "Surviving reporting district",
    "category": "law and public records",
    "format": "brief"
  },
  {
    "id": "N039",
    "arcId": "claim-records",
    "stage": 3,
    "branch": "continued",
    "headline": "Mourning-hall program opens with a ban on exclusive sales",
    "body": "Mourning halls have opened without exclusive funeral sales. Commercial providers may participate, but attendance cannot depend on buying their packages. Some religious organizations will hold separate services rather than use shared booking. Civic organizers accept their choice and ask council to preserve evening access for people unable to leave work.",
    "place": "Surviving reporting district",
    "category": "law and public records",
    "format": "brief"
  },
  {
    "id": "N040",
    "arcId": "claim-records",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Severe new reports bring a fight over public mourning hours",
    "body": "Evening remembrance sessions will remain after the surviving council proposed shorter hours to free staff for emergency work. Community organizers offered volunteer stewards against the cut; the staff union warned that some roles require trained workers. A heated meeting instead canceled the official reception. The compromise found a warmer reception outside the chamber than within.",
    "place": "Surviving reporting district",
    "category": "law and public records",
    "format": "brief"
  },
  {
    "id": "N041",
    "arcId": "displaced-vote",
    "stage": 1,
    "branch": null,
    "headline": "Regional loss divides parties over emergency representation",
    "body": "Party headquarters could appoint temporary delegates under a proposal dividing the surviving administration after the received account of regional loss. The governing coalition seeks nominations; opposition parties fear emergency appointments becoming a precedent for the next election. Civic groups want open selection, but question whether a rapid public meeting privileges those with transport and time. The electoral commission is pressed to decide before parties install representatives informally. Demonstrators at its office have brought empty chairs, with some demanding immediate appointments and others opposing any. The dispute concerns how much authority can be assembled during an emergency without a public vote.",
    "place": "Surviving reporting district",
    "category": "politics and displacement",
    "format": "expanded"
  },
  {
    "id": "N042",
    "arcId": "displaced-vote",
    "stage": 2,
    "branch": null,
    "headline": "Electoral commission rejects the parties’ closed nomination meeting",
    "body": "Public hearings must precede acceptance of temporary delegates, the electoral commission has ruled, rejecting a closed party-headquarters nomination meeting. Government supporters protest delay. Opposition leaders welcome hearings but disagree about their rules. Civic organizations want independent facilitators to prevent the sessions being taken over as party rallies.",
    "place": "Surviving reporting district",
    "category": "politics and displacement",
    "format": "brief"
  },
  {
    "id": "N043",
    "arcId": "displaced-vote",
    "stage": 3,
    "branch": "continued",
    "headline": "Emergency hearings open, with a ban on party-controlled speaking lists",
    "body": "Parties may not control speaking lists at the emergency representation hearings now open. The governing coalition accepts the procedure but maintains its objection to the timetable. Civic groups have arranged childcare outside to help people attend. Recommendations will cover temporary arrangements; electoral legitimacy remains for a separate vote.",
    "place": "Surviving reporting district",
    "category": "politics and displacement",
    "format": "brief"
  },
  {
    "id": "N044",
    "arcId": "displaced-vote",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Further loss reports split the emergency coalition in public",
    "body": "One bloc is demanding immediate appointments while another has withdrawn rather than endorse them without hearings, breaking the emergency coalition's representation agreement after further loss reports. The surviving commission will keep holding public sessions. Its chair has declined to join party leaders in a unity broadcast; civic organizers say that image would conceal a real disagreement.",
    "place": "Surviving reporting district",
    "category": "politics and displacement",
    "format": "brief"
  },
  {
    "id": "N045",
    "arcId": "supply-appeals",
    "stage": 1,
    "branch": null,
    "headline": "Emergency buyers fight over what counts as an essential consignment",
    "body": "Emergency buyers disputing priority after the supply-disruption report want more than finished goods recognized. Hospital managers cite gloves, filters and replacement parts alongside medicines. Food distributors stress refrigeration components, and manufacturers say their workshops repair public equipment. At the dispatch association, smaller organizations contrast their handwritten lists with lawyers representing well-connected buyers. The association proposes a brief application followed by audit. Major purchasers want permanent seats on the decision panel, which the staff union opposes: employees could have to reject their largest customers under rules those customers wrote. The association has postponed a vote on the proposal until its next open session, leaving the priority argument unresolved.",
    "place": "Surviving reporting district",
    "category": "trade and emergency administration",
    "format": "expanded"
  },
  {
    "id": "N046",
    "arcId": "supply-appeals",
    "stage": 2,
    "branch": null,
    "headline": "Dispatch panel refuses permanent seats for its largest customers",
    "body": "Rotating outside reviewers will decide dispatch priority instead of permanent representatives of the largest buyers. Hospitals support the choice but seek clinical experience on the panel. Workshops want expertise extending to those who repair products, not only their final users. Staff secured written disputed instructions in place of private telephone directions.",
    "place": "Surviving reporting district",
    "category": "trade and emergency administration",
    "format": "brief"
  },
  {
    "id": "N047",
    "arcId": "supply-appeals",
    "stage": 3,
    "branch": "continued",
    "headline": "Emergency buyers accept rotating reviews and challenge the first refusals",
    "body": "Purchasing groups accepted rotating reviewers, then challenged several early refusals. Appeals will be public with commercial information removed. Small workshops welcome access but say appearing costs a working day. Remote testimony will be offered by the association; major buyers oppose funding it through increased membership fees.",
    "place": "Surviving reporting district",
    "category": "trade and emergency administration",
    "format": "brief"
  },
  {
    "id": "N048",
    "arcId": "supply-appeals",
    "stage": 3,
    "branch": "disrupted",
    "headline": "New emergency reports bring a ban on private priority guarantees",
    "body": "Private priority guarantees attached to ordinary bookings have been banned by the surviving dispatch association following new regional reports. Brokers say guarantees priced uncertainty. Public purchasers argue they encouraged institutions to outbid each other before a common decision. Staff must report attempts to sell access through personal contacts.",
    "place": "Surviving reporting district",
    "category": "trade and emergency administration",
    "format": "brief"
  }
];
