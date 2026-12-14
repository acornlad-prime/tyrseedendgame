/** A read-only budget over existing civic owners, earnings and signed obligations.
 * No population yield, new treasury, gifts-as-income or retrospective repricing. */
import {dominionIndustry} from './dominion.js';
import {institutionProjectTerms} from './institutions.js';
import {regionalDevelopmentProjectTerms} from './regional-development.js';
const rows=x=>Array.isArray(x)?x:[];
export function civicOperatingBudget(s,actorId,api={}){
 const bank=s.campaign?.factions?.[actorId];if(!bank)return null;
 const industry=api.dominionIndustry||(s.dominion&&s.regionalDevelopment?dominionIndustry:((s,t)=>({civicId:t.owner,civic:Math.max(0,t.industry||0)*.006}))); 
 const incomeRate=rows(s.sites).filter(t=>(t.act||1)<=(s.campaign?.act||1)).map(t=>industry(s,t,api)).filter(q=>q?.civicId===actorId).reduce((n,q)=>n+Math.max(0,q.civic||0),0);
 const institutionalRate=rows(s.institutions?.projects).filter(p=>p.actorId===actorId&&['building','active','suspended'].includes(p.status)).reduce((n,p)=>n+(institutionProjectTerms(p)?.upkeep||0),0);
 const regionalRate=rows(s.regionalDevelopment?.projects).filter(p=>p.partnerId===actorId&&['building','active','suspended'].includes(p.status)).reduce((n,p)=>n+(regionalDevelopmentProjectTerms(p)?.upkeep||0),0);
 const agreements=rows(s.governance?.agreements).filter(a=>a.status==='active'&&a.participants?.[1]===actorId);
 const accessRate=agreements.filter(a=>a.kind==='access').reduce((n,a)=>n+rows(a.siteIds).map(id=>s.sites.find(t=>t.id===id)).filter(t=>t?.owned&&t.owner===actorId).reduce((sum,t)=>sum+(a.terms.paymentRate===0?0:t.administration==='tribute'?.3:a.terms.paymentRate||0),0),0);
 const waterRate=actorId==='cities'&&s.actors?.cities?.pact ? .35 : 0;
 const essentialRate=institutionalRate+regionalRate+accessRate+waterRate,reserve=Math.max(18,essentialRate*120);
 return {actorId,treasury:bank.biomass,incomeRate,institutionalRate,regionalRate,accessRate,waterRate,essentialRate,operatingSurplus:incomeRate-essentialRate,reserve,discretionary:Math.max(0,bank.biomass-reserve),waivableRate:accessRate,waivableAgreementIds:agreements.filter(a=>a.kind==='access'&&a.terms.paymentRate>0).map(a=>a.id)};
}
export function civicProjectAffordability(s,actorId,{cost=0,upkeep=0,pledged=0,emergency=false}={},api={}){
 const b=civicOperatingBudget(s,actorId,api);if(!b)return {ok:false,reason:'Choose an existing civic treasury.'};
 const futureSurplus=b.operatingSurplus-upkeep,reserve=Math.max(18,(b.essentialRate+upkeep)*120);
 let reason='';
 if(!emergency&&futureSurplus<-1e-8)reason=`The civic owner earns ${b.incomeRate.toFixed(3)} kg/s but existing duties plus this project require ${(b.essentialRate+upkeep).toFixed(3)} kg/s. ${b.waivableRate>0?'Renegotiate by explicitly waiving access payments, or improve its actual functioning production.':'Restore or improve its actual functioning production before adding permanent upkeep.'} A gift pays capital, not an indefinite operating deficit.`;
 else if(b.treasury+pledged+1e-8<cost+(emergency?0:reserve))reason=`Keep ${Math.ceil(cost)} kg for this capital contribution and ${Math.ceil(reserve)} kg for existing and new essential services; the institution must save its own earned surplus before discretionary construction.`;
 return {...b,ok:!reason,reason,futureSurplus,requiredReserve:reserve,capitalCost:cost};
}
