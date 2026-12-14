import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {createAccessAgreement,createDaughterCompact,governanceAction,governanceTick} from '../src/governance.js';
import {institutionsAction,institutionResidentProject,institutionsTick} from '../src/institutions.js';
import {regionalDevelopmentAction} from '../src/regional-development.js';
import {coordinationAction} from '../src/coordination.js';
import {humanAgendaDecisionReason,humanAgendasAction,humanAgendasTick} from '../src/human-agendas.js';
import {livingEarthStoryGuard} from '../src/living-earth-story.js';
import {createCivicPowers,civicPowersActionQuote,civicPowersAction,civicPowersTick,civicPowersFunding,civicPowersEffects,civicPowersServiceDemand,civicPowersDecisionReason,civicPowersAccessReason,civicPowersView,civicPowersJointOperatingReason,civicPowersRequestAccess,civicPowersProvisionalAccess,restoreCivicPowers,civicPowersAccessExtensionReason,civicPowersProtectedExit,CIVIC_BARGAINS} from '../src/civic-powers.js';
const at=(s,id)=>s.sites.find(t=>t.id===id);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
const forecast=s=>({siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{service:1,maintenanceFactor:1}]))});
const api={home:s=>at(s,s.selectedSite),civicPowersGuards:true,civicPowersStandaloneFunding:true,authorityReason:()=>'',note:()=>{}};
api.command=(s,a,p)=>{const why=humanAgendaDecisionReason(s,a,p)||livingEarthStoryGuard(s,a,p,api)||civicPowersDecisionReason(s,a,p,api);if(why)return {ok:false,message:why};return institutionsAction(s,a,p,api)||regionalDevelopmentAction(s,a,p,api)||governanceAction(s,a,p,api)||coordinationAction(s,a,p,api);};
api.institutionResidentProject=(s,a,k,id)=>institutionResidentProject(s,a,k,id,api);
function fixture(government='partnership',feeding='cultivation'){
 const s=createGame();s.campaign.act=4;s.selectedSite='granary';delete s.civicPowers;s.event=null;s.hungerSovereignty.government=government;s.hungerSovereignty.strategy=feeding;s.discoveries=['rooting','language','continental','symbiosis'];
 for(const id of ['granary','metropolis','hollow','marsh']){const t=at(s,id);Object.assign(t,{owned:true,discovered:true,health:1,biomass:3000,reserve:80});Object.assign(t.organs,{heart:1,collector:2,cortex:2,senses:1,conduit:1});}
 s.campaign.factions.cities.biomass=3000;s.campaign.factions.cities.relation=50;createAccessAgreement(s,'cities');s.civicPowers=createCivicPowers(s);return s;
}
const command=(s,a,p={})=>{const r=civicPowersAction(s,`civic-powers-${a}`,p,api);assert.equal(r.ok,true,r.message);return r;};
const open=(s,p={})=>command(s,'charter',{siteId:s.selectedSite,exitId:s.selectedSite==='granary'?'metropolis':'marsh',...p}).charterId;
const institution=(s,id,kind,budget)=>command(s,'institution',{id,kind,budget}).institutionId;
const tick=(s,dt=1,f=forecast(s),a=api)=>{s.elapsed+=dt;civicPowersTick(s,f,dt,a);};
const restored=s=>assert.deepEqual(restoreCivicPowers(structuredClone(s.civicPowers),s),s.civicPowers);
function garrison(s,id='granary'){s.forces.groups.push({id:'test-guard',actorId:'player',capital:[60],biomass:50,readiness:1,location:{kind:'site',siteId:id},operationId:null});}
function independent(s){s.selectedSite='hollow';const d={id:'daughter-1',name:'Aster',siteId:'marsh',status:'independent',holdings:['marsh'],mandate:'expand',loyalty:80,grievance:10,project:null,discoveries:[],earned:0,spent:0,lost:0,history:[]};s.campaign.daughters.push(d);createDaughterCompact(s,d);return d;}

test('sixteen concrete feeding/governance bargains require actual paid native choices',()=>{
 assert.equal(Object.keys(CIVIC_BARGAINS).length,16);const s=fixture();for(const d of Object.values(CIVIC_BARGAINS)){assert.ok(d.setupCost>0&&d.upkeep>0&&d.quotaCeiling>0);assert.ok(d.promise.length>100);}
 const before=structuredClone(s);assert.equal(civicPowersAction(s,'civic-powers-charter',{siteId:'granary',exitId:'metropolis',government:'commonwealth'},api).ok,false);assert.deepEqual(s,before);
 const old=at(s,'granary').biomass,pop=at(s,'granary').population,id=open(s);near(at(s,'granary').biomass,old-60);assert.equal(at(s,'granary').population,pop);assert.equal(s.campaign.factions.cities.relation,50);assert.equal(s.civicPowers.charters[0].id,id);restored(s);
});

test('access is actor/place/purpose-specific with real escort, resident privacy and protected exit',()=>{
 const s=fixture(),id=open(s),c=s.civicPowers.charters[0];assert.equal(c.zones.length,5);
 assert.match(civicPowersAccessReason(s,{siteId:'granary',actorId:'combine',purpose:'visit'},api),/current agreement/);
 assert.match(civicPowersAccessReason(s,{siteId:'granary',actorId:'player',purpose:'residence'},api),/privacy/);
 assert.equal(civicPowersAccessReason(s,{siteId:'granary',actorId:'cities',purpose:'residence'},api),'');
 assert.match(civicPowersAccessReason(s,{siteId:'granary',actorId:'cities',purpose:'inspection'},api),/escorted/);
 const science=institution(s,id,'science');tick(s);
 assert.equal(civicPowersAccessReason(s,{siteId:'granary',actorId:'cities',purpose:'inspection',escortInstitutionId:science},api),'');
 assert.equal(civicPowersAction(s,'civic-powers-zone',{id,zoneId:'passage',mode:'closed'},api).ok,false);
 assert.equal(civicPowersAction(s,'civic-powers-zone',{id,zoneId:'homes',mode:'public'},api).ok,false);
 command(s,'zone',{id,zoneId:'threshold',mode:'closed'});assert.match(civicPowersAccessReason(s,{siteId:'granary',actorId:'cities',purpose:'visit'},api),/closed/);assert.equal(civicPowersAccessReason(s,{siteId:'granary',actorId:'cities',purpose:'exit'},api),'');
 at(s,'metropolis').neighbors=[];assert.match(civicPowersAccessReason(s,{siteId:'granary',actorId:'cities',purpose:'exit'},api),/reciprocal/);restored(s);
});

test('charter guard intersects earlier promises and does not manufacture permission on withdrawal',()=>{
 const s=fixture(),id=open(s);for(const [a,p]of [['feed',{}],['dominion-consume',{}],['life-incorporation-incorporate',{mode:'forced'}],['life-hunger-domain-start',{mode:'convert'}],['life-planet-policy',{policy:'strip'}]])assert.ok(civicPowersDecisionReason(s,a,{siteId:'granary',...p},api));
 s.livingEarthStory.promises.push({id:'old-promise',type:'protect-native-ground',siteId:'granary',status:'active'});command(s,'withdraw',{id});assert.equal(civicPowersDecisionReason(s,'feed',{siteId:'granary'},api),'');assert.ok(livingEarthStoryGuard(s,'feed',{siteId:'granary'},api));assert.equal(s.governance.agreements[0].status,'active');restored(s);
});

test('new charters reject already funded harmful work and unavailable guard integration',()=>{
 const s=fixture(),before=structuredClone(s);assert.equal(civicPowersAction(s,'civic-powers-charter',{siteId:'granary',exitId:'metropolis'},{...api,civicPowersGuards:false}).ok,false);assert.deepEqual(s,before);
 s.dominion.jobs.push({siteId:'granary',kind:'consume'});assert.match(civicPowersAction(s,'civic-powers-charter',{siteId:'granary',exitId:'metropolis'},api).message,/already-funded/);
});

test('native allocation charges upkeep once, missing funding fails closed and repeated ticks cannot replay',()=>{
 const s=fixture(),id=open(s),t=at(s,'granary'),f=forecast(s),before=structuredClone(s),fund=civicPowersFunding(s,t,f,api,100,1);assert.deepEqual(s,before);assert.equal(fund.length,1);const debit=fund[0].rate;t.biomass-=debit;s.stats.spent+=debit;const b=t.biomass;
 tick(s,1,{...f,civicPowersFunding:fund},{...api,civicPowersStandaloneFunding:false});near(t.biomass,b);near(s.civicPowers.charters[0].upkeepPaid,debit);assert.equal(s.civicPowers.charters[0].funded,true);
 civicPowersTick(s,{...f,civicPowersFunding:fund},1,api);near(s.civicPowers.charters[0].upkeepPaid,debit);
 tick(s,1,f,{...api,civicPowersStandaloneFunding:false});assert.equal(s.civicPowers.charters[0].funded,false);near(t.biomass,b);
 t.biomass=80;assert.deepEqual(civicPowersFunding(s,t,f,api,100,1),[]);assert.ok(civicPowersServiceDemand(s,t)>0);restored(s);
});

test('actual owner or government changes suspend extra powers while old restrictions remain binding',()=>{
 const s=fixture(),id=open(s);tick(s);const b=at(s,'granary').biomass;s.hungerSovereignty.government='unified';tick(s);assert.equal(s.civicPowers.charters[0].status,'suspended');near(at(s,'granary').biomass,b);assert.ok(civicPowersDecisionReason(s,'feed',{siteId:'granary'},api));assert.equal(civicPowersAction(s,'civic-powers-institution',{id,kind:'council'},api).ok,false);restored(s);
});

test('delegated council funding debits both native owners exactly once, and capacity is bounded',()=>{
 const s=fixture(),id=open(s),i=institution(s,id,'council');institution(s,id,'science');tick(s);const t=at(s,'granary'),f=s.campaign.factions.cities,a=t.biomass,b=f.biomass;
 command(s,'priority',{id:i,priority:'utilities'});near(t.biomass,a-48);near(f.biomass,b-72);assert.equal(s.institutions.projects.length,1);assert.equal(s.civicPowers.joints.length,1);assert.deepEqual(s.civicPowers.joints[0].shares.map(x=>x.share),[.4,.6]);assert.equal(s.civicPowers.institutions[0].used,1);
 const before=structuredClone(s);assert.equal(civicPowersAction(s,'civic-powers-priority',{id:i,priority:'utilities'},api).ok,false);assert.deepEqual(s,before);restored(s);
});

test('failed native command spends no delegated capacity, budget, money or fabricated project receipt',()=>{
 const s=fixture(),id=open(s),i=institution(s,id,'council');institution(s,id,'science');tick(s);const before=structuredClone(s),r=civicPowersAction(s,'civic-powers-priority',{id:i,priority:'utilities'},{...api,command:()=>({ok:false,message:'Real owner refused'})});assert.equal(r.ok,false);assert.deepEqual(s,before);restored(s);
});

test('joint withdrawal refunds only unused native shares once and preserves historical title',()=>{
 const s=fixture(),id=open(s);institution(s,id,'science');tick(s);const r=command(s,'joint',{id,family:'institution',kind:'civic_utilities'}),n=s.institutions.projects[0],t=at(s,'granary'),f=s.campaign.factions.cities;n.progress=60;const a=t.biomass,b=f.biomass;
 command(s,'joint-withdraw',{id:r.jointId});near(t.biomass,a+24);near(f.biomass,b+36);assert.equal(n.status,'abandoned');assert.deepEqual(s.civicPowers.joints[0].shares.map(x=>x.paid),[48,72]);assert.ok(civicPowersJointOperatingReason(s,s.civicPowers.joints[0]));
 const after=structuredClone(s);assert.equal(civicPowersAction(s,'civic-powers-joint-withdraw',{id:r.jointId},api).ok,false);assert.deepEqual(s,after);restored(s);
});

test('benefits require maintained native operation; ending a charter does not cancel independent native projects',()=>{
 const s=fixture(),id=open(s);institution(s,id,'council');institution(s,id,'science');tick(s);command(s,'joint',{id,family:'institution',kind:'civic_utilities'});const p=s.institutions.projects[0];assert.equal(civicPowersEffects(s,'granary').gatherMultiplier,1);
 p.status='active';p.progress=120;assert.equal(civicPowersEffects(s,'granary').gatherMultiplier,.9);s.campaign.factions.cities.treaty=false;assert.equal(civicPowersEffects(s,'granary').gatherMultiplier,1);assert.ok(civicPowersJointOperatingReason(s,s.civicPowers.joints[0]));s.campaign.factions.cities.treaty=true;
 command(s,'withdraw',{id});assert.equal(p.status,'active');assert.equal(s.civicPowers.joints[0].status,'continuing');restored(s);
});

test('commonwealth members remain separate owners and can refuse a collectively useful project',()=>{
 const s=fixture('commonwealth'),d=independent(s),id=open(s,{memberIds:[d.id]});const i=institution(s,id,'daughters');tick(s);const a=at(s,'hollow').biomass,b=at(s,'marsh').biomass;d.mandate='cultivate';
 const refusal=civicPowersAction(s,'civic-powers-priority',{id:i,priority:'shared-grid'},api);assert.equal(refusal.ok,false);assert.match(refusal.message,/majority|withholds/);near(at(s,'hollow').biomass,a);near(at(s,'marsh').biomass,b);assert.equal(d.status,'independent');
 command(s,'priority',{id:i,priority:'watershed'});near(at(s,'hollow').biomass,a-150);near(at(s,'marsh').biomass,b-100);assert.equal(s.governance.agreements.at(-1).kind,'joint-project');assert.deepEqual(s.civicPowers.joints[0].shares.map(x=>x.actorId),['player',d.id]);restored(s);
});

test('Dominion needs actual supplied protection and unpaid duties raise resistance without buying trust',()=>{
 const s=fixture('dominion');at(s,'granary').administration='rule';s.forces.occupations.push({siteId:'granary',actorId:'player',previousOwner:'cities',resistance:30,establishedAt:0});assert.equal(civicPowersAction(s,'civic-powers-charter',{siteId:'granary',exitId:'metropolis'},api).ok,false);garrison(s);open(s);const trust=s.campaign.factions.cities.relation;tick(s,10,{siteRates:{}});near(s.forces.occupations[0].resistance,30.2);assert.equal(s.campaign.factions.cities.relation,trust);assert.ok(civicPowersDecisionReason(s,'life-hunger-policy-quota',{siteId:'granary',amount:121},api));assert.ok(civicPowersDecisionReason(s,'dominion-terms',{siteId:'granary',extraction:65},api));restored(s);
});

test('unified coordination dispatches actual supply policy without creating material or extra attention',()=>{
 const s=fixture('unified');s.selectedSite='hollow';const id=open(s),i=institution(s,id,'coordination');tick(s);const t=at(s,'hollow'),b=t.biomass;command(s,'priority',{id:i,priority:'repair'});assert.equal(s.coordination.supplyPurposes.hollow,'repair');near(t.biomass,b);command(s,'priority',{id:i,priority:'reserve'});assert.equal(s.coordination.supplyPurposes.hollow,undefined);assert.equal(civicPowersAction(s,'civic-powers-priority',{id:i,priority:'construction'},api).ok,false);restored(s);
});

test('views are pure and current restore rejects forged identities, contributions, budgets and rights',()=>{
 const s=fixture(),id=open(s);institution(s,id,'science');tick(s);command(s,'joint',{id,family:'institution',kind:'civic_utilities'});const before=structuredClone(s);civicPowersView(s,api,forecast(s));assert.deepEqual(s,before);restored(s);
 for(const mutate of [x=>x.charters[0].setupPaid=0,x=>x.charters[0].zones.find(z=>z.kind==='passage').mode='closed',x=>x.charters[0].members.push('imaginary'),x=>x.joints[0].shares[0].paid=999,x=>x.joints[0].shares[0].share=.9,x=>x.joints[0].rights.withdrawal=['player'],x=>x.institutions[0].budget=501,x=>x.institutions[0].used=1,x=>x.joints[0].nativeId='invented']){const raw=structuredClone(s.civicPowers);mutate(raw);assert.throws(()=>restoreCivicPowers(raw,s));}
});

test('old states begin prospective and old active native treaties are unchanged',()=>{
 const s=fixture();s.elapsed=400;const before=structuredClone(s.governance);s.civicPowers=restoreCivicPowers(undefined,s);assert.equal(s.civicPowers.createdAt,400);assert.deepEqual(s.civicPowers.accesses,[]);const result=civicPowersRequestAccess(s,'cities',api);assert.equal(result.status,'existing');assert.equal(result.broad,true);assert.deepEqual(s.governance,before);assert.equal(s.civicPowers.accesses.length,0);restored(s);
});

test('new provisional access is exact-site, practical service only and never grants relation or treaty',()=>{
 const s=fixture();s.governance.agreements=[];s.campaign.factions.cities.treaty=false;const treasury=s.campaign.factions.cities.biomass,relation=s.campaign.factions.cities.relation;
 const result=civicPowersRequestAccess(s,'cities',{...api,siteId:'granary'});assert.equal(result.status,'provisional');assert.equal(result.broad,false);assert.deepEqual(result.siteIds,['granary']);
 for(const purpose of ['service-foothold','local-works','inspection'])assert.equal(civicPowersProvisionalAccess(s,'cities','granary',purpose),true);
 for(const purpose of ['force','ark','population','consume','transit','industry'])assert.equal(civicPowersProvisionalAccess(s,'cities','granary',purpose),false);
 assert.equal(civicPowersProvisionalAccess(s,'cities','metropolis','local-works'),false);assert.equal(civicPowersProvisionalAccess(s,'combine','granary','inspection'),false);near(s.campaign.factions.cities.biomass,treasury);assert.equal(s.campaign.factions.cities.relation,relation);assert.equal(s.campaign.factions.cities.treaty,false);
 at(s,'granary').administration='rule';assert.equal(civicPowersProvisionalAccess(s,'cities','granary','local-works'),false);restored(s);
});

test('earned access comes only from actual paid native inspection and remains exact-site',()=>{
 const s=fixture(),initial=s.campaign.factions.cities.biomass;
 const r=institutionResidentProject(s,'cities','civic_utilities','granary',api);assert.equal(r.ok,true,r.message);
 s.elapsed+=121;institutionsTick(s,forecast(s),121,api);s.elapsed+=1;institutionsTick(s,forecast(s),1,api);const native=s.institutions.projects.find(p=>p.id===r.projectId);assert.ok(native.upkeepPaid>0&&native.uptime>0);
 s.campaign.factions.cities.treaty=false;s.governance.agreements=[];
 const p={actorId:'cities',siteId:'granary',sourceId:'granary',institutionId:native.id},opened=humanAgendasAction(s,'life-human-contract-open',p,api);assert.equal(opened.ok,true,opened.message);
 assert.equal(civicPowersRequestAccess(s,'cities',api).status,'provisional');
 const c=s.humanAgendas.contracts.at(-1);s.elapsed+=c.requiredSeconds;institutionsTick(s,forecast(s),c.requiredSeconds,api);humanAgendasTick(s,forecast(s),c.requiredSeconds,api);
 const accepted=humanAgendasAction(s,'life-human-contract-cooperate',{id:c.id},api);assert.equal(accepted.ok,true,accepted.message);
 const grant=civicPowersRequestAccess(s,'cities',api);assert.equal(grant.status,'earned');assert.equal(grant.broad,true);assert.deepEqual(grant.siteIds,['granary']);assert.ok(c.inspectionPaid>18);assert.ok(s.campaign.factions.cities.biomass<initial);assert.equal(s.campaign.factions.cities.treaty,false);restored(s);
 // Actual paid evidence is retained; a prospective identity ceiling still cannot
 // certify a new record that was never durably admitted.
 const full=structuredClone(s);full.civicPowers=createCivicPowers(full);full.civicPowers.serial=1e9;const before=structuredClone(full.civicPowers),blocked=civicPowersRequestAccess(full,'cities',{...api,siteId:'granary'});assert.equal(blocked.status,'blocked');assert.equal(blocked.broad,false);assert.deepEqual(blocked.siteIds,[]);assert.deepEqual(full.civicPowers,before);const admitted=structuredClone(s);admitted.civicPowers.serial=1e9;assert.equal(civicPowersRequestAccess(admitted,'cities',{...api,siteId:'granary'}).broad,true);
 s.elapsed+=2;assert.equal(civicPowersRequestAccess(s,'cities',api).status,'provisional','a historical earned entry never bypasses current native inspection');
});

test('a maintained actual defensive operation can reduce resistance but never increases civic trust',()=>{
 const s=fixture('dominion');at(s,'granary').administration='rule';s.forces.occupations.push({siteId:'granary',actorId:'player',previousOwner:'cities',resistance:30,establishedAt:0});garrison(s);open(s);s.forces.operations.push({id:'o1',actorId:'player',kind:'defend',targetId:'granary',status:'holding',support:40});const relation=s.campaign.factions.cities.relation;tick(s,10);near(s.forces.occupations[0].resistance,29.9);assert.equal(s.campaign.factions.cities.relation,relation);s.forces.operations[0].support=0;tick(s,10);near(s.forces.occupations[0].resistance,29.9);restored(s);
});

test('a rooted provisional service foothold does not confer arbitrary anatomical or sovereign powers',()=>{
 const s=fixture();s.governance.agreements=[];s.campaign.factions.cities.treaty=false;civicPowersRequestAccess(s,'cities',{...api,siteId:'granary'});
 for(const [a,p]of [['feed',{}],['build',{id:'feeder'}],['build',{id:'ark'}],['creature',{id:'warden'}],['fleet-build',{role:'ark'}],['delegate',{}],['operation',{kind:'secure'}],['life-hunger-domain-start',{mode:'harvest'}],['production-add',{}],['regional-development-start',{id:'new_settlement'}]])assert.ok(civicPowersDecisionReason(s,a,{siteId:'granary',...p},api),a);
 for(const [a,p]of [['build',{id:'collector'}],['build',{id:'cortex'}],['reserve',{value:80}],['institution-sponsor',{id:'civic_utilities'}],['regional-development-start',{id:'granary_canals'}],['life-human-contract-open',{}],['operation-withdraw',{}],['fleet-retreat',{}]])assert.equal(civicPowersDecisionReason(s,a,{siteId:'granary',...p},api),'',a);
 assert.equal(civicPowersDecisionReason(s,'pause',{},api),'');restored(s);
});

test('protected occupied departures require the exact surviving civic owner, paid protection and real receiver',()=>{
 const s=fixture('dominion');const source=at(s,'granary');source.administration='rule';source.owner=null;s.forces.occupations.push({siteId:'granary',actorId:'player',previousOwner:'cities',resistance:30,establishedAt:0});garrison(s);open(s);assert.equal(civicPowersProtectedExit(s,'cities','granary','metropolis'),false);tick(s);
 const pop=source.population,bank=s.campaign.factions.cities.biomass;assert.equal(civicPowersProtectedExit(s,'cities','granary','metropolis'),true);assert.equal(source.population,pop);assert.equal(s.campaign.factions.cities.biomass,bank);
 assert.equal(civicPowersProtectedExit(s,'combine','granary','metropolis'),false);assert.equal(civicPowersProtectedExit(s,'cities','granary','hollow'),false);s.forces.occupations[0].previousOwner='combine';assert.equal(civicPowersProtectedExit(s,'cities','granary','metropolis'),false);s.forces.occupations[0].previousOwner='cities';at(s,'metropolis').administration='rule';assert.equal(civicPowersProtectedExit(s,'cities','granary','metropolis'),false);at(s,'metropolis').administration=null;tick(s,1,{siteRates:{}});assert.equal(civicPowersProtectedExit(s,'cities','granary','metropolis'),false);restored(s);
});

test('selected UI controls carry complete pure typed quotes and exact native payment amounts',()=>{
 const s=fixture(),before=structuredClone(s),initial=civicPowersView(s,api,forecast(s));assert.deepEqual(s,before);const create=initial.selected.controls.find(c=>c.action==='civic-powers-charter'&&c.quote.ok);assert.equal(create.quote.cost,60);assert.equal(create.payload.siteId,'granary');const result=civicPowersAction(s,create.action,create.payload,api);assert.equal(result.ok,true,result.message);
 const id=result.charterId,science=institution(s,id,'science'),council=institution(s,id,'council');tick(s);const stateBefore=structuredClone(s),view=civicPowersView(s,api,forecast(s)),utility=view.selected.controls.find(c=>c.payload.id===council&&c.payload.priority==='utilities');assert.deepEqual(s,stateBefore);assert.equal(utility.quote.cost,48);assert.equal(utility.quote.partnerCost,72);assert.equal(utility.quote.sourceId,'granary');assert.equal(utility.quote.partnerId,'cities');assert.equal(utility.quote.partnerSourceId,null);assert.equal(utility.quote.nativeAction,'institution-sponsor');assert.deepEqual(utility.quote.nativePayload,{id:'civic_utilities',siteId:'granary',partnerId:'cities'});assert.equal(utility.quote.ok,true);assert.deepEqual(civicPowersActionQuote(s,utility.action,utility.payload,api),utility.quote);assert.ok(science);restored(s);
});

test('an ended daughter transit compact suspends charter delegation but keeps separately signed native joint rights',()=>{
 const s=fixture('commonwealth'),d=independent(s),id=open(s,{memberIds:[d.id]});const result=command(s,'joint',{id,family:'governance',kind:'watershed',targetId:'marsh'});const native=s.governance.agreements.find(a=>a.id===result.nativeId);native.project.progress=native.project.duration;native.asset={kind:'watershed',siteId:'marsh',lost:false};tick(s);
 const compact=s.governance.agreements.find(a=>a.kind==='daughter-compact');compact.status='terminated';tick(s);assert.equal(s.civicPowers.charters[0].status,'suspended');assert.equal(native.status,'active');assert.equal(civicPowersJointOperatingReason(s,s.civicPowers.joints[0]),'');assert.equal(d.status,'independent');restored(s);
});

test('unknown and prototype institution kinds cannot corrupt native reserves',()=>{
 const s=fixture(),id=open(s),before=structuredClone(s);for(const kind of ['__proto__','constructor','toString','imaginary']){assert.equal(civicPowersAction(s,'civic-powers-institution',{id,kind},api).ok,false);assert.deepEqual(s,before);}
});

test('one existing scoped treaty cannot promote a different site without its own inspected contract',()=>{
 const s=fixture(),a=s.governance.agreements.find(a=>a.kind==='access');a.siteIds=['metropolis'];const relation=s.campaign.factions.cities.relation;
 const r=civicPowersRequestAccess(s,'cities',{...api,siteId:'granary'});assert.equal(r.status,'provisional');assert.equal(r.broad,false);assert.deepEqual(r.siteIds,['granary']);assert.ok(civicPowersAccessExtensionReason(s,'cities','granary'));assert.deepEqual(a.siteIds,['metropolis']);assert.equal(s.campaign.factions.cities.relation,relation);
 const old=civicPowersRequestAccess(s,'cities',{...api,siteId:'metropolis'});assert.equal(old.status,'existing');assert.deepEqual(old.siteIds,['metropolis']);restored(s);
 const view=civicPowersView(s,{...api,governanceAccessExtensionQuote:(_s,p)=>({ok:false,reason:'Exact local proof required.',cost:100,sourceId:p.sourceId})});const extension=view.selected.controls.find(c=>c.action==='agreement-extend');assert.deepEqual(extension.payload,{id:a.id,siteId:'granary',sourceId:'granary'});assert.equal(extension.quote.cost,100);assert.equal(extension.quote.ok,false);assert.deepEqual(a.siteIds,['metropolis']);
});


test('continuing shared operating rights stay exact-site and distinguish provisional local works from full joint infrastructure',()=>{
 for(const family of ['institution','governance']){
  const s=fixture(),id=open(s);institution(s,id,'science');tick(s);
  const result=command(s,'joint',{id,family,kind:family==='institution'?'civic_utilities':'watershed'}),r=s.civicPowers.joints[0];
  const n=family==='institution'?s.institutions.projects.find(p=>p.id===result.nativeId):s.governance.agreements.find(a=>a.id===result.nativeId);
  n.status='active';if(family==='governance'){n.project.progress=n.project.duration;n.asset={kind:'watershed',siteId:'granary',lost:false};}else n.progress=120;
  assert.equal(civicPowersJointOperatingReason(s,r),'');
  s.governance.agreements.find(a=>a.kind==='access').siteIds=['metropolis'];
  assert.ok(civicPowersJointOperatingReason(s,r),'an agreement at another place grants no operating right here');
  assert.equal(civicPowersRequestAccess(s,'cities',{...api,siteId:'granary'}).status,'provisional');
  assert.equal(!!civicPowersJointOperatingReason(s,r),family==='governance','only institutional local works can continue on exact provisional permission');
  assert.equal(n.status,'active');assert.equal(r.status,'continuing');assert.deepEqual(r.shares.map(x=>x.paid),family==='institution'?[48,72]:[150,100]);restored(s);
 }
});

test('dormant institute anatomy stops both new delegation and continuing escort powers',async()=>{
 const {distributedBodySleepCandidate}=await import('../src/distributed-body.js');
 const s=fixture(),id=open(s),science=institution(s,id,'science'),transport=institution(s,id,'transport');tick(s);
 const frozen=JSON.stringify(s),quiet=distributedBodySleepCandidate(s,{siteId:'granary',organId:'senses'});
 assert.match(civicPowersAccessReason(quiet,{siteId:'granary',actorId:'cities',purpose:'inspection',escortInstitutionId:science},api),/awake listening/);
 assert.match(civicPowersActionQuote(quiet,'civic-powers-priority',{id:science,priority:'safeguard'},api).message,/awake listening/);
 const disconnected=distributedBodySleepCandidate(s,{siteId:'granary',organId:'conduit'});
 assert.match(civicPowersAccessReason(disconnected,{siteId:'granary',actorId:'cities',purpose:'inspection',escortInstitutionId:transport},api),/awake local conduit/);
 assert.match(civicPowersActionQuote(disconnected,'civic-powers-priority',{id:transport,priority:'corridor'},api).message,/awake local conduit/);
 assert.equal(JSON.stringify(s),frozen,'candidate inspection cannot mutate paid institutions, census or charter');
 assert.equal(civicPowersAccessReason(s,{siteId:'granary',actorId:'cities',purpose:'inspection',escortInstitutionId:science},api),'');
 restored(s);
});

test('closed threshold blocks actual joint service starts but preserves owner upkeep and exits',()=>{
 const s=fixture(),id=open(s);institution(s,id,'science');tick(s);
 command(s,'zone',{id,zoneId:'threshold',mode:'closed'});
 assert.match(civicPowersActionQuote(s,'civic-powers-joint',{id,family:'institution',kind:'civic_utilities'},api).reason,/closed/);
 assert.equal(civicPowersAccessReason(s,{siteId:'granary',actorId:'player',purpose:'maintenance'},api),'');
 assert.equal(civicPowersAccessReason(s,{siteId:'granary',actorId:'cities',purpose:'exit'},api),'');
 assert.equal(civicPowersDecisionReason(s,'supply-purpose',{siteId:'granary',purpose:'repair'},api),'');
 command(s,'zone',{id,zoneId:'threshold',mode:'public'});
 assert.equal(civicPowersActionQuote(s,'civic-powers-joint',{id,family:'institution',kind:'civic_utilities'},api).ok,true);
 restored(s);
});

function emergencyFixture(){
 const s=fixture('commonwealth'),d=independent(s),charterId=open(s,{memberIds:[d.id]}),id=institution(s,charterId,'daughters');tick(s);command(s,'priority',{id,priority:'watershed',memberId:d.id});at(s,'hollow').health=.85;
 return {s,d,id,charterId,p:{id,memberId:d.id,priority:'shared-grid'}};
}
test('paid emergency session commissions exactly one native project beyond the ordinary assembly limit',()=>{
 const {s,d,id,p}=emergencyFixture(),source=at(s,'hollow'),partner=at(s,'marsh'),a=source.biomass,b=partner.biomass,spent=s.stats.spent,treaties=structuredClone(s.governance.agreements.filter(x=>x.kind!=='joint-project'));
 assert.match(civicPowersActionQuote(s,'civic-powers-priority',p,api).reason,/capacity/);
 const before=structuredClone(s),q=civicPowersActionQuote(s,'civic-powers-emergency-open',p,api);assert.equal(q.ok,true,q.reason);assert.equal(q.cost,20);assert.equal(q.duration,120);assert.equal(q.projectCost,200);assert.equal(q.projectPartnerCost,120);assert.deepEqual(s,before);
 const {emergencyId}=command(s,'emergency-open',p);near(source.biomass,a-20);near(partner.biomass,b);assert.equal(s.stats.spent,spent+20);const r=s.civicPowers.emergencies[0];assert.equal(r.id,emergencyId);restored(s);
 const wrong=structuredClone(s);assert.equal(civicPowersAction(s,'civic-powers-priority',{...p,priority:'watershed',emergencyId},api).ok,false);assert.deepEqual(s,wrong);
 command(s,'priority',{...p,emergencyId});near(source.biomass,a-220);near(partner.biomass,b-120);assert.equal(r.status,'used');assert.equal(s.civicPowers.institutions.find(i=>i.id===id).used,1);assert.equal(s.civicPowers.decisions.length,2);assert.equal(s.governance.agreements.at(-1).project.progress,0);assert.equal(s.governance.agreements.at(-1).project.duration,180);assert.deepEqual(s.governance.agreements.filter(x=>x.kind!=='joint-project'),treaties);assert.equal(d.status,'independent');
 const after=structuredClone(s);assert.equal(civicPowersAction(s,'civic-powers-priority',{...p,emergencyId},api).ok,false);assert.deepEqual(s,after);restored(s);
});
test('emergency authority expires, can be withdrawn, and loses consent without refunds or project cancellation',()=>{
 for(const mode of ['expiry','withdraw','compact','veto','recovery','charter']){
  const {s,d,p,charterId}=emergencyFixture(),{emergencyId}=command(s,'emergency-open',p),r=s.civicPowers.emergencies[0],projects=structuredClone(s.governance.agreements.filter(a=>a.kind==='joint-project')),a=at(s,'hollow').biomass,b=at(s,'marsh').biomass;
  if(mode==='expiry')s.elapsed=r.expiresAt;
  if(mode==='withdraw')command(s,'emergency-revoke',{id:emergencyId});
  if(mode==='compact')s.governance.agreements.find(a=>a.kind==='daughter-compact').status='terminated';
  if(mode==='veto')d.mandate='cultivate';
  if(mode==='recovery')at(s,'hollow').health=1;
  if(mode==='charter')command(s,'withdraw',{id:charterId});
  const before=structuredClone(s);assert.equal(civicPowersAction(s,'civic-powers-priority',{...p,emergencyId},api).ok,false,mode);assert.deepEqual(s,before);near(at(s,'hollow').biomass,a);near(at(s,'marsh').biomass,b);assert.deepEqual(s.governance.agreements.filter(a=>a.kind==='joint-project'),projects);
  tick(s);assert.equal(r.status,mode==='expiry'?'expired':'revoked');restored(s);
 }
});
test('emergency preflight needs actual damage, one paid session, all native funds and the paying owner assent',()=>{
 const {s,d,p}=emergencyFixture();at(s,'hollow').health=1;assert.match(civicPowersActionQuote(s,'civic-powers-emergency-open',p,api).reason,/damaged/);at(s,'hollow').health=.85;
 for(const mutate of [s=>at(s,'hollow').biomass=299,s=>at(s,'marsh').biomass=199,s=>s.campaign.daughters[0].mandate='cultivate']){
  const copy=structuredClone(s);mutate(copy);const before=structuredClone(copy);assert.equal(civicPowersAction(copy,'civic-powers-emergency-open',p,api).ok,false);assert.deepEqual(copy,before);
 }
 const {emergencyId}=command(s,'emergency-open',p),before=structuredClone(s);assert.equal(civicPowersAction(s,'civic-powers-emergency-open',p,api).ok,false);assert.deepEqual(s,before);
 const failed=civicPowersAction(s,'civic-powers-priority',{...p,emergencyId},{...api,command:()=>({ok:false,message:'Native owner refused'})});assert.equal(failed.ok,false);assert.deepEqual(s,before);assert.equal(s.civicPowers.emergencies[0].status,'active');restored(s);
});
test('emergency save is exact, older civic history migrates without retrospective powers, and UI explains the actual bargain',async()=>{
 const {civicPowersPanel}=await import('../src/civic-powers-ui.js'),{s,p}=emergencyFixture(),before=structuredClone(s),view=civicPowersView(s,api,forecast(s)),html=civicPowersPanel(s,{civicPowers:view});assert.deepEqual(s,before);assert.match(html,/Emergency assembly sessions/);assert.match(html,/120 seconds/);assert.match(html,/Meeting fee above only/);assert.match(html,/200 kg/);assert.match(html,/120 kg/);assert.match(html,/fee stays spent/);assert.match(html,/Aster/);
 command(s,'emergency-open',p);restored(s);
 for(const mutate of [m=>m.emergencies[0].paid=0,m=>m.emergencies[0].expiresAt++,m=>m.emergencies[0].budget=500,m=>m.emergencies[0].memberId='player',m=>m.emergencies[0].priority='protect',m=>m.emergencies[0].votes[1]={actorId:'daughter-1',choice:'no',reason:'Owner refused'},m=>m.emergencies[0].decisionId='invented',m=>m.emergencies[0].cycleStartedAt=-1,m=>delete m.emergencies]){const raw=structuredClone(s.civicPowers);mutate(raw);assert.throws(()=>restoreCivicPowers(raw,s));}
 const legacy=structuredClone(before.civicPowers);legacy.version=1;delete legacy.emergencies;for(const d of legacy.decisions)delete d.emergencyId;const migrated=restoreCivicPowers(legacy,s);assert.equal(migrated.version,2);assert.deepEqual(migrated.emergencies,[]);assert.deepEqual(migrated.decisions.map(d=>d.emergencyId),[null]);assert.deepEqual(migrated.joints,legacy.joints);
});

test('a real majority cannot override the emergency project’s paying member before or after its vote',()=>{
 const s=fixture('commonwealth'),d=independent(s),other={...structuredClone(d),id:'daughter-2',name:'Birch',siteId:'quarry',holdings:['quarry']};s.campaign.daughters.push(other);Object.assign(at(s,'quarry'),{owned:true,discovered:true,health:1,biomass:3000,reserve:80});createDaughterCompact(s,other);
 const charterId=open(s,{memberIds:[d.id,other.id]}),id=institution(s,charterId,'daughters');tick(s);command(s,'priority',{id,priority:'watershed',memberId:other.id});at(s,'hollow').health=.85;
 const p={id,priority:'shared-grid',memberId:d.id};d.mandate='cultivate';const q=civicPowersActionQuote(s,'civic-powers-emergency-open',p,api);assert.equal(q.votes.filter(v=>v.choice==='yes').length,2);assert.equal(q.votes.length,3);assert.match(q.reason,/paying partner withholds/);
 d.mandate='expand';const {emergencyId}=command(s,'emergency-open',p);d.mandate='cultivate';const before=structuredClone(s),refusal=civicPowersAction(s,'civic-powers-priority',{...p,emergencyId},api);assert.equal(refusal.ok,false);assert.match(refusal.message,/paying partner withholds/);assert.deepEqual(s,before);tick(s);assert.equal(s.civicPowers.emergencies[0].status,'revoked');restored(s);
});
