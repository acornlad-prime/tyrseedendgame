/** Bounded historical summaries for fully resolved local cases only.
 * No population, material, evidence or budget transaction is replayed here.
 * Cold cases, living custody, interrupted returns and native claims stay exact. */
const rows=x=>Array.isArray(x)?x:[];
const sum=(a,k)=>a.reduce((n,r)=>n+(r[k]||0),0);
const key=x=>JSON.stringify([x.communityId,x.bodySiteId]);
const EPS=1e-7;
const retentionChecks=new WeakMap();
const bad=()=>{throw Error('The resolved community history does not reconcile.');};
const shape=(o,ks)=>{if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).sort().join()!==ks.split(' ').sort().join())bad();};
const numeric=(v,integer=false)=>{if(!Number.isFinite(v)||v<0||v>1e12||integer&&!Number.isSafeInteger(v))bad();};
const countKeys='cases processedCases releasedCases witnessCases processed released witnessPeople witnessed missing searchCount responseCount'.split(' ');
const amountKeys='spentKg consumedCapitalKg lostCapitalKg feeding residue searchCost responseCost firstAt lastAt'.split(' ');
const bucketKeys='communityId bodySiteId '+countKeys.join(' ')+' '+amountKeys.join(' ')+' funding';
const neuralCounts=['incorporatedCases','incorporated'];
const neuralLife=['incorporatedPeople','incorporatedEventCount','incorporatedFirstAt','incorporatedLastAt'];
const extraKeys=(version,keys)=>version===2?' '+keys.join(' '):'';
export const resolvedHuntBuckets=s=>rows(s.communityHunting?.resolvedArchive?.buckets);
export const resolvedHuntTotal=(s,k,communityId=null,bodySiteId=null)=>sum(resolvedHuntBuckets(s).filter(b=>(!communityId||b.communityId===communityId)&&(!bodySiteId||b.bodySiteId===bodySiteId)),k);
/** Missing serials have already been resolved, including historical avoided
 * cases. The complement has at most retained-case-count+1 intervals, regardless
 * of lifetime history or alternating communities. No per-victim genealogy. */
export function resolvedHuntRanges(m){const kept=m.cases.filter(c=>!c.external).map(c=>Number(c.id.slice(15))).sort((a,b)=>a-b),out=[];let next=1;for(const id of kept){if(id>next)out.push([next,id-1]);next=id+1;}if(next<=m.serial)out.push([next,m.serial]);return out;}
export function isArchivedCommunityHunt(s,id){if(typeof id!=='string'||!/^community-hunt-[1-9]\d*$/.test(id))return false;const n=Number(id.slice(15));return rows(s.communityHunting?.resolvedArchive?.ranges).some(([lo,hi])=>n>=lo&&n<=hi);}
export function validateResolvedHuntCore(m,s){
 const a=m.resolvedArchive;if(a===undefined)return;
 shape(a,'version ranges buckets');if(![1,2].includes(a.version)||!Array.isArray(a.ranges)||!Array.isArray(a.buckets)||!a.buckets.length||a.buckets.length>rows(s.sites).length**2||a.ranges.length>m.cases.length+1)bad();
 const expected=resolvedHuntRanges(m);if(JSON.stringify(expected)!==JSON.stringify(a.ranges))bad();
 const seen=new Set(),sites=new Set(rows(s.sites).map(t=>t.id));let total=0;
 for(const b of a.buckets){shape(b,bucketKeys+extraKeys(a.version,neuralCounts));if(a.version===2)for(const k of neuralCounts)numeric(b[k],true);if(seen.has(key(b))||!sites.has(b.communityId)||!sites.has(b.bodySiteId)||b.communityId===b.bodySiteId)bad();seen.add(key(b));for(const k of countKeys)numeric(b[k],true);for(const k of amountKeys)numeric(b[k]);
  if(!b.cases||b.cases!==b.processedCases+b.releasedCases+b.witnessCases+(b.incorporatedCases||0)||b.responseCount!==b.cases||b.missing!==b.processed+(b.incorporated||0)||b.witnessed!==b.released+b.witnessPeople||b.searchCost!==b.searchCount*40||b.consumedCapitalKg+b.lostCapitalKg>b.spentKg+EPS||b.firstAt<m.startedAt||b.firstAt>b.lastAt||b.lastAt>(s.elapsed||0)||b.feeding>b.cases*20||b.residue>b.cases*20)bad();
  for(const [people,cases]of [['processed','processedCases'],['released','releasedCases'],['witnessPeople','witnessCases'],...(a.version===2?[['incorporated','incorporatedCases']]:[])])if(b[people]<b[cases]||b[people]>b[cases]*3)bad();
  const q=m.communities.find(q=>q.id===b.communityId);if(!q||!q.knownBodySiteIds.includes(b.bodySiteId))bad();
  if(!Array.isArray(b.funding)||b.funding.length>2*Math.max(1,sites.size+Object.keys(s.actors||{}).length+Object.keys(s.campaign?.factions||{}).length))bad();const fs=new Set();
  for(const f of b.funding){shape(f,'kind actorId budget count cost');const fk=JSON.stringify([f.kind,f.actorId,f.budget]);if(fs.has(fk)||!['search','response'].includes(f.kind)||typeof f.actorId!=='string'||!f.actorId||f.actorId.length>160||!['supplies','biomass'].includes(f.budget)||f.kind==='response'&&f.budget!=='biomass')bad();fs.add(fk);numeric(f.count,true);numeric(f.cost);if(!f.count||f.kind==='search'&&f.cost!==40*f.count)bad();}
  for(const kind of ['search','response'])if(sum(b.funding.filter(f=>f.kind===kind),'count')!==b[kind+'Count']||Math.abs(sum(b.funding.filter(f=>f.kind===kind),'cost')-b[kind+'Cost'])>EPS)bad();total+=b.cases;
 }
 if(a.ranges.reduce((n,[lo,hi])=>n+hi-lo+1,0)!==total+m.archive.avoidedCases)bad();
}
export function validateResolvedHuntLife(a,s,start=0){
 if(a===undefined)return;shape(a,'version buckets');if(![1,2].includes(a.version)||!Array.isArray(a.buckets)||a.buckets.length>rows(s.sites).length**2)bad();const seen=new Set(),sites=new Set(rows(s.sites).map(t=>t.id));
 for(const b of a.buckets){shape(b,'communityId bodySiteId people eventCount firstAt lastAt'+extraKeys(a.version,neuralLife));if(seen.has(key(b))||!sites.has(b.communityId)||!sites.has(b.bodySiteId)||b.communityId===b.bodySiteId)bad();seen.add(key(b));numeric(b.people,true);numeric(b.eventCount,true);numeric(b.firstAt);numeric(b.lastAt);if(!b.eventCount&&!(b.incorporatedEventCount>0)||b.people<b.eventCount||b.people>b.eventCount*3||b.firstAt<start||b.firstAt>b.lastAt||b.lastAt>(s.elapsed||0))bad();
  if(a.version===2){for(const k of neuralLife)numeric(b[k],!k.endsWith('At'));if(b.incorporatedPeople<b.incorporatedEventCount||b.incorporatedPeople>b.incorporatedEventCount*3||(b.incorporatedEventCount===0?(b.incorporatedPeople!==0||b.incorporatedFirstAt!==0||b.incorporatedLastAt!==0):(b.incorporatedFirstAt<b.firstAt||b.incorporatedLastAt>b.lastAt||b.incorporatedFirstAt>b.incorporatedLastAt)))bad();}
 }
}
export function validateResolvedHuntLinks(raw,s){
 const core=s.communityHunting?.resolvedArchive,life=s.lifeAccount?.resolvedArchive,a=raw?.resolvedArchive;
 if(!core&&!life&&!a)return;
 if(!core||!life||!a)bad();validateResolvedHuntCore(s.communityHunting,s);validateResolvedHuntLife(life,s,s.lifeAccount.recordingStartedAt);
 shape(a,'version buckets');if(![1,2].includes(a.version)||!Array.isArray(a.buckets)||a.buckets.length>rows(s.sites).length**2)bad();const seen=new Set();
 for(const b of a.buckets){shape(b,'communityId bodySiteId processedCases releasedCases processed released rawInputKg'+extraKeys(a.version,neuralCounts));if(seen.has(key(b)))bad();seen.add(key(b));for(const k of ['processedCases','releasedCases','processed','released','rawInputKg',...(a.version===2?neuralCounts:[])])numeric(b[k],true);const c=core.buckets.find(c=>key(c)===key(b));if(!c||!b.processedCases&&!b.releasedCases&&!b.incorporatedCases||['processedCases','releasedCases','processed','released',...neuralCounts].some(k=>(b[k]||0)!==(c[k]||0))||b.rawInputKg!==45*b.processed)bad();}
 for(const c of core.buckets){const b=a.buckets.find(b=>key(c)===key(b)),l=life.buckets.find(l=>key(c)===key(l));if((c.processedCases+c.releasedCases+(c.incorporatedCases||0)>0)!==!!b||(c.processedCases+(c.incorporatedCases||0)>0)!==!!l||l&&(l.people!==c.processed||l.eventCount!==c.processedCases||(l.incorporatedPeople||0)!==(c.incorporated||0)||(l.incorporatedEventCount||0)!==(c.incorporatedCases||0)||l.firstAt<c.firstAt||l.lastAt>c.lastAt))bad();}
 if(life.buckets.some(l=>!core.buckets.some(c=>key(c)===key(l))))bad();
 for(const r of rows(raw.records))if(isArchivedCommunityHunt(s,r.caseId))bad();
 for(const e of rows(s.lifeAccount.receipts))if(e.sourceSystem==='community-hunts'&&isArchivedCommunityHunt(s,e.sourceId))bad();
}
/** Preserve exact receipts still claimed by a native witness, promise, path,
 * observer, or separated mind. Aggregates never impersonate those individuals.
 * First/latest per-body anchors also preserve prospective any-harm guards. */
const referenceOwners=['humanAgendas','earthObservers','livingEarthStory','earthPressureStory','coexistenceLives','mindContinuity','hungerIncorporation','settlements','evolutionSociety','campaignResidents','planetaryResponseNetwork','planetaryCognition','hiddenBodies'];
function protectedReceiptIds(s){
 const pinned=new Set(),scan=x=>{if(typeof x==='string'){for(const id of x.match(/community-hunt-[1-9]\d*/g)||[])pinned.add(id);}else if(x&&typeof x==='object')for(const v of Object.values(x))scan(v);};for(const owner of referenceOwners)scan(s[owner]);
 const receipts=rows(s.lifeAccount?.receipts),first=new Set(),latest=new Map();
 for(let i=0;i<receipts.length;i++){const e=receipts[i];if(e.sourceSystem!=='community-hunts')continue;if(!first.has(e.siteId)){first.add(e.siteId);pinned.add(e.sourceId);}latest.set(e.siteId,e.sourceId);
  if(s.humanAgendas&&i>=s.humanAgendas.cursors.life)pinned.add(e.sourceId);
  if(rows(s.earthObservers?.people).some(p=>p.status==='corresponding'&&i>=p.receiptCursor))pinned.add(e.sourceId);
  if([...rows(s.livingEarthStory?.promises),...rows(s.earthPressureStory?.commitments)].some(p=>p.status==='active'&&p.siteId===e.siteId&&i>=p.afterReceipt))pinned.add(e.sourceId);
  if(rows(s.mindContinuity?.bodies).some(b=>b.mode!=='central'&&b.lostAt===null&&b.siteId===e.siteId&&e.at>=b.separatedAt&&e.at>b.compactedThrough))pinned.add(e.sourceId);
  // These native progress selectors are exact time-window sums. Their claimed
  // events stay discrete for as long as the native undertaking retains them.
  if(rows(s.hungerPaths?.journeys).some(p=>p.receipt&&!['service','quota','terms','daughter','voyage'].includes(p.receipt.system)&&[p.siteId,p.receipt.siteId].includes(e.siteId)&&e.at>p.receipt.startedAt))pinned.add(e.sourceId);
  if(rows(s.predatoryCampaign?.campaigns).some(c=>c.siteId===e.siteId&&e.at>=c.startedAt))pinned.add(e.sourceId);
 }
 for(const id of latest.values())pinned.add(id);return pinned;
}
/** Rebase index cursors, not their time, status, evidence or meaning. A cursor
 * continues to point at the same first unconsumed receipt after deletion. */
function rebaseReceiptConsumers(s,removed){
 const prefix=[0];for(const e of rows(s.lifeAccount?.receipts))prefix.push(prefix.at(-1)+(e.sourceSystem==='community-hunts'&&removed.has(e.sourceId)?1:0));
 const changed={},adjust=(owner,path)=>{let value=s[owner];for(const part of path)value=value?.[part];if(!Number.isSafeInteger(value)||value<0||value>=prefix.length)bad();const next=value-prefix[value];if(next===value)return;changed[owner]??=structuredClone(s[owner]);let target=changed[owner];for(const part of path.slice(0,-1))target=target[part];target[path.at(-1)]=next;};
 if(s.humanAgendas)adjust('humanAgendas',['cursors','life']);
 rows(s.earthObservers?.people).forEach((_,i)=>adjust('earthObservers',['people',i,'receiptCursor']));
 rows(s.livingEarthStory?.promises).forEach((_,i)=>adjust('livingEarthStory',['promises',i,'afterReceipt']));
 rows(s.earthPressureStory?.commitments).forEach((_,i)=>adjust('earthPressureStory',['commitments',i,'afterReceipt']));return changed;
}
export function archivedCommunityConsumed(s,siteId=null){return sum(rows(s.lifeAccount?.resolvedArchive?.buckets).filter(b=>!siteId||b.bodySiteId===siteId),'people');}
function addFunding(b,kind,actorId,budget,cost){let f=b.funding.find(f=>f.kind===kind&&f.actorId===actorId&&f.budget===budget);if(!f){f={kind,actorId,budget,count:0,cost:0};b.funding.push(f);}f.count++;f.cost+=cost;}
/** One coordinated retention transaction. Only completed responses whose
 * terminal native operations have naturally pruned can release their cases. */
export function compactResolvedCommunityHunts(s){
 const m=s.communityHunting;if(!m)return 0;
 const responses=new Map(m.armedResponses.map(r=>[r.caseId,r])),ops=new Set(rows(s.forces?.operations).map(o=>o.id)),custody=new Map(rows(s.communityHuntLedger?.records).map(r=>[r.caseId,r])),deaths=new Map(rows(s.lifeAccount?.receipts).filter(e=>e.sourceSystem==='community-hunts').map(e=>[e.sourceId,e]));
 const candidates=m.cases.filter(c=>{const r=responses.get(c.id),h=custody.get(c.id);return !c.external&&c.status==='located'&&c.locationKnown&&['processed','incorporated','released','witness'].includes(c.outcome)&&r?.operationId&&r.status==='completed'&&!ops.has(r.operationId)&&!c.preparation&&c.searches.every(r=>r.result!==null)&&(['processed','incorporated','released'].includes(c.outcome)?h?.state===c.outcome&&!h.remaining&&(c.outcome!=='released'||!c.missing&&(h.releaseDestinationId||h.communityId)===h.communityId):!h)&&(!['processed','incorporated'].includes(c.outcome)||deaths.get(c.id)?.people===c.count&&deaths.get(c.id)?.siteId===c.bodySiteId&&deaths.get(c.id)?.outcome===(c.outcome==='processed'?'consumed':'unified-living'));});
 if(candidates.length<=64){if(m.resolvedArchive)m.resolvedArchive.ranges=resolvedHuntRanges(m);return 0;}
 if(!s.lifeAccount)return 0;
 const stamp=[m.cases.length,s.lifeAccount.receipts.length,rows(s.forces?.operations).length,candidates.length].join(':');const prior=retentionChecks.get(s);if(prior?.owner===m&&prior.stamp===stamp&&(s.elapsed||0)-prior.at<60){if(m.resolvedArchive)m.resolvedArchive.ranges=resolvedHuntRanges(m);return 0;}retentionChecks.set(s,{owner:m,stamp,at:s.elapsed||0});
 const protectedIds=protectedReceiptIds(s),removed=candidates.slice(0,-64).filter(c=>!protectedIds.has(c.id));if(!removed.length){if(m.resolvedArchive)m.resolvedArchive.ranges=resolvedHuntRanges(m);return 0;}const ids=new Set(removed.map(c=>c.id)),next=structuredClone(m),ledger=structuredClone(s.communityHuntLedger||{version:1,records:[]}),life=structuredClone(s.lifeAccount);
 next.resolvedArchive??={version:2,ranges:[],buckets:[]};ledger.resolvedArchive??={version:2,buckets:[]};life.resolvedArchive??={version:2,buckets:[]};
 for(const archive of [next.resolvedArchive,ledger.resolvedArchive]){if(archive.version===1){for(const b of archive.buckets)for(const k of neuralCounts)b[k]=0;archive.version=2;}}if(life.resolvedArchive.version===1){for(const b of life.resolvedArchive.buckets)for(const k of neuralLife)b[k]=0;life.resolvedArchive.version=2;}
 for(const c of removed){const r=responses.get(c.id),h=custody.get(c.id),e=deaths.get(c.id);let b=next.resolvedArchive.buckets.find(b=>key(b)===key(c));if(!b){b={communityId:c.communityId,bodySiteId:c.bodySiteId,...Object.fromEntries([...countKeys,...amountKeys,...neuralCounts].map(k=>[k,0])),funding:[]};b.firstAt=c.createdAt;next.resolvedArchive.buckets.push(b);}b.cases++;b[c.outcome+'Cases']++;b.incorporated+=c.outcome==='incorporated'?c.count:0;b.processed+=h?.processed||0;b.released+=h?.released||0;b.witnessPeople+=c.outcome==='witness'?c.count:0;b.witnessed+=c.evidence.witness;b.missing+=c.missing;b.spentKg+=c.spentKg;b.consumedCapitalKg+=c.capitalState==='consumed'?c.capitalKg:0;b.lostCapitalKg+=c.capitalState==='lost'?c.capitalKg:0;b.feeding+=c.evidence.feeding;b.residue+=c.evidence.residue;b.firstAt=Math.min(b.firstAt,c.createdAt);b.lastAt=Math.max(b.lastAt,c.choiceAt,r.at,e?.at||0,h?.resolvedAt||0,...c.searches.map(r=>r.endedAt||0));b.responseCount++;b.responseCost+=r.cost;addFunding(b,'response',r.actorId,'biomass',r.cost);for(const f of c.searches){b.searchCount++;b.searchCost+=f.cost;addFunding(b,'search',f.actorId,f.budget,f.cost);}
  if(h){let a=ledger.resolvedArchive.buckets.find(a=>key(a)===key(c));if(!a){a={communityId:c.communityId,bodySiteId:c.bodySiteId,processedCases:0,releasedCases:0,incorporatedCases:0,incorporated:0,processed:0,released:0,rawInputKg:0};ledger.resolvedArchive.buckets.push(a);}a[c.outcome+'Cases']++;a.incorporated+=c.outcome==='incorporated'?c.count:0;a.processed+=h.processed;a.released+=h.released;a.rawInputKg+=h.rawInputKg;}
  if(e){let a=life.resolvedArchive.buckets.find(a=>key(a)===key(c));if(!a){a={communityId:c.communityId,bodySiteId:c.bodySiteId,people:0,eventCount:0,firstAt:e.at,lastAt:e.at,incorporatedPeople:0,incorporatedEventCount:0,incorporatedFirstAt:0,incorporatedLastAt:0};life.resolvedArchive.buckets.push(a);}if(e.outcome==='unified-living'){a.incorporatedFirstAt=a.incorporatedEventCount?Math.min(a.incorporatedFirstAt,e.at):e.at;a.incorporatedLastAt=Math.max(a.incorporatedLastAt,e.at);a.incorporatedPeople+=e.people;a.incorporatedEventCount++;}else{a.people+=e.people;a.eventCount++;}a.firstAt=Math.min(a.firstAt,e.at);a.lastAt=Math.max(a.lastAt,e.at);}
 }
 next.cases=next.cases.filter(c=>!ids.has(c.id));next.armedResponses=next.armedResponses.filter(r=>!ids.has(r.caseId));for(const q of next.communities)q.funding=q.funding.filter(f=>!ids.has(f.caseId));next.resolvedArchive.ranges=resolvedHuntRanges(next);ledger.records=ledger.records.filter(r=>!ids.has(r.caseId));life.receipts=life.receipts.filter(e=>e.sourceSystem!=='community-hunts'||!ids.has(e.sourceId));
 // Validate before committing all three references. Gut/census/budgets untouched.
 const consumers=rebaseReceiptConsumers(s,ids),trial={...s,...consumers,communityHunting:next,communityHuntLedger:ledger,lifeAccount:life};validateResolvedHuntLinks(ledger,trial);Object.assign(s,consumers);s.communityHunting=next;s.communityHuntLedger=ledger;s.lifeAccount=life;return removed.length;
}
