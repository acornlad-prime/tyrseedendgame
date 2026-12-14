import { centralAuthorityReason, territorialAccess } from './governance.js';
import { dominionOccupation, dominionCivicId, dominionIndustry } from './dominion.js';
import { hungerSovereigntyAction, hungerSovereigntyReason, HUNGER_FEEDING_CYCLE } from './hunger-sovereignty.js';
import { SOCIETY_FAMILIES } from './evolution-society-content.js';
import { RESIDENT_CONSTITUENCIES } from './campaign-residents-content.js';
import { COMMUNITY_CHAINS, COMMUNITY_CHOICES, COMMUNITY_STAGE_NAMES, COMPLETION_CHOICES } from './hunger-communities-content.js';
const at=(s,id)=>s.sites.find(t=>t.id===(id?.id||id)),def=id=>COMMUNITY_CHAINS.find(d=>d.id===id),EPS=1e-7;
const good=()=>({ok:true}),bad=message=>({ok:false,message});
const log=(s,a,kind,text)=>{s.hungerCommunities.history.push({time:s.elapsed,id:a.id,kind,text});s.hungerCommunities.history=s.hungerCommunities.history.slice(-120);};
const occupation=(s,t)=>dominionOccupation(s,t);
function authority(s,t,api={}){
 if(!t?.discovered||!t.owned||t.ruined||t.health<=0||t.population<=0)return 'Restore a living, inhabited local body.';
 const why=centralAuthorityReason(s,t)||api.authorityReason?.(s,t);if(why)return why;
 if(t.owner==='sibling')return 'Another mind commands this body.';
 if(s.campaign.factions[t.owner]&&!occupation(s,t)&&!territorialAccess(s,t))return 'Restore actual civic access before arranging local work.';
 return '';
}
function identity(s,a,api={}){
 const t=at(s,a.siteId),why=authority(s,t,api);if(why)return why;
 if((t.owner||null)!==a.ownerAtStart||(occupation(s,t)?.establishedAt??null)!==a.occupationAt||dominionCivicId(s,t)!==a.civicId)return 'Local ownership or occupation changed. This old arrangement cannot claim the replacement authority.';
 return '';
}
function sources(s,d,t,civicId){
 if(d.kind==='journey')return(s.campaignResidents?.journeys||[]).filter(j=>j.targetId===t.id&&j.actorId===civicId&&j.moved>0&&j.playerPaid+j.civicPaid>0).map(j=>({id:j.id,amount:j.moved,paid:j.playerPaid+j.civicPaid}));
 return(s.hungerServices?.jobs||[]).filter(j=>j.siteId===t.id&&j.kind===d.kind&&j.processed>0&&j.paidUpkeep>0).map(j=>({id:j.id,amount:j.processed,paid:j.paidUpkeep}));
}
const evidence=(s,a)=>sources(s,def(a.chain),at(s,a.siteId),a.civicId).reduce((n,r)=>n+r.amount,0);
// Completion is net containment in the authoritative finite service ledger, never elapsed time.
function containment(s,a){
 if(a.chain!=='industry')return null;
 const jobs=(s.hungerServices?.jobs||[]).filter(j=>j.siteId===a.siteId&&j.kind==='remediation');
 const burden=jobs[0]?.burden;
 if(!(burden>0)||jobs.some(j=>j.burden!==burden))return null;
 const sources=jobs.filter(j=>j.processed>0&&j.paidUpkeep>0).map(j=>({id:j.id,processed:j.processed,released:j.released,paid:j.paidUpkeep}));
 return sources.length&&sources.reduce((n,j)=>n+j.processed-j.released,0)+EPS>=burden?{burden,sources}:null;
}
const finished=a=>a.choices.some(c=>c.stage==='completion');
const completionAvailable=(s,a)=>(!finished(a)||a.stage==='monitoring')&&a.stage!=='withdrawn'&&containment(s,a);
function serviceReason(s,a,f=null,api={}){
 const why=identity(s,a,api);if(why)return why;
 const t=at(s,a.siteId),d=def(a.chain);
 if(d.kind!=='journey'&&!(s.hungerServices?.jobs||[]).some(j=>j.siteId===t.id&&j.kind===d.kind&&j.status==='active'&&j.paidUpkeep>0))return 'The actual supporting service is not operating. Restore its funded upkeep and power.';
 if(d.kind==='journey'){
  const routes=(s.campaignResidents?.journeys||[]).filter(j=>j.targetId===t.id&&j.actorId===a.civicId&&j.moved>0);
  if(!routes.some(j=>{const source=at(s,j.sourceId);return source?.owner===a.civicId&&t.owner===a.civicId&&!occupation(s,source)&&!occupation(s,t)&&!source.ruined&&source.population>0;}))return 'Restore a surviving consenting civic route. Old arrivals cannot authorize a new passage.';
 }
 if(s.dominion?.regions?.[t.id]?.serviceBreached)return 'The existing civic service agreement is breached.';
 if(f&&((f.siteRates?.[t.id]?.service||0)<.999||(f.siteRates?.[t.id]?.maintenanceFactor||0)<.999))return 'Restore local service power and body maintenance.';
 return '';
}
export function createHungerCommunities(s={}){return{version:1,serial:0,lastTickAt:s.elapsed||0,arcs:[],history:[]};}
function discover(s){
 if(s.campaign.act<3)return;
 for(const t of s.sites){if(!t.discovered||!t.population||t.act>=5)continue;const civicId=dominionCivicId(s,t);if(!s.campaign.factions[civicId])continue;
 for(const d of COMMUNITY_CHAINS){if(s.hungerCommunities.arcs.length>=90||s.hungerCommunities.arcs.some(a=>a.siteId===t.id&&a.chain===d.id))continue;
 const proof=sources(s,d,t,civicId);if(!proof.length||d.id==='industry'&&!t.industry)continue;
 const amount=proof.reduce((n,r)=>n+r.amount,0),a={id:`community-${++s.hungerCommunities.serial}`,chain:d.id,siteId:t.id,civicId,ownerAtStart:t.owner||null,occupationAt:occupation(s,t)?.establishedAt??null,startedAt:s.elapsed,stage:'offer',plan:null,access:null,progress:0,duration:60,energy:1,attention:1,cost:0,initialEvidence:amount,baseline:amount,observed:amount,proof:proof.map(r=>({...r})),choices:[],space:0,reason:'',investigations:[],callback:false,relief:null};
 s.hungerCommunities.arcs.push(a);log(s,a,'opened',d.opening);
 }}
}
export function hungerCommunitiesWork(s){return(s.hungerCommunities?.arcs||[]).filter(a=>a.stage==='building').map(a=>({...a,status:'building',name:def(a.chain).name}));}
export function hungerCommunitiesWorkReason(s,a,api={}){return serviceReason(s,a,null,api);}
export function hungerCommunitiesSpaceReserved(s,t){return(s.hungerCommunities?.arcs||[]).filter(a=>a.siteId===(t.id||t)&&a.stage!=='withdrawn'&&!identity(s,a)).reduce((n,a)=>n+a.space,0);}
function options(s,a){if(completionAvailable(s,a))return COMPLETION_CHOICES.filter(c=>a.stage!=='monitoring'||c.id!=='monitor');return a.stage==='callback'?[{id:'affirm',name:'Affirm the recorded arrangement',cost:10,space:0},{id:'notice',name:'Close with notice',cost:10,space:0}]:COMMUNITY_CHOICES[a.stage]||[];}
function choiceReason(s,a,c,api){
 if(s.ending||s.event)return 'Resolve the current moment before making a local commitment.';
 if(!c)return 'Choose a current request.';
 const why=identity(s,a,api);if(why)return why;
 if(c.id==='redevelop'&&a.access!=='publish'&&!a.choices.some(c=>c.stage==='completion'&&c.choice==='monitor'))return 'Redevelopment needs the published containment inspection. Open a public monitoring room first, then choose whether to redevelop.';
 if(!['notice','outage-relief'].includes(c.id)){const why=serviceReason(s,a,null,api);if(why)return why;}
 const t=at(s,a.siteId);if(t.biomass+EPS<c.cost)return `Needs ${c.cost} biomass at ${t.name} (${Math.floor(t.biomass)} stored).`;
 if(c.id!=='notice'&&c.cost>0){const project=api.projectReason?.(s,c.cost,t,a.stage==='offer'?1:0);if(project)return project;}
 const extra=Math.max(0,c.space-(c.id==='backup'&&a.plan==='backup'?4:0));
 if(extra&&!api.frontierSpaceReason)return 'The shared terrain planner is unavailable.';
 return extra?api.frontierSpaceReason(s,t,extra)||'':'';
}
function official(s,a){const o=s.campaignResidents?.organizations?.find(o=>o.siteId===a.siteId&&o.civicId===a.civicId),d=o&&RESIDENT_CONSTITUENCIES.find(d=>d.id===o.id);return d?.representatives[o.representative]||({cities:'Leena Voss, municipal administrator',combine:'Elias Marr, industrial administrator',directorate:'Tess Avel, refuge administrator',renewal:'Somi Reed, commons administrator'}[a.civicId])||'The local council';}
function family(s,a){const h=s.evolutionSociety?.households?.find(h=>h.id===def(a.chain).family);if(!h||h.status!=='home'||h.siteId!==a.siteId)return null;const d=SOCIETY_FAMILIES.find(d=>d.id===h.id);return {id:h.id,names:`${d.elder} and ${d.younger}`,generation:h.generation};}
function reliefReason(s,a,api={}){
 if(a.relief)return 'The one-time relief allocation is already recorded.';
 if(!a.plan||a.progress<60||a.stage==='withdrawn'||finished(a))return 'Complete a working roster before arranging outage relief.';
 if(!serviceReason(s,a,null,api))return 'Relief is for an actual supporting-service interruption.';
 return choiceReason(s,a,{id:'outage-relief',cost:a.plan==='backup'?20:40,space:0},api);
}
// Prepay only the next engine quarter-second from the actual civic bank. The
// allowance is a spending ceiling, never a second balance or a free output timer.
function payFallback(s,a){
 const r=a.relief,bank=s.campaign.factions[a.civicId];
 if(!r||a.progress<60||r.until>s.elapsed||identity(s,a)||finished(a)||a.stage==='withdrawn'||!serviceReason(s,a)||r.spent+.025>20+EPS||bank.biomass+.000000001<.025)return;
 bank.biomass-=.025;bank.spent=(bank.spent||0)+.025;r.spent=Math.min(20,r.spent+.025);r.until=s.elapsed+.25;
}
export function hungerCommunitiesAction(s,action,p={},api={}){
 if(!action.startsWith('life-world-community-'))return null;
 const a=s.hungerCommunities?.arcs.find(a=>a.id===p.id);if(!a)return bad('Choose an existing local livelihood request.');
 if(action==='life-world-community-outage-relief'){
  const why=reliefReason(s,a,api);if(why)return bad(why);
  const cost=a.plan==='backup'?20:40;at(s,a.siteId).biomass-=cost;s.stats.spent+=cost;s.campaign.factions[a.civicId].biomass+=20;
  a.choices.push({stage:'outage-relief',choice:'outage-relief',at:s.elapsed,cost,evidence:evidence(s,a)});a.relief={spent:0,until:s.elapsed};payFallback(s,a);
  log(s,a,'decision','20 local biomass goes into the existing civic treasury for emergency shifts. At most 20 may be spent at 0.1 per second; other civic spending can exhaust the bank first. Earlier dependence and inspection decisions remain on record.');return good();
 }
 if(action==='life-world-community-withdraw'){
  if((!a.plan&&!finished(a))||a.stage==='withdrawn')return bad('There is no active funded arrangement to close.');
  const c={id:'notice',cost:10,space:0},why=choiceReason(s,a,c,api);if(why)return bad(why);
  at(s,a.siteId).biomass-=10;s.stats.spent+=10;a.choices.push({stage:'withdrawal',choice:'notice',at:s.elapsed,cost:10,evidence:evidence(s,a)});a.stage='withdrawn';a.space=0;log(s,a,'decision','Notice is given. This livelihood arrangement closes without refunding its committed work or ending the separate service. Residents and old claims remain in their actual records.');return good();
 }
 if(action==='life-world-community-choice'){
  const c=options(s,a).find(c=>c.id===p.choice),why=choiceReason(s,a,c,api);if(why)return bad(why);
  const t=at(s,a.siteId),stage=completionAvailable(s,a)?'completion':a.stage,proof=evidence(s,a);t.biomass-=c.cost;s.stats.spent+=c.cost;
  const reliefFunded=c.id==='backup'&&!a.relief?20:0;
  a.choices.push({stage,choice:c.id,at:s.elapsed,cost:c.cost,evidence:proof,...(reliefFunded?{reliefFunded}:{}),...(stage==='completion'?{containment:containment(s,a)}:{})});a.observed=proof;if(reliefFunded){s.campaign.factions[a.civicId].biomass+=20;a.relief={spent:0,until:s.elapsed};}
  if(stage==='completion'){a.stage=c.id==='notice'?'withdrawn':c.id==='monitor'?'monitoring':'redevelopment';a.space=c.id==='notice'?0:a.space+c.space;}
  if(stage==='offer'){a.plan=c.id;a.cost=c.cost;a.space=c.space;a.stage='building';}
  if(stage==='request'){a.access=c.id;a.space+=c.space;a.baseline=proof;a.stage='review';}
  if(stage==='dispute'){if(c.id==='notice'){a.stage='withdrawn';a.space=0;}else{a.space=(a.access==='publish'?2:0)+c.space;a.plan=c.id;a.stage='settled';a.baseline=proof;}}
  if(stage==='callback'){a.callback=true;a.stage=c.id==='notice'?'withdrawn':'settled';if(a.stage==='withdrawn')a.space=0;}
  log(s,a,'decision',`${official(s,a)}: ${c.name}. ${c.cost} biomass paid from ${t.name}; ${proof.toFixed(1)} ${def(a.chain).unit} reported by the local stewards.${reliefFunded?' Of this payment, 20 biomass enters the existing civic treasury for a capped emergency-shift allowance.':''}`);return good();
 }
 if(!['life-world-community-investigate','life-world-community-relief','life-world-community-enforce'].includes(action))return bad('Choose an available community action.');
 if(s.ending||s.event)return bad('Resolve the current moment first.');
 const why=identity(s,a,api);if(why)return bad(why);
 const q=s.hungerSovereignty?.tributes?.[a.siteId];if(!q||a.occupationAt===null||q.occupationAt!==a.occupationAt||q.civicId!==a.civicId)return bad('An investigation requires this actual occupation and its existing quota account.');
 if(a.investigations.length>=12)return bad('This local investigation record is full. Existing quota controls remain available.');
 if(action==='life-world-community-investigate'){
  const old=a.investigations.at(-1);if(old&&old.invoiced===q.invoiced&&old.paid===q.paid&&old.arrears===q.arrears&&old.forgiven===q.forgiven)return bad('The account has not changed since the last investigation.');
  a.investigations.push({at:s.elapsed,official:official(s,a),invoiced:q.invoiced,paid:q.paid,arrears:q.arrears,forgiven:q.forgiven});log(s,a,'investigated',`${official(s,a)} investigates the actual quota: ${q.paid.toFixed(1)} paid, ${q.arrears.toFixed(1)} unpaid. The administrator asks how much next cycle’s production will leave after other obligations.`);return good();
 }
 if(!a.investigations.length)return bad('Investigate the existing account before issuing relief or enforcement.');
 const actionId=action.endsWith('-relief')?'life-hunger-policy-relief':'life-hunger-policy-enforce',payload={siteId:a.siteId,amount:q.arrears};
 const result=hungerSovereigntyAction(s,actionId,payload,api);if(result?.ok)log(s,a,'quota',`${official(s,a)} records ${action.endsWith('-relief')?'forgiveness of actual arrears':'paid enforcement against the real civic treasury'}. Earlier receipts and claims remain in the original account.`);return result||bad('The existing quota service is unavailable.');
}
export function hungerCommunitiesTick(s,f,dt,api={}){
 const m=s.hungerCommunities;if(!m||s.ending||!(dt>0))return;dt=Math.min(dt,Math.max(0,s.elapsed-m.lastTickAt));if(!dt)return;m.lastTickAt=s.elapsed;discover(s);
 for(const a of m.arcs){const previousReason=a.reason;a.reason=serviceReason(s,a,f,api);if(a.plan&&a.stage!=='withdrawn'&&previousReason!==a.reason)log(s,a,'support',a.reason?`The livelihood arrangement is suspended: ${a.reason}`:'Actual support has resumed. The old interruption remains in the testimony.');const proof=evidence(s,a);a.observed=proof;payFallback(s,a);
 if(a.stage==='withdrawn'||finished(a))continue;
 if(a.stage==='building'){
  const rate=f.hungerCommunitiesRates?.[a.id]||f.hungerRates?.[a.id];if(!a.reason&&rate)a.progress=Math.min(a.duration,a.progress+dt*Math.max(0,Math.min(1,rate.rate||0)));a.reason||=rate?.reason||(!rate?'Waiting for shared work allocation.':'');
  if(a.progress>=a.duration){a.stage='observing';a.baseline=proof;log(s,a,'roster','The new roster is ready. The stewards want to see how it holds up through the next deliveries.');}continue;
 }
 if(a.reason)continue;
 if(a.stage==='observing'&&proof>=a.baseline+def(a.chain).step){a.stage='request';log(s,a,'dependence',def(a.chain).dependence);}
 else if(a.stage==='review'&&proof>=a.baseline+def(a.chain).step){a.stage='dispute';log(s,a,'revised',a.access==='publish'?def(a.chain).publishedTestimony:def(a.chain).restrictedTestimony);}
 else if(a.stage==='settled'&&!a.callback&&proof>=a.baseline+def(a.chain).step&&m.arcs.some(b=>b.id!==a.id&&b.chain!==a.chain&&['settled','callback','withdrawn'].includes(b.stage))){a.stage='callback';log(s,a,'joint-hearing',def(a.chain).callback);}
 }
}
export function hungerCommunitiesEffects(s,t){
 let industryMultiplier=1;
 for(const a of s.hungerCommunities?.arcs||[]){
  if(a.siteId!==(t.id||t)||identity(s,a)||['offer','building','withdrawn','monitoring'].includes(a.stage))continue;
  if(a.reason||serviceReason(s,a)){if(!finished(a)&&a.relief?.until>s.elapsed)industryMultiplier*=1.05;continue;}
  industryMultiplier*=a.stage==='redevelopment'?1.05:a.stage==='dispute'?.85:a.plan==='backup'?1.05:1.1;
 }
 return{industryMultiplier};
}
export function hungerCommunitiesView(s,api={},f={}){
 return{visible:s.campaign.act>=3,arcs:(s.hungerCommunities?.arcs||[]).map(a=>{const d=def(a.chain),q=s.hungerSovereignty?.tributes?.[a.siteId],t=at(s,a.siteId),industry=dominionIndustry(s,t,api);return{...structuredClone(a),name:d.name,completionAvailable:!!completionAvailable(s,a),stageName:completionAvailable(s,a)&&a.stage!=='monitoring'?'The last dirty batch is contained':COMMUNITY_STAGE_NAMES[a.stage],testimony:['dispute','settled','callback','withdrawn','monitoring','redevelopment'].includes(a.stage)?(['settled','callback'].includes(a.stage)?(a.plan==='backup'?(a.access==='restricted'&&d.restrictedBackupTestimony||d.backupTestimony):d.dependentTestimony):(a.access==='publish'?d.publishedTestimony:a.access==='restricted'?d.restrictedTestimony:'')):'',siteName:t.name,unit:d.unit,family:family(s,a),official:official(s,a),occupation:a.occupationAt!==null,body:(completionAvailable(s,a)&&a.stage!=='monitoring'?d.completion:d[a.stage==='monitoring'?'monitoring':a.stage==='redevelopment'?'redevelopment':a.stage==='offer'?'opening':a.stage==='request'?'request':a.stage==='dispute'?'dispute':a.stage==='callback'?'callback':a.stage==='withdrawn'?'notice':a.stage==='settled'?a.plan:'dependence'])+(a.occupationAt!==null?' The garrison still holds this town. Its administrator must answer both the council’s requests and your quota demands; a working service has not settled who should rule.':''),reason:serviceReason(s,a,f,api)||a.reason,reliefCost:a.plan==='backup'?20:40,reliefReason:reliefReason(s,a,api),withdrawReason:choiceReason(s,a,{id:'notice',cost:10,space:0},api),nextEvidence:Math.max(0,a.baseline+d.step-evidence(s,a)),choices:options(s,a).map(c=>({...c,reason:choiceReason(s,a,c,api)})),quota:q&&a.occupationAt!==null?{paid:q.paid,arrears:q.arrears,amount:q.amount,treasury:s.campaign.factions[q.civicId]?.biomass||0,forecast:industry.civic*HUNGER_FEEDING_CYCLE,reliefReason:hungerSovereigntyReason(s,'life-hunger-policy-relief',{siteId:t.id,amount:q.arrears},api),enforceReason:hungerSovereigntyReason(s,'life-hunger-policy-enforce',{siteId:t.id},api)}:null};}),history:structuredClone(s.hungerCommunities?.history.slice(-16)||[])};
}
export function hungerCommunitiesHistory(s){return(s.hungerCommunities?.arcs||[]).filter(a=>a.choices.length).map(a=>`${at(s,a.siteId)?.name}: ${def(a.chain).name}; ${a.plan==='backup'?'funded civic fallback':a.plan==='exclusive'?'dependent livelihoods':'no prior roster funded'}, ${a.access==='publish'?'open inspection':a.access==='restricted'?'restricted inspection':'inspection not yet decided'}, ${a.stage}. ${a.observed.toFixed(1)} ${def(a.chain).unit} in the existing account. ${a.investigations.length} quota investigations; no surviving titles, arrears or households erased.`);}
/** No migrations invent earlier undertakings or receipts. References are checked
 * against the restored source ledgers; this module must restore after them. */
export function restoreHungerCommunities(raw,s,legacy=false){
 if(legacy)return createHungerCommunities(s);
 const fail=()=>{throw new Error('Community livelihood memory is malformed.');};
 const shape=(x,keys)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join()!==keys.split(' ').sort().join())fail();};
 const num=(x,max=1e12)=>{if(!Number.isFinite(x)||x<0||x>max)fail();};
 const str=(x,max=1500)=>{if(typeof x!=='string'||x.length>max)fail();};
 shape(raw,'version serial lastTickAt arcs history');if(raw.version!==1||!Number.isSafeInteger(raw.serial))fail();num(raw.serial,1e9);num(raw.lastTickAt,s.elapsed);if(!Array.isArray(raw.arcs)||raw.arcs.length>90||!Array.isArray(raw.history)||raw.history.length>120)fail();
 const ids=new Set(),keys=new Set(),reliefSpent=new Map();let paid=0;
 for(const a of raw.arcs){
  shape(a,'id chain siteId civicId ownerAtStart occupationAt startedAt stage plan access progress duration energy attention cost initialEvidence baseline observed proof choices space reason investigations callback'+(Object.hasOwn(a,'relief')?' relief':''));
  const d=def(a.chain),t=at(s,a.siteId),id=Number(a.id?.match(/^community-([1-9]\d*)$/)?.[1]),key=a.chain+':'+a.siteId;
  if(!d||!t||!s.campaign.factions[a.civicId]||!id||id>raw.serial||ids.has(a.id)||keys.has(key))fail();ids.add(a.id);keys.add(key);
  if(a.ownerAtStart!==null&&!s.campaign.factions[a.ownerAtStart])fail();num(a.startedAt,s.elapsed);if(a.occupationAt!==null)num(a.occupationAt,a.startedAt);
  if(!['offer','building','observing','request','review','dispute','settled','callback','withdrawn','monitoring','redevelopment'].includes(a.stage)||![null,'backup','exclusive'].includes(a.plan)||![null,'publish','restricted'].includes(a.access)||a.duration!==60||a.energy!==1||a.attention!==1||typeof a.callback!=='boolean')fail();
  num(a.progress,60);if(a.progress>s.elapsed-(a.choices?.[0]?.at??a.startedAt)+EPS)fail();for(const k of ['cost','initialEvidence','baseline','observed','space'])num(a[k]);str(a.reason,600);
  if(!Array.isArray(a.proof)||!a.proof.length||a.proof.length>120||!Array.isArray(a.choices)||a.choices.length>8||!Array.isArray(a.investigations)||a.investigations.length>12)fail();
  const receipts=sources(s,d,t,a.civicId),sourceIds=new Set();let initial=0;
  for(const r of a.proof){shape(r,'id amount paid');const actual=receipts.find(x=>x.id===r.id);if(!actual||sourceIds.has(r.id))fail();sourceIds.add(r.id);num(r.amount,actual.amount);num(r.paid,actual.paid);if(r.amount<=0||r.paid<=0)fail();initial+=r.amount;}
  const current=receipts.reduce((n,r)=>n+r.amount,0);if(Math.abs(initial-a.initialEvidence)>EPS||a.baseline<a.initialEvidence||a.baseline>current+EPS||a.observed<a.initialEvidence||a.observed>current+EPS)fail();
  let phase='offer',plan=null,access=null,space=0,last=a.startedAt,previous=a.initialEvidence,lastEvidence=a.initialEvidence,publicMonitoring=false;
  for(const c of a.choices){shape(c,c.stage==='completion'?'stage choice at cost evidence containment':'stage choice at cost evidence'+(Object.hasOwn(c,'reliefFunded')?' reliefFunded':''));if(Object.hasOwn(c,'reliefFunded')&&(c.reliefFunded!==20||c.choice!=='backup'||!['offer','dispute'].includes(c.stage)))fail();num(c.at,s.elapsed);num(c.evidence,current);if(c.at<last||c.evidence<lastEvidence)fail();last=c.at;lastEvidence=c.evidence;
   const possible=c.stage==='outage-relief'?[{id:'outage-relief',cost:plan==='backup'?20:40,space:0}]:c.stage==='completion'?COMPLETION_CHOICES:c.stage==='withdrawal'?[{id:'notice',cost:10,space:0}]:c.stage==='callback'?[{id:'affirm',cost:10,space:0},{id:'notice',cost:10,space:0}]:COMMUNITY_CHOICES[c.stage];const option=possible?.find(o=>o.id===c.choice);if(!option||c.cost!==option.cost)fail();
   if(c.stage==='outage-relief'){if(['offer','withdrawn','monitoring','redevelopment'].includes(phase)||a.progress!==60||c.at<a.choices[0].at+60)fail();}
   else if(c.stage==='completion'){
    if(a.chain!=='industry'||['withdrawn','redevelopment'].includes(phase)||phase==='monitoring'&&c.choice==='monitor')fail();
    shape(c.containment,'burden sources');const record=c.containment,jobs=(s.hungerServices?.jobs||[]).filter(j=>j.siteId===a.siteId&&j.kind==='remediation');
    if(!(record.burden>0)||record.burden!==jobs[0]?.burden||!Array.isArray(record.sources)||!record.sources.length||record.sources.length>90)fail();
    const seen=new Set();let net=0,total=0;
    for(const r of record.sources){shape(r,'id processed released paid');const j=jobs.find(j=>j.id===r.id);if(!j||seen.has(r.id)||j.burden!==record.burden||j.completedAt>c.at||j.startedAt>c.at)fail();seen.add(r.id);num(r.processed,j.processed);num(r.released,j.released);num(r.paid,j.paidUpkeep);if(r.processed<=0||r.paid<=0||r.released>r.processed)fail();net+=r.processed-r.released;total+=r.processed;}
    if(net+EPS<record.burden||total>c.evidence+EPS||c.choice==='redevelop'&&access!=='publish'&&!publicMonitoring)fail();publicMonitoring ||= c.choice==='monitor';
    phase=c.choice==='notice'?'withdrawn':c.choice==='monitor'?'monitoring':'redevelopment';space=c.choice==='notice'?0:space+option.space;
   }
   else if(c.stage==='withdrawal'){if(phase==='offer'||phase==='withdrawn')fail();phase='withdrawn';space=0;}
   else if(c.stage==='offer'){if(phase!=='offer')fail();phase='building';plan=c.choice;space=option.space;}
   else if(c.stage==='request'){if(phase!=='building'||a.progress!==60||c.at<a.choices[0].at+60||c.evidence<previous+d.step)fail();phase='review';access=c.choice;space+=option.space;}
   else if(c.stage==='dispute'){if(phase!=='review'||c.evidence<previous+d.step)fail();phase=c.choice==='notice'?'withdrawn':'settled';if(phase==='withdrawn')space=0;else{plan=c.choice;space=(access==='publish'?2:0)+option.space;}}
   else if(c.stage==='callback'){if(phase!=='settled'||c.evidence<previous+d.step)fail();phase=c.choice==='notice'?'withdrawn':'settled';if(phase==='withdrawn')space=0;}
   else fail();if(c.stage!=='outage-relief')previous=c.evidence;paid+=c.cost;
  }
  const reliefChoices=a.choices.filter(c=>c.stage==='outage-relief'||c.reliefFunded===20);
  if(reliefChoices.length>1||!!a.relief!==(reliefChoices.length===1))fail();
  if(a.relief){reliefSpent.set(a.civicId,(reliefSpent.get(a.civicId)||0)+a.relief.spent);shape(a.relief,'spent until');num(a.relief.spent,20);num(a.relief.until,s.elapsed+.25);if(a.relief.until>reliefChoices[0].at&&a.relief.spent<.025-EPS||a.relief.until<reliefChoices[0].at||a.relief.spent>(s.campaign.factions[a.civicId].spent||0)+EPS||Math.abs(a.relief.spent/.025-Math.round(a.relief.spent/.025))>EPS||a.relief.spent>(s.elapsed-reliefChoices[0].at+.25)*.1+EPS)fail();}
  const allowed={offer:['offer'],building:['building','observing','request'],review:['review','dispute'],settled:['settled','callback'],withdrawn:['withdrawn'],monitoring:['monitoring'],redevelopment:['redevelopment']}[phase];if(!allowed?.includes(a.stage)||a.plan!==plan||a.access!==access||a.space!==space||a.cost!==(a.choices.find(c=>c.stage==='offer')?.cost||0)||a.callback!==a.choices.some(c=>c.stage==='callback'))fail();
  if(a.stage==='offer'&&a.progress!==0||a.stage==='building'&&a.progress>=60||!['offer','building'].includes(a.stage)&&!a.choices.some(c=>['withdrawal','completion'].includes(c.stage))&&a.progress!==60)fail();
  if(['request','dispute','callback'].includes(a.stage)&&a.observed<a.baseline+d.step)fail();
  if(['review','dispute','settled','callback'].includes(a.stage)&&a.baseline!==a.choices.filter(c=>['request','dispute'].includes(c.stage)).at(-1)?.evidence)fail();
  for(const r of a.investigations){shape(r,'at official invoiced paid arrears forgiven');num(r.at,s.elapsed);if(r.at<a.startedAt)fail();str(r.official,200);const q=s.hungerSovereignty?.tributes?.[a.siteId];if(!q||a.occupationAt===null||q.civicId!==a.civicId)fail();num(r.invoiced,q.invoiced);num(r.paid,q.paid);num(r.forgiven,q.forgiven);num(r.arrears,r.invoiced);if(Math.abs(r.invoiced-r.paid-r.arrears-r.forgiven)>EPS)fail();}
 }
 for(const [id,spent] of reliefSpent)if(spent>(s.campaign.factions[id].spent||0)+EPS)fail();
 if(paid>(s.stats.spent||0)+EPS)fail();let last=0;
 for(const h of raw.history){shape(h,'time id kind text');num(h.time,s.elapsed);if(h.time<last||!ids.has(h.id)||h.time<raw.arcs.find(a=>a.id===h.id).startedAt||!['opened','decision','roster','dependence','revised','joint-hearing','investigated','quota','support'].includes(h.kind))fail();last=h.time;str(h.text,1800);}
 return structuredClone(raw);
}
