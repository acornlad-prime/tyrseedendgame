import {planetaryCapabilityReceipts,planetaryExpeditionSampledKg} from './planetary-knowledge.js';
import {PLANETARY_THEATERS} from './planetary-theater-content.js';
import {HIVE_MUTATIONS,HIVE_BROODS,HIVE_BRANCHES} from './hive-mutations-content.js';
import {LATE_CREATURES} from './late-content.js';
import {hungerMarineAccess} from './hunger-marine.js';
import {distributedBodyOperatingCount} from './distributed-body.js';
export {HIVE_MUTATIONS,HIVE_BROODS,HIVE_BRANCHES};
const rows=x=>Array.isArray(x)?x:[],at=(s,id)=>rows(s.sites).find(t=>t.id===id),definition=id=>HIVE_MUTATIONS.find(d=>d.id===id);
const num=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join()===keys.split(' ').sort().join();
const alive=t=>t?.owned&&!t.ruined&&(t.health??1)>0&&!['sibling','mother'].includes(t.owner);
const no=message=>({ok:false,message,reason:message}),yes=message=>({ok:true,message});
const learned=(s,id)=>id==='web'||rows(s.hiveMutations?.learned).some(r=>r.id===id);
const operation=(s,t,id)=>s.distributedBody?distributedBodyOperatingCount(s,t,id):(t?.organs?.[id]||0);
const authority=(s,t,api={})=>!alive(t)?'Choose a living body under your own command.':api.authorityReason?.(s,t)||rows(s.campaign?.daughters).some(d=>['entrusted','independent'].includes(d.status)&&rows(d.holdings).includes(t.id))?'Another mind controls this body.':'';
const sync=s=>{s.biomass=rows(s.sites).filter(t=>!authority(s,t)).reduce((n,t)=>n+(t.biomass||0),0);};
const patchNames={sediment:'sheltered sediment',fissure:'narrow ice fissure',carcass:'animal carcass',meltwater:'meltwater channel',brine:'brine basin',borehole:'research borehole',waste:'station waste outlet',shore:'coastal prey bed'};
const patchParents={fissure:'sediment',carcass:'fissure',meltwater:'sediment',brine:'meltwater',shore:'brine'};
const sourcePatches={microbial:['sediment','brine'],chemical:['brine','sediment'],aquatic:['meltwater','shore'],animal:['meltwater','carcass','shore'],protective:['shore','carcass','meltwater']};
const fieldSites={microbial:['marsh','reservoir','coast','forest'],chemical:['marsh','reservoir','forest'],aquatic:['marsh','reservoir','coast','abyss'],animal:['marsh','coast','forest','floodplain'],protective:['marsh','coast','forest']};
const regionalSources={forest:['forest','southern'],arid:['desert'],deep:['abyss'],'stress-microbial':['desert'],soil:['forest']};
const sourceName={forest:'Forest decomposer genetics',arid:'Arid-film stress genetics',deep:'Deep-water pressure genetics','stress-microbial':'Sampled dryland microbial stress-response structures',soil:'Sampled forest-soil organisms and burrowing structures',inheritance:'Inherited body pattern',microbial:'Microbial feeding structures',chemical:'Microbial chemical signaling',aquatic:'Aquatic microfauna',animal:'Animal contractile tissue',protective:'Protective membranes or shelled prey'};
const regionalEcology=category=>({'stress-microbial':'arid',soil:'forest'})[category]||category;
const protectiveSourceModel={
 'stress-microbial':{sample:'dryland microbial films',receipt:'Dryland microbial stress-response structures',place:'an arid interior',detail:'Study stress-response structures from actual dryland microbial films as a bounded fictional repair model. Ordinary microbes, a map label or contamination alone do not prove this trait; radiation repair cannot prevent blast or heat damage.'},
 soil:{sample:'forest-soil organisms and burrowing structures',receipt:'Forest-soil organisms and their burrowing structures',place:'a living forest',detail:'Study soil organisms and their burrowing structures in the actual harvested forest food web. A forest map label alone grants no anatomy. Paid burial protects only part of a local body and slows its surface work.'},
};
const source=(kind,id,siteId,label)=>({kind,id,siteId,label});
const mealKey=r=>[r.sourceSystem||'',r.sourceId||'',r.eventId||''].join(':');
const localAccess=(s,n)=>{if(!n?.connected||n.health<=0)return false;const parent=n.rerouted?'sediment':patchParents[n.id];return !parent||localAccess(s,rows(s.localHabitat?.nodes).find(q=>q.id===parent));};
/** Reads native physical access. Merely seeing a map label or having biomass is
 * not genetic evidence. No source, person, organism or reserve is created here. */
const planetaryEcologyMatches=(d,category)=>regionalEcology(category)==='forest'?/forest/i.test(d?.ecology||''):regionalEcology(category)==='arid'?/arid|dryland|dry steppe|desert/i.test(`${d?.ecology||''} ${d?.terrain||''}`):category==='deep'?d?.domainId==='ocean':false;
function planetaryGeneticSources(s,category){
 const result=planetaryCapabilityReceipts(s,category).map(r=>source('planetary-expedition',r.id,null,r.label)),model=protectiveSourceModel[category];
 for(const d of PLANETARY_THEATERS.filter(d=>planetaryEcologyMatches(d,category))){
  const sample=rows(s.planetaryMetabolism?.samples).find(r=>r.theaterId===d.id&&r.amountKg>=1&&(category!=='deep'||r.pressureKitKg>=12));
  if(sample)result.push(source('planetary-sample',sample.id,null,model?`${model.receipt} from a paid food-web sample in ${d.name}`:`Paid ${category==='deep'?'pressure-protected ':''}food-web sample from ${d.name}`));
  else if(category!=='deep'&&(s.planetaryTheaters?.theaters?.[d.id]?.harvestedKg||0)-planetaryExpeditionSampledKg(s,d.id)>=3)result.push(source('planetary-harvest',d.id,null,model?`${model.receipt} from actual food-web material processed in ${d.name}`:`Actual ${category} food-web material processed in ${d.name}`));
 }
 return result;
}
export function hiveGeneticSources(s,category,api={}){
 if(category==='inheritance')return [source('inheritance','seed',null,'Inherited adhesive tissue')];
 const result=[],h=s.localHabitat,t=at(s,h?.siteId),c=s.microbialOrigin?.cellular;
 if(regionalSources[category])return [...planetaryGeneticSources(s,category),...rows(s.sites).filter(t=>regionalSources[category].includes(t.id)&&t.discovered&&!authority(s,t,api)&&operation(s,t,'senses')>0&&operation(s,t,'feeder')>0&&(s.hungerBiosphere?.regions?.[t.id]?.harvestedStock||0)>=1&&(category!=='deep'||hungerMarineAccess(s,t).deep)).map(t=>source('regional-sample',t.id,t.id,protectiveSourceModel[category]?`${protectiveSourceModel[category].receipt} from native food-web samples harvested at ${t.name}`:`Native food-web samples already harvested at ${t.name}`))];
 if(alive(t)&&!authority(s,t,api)&&h?.started)for(const id of sourcePatches[category]||[]){const n=rows(h.nodes).find(q=>q.id===id);if(n?.known&&localAccess(s,n)&&n.consumedKg>=.25)result.push(source('local-prey',id,t.id,`Sampled ${patchNames[id]} at ${t.name||'the first body'}`));}
 const retained=category==='protective'?['membrane']:['microbial','chemical'].includes(category)?['ferment','photo','membrane']:[];
 if(c?.adaptation&&retained.includes(c.adaptation)&&c.adaptedMassKg>0)result.push(source('incorporated-cell',c.adaptation,s.microbialOrigin.siteId,'Retained cellular incorporation'));
 // Situated native study gives access only while living sampling and listening
 // anatomy remains physically present in that ecological site.
 for(const field of rows(s.sites).filter(t=>fieldSites[category]?.includes(t.id)&&t.discovered&&!authority(s,t,api)&&t.feedstock>0&&operation(s,t,'senses')>0&&operation(s,t,'feeder')>0))result.push(source('living-field',field.id,field.id,`Living samples at ${field.name}`));
 // An already completed, explicitly chosen meal is historical evidence. This
 // never requests a meal, spends custody or treats a living cohort as a sample.
 if(category==='animal')for(const r of rows(s.lifeAccount?.receipts).filter(r=>r.outcome==='consumed'&&r.people>0&&r.siteId).slice(-1))result.push(source('consumed-receipt',mealKey(r),r.siteId,'Tissue already processed by an explicit earlier feeding decision'));
 return result;
}
function acquisition(s,category,api={}){
 if(regionalSources[category]){
  const model=protectiveSourceModel[category],study=model?` ${model.detail}`:'';
  const field=PLANETARY_THEATERS.find(d=>planetaryEcologyMatches(d,category)&&s.planetaryMetabolism?.nodes?.[d.id]);
  if(field)return {label:`Sample ${model?model.sample:'the actual food web'} at ${field.name}`,detail:'Secure a small tract and operate paid feeding, freight and synaptic anatomy. This removes 3 kg of real native material; an ocean sample also pays for a disposable pressure kit. Knowledge is shared, but no anatomy or resource is granted.'+study,action:'planetary-metabolism-sample',payload:{theaterId:field.id,amountKg:3}};
  const sites=rows(s.sites).filter(t=>regionalSources[category].includes(t.id)&&t.discovered),t=sites.find(t=>!authority(s,t,api))||sites[0],name=t?.name||model?.place||({forest:'a living forest',arid:'an arid interior',deep:'a lightless deep-water site'})[category];
  if(!t||authority(s,t,api))return {label:`Reach ${name}`,detail:'Root and supply a real body there. Map discovery alone grants no genetics, and another mind’s samples are not yours.'+study,action:null,payload:{}};
  for(const id of ['senses','feeder'])if(!operation(s,t,id))return {label:`Grow ${id==='senses'?'listening tissue':'a feeding tendril'} at ${name}`,detail:'A living, supplied sampling body must handle this regional food web.',action:'build',payload:{id,siteId:t.id}};
  if(category==='deep'&&!hungerMarineAccess(s,t).deep)return {label:'Maintain deep-water anatomy',detail:'The real osmotic tissue → swimming nursery → surface raft → pressure mantle chain must operate at this body before deep samples can be collected. Existing marine controls own these paid structures.',action:null,payload:{}};
  return {label:`Sample ${model?model.sample:'the food web'} at ${name}`,detail:'Use ordinary native feeding to remove 3 kg from this site’s finite ecological stock. At least 1 kg of actual regional harvest must be recorded. This never consumes resident people or grants a free sample.'+study,action:'feed',payload:{siteId:t.id}};
 }
 const h=s.localHabitat,ids=sourcePatches[category]||[],target=ids.map(id=>rows(h?.nodes).find(n=>n.id===id)).find(n=>n?.known&&localAccess(s,n))||ids.map(id=>rows(h?.nodes).find(n=>n.id===id)).find(Boolean);
 if(h?.started&&target){
  const path=[];let id=target.id;while(id){path.unshift(id);id=patchParents[id];}
  for(const id of path){const n=rows(h.nodes).find(n=>n.id===id);if(!n)continue;
   if(!n.known)return {label:`Trace the ${patchNames[id]}`,detail:'Trace the real route first, then connect it and feed from its finite prey.',action:'local-habitat',payload:{kind:'survey',id}};
   if(!n.connected)return {label:`Connect the ${patchNames[id]}`,detail:'A paid living route is needed before a sample can reach the existing gut.',action:'local-habitat',payload:{kind:'connect',id}};
   if(n.health<=0)return {label:`Repair the ${patchNames[id]}`,detail:'Restore this native connection before studying its prey.',action:'local-habitat',payload:{kind:'repair',id}};
  }
  const active=h.nodes.some(n=>n.active!==undefined)?target.active:h.selectedId===target.id;
  return {label:active?'Keep this source feeding':`Feed from the ${patchNames[target.id]}`,detail:`Sample at least 0.25 kg from the ${patchNames[target.id]} through the existing intake into the gut (${Number(target.consumedKg||0).toFixed(2)} kg sampled). Feeding still needs power, source stock, transport and gut space.`,action:active?null:'local-habitat',payload:{kind:h.nodes.some(n=>n.active!==undefined)?'intake':'select',id:target.id}};
 }
 const site=rows(s.sites).find(t=>fieldSites[category]?.includes(t.id)&&t.discovered);
 return {label:site?`Obtain living samples at ${site.name}`:'Reach a living ecological source',detail:'Root a real ecological site under your command and operate listening tissue and a feeding tendril there. Alternatively, connect and sample the first body’s local prey routes.',action:null,payload:{}};
}
export function createHiveMutations(s={},options={}){
 const m={version:1,learned:[],jobs:[],spentKg:0,recoveredKg:0,lostKg:0,usedKg:0};
 if(options.legacy){
  const expressions=[...rows(s.projects).filter(p=>p.kind==='creature').map(p=>({kind:'creature',id:p.target})),...rows(s.forces?.refits).map(r=>({kind:'adaptation',id:r.adaptationId})),...rows(s.predatoryGrowth?.bodies).flatMap(r=>[r.form,r.job?.form].filter(Boolean).map(id=>({kind:'form',id}))),...rows(s.forces?.groups).flatMap(g=>[{kind:'creature',id:g.formId},...(g.adaptation?[{kind:'adaptation',id:g.adaptation.id}]:[])])];
  for(const d of HIVE_MUTATIONS.filter(d=>d.id!=='web'&&expressions.some(e=>e.kind===d.expression.kind&&e.id===d.expression.id)))m.learned.push({id:d.id,siteId:null,costKg:0,startedAt:s.elapsed||0,completedAt:s.elapsed||0,source:source('legacy-expression',`${d.expression.kind}:${d.expression.id}`,null,'Anatomy already expressed in this saved life')});
 }
 return m;
}
export function hiveMutationExpressionReason(s,kind,id){
 if(!s.hiveMutations)return '';
 const d=HIVE_MUTATIONS.find(d=>d.expression.kind===kind&&d.expression.id===id);
 return d&&!learned(s,d.id)?`Learn ${d.name.toLowerCase()} from accessible genetics before expressing this tissue.`:'';
}
export const hiveMutationsWorkDemand=(s,site)=>rows(s.hiveMutations?.jobs).filter(j=>j.siteId===(typeof site==='string'?site:site?.id)).length;
export const hiveMutationsHeldMaterial=s=>rows(s.hiveMutations?.jobs).reduce((n,j)=>n+j.costKg,0);
export function hiveMutationQuote(s,p={},api={}){
 const d=definition(p.id),t=at(s,p.siteId||s.selectedSite),kind=p.kind||'learn',m=s.hiveMutations,j=rows(m?.jobs).find(j=>j.id===p.id),evidence=d?hiveGeneticSources(s,d.source,api):[];
 let reason=!m?'This life has no genetic study contract.':authority(s,t,api);
 if(!reason&&(s.event||s.lifeStory?.pending||s.ending))reason='Resolve the current encounter before changing living tissue.';
 if(!reason&&s.microbialOrigin&&s.microbialOrigin.stage!=='emerged')reason='Emerge into a compact body before studying larger mutations.';
 if(kind==='cancel'){
  reason=!j?'This genetic study is not running.':authority(s,at(s,j.siteId),api)||reason;
  return {kind,id:p.id,siteId:j?.siteId||t?.id,name:'Stop this genetic study',costKg:0,duration:0,refundKg:j?j.costKg*Math.max(0,1-j.progress/j.duration)*.5:0,reason};
 }
 if(kind!=='learn')reason='Choose a genetic study or its cancellation.';
 if(!d)reason='Choose a known mutation.';
 else if(!reason&&learned(s,d.id))reason='This mutation is already learned. Express it separately at each body.';
 else if(!reason&&m.jobs.some(j=>j.id===d.id))reason='This genetic study is already in progress.';
 else if(!reason&&d.parents.some(id=>!learned(s,id)))reason=`First learn ${d.parents.filter(id=>!learned(s,id)).map(id=>definition(id).name.toLowerCase()).join(' and ')}.`;
 else if(!reason&&d.discovery&&!rows(s.discoveries).includes(d.discovery))reason=`Complete the native ${({rooting:'More than one body',defense:'The shape of danger',mobility:'Carry the hollow with you',symbiosis:'A useful kind of monster'})[d.discovery]||d.discovery} discovery first.`;
 else if(!reason&&!operation(s,t,'feeder'))reason='Operate a feeding tendril here to handle living samples.';
 else if(!reason&&!evidence.length)reason=`Obtain ${sourceName[d.source].toLowerCase()} first. Biomass alone is not a genetic source.`;
 else if(!reason&&m.jobs.some(j=>j.siteId===t.id))reason='This body is already studying one genetic pattern.';
 else if(!reason&&t.biomass<d.cost)reason=`Keep ${d.cost} kg of usable biomass at this body for the experiment.`;
 return {kind,id:p.id,siteId:t?.id,name:d?`Learn ${d.name.toLowerCase()}`:'Choose a mutation',costKg:d?.cost||0,duration:d?.duration||0,reason,source:evidence[0]||null,sources:evidence,acquisition:d?acquisition(s,d.source,api):null};
}
export function hiveMutationsAction(s,action,p={},api={}){
 if(action!=='hive-mutation')return null;
 const q=hiveMutationQuote(s,p,api);if(q.reason)return no(q.reason);const m=s.hiveMutations;
 if(q.kind==='cancel'){
  const j=m.jobs.find(j=>j.id===q.id),t=at(s,j.siteId);t.biomass+=q.refundKg;m.recoveredKg+=q.refundKg;m.lostKg+=j.costKg-q.refundKg;s.stats.recovered=(s.stats.recovered||0)+q.refundKg;s.stats.lost=(s.stats.lost||0)+j.costKg-q.refundKg;m.jobs=m.jobs.filter(row=>row!==j);sync(s);return yes('Only half the unworked experiment material returned. No mutation was learned.');
 }
 const t=at(s,q.siteId);t.biomass-=q.costKg;s.stats.spent+=q.costKg;m.spentKg+=q.costKg;
 m.jobs.push({id:q.id,siteId:q.siteId,costKg:q.costKg,duration:q.duration,progress:0,startedAt:s.elapsed||0,source:structuredClone(q.source)});sync(s);
 api.note?.(s,`${q.name}: ${q.costKg} kg committed to genetic experiments. Learned knowledge will not grow a free body.`,'normal');return yes(q.name);
}
export function tickHiveMutations(s,dt,f={},api={}){
 const m=s.hiveMutations;if(!m||!num(dt)||dt===0||s.ending)return;
 for(const j of [...m.jobs]){
  const t=at(s,j.siteId);if(!alive(t)){m.lostKg+=j.costKg;s.stats.lost=(s.stats.lost||0)+j.costKg;m.jobs=m.jobs.filter(row=>row!==j);continue;}
  if(authority(s,t,api)||!operation(s,t,'feeder'))continue;
  const rate=f.siteRates?.[j.siteId]?.predatoryGrowthWork?.rate||0;j.progress=Math.min(j.duration,j.progress+dt*Math.max(0,Math.min(1,rate)));
  if(j.progress+1e-9<j.duration)continue;
  m.learned.push({id:j.id,siteId:j.siteId,costKg:j.costKg,startedAt:j.startedAt,completedAt:s.elapsed||0,source:structuredClone(j.source)});m.usedKg+=j.costKg;m.jobs=m.jobs.filter(row=>row!==j);
  api.note?.(s,`${definition(j.id).name} learned from ${j.source.label.toLowerCase()}. Pay for its local expression or spawn bodies through a real nursery; other roles can keep working.`,'normal');
 }
}
function expressionOffer(s,d,t,api){
 const e=d.expression,gate=hiveMutationExpressionReason(s,e.kind,e.id);let q={};
 if(e.kind==='creature'){const b=[...HIVE_BROODS,...LATE_CREATURES].find(b=>b.id===e.id);q=api.creatureQuote?.(s,e.id,t.id)||{cost:b?.cost,disabledReason:'Use the native nursery body controls to grow this role.'};return {action:'creature',payload:{id:e.id,siteId:t.id},name:`Spawn ${b?.name.toLowerCase()}`,costKg:q.cost||0,reason:gate||q.disabledReason||'',description:b?.description};}
 if(e.kind==='form'){q=api.predatoryGrowthQuote?.(s,{kind:'form',id:e.id,siteId:t.id})||{};return {action:'predatory-growth',payload:{kind:'form',id:e.id,siteId:t.id},name:'Grow at this body',costKg:q.costKg||0,reason:gate||q.reason||'',description:'Uses the same paid local surface refit. Other sites keep their own forms.'};}
 if(e.kind==='planetary')return {action:null,payload:{},name:'Express at a planetary field body',costKg:null,reason:gate,description:'Open Planetary invasion in Operations. Each field body pays separately to express this pattern; its other roles keep their own allocation.'};
 const groups=rows(s.forces?.groups).filter(g=>g.actorId==='player'&&g.location?.kind==='site'&&g.location.siteId===t.id&&!g.adaptation);
 return {action:null,payload:{},name:'Refit a local brood',costKg:null,reason:gate||(!groups.length?'Grow an unadapted mobile body at this nursery first.':''),description:'Select one existing group in Mobile bodies. The native paid refit changes that group only; it keeps its capital, movement and supply obligations.'};
}
export function hiveMutationsView(s,f={},api={}){
 if(!s.hiveMutations||s.microbialOrigin&&s.microbialOrigin.stage!=='emerged')return null;
 const t=at(s,s.selectedSite);if(!t||authority(s,t,api))return null;
 const nodes=HIVE_MUTATIONS.map(d=>{const q=hiveMutationQuote(s,{id:d.id,siteId:t.id},api),j=s.hiveMutations.jobs.find(j=>j.id===d.id);return {...d,parents:d.parents.map(id=>({id,name:definition(id).name,learned:learned(s,id)})),learned:learned(s,d.id),learnedFrom:s.hiveMutations.learned.find(r=>r.id===d.id)?.source||null,quote:q,job:j?{...j,rate:f.siteRates?.[j.siteId]?.predatoryGrowthWork?.rate||0}:null,expressionOffer:expressionOffer(s,d,t,api),sourceName:sourceName[d.source]};});
 const broods=rows(s.forces?.groups).filter(g=>g.actorId==='player'&&['scout','warden',...HIVE_BROODS.map(b=>b.id),'gatherer','carrier','colossus'].includes(g.formId)).map(g=>({id:g.id,name:HIVE_BROODS.find(b=>b.id===g.formId)?.name||({scout:'Farwalker',warden:'Warden',gatherer:'Field gatherer',carrier:'Long-haul carrier',colossus:'Boundary colossus'})[g.formId],count:g.capital.length,siteId:g.location?.siteId||null,location:g.location?.kind==='site'?at(s,g.location.siteId)?.name:g.location?.kind==='travel'?'In passage':'Aboard a vessel',capitalKg:g.capital.reduce((a,b)=>a+b,0),adaptation:g.adaptation?.id||null,assigned:!!g.operationId||rows(s.forces?.reservations).some(r=>rows(r.groupIds).includes(g.id))||rows(s.projects).some(p=>p.groupId===g.id)}));
 return {siteId:t.id,siteName:t.name,branches:HIVE_BRANCHES,nodes,broods,pendingKg:hiveMutationsHeldMaterial(s),learnedCount:nodes.filter(n=>n.learned).length,description:'Learn from accessible living models, then pay to express each body. You can keep different feeding surfaces at different roots and spawn foragers, carriers and defenders together. Knowledge is shared; tissue, power, freight and food are not.'};
}
function validSource(p,d,s){
 if(!exact(p,'kind id siteId label')||typeof p.id!=='string'||!p.id||typeof p.label!=='string'||!p.label||p.label.length>250||p.siteId!==null&&!at(s,p.siteId))return false;
 if(['planetary-sample','planetary-harvest','planetary-expedition'].includes(p.kind))return p.siteId===null&&planetaryGeneticSources(s,d.source).some(r=>r.kind===p.kind&&r.id===p.id);
 if(p.kind==='legacy-expression')return !d.sourceReceiptRequired&&p.id===`${d.expression.kind}:${d.expression.id}`&&p.siteId===null;
 if(p.kind==='regional-sample')return p.id===p.siteId&&regionalSources[d.source]?.includes(p.id)&&(s.hungerBiosphere?.regions?.[p.siteId]?.harvestedStock||0)>=1;
 if(p.kind==='local-prey')return sourcePatches[d.source]?.includes(p.id)&&p.siteId===s.localHabitat?.siteId&&rows(s.localHabitat?.nodes).some(n=>n.id===p.id&&n.consumedKg>=.25);
 if(p.kind==='incorporated-cell')return ['membrane','ferment','photo'].includes(p.id)&&p.siteId===s.microbialOrigin?.siteId&&(['microbial','chemical'].includes(d.source)||d.source==='protective'&&p.id==='membrane')&&rows(s.microbialOrigin?.cellular?.actions).some(a=>a.kind==='encounter'&&a.id==='incorporate');
 if(p.kind==='living-field')return p.id===p.siteId&&fieldSites[d.source]?.includes(p.id);
 if(p.kind==='consumed-receipt')return d.source==='animal'&&rows(s.lifeAccount?.receipts).some(r=>mealKey(r)===p.id&&r.siteId===p.siteId&&r.outcome==='consumed'&&r.people>0);
 return false;
}
export function restoreHiveMutations(raw,s){
 if(raw===undefined)return createHiveMutations(s,{legacy:true});const fail=()=>{throw Error('Genetic learning and its paid experiments do not reconcile.');};
 if(!exact(raw,'version learned jobs spentKg recoveredKg lostKg usedKg')||raw.version!==1||!Array.isArray(raw.learned)||!Array.isArray(raw.jobs)||raw.learned.length+raw.jobs.length>HIVE_MUTATIONS.length-1||!['spentKg','recoveredKg','lostKg','usedKg'].every(k=>num(raw[k])))fail();
 const seen=new Set(),siteJobs=new Set();let used=0;
 for(const r of raw.learned){const d=definition(r.id),legacy=r.source?.kind==='legacy-expression';if(!exact(r,'id siteId costKg startedAt completedAt source')||!d||r.id==='web'||seen.has(r.id)||!num(r.startedAt)||!num(r.completedAt)||r.startedAt>r.completedAt||r.completedAt>s.elapsed||!validSource(r.source,d,s)||legacy&&(r.costKg!==0||r.siteId!==null)||!legacy&&(r.costKg!==d.cost||!at(s,r.siteId)||r.completedAt-r.startedAt+1e-8<d.duration))fail();seen.add(r.id);used+=r.costKg;}
 for(const r of raw.jobs){const d=definition(r.id);if(!exact(r,'id siteId costKg duration progress startedAt source')||!d||r.id==='web'||seen.has(r.id)||siteJobs.has(r.siteId)||!at(s,r.siteId)||r.costKg!==d.cost||r.duration!==d.duration||!num(r.startedAt)||r.startedAt>s.elapsed||!num(r.progress)||r.progress>=r.duration||r.progress>s.elapsed-r.startedAt+1e-7||r.source?.kind==='legacy-expression'||!validSource(r.source,d,s))fail();seen.add(r.id);siteJobs.add(r.siteId);}
 for(const r of [...raw.learned,...raw.jobs]){const d=definition(r.id);if(r.source.kind==='planetary-expedition'&&!planetaryCapabilityReceipts(s,d.source).some(p=>p.id===r.source.id&&p.completedAt<=r.startedAt))fail();if(r.source.kind!=='legacy-expression'&&(d.parents.some(id=>id!=='web'&&!raw.learned.some(p=>p.id===id&&p.completedAt<=r.startedAt))||d.discovery&&!rows(s.discoveries).includes(d.discovery)))fail();}
 if(Math.abs(used-raw.usedKg)>1e-7||Math.abs(hiveMutationsHeldMaterial({hiveMutations:raw})+raw.usedKg+raw.recoveredKg+raw.lostKg-raw.spentKg)>Math.max(1e-7,raw.spentKg*1e-8)||raw.spentKg>(s.stats?.spent||0)+1e-7)fail();
 return structuredClone(raw);
}

/** Knowledge gates a separately paid local field expression. */
export function planetaryGeneticCapability(s,theaterId,capability){const d=HIVE_MUTATIONS.find(d=>d.expression.kind==='planetary'&&d.expression.id===capability);const reason=!d?'Unknown planetary genetic expression.':!learned(s,d.id)?`Learn ${d.name.toLowerCase()} in Genetics, then express it at this field body.`:'';return {ok:!reason,reason,mutationId:d?.id||null,name:d?.name||capability};}
