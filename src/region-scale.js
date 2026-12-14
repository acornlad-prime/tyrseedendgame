import {HIDDEN_COMPOSITE_FORM} from './hidden-body-forms.js';
import * as earth from './earth-setting.js';
import {planetaryNamedGarrison} from './planetary-metabolism.js';
import { CREATURES } from './content.js';
import { LATE_CREATURES } from './late-content.js';
import { distributedBodyOperatingCount } from './distributed-body.js';
import { groupModifiers } from './adaptations.js';

// Explicit compressed campaign balance, not a real military force ratio. One
// unit of paid capital remains one kg. Square-root reach keeps the current
// twelve-body and twelve-organ growth caps viable without letting a token guard
// erase a census. Remote domain fronts belong to other land and never count here.
export const REGIONAL_SCALE_PROFILE = 'earth-2040-v030';
const forms = [...CREATURES, ...LATE_CREATURES, HIDDEN_COMPOSITE_FORM];
const positive = n => Number.isFinite(n) ? Math.max(0, n) : 0;
const at = (s, site) => typeof site === 'string' ? s.sites?.find(t => t.id === site) : site;
const sum = xs => (xs || []).reduce((n, x) => n + positive(x), 0);
const integerFormat = new Intl.NumberFormat('en-US');
const number = n => integerFormat.format(Math.ceil(positive(n)));
const legacyNeed = t => 3 + Math.min(10, positive(t?.population) / 500000) + positive(t?.industry) * .1;
export function regionalScaleApplies(s, site) {
  const t = at(s, site);
  return s.earthCensusProfile === REGIONAL_SCALE_PROFILE && !!t && (t.act || 1) < 5 &&
    !!(earth.EARTH_SITES[t.id] || positive(t.areaKm2));
}
function size(s, t) {
  const meta = earth.earthSiteForState?.(s, t.id) || earth.EARTH_SITES[t.id] || t;
  const population = positive(t.population), areaKm2 = positive(meta.areaKm2);
  const scale = Math.max(1, Math.sqrt(population / 1000000), Math.sqrt(areaKm2 / 1000));
  return { population, areaKm2, scale };
}
export function regionalCampaignScale(s, site) {
  const t=at(s,site);if(!regionalScaleApplies(s,t))return {scaled:false,multiplier:1,tier:'local'};
  const dimensions=size(s,t),multiplier=Math.ceil(dimensions.scale);
  return {scaled:true,...dimensions,multiplier,tier:multiplier<=1?'district':multiplier<=6?'city':multiplier<=20?'region':'continental'};
}
function requirements(values, purpose, industry = 0) {
  const { population, areaKm2 } = values;
  const destructiveCapital = Math.ceil(Math.max(140, 1500 * Math.sqrt(population / 1000000), 1000 * Math.sqrt(areaKm2 / 1000)));
  const requiredCapital = purpose === 'occupation' ? Math.ceil(destructiveCapital * .4) : destructiveCapital;
  const requiredForceCapital = Math.ceil(Math.max(70, Math.min(purpose === 'occupation' ? 3600 : 4500, requiredCapital * (purpose === 'occupation' ? .5 : .3))));
  const required = Math.ceil(3 + Math.min(200, 6 * Math.sqrt(population / 500000) + 2 * Math.sqrt(areaKm2 / 1000)) + positive(industry) * .1);
  return { requiredCapital, requiredForceCapital, required };
}
export function regionalOccupationRequirement(s, site) {
  const t = at(s, site);
  return regionalScaleApplies(s, t) ? requirements(size(s, t), 'occupation', t.industry).required : legacyNeed(t);
}
/** An exact site escrow is exclusive paid tissue. Theater-wide mass, a column
 * still travelling here, and an unfueled reservation provide no local defense. */
export function regionalPlanetaryGarrison(s, site, actorId = 'player') {
  const t=at(s,site),g=planetaryNamedGarrison(s,t?.id),independent=(s.campaign?.daughters||[]).some(d=>['entrusted','independent'].includes(d.status||'entrusted')&&(d.holdings||[d.siteId]).includes(t?.id));
  const eligible=actorId==='player'&&!!t&&(!t.ruined||s.planetaryTheaters?.namedSites?.[t.id]?.controlOrigin==='planetary'&&s.planetaryTheaters.namedSites[t.id].controlled)&&t.owner!=='sibling'&&t.owner!=='mother'&&!independent&&g.arrived&&g.supplied;
  const defenseKg=eligible?positive(g.defenseKg):0,warden=forms.find(f=>f.id==='warden'),kgPerDefense=Math.max(1,positive(warden?.cost||70)/Math.max(1,positive(warden?.defense||2)));
  return {...g,eligible,defenseKg,forceCapital:defenseKg,localCapital:defenseKg,defense:defenseKg/kgPerDefense};
}
function deployed(s, t, { actorId = 'player', operationId = null } = {}) {
  const groups = (s.forces?.groups || []).filter(g => g.actorId === actorId && g.location?.kind === 'site' && g.location.siteId === t?.id &&
    g.readiness >= .75 && positive(g.biomass) > 0 && (!g.operationId || g.operationId === operationId) &&
    !(s.forces?.reservations || []).some(r => r.groupIds?.includes(g.id)) &&
    !(s.forces?.refits || []).some(r => r.groupId === g.id) && !(s.projects || []).some(p => p.groupId === g.id) &&
    (forms.find(d => d.id === g.formId)?.defense || (g.formId === 'warden' ? 2 : 0)) > 0);
  const forceCapital = groups.reduce((n, g) => n + sum(g.capital) * g.readiness, 0);
  const defense = groups.reduce((n, g) => n + (forms.find(d => d.id === g.formId)?.defense || (g.formId === 'warden' ? 2 : 0)) * (g.capital?.length || 0) * g.readiness * groupModifiers(g).strength, 0);
  const independent = (s.campaign?.daughters || []).some(d => ['entrusted', 'independent'].includes(d.status || 'entrusted') && (d.holdings || [d.siteId]).includes(t?.id));
  let anatomyCapital = 0;
  if (actorId === 'player' && t?.owned && !t.ruined && t.owner !== 'sibling' && !independent && positive(t.biomass) > 0 && positive(t.health) >= .35) {
    for (const [id, costs] of Object.entries(t.organCosts || {})) {
      if (id === 'ark') continue; // vessel capital is not a regional field network
      const active = Math.floor(distributedBodyOperatingCount(s, t, id));
      // Sleeping organs do not identify a particular purchase. Count the least
      // costly active bodies, never claim all accumulated paid mass is awake.
      anatomyCapital += sum((costs || []).filter(c => c > 0).sort((a, b) => a - b).slice(0, active)) * Math.min(1, positive(t.health));
    }
  }
  const planetaryGarrison=regionalPlanetaryGarrison(s,t,actorId);
  return { forceCapital:forceCapital+planetaryGarrison.forceCapital, anatomyCapital, localCapital: forceCapital + anatomyCapital + planetaryGarrison.localCapital, defense:defense+planetaryGarrison.defense, planetaryGarrison, groupIds: groups.map(g => g.id) };
}
// Opt-in only around an immutable synchronous projection. Each physical state,
// actual site object and force reservation context has a separate proof. Never
// retain a reading across a native action, tick, or another view.
const regionalScaleReads=new WeakMap();
export function withRegionalScaleRead(s,read){
 if(regionalScaleReads.has(s))return read();regionalScaleReads.set(s,new WeakMap());
 try{return read();}finally{regionalScaleReads.delete(s);}
}
function support(s,site,purpose,options={}){
 const cache=regionalScaleReads.get(s),t=at(s,site);if(!cache||!t)return computeSupport(s,site,purpose,options);
 if(!cache.has(t))cache.set(t,new Map());const values=cache.get(t),key=JSON.stringify([purpose,options.actorId===undefined?'player':options.actorId,options.operationId===undefined?null:options.operationId]);
 if(!values.has(key))values.set(key,computeSupport(s,t,purpose,options));
 // Public callers still own their result and can annotate it without poisoning
 // another quote in this read. No mutable proof arrays escape the cache.
 return structuredClone(values.get(key));
}
function computeSupport(s, site, purpose, options = {}) {
  const t = at(s, site), supplied = deployed(s, t, options), scaled = regionalScaleApplies(s, t);
  if (!scaled) return { scaled: false, ...supplied, required: legacyNeed(t), requiredCapital: 0, requiredForceCapital: 0, supplied: supplied.defense >= legacyNeed(t) && supplied.forceCapital > 0, reason: '' };
  const dimensions = size(s, t), needed = requirements(dimensions, purpose, t.industry);
  const enough = supplied.localCapital + 1e-7 >= needed.requiredCapital && supplied.forceCapital + 1e-7 >= needed.requiredForceCapital && supplied.defense + 1e-7 >= needed.required;
  const summary = `Regional ${purpose === 'occupation' ? 'control' : 'destruction'} capacity: ${number(supplied.localCapital)} / ${number(needed.requiredCapital)} kg local awake tissue and ready force; ${number(supplied.forceCapital)} / ${number(needed.requiredForceCapital)} kg must be supplied combat bodies; ${number(supplied.defense)} / ${number(needed.required)} defense.`;
  return { scaled, ...dimensions, ...supplied, ...needed, supplied: enough, summary,
    reason: enough ? '' : `${summary} Grow paid local anatomy (mature worldroots can support large regions), station and provision more wardens or colossi, and release them from other assignments. These bodies support a regional operation; their mass is not the area of the region.` };
}
export const regionalOccupationSupport = (s, site, options = {}) => support(s, site, 'occupation', options);
export const regionalDestructionSupport = (s, site, options = {}) => support(s, site, 'destruction', options);
export function regionalDestructionQuote(s, site, base) {
  const t = at(s, site);
  if (!regionalScaleApplies(s, t)) return { ...base };
  const { population, areaKm2, scale } = size(s, t);
  const regionalScale = { version: 1, population, areaKm2 };
  return { ...base, cost: base.cost * Math.ceil(scale), duration: base.duration + Math.ceil(Math.log2(scale) * 120), regionalScale };
}
/** Historical snapshots validate independently of today's census. New arrivals
 * require review; departures never rewrite the paid work or its refund basis. */
export function regionalDestructionSnapshotValid(snapshot) {
  return !!snapshot && Object.keys(snapshot).length === 3 && snapshot.version === 1 &&
    Number.isSafeInteger(snapshot.population) && snapshot.population >= 0 && snapshot.population <= 1e10 &&
    Number.isFinite(snapshot.areaKm2) && snapshot.areaKm2 >= 0 && snapshot.areaKm2 <= 2e8;
}
export function regionalDestructionTerms(base, snapshot) {
  if (!snapshot) return { ...base };
  const scale = Math.max(1, Math.sqrt(snapshot.population / 1000000), Math.sqrt(snapshot.areaKm2 / 1000));
  return { ...base, cost: base.cost * Math.ceil(scale), duration: base.duration + Math.ceil(Math.log2(scale) * 120) };
}
export function regionalDestructionReason(s, site, job = null) {
  const t = at(s, site);
  if (!regionalScaleApplies(s, t)) return '';
  if (job?.regionalScale && positive(t.population) > job.regionalScale.population) return 'New residents arrived after this whole-region destruction was funded. Cancel and review the changed census; unused work remains refundable.';
  return regionalDestructionSupport(s, t).reason;
}
