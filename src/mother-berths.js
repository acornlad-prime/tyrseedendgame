import {daughterAt} from './governance.js';
const at=(s,id)=>s.sites.find(t=>t.id===id),EPS=1e-8;
export function createMotherAccess(){return {version:1,serial:0,talk:null,grants:[],spent:0,lost:0,history:[]};}
const held=(s,t)=>!!t&&!t.owned&&!t.owner&&!t.ruined&&!daughterAt(s,t)&&(t.lineage||s.lineage?.strategy.holdings.includes(t.id)&&s.lineage.sites.some(r=>r.siteId===t.id&&r.assets.some(a=>a.kind==='anchor'&&a.status==='held'&&a.health>0)));
const record=(s,text,siteId,api)=>{const a=s.lineage.strategy.access;a.history.push({time:s.elapsed,siteId,text});if(a.history.length>24)a.history.shift();api.note?.(s,text,'story');};
const bank=(s,t,api)=>api.motherMaterialBank?.(s,t)||(t.lineage?s.late.mother:t);
function source(s,target,p={},api={}){
 const selected=at(s,p.siteId||s.selectedSite),id=api.currentVesselId?.(s)||'vessel-1',body=api.vesselBodyFor?.(s,id)||s.late.ark;
 const candidates=[];
 if(p.sourceKind!=='ark'&&selected?.act===5&&selected.owned&&!daughterAt(s,selected)&&selected.owner!=='sibling')candidates.push({kind:'site',site:selected,body:selected,vesselId:null});
 // A landed vessel delivers over the real adjacent route. An Earth treasury
 // cannot impersonate the vessel even when the launch port is player-owned.
 if(p.sourceKind!=='site'&&body?.built&&!body.voyage&&at(s,body.location)?.act>=4)candidates.push({kind:'ark',site:at(s,body.location),body,vesselId:id});
 return candidates.filter(x=>x.site.id===target.id||x.site.neighbors.includes(target.id)).sort((a,b)=>Number(b.body.biomass>=150)-Number(a.body.biomass>=150))[0]||null;
}
function reason(s,target,p,api){
 const a=s.lineage?.strategy?.access;if(!a)return 'Mother’s material diplomacy has not begun.';
 if(a.talk)return 'Finish or explicitly abandon the existing berth talks.';
 if(s.late.mother.stage==='distant')return 'Wait for actual contact with Mother.';
 if(s.late.mother.opposed)return 'Resolve explicit hostility through a lineage compact before seeking limited peaceful access.';
 if(!target||target.act!==5||!held(s,target))return 'Choose an actual Mother-held stellar port.';
 if(!api.motherHasSupport?.(s,target.id))return 'The receiving port needs a functioning paid support nursery.';
 if(motherBerthAccess(s,target.id))return 'The named paid berth is still open.';
 const from=source(s,target,p,api);if(!from)return 'Bring a landed ark to a physically adjacent port, or use a directly controlled adjacent stellar reserve. Remote Earth reserves cannot pay.';
 if(from.body.biomass<150)return 'Keep 150 biomass in the actual funding vessel or stellar source.';
 if(bank(s,target,api).biomass<150)return 'Mother’s receiving port must also fund its 150-biomass share.';
 return '';
}
function talkSource(s,t,api){return t.sourceKind==='ark'?(api.vesselBodyFor?.(s,t.sourceVesselId)||(!api.vesselBodyFor&&t.sourceVesselId==='vessel-1'?s.late.ark:null)):at(s,t.sourceId);}
function liveReason(s,t,f,api){
 const receiver=at(s,t.siteId),from=at(s,t.sourceId),b=talkSource(s,t,api);
 if(s.late.mother.opposed||!held(s,receiver))return 'The receiving port or peaceful relation has been lost.';
 if(!api.motherHasSupport?.(s,t.siteId))return 'Restore the actual receiving port’s supported nursery.';
 if(t.sourceKind==='ark'&&(!b?.built||b.voyage||b.location!==t.sourceId))return 'Return the original funding vessel to its agreed adjacent port.';
 if(t.sourceKind==='ark'&&api.fleetVessels&&!api.fleetVessels(s,'player').some(v=>v.id===t.sourceVesselId&&v.controllerId==='player'))return 'The original funding mind must retain command of the negotiating vessel.';
 if(t.sourceKind==='site'&&(!from?.owned||daughterAt(s,from)||from.owner==='sibling'))return 'The original funding mind must still control the stellar source.';
 if(!b||b.biomass<=0||t.sourceKind==='site'&&(f.siteRates?.[from.id]?.maintenanceFactor??0)<.999)return 'Restore the funding source’s operating reserve and local power.';
 return '';
}
export function motherBerthAccess(s,id){return !s.late.mother.opposed&&held(s,at(s,id))&&(s.lineage?.strategy?.access?.grants||[]).some(g=>g.siteId===id&&g.until>s.elapsed);}
export function motherBerthAction(s,action,p={},api={}){
 if(!['mother-berth','mother-abandon-berth'].includes(action))return null;
 const a=s.lineage?.strategy?.access;if(!a)return {ok:false,message:'Mother’s material diplomacy has not begun.'};
 if(action==='mother-abandon-berth'){
  if(!a.talk)return {ok:false,message:'No funded berth talks are pending.'};
  a.lost+=150;s.late.mother.lost+=150;s.stats.lost+=150;record(s,'You abandon the limited berth talks. Both 150-biomass negotiating fees remain consumed; no territory changes hands and no war is declared.',a.talk.siteId,api);a.talk=null;return {ok:true};
 }
 const target=at(s,p.targetId||p.id),why=reason(s,target,p,api);if(why)return {ok:false,message:why};
 const from=source(s,target,p,api),motherBank=bank(s,target,api);from.body.biomass-=150;s.stats.spent+=150;motherBank.biomass-=150;if(motherBank===s.late.mother)s.late.mother.spent+=150;a.spent+=150;
 a.talk={id:`mother-berth-${++a.serial}`,siteId:target.id,sourceId:from.site.id,sourceKind:from.kind,sourceVesselId:from.vesselId,cost:150,motherCost:150,duration:120,progress:0,startedAt:s.elapsed};
 record(s,`Each side funds 150 biomass for 120 seconds of limited berth talks: ${from.site.name} → ${target.name}. Keep this exact funding body and Mother’s receiving nursery operating. Ratification grants 1,800 seconds of peaceful access, not ownership or inheritance obligations.`,target.id,api);return {ok:true};
}
export function motherBerthTick(s,f,dt,api={}){
 const a=s.lineage.strategy.access,t=a.talk;if(!t||liveReason(s,t,f,api))return;
 t.progress=Math.min(120,t.progress+dt);if(t.progress<120)return;
 a.grants=a.grants.filter(g=>g.siteId!==t.siteId);a.grants.push({id:t.id,siteId:t.siteId,sourceId:t.sourceId,sourceVesselId:t.sourceVesselId,cost:150,motherCost:150,ratifiedAt:s.elapsed,until:s.elapsed+1800});if(a.grants.length>24)a.grants.shift();a.talk=null;
 record(s,`The paid diplomatic berth at ${at(s,t.siteId).name} opens for 1,800 seconds. Mother retains her territory, anatomy and reserve. The original funding mind may travel through peacefully; expiry revokes access without declaring war or changing another compact.`,t.siteId,api);
}
export function motherBerthView(s,api={},f={}){
 const a=s.lineage?.strategy?.access||createMotherAccess();return {spent:a.spent,offers:s.sites.filter(t=>t.act===5&&held(s,t)&&t.discovered).map(t=>({siteId:t.id,name:t.name,reason:reason(s,t,{},api)})),talk:a.talk?{...a.talk,siteName:at(s,a.talk.siteId).name,sourceName:at(s,a.talk.sourceId).name,reason:liveReason(s,a.talk,f,api)}:null,grants:a.grants.filter(g=>g.until>s.elapsed).map(g=>({...g,siteName:at(s,g.siteId).name,remaining:g.until-s.elapsed})),history:structuredClone(a.history)};
}
export function restoreMotherAccess(raw,s){
 if(raw===undefined)return createMotherAccess();const fail=()=>{throw new Error('Invalid paid Mother berth memory.');},shape=(v,keys)=>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==keys.length||keys.some(k=>!Object.hasOwn(v,k)))fail();},num=(v,max=1e12)=>{if(!Number.isFinite(v)||v<0||v>max)fail();},site=(id,min=5)=>{if(typeof id!=='string'||!at(s,id)||at(s,id).act<min)fail();};
 shape(raw,Object.keys(createMotherAccess()));if(raw.version!==1||!Number.isSafeInteger(raw.serial))fail();num(raw.serial,1e9);num(raw.spent);num(raw.lost);if(raw.lost>raw.spent||raw.lost>s.late.mother.lost+EPS||raw.spent>s.late.mother.spent+EPS)fail();
 const ids=new Set(),route=v=>{if(typeof v.id!=='string'||!/^mother-berth-[1-9]\d*$/.test(v.id)||+v.id.slice(13)>raw.serial||ids.has(v.id))fail();ids.add(v.id);site(v.siteId);site(v.sourceId,4);if(v.sourceId!==v.siteId&&!at(s,v.sourceId).neighbors.includes(v.siteId)||v.cost!==150||v.motherCost!==150)fail();if(v.sourceVesselId!==null&&(typeof v.sourceVesselId!=='string'||!/^vessel-[1-9]\d*$/.test(v.sourceVesselId)))fail();if(v.sourceVesselId===null&&at(s,v.sourceId).act!==5)fail();};
 if(raw.talk){const t=raw.talk;shape(t,['id','siteId','sourceId','sourceKind','sourceVesselId','cost','motherCost','duration','progress','startedAt']);route(t);if(!['site','ark'].includes(t.sourceKind)||(t.sourceKind==='site')!==(t.sourceVesselId===null)||t.duration!==120)fail();num(t.progress,120);num(t.startedAt,s.elapsed);}
 if(!Array.isArray(raw.grants)||raw.grants.length>24||new Set(raw.grants.map(g=>g.siteId)).size!==raw.grants.length)fail();for(const g of raw.grants){shape(g,['id','siteId','sourceId','sourceVesselId','cost','motherCost','ratifiedAt','until']);route(g);num(g.ratifiedAt,s.elapsed);if(g.until!==g.ratifiedAt+1800)fail();}
 if(raw.spent+EPS<150*(raw.grants.length+Number(!!raw.talk)))fail();if(!Array.isArray(raw.history)||raw.history.length>24)fail();for(const h of raw.history){shape(h,['time','siteId','text']);num(h.time,s.elapsed);site(h.siteId);if(typeof h.text!=='string'||h.text.length>1000)fail();}return structuredClone(raw);
}
