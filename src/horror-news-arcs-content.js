// Authored v0.75 documentary investigations. Each later issue requires new native evidence.
export const HORROR_NEWS_ARCS = [
  {
    "id": "horror-missing-register",
    "title": "The column left blank",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "anomaly"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075001",
      "H075002",
      "H075003",
      "H075004"
    ],
    "steps": [
      {
        "triggers": [
          "anomaly"
        ]
      },
      {
        "triggers": [
          "discovery"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "feeding"
        ]
      },
      "disrupted": {
        "triggers": [
          "consumption"
        ]
      }
    }
  },
  {
    "id": "horror-closed-door",
    "title": "What isolation can establish",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "anomaly"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075005",
      "H075006",
      "H075007",
      "H075008"
    ],
    "steps": [
      {
        "triggers": [
          "anomaly"
        ]
      },
      {
        "triggers": [
          "hidden_exposed"
        ],
        "link": "site"
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "discovery"
        ],
        "link": "site"
      },
      "disrupted": {
        "triggers": [
          "feeding"
        ],
        "link": "site"
      }
    },
    "requiresOpeningReporter": true
  },
  {
    "id": "horror-map-scale",
    "title": "A map too small for its subject",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "visible_growth"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075009",
      "H075010",
      "H075011",
      "H075012"
    ],
    "steps": [
      {
        "triggers": [
          "visible_growth"
        ]
      },
      {
        "triggers": [
          "visible_growth"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "defense"
        ],
        "eventKinds": [
          "swarm-defeated"
        ]
      },
      "disrupted": {
        "triggers": [
          "territorial_loss"
        ],
        "eventKinds": [
          "swarm-won"
        ]
      }
    }
  },
  {
    "id": "horror-sea-surface",
    "title": "The sea has no witness line",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "marine"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075013",
      "H075014",
      "H075015",
      "H075016"
    ],
    "steps": [
      {
        "triggers": [
          "marine"
        ]
      },
      {
        "triggers": [
          "feeding"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "marine"
        ]
      },
      "disrupted": {
        "triggers": [
          "nuclear"
        ],
        "eventKinds": [
          "nuclear-detonation"
        ]
      }
    }
  },
  {
    "id": "horror-neural-language",
    "title": "Words that outrun the observation",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075017",
      "H075018",
      "H075019",
      "H075020"
    ],
    "steps": [
      {
        "triggers": [
          "discovery"
        ]
      },
      {
        "triggers": [
          "neural"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "neural"
        ]
      },
      "disrupted": {
        "triggers": [
          "consumption"
        ]
      }
    }
  },
  {
    "id": "horror-defense-footnote",
    "title": "The size of a victory",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075021",
      "H075022",
      "H075023",
      "H075024"
    ],
    "steps": [
      {
        "triggers": [
          "discovery"
        ]
      },
      {
        "triggers": [
          "defense"
        ],
        "eventKinds": [
          "swarm-defeated"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "discovery"
        ]
      },
      "disrupted": {
        "triggers": [
          "territorial_loss"
        ],
        "eventKinds": [
          "swarm-won"
        ]
      }
    }
  },
  {
    "id": "horror-withdrawal-clock",
    "title": "The chronology of falling back",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075025",
      "H075026",
      "H075027",
      "H075028"
    ],
    "steps": [
      {
        "triggers": [
          "discovery"
        ]
      },
      {
        "triggers": [
          "retreat"
        ],
        "eventKinds": [
          "human-retreat"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "defense"
        ],
        "eventKinds": [
          "human-reinforce"
        ]
      },
      "disrupted": {
        "triggers": [
          "consumption"
        ]
      }
    },
    "requiresOpeningReporter": true
  },
  {
    "id": "horror-departure-not-arrival",
    "title": "The departure column",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075029",
      "H075030",
      "H075031",
      "H075032"
    ],
    "steps": [
      {
        "triggers": [
          "discovery"
        ]
      },
      {
        "triggers": [
          "evacuation"
        ],
        "eventKinds": [
          "human-evacuate"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "discovery"
        ]
      },
      "disrupted": {
        "triggers": [
          "territorial_loss"
        ],
        "eventKinds": [
          "swarm-won"
        ]
      }
    }
  },
  {
    "id": "horror-receiving-place",
    "title": "Arrival is not a permanent condition",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "displacement"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075033",
      "H075034",
      "H075035",
      "H075036"
    ],
    "steps": [
      {
        "triggers": [
          "displacement"
        ]
      },
      {
        "triggers": [
          "discovery"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "displacement"
        ]
      },
      "disrupted": {
        "triggers": [
          "evacuation"
        ],
        "eventKinds": [
          "human-evacuate"
        ]
      }
    },
    "requiresOpeningReporter": true
  },
  {
    "id": "horror-custody-count",
    "title": "What a captivity report can count",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "captivity"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075037",
      "H075038",
      "H075039",
      "H075040"
    ],
    "steps": [
      {
        "triggers": [
          "captivity"
        ]
      },
      {
        "triggers": [
          "captivity"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "escape"
        ],
        "eventKinds": [
          "captives-escaped"
        ]
      },
      "disrupted": {
        "triggers": [
          "consumption"
        ]
      }
    },
    "requiresOpeningReporter": true
  },
  {
    "id": "horror-escape-denominator",
    "title": "The people outside the escape count",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "captivity"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075041",
      "H075042",
      "H075043",
      "H075044"
    ],
    "steps": [
      {
        "triggers": [
          "captivity"
        ]
      },
      {
        "triggers": [
          "escape"
        ],
        "eventKinds": [
          "captives-escaped"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "discovery"
        ]
      },
      "disrupted": {
        "triggers": [
          "captivity"
        ]
      }
    },
    "requiresOpeningReporter": true
  },
  {
    "id": "horror-ecological-appetite",
    "title": "A landscape described as food",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "feeding"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075045",
      "H075046",
      "H075047",
      "H075048"
    ],
    "steps": [
      {
        "triggers": [
          "feeding"
        ]
      },
      {
        "triggers": [
          "feeding"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "supply_disruption"
        ],
        "eventKinds": [
          "feeding-interdicted"
        ]
      },
      "disrupted": {
        "triggers": [
          "consumption"
        ]
      }
    }
  },
  {
    "id": "horror-interdiction-limit",
    "title": "The difference between interruption and absence",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "feeding"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075049",
      "H075050",
      "H075051",
      "H075052"
    ],
    "steps": [
      {
        "triggers": [
          "feeding"
        ]
      },
      {
        "triggers": [
          "supply_disruption"
        ],
        "eventKinds": [
          "feeding-interdicted"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "feeding"
        ]
      },
      "disrupted": {
        "triggers": [
          "territorial_loss"
        ],
        "eventKinds": [
          "swarm-won"
        ]
      }
    }
  },
  {
    "id": "horror-flash-caption",
    "title": "The caption beneath the flash",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075053",
      "H075054",
      "H075055",
      "H075056"
    ],
    "steps": [
      {
        "triggers": [
          "discovery"
        ]
      },
      {
        "triggers": [
          "nuclear"
        ],
        "eventKinds": [
          "nuclear-detonation"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "discovery"
        ]
      },
      "disrupted": {
        "triggers": [
          "feeding"
        ]
      }
    }
  },
  {
    "id": "horror-after-detonation",
    "title": "After is not because",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "nuclear"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075057",
      "H075058",
      "H075059",
      "H075060"
    ],
    "steps": [
      {
        "triggers": [
          "nuclear"
        ],
        "eventKinds": [
          "nuclear-detonation"
        ]
      },
      {
        "triggers": [
          "visible_growth"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "defense"
        ],
        "eventKinds": [
          "swarm-defeated"
        ]
      },
      "disrupted": {
        "triggers": [
          "nuclear"
        ],
        "eventKinds": [
          "nuclear-detonation"
        ]
      }
    },
    "requiresOpeningReporter": true
  },
  {
    "id": "horror-place-names",
    "title": "What remains under a place-name",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "visible_growth"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075061",
      "H075062",
      "H075063",
      "H075064"
    ],
    "steps": [
      {
        "triggers": [
          "visible_growth"
        ]
      },
      {
        "triggers": [
          "territorial_loss"
        ],
        "eventKinds": [
          "swarm-won"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "discovery"
        ]
      },
      "disrupted": {
        "triggers": [
          "consumption"
        ]
      }
    }
  },
  {
    "id": "horror-exposure-word",
    "title": "The dangerous comfort of exposed",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "hidden_exposed"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075065",
      "H075066",
      "H075067",
      "H075068"
    ],
    "steps": [
      {
        "triggers": [
          "hidden_exposed"
        ]
      },
      {
        "triggers": [
          "discovery"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "hidden_exposed"
        ]
      },
      "disrupted": {
        "triggers": [
          "feeding"
        ]
      }
    },
    "requiresOpeningReporter": true
  },
  {
    "id": "horror-harm-ledger",
    "title": "The limits of adding losses",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "consumption"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075069",
      "H075070",
      "H075071",
      "H075072"
    ],
    "steps": [
      {
        "triggers": [
          "consumption"
        ]
      },
      {
        "triggers": [
          "consumption"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "defense"
        ],
        "eventKinds": [
          "swarm-defeated"
        ]
      },
      "disrupted": {
        "triggers": [
          "catastrophe"
        ]
      }
    },
    "requiresOpeningReporter": true
  },
  {
    "id": "horror-large-numbers",
    "title": "When the number defeats the picture",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075073",
      "H075074",
      "H075075",
      "H075076"
    ],
    "steps": [
      {
        "triggers": [
          "discovery"
        ]
      },
      {
        "triggers": [
          "catastrophe"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "evacuation"
        ],
        "eventKinds": [
          "human-evacuate"
        ]
      },
      "disrupted": {
        "triggers": [
          "consumption"
        ]
      }
    }
  },
  {
    "id": "horror-reinforcement-order",
    "title": "A response is not an outcome",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075077",
      "H075078",
      "H075079",
      "H075080"
    ],
    "steps": [
      {
        "triggers": [
          "discovery"
        ]
      },
      {
        "triggers": [
          "defense"
        ],
        "eventKinds": [
          "human-reinforce"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "defense"
        ],
        "eventKinds": [
          "swarm-defeated"
        ]
      },
      "disrupted": {
        "triggers": [
          "retreat"
        ],
        "eventKinds": [
          "human-retreat"
        ]
      }
    },
    "requiresOpeningReporter": true
  },
  {
    "id": "horror-withdrawn-not-gone",
    "title": "The empty space after an assault",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075081",
      "H075082",
      "H075083",
      "H075084"
    ],
    "steps": [
      {
        "triggers": [
          "discovery"
        ]
      },
      {
        "triggers": [
          "retreat"
        ],
        "eventKinds": [
          "swarm-withdrawn"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "visible_growth"
        ]
      },
      "disrupted": {
        "triggers": [
          "territorial_loss"
        ],
        "eventKinds": [
          "swarm-won"
        ]
      }
    },
    "requiresOpeningReporter": true
  },
  {
    "id": "horror-dated-dispatch",
    "title": "The date attached to the news",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075085",
      "H075086",
      "H075087",
      "H075088"
    ],
    "steps": [
      {
        "triggers": [
          "discovery"
        ]
      },
      {
        "triggers": [
          "discovery"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "marine"
        ]
      },
      "disrupted": {
        "triggers": [
          "catastrophe"
        ]
      }
    },
    "requiresOpeningReporter": true
  },
  {
    "id": "horror-ocean-cortex",
    "title": "Intelligence without a face",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "marine"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075089",
      "H075090",
      "H075091",
      "H075092"
    ],
    "steps": [
      {
        "triggers": [
          "marine"
        ]
      },
      {
        "triggers": [
          "neural"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "feeding"
        ]
      },
      "disrupted": {
        "triggers": [
          "nuclear"
        ],
        "eventKinds": [
          "nuclear-detonation"
        ]
      }
    }
  },
  {
    "id": "horror-repeat-absence",
    "title": "What repeated absence can prove",
    "kind": "causal",
    "theaterIds": [],
    "startTriggers": [
      "anomaly"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H075093",
      "H075094",
      "H075095",
      "H075096"
    ],
    "steps": [
      {
        "triggers": [
          "anomaly"
        ]
      },
      {
        "triggers": [
          "anomaly"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "discovery"
        ]
      },
      "disrupted": {
        "triggers": [
          "catastrophe"
        ]
      }
    },
    "requiresOpeningReporter": true
  }
];
export const HORROR_NEWS_ARC_ARTICLES = [
  {
    "id": "H075001",
    "arcId": "horror-missing-register",
    "stage": 1,
    "branch": null,
    "headline": "The water heated twice",
    "body": "The woman taking the regional missing-person calls keeps a kettle beside her chair. She used to put it on between calls, a small promise that the next conversation would finish. Now she reheats the same water. Asked what people want first, she says they usually want to know whether they have rung the right number. After that comes the name, carefully spelled, and a silence in which she can hear them deciding how much to fear.",
    "place": "Regional evidence desk",
    "category": "missing persons"
  },
  {
    "id": "H075002",
    "arcId": "horror-missing-register",
    "stage": 2,
    "branch": null,
    "headline": "A coat worn through the briefing",
    "body": "A later discovery account places the organism in the region. The programme follows it with an earlier recording of the missing-person volunteer, made while she described the calls. She is standing in her coat, explaining why she always asks for the last confirmed contact. Someone wore the wrong jacket. Someone said they would only be a little while. The sighting gives those ordinary details a frightening new context. The recording itself has not changed, including the moment when she reaches for a cup outside the frame.",
    "place": "Regional evidence desk",
    "category": "missing persons"
  },
  {
    "id": "H075003",
    "arcId": "horror-missing-register",
    "stage": 3,
    "branch": "continued",
    "headline": "The welcome at the other end",
    "body": "The newer regional account describes feeding. Beside it, the programme returns to the volunteer's recorded explanation of keeping her voice level: she thinks about the caller trying to write down what she says. Two opened sugar packets lie beside her untouched tea. The organism is now something observed eating in the same region as the unresolved absences. In the earlier recording, she demonstrates the start of a call. Her careful welcome continues past the point at which the listener wants someone to interrupt it.",
    "place": "Regional evidence desk",
    "category": "missing persons"
  },
  {
    "id": "H075004",
    "arcId": "horror-missing-register",
    "stage": 3,
    "branch": "disrupted",
    "headline": "She puts the kettle down",
    "body": "Consumption is subsequently documented in the region. The accompanying documentary returns to the volunteer's earlier recording, where she puts a kettle down very carefully before discussing the missing names. No later appearance by her is offered. The new report concerns consumption; the individual absences still need individual answers. In the old footage, she checks the telephone lead and moves her cup away from her elbow. The sequence ends with the steady welcome she practiced for the microphone, preserved exactly as she gave it before this later account existed.",
    "place": "Regional evidence desk",
    "category": "missing persons"
  },
  {
    "id": "H075005",
    "arcId": "horror-closed-door",
    "stage": 1,
    "branch": null,
    "headline": "The keys he knows by touch",
    "body": "The building caretaker interviewed about a disappearance report turns his keys over in his palm. He can identify the old ones by touch: the stubborn lock, the door that must be lifted slightly, the spare nobody remembers labeling. Knowing a place used to mean knowing those small resistances. Now the locality has a reported absence, and familiarity supplies no explanation. He puts the keys away when the reporter asks what he noticed. Their ringing has begun to sound like an answer when it is not one.",
    "place": "Regional evidence desk",
    "category": "local investigation"
  },
  {
    "id": "H075006",
    "arcId": "horror-closed-door",
    "stage": 2,
    "branch": null,
    "headline": "Closing a door without looking back",
    "body": "A hidden body is later exposed through an isolation event at the same locality. The caretaker reads the account at the end of the interview table, with his coat still buttoned. He does not attempt to connect it to a particular missing person. Instead he describes the habit of closing a door behind himself without looking back. It was never a decision, he says. The reporter asks him to explain that sentence, and for several seconds he seems unable to make it smaller.",
    "place": "Regional evidence desk",
    "category": "local investigation"
  },
  {
    "id": "H075007",
    "arcId": "horror-closed-door",
    "stage": 3,
    "branch": "continued",
    "headline": "What the last key opens",
    "body": "A subsequent discovery account comes from the same locality. During the follow-up interview, the caretaker takes the keys out again and names each one for the microphone. His hands are steadier when he has something exact to do. The sequence now contains an absence, an exposed hidden body, and another observation there. When he finishes naming the locks, he holds the last key apart from the others. Knowing what it opens, he says, is not the same comfort it used to be.",
    "place": "Regional evidence desk",
    "category": "local investigation"
  },
  {
    "id": "H075008",
    "arcId": "horror-closed-door",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The courtesy of a held door",
    "body": "Feeding is later reported at the investigated locality. The caretaker asks for the account to be read aloud rather than passed across the table. He listens with his hands flat on his knees. Afterwards he talks about the small courtesy of holding a door for someone carrying a parcel, and how much trust is folded into that movement. The original disappearance remains unresolved. When the interview ends, he stands aside for the reporter out of habit, then looks at the doorway for a long time.",
    "place": "Regional evidence desk",
    "category": "local investigation"
  },
  {
    "id": "H075009",
    "arcId": "horror-map-scale",
    "stage": 1,
    "branch": null,
    "headline": "Boots beneath the surveyor's chair",
    "body": "The surveyor brings her old field boots to the interview because the reporter has asked how people learn the size of land. She sets them beneath the chair, mud dried into the seams. A witnessed growth account has reached the region, and she is trying to explain the difference between seeing a place and measuring it. In her work, an enormous distance could be broken into traversable pieces. She looks down at the boots. That assumption, she says, is what makes a person willing to start walking.",
    "place": "Regional evidence desk",
    "category": "cartography"
  },
  {
    "id": "H075010",
    "arcId": "horror-map-scale",
    "stage": 2,
    "branch": null,
    "headline": "The distance between two observations",
    "body": "Another growth observation is documented in the region. The programme places its date beside the surveyor's earlier explanation of returning to a familiar marker after a long day's work. In that recording, she describes the relief of finding something that stayed put while she moved. She demonstrates a pace on the studio floor, heel to toe. The newer observation changes what her demonstration invites the viewer to imagine. The room is too short for her stride, and the recording retains the awkward little turn she makes at its end.",
    "place": "Regional evidence desk",
    "category": "cartography"
  },
  {
    "id": "H075011",
    "arcId": "horror-map-scale",
    "stage": 3,
    "branch": "continued",
    "headline": "A defensive result, measured carefully",
    "body": "A subsequent swarm assault is defeated in the region. The regional service accompanies the result with an earlier passage from the surveyor's interview about finishing a difficult measurement. She describes the satisfaction of something limited being done correctly, then bends to put her field boots beneath the chair. The defensive outcome is new; that recorded movement is not. Together they offer a moment of relief that need not cover the whole landscape. Her boots remain visible at the bottom of the frame while the actual result is read aloud.",
    "place": "Regional evidence desk",
    "category": "cartography"
  },
  {
    "id": "H075012",
    "arcId": "horror-map-scale",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Names too small for the map",
    "body": "A later swarm assault secures territory in the region. The documentary returns to the surveyor's earlier account of names people gave small places that never appeared on official maps: a bend, a rough field, the place where a wheel caught. She rubs a cracked boot seam with her thumb while speaking. The newly documented loss is larger than those remembered details, and the report does not identify which it includes. On the recording, her thumb goes on trying to smooth the same unyielding piece of leather.",
    "place": "Regional evidence desk",
    "category": "cartography"
  },
  {
    "id": "H075013",
    "arcId": "horror-sea-surface",
    "stage": 1,
    "branch": null,
    "headline": "Room for whole countries",
    "body": "The former deckhand refuses the close-up view of the marine observation used by the regional programme. He asks to see the whole ocean around it. His jacket smells faintly of old waterproofing, and he keeps pulling its cuffs down over his hands in the warm room. At sea, he explains, a small thing can occupy your entire attention without occupying much water. The reporter asks whether the wider view is less frightening. He turns the screen towards her and waits for her to look.",
    "place": "Regional evidence desk",
    "category": "marine reporting"
  },
  {
    "id": "H075014",
    "arcId": "horror-sea-surface",
    "stage": 2,
    "branch": null,
    "headline": "The water in the glass",
    "body": "A later feeding account comes from the same marine region. The documentary pairs it with the deckhand's earlier explanation of judging distance by how long something took to grow on the horizon. A glass of water trembles whenever he moves the interview table. The account now gives the ocean an activity as well as a presence. In the recording he waits for the water to settle, then talks about the spaces between reported positions. The later narration ends before his gaze leaves the surface of the glass.",
    "place": "Regional evidence desk",
    "category": "marine reporting"
  },
  {
    "id": "H075015",
    "arcId": "horror-sea-surface",
    "stage": 3,
    "branch": "continued",
    "headline": "A watch kept over blank water",
    "body": "Another marine observation is recorded in the region. The new account follows an earlier passage in which the deckhand describes keeping watch: the effort of looking properly when little distinguishes one patch of water from another. He is proud of that work and says so. The newer observation is another moment that could be reported. In the recorded interview, he asks the producer to leave some quiet around his answer. The programme honors the request, and the silence remains when the newer date has finished being read.",
    "place": "Regional evidence desk",
    "category": "marine reporting"
  },
  {
    "id": "H075016",
    "arcId": "horror-sea-surface",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The folded waterproof jacket",
    "body": "A nuclear detonation is subsequently recorded in the marine region. The programme follows the announcement with the deckhand's earlier description of how slowly a vessel crosses a large chart even when everything aboard it is straining. Before speaking, he folds his waterproof jacket with a care that makes the recording wait. The detonation now belongs to the regional chronology. It supplies no ocean-wide assessment by itself. The jacket lies beneath his hands in the old footage while the narrator explains what was recorded after his original marine interview.",
    "place": "Regional evidence desk",
    "category": "marine reporting"
  },
  {
    "id": "H075017",
    "arcId": "horror-neural-language",
    "stage": 1,
    "branch": null,
    "headline": "The pear beside the microphone",
    "body": "The comparative anatomist is eating a pear when the interviewer arrives, and apologizes for the noise before setting it aside. A discovery account has reached the regional record. Her first task is to explain why recognition can be a dangerous shortcut: a familiar outline encourages a familiar story about what is inside. She begins with ordinary animal anatomy, material she has taught for years. Halfway through a comfortable example, she stops and chooses a less comfortable word. The cut fruit darkens beside her notes.",
    "place": "Regional evidence desk",
    "category": "science reporting"
  },
  {
    "id": "H075018",
    "arcId": "horror-neural-language",
    "stage": 2,
    "branch": null,
    "headline": "A word that makes the room larger",
    "body": "A later observation identifies neural tissue in the region. The programme introduces the term alongside an earlier passage from the anatomist's interview about familiar shapes encouraging familiar explanations. She had stopped halfway through an easy example and chosen a less comfortable word. That hesitation remains in the recording. Beside her, a cut pear darkens while she speaks. The newer neural account gives the lesson a specific context, but it is the older pause that the producer leaves longest on screen, after the explanatory narration has ended.",
    "place": "Regional evidence desk",
    "category": "science reporting"
  },
  {
    "id": "H075019",
    "arcId": "horror-neural-language",
    "stage": 3,
    "branch": "continued",
    "headline": "More firmly present",
    "body": "A second dated neural observation comes from the region. The documentary returns to the anatomist's earlier explanation of human cues absent from a tissue description: hesitation, embarrassment, a glance towards a door. She had not offered those as tests of this organism. In the recorded room, she searches for language that does not turn anatomy into a familiar face. The repeat observation gives the capability a firmer place in the regional record. It does not make the untouched pear beside her any less strangely ordinary to watch.",
    "place": "Regional evidence desk",
    "category": "science reporting"
  },
  {
    "id": "H075020",
    "arcId": "horror-neural-language",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The sweet smell left behind",
    "body": "Later consumption in the region puts the neural observations into a harsher context. The documentary pairs the new account with an earlier passage where the anatomist warned against treating neural tissue as evidence of retained human minds. Her answer is direct. Then she pauses, looking down at the cut fruit beside her microphone. The later narrator does not fill that pause with a voice imagined inside the organism. The only human voice supplied is the one already recorded in the small room, working carefully through what anatomy can actually establish.",
    "place": "Regional evidence desk",
    "category": "science reporting"
  },
  {
    "id": "H075021",
    "arcId": "horror-defense-footnote",
    "stage": 1,
    "branch": null,
    "headline": "The chinstrap checked by habit",
    "body": "The civil-defense instructor puts a battered training helmet on the table when asked what a discovery account means to someone who has spent years preparing others. He says the first problem is getting people to hear a sentence all the way through. Fear encourages them to jump to its ending. The organism has been reported in the region; that is the sentence they have. He runs a finger along the helmet's chinstrap, demonstrating a check so practiced he can continue talking without looking at his hands.",
    "place": "Regional evidence desk",
    "category": "defense reporting"
  },
  {
    "id": "H075022",
    "arcId": "horror-defense-footnote",
    "stage": 2,
    "branch": null,
    "headline": "An assault defeated",
    "body": "A later swarm assault is defeated in the region. The programme reads the outcome before returning to the instructor's earlier demonstration of checking a helmet strap. He describes tedious practice and corrections made when nothing urgent is happening. The new defensive success deserves its own full account; the old recording supplies a human scale for listening to it. His fingers complete the check without his eyes following them. For a few seconds, the viewer is allowed to watch a practiced task finish correctly rather than wait for something terrible to interrupt it.",
    "place": "Regional evidence desk",
    "category": "defense reporting"
  },
  {
    "id": "H075023",
    "arcId": "horror-defense-footnote",
    "stage": 3,
    "branch": "continued",
    "headline": "Another task waiting",
    "body": "A later discovery report again places the organism in the region. The programme sets the account after the earlier defensive result and returns to the instructor's recorded explanation of doing one difficult task at a time. He fastens a chinstrap around his hand and pulls it taut while speaking. The gesture was recorded before either later update was placed beside it. It now illustrates a harder sequence: a real defensive success, followed by another observed presence. The programme keeps both results rather than editing the earlier relief away.",
    "place": "Regional evidence desk",
    "category": "defense reporting"
  },
  {
    "id": "H075024",
    "arcId": "horror-defense-footnote",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The helmet held in both hands",
    "body": "A subsequent swarm assault secures territory in the region. The documentary uses an earlier recorded passage in which the instructor objects to calling a limited success pointless. He talks about teaching people to complete the task in front of them, then lifts his training helmet with both hands. His words are not a current response to the loss; the new account is read separately. Placed together, they make a difficult record: something was defended, something was later lost, and the hands holding the helmet cannot simplify either fact.",
    "place": "Regional evidence desk",
    "category": "defense reporting"
  },
  {
    "id": "H075025",
    "arcId": "horror-withdrawal-clock",
    "stage": 1,
    "branch": null,
    "headline": "One shoe beneath the console",
    "body": "At the regional radio service, the night technician takes off one shoe beneath the console and keeps the other ready. He says it is an old bad habit, not a plan. A discovery account is being prepared for transmission. He checks the microphone, adjusts the announcer's level, and listens to the familiar room sound vanish when she begins. The report places the organism in the region. Through the studio glass, the technician can see her moving a cold cup away from the words she is about to read.",
    "place": "Regional evidence desk",
    "category": "military chronology"
  },
  {
    "id": "H075026",
    "arcId": "horror-withdrawal-clock",
    "stage": 2,
    "branch": null,
    "headline": "The retreat read through studio glass",
    "body": "The later regional item is a human retreat. The technician has his shoe back on before the announcer reaches the end of the account. Afterwards he cannot remember putting it on. There is a short interval to fill, and he chooses music with no sudden introduction so the transition will not sound like an alarm. The work is small and competent and necessary. On the other side of the glass, the announcer keeps her headphones on throughout the interval, waiting for the next cue.",
    "place": "Regional evidence desk",
    "category": "military chronology"
  },
  {
    "id": "H075027",
    "arcId": "horror-withdrawal-clock",
    "stage": 3,
    "branch": "continued",
    "headline": "A coat over the announcer's chair",
    "body": "A subsequent reinforcement event adds another human response to the regional sequence. The technician raises a finger to cue the announcer, holds it while she catches her breath, then lowers it. The account follows the earlier retreat in time; the service does not pretend to know a shared formation's story. During the break, she asks him why the room feels colder. He checks the thermostat. It has not changed. He brings her coat from the hook and drapes it over the back of her chair.",
    "place": "Regional evidence desk",
    "category": "military chronology"
  },
  {
    "id": "H075028",
    "arcId": "horror-withdrawal-clock",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The usual cue for terrible news",
    "body": "A later consumption account is prepared for the regional broadcast. The technician lowers the monitor volume, then restores it because he must hear clearly to do the job. He listens to the whole item in advance. When the announcer looks through the glass, he gives her the usual cue rather than a different, frightened one. After the transmission, both remain seated until the recorded music starts. His unused shoe bag is still beneath the console, flattened where his feet have rested on it.",
    "place": "Regional evidence desk",
    "category": "military chronology"
  },
  {
    "id": "H075029",
    "arcId": "horror-departure-not-arrival",
    "stage": 1,
    "branch": null,
    "headline": "The sound of a vehicle leaving",
    "body": "The bus dispatcher has been asked to explain evacuation language after a discovery report from the region. She begins by describing a door closing: the hiss, the final glance, the driver's hand leaving the control. It is the easiest part of a journey to picture. She has spent years correcting people who confuse a vehicle leaving with its passengers getting somewhere. Now the distinction has become part of a regional account of the organism. She speaks with the patient irritation of someone explaining a rule written for a reason.",
    "place": "Regional evidence desk",
    "category": "evacuation reporting"
  },
  {
    "id": "H075030",
    "arcId": "horror-departure-not-arrival",
    "stage": 2,
    "branch": null,
    "headline": "A pause after Departed",
    "body": "An evacuation subsequently departs from the region. The regional account is accompanied by the dispatcher's earlier demonstration of the signal she once used when a driver could pull out. Her arm moves quickly, then falls to her side. She asks the producer to leave a pause after the word departed. The recording predates the reported movement; it explains the difference rather than claiming to describe its passengers. The narrator supplies the actual departure. The pause remains, leaving room for an arrival account that this record has not supplied.",
    "place": "Regional evidence desk",
    "category": "evacuation reporting"
  },
  {
    "id": "H075031",
    "arcId": "horror-departure-not-arrival",
    "stage": 3,
    "branch": "continued",
    "headline": "Lunch cooling in the staff kitchen",
    "body": "A newer discovery account concerns the region from which the evacuation departed. The programme plays it over an earlier recording of the dispatcher explaining why a journey's origin and its passengers' location are different questions. In the staff kitchen behind her, a microwave finishes heating lunch. She continues until the explanation is clear. The new observation updates the place people left. It does not move their journey forward. When the older recording ends, the microwave's little reminder sounds again, a domestic insistence untouched by the later news.",
    "place": "Regional evidence desk",
    "category": "evacuation reporting"
  },
  {
    "id": "H075032",
    "arcId": "horror-departure-not-arrival",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The napkin folded into a square",
    "body": "A later swarm assault secures land in the departure region. The documentary returns to the dispatcher's earlier description of an empty bus leaving a depot after the last shift, its windows reflecting dark. She had stopped herself before using that remembered image to explain a movement she had not observed. The new loss is read separately, with its own date. Under the interview table, her hands fold a napkin into a hard square. The programme leaves the movement visible without making it a current reaction or an answer about the evacuees.",
    "place": "Regional evidence desk",
    "category": "evacuation reporting"
  },
  {
    "id": "H075033",
    "arcId": "horror-receiving-place",
    "stage": 1,
    "branch": null,
    "headline": "Handles facing the same way",
    "body": "In the receiving region, a canteen volunteer wipes an already clean table while a completed movement of displaced people is announced on the radio. She has arranged the cups with their handles facing the same way. Nobody asked her to do that. She says a small, intelligible kindness is easier to offer than a large promise about the future. Arrival is something the regional account can establish. The room around her smells of detergent and warm bread, ordinary enough that she keeps checking whether the radio is still on.",
    "place": "Regional evidence desk",
    "category": "displacement reporting"
  },
  {
    "id": "H075034",
    "arcId": "horror-receiving-place",
    "stage": 2,
    "branch": null,
    "headline": "A room made easy to understand",
    "body": "A later discovery account places the organism in the same region. The canteen volunteer turns the radio up with the dry part of her wrist, careful not to touch the knob with the wet cloth. She listens, then returns to the table. Asked why she keeps straightening things, she says she wants whoever uses the room to understand it immediately: where to sit, where the cups are, which way the handle turns. She cannot make the whole region legible. She can keep this small task from becoming another puzzle.",
    "place": "Regional evidence desk",
    "category": "displacement reporting"
  },
  {
    "id": "H075035",
    "arcId": "horror-receiving-place",
    "stage": 3,
    "branch": "continued",
    "headline": "The cupboard latch that still catches",
    "body": "A further completed displacement movement is recorded in the receiving region. The radio repeats the arrival account while the volunteer tests the latch on a cupboard that sticks. The newer movement has its own place in the record beside the earlier arrival and the sighting. She says she has begun measuring a useful day by tasks she can finish without imagining a final day of usefulness. The latch catches. She opens it and tries again, less sharply this time, until it closes with its usual modest click.",
    "place": "Regional evidence desk",
    "category": "displacement reporting"
  },
  {
    "id": "H075036",
    "arcId": "horror-receiving-place",
    "stage": 3,
    "branch": "disrupted",
    "headline": "An invitation she keeps making",
    "body": "A later evacuation departs from the region that has received displaced people. The volunteer stops with a cup halfway into the drying rack. The report does not identify the passengers as the earlier arrivals, but the two kinds of movement now inhabit the same regional account. She puts the cup down and listens to the rest. Afterwards she makes herself sit at one of the tables for a minute. From the seated side, the rows of handles look like an invitation she is determined to keep making.",
    "place": "Regional evidence desk",
    "category": "displacement reporting"
  },
  {
    "id": "H075037",
    "arcId": "horror-custody-count",
    "stage": 1,
    "branch": null,
    "headline": "The fan stops for the account",
    "body": "A regional captivity account is read aloud in a municipal waiting room where the upholstery has been repaired in several shades of brown. The woman maintaining the room turns off the ceiling fan so the speaker can be heard. She used to apologize for the heat when she did that. Today she forgets. The report concerns people held by the swarm. When it ends, the fan's pull cord hangs motionless above her head, and she waits a few seconds before making the room noisy again.",
    "place": "Regional evidence desk",
    "category": "custody reporting"
  },
  {
    "id": "H075038",
    "arcId": "horror-custody-count",
    "stage": 2,
    "branch": null,
    "headline": "Chairs waiting to be occupied",
    "body": "Another dated captivity observation comes from the region. Before the announcement, the attendant walks along the chairs and presses down the corners of the loose seat covers. The later account cannot simply be added to the first as another separate group; the service reads what is established without manufacturing a total. She knows nothing about the people beyond the reports. Still, she catches herself looking at the chairs as places to be occupied rather than furniture to be kept in order. The distinction makes the room feel larger.",
    "place": "Regional evidence desk",
    "category": "custody reporting"
  },
  {
    "id": "H075039",
    "arcId": "horror-custody-count",
    "stage": 3,
    "branch": "continued",
    "headline": "An escape heard through a speaker",
    "body": "A later escape event is documented in the region. The attendant has turned the fan off again, and the unexpected change in the account makes her look towards the speaker as if somebody has entered through it. There is a real escape to report. There is no basis for closing every earlier captivity account. After the announcement, she pulls the cord too hard and has to catch it when it swings back. She laughs once at herself, then puts her hand over her mouth.",
    "place": "Regional evidence desk",
    "category": "custody reporting"
  },
  {
    "id": "H075040",
    "arcId": "horror-custody-count",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The cloth that stops the rattle",
    "body": "Later consumption is reported in the region. The attendant listens standing behind the last row of chairs, one palm resting on a patched backrest. The regional sequence does not identify the fate of each person previously reported captive. She asks for the final sentences to be repeated because she wants to understand exactly what was said. When the fan starts again, its loose grille rattles. She fixes the rattle with the same folded piece of cloth she has used for months, taking longer than usual to position it.",
    "place": "Regional evidence desk",
    "category": "custody reporting"
  },
  {
    "id": "H075041",
    "arcId": "horror-escape-denominator",
    "stage": 1,
    "branch": null,
    "headline": "A breath restored to the recording",
    "body": "The sound engineer has been asked to prepare a regional captivity account for a recorded programme. He removes the chair squeak beneath the reader's first sentence, then restores a breath he had cut too closely. A human voice should not sound as though it has no body behind it, he explains. The account concerns people held by the swarm. He works with the same headphones he uses for advertisements and weather announcements, and finds their cheerful red cable suddenly difficult to look at.",
    "place": "Regional evidence desk",
    "category": "survival reporting"
  },
  {
    "id": "H075042",
    "arcId": "horror-escape-denominator",
    "stage": 2,
    "branch": null,
    "headline": "The reader asks whether she sounds hopeful",
    "body": "An escape is subsequently documented in the region. The engineer is given a new passage to record, and the reader asks whether she sounds too hopeful. He says to read the actual account. It contains an escape, not a complete release total for the earlier captivity reports. They make another take. Between sentences, he can hear her swallowing. This time he leaves it in, not as an effect but because the attempt to remove every human difficulty has begun to feel like a different kind of distortion.",
    "place": "Regional evidence desk",
    "category": "survival reporting"
  },
  {
    "id": "H075043",
    "arcId": "horror-escape-denominator",
    "stage": 3,
    "branch": "continued",
    "headline": "The small mercy of a glass of water",
    "body": "A later discovery report again places the organism in the region. The engineer inserts the new account after the escape passage and listens to the sequence from the beginning. The change in the reader's breathing is audible even before he knows which words are coming. He does not smooth it away. At home, he says, ordinary recordings have started to sound miraculous: people introducing a programme without first checking what has happened since the previous one. In the studio, he asks the reader whether she needs some water.",
    "place": "Regional evidence desk",
    "category": "survival reporting"
  },
  {
    "id": "H075044",
    "arcId": "horror-escape-denominator",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The room sounds the same without headphones",
    "body": "A newer captivity account follows the escape event in the regional record. The engineer records it as a separate account; no one has established that the escapees were recaptured. He checks the transition twice, looking for any phrasing that would falsely make that connection. Then he takes the headphones off and discovers that the room sounds almost exactly the same without them. The reader is turning a cup slowly between her palms. He asks for a short break, and neither of them gets up when it begins.",
    "place": "Regional evidence desk",
    "category": "survival reporting"
  },
  {
    "id": "H075045",
    "arcId": "horror-ecological-appetite",
    "stage": 1,
    "branch": null,
    "headline": "An apple cut into quarters",
    "body": "The orchard worker cuts an apple into quarters while explaining the regional feeding report. He has been invited because he knows how much work disappears inside the ordinary word harvest. There is pruning, weather, an aching shoulder, the right day to pick. The organism's feeding enters the account by another route. He lays one quarter on a saucer for the interviewer and keeps the knife safely across the board. The fruit looks reassuringly familiar. Neither of them reaches for it while he is speaking.",
    "place": "Regional evidence desk",
    "category": "ecological reporting"
  },
  {
    "id": "H075046",
    "arcId": "horror-ecological-appetite",
    "stage": 2,
    "branch": null,
    "headline": "The word Harvest no longer fits",
    "body": "Another feeding observation is documented in the region. The documentary returns to an earlier recording of the orchard worker describing a day's labor by the feeling in his back. Beside him, a bench creaks when he leans forward. He begins to use the word crop and corrects himself, searching for language about land that does not quietly assign it to people. The newer feeding account is read after his explanation. What sounded like a difficult choice of words in the earlier recording now accompanies a dated repetition of the activity.",
    "place": "Regional evidence desk",
    "category": "ecological reporting"
  },
  {
    "id": "H075047",
    "arcId": "horror-ecological-appetite",
    "stage": 3,
    "branch": "continued",
    "headline": "One useful interruption",
    "body": "A later feeding-interdiction event is recorded in the region. The programme accompanies the result with the orchard worker's earlier account of getting one limited job done correctly without claiming a season finished. In the recording he offers an apple quarter to the interviewer, then takes one himself. The new account establishes an actual interruption; the earlier exchange gives listeners something human-sized beside it. He chews slowly and looks towards the window. The programme allows that quiet moment to remain after the result, without stretching it into a promise.",
    "place": "Regional evidence desk",
    "category": "ecological reporting"
  },
  {
    "id": "H075048",
    "arcId": "horror-ecological-appetite",
    "stage": 3,
    "branch": "disrupted",
    "headline": "No apples at the follow-up",
    "body": "A subsequent consumption account enters the region's record. The documentary returns to the orchard worker's earlier interview, where he tries to explain feeding with a knife and an apple on a table. The gesture had seemed practical, something his hands could make plain. A new dated account now follows it in the programme. The reporter has no later appearance by the worker to offer. In the surviving recording he draws his hands together, leaving the fruit between them, and the comparison feels smaller each time the sequence is replayed.",
    "place": "Regional evidence desk",
    "category": "ecological reporting"
  },
  {
    "id": "H075049",
    "arcId": "horror-interdiction-limit",
    "stage": 1,
    "branch": null,
    "headline": "Where do you put the shutoff?",
    "body": "The railway fitter brings a length of worn hose to the interview. In her old work, finding what supplied a machine meant following something you could put your hand around. The regional feeding account offers no such convenient line. She bends the hose until the rubber begins to whiten, then lets it straighten on her knee. A thing that eats the place it is standing in, she says. Where do you put the shutoff? The interviewer leaves the question in the recording.",
    "place": "Regional evidence desk",
    "category": "logistics reporting"
  },
  {
    "id": "H075050",
    "arcId": "horror-interdiction-limit",
    "stage": 2,
    "branch": null,
    "headline": "The fitter's shoulders come down",
    "body": "A feeding interdiction is subsequently recorded in the region. The programme reads the outcome before replaying an earlier passage in which the railway fitter explains how much practice it takes to perform a simple operation while frightened. She is halfway through demonstrating a coupling when she stops to start more clearly. The newer account gives her explanation a concrete counterpoint: something people have actually interrupted. Outside the recorded room, a sandwich sits untouched, its edges curling. The programme has a genuine success to report, and leaves enough time to hear it.",
    "place": "Regional evidence desk",
    "category": "logistics reporting"
  },
  {
    "id": "H075051",
    "arcId": "horror-interdiction-limit",
    "stage": 3,
    "branch": "continued",
    "headline": "Tell the part that worked",
    "body": "The later feeding account is read before the fitter's earlier interview is replayed. Her question about the shutoff sounds different now. In a passage recorded before these updates, she explains why one completed interruption cannot stand for an entire system, then grips the chair arms while searching for a clearer comparison. The programme retains both the real interdiction and the new feeding account. At the end of the old recording, she asks that the work people do be described properly. Her request has become harder to honor, not less important.",
    "place": "Regional evidence desk",
    "category": "logistics reporting"
  },
  {
    "id": "H075052",
    "arcId": "horror-interdiction-limit",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The hose left on the chair",
    "body": "The next regional account concerns land secured by the swarm. The documentary places it beside an earlier passage in which the fitter rubs the worn place where her watch usually sits. She remembers checking a signal and knowing that everything beyond it would still be railway when she looked again. The new loss is read separately, with its actual date. In the recording, the hose remains on her knee while she searches for a word for that old confidence. The later narrator does not find one for her.",
    "place": "Regional evidence desk",
    "category": "logistics reporting"
  },
  {
    "id": "H075053",
    "arcId": "horror-flash-caption",
    "stage": 1,
    "branch": null,
    "headline": "A narrow piece of sky",
    "body": "The weather observer says the habit of looking up is difficult to break. Before the interview begins, he checks the sky through a narrow window that gives him almost nothing useful. A discovery account has reached the regional record, and the programme wants him to explain the discipline of an observation: seeing, timing, reporting, resisting the temptation to supply the whole weather from one patch of it. His outdoor coat is damp at the collar. He keeps it on throughout the explanation, though the room is warm.",
    "place": "Regional evidence desk",
    "category": "nuclear reporting"
  },
  {
    "id": "H075054",
    "arcId": "horror-flash-caption",
    "stage": 2,
    "branch": null,
    "headline": "The event before the assessment",
    "body": "A nuclear detonation is subsequently recorded in the region. The programme pairs the announcement with an earlier recorded lesson from the weather observer about distinguishing an event from a forecast. He removes his spectacles and cleans them with the inside of his damp-collared coat, taking longer than the explanation needs. The new detonation account gives the old lesson an alarming scale. In the recording, he waits for the producer to repeat the distinction back to him. The pause stays in the broadcast after the nuclear event has been stated.",
    "place": "Regional evidence desk",
    "category": "nuclear reporting"
  },
  {
    "id": "H075055",
    "arcId": "horror-flash-caption",
    "stage": 3,
    "branch": "continued",
    "headline": "Two dates repeated carefully",
    "body": "A later discovery account places the organism in the region. The documentary sets its observation date after the detonation and returns to the observer's earlier explanation of reporting only the patch of sky he could actually see. In that recording he leans towards a small speaker so he will not miss the producer's question. The new account does not identify the struck body. It gives the regional sequence another observation. His narrow studio window remains at the edge of the frame, insufficient as ever, while the newer dates are read.",
    "place": "Regional evidence desk",
    "category": "nuclear reporting"
  },
  {
    "id": "H075056",
    "arcId": "horror-flash-caption",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The microphone catches on his coat",
    "body": "A subsequent feeding account comes from the region. Its date is placed after the detonation in the documentary narration, where it belongs. The programme then uses the end of the observer's earlier interview: he stands by the narrow window until the microphone lead pulls gently against his coat. The producer points it out, and he apologizes before unclipping it. Nothing in the old movement is a response to the newer feeding report. The ordinary, unfinished business of that room remains visible while the regional account continues beyond the flash.",
    "place": "Regional evidence desk",
    "category": "nuclear reporting"
  },
  {
    "id": "H075057",
    "arcId": "horror-after-detonation",
    "stage": 1,
    "branch": null,
    "headline": "The thermos left unopened",
    "body": "The retired blast engineer has brought a thermos because she dislikes studio coffee. When the regional detonation account is read to her, she unscrews the lid and leaves it beside the cup without pouring. She has taught people to separate a very large event from a completed assessment. Usually she demonstrated the distinction with photographs taken long afterwards. This time the detonation is the fact in front of them, and afterwards is something the regional account is still entering. The interviewer can hear her thumbnail tapping the metal lid.",
    "place": "Regional evidence desk",
    "category": "damage assessment"
  },
  {
    "id": "H075058",
    "arcId": "horror-after-detonation",
    "stage": 2,
    "branch": null,
    "headline": "A problem that will not become smaller",
    "body": "A later growth observation is documented in the same region. The engineer asks for the observation date, then the detonation date, and holds both in mind before answering. The report does not identify a surviving target. Its presence in the assessment is disturbing enough without that addition. She pours from the thermos at last, lifting it with both hands. Asked why she became an engineer, she says she liked problems that could be made smaller by understanding them. She waits before adding that this remains a reason to try.",
    "place": "Regional evidence desk",
    "category": "damage assessment"
  },
  {
    "id": "H075059",
    "arcId": "horror-after-detonation",
    "stage": 3,
    "branch": "continued",
    "headline": "A success heard with eyes closed",
    "body": "A subsequent swarm assault is defeated in the region. The engineer listens to the account and closes her eyes briefly, not to withdraw from it but to hear the outcome again without looking at the interviewer. There is a defensive success to describe beside the detonation and growth observations. She does not assign it to the strike. Instead she talks about the value of completing a difficult task correctly. Her tea has gone cold in the cup. She drinks it without making a face, and asks what question is next.",
    "place": "Regional evidence desk",
    "category": "damage assessment"
  },
  {
    "id": "H075060",
    "arcId": "horror-after-detonation",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The cup turned deliberately",
    "body": "Another nuclear detonation is recorded in the region. The engineer brings the same thermos to the follow-up interview, but the producer has learned to provide an empty cup rather than offering coffee. The small accommodation makes her unexpectedly quiet. Then she begins the assessment again: what happened, when it happened, what has actually been observed. Two detonations are now part of this file. When she picks up the cup, her thumb searches for the handle on the wrong side, and she has to turn it deliberately.",
    "place": "Regional evidence desk",
    "category": "damage assessment"
  },
  {
    "id": "H075061",
    "arcId": "horror-place-names",
    "stage": 1,
    "branch": null,
    "headline": "A place-name learned by heart",
    "body": "The geography teacher can pronounce the region's place-names without looking at a map. Some he learned as a child; others he practiced before his first lesson, embarrassed by how much of the world existed outside his mouth. A growth account now belongs to that geography. He says the familiar names are useful precisely because they have not changed. Then he tries one aloud in the interview room. The name comes easily. What he should tell a class after saying it is much harder to settle.",
    "place": "Regional evidence desk",
    "category": "territorial reporting"
  },
  {
    "id": "H075062",
    "arcId": "horror-place-names",
    "stage": 2,
    "branch": null,
    "headline": "The globe held still",
    "body": "A later swarm assault secures territory in the region. The documentary pairs the account with an earlier passage from the geography teacher about the value of keeping a place's name even when its circumstances change. He rests a hand on an old classroom globe to stop it turning. The stand continues to squeak for a moment. The newer loss gives that recorded gesture a harder context without making it a prediction. The name still helps listeners locate the region, including the documented ground that has now been taken.",
    "place": "Regional evidence desk",
    "category": "territorial reporting"
  },
  {
    "id": "H075063",
    "arcId": "horror-place-names",
    "stage": 3,
    "branch": "continued",
    "headline": "The names spoken properly",
    "body": "A later discovery report adds another observation from the region. The programme follows it with the teacher's earlier recorded pronunciation lesson, made when the regional file began. He describes learning directions as a child: left at a shop, along a wall, towards a large tree. No such route is supplied by the new account. Still, the names need saying properly. He corrects his own first attempt on the recording, patiently and without embarrassment. The familiar syllables remain a small form of attention rather than a claim to know everything beneath them.",
    "place": "Regional evidence desk",
    "category": "territorial reporting"
  },
  {
    "id": "H075064",
    "arcId": "horror-place-names",
    "stage": 3,
    "branch": "disrupted",
    "headline": "A region carried in a few syllables",
    "body": "A subsequent consumption account comes from the region. The documentary returns to the teacher's earlier explanation of how a place-name can conceal scale by fitting too comfortably into a sentence. In the recording, the globe rests between his shoes so it will not roll. The name now carries growth observations, territorial loss, and this later consumption account. His old voice pronounces it once more, slowly. At the end of the recording he lifts the globe by its stand and checks a loose screw, occupied with a thing still within his reach.",
    "place": "Regional evidence desk",
    "category": "territorial reporting"
  },
  {
    "id": "H075065",
    "arcId": "horror-exposure-word",
    "stage": 1,
    "branch": null,
    "headline": "The torch behind the service panel",
    "body": "The former building inspector keeps a pocket torch even indoors. He demonstrates how he used to look behind a service panel, keeping one hand clear of anything he had not identified. A hidden body has been exposed through isolation at a locality in the region. The programme asks him about the feeling of discovering that a familiar building contains something unaccounted for. He says the first feeling is often annoyance: somebody has missed something. He looks at the little torch. Annoyance can last a surprisingly long time before fear catches up.",
    "place": "Regional evidence desk",
    "category": "containment reporting"
  },
  {
    "id": "H075066",
    "arcId": "horror-exposure-word",
    "stage": 2,
    "branch": null,
    "headline": "Leaving one understood fault",
    "body": "A later discovery account comes from the same region. The inspector hears it after his demonstration and asks whether the account identifies the exposed body. It does not. He sets the torch down rather than turning the two reports into an escape story. Then he describes the difficult part of an inspection: leaving one understood fault and continuing to look. The producer asks whether that is tiring. He smiles at the mildness of the word, presses the torch switch once, and checks the beam against his open palm.",
    "place": "Regional evidence desk",
    "category": "containment reporting"
  },
  {
    "id": "H075067",
    "arcId": "horror-exposure-word",
    "stage": 3,
    "branch": "continued",
    "headline": "The work of finding things",
    "body": "Another isolation event is recorded in the region. The inspector returns to the programme wearing a jacket with a torn lining; while waiting, he pushes the lining back inside the cuff with two fingers. He talks about the satisfaction of finding something that needed to be found. The exposures are real findings, each with its date. Asked whether he feels reassured, he says he feels that the work matters. It is a careful answer, delivered without hesitation. His pocket torch makes a small, heavy bulge against his chest.",
    "place": "Regional evidence desk",
    "category": "containment reporting"
  },
  {
    "id": "H075068",
    "arcId": "horror-exposure-word",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The panel closed, the question open",
    "body": "A later feeding account enters the regional record. The inspector listens without picking up the torch. Nothing in the account establishes that an isolated body escaped, and he does not try to supply that story. He speaks instead about the human wish for a clean boundary between found and dealt with. On a job, a closed panel could look almost exactly as it had before the inspection. Here the region has produced another kind of evidence. He checks that the torch is off before putting it away.",
    "place": "Regional evidence desk",
    "category": "containment reporting"
  },
  {
    "id": "H075069",
    "arcId": "horror-harm-ledger",
    "stage": 1,
    "branch": null,
    "headline": "No small object for this loss",
    "body": "The claims assessor has taken off his tie for the regional interview, then folded it neatly beside his chair. A consumption account is being discussed. In ordinary work, he says, people would sometimes hand him a small object because the size of a loss was too difficult to explain: a handle, a photograph, a key that still fit something gone. He has no such object for this account. He describes the difficulty without trying to decorate it. Halfway through, he notices the tie and pushes it out of view.",
    "place": "Regional evidence desk",
    "category": "civilian harm reporting"
  },
  {
    "id": "H075070",
    "arcId": "horror-harm-ledger",
    "stage": 2,
    "branch": null,
    "headline": "A precise question, gently asked",
    "body": "A later consumption account comes from the region. The assessor reads it with the earlier one available, checking what each actually includes before attempting any total. He is used to being thought cold when he asks a precise question. In the interview, his voice remains gentle. He says accuracy is part of what people are owed when something has been taken from them. The room's fluorescent light catches the marks his spectacles have left on his nose. He puts them back on and returns to the difficult passage.",
    "place": "Regional evidence desk",
    "category": "civilian harm reporting"
  },
  {
    "id": "H075071",
    "arcId": "horror-harm-ledger",
    "stage": 3,
    "branch": "continued",
    "headline": "A good thing that cannot cancel another",
    "body": "A subsequent swarm assault is defeated in the region. The assessor hears the result with a visible release of tension, then asks for a pause in the interview. When he returns, he explains why the defensive success belongs in the account without becoming an arithmetic consolation for earlier consumption. He has seen how badly people want a loss balanced by a good thing. This good thing is real. He holds both facts in his answer, speaking until he reaches a place where he can stop without making either smaller.",
    "place": "Regional evidence desk",
    "category": "civilian harm reporting"
  },
  {
    "id": "H075072",
    "arcId": "horror-harm-ledger",
    "stage": 3,
    "branch": "disrupted",
    "headline": "He asks for water and begins again",
    "body": "A later catastrophe report documents mass human loss in the region. The assessor has to restart his first answer because his voice does not emerge at the expected volume. He asks for water, drinks it, and begins again. The work of checking overlap between accounts has not become less necessary because the scale is appalling. He explains this without using the word paperwork. On the floor beside his chair lies the folded tie from the first interview, where it has fallen unnoticed from his coat pocket.",
    "place": "Regional evidence desk",
    "category": "civilian harm reporting"
  },
  {
    "id": "H075073",
    "arcId": "horror-large-numbers",
    "stage": 1,
    "branch": null,
    "headline": "Room around the first note",
    "body": "The singer warming up in the regional studio keeps her voice low enough that it sounds almost like someone thinking aloud. She has been asked to record the short musical interval after a discovery account. Before beginning, she asks to hear the item that will precede her. The organism has been reported in the region. She listens with her hand against the piano's closed lid, feeling nothing through it. Afterwards she chooses a simpler piece than the one she brought, and asks the accompanist to leave room around the first note.",
    "place": "Regional evidence desk",
    "category": "mass casualty reporting"
  },
  {
    "id": "H075074",
    "arcId": "horror-large-numbers",
    "stage": 2,
    "branch": null,
    "headline": "No music yet",
    "body": "A later catastrophe account documents mass human loss in the region. Before it is read, the documentary uses an earlier recording of the singer waiting beside the studio piano. She had been asked about filling the space after difficult news and had instead asked how the programme planned to leave that space. Now the recorded question precedes a much more terrible account. She sits without suggesting music. The producer leaves that earlier silence intact before the newer report begins, resisting the easy cruelty of making the transition comfortable.",
    "place": "Regional evidence desk",
    "category": "mass casualty reporting"
  },
  {
    "id": "H075075",
    "arcId": "horror-large-numbers",
    "stage": 3,
    "branch": "continued",
    "headline": "The space between two phrases",
    "body": "A later evacuation departs from the region. The documentary follows the account with an earlier rehearsal in which the singer and accompanist work on the interval between two phrases. They listen closely to each other, adjusting until neither hurries the pause. The departure is new evidence; the rehearsal supplies no arrival and depicts no passengers. It gives the programme an older human effort at allowing something to continue without forcing a conclusion. Her voice starts again after the rest, and the regional account leaves the journey where its evidence ends.",
    "place": "Regional evidence desk",
    "category": "mass casualty reporting"
  },
  {
    "id": "H075076",
    "arcId": "horror-large-numbers",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The accompanist waits",
    "body": "A subsequent consumption account comes from the region. After reading the newer date, the documentary returns to the end of the singer's earlier rehearsal. She hums a note to herself, takes a breath, and hums it again; the accompanist waits with his hands in his lap. The footage predates the later catastrophe and consumption accounts. Those events have changed what it feels like to watch the waiting, without changing a frame. The enormous earlier catastrophe report was not the last entry. The recorded musician still has time before beginning.",
    "place": "Regional evidence desk",
    "category": "mass casualty reporting"
  },
  {
    "id": "H075077",
    "arcId": "horror-reinforcement-order",
    "stage": 1,
    "branch": null,
    "headline": "The stitch checked with a thumbnail",
    "body": "The boot repairer interviewed for the regional service works an awl through a thick sole while a discovery account is replayed. He once repaired service footwear and is explaining the small practical requirements of sending people anywhere: feet that can bear weight, fastenings that work, habits learned before they are needed. The organism has been observed in the region. He does not offer a strategy. He pulls the thread tight, checks the stitch with his thumbnail, and says that fear makes an ordinary blister no less disabling.",
    "place": "Regional evidence desk",
    "category": "human response reporting"
  },
  {
    "id": "H075078",
    "arcId": "horror-reinforcement-order",
    "stage": 2,
    "branch": null,
    "headline": "A knot examined twice",
    "body": "A later human reinforcement event is recorded in the region. The repairer hears the account with the boot still clamped between his knees. He knows nothing about that formation's equipment, and the programme does not ask him to invent it. Instead he talks about the difference between preparing to go and finding out what happens after going. He checks a knot, then checks it again. The movement is almost invisible on camera, so the producer asks him to explain what his hands have just done.",
    "place": "Regional evidence desk",
    "category": "human response reporting"
  },
  {
    "id": "H075079",
    "arcId": "horror-reinforcement-order",
    "stage": 3,
    "branch": "continued",
    "headline": "The humming they were not recording",
    "body": "A subsequent swarm assault is defeated in the region. The repairer stops work while the outcome is read, holding the loose thread away from his clothes. The account supplies a defensive success, without identifying the earlier reinforcement as the formation that earned it. He nods at that distinction and asks to hear the result once more. When he resumes sewing, the producer notices he has begun humming under his breath. He apologizes for spoiling the recording. She tells him they were not recording that part.",
    "place": "Regional evidence desk",
    "category": "human response reporting"
  },
  {
    "id": "H075080",
    "arcId": "horror-reinforcement-order",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The finished boot on the floor",
    "body": "A later human retreat is recorded in the region. The repairer listens with the finished boot resting on his palm; the record does not identify the earlier reinforcing formation as the one that withdrew. He speaks about learning when to pull a stitch out and begin again, then stops himself from making the comparison too comfortable. A retreat is not a shoe repair. He sets the boot on the floor, tests it for rocking, and leaves it there while he answers the next question with empty hands.",
    "place": "Regional evidence desk",
    "category": "human response reporting"
  },
  {
    "id": "H075081",
    "arcId": "horror-withdrawn-not-gone",
    "stage": 1,
    "branch": null,
    "headline": "The sentence without a stronger verb",
    "body": "The interpreter keeps two versions of the regional discovery account in front of him, but speaks the first sentence without reading either. The organism has been reported here. He says translation becomes dangerous when the second language offers a vivid expression that quietly adds an action to the original. Outside the recording booth, someone is stirring a drink with a metal spoon. He waits for the sound to stop before repeating the sentence. He wants the opening to contain exactly the presence that has been reported, and nothing more comforting.",
    "place": "Regional evidence desk",
    "category": "battle reporting"
  },
  {
    "id": "H075082",
    "arcId": "horror-withdrawn-not-gone",
    "stage": 2,
    "branch": null,
    "headline": "Relief slips into the translation",
    "body": "A later swarm assault withdraws in the region. The interpreter checks the subject before choosing the verb, then reads the account into the microphone. He remembers translating ordinary notices about trains and appointments, things whose movements had destinations people could picture. Here the withdrawal is a particular outcome, not the disappearance of everything observed. He asks for another take because his first reading sounded too conclusive. The producer plays it back. Both listen to the few seconds at the end, where relief has slipped into his voice.",
    "place": "Regional evidence desk",
    "category": "battle reporting"
  },
  {
    "id": "H075083",
    "arcId": "horror-withdrawn-not-gone",
    "stage": 3,
    "branch": "continued",
    "headline": "Two statements without an invented return",
    "body": "A subsequent growth observation comes from the region. The interpreter is asked to record it after the earlier withdrawal account. He rejects a convenient phrase meaning it has come back; the record has not identified the same assault. Then he struggles with a plainer sentence that makes no such connection. The difficulty is audible, and he starts again. Between takes he rubs the headphones' pressure marks above his ears. Two accurate statements now sit beside each other, requiring less invention and more courage than the dramatic phrase would have done.",
    "place": "Regional evidence desk",
    "category": "battle reporting"
  },
  {
    "id": "H075084",
    "arcId": "horror-withdrawn-not-gone",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The spoon has been silent for some time",
    "body": "A later swarm assault secures territory in the region. The interpreter listens to the full account before touching the microphone switch. He looks tired enough that the producer offers to wait, but he says he would rather finish while every distinction is clear to him. The earlier withdrawal remains part of the regional history. The later loss must be spoken just as plainly. After the final take, he asks whether the spoon has stopped outside. It has been silent for some time, and he had not noticed.",
    "place": "Regional evidence desk",
    "category": "battle reporting"
  },
  {
    "id": "H075085",
    "arcId": "horror-dated-dispatch",
    "stage": 1,
    "branch": null,
    "headline": "The watch with its back removed",
    "body": "The watch repairer opens the back of a cheap wristwatch for the regional programme while a discovery account is introduced. The producer wants an explanation of observation time and publication time. He shows her the moving second hand, then the small machine driving it, careful not to imply that either can tell them what happened elsewhere. An observation has its moment even if the news arrives later. He puts the cover in a shallow dish. Without it, the watch looks exposed in a way the time displayed on its face does not.",
    "place": "Regional evidence desk",
    "category": "verification reporting"
  },
  {
    "id": "H075086",
    "arcId": "horror-dated-dispatch",
    "stage": 2,
    "branch": null,
    "headline": "The hand that keeps moving",
    "body": "A later discovery observation is recorded in the same region. The watch repairer hears the two dates and aligns the watch hands as part of his demonstration. He says the ordinary pleasure of a repaired watch is that someone can stop thinking about it. These dates demand the opposite: attention to what was seen when, and how much time lies between the sight and the voice describing it. The second hand continues moving while he speaks. He catches himself watching it and smiles without appearing amused.",
    "place": "Regional evidence desk",
    "category": "verification reporting"
  },
  {
    "id": "H075087",
    "arcId": "horror-dated-dispatch",
    "stage": 3,
    "branch": "continued",
    "headline": "A small click in the recording booth",
    "body": "A subsequent marine observation adds another account from the region. The repairer pauses over the new source before returning the watch cover to its place. He describes being taught to work over a tray because a tiny part could vanish into an enormous room. The analogy is only about attention, he says; the ocean is not a mechanism he can open. The producer asks him to leave that qualification in the recording. He presses the cover home, and the small click is unexpectedly loud in the booth.",
    "place": "Regional evidence desk",
    "category": "verification reporting"
  },
  {
    "id": "H075088",
    "arcId": "horror-dated-dispatch",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Exactly what he repaired it to do",
    "body": "A later catastrophe account documents mass human loss in the region. The repairer hears it after the earlier observations have been read in sequence. The dates have not become abstract markers for him; they are intervals during which people were living ordinary minutes. He does not pretend to know those individual lives. He holds the repaired watch with its face against his palm until the account is finished. When he turns it over, the second hand is still moving, doing exactly what he repaired it to do.",
    "place": "Regional evidence desk",
    "category": "verification reporting"
  },
  {
    "id": "H075089",
    "arcId": "horror-ocean-cortex",
    "stage": 1,
    "branch": null,
    "headline": "The chipped edge turned away",
    "body": "The marine biologist brings a chipped mug to the regional interview because she distrusts studio cups balanced near recording equipment. A marine observation is being discussed. She describes how much human language borrows from surfaces: an animal's face, the edge of a field, the outline of a familiar body. The account places the organism in the water without offering that kind of familiarity. She turns the mug so the chipped part faces away from her lip. It is a small, automatic correction in a conversation short of manageable edges.",
    "place": "Regional evidence desk",
    "category": "marine science"
  },
  {
    "id": "H075090",
    "arcId": "horror-ocean-cortex",
    "stage": 2,
    "branch": null,
    "headline": "Cortex, spoken slowly",
    "body": "A later neural observation comes from the same marine region. The programme introduces cortex as the recorded capability, then returns to an earlier lesson in which the biologist warns against giving unfamiliar anatomy a human face. She turns the chipped edge of her mug away from her lip before continuing. The old gesture is reassuringly specific; the new account is not reassuring. Together they leave the listener with a biological description and a human being trying to make descriptions useful, rather than a fictional voice assigned to the organism.",
    "place": "Regional evidence desk",
    "category": "marine science"
  },
  {
    "id": "H075091",
    "arcId": "horror-ocean-cortex",
    "stage": 3,
    "branch": "continued",
    "headline": "Listening with the headphones off",
    "body": "A subsequent feeding account comes from the region. The documentary places it beside the neural observation, then replays an earlier passage where the biologist discusses recognizing a function without finding a familiar animal to imagine. She moves her mug away from the microphone because she has been touching it each time she pauses. The regional sequence now contains observed capability and appetite without identifying one body as their shared source. In the older recording, she takes her headphones off to hear the ordinary room before trying the explanation again.",
    "place": "Regional evidence desk",
    "category": "marine science"
  },
  {
    "id": "H075092",
    "arcId": "horror-ocean-cortex",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Someone waits without knocking",
    "body": "A later nuclear detonation is recorded in the marine region. The documentary appends it to the observation sequence and returns to the biologist's earlier explanation of why a large event cannot answer every question about an organism. Her chipped mug remains on the table, damaged edge turned away. The narration supplies the newer detonation without claiming a confirmed end. In the recording she pauses before continuing, and somebody outside the booth waits without knocking. The old patience has acquired a different weight beneath the later date.",
    "place": "Regional evidence desk",
    "category": "marine science"
  },
  {
    "id": "H075093",
    "arcId": "horror-repeat-absence",
    "stage": 1,
    "branch": null,
    "headline": "A gap left in the rehearsal",
    "body": "The community choir conductor has stopped tapping a pencil against the chair while the regional disappearance account is read. Asked about absences, she describes the ordinary work of leaving a gap in a rehearsal without explaining it: someone is late, someone is working, someone has not said. The reported anomaly belongs to a different kind of uncertainty, and she does not pretend the examples settle it. Her pencil rolls down the sloping seat into her coat. She notices, but leaves it there while she listens to the end.",
    "place": "Regional evidence desk",
    "category": "community reporting"
  },
  {
    "id": "H075094",
    "arcId": "horror-repeat-absence",
    "stage": 2,
    "branch": null,
    "headline": "A rest that can be counted",
    "body": "Another dated anomaly report comes from the region. The conductor is asked whether repetition changes the way people listen. She says she can hear a missed entrance in music more keenly when she expects it, and warns that expectation can also make a listener hear the wrong thing. She demonstrates a phrase with a deliberate rest. The silence is brief, carefully measured, and easy to explain. After the demonstration she sits without speaking for longer than the rest lasted, and the interviewer does not count it for her.",
    "place": "Regional evidence desk",
    "category": "community reporting"
  },
  {
    "id": "H075095",
    "arcId": "horror-repeat-absence",
    "stage": 3,
    "branch": "continued",
    "headline": "The pencil put down before the account",
    "body": "A later discovery account places the organism in the region. The conductor listens with her pencil between both hands, turning it a little at a time. The sighting gives the regional record a presence beside the unresolved disappearances. She speaks about resisting the urge to supply a voice for something simply because a silence is uncomfortable. Then she asks the interviewer to read the discovery account again. This time she puts the pencil down before it begins, and listens without moving until the final sentence has ended.",
    "place": "Regional evidence desk",
    "category": "community reporting"
  },
  {
    "id": "H075096",
    "arcId": "horror-repeat-absence",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The note that does not follow",
    "body": "A later catastrophe report documents mass human loss in the region. The conductor does not retrospectively identify the earlier missing people as those lost; their individual fates remain unresolved. She is asked whether she can offer a closing piece for the programme. Instead of answering at once, she takes a breath as if preparing to give a choir its first note. No note follows. When she speaks, she asks for the account to be allowed its own silence before anything else begins, and the producer agrees.",
    "place": "Regional evidence desk",
    "category": "community reporting"
  }
];
