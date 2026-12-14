import {CREATURE_V077_HORROR_PASSAGES} from './creature-horror-v077-content.js';

// Editorial replacements only. Stable passage/source IDs and native gates remain unchanged.
// The v0.77 module stays immutable; contentId identifies the revised presentation.
const replacements = {
  "cortex": [
    [
      "Uncovered cortex",
      "The cortical ridges are broad and rounded, packed so closely that the clefts between them disappear into shade. Wet tissue shows along each rim. Across the site the same folding continues, with no enclosing skull and no single head-sized portion that could be called the brain. All of it belongs to the anatomy you grew."
    ],
    [
      "Deep folds",
      "Each ridge of cortex has two sides pressed against the neighboring folds. The exposed crests account for only part of the tissue; the rest is fitted down into the narrow spaces between them. You grew this neural mass from your own material. It has the close-packed softness of a brain at the scale of ground."
    ],
    [
      "The cortical surface",
      "The mature cortex has a low, uneven surface. Rounded crests give way to deep clefts, then rise again into another bank of neural tissue. A person could recognize the kind of organ from a small portion of its shape. The rest of the site is occupied by more of it, exposed to the same open world."
    ]
  ],
  "senses": [
    [
      "The receiving folds",
      "The sensory mantle presents its inner surfaces outward. Its layers lie close together, their margins folded back enough to expose the receiving flesh. Along the whole extent there is no face, no brow or socket to gather the anatomy into a familiar expression. The sensitive surface continues beyond any such arrangement."
    ],
    [
      "Open sensory tissue",
      "The mantle is thickest where its folds overlap. Their exposed edges have the soft, close texture of an organ normally enclosed by a body. Here each layer offers more receiving surface to the outside. The anatomy occupies the site openly, with its receptive parts spread through the tissue instead of gathered into a pair of eyes."
    ],
    [
      "Across the mantle",
      "At the margin, the sensory tissue turns back on itself in a heavy fold. The same layered structure continues inward across the mature organ. More flesh underlies the exposed surfaces, and more receiving tissue occupies the spaces between them. There is no outer face beyond which the sensitive parts begin; they are already outside."
    ]
  ],
  "predation": [
    [
      "Folded muscle",
      "The capture tissue rests with its thick muscular layers laid against one another. At their meeting edges, narrow dark spaces lead into the folded mass. The broad outer surface covers an interior made from more muscle. The resting anatomy has the enclosing shape of a grasp even before it is put to use."
    ],
    [
      "The grasp at rest",
      "The outer mantle is broad, but the muscle gathers inward beneath it. Its folded sides face one another across a confined space. In that arrangement the thickness matters as much as the opening: the enclosing parts are flesh all the way through. The organ is at rest, with the muscular interior concealed beneath its outer layers."
    ],
    [
      "The inward surfaces",
      "The hunting organ has an outside that could be mistaken for a continuous stretch of terrain. Along the folds, that surface turns inward. Beneath it lie the opposed muscular faces of the capture anatomy, close together and weighted with the bulk above them. Their resting arrangement contains the space the organ was grown to close."
    ]
  ],
  "repair": [
    [
      "Young tissue at the wound",
      "Replacement flesh occupies part of the damaged anatomy. It lies against the older tissue along the repair margin, filling space without yet completing the mature structure. The two ages of flesh share the same outline. The organ remains under repair where they meet."
    ],
    [
      "The unfinished repair",
      "The surviving organ surrounds a younger mass of tissue. The old anatomy retains its established arrangement beside flesh that still has development ahead of it. Both must be sustained in the meantime. The replacement already occupies the wound, although it cannot yet carry the work that belongs to the missing mature tissue."
    ],
    [
      "Along the repair margin",
      "At the edge of the repair, old and new flesh lie against one another. The replacement has material weight inside the organ before it has a mature role there. It fills some of the space left by injury, contained within the surviving anatomical shape. The replacement tissue still has to mature within that shape."
    ]
  ],
  "consumed": [
    [
      "After intake",
      "The people had been consumed. Their bodies had supplied material to the organism, and the feeding had ended their separate lives. Beyond the intake, that material belonged to the same physical mass as the rest of the body."
    ],
    [
      "Material from the dead",
      "Consumption had broken the human bodies down into material the organism could use. The people were dead. What remained belonged to a larger body with its own arrangement of surfaces and interiors, none of them a place of captivity from which those people could return. Their former separation had ended at the feeding."
    ],
    [
      "The consumed bodies",
      "Before consumption, each human body had contained one life within its own skin. The feeding ended those lives and took their material into the organism. Whatever shape that material later helped to support, it did not retain the people as smaller bodies inside it. The loss was already complete when the account was made."
    ]
  ],
  "incorporated": [
    [
      "Living neural material",
      "After incorporation, human neural tissue had remained alive as part of the organism. The separate bodies and independent identities had ended. Living material extended through an arrangement that no longer belonged to any of those people, enclosed within a larger body whose continuity did not preserve their human boundaries."
    ],
    [
      "The incorporated tissue",
      "The incorporation left neural material alive after the people had ceased to exist independently. Tissue that once belonged within separate human bodies had become part of one organism. Its continued life made the outcome different from consumption, but it did not leave intact people waiting beneath the larger body’s surfaces."
    ],
    [
      "Beyond the human boundary",
      "The neural material had crossed into the organism alive. Incorporation ended the separate human arrangements that had contained it; it did not set them beside one another inside a shared enclosure. What remained was living anatomy in a larger body. No individual human boundary survived within that material to mark a person for release."
    ]
  ]
};

export const CREATURE_V078_HORROR_PASSAGES = Object.freeze(CREATURE_V077_HORROR_PASSAGES.map(p => {
  const text = replacements[p.trigger]?.[p.variant];
  return text ? Object.freeze({...p, contentId:p.contentId.replace('v077','v078'), title:text[0], body:text[1]}) : p;
}));
