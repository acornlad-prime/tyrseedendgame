import { archivedCommunityConsumed } from './community-hunt-archive.js';
/** Read-only, selected-site section. Geometry is illustrative, not a census or scale map. */
import { ORGANS } from './content.js';
import { LATE_ORGANS } from './late-content.js';
import { earthSiteName } from './earth-setting.js';
const definitions = [...ORGANS,...LATE_ORGANS];
const n = value => Number.isFinite(value) ? Math.max(0,value) : 0;
const local = (rows,id) => (rows || []).filter(r=>r.siteId===id);
const unique = rows => [...new Map(rows.filter(r=>r.id).map(r=>[r.id,r])).values()];
const families = [
 ['feeding','Feeding folds',['feeder','reef','extractor','refinery']],
 ['energy','Metabolic tissue',['collector','solar','furnace','stellar_heart']],
 ['nerve','Nerve chambers',['senses','cortex','deepcortex','relay','archive']],
 ['nursery','Brood chambers',['nursery','mobile_nursery','void_nursery']],
 ['transit','Material transit',['conduit','carrier_gate','worldroot','ark']],
 ['mantle','Protective tissue',['shell','bulwark','canopy_organ']],
];
export function bodyCutawayView(s, view={}, siteId=s?.selectedSite) {
 const site=s?.sites?.find(t=>t.id===siteId);
 if(view.presentation&&!view.presentation.mapSites?.some(t=>t.id===siteId&&t.information?.current===true))return null;
 if(!site?.discovered || (site.act||1)>(s.campaign?.act||1) || (s.microbialOrigin && s.microbialOrigin.stage!=='emerged')) return null;
 const organs=definitions.filter(d=>n(site.organs?.[d.id])>0).map(d=>({id:d.id,name:d.name,count:n(site.organs[d.id])}));
 if(!site.core&&!organs.length) return null;
 const parts=families.map(([id,name,ids])=>({id,name,organs:organs.filter(o=>ids.includes(o.id))})).filter(p=>p.organs.length);
 const minds=unique(local(s.hungerMinds?.people,siteId)).filter(r=>['active','suspended'].includes(r.status));
 const batches=unique(local(s.hungerIncorporation?.batches,siteId)).filter(r=>['supported','suspended'].includes(r.status)&&n(r.count)>0);
 const cohortPeople=batches.reduce((sum,b)=>sum+n(b.count),0), activeCohortPeople=batches.filter(b=>b.status==='supported').reduce((sum,b)=>sum+n(b.count),0);
 const activeMinds=minds.filter(r=>r.status==='active').length;
 const unified=local(s.hungerUnification?.tissues,siteId).filter(t=>t.status!=='lost');
 const unifiedPeople=unified.reduce((n,t)=>n+t.count,0),unifiedSupported=unified.filter(t=>t.status==='supported').reduce((n,t)=>n+t.count,0);
 const identityLosses=local(s.lifeAccount?.receipts,siteId).filter(r=>['consumed','destroyed','conversion-death'].includes(r.outcome)).reduce((n,r)=>n+r.people,0)+archivedCommunityConsumed(s,siteId);
 const rate=view.forecast?.siteRates?.[siteId] || view.siteRates?.[siteId];
 const maintenance=Number.isFinite(rate?.maintenanceFactor)?Math.min(1,n(rate.maintenanceFactor)):null;
 const scars=unique(local(s.lifeBody?.scars,siteId));
 const growth=local(s.projects,siteId).filter(p=>['build','megaproject','molt','unpack'].includes(p.kind));
 const health=Number.isFinite(site.health)?Math.min(1,n(site.health)):null;
 const strategy=s.hungerSovereignty?.strategy;
 const route=({cultivation:'Cultivation keeps the feeding surfaces dependent on a replenishing local landscape.',parasitism:'Parasitic feeding keeps this body dependent on the source it draws from.',migratory:'A moving hunger still needs material at its present body.',conversion:'Conversion does not turn destroyed people into living residents.'})[strategy] || 'Installed anatomy determines what this body can do here.';
 const human=minds.length||cohortPeople ? `${activeMinds} retained Minds and ${activeCohortPeople} incorporated people have active support here.${minds.length-activeMinds+cohortPeople-activeCohortPeople>0?' Other surviving chambers are suspended; continuity is at risk.':''} ${minds.some(r=>r.mode==='compelled')||batches.some(b=>b.coercive)?'Compelled custody is not permission to participate.':'Living support alone does not grant permission to work.'}` : 'No retained Minds or living incorporated cohorts are recorded inside this section. Nearby settlement residents are not drawn as occupants.';
 return {siteId,name:earthSiteName(site),paused:!!s.paused,core:!!site.core,reserveHearts:n(site.organs?.heart),parts,organs,health,maintenance,food:n(site.feedstock),biomass:n(site.biomass),growth:growth.length,scars:scars.map(r=>({id:r.id,kind:r.kind})),ruined:!!site.ruined,minds:minds.length,activeMinds,cohortPeople,activeCohortPeople,suspendedPeople:minds.length-activeMinds+cohortPeople-activeCohortPeople,sitePopulation:n(site.population),unifiedPeople,unifiedSupported,identityLosses,human:human+(unifiedPeople?` ${unifiedPeople} former identities now form one non-autonomous living network; ${unifiedSupported} are currently supported. They are not residents in separate chambers.`:''),scientific:`${health===null?'Tissue condition is unmeasured.':`Local tissue health is ${Math.round(health*100)}%.`} ${maintenance===null?'No current maintenance forecast is supplied.':`Current maintenance coverage is ${Math.round(maintenance*100)}%.`} ${route}`,summary:`${earthSiteName(site)}. ${organs.reduce((sum,o)=>sum+o.count,0)} installed organs; ${minds.length} retained Minds; ${cohortPeople} living incorporated people. These people are subsets of the local census, not additional population. ${unifiedPeople} former identities are unified living tissue, outside the independent census; ${identityLosses} destructive losses are separately recorded.`};
}
