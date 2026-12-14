import {PLANETARY_COGNITION} from './planetary-cognition-content.js';
/** Large commitments describe actual located organs, not a technology bar.
 * The workload is the independently coordinated tissue/interface count; it is
 * converted to the SAME attention units as native supported cognition. */
export const PLANETARY_AWAKENING = Object.freeze({
 version:1, maturitySeconds:180, integrationSeconds:180, maintenanceSeconds:600,
 workPerKg:2, upkeepPerKgSecond:.000008, starvationLossPerSecond:.00008,
 reclaimWorkPerKg:4, reclaimYield:.65, localUpkeepFactor:.25,
 integrationEquivalentWorkload:8e9,
});
export const AWAKENING_CONTINENTS = Object.freeze(['africa','asia','europe','north_america','south_america','oceania']);
export const AWAKENING_BASINS = Object.freeze([
 {id:'atlantic',name:'Atlantic circulation',theaterIds:['ocn_n_atlantic','ocn_s_atlantic']},
 {id:'pacific',name:'Pacific circulation',theaterIds:['ocn_n_pacific','ocn_s_pacific']},
 {id:'indian',name:'Indian Ocean circulation',theaterIds:['ocn_indian']},
]);
export const AWAKENING_STAGES = Object.freeze([
 {id:'circulation',name:'Join the ocean circulation',organ:'circulatory basin',partKg:2e12,workloadPerKg:1/6000,precision:1,requires:null,description:'Grow pumping chambers, muscular anchors and cooling tissue across three ocean basins. Each great organ draws its material and upkeep from the body supplied at that basin.'},
 {id:'cortex',name:'Commit the planetary cortex',organ:'cortical mantle',partKg:1.2e12,workloadPerKg:1/600,precision:1.2,requires:'circulation',description:'Choose a single efficient command mantle or three resilient lobes anchored to continental ground. Offshore brain melds continue to supply cognition while the ocean organs carry circulation beneath the growing land tissue. This anatomical choice is permanent, even if you later reclaim the mantle.'},
 {id:'senses',name:'Grow continental senses',organ:'continental sensory organ',partKg:1e11,workloadPerKg:1/300,precision:1.5,requires:'cortex',description:'Grow six continental arrays. Carried knowledge and signals from connected tissue bring the distant parts of your body into one widening field of sensation.'},
 {id:'predation',name:'Turn the continents outward',organ:'predatory mantle',partKg:8e12,workloadPerKg:1/16000,precision:1.4,requires:'senses',description:'Raise capture ridges and launch folds across six continents. Forty-eight trillion kilograms of contractile tissue will reach outward from the ground that supports them, forming the predatory anatomy of a planetary body.'},
]);
export const awakeningStage = id => AWAKENING_STAGES.find(r=>r.id===id)||null;
export const awakeningAttentionFor = equivalents => PLANETARY_COGNITION.attentionPerEquivalent*Math.max(0,equivalents);
