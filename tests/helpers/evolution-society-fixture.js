// Prepared, explicitly unearned scenario for focused mechanics and UI checks.
import { createGame, ORGANS, act } from '../../src/engine.js';
import { newDaughter, createAccessAgreement } from '../../src/governance.js';
import { createCampaignResidents, campaignResidentsTick } from '../../src/campaign-residents.js';
import { createEvolutionSociety, evolutionSocietyTick } from '../../src/evolution-society.js';
export const societyAt=(s,id)=>s.sites.find(t=>t.id===id);
export const societyForecast=s=>({siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{supply:100,demand:1,maintenanceFactor:1,service:1,daughterFactor:1}]))});
export const societyApi={forecast:societyForecast,command:act,note(){},daughterPlansMindBusy:()=>false};
function install(s,t,counts){for(const[id,count]of Object.entries(counts)){t.organs[id]=count;t.organCosts[id]=Array.from({length:count},(_,i)=>Math.ceil(ORGANS.find(o=>o.id===id).cost*1.25**i));}}
export function societyDaughter(s,id,mandate='cultivate'){const t=societyAt(s,id);Object.assign(t,{owned:true,owner:null,discovered:true,ruined:false,health:1,biomass:1000,reserve:80});install(s,t,{heart:1,feeder:2,collector:3,cortex:1,senses:1,conduit:3});const d=newDaughter(s,`daughter-${id}`,t);Object.assign(d,{status:'independent',mandate,discoveries:['language','rooting','defense'],earned:1000});s.campaign.daughters.push(d);return d;}
export function createSocietyScenario({residents=true,pairs=true}={}){const s=createGame();s.elapsed=1000;s.campaign.act=4;s.campaign.city.status='aided';s.campaign.path='partnership';s.discoveries=['rooting','language','defense','delegation','symbiosis','continental'];s.flags={...s.flags,encounter:true,echo:true,pactOffered:true};s.campaignResidents=createCampaignResidents();s.evolutionSociety=createEvolutionSociety(s);
 if(residents){for(const t of s.sites)if(t.act!==5)t.discovered=true;for(const id of ['metropolis','foundry','floodplain','shield']){const t=societyAt(s,id);Object.assign(t,{owned:true,biomass:3000,reserve:80});install(s,t,{heart:1,collector:3,cortex:2});}for(const id of Object.keys(s.campaign.factions)){createAccessAgreement(s,id);s.campaign.factions[id].biomass=3000;s.campaign.factions[id].relation=60;}campaignResidentsTick(s,societyForecast(s),30,societyApi);}
 if(pairs){societyDaughter(s,'marsh');societyDaughter(s,'reservoir','shelter');}
 s.elapsed+=30;evolutionSocietyTick(s,societyForecast(s),30,societyApi);return s;
}
