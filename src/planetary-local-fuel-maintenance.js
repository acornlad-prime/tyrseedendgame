import {PLANETARY_METABOLISM as M} from './planetary-metabolism-content.js';
import {PLANETARY_SUBSTRATE as G} from './planetary-substrate-content.js';
import {planetaryMetabolismUpkeep} from './planetary-metabolism.js';
import {PLANETARY_NEURAL_SUPPORT as N,planetaryNeuralRetainedAtSource} from './planetary-neural-support.js';
import {PLANETARY_NEURAL_HARVEST as H} from './planetary-neural-harvest.js';

const rows=x=>Array.isArray(x)?x:[],n=x=>Number.isFinite(x)?Math.max(0,x):0;
const sum=xs=>xs.reduce((a,b)=>a+n(b),0);
/** Read-only standing-maintenance bill for one real local fuel store.
 * Native owners still debit their own payments. No work/construction fuel,
 * dedicated awakening escrow, deployed military pack or carried cargo is a
 * second local upkeep bill. Mature arteries belong to their primary sender;
 * a missing sender assigns that bill to its surviving receiver instead.
 * Receiver fallback when an existing sender runs short remains conditional:
 * disclose it separately, never count the same artery at both holders.
 */
export function planetaryLocalFuelMaintenance(s,theaterId){
 const body=s.planetaryMetabolism?.nodes?.[theaterId],holder=s.planetaryNeuralSupport?.holders?.[theaterId],substrate=s.planetarySubstrate?.nodes?.[theaterId];
 const local=planetaryNeuralRetainedAtSource(s,theaterId),modeFactor=holder?.mode==='rest'?.1:1;
 const heldNeuralKg=n(holder?.supportKg)+n(holder?.grownKg)+sum(rows(holder?.broods).map(b=>b.kg));
 const transferredRetainedKg=sum(rows(holder?.retained).map(a=>a.kg));
 const primaryArteries=rows(s.planetaryMetabolism?.links).filter(l=>l.enabled&&l.capitalKg>0&&(s.planetaryMetabolism?.nodes?.[l.fromId]?l.fromId:l.toId)===theaterId);
 const fallbackArteries=rows(s.planetaryMetabolism?.links).filter(l=>l.enabled&&l.capitalKg>0&&l.toId===theaterId&&l.fromId!==theaterId&&s.planetaryMetabolism?.nodes?.[l.fromId]);
 const components={
  fieldFuelKgPerSecond:planetaryMetabolismUpkeep(s,theaterId),
  arteryFuelKgPerSecond:body?sum(primaryArteries.map(l=>l.capitalKg*M.linkUpkeepFuelPerKgSecond)):0,
  substrateFuelKgPerSecond:body?sum([...rows(substrate?.plants),...rows(substrate?.projects).filter(p=>p.status==='working')].map(p=>p.organicKg))*G.upkeepPerOrganicKgSecond:0,
  neuralSupportFuelKgPerSecond:body?heldNeuralKg*N.upkeepPerKgSecond*modeFactor:0,
  transferredRetainedFuelKgPerSecond:body?transferredRetainedKg*N.upkeepPerKgSecond*modeFactor:0,
  retainedMeldFuelKgPerSecond:body?(local.matureKg+local.developingKg)*H.upkeepFuelKgPerKgSecond:0,
 };
 const fullHolderFuelKgPerSecond=sum(Object.values(components)),conditionalArteryFallbackFuelKgPerSecond=body?sum(fallbackArteries.map(l=>l.capitalKg*M.linkUpkeepFuelPerKgSecond)):0;
 return {theaterId,...components,fullHolderFuelKgPerSecond,conditionalArteryFallbackFuelKgPerSecond,
  primaryArteryIds:body?primaryArteries.map(l=>l.id):[],conditionalFallbackArteryIds:body?fallbackArteries.map(l=>l.id):[],
  fuelKg:n(body?.fuelKg),maintenanceRunwaySeconds:fullHolderFuelKgPerSecond>0?n(body?.fuelKg)/fullHolderFuelKgPerSecond:null,
  scope:'Current shared-local maintenance only. Work and conditional incoming-artery fallback can shorten this estimate; dedicated organ, deployed and carried fuel remain separate.'};
}
