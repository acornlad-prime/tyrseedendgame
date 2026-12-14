/** Read-only physical campaign projection. All quantities retain their native owner. */
import { ORGANS } from './content.js';
import { LATE_ORGANS } from './late-content.js';
import { earthSiteName } from './earth-setting.js';
const rows = x => Array.isArray(x) ? x : [];
const n = x => Number.isFinite(x) ? Math.max(0,x) : 0;
const defs = [...ORGANS,...LATE_ORGANS];
const groups = [
 ['feeding','Feeding',['feeder','reef','extractor']],
 ['processing','Processing',['refinery','furnace']],
 ['circulation','Circulation',['conduit','carrier_gate','worldroot','ark']],
 ['defense','Defense',['shell','bulwark','canopy_organ']],
 ['sensing','Sensing',['senses','cortex','deepcortex','relay']],
 ['brood','Brood',['nursery','mobile_nursery','void_nursery']],
];
export function campaignBodyHistoryView(s, view={}, siteId=s?.selectedSite) {
 if(!s || (s.microbialOrigin && s.microbialOrigin.stage!=='emerged')) return {visible:false,sites:[],flows:[],selected:null,signature:'hidden'};
 const known = new Set(rows(view.presentation?.mapSites).filter(t=>t.information?.current===true).map(t=>t.id));
 const visible = rows(s.sites).filter(t=>t.discovered && (t.act||1)<=(s.campaign?.act||1) && (!view.presentation || known.has(t.id)));
 const ids = new Set(visible.map(t=>t.id)), names = new Map(visible.map(t=>[t.id,earthSiteName(t,s)||t.name]));
 const forecast = view.forecast || view;
 const flows = rows(forecast.transfers).filter(f=>ids.has(f.from)&&ids.has(f.to)&&n(f.rate)>0).map(f=>({from:f.from,to:f.to,rate:n(f.rate)}));
 const sites = visible.map(t=>{
  const rate = forecast.siteRates?.[t.id] || {};
  const anatomy = groups.map(([id,label,keys])=>({id,label,count:keys.reduce((v,k)=>v+n(t.organs?.[k]),0)})).filter(g=>g.count);
  const organs = defs.filter(d=>n(t.organs?.[d.id])).map(d=>({id:d.id,name:d.name,count:n(t.organs[d.id])}));
  const scars = rows(s.lifeBody?.scars).filter(r=>r.siteId===t.id);
  const ruins = rows(s.livingConflict?.ruins).filter(r=>r.siteId===t.id);
  const plans = rows(s.feedingFronts?.plans).filter(p=>p.siteId===t.id||p.receiverId===t.id);
  const history = [
   ...rows(s.lifeBody?.landmarks).filter(r=>r.siteId===t.id).map(r=>({at:n(r.at),kind:'landmark',text:r.kind==='origin'?'Your first body grew here.':r.name||'A remembered body landmark.'})),
   ...scars.map(r=>({at:n(r.at),kind:'scar',text:`${r.kind==='lost-branch'?'A branch was lost here':'This body was wounded'}${n(r.occurrences)>1?` ${r.occurrences} times`:''}. ${t.ruined?'The branch remains ruined.':'Current tissue health determines its remaining function.'}`})),
   ...rows(view.communityHunting?.cases).filter(c=>c.bodySiteId===t.id&&ids.has(c.communityId)).map(c=>({at:n(rows(s.communityHunting?.cases).find(r=>r.id===c.id)?.resolvedAt),kind:'hunt',text:`${names.get(c.communityId)}: ${n(c.missing)} still missing. ${c.statusLabel||c.status}${c.outcomeLabel?'; '+c.outcomeLabel:''}. ${c.status==='located'?'This body was identified by physical evidence.':c.status==='search'?'A funded search still follows the original route.':'The community retains its own case history.'}`})),
   ...plans.filter(p=>n(p.delivered)>0&&ids.has(p.siteId)&&ids.has(p.receiverId)).map(p=>({at:n(p.completedAt||p.lastDeliveryAt||p.startedAt),kind:'delivery',text:`${names.get(p.siteId)} delivered ${n(p.delivered).toFixed(1)} kg to ${names.get(p.receiverId)}${p.status==='completed'&&p.growthCost>0?` for paid growth (${n(p.growthCost).toFixed(1)} kg)`:`; ${p.status==='delivery'?'delivery continues':p.status==='completed'?'delivery completed':'plan '+p.status}`}. Material mixes in the receiving reserve.`})),
  ].sort((a,b)=>b.at-a.at).slice(0,5);
  const jobs = rows(s.projects).filter(p=>p.siteId===t.id&&!['completed','cancelled','lost'].includes(p.status));
  const food = n(t.feedstock), foodRate = n(rate.localHabitat?.extractionKgPerSecond ?? rate.communityDigestion?.extractionKgPerSecond ?? rate.gather);
  const incoming = flows.filter(f=>f.to===t.id).reduce((v,f)=>v+f.rate,0), outgoing=flows.filter(f=>f.from===t.id).reduce((v,f)=>v+f.rate,0);
  const digestion = rows(s.communityHuntLedger?.digestion).filter(d=>d.siteId===t.id).reduce((v,d)=>v+n(d.gutKg),0)+(s.localHabitat?.siteId===t.id?n(s.localHabitat.gutKg):0);
  const retained = ruins.reduce((v,r)=>v+n(r.remaining),0);
  const limitation = typeof rate.limitation==='string'?rate.limitation:'';
  const active = foodRate>0||n(rate.communityDigestion?.usableKgPerSecond)>0||incoming>0||outgoing>0||jobs.length>0;
  const vulnerability = t.ruined?'Ruined branch: rebuild before relying on its organs.':n(rate.maintenanceDeficit)>0?'Maintenance is unfunded; installed tissue cannot sustain full service.':rate.powerFactor!==undefined&&rate.powerFactor<.99?'Power shortage limits installed organs.':rate.connected===false?'No functioning connection to the reserve network.':food===0&&anatomy.some(g=>g.id==='feeding')?'Local food is exhausted. Move feeding pressure or import material.':limitation||'No current supply bottleneck reported.';
  const warnings=rows(view.livingConflict?.warnings).filter(w=>w.siteId===t.id).slice(0,2).map(w=>w.description);
  return {warnings,id:t.id,name:names.get(t.id),origin:s.lifeBody?.originId===t.id,owned:!!t.owned,ruined:!!t.ruined,health:t.health??1,anatomy,organs,scars:scars.length,history,food,biomass:n(t.biomass),digestion,retained,incoming,outgoing,foodRate,netRate:(Number.isFinite(rate.biomassRate)?rate.biomassRate:0)+incoming-outgoing,maintenance:n(rate.maintenance),growth:jobs.length,active,vulnerability,activity:t.ruined?'Ruined':active?[foodRate>0?'Feeding':null,digestion>0?'Digesting':null,incoming||outgoing?'Circulating':null,jobs.length?'Growing':null].filter(Boolean).join(' · ')||'Working':food===0?'Source depleted':'Holding reserves'};
 });
 const selected=sites.find(t=>t.id===siteId)||null;
 const signature=JSON.stringify([!!s.paused,sites.map(t=>[t.id,t.anatomy,t.scars,t.ruined,t.active,t.activity,t.vulnerability,Math.round(t.health*20)]),flows.map(f=>[f.from,f.to,Math.round(f.rate*100)])]);
 return {visible:sites.some(t=>t.anatomy.length||t.origin),paused:!!s.paused,sites,flows,selected,signature};
}
