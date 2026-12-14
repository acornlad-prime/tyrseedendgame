import { LIVING_CONFLICT_RULES } from './living-conflict-content.js';
import { earthSiteForState } from './earth-setting.js';
const rows = x => Array.isArray(x) ? x : [];
const clamp = x => Math.max(0, Math.min(1, Number(x) || 0));
const site = (s,id) => rows(s.sites).find(t=>t.id===id);
/** Regional doctrine changes objectives and retreat policy, not just rates.
 * Each entry uses the existing atlas access, settlements and workshops; a
 * country label grants neither a new army nor remote target knowledge. */
const HUMAN_THEATERS=Object.freeze({
 'Antarctica':{name:'Station evacuation network',priorities:['evacuation','protection','interdict'],organTargets:['feeder','conduit','collector','shell','mobile_nursery'],withdrawAt:.85,defense:'Protect the few inhabited research stations and their evacuation approaches. Do not sacrifice the whole station force on exposed ice.',methods:'Short local defense and evacuation; distant ocean crossings still require vessels.'},
 'South America':{name:'Port and river corridor defense',priorities:['interdict','evacuation','protection'],organTargets:['conduit','mobile_nursery','feeder','collector','shell'],withdrawAt:.7,defense:'Hold the ports and river gateways that connect dispersed inland communities; sever witnessed feeding links before committing an inland assault.',methods:'Gateways and paid convoys matter more than occupying every patch of ground.'},
 'Europe':{name:'Industrial mutual defense',priorities:['protection','interdict','clearance'],organTargets:['conduit','feeder','mobile_nursery','collector','shell'],withdrawAt:.65,defense:'Keep staffed factories, pumps and overlapping road corridors operating. Protect the industrial base, then cut exposed supply junctions.',methods:'Dense infrastructure supports local reinforcement and supplied clearance, not an unlimited force pool.'},
 'Asia':{name:'Crowded refuge and utility defense',priorities:['evacuation','protection','interdict'],organTargets:['feeder','conduit','mobile_nursery','collector','shell'],withdrawAt:.75,defense:'Move threatened residents through funded refuges while holding water, food and port infrastructure. Island fronts depend on separate passages.',methods:'Civilian routes come before offensives in populated districts; coastal supply links are interdiction targets.'},
 'Africa':{name:'Watershed and dispersed refuge defense',priorities:['evacuation','clearance','strike'],organTargets:['feeder','collector','mobile_nursery','conduit','shell'],withdrawAt:.8,defense:'Use remaining communities and watershed refuges as anchors. Clear witnessed feeding growth rather than chasing an unseen core through dense habitat.',methods:'Dispersed terrain favors evacuation and bounded peripheral raids, not a single continent-wide battle.'},
 'North America':{name:'Long-distance junction defense',priorities:['interdict','protection','strike'],organTargets:['mobile_nursery','conduit','feeder','collector','shell'],withdrawAt:.75,defense:'Keep the sparse observatories and long supply junctions functioning. Cut an observed bridge or mobile brood source instead of attacking hidden interior anatomy.',methods:'Preserve thinly spread formations and concentrate on a few observed routes.'},
 'Oceania':{name:'Water-point containment',priorities:['protection','strike','evacuation'],organTargets:['feeder','collector','mobile_nursery','conduit','shell'],withdrawAt:.85,defense:'Defend surviving water and station infrastructure. Avoid wasting an isolated force in long unsupported pursuits across dry ground.',methods:'Strong withdrawal thresholds and local water-point defense; organ raids need an exposed, reachable target.'},
 'Atlantic Ocean':{name:'Maritime passage defense',priorities:['interdict','evacuation','protection'],organTargets:['conduit','mobile_nursery','feeder','collector','shell'],withdrawAt:.8,defense:'Protect paid vessels and landing sites. A disconnected ocean front cannot be reinforced as if it were neighboring soil.',methods:'Passage, cargo and receiving ports determine which operations are possible.'}
});
export function humanTheaterDoctrine(s,siteId){
 const t=site(s,siteId),meta=t&&earthSiteForState(s,siteId),continent=meta?.continent||'Earth';
 const profile=HUMAN_THEATERS[continent]||{name:'Local civil defense',priorities:['evacuation','protection','strike'],organTargets:['conduit','feeder','collector','mobile_nursery','shell'],withdrawAt:.75,defense:'Protect surviving communities and only attack locally witnessed targets.',methods:'Existing routes, sources and formations remain necessary.'};
 const maritime=/coastal|island|deep-ocean/.test(meta?.biome||'');
 return {...profile,continent,jurisdiction:meta?.jurisdiction||'',anchor:maritime||/industrial|urban|research-station/.test(meta?.biome||''),maritime,priorities:maritime?['interdict','evacuation','protection',...profile.priorities.filter(k=>!['interdict','evacuation','protection'].includes(k))]:[...profile.priorities]};
}
/** Read-only strategy projections. Native population, paid organs, forces and
 * logistics remain the only owners; a geographic label never creates capacity. */
export function civicWorkforceFraction(s,id) {
 const t=site(s,id),initial=Number(t&&earthSiteForState(s,id)?.population)||0;
 return !(t?.population>0)?0:initial>0?clamp(t.population/initial):1;
}
export function occupiedInfrastructure(s, id) {
 const t=site(s,id),meta=t&&earthSiteForState(s,id),occupied=!!t?.owned&&t.administration==='rule';
 const workforce=civicWorkforceFraction(s,id);
 const industrial=clamp((t?.industry||0)/12),health=clamp(t?.health);
 const efficiency=occupied&&!t.ruined?workforce*industrial*health:0;
 return {occupied,workforce,efficiency,workers:Math.max(0,t?.population||0),reason:'Residents retain their own population account; no commandeered labor or organism work bonus is assumed. Physical access and finite prepared material are distinct from human economic production.'};
}
export function campaignGeography(s, siteId, domainId=null, mode='harvest') {
 const t=site(s,siteId),meta=t&&earthSiteForState(s,siteId),biome=meta?.biome||'',staff=occupiedInfrastructure(s,siteId);
 let id='frontier',name='Evacuation frontier',survey=1,foothold=1,working=1,returning=1,upkeep=1;
 let problem='Dispersed populations can leave along surviving routes. A raid can take an opportunity without committing a permanent garrison.';
 if(domainId==='ocean'||/coastal|island|deep-ocean/.test(biome)) {id='maritime';name='Maritime supply';survey=.85;returning=.7;upkeep=1.2;problem='Separated coastlines expose cargo and tie up vessels. Retained conversion tissue avoids hauling output home; paid marine anatomy, not port workers, carries the cargo.';}
 else if(/industrial|urban/.test(biome)){id='industrial';name='Industrial corridor';foothold=.75;returning=.8;problem='Roads and factories support organized reinforcement. Existing exposed stocks can save extraction work; living residents do not speed biological work.';}
 else if(/rainforest|wetland|boreal|woodland/.test(biome)){id='ecological';name='Dense living terrain';survey=.8;working=mode==='convert'?1:.85;upkeep=mode==='convert'?1:1.1;problem='Dense habitat hides dispersed feeding networks. Conversion fits the terrain; stripped cargo needs a slower collection network and finite source stock.';}
 else if(/arid|tundra|polar|glacial/.test(biome)||domainId==='antarctica'){id='exposed';name='Exposed logistics';upkeep=1.25;working=mode==='convert'?.85:1;problem='Cold or dry ground makes permanent tissue expensive to sustain. Short stripping expeditions avoid committing still more immobile metabolism.';}
 return {id,name,biome,continent:meta?.continent||'Earth',doctrine:humanTheaterDoctrine(s,siteId),problem,phaseFactors:{survey,foothold,working,returning},upkeepFactor:upkeep,staff};
}
/** Ranking sees only capabilities and routes already in this actor's report.
 * It does not inspect hidden organs, player cargo or unobserved settlements. */
export function observedHumanPriorities(s, actorId, observation, {harmful=false,access=false,captives=false}={}) {
 if(!harmful)return access?['interface','alternative','protection']:['protection','alternative'];
 const e=observation,geo=campaignGeography(s,e.siteId),caps=rows(e.capabilities),kinds=[];
 if(captives)kinds.push('rescue');
 const finale=s.predatoryFinale?.current;
 if(finale?.status==='committed'&&finale.siteId===e.siteId)kinds.push(rows(e.connections).length?'interdict':'strike');
 if(geo.id==='maritime'&&rows(e.connections).length)kinds.push('interdict');
 for(const kind of geo.doctrine.priorities){if(kind==='interdict'&&!rows(e.connections).length||kind==='clearance'&&rows(e.targets).length<2)continue;kinds.push(kind);}
 if(geo.id==='industrial')kinds.push('protection','interdict');
 if(actorId==='cities'||geo.id==='frontier')kinds.push('evacuation');
 if(caps.includes('conduit')&&rows(e.connections).length)kinds.push('interdict');
 if(caps.includes('feeder')||caps.includes('collector'))kinds.push('strike');
 return [...new Set([...kinds,'rescue','clearance','strike','interdict','protection','evacuation','alternative'])];
}
/** Mobilize against counted exterior defenders, not total hidden biomass.
 * The report stores nominal observed force power so ordinary readiness changes
 * do not invent a new intelligence report every few seconds. */
export function observedHumanResponse(observation,kind,actorId){
 const visible=observation?.forceProfile,base=kind==='clearance'?2:1;
 const shells=rows(observation?.targets).find(t=>t.organId==='shell')?.organCosts?.length||0;
 const needed=base+Math.ceil((visible?.strength||0)*2.5)+Math.max(0,shells-1);
 const desiredBodies=Math.min(24,needed);
 const ordinary={directorate:70,cities:50,combine:60,renewal:40}[actorId]||40;
 const support=Math.min(2000,Math.max(ordinary+(kind==='clearance'?30:0),desiredBodies>base?desiredBodies*18:0));
 return {desiredBodies,support,overwhelming:needed>24,observedBodies:visible?.bodies||0,observedStrength:visible?.strength||0};
}
export function observedOrganTarget(observation, s=null) {
 const priority=s?humanTheaterDoctrine(s,observation?.siteId).organTargets:['conduit','feeder','collector','mobile_nursery','nursery','shell'];
 return [...rows(observation?.targets)].sort((a,b)=>(priority.indexOf(a.organId)<0?99:priority.indexOf(a.organId))-(priority.indexOf(b.organId)<0?99:priority.indexOf(b.organId)))[0];
}
export function observedConnectionTarget(s, observation) {
 const known=new Map();
 for(const e of rows(s.livingConflict?.observations))if(e.actorId===observation?.actorId&&(s.elapsed||0)-e.lastSeenAt<=LIVING_CONFLICT_RULES.observationLifetime)known.set(e.siteId,e);
 known.set(observation.siteId,observation);
 const graph=new Map();const connect=(a,b)=>{if(!graph.has(a))graph.set(a,new Set());graph.get(a).add(b);};
 for(const e of known.values())for(const edge of rows(e.connections)){connect(e.siteId,edge.toId);connect(edge.toId,e.siteId);}
 const reachable=blocked=>{const seen=new Set([observation.siteId]),todo=[observation.siteId];while(todo.length){const a=todo.pop();for(const b of graph.get(a)||[]){if(blocked&&((a===observation.siteId&&b===blocked)||(a===blocked&&b===observation.siteId)))continue;if(!seen.has(b)){seen.add(b);todo.push(b);}}}return seen;};
 const original=reachable(null),finale=s.predatoryFinale?.current;
 const score=edge=>{const remaining=reachable(edge.toId),other=known.get(edge.toId),caps=rows(other?.capabilities);return (original.size-remaining.size)*10+rows(other?.connections).length*2+Number(caps.includes('conduit'))*4+Number(caps.includes('feeder'))*2+Number(finale?.status==='committed'&&known.has(finale.siteId)&&original.has(finale.siteId)&&!remaining.has(finale.siteId))*100;};
 return [...rows(observation?.connections)].sort((a,b)=>score(b)-score(a)||String(a.toId).localeCompare(String(b.toId)))[0];
}
export function campaignStrategyView(s,siteId,domainId=null) {
 const geography=campaignGeography(s,siteId,domainId),t=site(s,siteId);
 return {geography,approaches:[
 {id:'raid',name:'Raid and leave',benefit:'Take a bounded captive convoy without occupying the region. Existing mobile processors can work away from a center.',cost:'Real escorts, carried fuel and return travel stay committed; captives and cargo remain rescuable until arrival.'},
 {id:'occupation',name:'Hold the infrastructure',benefit:'Keep a supplied position and access its actual finite stocks. Territory gives an operating base, not free food.',cost:'Garrison bodies and supplies remain committed. People remain in their own population account; no labor bonus is assumed.',staff:occupiedInfrastructure(s,siteId)},
 {id:'feeding',name:'Grow a feeding territory',benefit:'Finite prey and substrate become supplied biological capacity, retained field tissue or physically returned cargo.',cost:'A larger body has continuous maintenance and finite fuel. An isolated or exhausted front stops contributing; it never creates endless food.'}
 ],activity: t?.owned?`At ${t.name}: ${Math.round(t.biomass||0)} kg local reserve; ${Math.round(t.population||0).toLocaleString('en-US')} living residents. ${geography.problem}`:geography.problem};
}
