/** Bounded, non-spendable historical material receipts. Native processing is
 * still the only writer of material, territory and people outcomes. */
const attempts=new WeakMap();
const rows=x=>Array.isArray(x)?x:[];
const terminal=j=>j.status!=='building';
const amount=(xs,key)=>xs.reduce((n,x)=>n+(x[key]||0),0);
const blank=siteId=>({siteId,count:0,complete:0,cancelled:0,lost:0,discarded:0,converted:0,harvested:0,yielded:0,lostStock:0,cost:0,refund:0,lostCapital:0,firstAt:null,lastAt:null,convertedProofAt:null,brokenProtections:0});
export const swarmArchivedSite=(m,id)=>rows(m?.archive?.sites).find(r=>r.siteId===id);
export function swarmArchivedPathProcessed(s,p){return rows(s.hungerSwarm?.archive?.paths).find(r=>r.journeyId===p?.id&&r.siteId===p?.receipt?.siteId&&r.startedAt===p?.receipt?.startedAt)?.processed||0;}
function referenced(s,m){
 const keep=new Set(m.jobs.filter(j=>!terminal(j)).map(j=>j.id));
 for(const j of m.jobs.filter(terminal).slice(-64))keep.add(j.id);
 for(const r of m.territories){for(const id of [r.footholdJobId,r.nurseryJobId])if(id)keep.add(id);for(const kind of ['foothold','nursery']){const j=m.jobs.find(j=>j.siteId===r.siteId&&j.kind===kind&&j.status==='complete');if(j)keep.add(j.id);}const conversion=m.jobs.findLast(j=>j.siteId===r.siteId&&j.kind==='convert'&&j.status==='complete'&&j.processed>0);if(conversion)keep.add(conversion.id);}
 for(const l of m.losses)keep.add(l.jobId); // Exact irreversible people/cohort receipts.
 for(const tr of m.traits)if(tr.status==='installed')keep.add(tr.jobId);
 // These owners are independently bounded. Walk their explicit receipt fields
 // only when compacting, not the world or its UI on every simulation microstep.
 const scan=x=>{if(typeof x==='string'){if(/^life-hunger-swarm-[1-9]\d*$/.test(x))keep.add(x);}else if(Array.isArray(x)){for(const v of x)scan(v);}else if(x&&typeof x==='object'){for(const v of Object.values(x))scan(v);}};
 for(const name of ['feedingFronts','hungerPaths','livingEarthStory','coexistenceBody','earthObservers','hungerUnification'])scan(s[name]);
 // A retained shedding order still needs its exact installed-pattern source.
 for(const j of m.jobs)if(keep.has(j.id)&&j.kind==='retire')for(const tr of m.traits)if(tr.siteId===j.siteId&&tr.traitId===j.traitId&&tr.installedAt<=j.startedAt&&(tr.retiredAt===null||tr.retiredAt>=j.startedAt))keep.add(tr.jobId);
 // A retained shed trait needs the exact terminal shedding receipt too.
 for(const tr of m.traits)if(keep.has(tr.jobId)&&tr.status==='shed')for(const j of m.jobs)if(j.kind==='retire'&&j.status==='complete'&&j.siteId===tr.siteId&&j.traitId===tr.traitId&&j.endedAt===tr.retiredAt)keep.add(j.id);
 return keep;
}
function thresholdTime(m,e){
 const threshold=e.kind==='civic'?1:120;if(e.amount<threshold)return null;
 const sources=m.jobs.filter(j=>e.jobIds.includes(j.id));
 const value=t=>sources.reduce((n,j)=>n+(e.kind==='civic'?(m.losses.find(l=>l.jobId===j.id&&l.time<=t)?.population||0):Math.min(j.processed,j.stock*Math.max(0,t-j.startedAt)/j.duration)),0);
 let lo=e.firstAt,hi=e.lastAt;for(let i=0;i<48;i++){const mid=(lo+hi)/2;if(value(mid)>=threshold)hi=mid;else lo=mid;}return Math.max(e.firstAt,hi-1e-7);
}
export function compactHungerSwarm(s,force=false){
 const m=s.hungerSwarm;if(!m||m.jobs.length<=128)return;
 const signature=`${m.serial}:${m.jobs.filter(terminal).length}`;const previous=attempts.get(m);if(!force&&previous?.signature===signature&&s.elapsed-previous.at<30)return;attempts.set(m,{signature,at:s.elapsed});
 const keep=referenced(s,m),removed=m.jobs.filter(j=>terminal(j)&&!keep.has(j.id));if(!removed.length)return;
 if(m.version===1){m.version=2;m.archive={sites:[],paths:[]};for(const e of m.encounters){e.archivedAmount=0;e.thresholdAt=thresholdTime(m,e);}}
 // Capture already-earned conversion threshold chronology before retiring any
 // contributing detail. The timestamp is a proof, never a source of new stock.
 for(const t of m.territories){let a=swarmArchivedSite(m,t.siteId);if(!removed.some(j=>j.siteId===t.siteId))continue;if(!a){a=blank(t.siteId);m.archive.sites.push(a);}
  if(a.convertedProofAt===null&&t.convertedStock>=300){const nursery=m.jobs.find(j=>j.siteId===t.siteId&&j.kind==='nursery');if(nursery)a.convertedProofAt=nursery.startedAt;else{let n=a.converted;for(const j of m.jobs.filter(j=>j.siteId===t.siteId&&j.kind==='convert'&&j.endedAt!==null).sort((a,b)=>a.endedAt-b.endedAt)){n+=j.processed;if(n>=300){a.convertedProofAt=j.endedAt;break;}}}}
 }
 for(const j of removed){const a=swarmArchivedSite(m,j.siteId);a.count++;a[j.status]++;a.converted+=j.kind==='convert'?j.processed:0;a.harvested+=j.kind==='harvest'?j.processed:0;a.yielded+=j.yielded;if(j.rejectedWasteKg)a.rejectedWasteKg=(a.rejectedWasteKg||0)+j.rejectedWasteKg;a.lostStock+=j.lostStock;a.cost+=j.cost;a.refund+=j.refund;a.firstAt=a.firstAt===null?j.startedAt:Math.min(a.firstAt,j.startedAt);a.lastAt=Math.max(a.lastAt??0,j.endedAt);
  if(j.status==='complete'&&['foothold','nursery'].includes(j.kind))a.lostCapital+=j.cost;
  const tr=m.traits.find(tr=>tr.jobId===j.id);if(tr?.status==='lost')a.lostCapital+=tr.capital;
  if(j.kind==='breach'&&j.status==='complete')a.brokenProtections+=j.protectionIds.length;
  for(const p of rows(s.hungerPaths?.journeys)){const e=p.receipt;if(!e||e.siteId!==j.siteId||j.startedAt<e.startedAt||!j.processed)continue;let r=m.archive.paths.find(r=>r.journeyId===p.id);if(!r){r={journeyId:p.id,siteId:e.siteId,startedAt:e.startedAt,processed:0};m.archive.paths.push(r);}r.processed+=j.processed;}
 }
 const ids=new Set(removed.map(j=>j.id));for(const e of m.encounters){for(const j of removed)if(e.jobIds.includes(j.id))e.archivedAmount+=j.processed;e.jobIds=e.jobIds.filter(id=>!ids.has(id));}
 m.jobs=m.jobs.filter(j=>!ids.has(j.id));m.traits=m.traits.filter(tr=>!ids.has(tr.jobId));
}
export function validateSwarmArchive(raw,s,check){
 const {shape,num,integer,time,list,fail,near}=check;
 if(raw.version!==2)return;
 shape(raw.archive,['sites','paths']);list(raw.archive.sites,s.sites.length);list(raw.archive.paths,64);
 const sites=new Set();for(const a of raw.archive.sites){shape(a,[...Object.keys(blank('')),...(a.rejectedWasteKg!==undefined?['rejectedWasteKg']:[])]);if(!s.sites.some(t=>t.id===a.siteId)||!raw.territories.some(t=>t.siteId===a.siteId)||sites.has(a.siteId))fail();sites.add(a.siteId);
  for(const k of ['count','complete','cancelled','lost','discarded','brokenProtections'])integer(a[k]);for(const k of ['converted','harvested','yielded','lostStock','cost','refund','lostCapital'])num(a[k]);
  if(a.rejectedWasteKg!==undefined){const limit=(a.converted*.7+a.harvested*.85)*.35;num(a.rejectedWasteKg,0,limit+Math.max(1,limit)*32*Number.EPSILON);}time(a.firstAt);time(a.lastAt);if(a.lastAt<a.firstAt||a.count<=0||a.count!==a.complete+a.cancelled+a.lost+a.discarded||a.refund>a.cost||a.lostCapital>a.cost||a.cost<a.count*20||!near(a.yielded+(a.rejectedWasteKg||0),a.converted*.7+a.harvested*.85))fail();
  if(a.convertedProofAt!==null){time(a.convertedProofAt);const t=raw.territories.find(r=>r.siteId===a.siteId);if(!t||t.convertedStock<300)fail();}
 }
 if(raw.serial!==raw.jobs.length+amount(raw.archive.sites,'count'))fail();
 const paths=new Set();for(const p of raw.archive.paths){shape(p,['journeyId','siteId','startedAt','processed']);if(typeof p.journeyId!=='string'||p.journeyId.length>180||paths.has(p.journeyId)||!sites.has(p.siteId))fail();paths.add(p.journeyId);time(p.startedAt);num(p.processed);const a=swarmArchivedSite(raw,p.siteId);if(p.processed>a.converted+a.harvested+1e-6)fail();}
}
