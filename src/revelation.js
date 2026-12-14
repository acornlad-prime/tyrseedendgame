// First public reception changes existing relationships once, never material or consent.
const CAUSES=Object.freeze(['recognition','conflict','disclosure','partnership','dominion','exodus']);
const REGIONAL=new Set(['partnership','dominion','exodus']);
const FACTIONS=['directorate','cities','combine','renewal'];
export const REVELATION_RESPONSES=Object.freeze({
 recognition:Object.freeze({directorate:5,cities:10,combine:0,renewal:10}),
 conflict:Object.freeze({directorate:-15,cities:-5,combine:0,renewal:-10}),
 disclosure:Object.freeze({directorate:-10,cities:0,combine:5,renewal:-5}),
});
const RECEPTION={
 recognition:'Your voluntary address gives the councils and Renewal a reason to trust you. The Directorate becomes slightly more willing to negotiate; no institution has yet granted access.',
 conflict:'The Directorate treats the exposed confrontation as evidence of a dangerous rival. Civic councils become cautious, and Renewal doubts whether a shared future can remain peaceful.',
 disclosure:'The Directorate frames its investigation as a warning. Renewal is wary of what was concealed; the Combine sees a possible industrial counterpart. Their knowledge is limited to the investigated site.',
};
const clamp=n=>Math.max(-100,Math.min(100,n));
export function createRevelation(){return {version:2,cause:null,at:null,siteId:null,response:{mode:'none',relations:[]}};}
export function recognitionReason(s,api={}){
 if(s.campaign.revelation?.cause||s.campaign.act>=3)return 'The wider world already recognizes your existence.';
 if(!s.discoveries.includes('language'))return 'Learn the visitors’ language before seeking public recognition.';
 const roots=(api.owned?.(s)||s.sites.filter(x=>x.owned)).filter(x=>x.core||x.organs.heart||x.organs.stellar_heart);
 return roots.length<2?'Establish two real hearts before seeking public recognition.':'';
}
function causeEvidence(s,cause,site,api){
 if(cause==='recognition')return !recognitionReason(s,api)&&site.owned;
 if(cause==='conflict')return s.campaign.act===2&&s.stats.assaultsSurvived>0&&s.actors.directorate.knownSites.includes(site.id);
 // Called by the existing paid investigation completion hook, not a new timer.
 if(cause==='disclosure'){const d=s.actors.directorate;return s.campaign.act===2&&s.exposure>=75&&d.awareness&&d.investigation===0&&d.knownSites.includes(site.id)&&site.owned;}
 return REGIONAL.has(cause)&&site.owned;
}
function reception(s,cause){
 if(REGIONAL.has(cause))return {mode:'regional',relations:[]};
 const changes=REVELATION_RESPONSES[cause],relations=FACTIONS.map(factionId=>{const faction=s.campaign.factions[factionId],before=faction.relation,after=clamp(before+changes[factionId]);faction.relation=after;return {factionId,before,after};});
 return {mode:'applied',relations};
}
export function announceRevelation(s,cause,api={},siteId=null){
 if(s.ending||s.campaign.revelation?.cause||s.campaign.act>=3||!CAUSES.includes(cause))return false;
 const home=api.home?.(s),knownSite=s.sites.find(x=>x.id===(siteId||home?.id));
 if(!knownSite||!causeEvidence(s,cause,knownSite,api)||FACTIONS.some(id=>!s.campaign.factions[id]||!Number.isFinite(s.campaign.factions[id].relation)))return false;
 const text={recognition:'A mind asks to be recognized',conflict:'A living power survives an exposed conflict',disclosure:'An institution publishes its paid investigation',partnership:'A living public utility',dominion:'A power that held its borders',exodus:'A rooted life prepares to wander'}[cause];
 const c=s.campaign,response=reception(s,cause);c.revelation={version:2,cause,at:s.elapsed,siteId:knownSite.id,response};c.publicCause=text;c.act=3;c.enteredAt=s.elapsed;
 for(const faction of Object.values(c.factions)){faction.awareness=true;if(!faction.knownSites.includes(knownSite.id))faction.knownSites.push(knownSite.id);}
 for(const site of s.sites.filter(x=>x.act===3))site.discovered=true;
 const effects=response.relations.filter(r=>r.before!==r.after).map(r=>`${r.factionId}: ${r.after-r.before>0?'+':''}${r.after-r.before} relations`).join('; '),politics=RECEPTION[cause]?`\n\n${RECEPTION[cause]}\n${effects}.`:'';
 api.event?.(s,'revelation','Act III / Revelation','The basin was a beginning.',`${text}. That is how the wider world first learns of you.${politics}\n\nYour roots, reserves, paid projects, and concealed hearts remain where they are. Public recognition does not choose your regional strategy or transfer anyone’s authority.`,[{id:'continue',label:'There is a larger world.',description:'Continue with the body and commitments you have actually built.'}]);
 api.note?.(s,`Revelation: ${text}.${effects?' '+effects+'.':''}`,'story');return true;
}
export function investigationDisclosure(s,api={}){
 const d=s.actors.directorate;
 return s.campaign.act===2&&s.exposure>=75&&d.awareness&&d.investigation===0&&d.knownSites.length?announceRevelation(s,'disclosure',api,d.knownSites.find(id=>s.sites.some(x=>x.id===id&&x.owned))):false;
}
export function conflictRevelation(s,api={},siteId=null){return s.campaign.act===2&&s.stats.assaultsSurvived>0?announceRevelation(s,'conflict',api,siteId||s.actors.directorate.knownSites[0]):false;}
export function revelationView(s,api={}){const history=s.campaign.revelation;return {...history,politicalResponse:history?.response.mode==='applied'?RECEPTION[history.cause]:history?.response.mode==='historical'?'This announcement predates recorded first-contact responses. Existing relationships are preserved.':history?.response.mode==='regional'?'Your regional strategy determines this announcement’s existing political consequences.':'',disabledReason:recognitionReason(s,api)};}
export function restoreRevelation(raw,s,legacy=false,upgradeV1=false){
 if(legacy)return s.campaign.act>=3?{version:2,cause:s.campaign.path||'recognition',at:s.campaign.enteredAt,siteId:null,response:{mode:'historical',relations:[]}}:createRevelation();
 const fail=()=>{throw new Error('Invalid public recognition history.');};
 const shape=(x,keys)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length!==keys.length||keys.some(k=>!Object.hasOwn(x,k)))fail();};
 if(upgradeV1&&raw?.version===1){shape(raw,['version','cause','at','siteId']);return restoreRevelation({...raw,version:2,response:{mode:raw.cause===null?'none':'historical',relations:[]}},s,false,false);}
 shape(raw,['version','cause','at','siteId','response']);if(raw.version!==2)fail();
 shape(raw.response,['mode','relations']);const {mode,relations}=raw.response;if(!['none','applied','regional','historical'].includes(mode)||!Array.isArray(relations))fail();
 if(raw.cause===null){if(raw.at!==null||raw.siteId!==null||mode!=='none'||relations.length)fail();}
 else {
  if(!CAUSES.includes(raw.cause)||!Number.isFinite(raw.at)||raw.at<0||raw.at>s.elapsed||s.campaign.act<3||raw.siteId!==null&&!s.sites.some(x=>x.id===raw.siteId)||mode==='none')fail();
  if(mode==='applied'){
   if(!REVELATION_RESPONSES[raw.cause]||raw.siteId===null||relations.length!==FACTIONS.length)fail();
   for(let i=0;i<FACTIONS.length;i++){const r=relations[i];shape(r,['factionId','before','after']);if(r.factionId!==FACTIONS[i]||![r.before,r.after].every(n=>Number.isFinite(n)&&n>=-100&&n<=100)||r.after!==clamp(r.before+REVELATION_RESPONSES[raw.cause][r.factionId]))fail();}
  }else if(relations.length||mode==='regional'&&(!REGIONAL.has(raw.cause)||raw.siteId===null))fail();
 }
 return structuredClone(raw);
}
