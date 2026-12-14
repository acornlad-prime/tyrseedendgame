import {EARTH_LEGACY_CENSUS_PROFILE} from '../../src/earth-setting.js';
import {createGame,ORGANS} from '../../src/engine.js';
import {createAccessAgreement} from '../../src/governance.js';
import {createCivicPowers} from '../../src/civic-powers.js';
import {createContestedFreight} from '../../src/contested-freight.js';
export function preparedFreightGame(){
 const s=createGame('hollow',{initializeMicrobial:false,earthCensusProfile:EARTH_LEGACY_CENSUS_PROFILE});s.event=null;s.lifeStory.pending=null;s.livingEarthStory.pending=null;s.campaign.act=4;s.selectedSite='granary';s.campaign.path='partnership';s.campaign.policies.feed='cultivate';
 s.hungerSovereignty.government='partnership';s.hungerSovereignty.strategy='cultivation';s.hungerSovereignty.strategyOrigin='legacy';s.hungerSovereignty.governmentOrigin='legacy';s.discoveries=['rooting','language','continental','symbiosis'];
 for(const id of ['hollow','marsh','granary','metropolis']){const t=s.sites.find(t=>t.id===id);Object.assign(t,{owned:true,discovered:true,health:1,biomass:10000,reserve:80});Object.assign(t.organs,{heart:1,collector:8,cortex:4,senses:1,conduit:2});for(const d of ORGANS)t.organCosts[d.id]=Array.from({length:t.organs[d.id]},(_,i)=>Math.ceil(d.cost*1.25**i));}
 for(const f of Object.values(s.campaign.factions)){f.biomass=10000;f.relation=60;}
 delete s.civicPowers;createAccessAgreement(s,'cities');s.civicPowers=createCivicPowers(s);s.contestedFreight=createContestedFreight(s);
 for(const p of Object.values(s.institutions.plans))p.cooldown=90;
 for(const d of ORGANS)s.organs[d.id]=s.sites.filter(t=>t.owned).reduce((n,t)=>n+t.organs[d.id],0);s.biomass=s.sites.filter(t=>t.owned).reduce((n,t)=>n+t.biomass,0);
 return s;
}
