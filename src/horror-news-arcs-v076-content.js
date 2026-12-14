// Authored v0.76 investigations. Native receipts gate every installment.
export const HORROR_V076_NEWS_ARCS = [
  {
    "id": "horror-v076-bath-house",
    "title": "The locked washroom",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "anomaly"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076001",
      "H076002",
      "H076003",
      "H076004"
    ],
    "steps": [
      {
        "triggers": [
          "anomaly"
        ],
        "requiresEventSite": true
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
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true,
    "sceneAtOpeningSite": true
  },
  {
    "id": "horror-v076-net-mouth",
    "title": "The water below the landing",
    "kind": "causal",
    "theaterIds": [
      "ocn_n_atlantic",
      "ocn_s_atlantic",
      "ocn_n_pacific",
      "ocn_s_pacific",
      "ocn_indian",
      "ocn_southern"
    ],
    "startTriggers": [
      "marine"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076005",
      "H076006",
      "H076007",
      "H076008"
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
          "supply_disruption"
        ],
        "eventKinds": [
          "feeding-interdicted"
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
    "distinctReceipts": true,
    "archival": true
  },
  {
    "id": "horror-v076-bus-yard",
    "title": "Departure without a destination scene",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076009",
      "H076010",
      "H076011",
      "H076012"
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
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-orchard",
    "title": "The trees become provisions",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "feeding"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076013",
      "H076014",
      "H076015",
      "H076016"
    ],
    "steps": [
      {
        "triggers": [
          "feeding"
        ]
      },
      {
        "triggers": [
          "food-discovery"
        ],
        "eventKinds": [
          "food-vulnerability"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "food-deployment"
        ],
        "eventKinds": [
          "food-vulnerability"
        ],
        "link": "institution"
      },
      "disrupted": {
        "triggers": [
          "consumption"
        ],
        "eventKinds": [
          "people-processed"
        ]
      }
    },
    "distinctReceipts": true,
    "archival": true
  },
  {
    "id": "horror-v076-treatment-plant",
    "title": "Water under observation",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076017",
      "H076018",
      "H076019",
      "H076020"
    ],
    "steps": [
      {
        "triggers": [
          "discovery"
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
          "human-reinforce"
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
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-cattle-grid",
    "title": "The pasture is not a moat",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "feeding"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076021",
      "H076022",
      "H076023",
      "H076024"
    ],
    "steps": [
      {
        "triggers": [
          "feeding"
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
          "supply_disruption"
        ],
        "eventKinds": [
          "artery-interdicted"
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
    "distinctReceipts": true,
    "archival": true
  },
  {
    "id": "horror-v076-sewage-survey",
    "title": "A camera sent beneath the street",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "anomaly"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076025",
      "H076026",
      "H076027",
      "H076028"
    ],
    "steps": [
      {
        "triggers": [
          "anomaly"
        ],
        "requiresEventSite": true
      },
      {
        "triggers": [
          "anomaly"
        ],
        "link": "site"
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "hidden_exposed"
        ],
        "link": "site"
      },
      "disrupted": {
        "triggers": [
          "discovery"
        ],
        "link": "site"
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true,
    "sceneAtOpeningSite": true
  },
  {
    "id": "horror-v076-roof-watch",
    "title": "Looking down at a growing body",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "visible_growth"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076029",
      "H076030",
      "H076031",
      "H076032"
    ],
    "steps": [
      {
        "triggers": [
          "visible_growth"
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
          "retreat"
        ],
        "eventKinds": [
          "swarm-withdrawn"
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
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-arena-shelter",
    "title": "Beds inside the sports hall",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "displacement"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076033",
      "H076034",
      "H076035",
      "H076036"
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
          "defense"
        ],
        "eventKinds": [
          "human-reinforce"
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
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-custody-gate",
    "title": "A boundary that keeps people",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "captivity"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076037",
      "H076038",
      "H076039",
      "H076040"
    ],
    "steps": [
      {
        "triggers": [
          "captivity"
        ],
        "eventKinds": [
          "swarm-captured"
        ]
      },
      {
        "triggers": [
          "escape"
        ],
        "eventKinds": [
          "captives-escaped"
        ],
        "link": "operation"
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
          "consumption"
        ],
        "eventKinds": [
          "people-processed"
        ]
      }
    },
    "distinctReceipts": true,
    "archival": true
  },
  {
    "id": "horror-v076-ambulance-wash",
    "title": "The wash bay after the sighting",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076041",
      "H076042",
      "H076043",
      "H076044"
    ],
    "steps": [
      {
        "triggers": [
          "discovery"
        ]
      },
      {
        "triggers": [
          "consumption"
        ],
        "eventKinds": [
          "people-processed"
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
        ],
        "eventKinds": [
          "people-processed"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-rail-siding",
    "title": "A train held short of the front",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "defense"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076045",
      "H076046",
      "H076047",
      "H076048"
    ],
    "steps": [
      {
        "triggers": [
          "defense"
        ],
        "eventKinds": [
          "human-reinforce"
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
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-substation",
    "title": "Keeping the emergency lights meaningful",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "visible_growth"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076049",
      "H076050",
      "H076051",
      "H076052"
    ],
    "steps": [
      {
        "triggers": [
          "visible_growth"
        ]
      },
      {
        "triggers": [
          "supply_disruption"
        ],
        "eventKinds": [
          "artery-interdicted"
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
          "feeding"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-polar-boot",
    "title": "The boot room at the end of the route",
    "kind": "causal",
    "theaterIds": [
      "an_refuges"
    ],
    "startTriggers": [
      "discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076053",
      "H076054",
      "H076055",
      "H076056"
    ],
    "steps": [
      {
        "triggers": [
          "discovery"
        ]
      },
      {
        "triggers": [
          "displacement"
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
          "nuclear"
        ],
        "eventKinds": [
          "nuclear-detonation"
        ]
      }
    },
    "distinctReceipts": true,
    "archival": true
  },
  {
    "id": "horror-v076-funeral-flowers",
    "title": "Mourning without a recoverable body",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "consumption"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076057",
      "H076058",
      "H076059",
      "H076060"
    ],
    "steps": [
      {
        "triggers": [
          "consumption"
        ],
        "eventKinds": [
          "people-processed"
        ]
      },
      {
        "triggers": [
          "catastrophe"
        ],
        "eventKinds": [
          "people-processed"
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
          "evacuation"
        ],
        "eventKinds": [
          "human-evacuate"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-school-assembly",
    "title": "A drill with no safe side specified",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "anomaly"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076061",
      "H076062",
      "H076063",
      "H076064"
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
          "evacuation"
        ],
        "eventKinds": [
          "human-evacuate"
        ]
      },
      "disrupted": {
        "triggers": [
          "hidden_exposed"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-mine-lift",
    "title": "Depth offers no automatic refuge",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076065",
      "H076066",
      "H076067",
      "H076068"
    ],
    "steps": [
      {
        "triggers": [
          "discovery"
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
          "food-report"
        ],
        "eventKinds": [
          "food-vulnerability"
        ]
      },
      "disrupted": {
        "triggers": [
          "consumption"
        ],
        "eventKinds": [
          "people-processed"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-beach-flags",
    "title": "The shoreline cannot warn for itself",
    "kind": "causal",
    "theaterIds": [
      "ocn_n_atlantic",
      "ocn_s_atlantic",
      "ocn_n_pacific",
      "ocn_s_pacific",
      "ocn_indian",
      "ocn_southern"
    ],
    "startTriggers": [
      "marine"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076069",
      "H076070",
      "H076071",
      "H076072"
    ],
    "steps": [
      {
        "triggers": [
          "marine"
        ]
      },
      {
        "triggers": [
          "marine"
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
          "nuclear"
        ],
        "eventKinds": [
          "nuclear-detonation"
        ]
      }
    },
    "distinctReceipts": true,
    "archival": true
  },
  {
    "id": "horror-v076-natural-history",
    "title": "A specimen cabinet too small for the subject",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "visible_growth"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076073",
      "H076074",
      "H076075",
      "H076076"
    ],
    "steps": [
      {
        "triggers": [
          "visible_growth"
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
          "food-discovery"
        ],
        "eventKinds": [
          "food-vulnerability"
        ]
      },
      "disrupted": {
        "triggers": [
          "feeding"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-flash-curtain",
    "title": "What people prepare before the flash",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076077",
      "H076078",
      "H076079",
      "H076080"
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
          "visible_growth"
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
    "distinctReceipts": true,
    "archival": true
  },
  {
    "id": "horror-v076-sterile-tray",
    "title": "Tools for a body that cannot be treated",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "consumption"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076081",
      "H076082",
      "H076083",
      "H076084"
    ],
    "steps": [
      {
        "triggers": [
          "consumption"
        ],
        "eventKinds": [
          "people-processed"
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
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-radio-amateur",
    "title": "A voice reaching beyond its instructions",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076085",
      "H076086",
      "H076087",
      "H076088"
    ],
    "steps": [
      {
        "triggers": [
          "discovery"
        ]
      },
      {
        "triggers": [
          "food-report"
        ],
        "eventKinds": [
          "food-vulnerability"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "food-deployment"
        ],
        "eventKinds": [
          "food-vulnerability"
        ],
        "link": "institution"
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
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-road-cutter",
    "title": "The proposed line across the road",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "visible_growth"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076089",
      "H076090",
      "H076091",
      "H076092"
    ],
    "steps": [
      {
        "triggers": [
          "visible_growth"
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
          "supply_disruption"
        ],
        "eventKinds": [
          "feeding-interdicted"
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
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-fire-tower",
    "title": "Smoke is the familiar explanation",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "feeding"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076093",
      "H076094",
      "H076095",
      "H076096"
    ],
    "steps": [
      {
        "triggers": [
          "feeding"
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
    "distinctReceipts": true,
    "archival": true
  },
  {
    "id": "horror-v076-seed-bank",
    "title": "Food held for a season that may not come",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076097",
      "H076098",
      "H076099",
      "H076100"
    ],
    "steps": [
      {
        "triggers": [
          "discovery"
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
          "food-discovery"
        ],
        "eventKinds": [
          "food-vulnerability"
        ]
      },
      "disrupted": {
        "triggers": [
          "consumption"
        ],
        "eventKinds": [
          "people-processed"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-housing-cellar",
    "title": "The room beneath the occupied building",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "hidden_exposed"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076101",
      "H076102",
      "H076103",
      "H076104"
    ],
    "steps": [
      {
        "triggers": [
          "hidden_exposed"
        ],
        "requiresEventSite": true
      },
      {
        "triggers": [
          "visible_growth"
        ],
        "link": "site"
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
          "consumption"
        ],
        "link": "site",
        "eventKinds": [
          "people-processed"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true,
    "sceneAtOpeningSite": true
  },
  {
    "id": "horror-v076-terminal-sleep",
    "title": "Waiting between an arrival and the next warning",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "displacement"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076105",
      "H076106",
      "H076107",
      "H076108"
    ],
    "steps": [
      {
        "triggers": [
          "displacement"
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
          "hidden_exposed"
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
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-listening-post",
    "title": "Trying not to hear an intention",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "neural"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076109",
      "H076110",
      "H076111",
      "H076112"
    ],
    "steps": [
      {
        "triggers": [
          "neural"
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
          "supply_disruption"
        ],
        "eventKinds": [
          "artery-interdicted"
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
    "distinctReceipts": true,
    "archival": true
  },
  {
    "id": "horror-v076-reservoir-walk",
    "title": "The path around the water",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "visible_growth"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076113",
      "H076114",
      "H076115",
      "H076116"
    ],
    "steps": [
      {
        "triggers": [
          "visible_growth"
        ],
        "requiresEventSite": true
      },
      {
        "triggers": [
          "feeding"
        ],
        "link": "site"
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "food-deployment"
        ],
        "eventKinds": [
          "food-vulnerability"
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
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true,
    "sceneAtOpeningSite": true
  },
  {
    "id": "horror-v076-quarry-face",
    "title": "Stone beside something that is alive",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "territorial_loss"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076117",
      "H076118",
      "H076119",
      "H076120"
    ],
    "steps": [
      {
        "triggers": [
          "territorial_loss"
        ],
        "eventKinds": [
          "swarm-won"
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
          "retreat"
        ],
        "eventKinds": [
          "swarm-withdrawn"
        ]
      },
      "disrupted": {
        "triggers": [
          "consumption"
        ],
        "eventKinds": [
          "people-processed"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-laundry-line",
    "title": "Clothes waiting outside captivity",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "captivity"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076121",
      "H076122",
      "H076123",
      "H076124"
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
        ],
        "eventKinds": [
          "people-processed"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-open-shelter",
    "title": "A door prepared after escape",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "escape"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076125",
      "H076126",
      "H076127",
      "H076128"
    ],
    "steps": [
      {
        "triggers": [
          "escape"
        ],
        "eventKinds": [
          "captives-escaped"
        ]
      },
      {
        "triggers": [
          "displacement"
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
          "territorial_loss"
        ],
        "eventKinds": [
          "swarm-won"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-crematorium",
    "title": "What cannot be returned as remains",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "consumption"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076129",
      "H076130",
      "H076131",
      "H076132"
    ],
    "steps": [
      {
        "triggers": [
          "consumption"
        ],
        "eventKinds": [
          "people-processed"
        ]
      },
      {
        "triggers": [
          "food-discovery"
        ],
        "eventKinds": [
          "food-vulnerability"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "food-report"
        ],
        "eventKinds": [
          "food-vulnerability"
        ],
        "link": "food-source"
      },
      "disrupted": {
        "triggers": [
          "catastrophe"
        ],
        "eventKinds": [
          "people-processed"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-flour-silo",
    "title": "An appetite with an observed limitation",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "food-discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076133",
      "H076134",
      "H076135",
      "H076136"
    ],
    "steps": [
      {
        "triggers": [
          "food-discovery"
        ],
        "eventKinds": [
          "food-vulnerability"
        ]
      },
      {
        "triggers": [
          "food-report"
        ],
        "eventKinds": [
          "food-vulnerability"
        ],
        "link": "food-source"
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "food-deployment"
        ],
        "eventKinds": [
          "food-vulnerability"
        ],
        "link": "institution"
      },
      "disrupted": {
        "triggers": [
          "feeding"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-quartermaster",
    "title": "Stores that cannot be spent twice",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "defense"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076137",
      "H076138",
      "H076139",
      "H076140"
    ],
    "steps": [
      {
        "triggers": [
          "defense"
        ],
        "eventKinds": [
          "human-reinforce"
        ]
      },
      {
        "triggers": [
          "supply_disruption"
        ],
        "eventKinds": [
          "artery-interdicted"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "retreat"
        ],
        "eventKinds": [
          "human-retreat"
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
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-border-bell",
    "title": "A warning that needs a human listener",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076141",
      "H076142",
      "H076143",
      "H076144"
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
          "captivity"
        ],
        "eventKinds": [
          "swarm-captured"
        ]
      },
      "disrupted": {
        "triggers": [
          "retreat"
        ],
        "eventKinds": [
          "swarm-withdrawn"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-shell-work",
    "title": "Protection growing on the wrong body",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "visible_growth"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076145",
      "H076146",
      "H076147",
      "H076148"
    ],
    "steps": [
      {
        "triggers": [
          "visible_growth"
        ],
        "capability": "shell"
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
          "nuclear"
        ],
        "eventKinds": [
          "nuclear-detonation"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-conduit-canal",
    "title": "A supply line made from the supplied body",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "visible_growth"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076149",
      "H076150",
      "H076151",
      "H076152"
    ],
    "steps": [
      {
        "triggers": [
          "visible_growth"
        ],
        "capability": "conduit"
      },
      {
        "triggers": [
          "supply_disruption"
        ],
        "eventKinds": [
          "artery-interdicted"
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
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-mobile-brood",
    "title": "The factory that does not stay behind",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "visible_growth"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076153",
      "H076154",
      "H076155",
      "H076156"
    ],
    "steps": [
      {
        "triggers": [
          "visible_growth"
        ],
        "capability": "mobile_nursery"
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
          "retreat"
        ],
        "eventKinds": [
          "swarm-withdrawn"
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
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-collector-rake",
    "title": "Daylight gathered by living membranes",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "visible_growth"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076157",
      "H076158",
      "H076159",
      "H076160"
    ],
    "steps": [
      {
        "triggers": [
          "visible_growth"
        ],
        "capability": "collector"
      },
      {
        "triggers": [
          "food-discovery"
        ],
        "eventKinds": [
          "food-vulnerability"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "food-deployment"
        ],
        "eventKinds": [
          "food-vulnerability"
        ],
        "link": "institution"
      },
      "disrupted": {
        "triggers": [
          "consumption"
        ],
        "eventKinds": [
          "people-processed"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true,
    "category": "energy anatomy investigation"
  },
  {
    "id": "horror-v076-feeder-kitchen",
    "title": "The mouth that is also a worksite",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "visible_growth"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076161",
      "H076162",
      "H076163",
      "H076164"
    ],
    "steps": [
      {
        "triggers": [
          "visible_growth"
        ],
        "capability": "feeder"
      },
      {
        "triggers": [
          "food-report"
        ],
        "eventKinds": [
          "food-vulnerability"
        ]
      }
    ],
    "resolutions": {
      "continued": {
        "triggers": [
          "food-deployment"
        ],
        "eventKinds": [
          "food-vulnerability"
        ],
        "link": "institution"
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
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-furnace-glow",
    "title": "A process that belongs to something alive",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "visible_growth"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076165",
      "H076166",
      "H076167",
      "H076168"
    ],
    "steps": [
      {
        "triggers": [
          "visible_growth"
        ],
        "capability": "furnace"
      },
      {
        "triggers": [
          "consumption"
        ],
        "eventKinds": [
          "people-processed"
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
        ],
        "eventKinds": [
          "people-processed"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-supply-boat",
    "title": "The tide does not carry a safe-conduct",
    "kind": "causal",
    "theaterIds": [
      "ocn_n_atlantic",
      "ocn_s_atlantic",
      "ocn_n_pacific",
      "ocn_s_pacific",
      "ocn_indian",
      "ocn_southern"
    ],
    "startTriggers": [
      "marine"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076169",
      "H076170",
      "H076171",
      "H076172"
    ],
    "steps": [
      {
        "triggers": [
          "marine"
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
          "marine"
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
    "distinctReceipts": true,
    "archival": true
  },
  {
    "id": "horror-v076-airfield-steps",
    "title": "The stairs waiting beside the aircraft",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "discovery"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076173",
      "H076174",
      "H076175",
      "H076176"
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
          "retreat"
        ],
        "eventKinds": [
          "human-retreat"
        ]
      },
      "disrupted": {
        "triggers": [
          "defense"
        ],
        "eventKinds": [
          "human-reinforce"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-market-awning",
    "title": "A market beneath borrowed shade",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "territorial_loss"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076177",
      "H076178",
      "H076179",
      "H076180"
    ],
    "steps": [
      {
        "triggers": [
          "territorial_loss"
        ],
        "eventKinds": [
          "swarm-won"
        ]
      },
      {
        "triggers": [
          "consumption"
        ],
        "eventKinds": [
          "people-processed"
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
          "displacement"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-isolation-ward",
    "title": "A boundary built around the wrong certainty",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "hidden_exposed"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076181",
      "H076182",
      "H076183",
      "H076184"
    ],
    "steps": [
      {
        "triggers": [
          "hidden_exposed"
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
          "food-discovery"
        ],
        "eventKinds": [
          "food-vulnerability"
        ]
      },
      "disrupted": {
        "triggers": [
          "consumption"
        ],
        "eventKinds": [
          "people-processed"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-night-bakery",
    "title": "The overnight work that still has to finish",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "consumption"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076185",
      "H076186",
      "H076187",
      "H076188"
    ],
    "steps": [
      {
        "triggers": [
          "consumption"
        ],
        "eventKinds": [
          "people-processed"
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
          "swarm-defeated"
        ]
      },
      "disrupted": {
        "triggers": [
          "catastrophe"
        ],
        "eventKinds": [
          "people-processed"
        ]
      }
    },
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  },
  {
    "id": "horror-v076-last-footbridge",
    "title": "A crossing measured in human steps",
    "kind": "causal",
    "theaterIds": [
      "an_refuges",
      "eu_atlantic",
      "eu_central",
      "eu_eastern",
      "af_north",
      "af_west",
      "af_central",
      "af_east_south",
      "as_west",
      "as_south",
      "as_china",
      "as_northeast",
      "as_southeast",
      "as_north",
      "na_northern",
      "na_us",
      "na_mexico",
      "sa_amazon",
      "sa_andes",
      "sa_southern",
      "oc_australia",
      "oc_pacific"
    ],
    "startTriggers": [
      "feeding"
    ],
    "delaySeconds": 120,
    "articleIds": [
      "H076189",
      "H076190",
      "H076191",
      "H076192"
    ],
    "steps": [
      {
        "triggers": [
          "feeding"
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
          "supply_disruption"
        ],
        "eventKinds": [
          "feeding-interdicted"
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
    "distinctReceipts": true,
    "requiresOpeningReporter": true,
    "requiresInhabitedOrigin": true
  }
];
export const HORROR_V076_NEWS_ARC_ARTICLES = [
  {
    "id": "H076001",
    "arcId": "horror-v076-bath-house",
    "stage": 1,
    "branch": null,
    "headline": "Someone still turns the tap",
    "body": "At the communal washhouse, the attendant leaves a row of numbered hooks empty after the reported disappearances. Relatives come to examine the clothes that have not been collected. One woman recognizes a repaired cuff and refuses to take it home without its owner. There is water ticking into a basin behind the closed changing room, although the attendant says the taps were checked before the search. The sound is ordinary enough to become unbearable. Search volunteers want the door opened again. The local response team wants nobody alone inside. Neither instruction tells the waiting families where the missing people went.",
    "place": "Affected community",
    "category": "community investigation"
  },
  {
    "id": "H076002",
    "arcId": "horror-v076-bath-house",
    "stage": 2,
    "branch": null,
    "headline": "The changing room is sealed from outside",
    "body": "Isolation of a hidden body at the same community changes the washhouse argument. The response team now treats concealment as a material danger, rather than a rumor spreading among the relatives. Workers stretch a barrier across the approach. The attendant insists that the uncollected clothes stay visible through the window; she will not let an isolation notice become a quiet disposal order. A search volunteer has brought a domestic drain camera and is told to put it away. Nobody can promise that what the instrument would enter is still only plumbing. The missing people have not been identified among the body's contents.",
    "place": "Affected community",
    "category": "community investigation"
  },
  {
    "id": "H076003",
    "arcId": "horror-v076-bath-house",
    "stage": 3,
    "branch": "continued",
    "headline": "A shape beyond the frosted glass",
    "body": "Outside the washhouse, the attendant sets a bench where relatives can wait without crossing the barrier. A later witnessed discovery at the same locality gives the cordon a visible subject. Someone asks whether the exposed thing can be questioned. The responder answering begins with the word animal, then stops. What they have is a sighting, not an account of the disappearances. Through the frosted window the numbered hooks remain in their neat row. Their owners are still separate missing-person cases. The attendant has taken down the opening hours, but leaves the notice asking customers to check their pockets before washing.",
    "place": "Affected community",
    "category": "community investigation"
  },
  {
    "id": "H076004",
    "arcId": "horror-v076-bath-house",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Feeding begins where the search was waiting",
    "body": "The attendant folds the clean towels into a sack, then stops beside the hooks because there is no agreed place to take the abandoned clothes. A later ecological feeding observation at the same locality ends the argument about sending volunteers back inside the cordon. Responders tell the relatives that the search area now contains an active feeding threat. A man asks whether the organism has been feeding for as long as the tap has been running. No witness can date it that far back. The new observation establishes present feeding; it does not turn the earlier sound into evidence, or settle the missing people's fate.",
    "place": "Affected community",
    "category": "community investigation"
  },
  {
    "id": "H076005",
    "arcId": "horror-v076-net-mouth",
    "stage": 1,
    "branch": null,
    "headline": "The net that nobody wants lifted",
    "body": "In footage recorded beside a working landing, a net maker demonstrates why a snagged net should be cut loose before it takes a person with it. Her knife has a blunt point so that it cannot puncture the inflatable boat. The marine sighting gives this familiar lesson an unfamiliar audience: harbor workers who usually argue about weather stand silent around her. She does not know whether the observed organism could follow a rope toward the boat. The possibility is enough for someone to ask that question twice. The demonstration ends with the net still in the water and the knife laid carefully on the quay.",
    "place": "Marine reporting region",
    "category": "maritime investigation"
  },
  {
    "id": "H076006",
    "arcId": "horror-v076-net-mouth",
    "stage": 2,
    "branch": null,
    "headline": "The fishing ground enters the feeding record",
    "body": "In the old footage, the net maker's hands keep separating the wet mesh, finding the path of one cord through another. A later regional feeding observation changes how maritime crews describe the water they work above. The earlier net-cutting demonstration is circulated as a warning about attachment, not as proof that a particular net carried the organism. The new account concerns a creature using the marine environment as food. It supplies no safe working distance. Fishing representatives request patrol protection, while port authorities ask whether protection can cover anything below the hull. Neither group can make the surface into a dependable boundary.",
    "place": "Marine reporting region",
    "category": "maritime investigation"
  },
  {
    "id": "H076007",
    "arcId": "horror-v076-net-mouth",
    "stage": 3,
    "branch": "continued",
    "headline": "A feeding edge is struck below the sea lanes",
    "body": "A supplied patrol has now interdicted an exposed feeding frontier in the region. That is a real interruption, not a forecast that the water is safe. Maritime coordinators begin debating what observations would be needed before ordinary work could resume nearby. The earlier net maker's lesson remains in their safety material, its calm explanation now competing with calls to exploit the opening. In the recording she says to cut a rope while it is still possible to let go. The patrol result does not establish the condition of her landing, her boat, or the unseen water beneath any route proposed for reopening.",
    "place": "Marine reporting region",
    "category": "maritime investigation"
  },
  {
    "id": "H076008",
    "arcId": "horror-v076-net-mouth",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The flash does not give the water a floor",
    "body": "The earlier landing footage survives in the account: wet rope, a knife, a practical lesson about letting something expensive sink. It looks almost gentle beside the detonation notice. A later nuclear detonation is recorded in the marine region. Shipping authorities now have an event to mark on their charts far more dramatic than the first sighting, but no basis for declaring all submerged tissue gone. The net maker's whereabouts are not supplied by either record. Maritime coordinators face a narrower question than victory: what can they actually observe before sending a vessel back over a place where the threat was never confined to the surface?",
    "place": "Marine reporting region",
    "category": "maritime investigation"
  },
  {
    "id": "H076009",
    "arcId": "horror-v076-bus-yard",
    "stage": 1,
    "branch": null,
    "headline": "The bus driver asks which road still counts",
    "body": "The bus driver's test breath comes through every speaker in the yard. Families turn toward the sound, thinking it is an announcement. He switches the microphone off. A witnessed discovery has brought transport workers together to discuss routes, and nobody has supplied one the dispatcher will sign off. The mechanic removes the old destination board from a coach; a list of towns is easily mistaken for a list of places the coach can reach. Beside the queue are bags chosen for an ordinary emergency, with medicine and bedding near the top. The driver puts the microphone back in its clip. He wants the next sound from it to be something people can use.",
    "place": "Threatened regional transport yard",
    "category": "evacuation investigation"
  },
  {
    "id": "H076010",
    "arcId": "horror-v076-bus-yard",
    "stage": 2,
    "branch": null,
    "headline": "An evacuation movement leaves the threatened region",
    "body": "The first argument after the evacuation departure is reported concerns a coach with defective brakes. Its fault is marked in chalk beside the door. A father rubs at the mark with his sleeve, and the mechanic stops him. The movement described in the report is leaving the region through its own organized route; it is not permission to board any vehicle that looks capable of escape. Drivers keep their keys ready while the dispatcher seeks transport instructions. A child reads the old destination board propped against a seat and asks which place is furthest away. The adults disagree before anyone has said whether the bus will go to any of them.",
    "place": "Threatened regional transport yard",
    "category": "evacuation investigation"
  },
  {
    "id": "H076011",
    "arcId": "horror-v076-bus-yard",
    "stage": 3,
    "branch": "continued",
    "headline": "The attack is defeated; the queue does not dissolve",
    "body": "The cheers reach the drivers before the details do. An attacking force has been defeated in the region, and people in the queue begin discussing a return home. The dispatcher asks them to wait for a route assessment. Outside the yard, yesterday's road information may still lead somewhere nobody can safely go. The driver slides the destination board under his seat and goes back to checking the passenger door. A woman repacks her bedding, more tightly this time, as though the victory has given her permission to improve an arrangement she made in panic. The bus remains ready for an instruction. The reported success has brought choices back without making those choices easy.",
    "place": "Threatened regional transport yard",
    "category": "evacuation investigation"
  },
  {
    "id": "H076012",
    "arcId": "horror-v076-bus-yard",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The departure region loses ground",
    "body": "The mechanic has just renewed the chalk warning when the yard hears that the swarm has secured territory in the region. Someone asks again whether the defective coach could be used for a short distance. He makes them say what short means, and the answer keeps changing. The dispatcher seeks revised routes while drivers check the vehicles that can actually move. No arrival information has followed the earlier evacuation departure. A man takes a cooking pot out of his bag and leaves it by the fence to make the load lighter. After a moment he returns for it. Choosing what to abandon is easier in principle than with the object in your hands.",
    "place": "Threatened regional transport yard",
    "category": "evacuation investigation"
  },
  {
    "id": "H076013",
    "arcId": "horror-v076-orchard",
    "stage": 1,
    "branch": null,
    "headline": "Fruit hangs above the feeding ground",
    "body": "The orchard association's training film begins with a ladder leaning against a tree and an instructor explaining where a person's weight belongs. A regional feeding observation has brought the film back into circulation for a different reason: it shows how much living material stands between the lanes. Growers are being asked to think of that material as provisions for something approaching. The instructor had been discussing bruised fruit, not survival. Behind her, a child carries an empty picking bag almost as large as his body. Those images predate the present warning. They explain the land's ordinary use, not the fate of the people who worked it.",
    "place": "Agricultural reporting region",
    "category": "ecological investigation"
  },
  {
    "id": "H076014",
    "arcId": "horror-v076-orchard",
    "stage": 2,
    "branch": null,
    "headline": "The appetite has a difficulty",
    "body": "New witnessed digestion evidence establishes a food vulnerability in this theater. Agricultural representatives want to know whether that difficulty can be used without destroying the sources that still feed people. The orchard film gives their dispute a physical setting: trees close enough for branches to touch, irrigation hoses crossing the ground, ladders that need firm footing. None of it is empty terrain. Technical staff distinguish a repeatable digestive inefficiency from a poison that kills the creature. The earlier instructor's patient directions about bruising now sit beside a proposal to make food less useful to an enemy. The proposal has not yet become a deployment.",
    "place": "Agricultural reporting region",
    "category": "ecological investigation"
  },
  {
    "id": "H076015",
    "arcId": "horror-v076-orchard",
    "stage": 3,
    "branch": "continued",
    "headline": "A food-denial team completes its work",
    "body": "The institution that established the vulnerability has completed a later deployment in this region. Its supplies have been spent on a real operation; its eventual effect still depends on what the organism consumes and how it compensates. Growers argue over access to affected land and what the next operation would require. In the earlier orchard film, the instructor rests her ladder against a branch that is visibly bending and immediately moves it. The correction is small and practical. The new operation offers no equivalent simple assurance about where the weight of the campaign will fall. The footage does not establish that this particular orchard was treated.",
    "place": "Agricultural reporting region",
    "category": "ecological investigation"
  },
  {
    "id": "H076016",
    "arcId": "horror-v076-orchard",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Human consumption follows the ecological warning",
    "body": "The agricultural associations suspend their promotional screening and use the room for emergency briefings instead. A later witnessed consumption record adds human loss to the theater's sequence of feeding and digestive research. It does not identify the people in the orchard film or establish that an undeployed countermeasure could have saved them. Their argument about food has become harder to keep separate from their argument about people. In the old film, the instructor turns a piece of fruit in her hand to show a bruise that the camera can barely see. The new record is not made smaller by being less easy to picture.",
    "place": "Agricultural reporting region",
    "category": "ecological investigation"
  },
  {
    "id": "H076017",
    "arcId": "horror-v076-treatment-plant",
    "stage": 1,
    "branch": null,
    "headline": "The treatment operator keeps a clear glass",
    "body": "At a water-treatment training session, operator Sera holds a glass against a lamp and explains why appearance cannot certify drinking water. The regional organism sighting has turned the demonstration into an emergency question. People keep asking whether boiling is enough. She says the ordinary guidance was written for known hazards, and asks them not to invent a new guarantee from it. The response authority has not established contamination of this supply. Outside the works, a delivery driver waits with a hose coupling in his hands, listening. Everyone wants an instruction that can be followed at a kitchen sink. For now, the sighting cannot provide one.",
    "place": "Regional treatment works",
    "category": "public utility investigation"
  },
  {
    "id": "H076018",
    "arcId": "horror-v076-treatment-plant",
    "stage": 2,
    "branch": null,
    "headline": "Visible growth turns the utility into a defended place",
    "body": "Sera walks trainees through the hand-operated fittings used when powered controls fail. Their gloves squeak on the metal wheels. A later observation of visible anatomy in the region changes the treatment workers' concern from what might be in water to whether the works can remain accessible. Nobody opens an unneeded valve for the demonstration. The regional growth observation does not show the organism inside this plant, and no test here establishes infection. Still, response officials must consider the utility as a place people will need to reach under threat. A trainee asks which gate is the evacuation gate. There was only one kind before.",
    "place": "Regional treatment works",
    "category": "public utility investigation"
  },
  {
    "id": "H076019",
    "arcId": "horror-v076-treatment-plant",
    "stage": 3,
    "branch": "continued",
    "headline": "Reinforcements are committed to the threatened theater",
    "body": "The military has recorded a later reinforcement movement for the region. Utility workers can now ask an actual responding command about protection rather than circulate an unanswered request. Sera takes the trainees to the entrance and shows where a vehicle would obstruct the service access if parked carelessly. The reinforcement is not a victory, nor a guarantee that the treatment plant will remain operational. The workers continue their shutdown drill. One trainee leaves the clear glass beneath the demonstration lamp and returns to collect it after the others have moved on. Even the ordinary equipment seems suddenly difficult to leave behind without an explanation.",
    "place": "Regional treatment works",
    "category": "public utility investigation"
  },
  {
    "id": "H076020",
    "arcId": "horror-v076-treatment-plant",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Retreat enters the water workers’ briefing",
    "body": "Sera makes each trainee explain the shutdown sequence aloud. A later human retreat is recorded in the region. At the treatment works, the handwheel demonstration becomes a discussion about what can be left unattended and what must never be mistaken for a functioning supply. The record does not say that the plant has fallen or that its water has changed. It says that the military position around the theater is moving back. A worker asks whether there will be transport for the night shift. Nobody answers by pointing to the clear glass. Looking ordinary has stopped being a useful test for more than water.",
    "place": "Regional treatment works",
    "category": "public utility investigation"
  },
  {
    "id": "H076021",
    "arcId": "horror-v076-cattle-grid",
    "stage": 1,
    "branch": null,
    "headline": "A stock fence is offered as a defense",
    "body": "The first regional feeding account reaches a livestock market while handlers are repairing a bent gate. Farmers begin comparing fences as if the organism were an unusually determined animal. A fence contractor interrupts to ask what, precisely, a fence is supposed to stop. Someone suggests electricity. Someone else asks where the current would return. The gate repair continues because ordinary livestock still have to be kept off the road. In the market's earlier safety video, a handler demonstrates a cattle grid with a boot held above its gaps. Nothing in that demonstration addresses tissue that can spread across the land it is eating.",
    "place": "Pastoral reporting region",
    "category": "rural investigation"
  },
  {
    "id": "H076022",
    "arcId": "horror-v076-cattle-grid",
    "stage": 2,
    "branch": null,
    "headline": "The thing beyond the fence has no familiar height",
    "body": "A newer growth observation gives regional planners a physical subject for their arguments about barriers. It does not supply the behavior of a herd, a predator, or anything that respects an opening because the opening is narrow. The market's old cattle-grid demonstration is replayed during a farming association briefing. The handler's boot remains suspended over the metal bars while attendees debate what an approaching body could use for support. Engineers ask for observations instead of guesses. Farmers ask what to do during the time those observations take. The earlier recording shows a barrier that works because its makers already understand the animal on the other side.",
    "place": "Pastoral reporting region",
    "category": "rural investigation"
  },
  {
    "id": "H076023",
    "arcId": "horror-v076-cattle-grid",
    "stage": 3,
    "branch": "continued",
    "headline": "A supply artery is cut, and the fence argument changes",
    "body": "In the old market video, the handler finally steps back from the cattle grid. A later interdiction has damaged a swarm supply artery in the region. Response planners now have a concrete interruption to exploit rather than a proposed barrier based on livestock behavior. Agricultural representatives ask whether the opening can support protective work around food-producing land. The recorded strike does not establish permanent starvation, and the response command declines to treat every farm boundary as a front line. The demonstration ends cleanly because the problem was bounded. The new operation leaves a question that no fence contractor can price: how long does a living interruption last?",
    "place": "Pastoral reporting region",
    "category": "rural investigation"
  },
  {
    "id": "H076024",
    "arcId": "horror-v076-cattle-grid",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Pasture becomes contested ground after a swarm victory",
    "body": "The agricultural briefing no longer begins with proposed fences. It begins with access, departure, and the distinction between an abandoned field and land that can safely be entered again. A later observed victory has secured territory for the swarm in this theater. The market video remains an earlier record; it supplies no current count of animals, workers, or intact gates. Its ordinary confidence is what makes it hard to watch. The handler knew where his boot could go. Regional planners now know that ground has changed hands, but cannot convert that territorial result into an invented account of every farm within it.",
    "place": "Pastoral reporting region",
    "category": "rural investigation"
  },
  {
    "id": "H076025",
    "arcId": "horror-v076-sewage-survey",
    "stage": 1,
    "branch": null,
    "headline": "Searchers stop at the inspection cover",
    "body": "A municipal sewer crew is asked to help search near the locality of a reported disappearance. Technician Ivo brings a camera on a flexible cable, then waits beside the unopened inspection cover while responders settle who may enter the work area. A relative keeps pointing to a shortcut used on the walk home. The camera can inspect a pipe; it cannot reconstruct a person's last journey. Someone has chalked an arrow toward the drain, and Ivo rubs it out before anyone photographs it as an official mark. The search still has a missing person, a place, and too many stories trying to connect them.",
    "place": "Affected settlement",
    "category": "concealment investigation"
  },
  {
    "id": "H076026",
    "arcId": "horror-v076-sewage-survey",
    "stage": 2,
    "branch": null,
    "headline": "Another disappearance report returns the crew to the question",
    "body": "A distinct, later anomaly account concerns the same locality. The sewer crew's original caution is now interpreted by waiting relatives as either wisdom or a terrible delay. Ivo refuses to promise that a camera search will answer the new report. He lays the cable in a broad loop so people will not trip over it while arguing. The municipality asks residents to stop opening covers themselves. A shopkeeper says the street sounds hollow at night. That claim is not established by the disappearance records. The second report is enough to require renewed attention without pretending that every new fear is an additional observation.",
    "place": "Affected settlement",
    "category": "concealment investigation"
  },
  {
    "id": "H076027",
    "arcId": "horror-v076-sewage-survey",
    "stage": 3,
    "branch": "continued",
    "headline": "An isolated hidden body changes the purpose of the cordon",
    "body": "Later isolation of a hidden body at this locality gives the responders something more definite than another search theory. The sewer crew is kept outside the restricted area while command decides what infrastructure can be inspected safely. Ivo reels the unused camera cable back into its case. The movement draws complaints from relatives who think the search is being abandoned. He explains that finding a concealed body of the organism has changed the hazard, not resolved the people on the missing list. The chalk arrow remains rubbed into a pale smear beside the cover. It is the only mark there that the crew can personally account for.",
    "place": "Affected settlement",
    "category": "concealment investigation"
  },
  {
    "id": "H076028",
    "arcId": "horror-v076-sewage-survey",
    "stage": 3,
    "branch": "disrupted",
    "headline": "A witnessed discovery replaces a rumor, but not the search",
    "body": "Ivo checks the camera's seal with his thumb, the small habitual gesture of someone who knows what a tool can withstand. A later witnessed discovery at the same locality establishes the organism's presence. It does not establish that the sewer carried it, or identify the fate of either disappearance case. Responders remove the public from the inspection cover so that access can be controlled without an audience leaning over the work. A relative asks him to leave it ready. He does. The device lies between them in its case, capable of showing a narrow length of darkness and incapable of promising what that darkness means.",
    "place": "Affected settlement",
    "category": "concealment investigation"
  },
  {
    "id": "H076029",
    "arcId": "horror-v076-roof-watch",
    "stage": 1,
    "branch": null,
    "headline": "The surveyor cannot choose a leading edge",
    "body": "Surveyor Nami volunteers a roof position after a visible-growth observation in the region. Her equipment was built to locate fixed points on ground that does not change its relationship to the instrument. The response team wants a boundary. She asks whether they mean the nearest tissue, the highest structure, or the part moving into the route. Those are different measurements, and the regional sighting does not settle them. On the roof, somebody has hung a child's wind spinner from an old aerial. Its bright vanes turn with every gust while the adults argue about a body that gives them no obvious front to face.",
    "place": "Regional lookout position",
    "category": "anatomy investigation"
  },
  {
    "id": "H076030",
    "arcId": "horror-v076-roof-watch",
    "stage": 2,
    "branch": null,
    "headline": "The structure includes a neural capability",
    "body": "A volunteer suggests covering the optical instruments so the organism cannot see them looking. A later neural observation complicates the lookout team's attempt to describe the regional body as terrain. Nami asks the briefing officer to stop using the word nest unless someone has actually observed nesting behavior. The confirmed capability is neural; intentions, memories, and recognition remain outside the evidence. Nobody knows whether that suggestion means anything. They cover the lenses against dust instead. Below the roof, the ordinary streets still present doors and corners that a person can understand. Above them, the wind spinner keeps turning without choosing where its face should be.",
    "place": "Regional lookout position",
    "category": "anatomy investigation"
  },
  {
    "id": "H076031",
    "arcId": "horror-v076-roof-watch",
    "stage": 3,
    "branch": "continued",
    "headline": "An assault withdraws without solving the lookout’s question",
    "body": "One volunteer asks whether the withdrawal means the neural structure learned something. A later swarm withdrawal is recorded in the region. The lookout team can distinguish disengagement from a victory that destroys the attacking body, and Nami insists the briefing keep that distinction. The roof position does not become an invitation for spectators. Responders still need current observations before changing their advice. There is no account for an intention. Nami caps the instrument and begins checking its mounting bolts. The wind spinner rattles against the aerial above her. For a moment it is the only moving object here whose cause nobody feels obliged to debate.",
    "place": "Regional lookout position",
    "category": "anatomy investigation"
  },
  {
    "id": "H076032",
    "arcId": "horror-v076-roof-watch",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The body takes ground beneath the observation problem",
    "body": "Nami removes the instrument from its tripod for transport while another volunteer searches for the correct case. A later swarm victory has secured territory in the theater. The regional observation team must now treat access to lookout positions as a live operational question, not a matter of selecting the clearest view. Nobody claims that the neural capability predicted the defenders' choices. The known result is occupied ground. The little wind spinner is too high to reach without a ladder, and someone asks whether to leave it. Their argument lasts longer than it should because it is an object that still belongs to a comprehensible kind of weather.",
    "place": "Regional lookout position",
    "category": "anatomy investigation"
  },
  {
    "id": "H076033",
    "arcId": "horror-v076-arena-shelter",
    "stage": 1,
    "branch": null,
    "headline": "The court lines run beneath the camp beds",
    "body": "Hana tapes cloth over the sports hall's changing-room windows while the groundskeeper puts pads beneath the camp-bed legs. An arrival movement into the region has been completed, and the shelter service is preparing places people can actually use. The painted court lines make every row of beds look slightly crooked. Hana keeps adjusting one until the groundskeeper points out that it is the painted line, not the bed, that should be ignored. Outside, families ask where reception instructions will be posted. Inside, the next problems are privacy, exits, washing, and enough space to set down a bag. The hall is learning a purpose for which its familiar markings offer almost no help.",
    "place": "Receiving regional shelter",
    "category": "displacement investigation"
  },
  {
    "id": "H076034",
    "arcId": "horror-v076-arena-shelter",
    "stage": 2,
    "branch": null,
    "headline": "The receiving theater gets its own sighting",
    "body": "A towel stretched between two bed frames blocks the shortest path to an exit. Hana asks its owner before untying one corner. The region now has its own organism sighting, and shelter staff are checking routes through the hall as well as routes outside it. The owner watches Hana's hands and asks whether she should stop unpacking. Across the room, the groundskeeper demonstrates an exit bar that works without power. Nobody has reported the creature inside the building. Still, a place organized around arrival must now prepare for the possibility of leaving. Hana reties the towel in a different position, preserving as much of the small private corner as the aisle will allow.",
    "place": "Receiving regional shelter",
    "category": "displacement investigation"
  },
  {
    "id": "H076035",
    "arcId": "horror-v076-arena-shelter",
    "stage": 3,
    "branch": "continued",
    "headline": "Reinforcement is recorded where arrivals are being received",
    "body": "The groundskeeper is on his knees fitting the last felt pads when the reinforcement news is read. People want to know whether a formation will protect the shelter. Staff arrange a briefing with the responding command and keep checking what they can check themselves. Hana replaces a hurried reassurance at the entrance with the time when questions will be taken. Beside the beds, someone has balanced shoes neatly on a bag to keep the floor clear. These small acts of settlement continue around a military commitment whose local arrangements are still being worked out. The groundskeeper finishes one bed and moves to the next. Protecting the floor is no longer the main reason he wants the beds steady.",
    "place": "Receiving regional shelter",
    "category": "displacement investigation"
  },
  {
    "id": "H076036",
    "arcId": "horror-v076-arena-shelter",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The receiving region begins an evacuation of its own",
    "body": "Partitions begin coming down in the sports hall when an evacuation departure is reported from the receiving region. Staff have no passenger list connecting that movement to the people here. Hana asks residents to keep essential bags close while the shelter service checks actual instructions. The groundskeeper fetches wheeled carts from a store full of balls and folded nets. A cart that once carried sports equipment is tried with an adult's bedding, then with a child's bag. The court lines reappear where partitions stood. People have spent so much effort making the hall livable that undoing those arrangements feels like losing a place, even before anyone has been told to leave it.",
    "place": "Receiving regional shelter",
    "category": "displacement investigation"
  },
  {
    "id": "H076037",
    "arcId": "horror-v076-custody-gate",
    "stage": 1,
    "branch": null,
    "headline": "The gate drawn from a custody account",
    "body": "The carpenter in the old safety film puts his shoulder against a gate and asks the person on the other side to do the same. The latch opens under pressure from either direction. He built it for a crowded shelter. Now a witnessed roundup has placed people in the organism's custody, and the civil-defense service is showing the film again while discussing ordinary shelter exits. The useful lesson belongs to human construction. Families asking about the living enclosure get no drawing of its locks. On screen, the carpenter lets the gate swing and catches it with a boot. Somebody watching asks for the sound to be turned down.",
    "place": "Regional civilian response",
    "category": "captivity investigation"
  },
  {
    "id": "H076038",
    "arcId": "horror-v076-custody-gate",
    "stage": 2,
    "branch": null,
    "headline": "People escape the same recorded custody operation",
    "body": "People have passed out of the custody operation described in the first account. The same operation is identified in both reports, so families finally have more than a resemblance between two rumors. They still need to learn where the people went. The account leaves the cause of their release unresolved; departure from custody can follow a withdrawal as well as a failure to hold it. In the old carpenter's film, a volunteer walks through the open gate carrying a chair. Nothing obstructs him. The civil-defense service stops the film there to take questions, and the first question is about transport to somewhere the current reports have not yet named.",
    "place": "Regional civilian response",
    "category": "captivity investigation"
  },
  {
    "id": "H076039",
    "arcId": "horror-v076-custody-gate",
    "stage": 3,
    "branch": "continued",
    "headline": "A later assault is defeated in the escape region",
    "body": "The civil-defense service has two pieces of good news to convey: people left the earlier captivity, and a subsequent assault in the same region has been defeated. Families immediately begin asking whether the route between those events can be traveled. The service has no confirmed route joining them. Volunteers bring chairs into a room that was already crowded before the announcement, borrowing the same kind shown in the old shelter film. On screen the carpenter carries his tools away from the open gate. The image stays on after the explanation ends. An opening is visible; the people who might need to use it are still outside the frame.",
    "place": "Regional civilian response",
    "category": "captivity investigation"
  },
  {
    "id": "H076040",
    "arcId": "horror-v076-custody-gate",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Consumption is recorded after the escape, without names",
    "body": "Flowers arrive at the civil-defense service before anyone has agreed where to put them. Human consumption has been witnessed in the region after the escape account, and callers are trying to learn whether the people they were hoping to receive are among the lost. Their individual fates remain unresolved. A volunteer moves the flowers away from the doorway so visitors will not mistake them for an official memorial. The old gate film is still useful for preparing shelters, but nobody wants it projected behind this conversation. Someone switches off the screen. The service continues taking names in a room with one fewer reassuring picture on the wall.",
    "place": "Regional civilian response",
    "category": "captivity investigation"
  },
  {
    "id": "H076041",
    "arcId": "horror-v076-ambulance-wash",
    "stage": 1,
    "branch": null,
    "headline": "The ambulance crew keeps the rear doors open",
    "body": "Leena presses down a strip of reflective tape peeling from an ambulance door, then reaches past it to load the practice stretcher. The tape catches her glove again. Beside the wash bay, a radio describes the region's first witnessed discovery. Her partner asks about protective equipment while they finish the ordinary loading check. The sighting has supplied no diagnosis, and the crew wants clear instructions before treating familiar isolation clothing as a universal answer. Leena finds fresh tape. It is a relief to repair a defect whose consequence she can see. The ambulance's rear doors stay open, framing the stretcher and the bright interior as though an assignment might appear inside them.",
    "place": "Regional ambulance depot",
    "category": "medical response investigation"
  },
  {
    "id": "H076042",
    "arcId": "horror-v076-ambulance-wash",
    "stage": 2,
    "branch": null,
    "headline": "The response now includes witnessed human consumption",
    "body": "The dispatcher pauses over the words people consumed before continuing. Leena's crew listens beside the wash bay, where someone has laid protective clothing across a bench in the order it would be put on. They need an assessed route and a reachable task before driving toward the reported loss. Leena asks dispatch to call back with those details rather than send the vehicle on the strength of its own readiness. Her partner keeps rubbing a dried patch of detergent from a sleeve. The newly repaired reflective strip shines against the ambulance's older finish. The crew has made a machine ready to help a person, and the account has given them no person they can reach.",
    "place": "Regional ambulance depot",
    "category": "medical response investigation"
  },
  {
    "id": "H076043",
    "arcId": "horror-v076-ambulance-wash",
    "stage": 3,
    "branch": "continued",
    "headline": "Defenders destroy an assault, and dispatch asks about access",
    "body": "The ambulance crew checks the radio volume when news of the defeated assault comes through. Dispatch is asking about accessible approaches and actual response tasks. Leena has everyone check their equipment again while they wait. A trainee wheels the stretcher toward the door and stops before loading it, listening for an assignment. The battle result has opened a useful possibility, but the crew still needs the route. In the wash bay, a hose knocks softly against the wall whenever water drains through it. Leena secures it out of the way. They keep removing small obstacles from a departure that might become necessary very quickly, without sending themselves toward an unassessed place.",
    "place": "Regional ambulance depot",
    "category": "medical response investigation"
  },
  {
    "id": "H076044",
    "arcId": "horror-v076-ambulance-wash",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Mass loss exceeds the scene the crew rehearsed",
    "body": "Leena turns the radio toward the whole crew when the mass-loss account arrives. Nobody should have to piece it together from the expression on somebody else's face. Dispatch is separating reachable incidents from calls whose locations still need verification. The ambulance waits with its equipment checked. A trainee asks whether they should bring out another stretcher, then sees there is no task yet that would use it. Leena tells him to leave the loading area clear. The crew's skills remain those of people helping people, one reachable patient at a time. The scale of the confirmed consumption has made that familiar unit of work feel impossibly small without making it any less necessary.",
    "place": "Regional ambulance depot",
    "category": "medical response investigation"
  },
  {
    "id": "H076045",
    "arcId": "horror-v076-rail-siding",
    "stage": 1,
    "branch": null,
    "headline": "The signal worker is asked to leave the lamp burning",
    "body": "A reinforcement movement is recorded in the region while rail workers prepare a siding for possible military traffic. Signal technician Oren tests the hand lamp used when a driver must be stopped without relying on the powered signals. The railway has instructions for damaged track, failed brakes, and an obstruction. A living invasion is not one obstruction with a fixed rear end. Operations staff ask him to keep the lamp ready but not improvise route clearance. In the yard, a freight wagon carries timber tied down for a journey planned before the sighting reports. Its neat load looks like an argument that journeys should still be simple.",
    "place": "Regional rail junction",
    "category": "logistics investigation"
  },
  {
    "id": "H076046",
    "arcId": "horror-v076-rail-siding",
    "stage": 2,
    "branch": null,
    "headline": "The regional military movement turns backward",
    "body": "Oren checks the lamp batteries again. A later human retreat is recorded in the theater. At the junction, the rail staff are asked about reversing traffic priorities without assuming that the retreating formation will use their line. Freight representatives argue that holding civilian goods indefinitely creates another emergency; the duty manager asks them to identify a route that is actually clear. Neither side can answer the other with the retreat account alone. The timber wagon remains a useful lesson in inertia: cargo can be ready, paid for, and urgently wanted somewhere else while the world needed to move it has become uncertain.",
    "place": "Regional rail junction",
    "category": "logistics investigation"
  },
  {
    "id": "H076047",
    "arcId": "horror-v076-rail-siding",
    "stage": 3,
    "branch": "continued",
    "headline": "A defensive success does not clear the signals",
    "body": "Oren is told to keep the hand lamp at the ready. A later assault has been defeated in the region. The railway's duty manager receives requests to release held traffic before the access questions have been answered. A successful battle is a change in the military record, not a track inspection or an arrival report. Freight staff begin preparing revised movements in case a safe route is confirmed. Somebody retightens the timber wagon's straps, doing work that would matter on any ordinary day. The railway has a possible opening again, but it cannot run a train on the emotional difference between retreat and victory.",
    "place": "Regional rail junction",
    "category": "logistics investigation"
  },
  {
    "id": "H076048",
    "arcId": "horror-v076-rail-siding",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The junction’s region loses territory",
    "body": "Oren carries the lamp to the duty room so it will not be left beside a platform during a hurried move. A later swarm victory has secured ground in the theater. Rail operations now have to consider whether their remaining route information describes places that humans can still control. The territorial result does not establish that this junction has fallen or that a particular train was caught. It is enough to make unverified assumptions about passage unacceptable. Beside the timber wagon, a worker folds the tarpaulin that had been intended for an uncovered load. The cloth is carefully squared, as though preparation itself could still guarantee departure.",
    "place": "Regional rail junction",
    "category": "logistics investigation"
  },
  {
    "id": "H076049",
    "arcId": "horror-v076-substation",
    "stage": 1,
    "branch": null,
    "headline": "The electrician asks what the fence is for",
    "body": "Mara leaves the substation's training board dark while volunteers argue about using the perimeter current against the organism. Visible growth has been reported in the region, and somebody wants a switch they can throw. She takes them outside to inspect the warning fence instead. A loose panel has left a sharp edge facing the pedestrian approach. They repair that first. The fence protects people from electrical equipment; its effect on the living threat has never been established. Inside, one volunteer plugs in a portable lamp and holds it over the shutdown instructions. For once nobody asks to skip the exercise. They want to know how to leave the equipment without making it dangerous to the next person.",
    "place": "Regional electrical depot",
    "category": "infrastructure investigation"
  },
  {
    "id": "H076050",
    "arcId": "horror-v076-substation",
    "stage": 2,
    "branch": null,
    "headline": "A living supply artery is hit",
    "body": "The news of the artery strike reaches Mara while she is helping a trainee find a failed lamp. A swarm supply structure has been damaged in the region. The trainee asks whether that means its power is off. Mara pulls the faulty bulb from their board, and the other lamps stay lit. She does not offer the demonstration as a model of the creature. It is simply why she asks what was actually disconnected before believing that anything is safely shut down. The trainee sets the bulb beside the new one and forgets which is which. They test them separately, taking more care with that small uncertainty than the first excited conversation allowed for the enormous one.",
    "place": "Regional electrical depot",
    "category": "infrastructure investigation"
  },
  {
    "id": "H076051",
    "arcId": "horror-v076-substation",
    "stage": 3,
    "branch": "continued",
    "headline": "Defenders win a battle after the artery strike",
    "body": "Workers arrive early for postponed maintenance after news that an assault has been defeated. Mara has equipment ready but still needs current routes before dispatching a crew. They spend the wait repairing lamp cases and separating charged batteries from those awaiting a test. A volunteer proposes leaving a lamp at every roadside warning point. The depot has neither enough lamps nor a confirmed way to maintain them there. Mara asks which locations are actually accessible. The battle result has restored appetite for useful work, and she does not want to waste it on promises. Outside, the repaired fence panel stands square. Its old warning describes a real hazard they can still do something about.",
    "place": "Regional electrical depot",
    "category": "infrastructure investigation"
  },
  {
    "id": "H076052",
    "arcId": "horror-v076-substation",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Feeding continues after a real interruption",
    "body": "The trainee finds Mara beside the battery rack and tells her that feeding has been observed in the region again. He wants to know whether the artery strike was pointless. She asks him to help finish the rack before they return to the briefing. The strike damaged a supply route; the new feeding observation has not traced how that activity is supported. They will need both facts in their planning. A damaged battery casing has leaked into the tray. Mara moves it aside for proper handling. The trainee had been hoping for a system that could be switched off once and left off. Even their own equipment requires attention after the moment somebody calls it stopped.",
    "place": "Regional electrical depot",
    "category": "infrastructure investigation"
  },
  {
    "id": "H076053",
    "arcId": "horror-v076-polar-boot",
    "stage": 1,
    "branch": null,
    "headline": "The station keeps a place for every pair of boots",
    "body": "Earlier station footage shows a quartermaster arranging boots below names in a polar entrance room. Wet outer clothing belongs on one side; the inner building begins on the other. A witnessed discovery in the Antarctic theater makes that small boundary part of a new discussion about exposure and shelter. The quartermaster had been teaching visitors how not to bring weather inside. Nothing in the footage establishes that boots could carry the organism or that the station has been breached. The attraction of the image is its clarity: a dangerous outside, a protected inside, and a bench where a person can decide which one they occupy.",
    "place": "Antarctic station reporting network",
    "category": "polar investigation"
  },
  {
    "id": "H076054",
    "arcId": "horror-v076-polar-boot",
    "stage": 2,
    "branch": null,
    "headline": "An arrival is recorded in the polar theater",
    "body": "The earlier boot-room footage shows how little room can be needed for a boundary and how much cooperation it takes to maintain one. A visitor keeps stepping over the dividing line with one boot still wet, and the quartermaster gently asks him to sit down again. A later completed displacement movement into the Antarctic theater adds reception to the region's problems. Station coordinators must consider shelter, stores, and workspaces while keeping the actual arrival separate from guesses about who reached which installation. The new arrivals are not identified as those visitors. The record establishes movement into the theater, not enough habitable room for every possible destination.",
    "place": "Antarctic station reporting network",
    "category": "polar investigation"
  },
  {
    "id": "H076055",
    "arcId": "horror-v076-polar-boot",
    "stage": 3,
    "branch": "continued",
    "headline": "Reinforcements enter the polar response",
    "body": "In the old station entrance-room footage, the quartermaster lifts a boot from the wrong space and sets it beneath the correct name. A later reinforcement movement is recorded for the Antarctic theater. The station network now has another military commitment to account for alongside its civilian arrivals and earlier organism sighting. Supply planners ask how protective work can be sustained without treating finite station stores as an unlimited reserve. The reinforcement itself proves neither a defensive victory nor adequate shelter. The gesture repairs a tiny administrative error with no ambiguity. Present coordinators have no equally simple way to make every new demand fit the places that remain usable.",
    "place": "Antarctic station reporting network",
    "category": "polar investigation"
  },
  {
    "id": "H076056",
    "arcId": "horror-v076-polar-boot",
    "stage": 3,
    "branch": "disrupted",
    "headline": "A detonation enters the polar account",
    "body": "The old boot-room film remains an earlier picture of organized shelter, not proof that its building or occupants survived. In the film's final seconds, the quartermaster closes the outer door with a shoulder because his hands are full. A later nuclear detonation is recorded in the Antarctic theater. The station network can acknowledge that intervention without certifying the condition of each refuge or declaring the organism absent beneath the event. Planners still need current observations of access and supplies. A narrow strip of daylight vanishes. The gesture once meant that the cold was outside. The current record cannot give that closing door such a complete meaning.",
    "place": "Antarctic station reporting network",
    "category": "polar investigation"
  },
  {
    "id": "H076057",
    "arcId": "horror-v076-funeral-flowers",
    "stage": 1,
    "branch": null,
    "headline": "The wreath maker asks what the family has been told",
    "body": "The florist lays a blank ribbon beside an empty wreath frame and asks the family what they want written. The region has a witnessed consumption loss, but their missing relative has not been identified among it. One person wants the name printed; another wants the search to stay open. They discuss an inscription that can hold grief without announcing a death they cannot confirm. Under the bench, water falls from cut stems into a bucket. Nobody notices how loud it has become until the florist moves the bucket closer. The family keeps the ribbon unprinted for now. They take turns holding its ends while deciding how much of their uncertainty to make public.",
    "place": "Regional memorial workshop",
    "category": "civilian loss investigation"
  },
  {
    "id": "H076058",
    "arcId": "horror-v076-funeral-flowers",
    "stage": 2,
    "branch": null,
    "headline": "The scale of loss changes the memorial’s purpose",
    "body": "The next loss account changes the scale of the memorial work. A catastrophe has been documented in the region, and community groups ask the florist for something people can gather around together. She removes a sample inscription that implies every missing person has been identified. Volunteers debate what form an observance could take across different traditions. Meanwhile the ordinary work fills the shop: cutting wire, soaking stems, finding containers that will not tip over. A volunteer begins wrapping a frame and leaves a loose length of ribbon hanging from it. The florist asks whether that was intentional. He says he has not decided how to finish it yet.",
    "place": "Regional memorial workshop",
    "category": "civilian loss investigation"
  },
  {
    "id": "H076059",
    "arcId": "horror-v076-funeral-flowers",
    "stage": 3,
    "branch": "continued",
    "headline": "A victory is reported during preparations for mourning",
    "body": "A customer brings the victory news through the flower shop's door while volunteers are fastening the first collective wreath. An assault has been defeated. Someone proposes turning the memorial gathering into a celebration, and the room divides over the suggestion. The florist keeps working on the binding while the organizers agree to leave room for both grief and relief. The earlier losses have not become less real. Outside, people stop to read the ribbon as the wreath is carried into the light. The volunteer holding it turns the frame carefully so the words lie flat. The shop has produced something people can stand beside, without requiring them to feel the same thing when they arrive.",
    "place": "Regional memorial workshop",
    "category": "civilian loss investigation"
  },
  {
    "id": "H076060",
    "arcId": "horror-v076-funeral-flowers",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Evacuation interrupts the planned observance",
    "body": "Paper crackles around the unfinished wreath frame while the organizers discuss the regional evacuation departure. A portable observance may be more practical than the gathering they planned. The florist asks who could carry the frame if movement is required, and a volunteer tries its weight rather than simply agreeing. The departure report has given them urgency, not a vehicle or an arrival time. A relative takes the still-blank ribbon home. At the shop door she pauses to fold it smaller, smoothing the cloth with her thumb. The search for her family member remains open. She has found something light enough to carry without making it into an answer she does not have.",
    "place": "Regional memorial workshop",
    "category": "civilian loss investigation"
  },
  {
    "id": "H076061",
    "arcId": "horror-v076-school-assembly",
    "stage": 1,
    "branch": null,
    "headline": "The headteacher changes the end of the drill",
    "body": "After a reported disappearance in the region, a school reviews its ordinary shelter drill. Headteacher Oda asks staff to stop ending the exercise with the phrase everyone is here unless a roll call actually supports it. The regional case does not establish that a pupil is missing, and the school has no reason to invent one. It has reason to become more careful about reassurance. Chairs scrape across the hall as teachers rearrange the demonstration. A caretaker tests the exit bar, lets the door close, and tests it again. Outside, a parent waits to ask whether normal dismissal still means walking home in the usual groups.",
    "place": "Regional school shelter",
    "category": "school response investigation"
  },
  {
    "id": "H076062",
    "arcId": "horror-v076-school-assembly",
    "stage": 2,
    "branch": null,
    "headline": "The briefing now has an observed organism",
    "body": "Oda asks the caretaker to show staff which rooms have more than one usable exit, while parent representatives discuss how changes to collection arrangements would be communicated. A later witnessed discovery in the theater gives the school response team a threat more specific than an unexplained absence. It does not establish an organism inside the school. A teacher wants to cover the hall windows so children cannot look out. Another asks what that would accomplish. The staff settle on measures they can explain and reverse. The assembly microphone remains on its stand, waiting for instructions short enough to understand without hiding what is still unknown.",
    "place": "Regional school shelter",
    "category": "school response investigation"
  },
  {
    "id": "H076063",
    "arcId": "horror-v076-school-assembly",
    "stage": 3,
    "branch": "continued",
    "headline": "A regional evacuation makes collection plans urgent",
    "body": "Oda asks parent representatives to confirm contact arrangements before anyone treats a rumor of transport as a collection instruction. A later evacuation departure is recorded from the region. The school does not claim its pupils are on that movement or that an arrival has occurred. Teachers practice moving equipment away from the exits rather than rehearsing a triumphant departure. The caretaker wedges no door that must close for fire protection. Familiar safety obligations have not vanished because a larger danger arrived. At the assembly microphone, Oda tries the first sentence of the next briefing and removes the word soon because there is no verified time to attach to it.",
    "place": "Regional school shelter",
    "category": "school response investigation"
  },
  {
    "id": "H076064",
    "arcId": "horror-v076-school-assembly",
    "stage": 3,
    "branch": "disrupted",
    "headline": "A hidden body is isolated elsewhere in the theater",
    "body": "The staff review access control without accusing ordinary visitors of being something else. The caretaker keeps the exit routes usable while the entrance is supervised. A later isolation event exposes a hidden body in the region. The report does not place it in this school, and Oda says so before any parent has to ask. Its significance is that concealment is now an observed local hazard, not merely a story passed between households. A parent asks whether locking more doors would help. The school must hold two ideas together: entry can require care, and a shelter that people cannot leave has created a danger of its own.",
    "place": "Regional school shelter",
    "category": "school response investigation"
  },
  {
    "id": "H076065",
    "arcId": "horror-v076-mine-lift",
    "stage": 1,
    "branch": null,
    "headline": "The cage operator refuses to call underground safe",
    "body": "At a mine service yard, cage operator Ben is asked whether unused workings could shelter people after the regional discovery. He points to the emergency breathing equipment and asks who would maintain it for a shelter population. Depth is not an answer by itself. The observed organism has no established boundary that makes underground ground automatically safe. Volunteers inspect a training cage while the mine's safety representative lists access and ventilation questions. Someone jokes that there is nowhere left to go but down. The joke dies when Ben asks which shaft they mean. Practical geography has become harder to tolerate than a vague promise of refuge.",
    "place": "Regional mine service yard",
    "category": "industrial investigation"
  },
  {
    "id": "H076066",
    "arcId": "horror-v076-mine-lift",
    "stage": 2,
    "branch": null,
    "headline": "Regional feeding turns the refuge question toward the rock itself",
    "body": "A volunteer runs a hand along the cage mesh and asks whether it would hold if something pressed from outside. A later ecological feeding observation in the theater intensifies the argument over underground shelter. It establishes feeding in the region, not penetration of the mine or digestion of every material in it. Ben makes that distinction while demonstrating the cage's emergency stop. The safety representative asks planners to separate what the mine could provide from what would be required to keep people there. Ben answers the only question he can: it was built for people traveling in a shaft, not to make the shaft harmless.",
    "place": "Regional mine service yard",
    "category": "industrial investigation"
  },
  {
    "id": "H076067",
    "arcId": "horror-v076-mine-lift",
    "stage": 3,
    "branch": "continued",
    "headline": "A delivered food-vulnerability report reaches human command",
    "body": "Ben remains concerned with ventilation, access, and the time a lift takes to move an actual load. A later delivered field report brings food-vulnerability knowledge to a command connected with this theater's response. The information describes observed digestive difficulty, not a universal material the organism cannot cross. Mine planners want to know whether it can inform protective measures, and the technical staff ask for the source conditions before proposing anything. The command's new knowledge does not complete an operation at the mine. The training cage hangs still while volunteers discuss a possible countermeasure outside it, grateful for a question more useful than how deep fear can travel.",
    "place": "Regional mine service yard",
    "category": "industrial investigation"
  },
  {
    "id": "H076068",
    "arcId": "horror-v076-mine-lift",
    "stage": 3,
    "branch": "disrupted",
    "headline": "A human loss changes the tone at the shaft entrance",
    "body": "People arrive at the mine yard asking about shelter with less patience for qualifications. A later witnessed consumption record adds human loss to the regional feeding account. Ben keeps the cage secured until an authorized plan establishes what the mine can actually support. The consumption report does not identify mine workers or prove that the workings have been entered. It is frightening enough without those additions. A volunteer removes a hand-painted arrow that had begun directing people toward the shaft. Nobody likes taking away a possible route. The safety representative asks them to explain the decision together, rather than leave a closed gate to answer the crowd.",
    "place": "Regional mine service yard",
    "category": "industrial investigation"
  },
  {
    "id": "H076069",
    "arcId": "horror-v076-beach-flags",
    "stage": 1,
    "branch": null,
    "headline": "A lifeguard rolls up the swimming flags",
    "body": "An earlier coastal safety recording shows a lifeguard demonstrating the flags used to mark a supervised swimming area. Following a regional marine sighting, maritime authorities circulate the recording with a different warning: familiar signs describe familiar hazards, and a calm surface does not settle what is underneath. The lifeguard in the footage explains a current that can carry a swimmer away from shore. She draws its path in wet sand with a stick. The drawing is clear enough to understand, and the next small wave removes it. The organism account supplies no similarly bounded path that a person can simply swim across to reach safety.",
    "place": "Marine response coast",
    "category": "coastal investigation"
  },
  {
    "id": "H076070",
    "arcId": "horror-v076-beach-flags",
    "stage": 2,
    "branch": null,
    "headline": "Another marine observation leaves the surface looking ordinary",
    "body": "A distinct, later marine observation confirms that the regional sighting was not the only witnessed encounter. It does not establish that the organism occupies every beach or explain its total extent beneath the water. Coastal responders ask communities to stop treating attractive weather as a new safety assessment. The earlier lifeguard recording is useful because its limits are visible: flags, a watched area, a person assigned to help. None of those can stand in for knowledge of a submerged body. In the film, she finishes the demonstration and hands the stick to someone outside the frame. The next question comes from a voice the camera never shows.",
    "place": "Marine response coast",
    "category": "coastal investigation"
  },
  {
    "id": "H076071",
    "arcId": "horror-v076-beach-flags",
    "stage": 3,
    "branch": "continued",
    "headline": "Neural anatomy is observed in the marine theater",
    "body": "In the earlier swimming-safety recording, the lifeguard demonstrates how to attract attention without exhausting oneself. A later neural observation adds a new capability to the regional marine record. Response coordinators discourage claims that the organism is calling to swimmers or remembering particular people. Those stories go beyond what has been seen. The observed anatomy is unsettling without inventing its thoughts. Her raised arm is meant for another human who knows what the gesture means. The new account offers no equivalent shared language with the thing below the water. Coastal authorities still have to issue practical advice without pretending that the sea itself has become a readable warning sign.",
    "place": "Marine response coast",
    "category": "coastal investigation"
  },
  {
    "id": "H076072",
    "arcId": "horror-v076-beach-flags",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Nuclear action interrupts the coast’s warning routine",
    "body": "The earlier swimming-safety footage remains an earlier record, with no assurance about its lifeguard or beach today. In it, the flags are rolled into a narrow bundle at the end of the demonstration. A later nuclear detonation is recorded in the marine theater. Coastal authorities must now explain that a dramatic intervention does not establish the condition of every adjoining shore or the absence of submerged living tissue. Someone carries them away as though the watched area can be folded up with them. The current emergency has no such tidy closing gesture. Its new event is real, while its consequences still require observations rather than a reassuring color.",
    "place": "Marine response coast",
    "category": "coastal investigation"
  },
  {
    "id": "H076073",
    "arcId": "horror-v076-natural-history",
    "stage": 1,
    "branch": null,
    "headline": "The curator leaves the specimen drawer shut",
    "body": "Esme catches a visitor trying to open the specimen drawer with the wrong key. The collection has offered a room after visible anatomy was observed in the region, and people have come looking for an animal that will make it familiar. She opens the drawer herself, lets them see the preserved forms, then shuts it. None is an identification of the new body. On a sheet of paper, a student begins drawing from the actual description instead. The outline keeps running off the edge. Esme brings another sheet and places it alongside the first. In the silent room, that small extension of the drawing feels more troubling than the creatures safely contained in their compartments.",
    "place": "Regional natural-history collection",
    "category": "scientific investigation"
  },
  {
    "id": "H076074",
    "arcId": "horror-v076-natural-history",
    "stage": 2,
    "branch": null,
    "headline": "Neural tissue breaks the easy comparison",
    "body": "The student has put an eye in the middle of the drawing. When neural anatomy is subsequently reported, visitors point to it as though the picture anticipated the news. Esme asks the student where the eye came from. He says the shape seemed unfinished without one. They remove it together, leaving a pale erased patch in the growing outline. A neural capability has been observed; a face has not. The student adds another sheet so the contour can continue. Visitors gather closer, then move back when somebody needs room to work. The drawing is becoming harder to look at as it becomes more faithful to the few things people can actually say.",
    "place": "Regional natural-history collection",
    "category": "scientific investigation"
  },
  {
    "id": "H076075",
    "arcId": "horror-v076-natural-history",
    "stage": 3,
    "branch": "continued",
    "headline": "A digestive limitation becomes the first useful comparison",
    "body": "The food investigators need the collection's long table. They arrive with a witnessed digestive finding and questions about how to describe the conditions under which the difficulty appeared. Esme clears a space without throwing away the student's many-sheeted outline. The visitors who wanted an animal name now want a remedy. Technical staff explain the observed conditions before discussing what a supplied response could do with it. Esme opens the specimen drawer to fetch ordinary teaching equipment. This time the old collection has a modest, useful role. The student watches the researchers arrange their material over the erased eye, and asks whether he should leave that part of the drawing blank for a little longer.",
    "place": "Regional natural-history collection",
    "category": "scientific investigation"
  },
  {
    "id": "H076076",
    "arcId": "horror-v076-natural-history",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The neural body is also a feeding body",
    "body": "Volunteers begin packing selected pieces of the collection while regional feeding observations are discussed in the next room. Esme asks them to use the sturdy transport cases before the decorative ones. The observed neural body belongs to the same broad emergency as the feeding, but nobody has mapped every connection between the reported structures. The immediate question is which objects could be moved if transport becomes available. The student folds his enlarged drawing carefully, joining corners that never quite line up. Esme stops him from putting it among the old specimens. It belongs with the current work. The distinction feels temporary: a museum is a place where people expect to outlast the things they study.",
    "place": "Regional natural-history collection",
    "category": "scientific investigation"
  },
  {
    "id": "H076077",
    "arcId": "horror-v076-flash-curtain",
    "stage": 1,
    "branch": null,
    "headline": "The shelter seam lets daylight through",
    "body": "Before the current intervention, a civil-defense training crew recorded a demonstration of shelter fittings. A seam in the blackout curtain kept admitting a thin line of daylight, and the instructor asked someone to repair it before continuing. The regional organism discovery has renewed interest in the film, though its measures were not designed to answer every biological threat. People want a room that can be made complete by closing it. The footage shows the instructor waiting while a volunteer finds tape. That brief delay is its most persuasive detail: preparedness consists of actual materials and unfinished work, not the reassuring existence of a word such as shelter.",
    "place": "Regional civil-defense shelter",
    "category": "nuclear response investigation"
  },
  {
    "id": "H076078",
    "arcId": "horror-v076-flash-curtain",
    "stage": 2,
    "branch": null,
    "headline": "A nuclear detonation is now part of the regional record",
    "body": "The later detonation makes the civil-defense film look less hypothetical without establishing that its shelter was used or that the organism was destroyed. Response officials distinguish the completed intervention from claims about everything inside its effects. The earlier curtain repair remains on screen long enough to become uncomfortable. A volunteer presses tape into the corner with a fingernail, then steps away so the instructor can inspect it. The image offers a manageable defect and a visible repair. The regional nuclear event offers no equally simple view of the living threat afterward. Its account ends with a detonation, while decisions about access still need subsequent evidence.",
    "place": "Regional civil-defense shelter",
    "category": "nuclear response investigation"
  },
  {
    "id": "H076079",
    "arcId": "horror-v076-flash-curtain",
    "stage": 3,
    "branch": "continued",
    "headline": "Visible growth is observed after the detonation",
    "body": "In the earlier shelter film, the repaired curtain stays closed while the instructor continues speaking. The viewer is not shown the outside. A later growth observation is recorded in the theater after the nuclear intervention. It establishes visible living anatomy at that later moment, not a measured account of what survived the blast or how it changed. Response officials must plan around the continued observation rather than the hoped-for meaning of the flash. That limitation now feels less like a camera choice than the central problem: an enclosed room can protect a person from looking, but it cannot supply the observations needed to know what remains beyond it.",
    "place": "Regional civil-defense shelter",
    "category": "nuclear response investigation"
  },
  {
    "id": "H076080",
    "arcId": "horror-v076-flash-curtain",
    "stage": 3,
    "branch": "disrupted",
    "headline": "A second detonation follows the first without a final frame",
    "body": "A distinct, later nuclear detonation is recorded in the same theater. The sequence contains two actual interventions, not one event repeated under another headline. Neither provides a verified closing image of the regional organism. Civil-defense coordinators continue discussing shelter access and the need for observations after action. The old training film ends before the curtain is opened again. Its instructor thanks the volunteers, and someone moves between the camera and the repaired seam. The ordinary ending once suggested that a lesson had been completed. Beside the newer detonation record, it is simply the point where that particular camera stopped showing anything.",
    "place": "Regional civil-defense shelter",
    "category": "nuclear response investigation"
  },
  {
    "id": "H076081",
    "arcId": "horror-v076-sterile-tray",
    "stage": 1,
    "branch": null,
    "headline": "The porter asks where an ambulance could still turn",
    "body": "Davi asks two porters to move a broken cupboard away from the hospital service entrance. They have heard the regional consumption account, and one of them is waiting for instructions that sound more equal to it. Davi asks him to take the other end of the cupboard. An ambulance still needs room to turn. Inside, a wrapped instrument tray waits on a trolley for an ordinary procedure. The contrast makes the porter angry, although he cannot say at which part of the scene. They carry the cupboard into storage and return to clear the next obstruction. The hospital can prepare access to the care it can provide, even while the reported loss offers no recoverable patient.",
    "place": "Regional hospital service entrance",
    "category": "hospital response investigation"
  },
  {
    "id": "H076082",
    "arcId": "horror-v076-sterile-tray",
    "stage": 2,
    "branch": null,
    "headline": "Reinforcements enter the theater around the hospital",
    "body": "A dispatcher walks the newly cleared service entrance with Davi after the reinforcement news. They want the responding command to understand where vehicles could wait without blocking one another. Inside, staff continue the work already required by patients in the building. Someone suggests moving unused beds to the entrance hall, and Davi asks them to leave a route through it wide enough to use those beds. The military movement has made protection and access questions more immediate. It has also made every empty space look like something that ought to be filled. Davi keeps pointing to the space where the cupboard stood, explaining why its usefulness now depends on remaining empty.",
    "place": "Regional hospital service entrance",
    "category": "hospital response investigation"
  },
  {
    "id": "H076083",
    "arcId": "horror-v076-sterile-tray",
    "stage": 3,
    "branch": "continued",
    "headline": "A defeated assault creates questions before it creates access",
    "body": "Davi hears about the defeated assault from a porter coming off shift. For a moment they discuss it like ordinary good news beside the service door. Then dispatch calls for another access check in case a support task becomes available. The hospital still needs current routes before sending anyone out. A trolley is brought near the entrance and parked clear of the turning space. Inside, the sealed tray has been replaced by another for the next procedure. Work has continued through the announcement. The porter looks at the empty approach and says it feels wasteful after so much effort. Davi asks him to imagine a vehicle arriving there in a hurry.",
    "place": "Regional hospital service entrance",
    "category": "hospital response investigation"
  },
  {
    "id": "H076084",
    "arcId": "horror-v076-sterile-tray",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The regional defense retreats while the hospital prepares",
    "body": "The retreat announcement reaches staff during a discussion about patient transport. Davi asks each team to identify what travels with a patient and what only works while connected to a room. The answers quickly become more specific than the general emergency plan. A porter tests a trolley brake; someone else searches for the correct fittings. The regional military movement has not ordered this hospital abandoned, but it has made the staff less willing to postpone contingency questions. At the clear service entrance, a patient relative asks which vehicle will come. Davi stays with the question until the transport coordinator arrives. He will not let an empty loading space be mistaken for a missing promise.",
    "place": "Regional hospital service entrance",
    "category": "hospital response investigation"
  },
  {
    "id": "H076085",
    "arcId": "horror-v076-radio-amateur",
    "stage": 1,
    "branch": null,
    "headline": "The radio club removes the joke call signs",
    "body": "At a community transmitter, volunteers prepare a plain-language emergency slot after the regional organism discovery. Radio operator Fara asks people to use ordinary place names and repeat uncertain details as uncertain. The club's playful call signs are taken off the wall because a frightened listener should not need to decipher a private joke. Someone tests a microphone with the familiar phrase one, two, three, then cannot think what to say next. The sighting establishes a threat that needs communication, but it does not authorize the club to invent routes or instructions. Fara writes the time of the next verified briefing on the studio window.",
    "place": "Regional community transmitter",
    "category": "communications investigation"
  },
  {
    "id": "H076086",
    "arcId": "horror-v076-radio-amateur",
    "stage": 2,
    "branch": null,
    "headline": "A real field report arrives with conditions attached",
    "body": "Fara asks the technical liaison to explain the conditions without turning them into a household recipe for fighting the organism. A later delivered food-vulnerability report gives a human command knowledge of observed digestive difficulty. The report traveled through a working warning channel; it is not proof that everybody in the region now knows it. Volunteers prepare a careful summary that keeps observation separate from deployment. At the microphone, a guest starts to call the finding a weakness that can save the town. Fara asks him to begin again with what the field observers actually established. The red light stays on while he chooses the smaller, usable claim.",
    "place": "Regional community transmitter",
    "category": "communications investigation"
  },
  {
    "id": "H076087",
    "arcId": "horror-v076-radio-amateur",
    "stage": 3,
    "branch": "continued",
    "headline": "The receiving institution completes a deployment",
    "body": "The institution that received the field report has now completed a food-denial deployment in the region. Fara can announce a real operation with spent supplies, rather than another proposal. She asks the technical liaison to make clear that its eventual effect still depends on actual feeding and compensation. Listeners call to ask whether they should begin treating local food sources themselves. The response instructions do not authorize that improvisation. Beside the microphone, a volunteer has placed a glass of water that nobody touches. The transmitter's job is not to make the intervention sound final; it is to keep a useful action from becoming a dangerous rumor.",
    "place": "Regional community transmitter",
    "category": "communications investigation"
  },
  {
    "id": "H076088",
    "arcId": "horror-v076-radio-amateur",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The transmitter’s region loses territory",
    "body": "Fara checks which local instructions remain valid before repeating them. A later swarm victory secures territory in the theater described in the food-vulnerability report. The broadcast team must separate that loss from speculation that the reported weakness was false or that a deployment had secretly occurred. Their actual sequence contains a delivered report, followed by a territorial change. A volunteer begins taking down the old joke call signs to pack them, then remembers they were already removed. The blank patches on the wall look unfamiliar. The club still has a task, but every sentence about where a listener may go needs more care than the last.",
    "place": "Regional community transmitter",
    "category": "communications investigation"
  },
  {
    "id": "H076089",
    "arcId": "horror-v076-road-cutter",
    "stage": 1,
    "branch": null,
    "headline": "The saw is ready before anyone knows the cut",
    "body": "Road engineer Toma is asked whether an open trench could interrupt the organism after visible growth is observed in the region. He brings the crew to a road saw and asks where the proposed line begins and ends. Nobody can answer with a trench length that contains a living front. The briefing becomes less theatrical when the machine's fuel, transport, and traffic requirements are listed. The regional observation does not establish a body beneath this depot or a ready-made defensive cut. Toma runs his finger along the saw's guard without starting it. A powerful tool is still only a tool when nobody has defined a task it can complete.",
    "place": "Regional roadworks depot",
    "category": "engineering investigation"
  },
  {
    "id": "H076090",
    "arcId": "horror-v076-road-cutter",
    "stage": 2,
    "branch": null,
    "headline": "A reinforcement movement gives the road crew a real liaison",
    "body": "A driver checks the loading ramp while the crew waits. A later reinforcement movement is recorded in the theater. The road crew now has a responding command to consult about engineering support rather than a collection of urgent civilian suggestions. Toma asks for an assessed work area and a way out before discussing any cut. The deployment is not a victory and has not transformed the saw into an approved weapon. The machinery makes people feel that the region can still act on its surroundings. The engineer wants that feeling attached to a plan that accounts for what happens when the surroundings are actively becoming part of a body.",
    "place": "Regional roadworks depot",
    "category": "engineering investigation"
  },
  {
    "id": "H076091",
    "arcId": "horror-v076-road-cutter",
    "stage": 3,
    "branch": "continued",
    "headline": "Patrols cut back an exposed feeding frontier",
    "body": "The loading ramp is lowered for inspection and raised again when there is no dispatch. A later feeding-frontier interdiction records a real supplied patrol action in the region. The road crew distinguishes that observed interruption from its own unapproved trench proposal. Toma asks whether the result creates an assessed opportunity for ordinary route protection, not whether every piece of equipment should now move toward it. Workers do not like waiting beside capable machines, but neither the engineer nor the command wants readiness mistaken for an order. For the first time in the briefing, a boundary has actually been damaged. What that permits next remains an operational question.",
    "place": "Regional roadworks depot",
    "category": "engineering investigation"
  },
  {
    "id": "H076092",
    "arcId": "horror-v076-road-cutter",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The front takes ground without waiting for the trench",
    "body": "A worker rolls the saw's water hose tightly so it will not snag during loading. A later swarm victory secures territory in the theater. The road crew reviews where its equipment could be moved if ordered, while Toma asks the command which route information can still be trusted. The territorial result does not establish that the depot has fallen or that an unbuilt trench would have stopped it. The engineer recognizes the wish behind the original proposal: draw a line, make a cut, give the advancing thing an edge it cannot cross. The new record supplies an outcome, but not the comforting geometry that proposal imagined.",
    "place": "Regional roadworks depot",
    "category": "engineering investigation"
  },
  {
    "id": "H076093",
    "arcId": "horror-v076-fire-tower",
    "stage": 1,
    "branch": null,
    "headline": "The instructor refuses to call it a fire",
    "body": "An earlier fire-service lesson shows trainees advancing a hose toward a practice structure. A regional feeding observation brings renewed requests for advice about burning the organism out. The instructor in the film was teaching heat, smoke, and retreat paths, not a universal answer to living invasion. Fire officers point out that familiar equipment cannot establish what an untested target will do. In the recording, water pulses through the hose before the trainees open the nozzle. Their boots brace against a force they have trained to expect. The appeal of the image is that danger has a recognizable direction, and a crew knows where to stand against it.",
    "place": "Regional fire training ground",
    "category": "emergency services investigation"
  },
  {
    "id": "H076094",
    "arcId": "horror-v076-fire-tower",
    "stage": 2,
    "branch": null,
    "headline": "A later sighting gives the emergency a body",
    "body": "A distinct, later discovery observation in the region adds visible presence to the feeding account. Fire-service coordinators now discuss how crews might support human response without treating the organism as an ordinary burning building. The earlier training footage shows an instructor stopping an exercise because a trainee has lost sight of the exit. That correction is still useful even when the equipment's relevance is uncertain. Regional commanders ask for observed access, realistic supply, and tasks that can be abandoned safely. The sighting does not establish that water, foam, or flame will resolve the threat. The fire crews remain responders, not evidence that a response has succeeded.",
    "place": "Regional fire training ground",
    "category": "emergency services investigation"
  },
  {
    "id": "H076095",
    "arcId": "horror-v076-fire-tower",
    "stage": 3,
    "branch": "continued",
    "headline": "An attacking body is destroyed by the defense",
    "body": "At the end of the old fire-training film, the instructor checks that every person is outside the practice structure before ending the drill. A later assault has been defeated in the theater. Fire coordinators can now ask whether an assessed support task has become reachable, but the battle result supplies no automatic clearance for the old training ground or any other site. The earlier hose exercise remains a lesson in how people work together under pressure. Its trainees do not become the victors of the current engagement merely because their footage accompanies the account. Regional response still needs that kind of actual confirmation, rather than an ending borrowed from a different scene.",
    "place": "Regional fire training ground",
    "category": "emergency services investigation"
  },
  {
    "id": "H076096",
    "arcId": "horror-v076-fire-tower",
    "stage": 3,
    "branch": "disrupted",
    "headline": "A nuclear detonation supersedes the imagined firebreak",
    "body": "The old training film is not a picture of crews approaching the detonation site; it predates the present sequence. The film's instructor quietly tells a trainee to loosen a grip that has become too tight to control the nozzle. A later nuclear detonation is recorded in the region. The intervention dwarfs the public's earlier discussion of hoses and firebreaks without establishing that the organism has been eliminated. Emergency coordinators still need observations before assigning accessible work. That small lesson survives beside an event far beyond the exercise's scale. Preparedness may help people act, but no familiar drill can certify the result of a different kind of force.",
    "place": "Regional fire training ground",
    "category": "emergency services investigation"
  },
  {
    "id": "H076097",
    "arcId": "horror-v076-seed-bank",
    "stage": 1,
    "branch": null,
    "headline": "The seed keeper stops giving planting dates",
    "body": "Lio tips seeds from a torn packet into his palm while volunteers read the regional discovery account. A customer wants to know whether to plant this season. The seed keeper can explain the crop's needs, but the question is also about access to land months from now. He asks where the customer intends to grow it. At the sorting table, a child points to the picture of a full-grown vegetable and then to the dry specks in Lio's hand. He explains what tending them could produce. The child seems satisfied with could. The adults have begun asking the same future of a packet, with a hunger for certainty no planting instruction can meet.",
    "place": "Regional seed store",
    "category": "agricultural investigation"
  },
  {
    "id": "H076098",
    "arcId": "horror-v076-seed-bank",
    "stage": 2,
    "branch": null,
    "headline": "The approaching body uses living ground as food",
    "body": "The agricultural meeting runs past closing time at the seed store. Feeding has been observed in the region, and growers are arguing over whether planting creates provisions for people or for the organism. Lio resists a proposal to destroy usable seed in threatened areas before any supported plan exists. A volunteer continues sealing the torn packets while listening. The small seeds are easy to scatter and tedious to retrieve, and everybody keeps asking for one more packet to inspect. By the time the discussion ends, the sorting table is covered with possible meals that are also possible living ground. Lio sweeps carefully around them rather than clear the surface in a single impatient movement.",
    "place": "Regional seed store",
    "category": "agricultural investigation"
  },
  {
    "id": "H076099",
    "arcId": "horror-v076-seed-bank",
    "stage": 3,
    "branch": "continued",
    "headline": "A real digestive vulnerability enters the planting debate",
    "body": "The technical liaison arrives with a digestive finding instead of a planting date. Repeated observation has established a food vulnerability in the region. Growers ask whether it can guide a protective operation, and Lio asks which source conditions produced the result before anyone starts labeling ordinary crops resistant. The volunteer who repaired the seed packets has kept a separate stack for the technical discussion. A customer chooses a packet for a household planter and asks for the usual growing advice. Lio gives it. Practical cultivation can continue alongside emergency research, although everyone in the room now understands that raising food and retaining access to it have become two different kinds of work.",
    "place": "Regional seed store",
    "category": "agricultural investigation"
  },
  {
    "id": "H076100",
    "arcId": "horror-v076-seed-bank",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Human loss overtakes the planting discussion",
    "body": "The seed store's volunteer takes down a cheerful display after hearing the human-consumption account, then asks Lio whether the pictures on the packets should go too. He leaves those in place because people need to know what they are carrying. The regional loss has not supplied names for the customers they have stopped seeing. The store continues preparing useful stock while agricultural representatives seek emergency distribution requests. A packet of beans makes a small clicking sound when the volunteer folds its top. She holds it still for a moment before placing it with the others. Each packet is both a modest possession and a demand on a future nobody here can promise to keep available.",
    "place": "Regional seed store",
    "category": "agricultural investigation"
  },
  {
    "id": "H076101",
    "arcId": "horror-v076-housing-cellar",
    "stage": 1,
    "branch": null,
    "headline": "The cellar key no longer answers the question",
    "body": "Following isolation of a hidden body at the locality, a housing caretaker is asked about spaces beneath the residential buildings. She brings a ring of keys to the response barrier, then realizes that possession of a key says nothing about what a room now contains. Tenants describe cupboards, crawl spaces, and renovations that were never entered on a shared plan. The isolation record does not identify this building as the body's enclosure. The caretaker nevertheless insists that nobody conduct a private inspection. A resident keeps offering a spare flashlight. Its beam can reveal a reachable surface, but the willingness to lend it is not a safe entry procedure.",
    "place": "Affected residential locality",
    "category": "concealment investigation"
  },
  {
    "id": "H076102",
    "arcId": "horror-v076-housing-cellar",
    "stage": 2,
    "branch": null,
    "headline": "Visible anatomy is later observed at the same locality",
    "body": "The caretaker works with responders to describe actual access points and keep curious residents away from restricted inspection areas. A later growth observation at the same locality gives the residential response a larger physical concern than the first isolated body. It does not establish a continuous hidden network under every building. A tenant asks whether a locked cellar is still a room if it cannot be entered. Nobody answers with a metaphor. They need to know which spaces are reachable and what evidence supports a hazard there. The keys are laid on a cloth so each can be identified without passing the whole ring through the waiting crowd.",
    "place": "Affected residential locality",
    "category": "concealment investigation"
  },
  {
    "id": "H076103",
    "arcId": "horror-v076-housing-cellar",
    "stage": 3,
    "branch": "continued",
    "headline": "A regional assault is defeated while the access restrictions remain",
    "body": "A tenant accuses her of refusing good news. A later assault has been defeated in the theater. The housing response team receives requests to reopen restricted spaces immediately, but the result does not establish that the earlier hidden body or observed anatomy at this locality has vanished. The caretaker keeps the inspection arrangements in place until relevant site information changes. She says the victory is good news and the cellar question is a different question. The spare flashlight is returned to its owner. The key ring remains on the cloth, an ordinary collection of permissions that can no longer substitute for knowledge of the rooms they once opened.",
    "place": "Affected residential locality",
    "category": "concealment investigation"
  },
  {
    "id": "H076104",
    "arcId": "horror-v076-housing-cellar",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Consumption is documented at the same locality",
    "body": "The caretaker stops accepting volunteers for unassessed inspections. A resident asks for a key to retrieve family photographs and is told that a familiar lock does not make the route safe. A later consumption observation comes from the locality where isolation and visible growth were recorded. The residential response now has a documented human loss to address, but no authority to identify particular tenants among it without further evidence. The request remains a request; nobody is described as rescued or recovered. On the cloth, the ring of keys looks unchanged. Their shapes still match doors, while the world beyond those doors no longer promises the ordinary use that made the match sufficient.",
    "place": "Affected residential locality",
    "category": "concealment investigation"
  },
  {
    "id": "H076105",
    "arcId": "horror-v076-terminal-sleep",
    "stage": 1,
    "branch": null,
    "headline": "The arrivals hall keeps its departure clocks",
    "body": "Rafi has to push the floor-polishing machine sideways to get it into the terminal store. There will be no polishing while the hall is being prepared for people needing somewhere to wait. A completed displacement movement has reached the region, and volunteers are seeking onward information. Above the old counters, the clocks disagree. Rafi asks maintenance to stop the wrong ones rather than leave them pretending to tell people when something will happen. A volunteer carries cups of water through an aisle left wide enough for bags. The hall is still built around the idea of a next departure. Its staff are discovering how much work is needed when that next time cannot be supplied.",
    "place": "Regional passenger terminal",
    "category": "displacement investigation"
  },
  {
    "id": "H076106",
    "arcId": "horror-v076-terminal-sleep",
    "stage": 2,
    "branch": null,
    "headline": "Disappearances are reported in the receiving theater",
    "body": "Under the stopped clock, families begin arranging a meeting point. The place is easy to describe, even if the clock itself is useless. A disappearance report from the receiving region has made people less willing to let a companion walk away without saying where. Rafi removes an improvised arrow to a service that no longer operates at the end of its corridor. The case has not been located in this terminal, but the staff can at least stop sending people toward an unexplained locked door. A man asks his daughter to wait beside the clock while he finds water. She stands directly beneath it, watching everyone who approaches from the corridor.",
    "place": "Regional passenger terminal",
    "category": "displacement investigation"
  },
  {
    "id": "H076107",
    "arcId": "horror-v076-terminal-sleep",
    "stage": 3,
    "branch": "continued",
    "headline": "Concealment becomes an observed danger in the receiving region",
    "body": "The staff need Rafi's keys after a hidden body is isolated in the region. They want unused service rooms checked through an organized inspection instead of opened by volunteers looking for more sleeping space. Rafi knows where the polishing machine is stored and which door has a broken catch. He offers that information while responders settle access arrangements. The isolation was elsewhere; it has nevertheless given a dangerous specificity to the question of what an unused room may contain. Under the stopped clock, families continue to meet. One woman leaves her bag there for a moment and immediately turns back, unwilling to make even a short absence look like abandonment.",
    "place": "Regional passenger terminal",
    "category": "displacement investigation"
  },
  {
    "id": "H076108",
    "arcId": "horror-v076-terminal-sleep",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The arrival theater records a new departure",
    "body": "An evacuation departure from the receiving region brings a fresh crowd to the terminal's information point. The staff cannot place the people from the earlier arrival aboard it; they are waiting for instructions about actual services. Rafi helps keep the aisle clear while volunteers sort confirmed information from suggestions. Someone wants the clocks restarted because the stopped hands are upsetting people. He asks which time they would show. Under one clock, a family repacks the things it had taken out for the night. Bedding goes back into bags still warm from being slept in. The hall has become a place where even unpacking feels like a promise somebody may have made too soon.",
    "place": "Regional passenger terminal",
    "category": "displacement investigation"
  },
  {
    "id": "H076109",
    "arcId": "horror-v076-listening-post",
    "stage": 1,
    "branch": null,
    "headline": "The technician takes off the headphones",
    "body": "An earlier acoustic-survey recording shows a technician removing headphones before explaining a noisy signal. Following a regional neural observation, excerpts begin circulating as though the survey had captured the organism speaking. The survey institute rejects that interpretation. The current record establishes neural capability, not a message encoded in old noise. In the full footage, the technician asks a colleague to stop tapping the table because the instrument can hear it. The interruption is mundane and visible. People prefer the shorter clip, where a person listens to something unseen and suddenly looks afraid. The appearance of a meaning travels faster than the actual limits of the observation.",
    "place": "Regional acoustic survey station",
    "category": "neural investigation"
  },
  {
    "id": "H076110",
    "arcId": "horror-v076-listening-post",
    "stage": 2,
    "branch": null,
    "headline": "A second neural observation is not a second syllable",
    "body": "A distinct, later neural observation strengthens the regional record of the capability without providing evidence of communication with humans. The survey institute releases the uncut demonstration again and asks broadcasters to stop laying the old noise beneath current reports. The technician in that earlier recording laughs when the table tapping is identified. That detail changes the clip's meaning without changing the sound. Response analysts still need to describe what is genuinely new: another observation of neural anatomy at a later time. They cannot infer a vocabulary, a remembered listener, or a response to the first article simply because frightened audiences are ready to hear one.",
    "place": "Regional acoustic survey station",
    "category": "neural investigation"
  },
  {
    "id": "H076111",
    "arcId": "horror-v076-listening-post",
    "stage": 3,
    "branch": "continued",
    "headline": "A material supply route is damaged beneath the speculation",
    "body": "The old footage still shows the survey technician taking off the headphones and speaking plainly to a colleague. A later artery interdiction gives the regional response a concrete result unrelated to any supposed message in the survey recording. A living supply structure has been damaged. The event does not show whether neural anatomy understood the attack or what the organism intends next. Technical staff emphasize the physical result because speculation about thought has begun to crowd out useful planning. Its most relevant lesson is no longer about sound. It is about checking the source of an impression before allowing the impression to direct what people do.",
    "place": "Regional acoustic survey station",
    "category": "neural investigation"
  },
  {
    "id": "H076112",
    "arcId": "horror-v076-listening-post",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The next recorded intervention is a nuclear detonation",
    "body": "The earlier recording ends with the microphone being disconnected, cutting the sound abruptly while the picture continues. A later nuclear detonation is recorded in the theater. Commentators try to frame it as humanity answering the creature's supposed speech, and the survey institute again points out that no such speech was established. The detonation is an actual event; the imagined conversation is not. It is tempting to use that silence as a final image. The regional record offers no evidence that the organism has become silent, absent, or incapable of further activity. After the intervention, the need for observations is larger than the desire for an ending.",
    "place": "Regional acoustic survey station",
    "category": "neural investigation"
  },
  {
    "id": "H076113",
    "arcId": "horror-v076-reservoir-walk",
    "stage": 1,
    "branch": null,
    "headline": "The walking route becomes an access question",
    "body": "After visible anatomy is observed at the locality, a reservoir path steward removes a recreational route sign from its post. The sign tells walkers where they can complete a circuit, which is more than current observations establish. Water engineers ask for access information while responders discourage sightseers from approaching the observation area. The record does not prove contamination of the drinking supply or a body filling the reservoir. Those claims would require their own evidence. The steward folds the sign into a vehicle and finds muddy fingerprints on the back. It had usually been handled only for maintenance, in a world where a path could be called circular without qualification.",
    "place": "Affected reservoir locality",
    "category": "public works investigation"
  },
  {
    "id": "H076114",
    "arcId": "horror-v076-reservoir-walk",
    "stage": 2,
    "branch": null,
    "headline": "Feeding is later observed at the same locality",
    "body": "The path steward helps identify alternative approach descriptions without claiming that any route has been cleared. A later ecological feeding observation at the reservoir locality changes the practical meaning of the access restriction. The response team now needs to account for active feeding, not merely visible anatomy. People ask whether lowering the water would help. Engineers explain that a proposal is not an instruction and that the observed feeding does not establish every mechanism imagined for it. The removed walking sign remains in the vehicle. Its simple loop has become a record of an earlier recreational assumption, not a picture that can safely guide somebody around the current hazard.",
    "place": "Affected reservoir locality",
    "category": "public works investigation"
  },
  {
    "id": "H076115",
    "arcId": "horror-v076-reservoir-walk",
    "stage": 3,
    "branch": "continued",
    "headline": "Food denial is deployed in the wider theater",
    "body": "The path steward asks whether the old route sign should be returned and is told to wait for route information rather than infer safety from an operation elsewhere. A later food-denial deployment is completed in the region. Reservoir responders distinguish that theater-level operation from any claim that this particular water source was treated. The actual deployment creates a new practical fact for planners, while the locality's observed feeding and access restrictions still require their own assessment. A visitor complains that every notice now says less. The steward says the notices are meant to tell people what can be supported, not fill the blank space with optimism.",
    "place": "Affected reservoir locality",
    "category": "public works investigation"
  },
  {
    "id": "H076116",
    "arcId": "horror-v076-reservoir-walk",
    "stage": 3,
    "branch": "disrupted",
    "headline": "A detonation is recorded in the reservoir’s theater",
    "body": "The path steward turns the old sign face down when a passerby tries to read it through the vehicle window. A later nuclear detonation is recorded in the region. It does not by itself establish the condition of the reservoir, the treatment works, or the visible anatomy previously observed at the locality. Public works staff continue asking for current access and water information instead of issuing a reopening notice. The gesture is small but necessary. A route diagram can look like a promise even when it has been removed from its post. The newer intervention has not supplied the observations needed to make that promise again.",
    "place": "Affected reservoir locality",
    "category": "public works investigation"
  },
  {
    "id": "H076117",
    "arcId": "horror-v076-quarry-face",
    "stage": 1,
    "branch": null,
    "headline": "The quarry crew is asked about ground that has changed hands",
    "body": "A swarm victory has secured territory in the region, and quarry workers are asked what routes heavy vehicles could use if response operations need their service road. Foreman Imani brings drawings that describe rock faces and turning radii, not the current reach of the enemy. She refuses to mark a safe road merely because it was usable yesterday. A worker suggests the quarry walls would keep the organism out. The foreman asks which observation supports that claim. Stone feels permanent because people have spent so much effort cutting it. The regional result is a warning that familiar hardness is not the same as human control.",
    "place": "Regional quarry service road",
    "category": "territorial investigation"
  },
  {
    "id": "H076118",
    "arcId": "horror-v076-quarry-face",
    "stage": 2,
    "branch": null,
    "headline": "A later growth observation gives the loss a visible shape",
    "body": "A newer growth observation appears in the theater after the territorial loss. Quarry staff can discuss that visible anatomy without pretending the account places it inside their excavation. Imani asks the response liaison to distinguish the observed location from estimates of how the body might spread. The crew prepares machinery for movement if ordered, checking fuel and loading access. A trainee presses a palm against a cut stone sample on the workbench and says it is comforting that some things remain dead. Nobody mistakes the remark for a scientific conclusion. It is simply easier to imagine a boundary when one side does not appear capable of using the other.",
    "place": "Regional quarry service road",
    "category": "territorial investigation"
  },
  {
    "id": "H076119",
    "arcId": "horror-v076-quarry-face",
    "stage": 3,
    "branch": "continued",
    "headline": "An assault withdraws, but the old boundary is not restored",
    "body": "The trainee puts the stone sample back in its labeled box, leaving a dusty outline on the workbench. A later swarm withdrawal is recorded in the theater. Imani warns the crew that disengagement by an assault does not automatically return previously secured territory or clear the quarry's service road. The team needs current access information before moving heavy equipment. The response now has a change it can use in planning, but not a reversal that the earlier accounts never recorded. Workers begin revising possible movements rather than restarting ordinary extraction. A route can become worth investigating again without already being a place where a vehicle should go.",
    "place": "Regional quarry service road",
    "category": "territorial investigation"
  },
  {
    "id": "H076120",
    "arcId": "horror-v076-quarry-face",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Human consumption follows the territorial loss",
    "body": "Imani asks the crew to keep their contingency equipment together and stop making unassessed visits to retrieve tools from outlying work areas. A later witnessed consumption record adds human loss to the theater's sequence of secured ground and visible anatomy. It does not identify quarry workers or locate the event at their service road. The ordinary expense of leaving machinery behind still matters, but it no longer settles what risk to take. On the bench, the stone sample's dusty outline remains after the sample has been put away. A worker wipes around it and then through it, unwilling to leave a small absence looking like a deliberate memorial.",
    "place": "Regional quarry service road",
    "category": "territorial investigation"
  },
  {
    "id": "H076121",
    "arcId": "horror-v076-laundry-line",
    "stage": 1,
    "branch": null,
    "headline": "The aid laundry keeps the smallest garments separate",
    "body": "Salma pulls a damp sleeve straight on the aid laundry's line, then notices a bus ticket still inside the coat. She leaves it in the pocket until somebody can establish who owns it. The regional captivity report has brought volunteers with clothing and guesses about who will need it. A woman tries to set aside a child's jumper for a named family. Salma asks her to sort by size instead. They can prepare clean clothes now; identifying a family in captivity takes evidence they have not received. Steam from the drying room clouds the high windows. The workers open them a little, admitting cold air and the ordinary noise of a street.",
    "place": "Regional aid laundry",
    "category": "captivity investigation"
  },
  {
    "id": "H076122",
    "arcId": "horror-v076-laundry-line",
    "stage": 2,
    "branch": null,
    "headline": "A second custody observation lengthens the work",
    "body": "The second custody observation arrives while volunteers are folding the first dry bundles. Salma reads it twice, looking for anything that will help the laundry answer an actual request. The observation belongs to the same region, but its people cannot simply be counted as a second, separate group. Around her, volunteers continue the slower count of coats, blankets, usable shoes. A sorter suggests tying bundles with bright ribbon so they will look like gifts. Another says nobody should have to unwrap something to find out whether it fits. They use loose ties. The work has become a way to stay ready without making the waiting people perform gratitude for help they may never reach.",
    "place": "Regional aid laundry",
    "category": "captivity investigation"
  },
  {
    "id": "H076123",
    "arcId": "horror-v076-laundry-line",
    "stage": 3,
    "branch": "continued",
    "headline": "An escape is recorded, and the laundry waits for real requests",
    "body": "For a moment the laundry sounds like a room receiving guests: hangers knock together and someone calls for the clean blankets. News of people leaving custody has reached the region. Salma asks the volunteers to pause while the aid service finds out where assistance is needed. The escape account supplies no cause for the release and no arrival here. Bundles are prepared at the entrance rather than loaded into a vehicle bound for a guessed destination. The coat with the old ticket is dry now. Its owner remains unknown. A worker lays it on top of a stack so it will be easy to find if the right question finally comes.",
    "place": "Regional aid laundry",
    "category": "captivity investigation"
  },
  {
    "id": "H076124",
    "arcId": "horror-v076-laundry-line",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Consumption is documented while prepared clothes remain unused",
    "body": "A sorter brings the donated coat to Salma after hearing the consumption report. She asks whether there is any point keeping the ticket now. The loss is real, but it has supplied no answer about this coat's owner or the people in the earlier custody observations. Salma folds the ticket into an envelope and returns the coat to the usable stock. The laundry will keep preparing for people who may need it. Across the room, somebody has stopped the washing machine before the rinse is finished. Its low alarm repeats until a volunteer notices and starts it again. There are still small processes here that people can bring to a useful end.",
    "place": "Regional aid laundry",
    "category": "captivity investigation"
  },
  {
    "id": "H076125",
    "arcId": "horror-v076-open-shelter",
    "stage": 1,
    "branch": null,
    "headline": "The shelter removes the rope across its entrance",
    "body": "Teo kneels at the shelter entrance to unhook the crowd-control rope. It was meant to make a queue tidy; now it is something a person arriving in a hurry could fall over. News that people have left the organism's custody has prompted the shelter to prepare. Nobody knows whether those people will come here. A neighbor offers a blanket and asks that whoever receives it should not have to explain themselves first. Teo puts it within reach of the door. The empty space beyond the removed rope feels like an invitation. The staff's next task is to find out where invitations can become practical assistance, with transport and an actual place to receive it.",
    "place": "Regional reception shelter",
    "category": "civilian response investigation"
  },
  {
    "id": "H076126",
    "arcId": "horror-v076-open-shelter",
    "stage": 2,
    "branch": null,
    "headline": "An arrival is recorded without proving who escaped into it",
    "body": "Food containers begin accumulating on the shelter's small kitchen table. A completed arrival movement has been reported in the region, and neighbors assume it is the group from the escape account. Teo explains that the two groups have not been identified as the same people, then asks volunteers to label what they have brought so it can go wherever there is a confirmed need. One container is still warm enough to fog its lid. The shelter coordinator calls for reception information. Meanwhile the entrance stays clear, the blanket stays ready, and people find work that can be completed without waiting for the hopeful story to prove true.",
    "place": "Regional reception shelter",
    "category": "civilian response investigation"
  },
  {
    "id": "H076127",
    "arcId": "horror-v076-open-shelter",
    "stage": 3,
    "branch": "continued",
    "headline": "The receiving region gains a reinforcement commitment",
    "body": "A reinforcement movement gives the shelter coordinator someone new to ask about access and protection. Teo carries a trestle table outside for a scheduled public briefing, testing each leg on the uneven ground before allowing anyone to lean on it. The command has committed forces to the region; it has not promised a guard for this particular door. Neighbors discuss how supplies could be moved if the receiving location is elsewhere. The woman who brought the blanket offers her bags as well. Teo starts dividing the remaining stock into loads a person could actually carry. A possible task is becoming specific enough to prepare for, even while its destination remains unsettled.",
    "place": "Regional reception shelter",
    "category": "civilian response investigation"
  },
  {
    "id": "H076128",
    "arcId": "horror-v076-open-shelter",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Territorial loss threatens the place prepared to receive people",
    "body": "The table outside the shelter is brought in after news that the swarm has secured territory in the region. Staff need updated access instructions before they can make promises to people approaching the door. Teo folds the table slowly because one hinge traps fingers if hurried. The neighbor asks whether to take her blanket home for her own household. The coordinator says she should keep what her household needs, and together they separate borrowed items from donated ones. The earlier escape and arrival accounts have not answered where particular people are now. Inside the shelter, generosity has to become something more durable than a moment of relief: an arrangement people can sustain when they are frightened for themselves.",
    "place": "Regional reception shelter",
    "category": "civilian response investigation"
  },
  {
    "id": "H076129",
    "arcId": "horror-v076-crematorium",
    "stage": 1,
    "branch": null,
    "headline": "The mortuary worker sets the empty box aside",
    "body": "Elin moves an empty transport box out of the mortuary support room before the first family arrives. People have been consumed in the region, and a familiar box could suggest that remains are waiting to be returned. The service has no such recovery to offer. Families discuss the rites they can observe without a body while volunteers find extra chairs. Someone has brought flowers in a cooking jug, its handle darkened by years of use. Elin leaves it on the table. Unlike the official equipment, it makes no promise about what has been identified or retrieved. A visitor turns the jug so the handle faces the room, ready for whoever next needs to move it.",
    "place": "Regional mortuary support service",
    "category": "loss and science investigation"
  },
  {
    "id": "H076130",
    "arcId": "horror-v076-crematorium",
    "stage": 2,
    "branch": null,
    "headline": "Digestive research reaches the people dealing with loss",
    "body": "The question about recovery comes as soon as the digestive finding is mentioned. A family member asks Elin whether an organism that has difficulty with some food might return what it consumed. She finds a technical liaison to explain the research rather than allow that hope to grow inside the room. The confirmed weakness concerns digestion; it offers no reversal of the human loss. While they talk, a volunteer replaces the cooking jug with a vase and washes the borrowed vessel. Elin dries it for its owner. The ordinary act takes only a few minutes, and its complete, harmless restoration feels almost indecent beside what the visitor had been asking.",
    "place": "Regional mortuary support service",
    "category": "loss and science investigation"
  },
  {
    "id": "H076131",
    "arcId": "horror-v076-crematorium",
    "stage": 3,
    "branch": "continued",
    "headline": "The same digestive evidence reaches another command",
    "body": "Elin gives the waiting families the news that the digestive evidence has reached another command. The original observations have traveled through an actual delivered report, so another response institution can now consider how to use them. She does not try to make the transfer serve as consolation. A volunteer arranges chairs for a gathering about unresolved individual cases, leaving space near the exit for people who do not want to sit among strangers. The cooking jug has gone back to its owner. In its place the flowers lean against one side of the vase. Elin turns them toward the room before opening the door for the next family.",
    "place": "Regional mortuary support service",
    "category": "loss and science investigation"
  },
  {
    "id": "H076132",
    "arcId": "horror-v076-crematorium",
    "stage": 3,
    "branch": "disrupted",
    "headline": "A catastrophe enlarges the need for mourning without bodies",
    "body": "The chairs are rearranged again after confirmation of a separate mass-consumption event in the region. Elin asks volunteers to preserve space for private conversations even as the need for collective mourning grows. There are still individual cases awaiting identification, and those questions must not disappear beneath the scale of the new loss. The digestive finding remains part of the response's knowledge; it cannot answer every family here. A volunteer retrieves the transport box from storage to use as a stand. Elin asks for an ordinary table instead. Objects can tell stories without words, and nobody waiting in this room should be offered a story of recovery the service cannot deliver.",
    "place": "Regional mortuary support service",
    "category": "loss and science investigation"
  },
  {
    "id": "H076133",
    "arcId": "horror-v076-flour-silo",
    "stage": 1,
    "branch": null,
    "headline": "The grain handler asks which material was actually tested",
    "body": "Jori closes the silo's sample bins before the emergency discussion starts. Witnessed digestion has revealed a weakness in the region, and a grain cooperative is an obvious place for people to begin imagining a response. He asks which source was observed and what conditions mattered. The workers can move food; that experience does not make every crop interchangeable under the observed conditions. Flour dust gathers around the loading diagram while the technical team explains its findings. Jori brushes it away so the routes can be read. Whatever is proposed will compete with ordinary deliveries, and those deliveries already have people at the far end depending on the cooperative to finish them.",
    "place": "Regional grain handling cooperative",
    "category": "food countermeasure investigation"
  },
  {
    "id": "H076134",
    "arcId": "horror-v076-flour-silo",
    "stage": 2,
    "branch": null,
    "headline": "The original digestion accounts reach another command",
    "body": "The receiving command joins the cooperative's discussion with the same digestion observations the original investigators used. Their report has arrived, carrying knowledge the second institution did not previously possess. Jori asks what stores and access it has available. Workers begin examining possible loads instead of debating the finding as though agreement alone could apply it to a food source. A driver turns one proposed container sideways to show why it will not fit through the loading opening. They choose another. The change is almost embarrassingly simple after the long technical explanation, but it is the kind of problem that must be solved before knowledge travels the last distance into an actual operation.",
    "place": "Regional grain handling cooperative",
    "category": "food countermeasure investigation"
  },
  {
    "id": "H076135",
    "arcId": "horror-v076-flour-silo",
    "stage": 3,
    "branch": "continued",
    "headline": "The informed command completes a food-denial deployment",
    "body": "News that the receiving institution has completed its deployment reaches Jori between two ordinary dispatches. Workers ask whether the cooperative should hold its remaining stock for another request. He tells them to finish the confirmed human deliveries while the technical team determines what further work is needed. The completed intervention used real supplies and labor; its effect will depend on the organism's subsequent feeding. A driver waits while a damaged container is replaced with the one chosen during planning. Jori watches it pass cleanly through the opening. One operation has been carried out, and the next useful decision is still made among specific loads, actual needs, and the limited vehicles available.",
    "place": "Regional grain handling cooperative",
    "category": "food countermeasure investigation"
  },
  {
    "id": "H076136",
    "arcId": "horror-v076-flour-silo",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Feeding is observed after the warning has traveled",
    "body": "Suppliers call the cooperative when feeding is observed again in the region. Several assume the delivered warning must already have been followed by a failed operation. Jori asks the technical liaison to clarify the sequence: the receiving command obtained the finding, but no completed deployment is established in the current account. Workers continue preparing the material that could support one. A sample bin catches on its lid until somebody wipes flour from the rim. Jori waits for the closure to be checked before returning to the calls. The organism's difficulty is useful knowledge, but the source still has to be reached by people with a workable plan and enough supplies to carry it out.",
    "place": "Regional grain handling cooperative",
    "category": "food countermeasure investigation"
  },
  {
    "id": "H076137",
    "arcId": "horror-v076-quartermaster",
    "stage": 1,
    "branch": null,
    "headline": "The supply sergeant refuses an imaginary reserve",
    "body": "A reinforcement movement is recorded in the region, and supply sergeant Kellan explains to civilian volunteers why boxes prepared for one task cannot simply be promised to another. The volunteers have brought useful material, but the deployment still needs an actual supply chain. A driver asks whether the new formation means the theater is now defended enough. The sergeant answers that commitment and outcome are different things. At the loading point, a hand trolley has one wheel that sticks unless it is pulled backward. The crew works around the defect. Their planning is built from such tangible limitations, not from the impressive sound of reinforcements arriving in a briefing.",
    "place": "Regional field supply point",
    "category": "military logistics investigation"
  },
  {
    "id": "H076138",
    "arcId": "horror-v076-quartermaster",
    "stage": 2,
    "branch": null,
    "headline": "A swarm artery is damaged by a supplied action",
    "body": "Volunteers ask what can be done next, and the supply team starts with what is genuinely available. A later artery interdiction records an actual blow to a living supply route in the theater. Kellan uses the result to explain why stores matter without claiming that the enemy can no longer feed or move. The action happened because people could carry out a task with material support. The sticking trolley wheel finally receives attention because repeated improvisation has become more costly than a repair. Nearby, workers separate empty containers from loaded ones so that readiness cannot be exaggerated by the shape of a stack. An interruption has been earned; it has not made supplies infinite.",
    "place": "Regional field supply point",
    "category": "military logistics investigation"
  },
  {
    "id": "H076139",
    "arcId": "horror-v076-quartermaster",
    "stage": 3,
    "branch": "continued",
    "headline": "The human force retreats after the interdiction",
    "body": "The repaired trolley rolls more easily, which makes its operator unexpectedly angry: the small improvement arrived just when the larger task became harder. A later human retreat is recorded in the region. Kellan asks the supply volunteers to prepare for revised movement orders without assuming that every stock can be recovered or that the earlier artery strike achieved nothing. A successful local interruption can exist inside a worsening military position. The sergeant keeps the team focused on actual loads and destinations once confirmed. The retreat account establishes a movement, not a completed evacuation of this supply point or a verdict on every action that came before it.",
    "place": "Regional field supply point",
    "category": "military logistics investigation"
  },
  {
    "id": "H076140",
    "arcId": "horror-v076-quartermaster",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Secured enemy ground changes the supply problem",
    "body": "Kellan refuses to keep obsolete routes on the briefing board for reassurance. A later swarm victory secures territory in the theater. The field supply team must review which plans depend on human access to ground that may no longer be available. The earlier artery strike remains a real result, but it did not guarantee lasting control. Volunteers prepare containers so they can be moved if an assessed destination is provided. The trolley waits beside the stack, repaired and empty. Its usefulness is now conditional on the same thing as the reinforcements and the strike: people need actual access, actual stores, and time the regional outcome has made more uncertain.",
    "place": "Regional field supply point",
    "category": "military logistics investigation"
  },
  {
    "id": "H076141",
    "arcId": "horror-v076-border-bell",
    "stage": 1,
    "branch": null,
    "headline": "The bell ringer asks who the signal is for",
    "body": "Following a regional discovery, a community defense group considers using a large handbell to warn nearby households. Bell ringer Anik asks whether the pattern has been explained to everyone who would hear it. A signal is not useful merely because it is loud. Volunteers agree on a plain purpose and discuss how people with limited hearing would receive the same instruction. The organism sighting does not establish an attack on this village. It makes preparation reasonable without making every sound an emergency. Anik sets the bell on a folded cloth, muffling its accidental knock against the table. For the moment, preventing a false alarm is a real part of the work.",
    "place": "Regional boundary village",
    "category": "community defense investigation"
  },
  {
    "id": "H076142",
    "arcId": "horror-v076-border-bell",
    "stage": 2,
    "branch": null,
    "headline": "Neural capability changes the rumors around the bell",
    "body": "A volunteer tries the agreed pattern softly against a padded surface. A later neural observation in the theater leads to claims that the organism might understand the warning pattern or be drawn by it. Anik asks which observation supports either idea. The record establishes neural capability, not comprehension of the village's signal. The defense group keeps its warning plan focused on the people who actually know what to do when they hear it. It sounds almost apologetic. Nobody wants to abandon a practical human system because an enemy might have thoughts, and nobody can use the word neural to pretend those thoughts are known.",
    "place": "Regional boundary village",
    "category": "community defense investigation"
  },
  {
    "id": "H076143",
    "arcId": "horror-v076-border-bell",
    "stage": 3,
    "branch": "continued",
    "headline": "A witnessed roundup adds captivity to the regional warning",
    "body": "The cloth Anik used to muffle the bell lies beside it now, ready to carry it without an accidental ring. A later witnessed roundup records captivity in the theater. The village defense group revises its briefing to include that observed danger without claiming local residents are among those held. Anik insists that the bell remain attached to a specific instruction rather than become a general expression of panic. Volunteers check who has actually received the explanation. The warning system cannot prevent every outcome documented in the region. It can still give nearby people a shared action when a relevant instruction arrives, which is more useful than asking the sound itself to protect them.",
    "place": "Regional boundary village",
    "category": "community defense investigation"
  },
  {
    "id": "H076144",
    "arcId": "horror-v076-border-bell",
    "stage": 3,
    "branch": "disrupted",
    "headline": "An assault withdraws and the bell is not rung for an ending",
    "body": "Some volunteers propose ringing the bell in celebration, but Anik objects that they have only just taught households to treat it as a warning. A later swarm withdrawal is recorded in the region. The recorded disengagement also does not establish that the organism has left the theater or lost its neural capability. The defense group shares the actual result in words instead. A child asks to hold the bell, and an adult supports its weight while explaining why it must stay quiet for now. The community has a little more information and the same need to make its signals mean something dependable when the next real instruction comes.",
    "place": "Regional boundary village",
    "category": "community defense investigation"
  },
  {
    "id": "H076145",
    "arcId": "horror-v076-shell-work",
    "stage": 1,
    "branch": null,
    "headline": "The armor maker looks at living armor",
    "body": "A witnessed shell capability in the region reaches a workshop that repairs human protective equipment. Armorer Zia asks the response liaison not to compare it to a familiar plate without knowing its properties. The important observation is that the organism has protective anatomy, not that a human weapon has already been tested against it. On her bench, a damaged helmet waits for inspection. Its wearer had been able to remove it. The observed shell belongs to the body itself. Apprentices begin discussing seams and openings, then fall quiet when Zia asks which of those features was actually seen and which they added because their own equipment has them.",
    "place": "Regional protective-equipment workshop",
    "category": "anatomy investigation"
  },
  {
    "id": "H076146",
    "arcId": "horror-v076-shell-work",
    "stage": 2,
    "branch": null,
    "headline": "Human reinforcements face an observed protected body",
    "body": "An apprentice cleans the helmet's fastening and asks whether the organism's shell can be loosened in the same way. A later reinforcement movement is recorded in the theater. Zia prepares the workshop for requests from the responding forces while keeping the shell observation separate from untested claims about penetration. Equipment must be serviceable even when nobody can promise that a particular protective design answers the new threat. The armorer reminds him that removable equipment is their design, not an established property of the enemy. The reinforcement gives their work an immediate recipient. It does not make the familiar methods on the bench into a complete description of the body outside.",
    "place": "Regional protective-equipment workshop",
    "category": "anatomy investigation"
  },
  {
    "id": "H076147",
    "arcId": "horror-v076-shell-work",
    "stage": 3,
    "branch": "continued",
    "headline": "The defense defeats an assault without explaining every shell",
    "body": "A repaired fastening closes with a small click, and the apprentice tests it again before returning the helmet to its shelf. A later assault has been defeated in the region. Zia's apprentices want to know which weapon solved the shell problem. The event establishes a defeated attacking force, not a universal vulnerability of every protective organ previously observed in the theater. The workshop continues its inspections without engraving an unsupported lesson into the equipment. Human protection depends on knowing what was built and what happened to it. The regional victory matters, but it cannot supply every missing detail merely because people are eager to put the unknown inside a solved category.",
    "place": "Regional protective-equipment workshop",
    "category": "anatomy investigation"
  },
  {
    "id": "H076148",
    "arcId": "horror-v076-shell-work",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Nuclear force enters a campaign against living armor",
    "body": "Apprentices pack completed equipment for confirmed requests and leave the untested theories out of their labels. A later nuclear detonation is recorded in the theater. The workshop hears claims that the scale of the intervention makes the earlier shell observation irrelevant. Zia asks for current evidence before accepting that conclusion. The detonation does not identify every structure destroyed or prove that protective anatomy has ceased to exist throughout the region. The damaged helmet remains a particular object with an inspectable history. Beyond the workshop, the campaign is dealing with a body whose protection cannot be understood by assuming that enough force has made further looking unnecessary.",
    "place": "Regional protective-equipment workshop",
    "category": "anatomy investigation"
  },
  {
    "id": "H076149",
    "arcId": "horror-v076-conduit-canal",
    "stage": 1,
    "branch": null,
    "headline": "The canal engineer is shown a living connection",
    "body": "Pavel's canal crew has gathered around an ordinary gate mechanism when the confirmed conduit sighting is read. The organism has living supply connections in the region. One worker suggests using the crew's familiar method: find the junction and close it. Pavel asks where the junction is and what would hold a barrier there. They inspect their own mechanism while discussing it. Its bolts are visible; its loads were calculated; a person can reach the handle. The reported conduit offers no such convenient arrangement. A worker begins tracing possible approaches on the back of a maintenance sheet, then turns the page over when somebody mistakes those guesses for an assessed route.",
    "place": "Regional canal maintenance crew",
    "category": "anatomy investigation"
  },
  {
    "id": "H076150",
    "arcId": "horror-v076-conduit-canal",
    "stage": 2,
    "branch": null,
    "headline": "An artery strike gives the analogy a real interruption",
    "body": "The crew hears that a swarm artery has been struck while they are lifting their training gate back into place. For once the conversation concerns a completed interruption rather than something drawn on scrap paper. Pavel asks the response liaison where engineering support is actually needed. The earlier conduit sighting and the damaged artery have not been identified as the same physical connection. That matters to the next plan more than it matters to the first cheer. The gate slips slightly in its guides, and the workers stop talking long enough to settle it properly. They know how much can go wrong when a useful interruption is treated as a permanent arrangement nobody needs to watch.",
    "place": "Regional canal maintenance crew",
    "category": "anatomy investigation"
  },
  {
    "id": "H076151",
    "arcId": "horror-v076-conduit-canal",
    "stage": 3,
    "branch": "continued",
    "headline": "Feeding is seen again beyond the damaged route",
    "body": "Someone has left a single bold arrow across the crew's proposed work plan. Pavel rubs it out after the new regional feeding observation is discussed. The artery strike was real, but feeding is now witnessed elsewhere in the sequence, and the plan cannot assume one known connection explains the whole body. Workers redraw the access questions instead of the imagined internal route. At the practice channel, water collects in a corner after the main flow has been shut off. A trainee uses a sponge to remove it. He knows the channel is only their equipment, yet he looks back toward the plan while squeezing the sponge, thinking about how much a simple line leaves out.",
    "place": "Regional canal maintenance crew",
    "category": "anatomy investigation"
  },
  {
    "id": "H076152",
    "arcId": "horror-v076-conduit-canal",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The region loses ground after the supply interruption",
    "body": "The maintenance crew lowers the practice gate into storage as news comes that the swarm has secured territory in the region. Pavel removes an outdated approach from the work plan and asks for a current assessment. The earlier artery strike stays in the account; it did damage without preserving control of every surrounding place. Workers argue about whether to prepare the heavier tools for movement or leave them available for local tasks. The van cannot carry everything at once. Pavel has each load laid out where they can see its size. A supply problem that was discussed as anatomy yesterday has become a very human argument over tools, space, and routes.",
    "place": "Regional canal maintenance crew",
    "category": "anatomy investigation"
  },
  {
    "id": "H076153",
    "arcId": "horror-v076-mobile-brood",
    "stage": 1,
    "branch": null,
    "headline": "The recovery mechanic cannot separate vehicle from factory",
    "body": "A witnessed mobile-nursery capability in the region brings a new problem to the vehicle-recovery briefing. Mechanic Ada is used to equipment that can be towed away from the place where it was made. The observed anatomy combines movement with brood capacity, and the comparison to a damaged truck fails before she reaches the practical questions. The record does not show a particular birth or count the forms produced. It shows a capability that can travel. In the yard, a crane hook swings above an empty bay. Ada asks the crew to describe only what they could actually recover or obstruct, rather than imagine a factory obliged to remain at a fixed address.",
    "place": "Regional vehicle recovery yard",
    "category": "anatomy investigation"
  },
  {
    "id": "H076154",
    "arcId": "horror-v076-mobile-brood",
    "stage": 2,
    "branch": null,
    "headline": "Neural capability is later observed in the same theater",
    "body": "At the recovery yard, a trainee asks where a driver would sit inside the mobile nursery. A later neural observation adds another capability to the regional record. Ada cautions that this does not prove the neural anatomy belongs to the particular mobile nursery already reported. Nor does it reveal a shared intention behind their movements. The recovery crew has to plan around observed threats without building an invisible command system from an analogy to human industry. The question reveals how much of their ordinary work assumes a removable person inside a machine. Ada lowers the crane hook onto its stand. Outside the yard's familiar categories, production, movement, and control may not divide into parts her tools can separate.",
    "place": "Regional vehicle recovery yard",
    "category": "anatomy investigation"
  },
  {
    "id": "H076155",
    "arcId": "horror-v076-mobile-brood",
    "stage": 3,
    "branch": "continued",
    "headline": "A swarm assault disengages from the region’s fighting",
    "body": "A trainee begins checking the crane controls and finds comfort in a response that follows the lever immediately. A later swarm withdrawal is recorded in the theater. The vehicle-recovery crew asks whether any actual equipment retrieval task can now be assessed, but Ada refuses to infer that the mobile nursery has withdrawn with the recorded assault. The evidence does not link those particular bodies. Disengagement is useful information without being a disappearance of every observed capability. The recovery yard still contains machines that can be tested one function at a time. The regional threat remains a set of living observations whose connections must be demonstrated rather than assumed.",
    "place": "Regional vehicle recovery yard",
    "category": "anatomy investigation"
  },
  {
    "id": "H076156",
    "arcId": "horror-v076-mobile-brood",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Secured territory gives the traveling anatomy a darker context",
    "body": "The crane hook is secured so it cannot swing during transport if departure is ordered. A later swarm victory secures territory in the theater. The regional response must account for lost ground alongside its earlier observations of mobile brood capacity and neural anatomy, without claiming those capabilities caused this particular result. Ada asks the recovery crew to review movement plans for their own heavy equipment. Nobody knows whether there will be time or a usable route for every machine. The unsettling difference remains: human production depends on keeping workers, tools, and places connected, while one of the organism's observed capabilities can carry a part of its production with it.",
    "place": "Regional vehicle recovery yard",
    "category": "anatomy investigation"
  },
  {
    "id": "H076157",
    "arcId": "horror-v076-collector-rake",
    "stage": 1,
    "branch": null,
    "headline": "Sunlight falls on the wrong kind of power station",
    "body": "Ena lays a cracked solar panel across two trestles while the workshop examines the confirmed sighting of a collector crown. Its exposed membranes take in light and heat. The human equipment on the bench does something familiar with sunlight too, but the crown belongs to an organism using the surrounding world to support its body. An apprentice lifts the panel toward the window and asks whether shading the crown would help. Ena asks how anyone would reach it, cover it, and remain there. By the time they finish listing the practical questions, the sun has moved off the bench. The living structure has no attendant waiting beside it to explain what else it needs.",
    "place": "Regional solar maintenance workshop",
    "category": "anatomy investigation"
  },
  {
    "id": "H076158",
    "arcId": "horror-v076-collector-rake",
    "stage": 2,
    "branch": null,
    "headline": "The energy workshop makes room for the food researchers",
    "body": "The workshop's borrowed room now contains a food-response team as well as the electricians. Witnessed digestion has established a weakness in the region, and the team spreads out its source conditions beside Ena's damaged panel. Someone suggests the crown might compensate by taking more sunlight. The researchers have not measured that connection. Their immediate question is whether a supplied team can reach the affected food source. Ena moves the panel to make space. An apprentice gathers the loose screws in a saucer, careful not to mix broken parts with usable ones. Outside the window, afternoon light still looks like a free and innocent thing to give away.",
    "place": "Regional solar maintenance workshop",
    "category": "anatomy investigation"
  },
  {
    "id": "H076159",
    "arcId": "horror-v076-collector-rake",
    "stage": 3,
    "branch": "continued",
    "headline": "Work is finished at the food source; watching begins",
    "body": "Ena lets the food-response team use the workshop sink to wash up after news of its completed deployment. The institution that established the weakness has carried out an operation, with the material and work that entails. An apprentice asks whether to put the cracked panel back on the central bench. The team wants the room a little longer to plan further observation: deploying the treatment is only the beginning of learning what the organism eats afterward. Ena leaves the space available. She hangs the panel on the wall instead, its dark cells beside a drawing of the exposed collector membranes. Two ways of taking power from daylight, supporting lives now opposed to one another.",
    "place": "Regional solar maintenance workshop",
    "category": "anatomy investigation"
  },
  {
    "id": "H076160",
    "arcId": "horror-v076-collector-rake",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The panel is set down before the account ends",
    "body": "The consumption account is read aloud while Ena is carrying the repaired panel toward the door. She lowers it before the reader finishes. People have been consumed in the region; there are no names in the account for the workshop to pass to waiting families. The food researchers leave their proposed demonstration on the table and help clear space for the next emergency briefing. Above them, the drawing of the collector crown is still pinned beside the window. The membranes seem almost decorative in the slanting light. Ena asks someone to take the drawing down from the glass. She needs to see the road outside without looking through a picture of what is feeding on their world.",
    "place": "Regional solar maintenance workshop",
    "category": "anatomy investigation"
  },
  {
    "id": "H076161",
    "arcId": "horror-v076-feeder-kitchen",
    "stage": 1,
    "branch": null,
    "headline": "The cook hears a feeding organ described",
    "body": "Miro scrapes peelings into the kitchen bin while a confirmed feeder sighting is described over the radio. The organ's name arrives among pots, chopping boards, and people waiting to eat, making the ordinary work feel briefly unfamiliar. A volunteer stops beside the bin and asks whether its contents should be handled differently. Miro seeks actual disposal guidance and keeps the meal moving. The kitchen cannot feed people by turning every object into a symbol of the threat. He lifts a lid to check the pot, and steam fills the space between him and the radio. The observed feeding anatomy belongs to the same region. The hunger waiting in this room still belongs to people.",
    "place": "Regional communal kitchen",
    "category": "anatomy investigation"
  },
  {
    "id": "H076162",
    "arcId": "horror-v076-feeder-kitchen",
    "stage": 2,
    "branch": null,
    "headline": "A delivered report gives the response a specific digestive finding",
    "body": "The technical liaison finds Miro at the serving hatch. A delivered field report has given the response command knowledge of a digestive vulnerability, and volunteers want to know whether the kitchen should change what it does. The liaison keeps the finding tied to its observed source conditions. It is no instruction to improvise treatments in household food. Miro passes the ordinary disposal guidance to the volunteer by the bin and asks for more clean containers. The kitchen continues its own feeding while an informed command considers a different task. At the hatch, somebody has been waiting with an empty bowl through the whole explanation. Miro apologizes for the delay and fills it.",
    "place": "Regional communal kitchen",
    "category": "anatomy investigation"
  },
  {
    "id": "H076163",
    "arcId": "horror-v076-feeder-kitchen",
    "stage": 3,
    "branch": "continued",
    "headline": "The informed institution finishes an actual deployment",
    "body": "The liaison returns with confirmation that the informed institution has finished its food-denial operation. Miro gives the news to the kitchen volunteers while they are washing the last of the meal containers. They ask how much stock should be held if further supplies are requested. He wants a specific request before taking food out of the next meal. The intervention's eventual effect still needs observation. A lid rattles on the stove and a volunteer lowers the heat without interrupting the discussion. Here, that small change has an immediate visible result. The larger response has completed actual work as well, but the kitchen must keep meeting the needs already standing at its hatch.",
    "place": "Regional communal kitchen",
    "category": "anatomy investigation"
  },
  {
    "id": "H076164",
    "arcId": "horror-v076-feeder-kitchen",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Evacuation is recorded while the kitchen is still serving",
    "body": "Empty containers appear at the serving hatch after news of a regional evacuation departure. People ask Miro what food would travel if the kitchen receives an instruction to move. He starts a practical list with the volunteers: lids that seal, loads that can be lifted, things that cannot be left warm indefinitely. The departure account has not assigned this group a route or placed anyone from the kitchen aboard transport. The earlier digestive warning remains with the response command. Miro keeps the current meal going while the planning continues around it. A room full of people cannot postpone needing food until the region settles whether the room will still be available tomorrow.",
    "place": "Regional communal kitchen",
    "category": "anatomy investigation"
  },
  {
    "id": "H076165",
    "arcId": "horror-v076-furnace-glow",
    "stage": 1,
    "branch": null,
    "headline": "The foundry instructor rejects an industrial resemblance",
    "body": "Sol stops the foundry tour before switching on the demonstration unit. Visitors have arrived after a furnace capability was observed in the organism, expecting the machinery to explain it. He shows them the cold chamber, the controls, and the emergency stop, then asks which equivalent parts have actually been seen in the living structure. The room quiets. A worker puts the unused gloves back beside the unit. The visitors can still learn how people handle dangerous processes, but the familiar name on the anatomy has brought them further than the observation will support. Through an open doorway, the ordinary yard looks suddenly preferable: tools, materials, and people with separate edges.",
    "place": "Regional foundry training yard",
    "category": "anatomy investigation"
  },
  {
    "id": "H076166",
    "arcId": "horror-v076-furnace-glow",
    "stage": 2,
    "branch": null,
    "headline": "Human consumption is later observed in the theater",
    "body": "A worker unrolls the foundry's old process diagram during the consumption account. She wants somewhere to put the terrible thing they are hearing. Sol asks her to leave the paper blank beside it. People have been consumed in the region, but nobody has followed their passage through the furnace anatomy observed earlier. The workers stand around the empty space, able to recognize why they wanted a drawing and unable to make one honestly. Someone notices that the demonstration gloves have been left where a trainee could assume they were inspected. They are moved to the correct place. Ordinary care continues, with less confidence that knowing a process means being able to interrupt it.",
    "place": "Regional foundry training yard",
    "category": "anatomy investigation"
  },
  {
    "id": "H076167",
    "arcId": "horror-v076-furnace-glow",
    "stage": 3,
    "branch": "continued",
    "headline": "An assault is defeated, and the anatomy remains an open question",
    "body": "The workshop door opens and a worker calls in the news: an assault has been defeated in the region. Sol goes out to hear the details with everyone else. They speak more loudly than they have all afternoon. Inside, the cold demonstration unit remains where it was, and the furnace anatomy in the earlier observation has not been specifically identified among the destroyed tissue. Sol leaves a requested technical discussion on the schedule rather than mark the question settled. A trainee finally finishes inspecting the gloves. One small object is cleared for its ordinary use. The larger victory gives the yard relief, while the work of understanding what was seen must continue.",
    "place": "Regional foundry training yard",
    "category": "anatomy investigation"
  },
  {
    "id": "H076168",
    "arcId": "horror-v076-furnace-glow",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The training machine stays cold",
    "body": "Sol is cleaning the demonstration unit when the new consumption account arrives. This is another completed event after the earlier human loss, and its scale stops work in the yard. He puts away the gloves and opens the room for emergency coordination. Workers carry chairs through the door, leaving the exits clear. The old process diagram has begun to look like an explanation of the creature's interior, so Sol rolls it up. The observed furnace and the people consumed belong to the account, but their internal connection has never been traced. On the silent human machine the emergency stop remains bright and reachable. Everyone entering looks at it before choosing a chair.",
    "place": "Regional foundry training yard",
    "category": "anatomy investigation"
  },
  {
    "id": "H076169",
    "arcId": "horror-v076-supply-boat",
    "stage": 1,
    "branch": null,
    "headline": "The boatbuilder checks the seam above the waterline",
    "body": "Earlier footage from a boatbuilding demonstration shows a craftsperson testing a hull seam with a thumb. The regional marine sighting has made supply coordinators study ordinary vessels with an urgency the film never anticipated. A sound hull still matters, but it does not establish that a route over observed living anatomy is safe. The craftsperson talks about a leak that begins above the waterline and becomes serious when the boat is loaded. That conditional danger is familiar to crews. The new regional threat is not. Coordinators ask what can actually be observed from shore or aboard before a supply need is turned into an unassessed crossing.",
    "place": "Marine supply coordination region",
    "category": "maritime logistics investigation"
  },
  {
    "id": "H076170",
    "arcId": "horror-v076-supply-boat",
    "stage": 2,
    "branch": null,
    "headline": "A feeding frontier is cut back in the marine theater",
    "body": "The earlier hull demonstration remains useful for the work it actually shows. On screen, the craftsperson presses the seam once more and explains how a small weakness changes under load. A later feeding-frontier interdiction records a real supplied response in the region. Maritime coordinators discuss whether the interruption can support further observation of potential routes, not whether every supply boat should immediately sail. The patrol result has its own conditions and cannot certify a vessel's whole passage. Communities needing supplies are entitled to hear that something concrete happened. They are also entitled not to have the urgency of their need mistaken for evidence that the water between them is now safe.",
    "place": "Marine supply coordination region",
    "category": "maritime logistics investigation"
  },
  {
    "id": "H076171",
    "arcId": "horror-v076-supply-boat",
    "stage": 3,
    "branch": "continued",
    "headline": "A fresh marine sighting follows the interdiction",
    "body": "A distinct, later marine observation is recorded after the feeding-frontier strike. It confirms regional presence at a later moment without establishing that the damaged tissue repaired itself or identifying the exact body seen before. Supply coordinators keep the interruption and the new sighting together when considering routes. The old boatbuilding film ends with the craftsperson stepping away so the hull can be inspected by someone else. Confidence there comes from an object that can be examined along its seams. The marine emergency offers no comparably complete inspection. A successful strike and an ordinary tide still cannot carry a safe-conduct beneath a boat that needs to reach another shore.",
    "place": "Marine supply coordination region",
    "category": "maritime logistics investigation"
  },
  {
    "id": "H076172",
    "arcId": "horror-v076-supply-boat",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Swarm control gains ground in the marine theater",
    "body": "The old hull film shows a boat built to separate human space from water with a thin, inspectable skin. A later swarm victory secures territory in the marine region. The supply problem now includes a control change as well as the earlier sighting and interdiction. Coordinators do not infer the condition of every island, landing, or vessel from that result. They need specific access information before moving people or goods. Its craftsperson is not shown sailing into the present emergency. The current account offers a real territorial loss, and the sight of that careful earlier work makes clear how much ordinary travel depends on boundaries the living sea no longer promises to respect.",
    "place": "Marine supply coordination region",
    "category": "maritime logistics investigation"
  },
  {
    "id": "H076173",
    "arcId": "horror-v076-airfield-steps",
    "stage": 1,
    "branch": null,
    "headline": "The ground handler keeps the stairs unclaimed",
    "body": "The first volunteer to reach the mobile stairway begins sweeping its steps. Others gather around him and discuss how many people could leave by air. Asha, the ground handler, asks who has a confirmed flight. Nobody answers. A sighting has brought the region's transport questions into the airfield yard, where equipment makes possibilities look more solid than they are. A child climbs the lowest step and is called back. Asha accepts the cleaning work, then secures the stairs against movement while fuel and access arrangements are checked. The open sky supplies a powerful temptation: somewhere above the roads, people imagine, the route must already be clear.",
    "place": "Regional civilian airfield",
    "category": "evacuation investigation"
  },
  {
    "id": "H076174",
    "arcId": "horror-v076-airfield-steps",
    "stage": 2,
    "branch": null,
    "headline": "A departure is recorded, but it is not this imagined flight",
    "body": "Asha takes a destination sign off the stairway and places it behind the counter. The evacuation departure reported from the region has its own organized movement; the airfield has no confirmation that it is an aircraft service here. Putting a destination above the steps had drawn a queue immediately. Volunteers are annoyed at losing that visible sign of progress. Asha asks them to prepare the loading area instead, work that will matter if a real assignment arrives. A parent explains to a child why cleaning the stairs was useful even though they cannot climb them yet. The explanation is patient. The parent keeps glancing toward the empty part of the apron.",
    "place": "Regional civilian airfield",
    "category": "evacuation investigation"
  },
  {
    "id": "H076175",
    "arcId": "horror-v076-airfield-steps",
    "stage": 3,
    "branch": "continued",
    "headline": "Retreat adds pressure to an airfield without a promised flight",
    "body": "Retreat news reaches the airfield while workers are removing loose equipment from a possible loading area. They finish the task faster after hearing it. Asha fields requests for a flight that urgency alone cannot create, asking the response command for revised access information. The passenger stairs are rolled into position for readiness and secured there. Beyond them, the empty apron offers a broad view of nothing happening. A volunteer suggests opening another queue so families will be organized if called. Asha asks them to organize a reliable information point first. People need somewhere to take their questions without being made to stand in the shape of a departure nobody can yet provide.",
    "place": "Regional civilian airfield",
    "category": "evacuation investigation"
  },
  {
    "id": "H076176",
    "arcId": "horror-v076-airfield-steps",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Reinforcement arrives in the regional plan, not as a passenger aircraft",
    "body": "The airfield receives news of a reinforcement movement and immediately asks what support task, if any, has been assigned to it. Asha makes room for the command's answer before letting volunteers interpret the movement as a passenger service. The earlier evacuation departure remains a separate operation. Outside, the swept stair treads are drying in the light. A parent lets the child who tried to climb them help carry a small bag to a shaded waiting place. There is practical work for nearly everyone if it is described honestly. Asha walks the loading area once more, preserving an empty space that could become useful without letting its emptiness masquerade as a promise.",
    "place": "Regional civilian airfield",
    "category": "evacuation investigation"
  },
  {
    "id": "H076177",
    "arcId": "horror-v076-market-awning",
    "stage": 1,
    "branch": null,
    "headline": "The market traders loosen the knots",
    "body": "A swarm victory secures territory in the region while market traders discuss whether to keep their ordinary stalls open. Vendor Pia asks them to loosen the awning knots enough that the cloth can be removed quickly if needed, without leaving it unsafe in the wind. The regional control change does not establish that this market has fallen. People still need its food and supplies, but routes and access can no longer be treated as background details. A customer asks whether prices will change because of the news. Pia looks at the goods already on her table and says their price is marked. She cannot price a delivery that has not arrived.",
    "place": "Regional street market",
    "category": "territorial civilian investigation"
  },
  {
    "id": "H076178",
    "arcId": "horror-v076-market-awning",
    "stage": 2,
    "branch": null,
    "headline": "Human consumption enters the traders’ briefing",
    "body": "A trader keeps tying the awning knot tightly out of habit, then loosens it again. A later witnessed consumption record adds human loss to the theater's territorial change. Pia asks traders to stop identifying missing customers as victims on the strength of the regional account alone. They need actual names before making that claim. The market's practical discussion becomes shorter: which routes are verified, which supplies are already here, and how much can be carried if closing is required. The work is ordinary and no longer automatic. The region has a documented loss, while every person still at the stalls must decide what to do without inventing the details the account does not contain.",
    "place": "Regional street market",
    "category": "territorial civilian investigation"
  },
  {
    "id": "H076179",
    "arcId": "horror-v076-market-awning",
    "stage": 3,
    "branch": "continued",
    "headline": "A defensive victory reaches a market that still has obligations",
    "body": "A volunteer helps retie an awning after a gust works it loose, using a knot that can be released quickly without becoming unreliable. A later assault has been defeated in the theater. The market traders hear requests to remain open longer, but Pia asks for current route and access information before treating the victory as a restoration of ordinary trade. The earlier territorial loss has not been automatically reversed, and the human loss remains. Customers still need goods they can actually obtain. The market is trying to do the same thing at a larger scale: remain useful without fastening itself to an assurance the latest battle result did not provide.",
    "place": "Regional street market",
    "category": "territorial civilian investigation"
  },
  {
    "id": "H076180",
    "arcId": "horror-v076-market-awning",
    "stage": 3,
    "branch": "disrupted",
    "headline": "A later arrival creates new needs without identifying old customers",
    "body": "The awnings remain easy to release, and a vendor starts packing a reserve of containers rather than decorative stock. A later completed displacement movement into the theater is recorded. Traders discuss possible new demand while keeping the arrivals separate from the earlier consumption record and the names of absent customers. The sequence does not identify who has returned or who has been reunited. Pia asks for verified reception requests before setting supplies aside for an imagined crowd. The market's role has changed from preserving routine to meeting needs that may move. A real arrival has occurred somewhere in the regional account; useful help still requires learning where the people actually are.",
    "place": "Regional street market",
    "category": "territorial civilian investigation"
  },
  {
    "id": "H076181",
    "arcId": "horror-v076-isolation-ward",
    "stage": 1,
    "branch": null,
    "headline": "The isolation trainer removes a reassuring label",
    "body": "Noor peels a practice label from the training-site door while volunteers arrive. It says cleared, and somebody walking past could mistake it for an actual assessment. A hidden body has been isolated in the region. The response team wants people to learn careful access procedures before offering help at restricted places. Noor has them carry ordinary equipment through a supervised transfer point, stopping whenever a movement cannot be explained. A volunteer watches another person's hands too closely and asks a fearful question about imitation. Noor brings the discussion back to the observed hazard and the task. The clean patch left by the label is still visible above the handle.",
    "place": "Regional isolation training site",
    "category": "concealment and anatomy investigation"
  },
  {
    "id": "H076182",
    "arcId": "horror-v076-isolation-ward",
    "stage": 2,
    "branch": null,
    "headline": "Neural anatomy gives the isolation briefing another unknown",
    "body": "Halfway through the transfer exercise, the group receives the report of neural anatomy in the region. Questions immediately turn toward what the isolated body might have intended. Noor asks which observed structure the questions refer to; the neural observation has not identified the body isolated earlier. The volunteers resume the exercise with their theories unresolved. One person moves a box before the receiver is ready, and they stop to discuss the risk that actually happened in front of them. Outside, someone tries the doorway bearing the clean patch where the old label had been. Noor goes to explain the current access arrangements in person rather than allow an absent sign to answer.",
    "place": "Regional isolation training site",
    "category": "concealment and anatomy investigation"
  },
  {
    "id": "H076183",
    "arcId": "horror-v076-isolation-ward",
    "stage": 3,
    "branch": "continued",
    "headline": "A digestive limitation replaces speculation with a usable question",
    "body": "The food investigators borrow a corner of the training area after establishing a digestive vulnerability in the region. They need to discuss how a team could approach the relevant source under protection. Noor's volunteers practice the equipment transfer with the proposed load, discovering that one container is awkward to grip through their working gloves. They change its handles. The observation of a weakness has produced an immediate practical problem, and this one can be tested without inventing the organism's intentions. At the door, Noor replaces the old practice sign with current access information. Nobody calls the whole emergency understood. They have found a better way to carry something they may actually be asked to use.",
    "place": "Regional isolation training site",
    "category": "concealment and anatomy investigation"
  },
  {
    "id": "H076184",
    "arcId": "horror-v076-isolation-ward",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Consumption is documented beyond the isolation result",
    "body": "News of witnessed human consumption interrupts the transfer exercise. The volunteers look toward the area where the hidden-body isolation was discussed, but the account has not linked that body to the loss. Noor moves them away from the doorway so people seeking information can enter without passing through the practice barrier. The improved container handles are still on the workbench. They mattered before the news and may matter again. A volunteer asks whether to finish the exercise. Noor says they will first find out what work is now requested. The scene has become harder to bear precisely because its small precautions remain useful inside an emergency they cannot make small.",
    "place": "Regional isolation training site",
    "category": "concealment and anatomy investigation"
  },
  {
    "id": "H076185",
    "arcId": "horror-v076-night-bakery",
    "stage": 1,
    "branch": null,
    "headline": "The baker leaves the outside light on for the delivery crew",
    "body": "A regional consumption report reaches a night bakery while dough is being divided for the next shift's deliveries. Baker Sio asks the driver to check the actual route briefing rather than assume that an empty road is a safe one. The loss record does not identify anyone on the bakery's staff. It has nevertheless changed how long people look through the door before opening it. A worker keeps dusting flour onto a surface already white, then notices and stops. The ovens follow their ordinary schedule because dough cannot be asked to wait for certainty. Outside, the delivery light marks an entrance, not a protected place beyond the dark.",
    "place": "Regional night bakery",
    "category": "civilian endurance investigation"
  },
  {
    "id": "H076186",
    "arcId": "horror-v076-night-bakery",
    "stage": 2,
    "branch": null,
    "headline": "Retreat reaches the night shift before a revised route does",
    "body": "A loaf cracks as it cools, a tiny dry sound that makes someone turn toward the door. A later human retreat is recorded in the theater. The bakery pauses unverified deliveries while Sio asks which routes, if any, have current clearance. The retreat does not tell them the condition of each street or mean that bread can stop being needed. Workers discuss what can be distributed locally if that becomes the confirmed task. Nobody calls the noise evidence of the organism. The night shift is learning how ordinary senses become unreliable guides when every interruption is expected to carry a catastrophe into the room.",
    "place": "Regional night bakery",
    "category": "civilian endurance investigation"
  },
  {
    "id": "H076187",
    "arcId": "horror-v076-night-bakery",
    "stage": 3,
    "branch": "continued",
    "headline": "A defensive success comes while the bread is cooling",
    "body": "Workers wrap the finished bread so it remains useful while they wait. A tray is set near the doorway and moved back when someone realizes it narrows the exit. A later assault has been defeated in the region. Sio asks the driver to obtain updated route information before restarting deliveries; the victory is not a road clearance or a reversal of every earlier loss. The bakery's obligations continue at the scale of reachable people and actual goods. Relief changes the room's conversation, but not the requirement to know where a vehicle can go. Outside, the delivery light still illuminates only the small patch of ground it was built to show.",
    "place": "Regional night bakery",
    "category": "civilian endurance investigation"
  },
  {
    "id": "H076188",
    "arcId": "horror-v076-night-bakery",
    "stage": 3,
    "branch": "disrupted",
    "headline": "Mass loss arrives in the briefing before daylight",
    "body": "Sio turns off the bakery's promotional display but keeps the work area lit. A later catastrophe record documents mass human loss in the theater. The response now needs whatever practical help can be safely provided, not a display pretending the day is ordinary. The regional loss does not identify individual customers or establish that every delivery destination is gone. Workers keep the finished bread usable while verified requests are sought. One of them starts to count the loaves and loses their place. They begin again together. The count matters because it concerns something they actually have, even when the larger number in the briefing has become almost impossible to imagine.",
    "place": "Regional night bakery",
    "category": "civilian endurance investigation"
  },
  {
    "id": "H076189",
    "arcId": "horror-v076-last-footbridge",
    "stage": 1,
    "branch": null,
    "headline": "The bridge keeper asks people to cross without stopping",
    "body": "Vale catches the front wheels of a shopping trolley at the footbridge threshold and helps its owner lift them over. Behind them, sightseers have stopped to search the water and banks for the organism described in a regional feeding account. The bridge keeper asks them to keep moving. Nobody has located the feeding directly beneath this crossing; the immediate obstruction is the people watching for it. A second volunteer takes position at the far end so pedestrians will not meet in the narrowest part. The trolley rolls away. For a moment the bridge works exactly as it should, and Vale tries to preserve that small, useful arrangement against the pull of everyone's attention elsewhere.",
    "place": "Regional footbridge approach",
    "category": "ecological and territorial investigation"
  },
  {
    "id": "H076190",
    "arcId": "horror-v076-last-footbridge",
    "stage": 2,
    "branch": null,
    "headline": "A regional evacuation departure changes the questions at the bridge",
    "body": "The evacuation report brings a new question to the bridge: is this the way people are supposed to go? Vale has received no instruction joining the regional departure to this crossing. The volunteers pass on only the directions that have actually been confirmed. While they wait, one files down the snag that caught the shopping trolley. The work makes a thin metallic sound under the conversations. People keep asking which direction is safer, and Vale keeps seeking an answer from the response liaison. The bridge offers two ends with a visible distance between them. The routes beyond those ends have become harder to describe than the volunteers' whole familiar task.",
    "place": "Regional footbridge approach",
    "category": "ecological and territorial investigation"
  },
  {
    "id": "H076191",
    "arcId": "horror-v076-last-footbridge",
    "stage": 3,
    "branch": "continued",
    "headline": "A feeding frontier is struck while the crossing stays conditional",
    "body": "A volunteer runs the empty trolley over the repaired threshold. Its wheels pass cleanly this time. As they try it again, news arrives that a supplied patrol has cut back an exposed feeding frontier in the region. Vale asks whether the interruption changes any current route instructions. The response has achieved something real, while the bridge team has achieved something smaller and directly inspectable. They can now help people cross without the old snag. A woman waiting with bags asks if she should hurry. Vale tells her what the present local instruction says, rather than use the welcome military news to guess the rest of a journey neither of them can see.",
    "place": "Regional footbridge approach",
    "category": "ecological and territorial investigation"
  },
  {
    "id": "H076192",
    "arcId": "horror-v076-last-footbridge",
    "stage": 3,
    "branch": "disrupted",
    "headline": "The theater loses ground beyond the narrow crossing",
    "body": "The file is still on the railing when the regional loss is announced: the swarm has secured territory. Vale pockets the tool so it will not be left behind if the bridge team is told to move. Volunteers stop repeating an earlier route instruction while the liaison checks whether it remains valid. The threshold repair is still useful. A trolley can still cross it more easily. Around that small improvement, the ground described by the wider reports has changed hands, and the bridge keeper cannot make the difference disappear by concentrating harder on the bridge. People wait at the approach with their bags. Nobody sits down, although there is a bench beside them.",
    "place": "Regional footbridge approach",
    "category": "ecological and territorial investigation"
  }
];
