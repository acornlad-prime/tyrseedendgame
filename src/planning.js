import {deprecatedPathsEnabled,primaryPlan} from './deprecated-paths.js';
import { distributedBodyOperatingCount } from './distributed-body.js';
import { expansionPlans } from './planning-expansion.js';
import { commissioningView } from './continuation.js';
import { motherResolutionReason } from './mother.js';
import { anatomyPlan } from './anatomy.js';
import { daughterAt, landUseReason, agreementAccess, territorialAccess, canTransit } from './governance.js';

const find=(items,id)=>items?.find(x=>x.id===id);
const req=(id,category,label,met,navigation={},advisory=false)=>({id,category,label,met:!!met,navigation,advisory});
const link=(tab,siteId=null,key=null)=>({tab,siteId,key});
const count=(s,id)=>s.organs?.[id]||0;
const operating=(s,id)=>s.sites.filter(t=>t.owned&&!daughterAt(s,t)&&t.owner!=='sibling').reduce((n,t)=>n+distributedBodyOperatingCount(s,t,id),0);
const heart=site=>site.core||site.organs?.heart>0||site.organs?.stellar_heart>0;
const TABS={build:'body',research:'discoveries',creature:'map',resolve:'relations',megaproject:'horizons',treaty:'relations',explore:'map',colonize:'map',finale:'horizons',defend:'relations'};

/** Read-only planning projections. Costs and the final authoritative blocker
 * come from the same validators as actions; this module never pays or starts work. */
export function planningView(s,view,catalog,api){
  const selected=find(s.sites,s.selectedSite),home=api.home(s),organs=catalog.organs,discoveries=catalog.discoveries;
  const entries=[...organs.map(d=>({kind:'build',d})),...discoveries.map(d=>({kind:'research',d})),...catalog.creatures.map(d=>({kind:'creature',d})),...catalog.resolutions.map(d=>({kind:'resolve',d})),...catalog.megaprojects.map(d=>({kind:'megaproject',d:{...d,act:4}})),...view.campaign.factions.map(d=>({kind:'treaty',d:{...d,act:3,cost:100,duration:60,attention:1,energy:2,description:'An access agreement preserves civic authority and pays for maintained local service.'}}))];
  for(const site of s.sites.filter(x=>(x.act||1)<=s.campaign.act&&!x.owned&&x.act!==5))entries.push({kind:site.discovered?'colonize':'explore',d:{...site,cost:view.siteActions[site.id][site.discovered?'colonize':'explore'].cost,duration:site.discovered?45:25,attention:1,energy:2}});
  entries.push(...view.late.finales.map(d=>({kind:'finale',d:{...d,act:5,requires:['seedcraft']}})),{kind:'defend',d:{id:'defend',name:'Prepare the perimeter',description:'Add 3 defense at this location for 180 seconds after completion.',cost:40,duration:25,attention:1,energy:2,requires:['defense']}});
  const plans=entries.map(({kind,d})=>{
    const engineQuote=api.quote(kind,d,selected),plan=kind==='research'?engineQuote.plan:null;
    const destination=kind==='finale'?find(s.sites,engineQuote.sourceId):['explore','colonize'].includes(kind)?find(s.sites,d.id):selected;
    const funding=kind==='finale'?destination:engineQuote.sourceId?find(s.sites,engineQuote.sourceId):['research','resolve','treaty','explore','colonize'].includes(kind)?home:selected;
    const cost=engineQuote.cost??d.cost,attention=plan?.attention??d.attention??(kind==='resolve'?2:1),energy=plan?.energy??(['build','creature'].includes(kind)?2:kind==='resolve'?3:d.energy??2),duration=plan?.duration??d.duration;
    const key=`${kind}:${d.id}`,requirements=[],dependencies=[];
    const navigation=kind==='resolve'&&d.id==='exodus'?{...link('operations',funding?.id,key),section:'campaign-command'}:link(TABS[kind],destination?.id,key);
    const add=(id,category,label,met,navigation={},advisory=false)=>requirements.push(req(id,category,label,met,navigation,advisory));
    add('act','Access',`Act ${d.act||1} reached`,s.campaign.act>=(d.act||1));
    for(const id of d.requires||[]){const organ=find(organs,id),definition=organ||find(discoveries,id),depKey=`${organ?'build':'research'}:${id}`;dependencies.push(depKey);add(`prerequisite:${id}`,organ?'Installed anatomy':'Knowledge',`${definition?.name||id}${organ?' installed in a body you command':''}`,organ?operating(s,id)>0:s.discoveries.includes(id),link(organ?'body':'discoveries',null,depKey));}
    if(kind==='research')for(const r of plan?.requirements||[])add(`source:${r.id}`,'Research source',r.label,r.met,link('discoveries',null,key));
    const common=api.requirements?.(cost,funding,attention)||[];
    const metLabels={life:'This life continues.',event:'No unanswered moment blocks work.',root:`A root at ${funding?.name||'the funding site'}.`,withdrawal:'No organized withdrawal commits this site.',differentiation:'No descendant differentiation commits this body.',delegating:'No transfer of authority commits this region.'};
    requirements.push(...common.map(r=>req(r.id,r.category,r.met?(metLabels[r.id]||r.label):r.label,r.met,link(r.category==='Attention'?'body':'map',funding?.id))));
    if(!common.length){add('root','Access',`A commanded root at ${funding?.name||'the funding site'}`,funding?.owned&&!api.authorityReason(s,funding),link('map',funding?.id));add('material','Material',`${cost} biomass at ${funding?.name||'the funding site'} (${Math.floor(funding?.biomass||0)} stored)`,(funding?.biomass||0)+1e-8>=cost,link('map',funding?.id));add('attention','Attention',`${attention} free attention (${Math.max(0,view.attentionCapacity-view.attentionUsed)} available)`,view.attentionCapacity-view.attentionUsed>=attention,link('body'));}
    if(kind==='build'||kind==='megaproject'){
      const layout=anatomyPlan(s,selected,d.id,{kind:kind==='megaproject'?'structure':'organ'});
      if(layout.after){add('space','Space',`${layout.extraSpace} body space at ${selected.name}; ${layout.before.space.free} free${layout.spaceGain?`; this structure adds ${layout.spaceGain}`:''}`,layout.after.spaceUsed-layout.after.spaceCapacity<=layout.before.space.over+1e-8,link('body',selected.id));add('support','Support',`${layout.extraLoad} structural support at ${selected.name}; ${layout.before.support.free} free${layout.supportGain?`; this structure adds ${layout.supportGain}`:''}`,layout.after.supportUsed-layout.after.supportCapacity<=layout.before.support.over+1e-8,link('body',selected.id));}
      else add('layout','Space',layout.reason||'A valid physical layout',layout.allowed,link('body',selected?.id));
      if(kind==='megaproject'||d.id==='ark'){const permissionReason=engineQuote.fundedPermission?'':landUseReason(s,selected,kind==='megaproject'?'infrastructure':'ark');add('permission','Access',permissionReason||(engineQuote.fundedPermission?'The funded named ark agreement is in force':'Named land-use permission is in force'),!permissionReason,link('relations',selected?.id));}
    }
    if(kind==='megaproject'){
      dependencies.push(`build:${d.organ}`);add('local-organ','Installed anatomy',`${find(organs,d.organ)?.name||d.organ} installed at ${selected.name}`,distributedBodyOperatingCount(s,selected,d.organ)>0,link('body',selected.id,`build:${d.organ}`));
      add('earth','Access','Planetary construction remains on Earth',selected.act!==5,link('map',selected.id));
      if(d.siteId)add('fixed-location','Access',`Build at ${find(s.sites,d.siteId)?.name}`,selected.id===d.siteId,link('horizons',d.siteId,key));
      if(daughterAt(s,selected))add('supply-route','Access','An agreed connected route from your funding heart',canTransit(s,selected)&&api.route(s,home?.id,selected.id),link('map',selected.id));
    }
    if(kind==='creature')add('nursery','Installed anatomy',d.id==='scout'?`Local listening tissue at ${selected.name}`:`An installed nursery at ${selected.name}`,d.id==='scout'?distributedBodyOperatingCount(s,selected,'senses')>0:['nursery','mobile_nursery','void_nursery'].some(id=>distributedBodyOperatingCount(s,selected,id)>0),link('body',selected.id,`build:${d.id==='scout'?'senses':'nursery'}`));
    if(kind==='resolve'){
      const sites=api.owned(s);add('roots','Access','Three roots under your command',sites.length>=3,link('map'));add('hearts','Installed anatomy','Two commanded sites with installed hearts',sites.filter(heart).length>=2,link('body',sites.find(x=>!heart(x))?.id,'build:heart'));
      const specs=d.id==='partnership'?[['research:symbiosis',s.discoveries.includes('symbiosis'),'Discover Selective exchange','Knowledge'],['pact',s.actors.cities.pact,'Accept the Free Cities water agreement','Commitment'],['uptime',s.actors.cities.pactUptime>=120,`Sustain water service for 120 seconds (${Math.floor(s.actors.cities.pactUptime)} served)`,'Work'],['trust',s.trust>=45,`45 trust (${Math.floor(s.trust)} now)`,'Commitment'],['envoy',api.freeGroup(s,'envoy',['city']),'An available, ready envoy stationed at Saint Orison','Support']]:d.id==='dominion'?[['research:sovereignty',s.discoveries.includes('sovereignty'),'Discover An answer of your own','Knowledge'],['wardens',s.creatures.warden>=3,'Three wardens','Support'],['shells',operating(s,'shell')>=2,'Two armored mantles','Installed anatomy'],['assault',s.stats.assaultsSurvived>0,'Survive the Directorate confrontation','Commitment']]:[['research:mobility',s.discoveries.includes('mobility'),'Discover Carry the hollow with you','Knowledge'],['ridge',find(s.sites,'ridge').owned,`Establish a root at ${find(s.sites,'ridge').name}`,'Access'],['nursery',operating(s,'nursery')>0,'Install a brood nursery','Installed anatomy'],['collectors',operating(s,'collector')>=3,'Install three collector crowns','Support']];
      for(const [id,met,label,category] of specs){if(id.startsWith('research:'))dependencies.push(id);add(id,category,label,met,link(category==='Knowledge'?'discoveries':category==='Installed anatomy'?'body':id==='envoy'||id==='wardens'?'operations':category==='Access'?'map':'relations',id==='envoy'?'city':id==='ridge'?'ridge':null,id.startsWith('research:')?id:null));}
    }
    if(kind==='finale'){
      dependencies.push('build:void_nursery');
      const stellar=api.owned(s).filter(x=>x.act===5&&heart(x)&&!api.authorityReason(s,x)&&(!x.owner||agreementAccess(s,x.owner))),a=s.late.ark,m=s.late.mother;
      add('stellar-home','Access','A lawful stellar root with its own viable heart',!!destination&&stellar.some(x=>x.id===destination.id),link('map',destination?.id));
      add('stellar-nursery','Installed anatomy','A nursery of new beginnings at a lawful stellar root you command',api.owned(s).some(x=>x.act===5&&distributedBodyOperatingCount(s,x,'void_nursery')>0&&!api.authorityReason(s,x)&&(!x.owner||agreementAccess(s,x.owner))),link('body',destination?.id,'build:void_nursery'));
      add('configuration','Commitment',view.configurations.reason||'At least one live strategic configuration is proven',view.configurations.ready,link('horizons'));
      const terms=motherResolutionReason(s,d.id);add('mother-terms','Commitment',terms||'The Mother terms for this chosen resolution are met',!terms,link('horizons'));
      if(d.id==='resist'){add('opposition','Commitment','Openly oppose Mother',m.opposed,link('horizons'));add('repelled','Support','Withstand at least one intervention',m.repelled>=1,link('operations'));add('two-homes','Access','Maintain two viable stellar homes under your direction',stellar.length>=2,link('map'));}
      if(d.id==='separate'){
        const port=find(s.sites,a.location),proof=commissioningView(s,destination,view);
        add('departure','Access','A built ark has launched beyond Earth',a.built&&a.launched,link('horizons'));
        add('landed','Access','The ark is landed at this home outside Mother’s holdings',!a.voyage&&port?.id===destination?.id&&port?.act===5&&!port.lineage&&heart(port),link('horizons'));
        add('ark-reserve','Material',`Keep 1,000 biomass aboard the ark (${Math.floor(a.biomass)} carried)`,a.biomass>=1000,link('horizons'));
        for(const r of proof.requirements)add(`proof:${r.id}`,'Independent home',`${r.label}: ${Number(r.value).toFixed(1)} / ${r.required} ${r.unit}`,r.met,link('map',destination?.id));
        add('proof-time','Work',`240 seconds of uninterrupted operation (${Math.floor(proof.progress)} observed)`,proof.progress>=240,link('horizons',destination?.id));
        add('proof-production','Work',`120 net locally produced biomass (${Math.floor(proof.produced)} produced)`,proof.produced>=120,link('horizons',destination?.id));
      }
    }
    if(kind==='treaty'){add('relations','Commitment',`Relations at least −30 (${Math.floor(d.relation)} now)`,d.relation>=-30,link('relations'));add('envoy','Support','An available, ready envoy at one of their territories',api.freeGroup(s,'envoy',s.sites.filter(x=>x.owner===d.id).map(x=>x.id)),link('operations',s.sites.find(x=>x.owner===d.id)?.id));}
    if(kind==='explore'){
      add('senses','Installed anatomy','Install listening tissue',operating(s,'senses')>0,link('body',null,'build:senses'));add('scout','Support','An available, ready Farwalker at a connected neighboring site',api.freeGroup(s,'scout',destination.neighbors),link('map',destination.id));
    }
    if(kind==='colonize'){
      dependencies.push('research:rooting');add('rooting','Knowledge','Discover More than one body',s.discoveries.includes('rooting'),link('discoveries',null,'research:rooting'));add('neighbor','Access','An adjacent root with an agreed route from your primary heart',destination.neighbors.some(id=>find(s.sites,id)?.owned&&canTransit(s,find(s.sites,id))&&api.route(s,home?.id,id)),link('map',destination.id));
      if(destination.owner){const access=territorialAccess(s,destination);add('treaty','Access',access?.kind==='water-service'?'Scoped water-service access to Saint Orison; no wider Cities access':`Lawful territorial access from ${destination.owner}`,!!access,link('relations',destination.id,access?.kind==='water-service'?null:`treaty:${destination.owner}`));}
      if(destination.act>=4){dependencies.push('research:continental');add('continental','Knowledge','Discover Thought across a continent',s.discoveries.includes('continental'),link('discoveries',null,'research:continental'));}
      if(destination.id==='city'){dependencies.push('research:language');add('language','Knowledge','Understand the visitors before claiming civic access',s.discoveries.includes('language'),link('discoveries',null,'research:language'));}
    }
    const workSite=kind==='research'||kind==='resolve'||kind==='treaty'||kind==='explore'||kind==='colonize'||kind==='finale'?funding:selected,rate=view.siteRates[workSite?.id],power=Math.max(0,(rate?.supply||0)-(rate?.demand||0));
    add('work-power','Work',`${duration}s base work at ${workSite?.name||'the work site'} · ${energy} project energy; ${power.toFixed(1)} uncommitted local energy now`,power+1e-8>=energy,link('body',workSite?.id),true);
    const blocked=engineQuote.disabledReason;
    if(blocked&&!requirements.some(r=>r.label===blocked))add('action-status','Current availability',blocked,false,link(TABS[kind],destination?.id));
    const complete=kind==='research'?s.discoveries.includes(d.id):kind==='build'?(selected.organs?.[d.id]||0)>0:kind==='megaproject'?(selected.structures||[]).some(x=>x.id===d.id):kind==='resolve'?s.campaign.path===d.id:kind==='treaty'?!!s.campaign.factions[d.id]?.treaty:kind==='creature'?(s.creatures?.[d.id]||0)>0:false;
    return {key,id:d.id,kind,name:d.name,act:d.act||1,description:d.description||'',dependencies:[...new Set(dependencies)],requirements,complete,blocked,sourceId:funding?.id,sourceName:funding?.name||'No commanded heart',sourceAccount:funding?{storedKg:funding.biomass,exportReserveKg:funding.reserve||0,workSiteName:workSite?.name,powerSupply:rate?.supply,powerDemand:rate?.demand,exportRate:rate?.transfer||0,importRate:rate?.importRate||0,freeAttention:Number.isFinite(view.attentionCapacity)&&Number.isFinite(view.attentionUsed)?Math.max(0,view.attentionCapacity-view.attentionUsed):null}:null,destinationId:destination?.id,destinationName:kind==='research'?'Your shared knowledge':kind==='treaty'?d.name:destination?.name||'',cost,duration,attention,energy,upkeep:['build','creature','megaproject'].includes(kind)?{energy:d.energy||0,biomass:d.fuel||0}:kind==='treaty'?{energy:1,biomass:0,scope:'per serviced civic territory',income:.15}:kind==='resolve'&&d.id==='partnership'?{energy:2,biomass:0}:null,effect:kind==='treaty'?'Lawful access and transit; civic ownership and treasury remain theirs. Maintained service pays up to 0.15 biomass/s per territory from their funds.':d.subtitle||d.description||'',navigation,routes:plan?.routes||[],routeName:plan?.routeLabel||'',reserve:funding?.reserve||0};
  });
  plans.push(...expansionPlans(s,view,catalog,api));
  const visiblePlans=deprecatedPathsEnabled(s)?plans:plans.filter(primaryPlan);
  const primaryPlans=plans.filter(primaryPlan),primaryDefaultKey=recommendedGoal(s,view,primaryPlans,true);
  const makeCampaignGoal=key=>key===null&&view.devouringCampaign?.objective?{...view.devouringCampaign.objective,navigation:{...link('operations'),section:view.planetaryInvasion?.active?'planetary-invasion':'campaign-command'}}:null;
  const primaryCampaignGoal=makeCampaignGoal(primaryDefaultKey),defaultKey=deprecatedPathsEnabled(s)?recommendedGoal(s,view,visiblePlans,false):primaryDefaultKey;
  return {plans:visiblePlans,defaultKey,campaignGoal:deprecatedPathsEnabled(s)?makeCampaignGoal(defaultKey):primaryCampaignGoal,primaryDefaultKey,primaryCampaignGoal,homeId:home?.id};
}

function recommendedGoal(s,view,plans,primary=!deprecatedPathsEnabled(s)){
  const has=key=>plans.some(p=>p.key===key),act=s.campaign.act;
  if((primary||view.devouringCampaign?.selected)&&(act<5||primary)){
    const research=['rooting','defense','language','mobility','sovereignty','cartography','delegation','continental','planetary_metabolism'];
    const byKey=new Map(plans.map(p=>[p.key,p]));
    const missing=(key,seen=new Set())=>{if(seen.has(key))return null;seen.add(key);const p=byKey.get(key);if(!p||p.complete||p.act>act)return null;for(const dep of p.dependencies){const next=missing(dep,seen);if(next)return next;}return key;};
    if(act===2&&!s.campaign.path){for(const id of research.slice(0,5)){const key=missing(`research:${id}`);if(key)return key;}if(has('resolve:exodus'))return 'resolve:exodus';}
    if(act>=3){for(const id of research){const key=missing(`research:${id}`);if(key)return key;}if(!primary&&has('predatory-finale:departure:colony'))return 'predatory-finale:departure:colony';if(primary)return null;}
  }
  if(act>=5)return 'finale:separate';
  if(act===4)return !s.late.ark.built&&!count(s,'ark')?'build:ark':!s.discoveries.includes('stellar_navigation')?'research:stellar_navigation':'megaproject:orbital_nursery';
  if(act===3)return ['canopy','delegation','continental'].filter(id=>!s.discoveries.includes(id)).map(id=>`research:${id}`)[0]||'research:closed_ecologies';
  for(const id of ['feeder','senses','cortex'])if(!count(s,id))return `build:${id}`;
  if(!s.discoveries.includes('rooting'))return 'research:rooting';
  if(view.ownedCount<2){const target=s.sites.find(x=>!x.owned&&x.neighbors.includes(view.homeId)&&x.act!==5);const key=`${target?.discovered?'colonize':'explore'}:${target?.id}`;if(has(key))return key;}
  if(s.sites.filter(x=>x.owned&&heart(x)).length<2)return 'build:heart';
  return !primary?'resolve:partnership':has('resolve:exodus')?'resolve:exodus':plans.find(p=>!p.complete)?.key||null;
}

/** A full, cycle-safe prerequisite closure. A shared dependency appears once. */
export function dependencyChecklist(planning,key){
  const map=new Map(planning.plans.map(p=>[p.key,p])),seen=new Set(),rows=[];
  const visit=(id,depth)=>{if(seen.has(id))return;seen.add(id);const plan=map.get(id);if(!plan)return;for(const dependency of plan.dependencies)visit(dependency,depth+1);rows.push({...plan,depth});};
  visit(key,0);
  const requiredStates=new Map();
  for(const parent of rows)for(const requirement of parent.requirements){const dependency=requirement.navigation?.key;if(parent.dependencies.includes(dependency)){if(!requiredStates.has(dependency))requiredStates.set(dependency,[]);requiredStates.get(dependency).push(requirement.met);}}
  return rows.map(plan=>({...plan,prerequisiteMet:plan.key===key?plan.complete:requiredStates.has(plan.key)?requiredStates.get(plan.key).every(Boolean):plan.complete}));
}
