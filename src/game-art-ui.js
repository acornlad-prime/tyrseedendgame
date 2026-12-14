import {GAME_ART_MANIFEST} from './game-art-manifest.js';
import {newsPublicationCurrent} from './world-news.js';
import {PLANETARY_THEATERS} from './planetary-theater-content.js';

const rows=x=>Array.isArray(x)?x:[];
const positive=x=>Number.isFinite(x)&&x>0;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const organs=['substrate','feeder','collector','senses','cortex','shell','nursery','heart','conduit'];
const expressions=['marine-circulation','buried-nodes','radiation-repair','sacrificial-layers','distributed-synapse'];
const sites=['city','hollow','uplands','coast','floodplain','granary','forest','foundry','plateau','metropolis','archipelago','saltfront','shield','caldera','desert','icevault'];
const processes=['feeding','refit','expand','perfusion','brood','reclaim','hidden-implant','hidden-mature','hidden-emerging','hidden-colony','reconfigure','hunt-return'];
const news=['hidden_exposed','anomaly','discovery','evacuation','displacement','consumption','territorial_loss','defense','nuclear','supply_disruption','catastrophe','retreat'];
/** This vocabulary is independent of the manifest. A misspelled/future requirement
 * never becomes true merely because an asset declared it. */
export const GAME_ART_TAGS=Object.freeze(['body:rooted','stage:cell','stage:colony','stage:tissue','stage:integrating','shape:film','shape:cluster','shape:branch','phase:planetary',
 ...['hive_crawler','hive_porter','hive_interceptor'].map(x=>'creature:'+x),...organs.map(x=>'organ:'+x),...expressions.map(x=>'expression:'+x),...['sieve','lure','jaws'].map(x=>'mutation:'+x),...sites.map(x=>'site:'+x),...processes.map(x=>'process:'+x),...news.map(x=>'news:'+x),
 'transition:multicellular','transition:planetary','transition:hunt-return','ending:planetary-organism']);
const knownTags=new Set(GAME_ART_TAGS);
const result=(placement,tags,extra={})=>({placement,tags:[...new Set(tags)],...extra});
const cargoPresent=c=>['mineralKg','waterKg','carbonKg'].some(k=>positive(c?.[k]));
const completedHunt=h=>rows(h?.sorties).some(r=>r.status==='returned'&&r.intercepted&&r.guidanceQuality>0)&&cargoPresent(h?.cargo);

/** Read-only adapters accept the already-authoritative native view records.
 * No image grants discovery, an organ, an outcome, or a living population. */
export function gameArtContext(surface,c={}){
 const tags=[],site=c.site,body=c.body,node=c.node;
 if(surface==='microbial'){
  const v=c.view;if(!v||v.legacy||!v.active)return null;
  if(v.stage==='cell')tags.push('stage:cell');
  else if(['colony','habitat'].includes(v.stage)&&['film','cluster','branch'].includes(v.cellular?.geometry))tags.push('stage:colony','shape:'+v.cellular.geometry);
  else if(v.stage==='tissue')tags.push('stage:tissue');
  else if(v.stage==='emerged')tags.push('body:rooted');
  return result('organism',tags);
 }
 if(surface==='environment'){
  if(!site||site.discovered!==true||site.ruined||!sites.includes(site.id)||site.information&&(site.information.current!==true||['unknown','stale'].includes(site.information.status)))return null;
  // The hollow is a mineral fissure, not an inhabited civic scene. All other
  // environment paintings depict ordinary uninfested places, not ruined targets.
  if(site.id!=='hollow'&&(site.owned||site.administration==='rule'||!positive(site.population)))return null;
  return result('environment',['site:'+site.id]);
 }
 if(surface==='organ'){
  const id=c.organId;
  if(id==='substrate'){
   // energy capacity counts completed living plants, unlike organicKg which
   // also includes unfinished construction in the native substrate proof.
   if(positive(c.substrateNode?.energyCapacityPerSecond))tags.push('organ:substrate');
  }else if(organs.includes(id)&&site?.discovered===true&&!site.ruined&&site.owned){
   if(positive(site.organs?.[id]))tags.push('organ:'+id);
   else if(rows(c.knownOrgans).some(o=>o.id===id))return result('anatomy',['organ:'+id],{preview:true});
  }
  if(c.mutation?.learned===true&&['sieve','lure','jaws'].includes(c.mutation.id))return result('anatomy',['mutation:'+c.mutation.id],{preview:true});
  if(expressions.includes(c.expression)&&positive(node?.tissueKg)&&rows(node.expressions).some(e=>(typeof e==='string'?e:e.id)===c.expression))tags.push('expression:'+c.expression);
  return result('anatomy',tags);
 }
 if(surface==='organism'){
  const group=c.group;
  if(group&&positive(group.count)&&positive(group.capitalTotal??group.capitalKg)&&['hive_crawler','hive_porter','hive_interceptor'].includes(group.formId))tags.push('creature:'+group.formId);
  else if(positive(node?.tissueKg)){
   const definition=PLANETARY_THEATERS.find(t=>t.id===node.theaterId);if(!definition)return null;
   const ocean=definition.domainId==='ocean';
   if(ocean&&rows(node.expressions).some(e=>(typeof e==='string'?e:e.id)==='marine-circulation'))tags.push('expression:marine-circulation');
   else tags.push('phase:planetary');
  }else if(c.awakening?.integration?.enabled&&rows(c.awakening.stages).some(s=>s.id==='cortex'&&rows(s.components).some(x=>positive(x.livingKg))))tags.push('stage:integrating');
  else if(site?.discovered===true&&site.owned&&!site.ruined&&(Object.values(site.organs||{}).some(positive)||c.origin?.stage==='emerged'&&c.origin.siteId===site.id))tags.push('body:rooted');
  return result('organism',tags);
 }
 if(surface==='process'){
  const r=c.report||{},j=r.job;
  if(c.kind==='refit'&&j&&positive(j.duration)&&j.progress<j.duration){
   if(j.kind==='expand'&&r.form)tags.push('process:expand');
   else if(r.form)tags.push('process:refit');
  }else if(c.kind==='feeding'){
   // A positive aggregate processing rate may be people or samples. This
   // leaf-litter concept is restricted to an already-working paid forest
   // harvest, with no competing non-ecological processing owner.
   const h=node?.standingHarvest;
   if(h?.enabled&&h.sourceSiteId==='forest'&&h.sourceDomainId==null&&positive(h.processedKg)&&h.limitKg>h.processedKg&&positive(node.tissueKg)&&positive(node.processingRateKgPerSecond)&&positive(node.health??node.operatingFactor)&&positive(node.fuelKg)&&node.commitment!=='hold'&&!node.processingOrder&&!node.samplingOrder&&!node.frontier)tags.push('process:feeding');
  }
  else if(c.kind==='perfusion'&&rows(r.flow?.cohorts).some(x=>positive(x.amountKg)))tags.push('process:perfusion');
  else if(c.kind==='brood'&&j?.kind==='creature'&&j.target==='hive_crawler'&&site?.owned&&!site.ruined&&positive(site.organs?.nursery)&&j.siteId===site.id)tags.push('process:brood');
  else if(c.kind==='reclaim'&&positive(node?.reclaimingKg))tags.push('process:reclaim');
  else if(c.kind==='hidden'&&body){
   const alive=positive(body.liveHosts)&&['implanting','growing','concealed','travelling','working','isolated'].includes(body.status);
   if(body.status==='implanting'&&alive)tags.push('process:hidden-implant');
   else if(body.status==='emerging'&&(body.hostFate==='consumed'||body.liveHosts===0&&positive(body.deadHosts)))tags.push('process:hidden-emerging');
   else if(alive&&body.rooted)tags.push('process:hidden-colony');
   else if(alive&&['growing','concealed','travelling','working','isolated'].includes(body.status))tags.push('process:hidden-mature');
  }else if(c.kind==='reconfigure'&&positive(c.substrateNode?.energyCapacityPerSecond)&&rows(c.substrateNode.orders).some(o=>o.kind==='reconfigure'&&o.status==='working'&&o.requestedKg>o.processedKg))tags.push('process:reconfigure');
  else if(c.kind==='hunt-return'&&c.hunt?.active?.status==='returning'&&cargoPresent(c.hunt.active.cargo))tags.push('process:hunt-return');
  return result('process',tags);
 }
 if(surface==='news'){
  const s=c.state,p=rows(s?.worldNews?.publications).find(p=>p.id===c.publication?.id);
  if(!p||!p.evidence||!news.includes(p.evidence.trigger))return null;
  // These paintings make narrower claims than a generic defense/retreat topic.
  if(p.evidence.trigger==='defense'&&p.evidence.eventKind!=='swarm-defeated'||p.evidence.trigger==='retreat'&&p.evidence.eventKind!=='human-retreat')return null;
  const historical=!newsPublicationCurrent(s,p);
  if(historical&&c.archive!==true)return null;
  return result('news',['news:'+p.evidence.trigger],{historical,publishedAt:p.publishedAt});
 }
 if(surface==='transition'){
  const s=c.state;
  if(c.kind==='multicellular'&&s?.microbialOrigin?.stage==='emerged')tags.push('transition:multicellular');
  else if(c.kind==='planetary'&&positive(node?.tissueKg))tags.push('transition:planetary');
  else if(c.kind==='hunt-return'&&completedHunt(c.hunt))tags.push('transition:hunt-return');
  else if(c.kind==='ending'&&s?.ending?.kind==='planetary-organism')tags.push('ending:planetary-organism');
  return result('transition',tags,{historical:true});
 }
 return null;
}

/** Dependency injection keeps the renderer testable without pretending a planned
 * image exists. Production uses only static URLs in the reviewed manifest. */
export function createGameArtRenderer(manifest){
 const records=new Map(rows(manifest).map(a=>[a.id,a]));
 const eligible=(a,context)=>!!a&&a.status==='ready'&&typeof a.src==='string'&&a.src.length>0&&!/^\s*(?:javascript|data):/i.test(a.src)&&context&&a.placement===context.placement&&rows(a.requires).length>0&&rows(a.requires).every(t=>knownTags.has(t)&&rows(context.tags).includes(t))&&rows(a.excludes).every(t=>knownTags.has(t)&&!rows(context.tags).includes(t));
 function select(surface,context={}){
  const native=gameArtContext(surface,context);if(!native)return null;
  const a=rows(manifest).find(a=>(!context.artId||a.id===context.artId)&&eligible(a,native));
  return a?{id:a.id,...native}:null;
 }
 function render(selection,options={}){
  const context=typeof selection==='string'?{...options,id:selection}:selection;
  const a=records.get(context?.id);if(!eligible(a,context))return '';
  const dimension=(x,fallback)=>Number.isInteger(x)&&x>=64&&x<=8192?x:fallback;
  const width=dimension(a.width,1536),height=dimension(a.height,1024);
  const note=context.preview?'Anatomy study · not installed tissue.':context.historical?'Historical illustration · not a current scene.':'Concept illustration · not a measured or live view.';
  const dated=context.historical&&Number.isFinite(context.publishedAt)?` Report published ${Math.floor(context.publishedAt/3600)}h ${Math.floor(context.publishedAt%3600/60)}m.`:'';
  return `<figure class="game-artwork${context.preview?' is-preview':''}${context.historical?' is-historical':''}" data-key="game-art-${esc(a.id)}" data-game-art="${esc(a.id)}"><img src="${esc(a.src)}" alt="${esc(a.alt||a.title)}" loading="lazy" decoding="async" width="${width}" height="${height}"><figcaption><strong>${esc(a.title)}</strong><span>${esc(note)}${esc(dated)}${options.caption?' '+esc(options.caption):''}</span><a class="game-art-full" href="${esc(a.src)}" target="_blank" rel="noopener noreferrer" aria-label="Open full illustration (opens in a new tab)">Open full illustration</a></figcaption></figure>`;
 }
 return Object.freeze({select,render});
}
const renderer=createGameArtRenderer(GAME_ART_MANIFEST);
export const selectGameArtwork=renderer.select;
export const gameArtwork=renderer.render;
export function gameArtworkFor(surface,context={},options={}){return gameArtwork(selectGameArtwork(surface,context),options);}
