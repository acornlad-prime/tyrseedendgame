// Prepared v0.25 bodies, not earned campaign or pacing evidence. No fake jobs,
// decisions, cohorts, path receipts or outcome receipts are installed: those are
// produced only by ordinary native actions and supplied simulation work.
import assert from 'node:assert/strict';
import {createGame,getView,restoreGame} from '../../src/engine.js';
import {EARTH_LEGACY_CENSUS_PROFILE} from '../../src/earth-setting.js';
import {restoreMicrobialOrigin} from '../../src/microbial-origin.js';
import {prepareScopedCivicAccess} from '../../tests/helpers/prepared-scoped-access.js';
import {anatomy,site,run} from '../../tests/helpers/mobility-fixture.js';
import {hungerCommand,nativeHungerSnapshot,expectedHungerOutcome} from './hunger-browser-fixtures.mjs';

const metric=(s,id)=>getView(s,{includePlanning:false}).lifeAccount.groups.flatMap(g=>g.metrics).find(m=>m.id===id)?.value;
function until(s,predicate,label,limit=300){
  s.paused=false;s.speed=1;
  for(let n=0;n<limit*2&&!predicate(s)&&!s.ending;n++){s.paused=false;run(s,.5);}
  assert(predicate(s),`${label}: ${JSON.stringify({event:s.event?.id,pending:s.lifeStory.pending,jobs:s.hungerIncorporation.jobs})}`);
  return nativeHungerSnapshot(s);
}
const scenario=(state,action,payload)=>({state:nativeHungerSnapshot(state),action,payload});
export function prepareNativeBrowserFixtures(base){
  // A staged civic host with its original population/owner and explicitly
  // unearned historical access scoped only to this exact host.
  // Initial reserves/anatomy are prepared; the joint institution is paid below.
  // Freeze this old prepared body's authored demographic scale; fresh-profile
  // human cooperation is exercised separately by its native v0.30 fixtures.
  const civic=createGame('marsh',{earthCensusProfile:EARTH_LEGACY_CENSUS_PROFILE}),home=site(civic,'metropolis');
  civic.microbialOrigin=restoreMicrobialOrigin(undefined,civic,true);
  Object.assign(civic.campaign,{act:4,path:'partnership'});civic.campaign.city.status='aided';
  civic.actors.directorate.defeated=true;civic.flags={encounter:true,echo:true,pactOffered:true};
  civic.discoveries=[...base.mode.state.discoveries];
  Object.assign(home,{owned:true,discovered:true,health:1,biomass:20000,reserve:180,administration:'negotiated'});
  anatomy(civic,home.id,{heart:1,cortex:2,solar:2,feeder:1,nursery:1,conduit:2});
  civic.selectedSite=home.id;prepareScopedCivicAccess(civic,home.owner,[home.id]);
  Object.assign(civic.campaign.factions[home.owner],{relation:80,biomass:10000});
  hungerCommand(civic,'institution-pledge',{id:'civic_utilities',siteId:home.id});
  hungerCommand(civic,'institution-sponsor',{id:'civic_utilities',siteId:home.id});
  // Completion alone has no maintenance receipt. Earn a supplied operating tick
  // before asking the independently funded institution to host enrollment.
  until(civic,s=>s.institutions.projects.some(p=>p.siteId===home.id&&p.kind==='civic_utilities'&&p.joint&&p.status==='active'&&p.arrears===0&&p.paid?.institution>0&&p.upkeepPaid>0&&p.uptime>0),'Paid and maintained joint civic institution');
  const institution=civic.institutions.projects.find(p=>p.siteId===home.id&&p.joint&&p.status==='active');
  assert(institution,'Actual paid institution must be present');
  assert(institution.paid.institution>0&&institution.upkeepPaid>0&&institution.uptime>0&&institution.arrears===0,'Petition requires accrued native maintenance, not only the completion tick');
  const petition=scenario(civic,'life-incorporation-petition',{siteId:home.id,institutionId:institution.id,count:10});
  const ready=expectedHungerOutcome(petition);
  until(ready,s=>s.hungerIncorporation.decisions.length===1,'Bounded public decision');
  const decision=ready.hungerIncorporation.decisions[0];
  const incorporation=scenario(ready,'life-incorporation-incorporate',{siteId:home.id,decisionId:decision.id,count:10});
  const supported=expectedHungerOutcome(incorporation);
  until(supported,s=>s.hungerIncorporation.batches.some(b=>b.siteId===home.id&&b.status==='supported'),'Living group');
  const cohort=supported.hungerIncorporation.batches[0];
  assert.equal(cohort.count,10);
  assert.equal(supported.sites.reduce((n,t)=>n+t.population,0),ready.sites.reduce((n,t)=>n+t.population,0),'Living support creates no extra residents');
  assert.equal(metric(supported,'converted-current'),10);

  // Direct rule, residents and reserve are prepared. The conversion policy was
  // genuinely paid in the base fixture; finite feeding work is paid below.
  const feeding=structuredClone(base.swarm.state),place=site(feeding,'coast');
  Object.assign(place,{population:1000,industry:20,administration:'rule',reserve:180});
  const quote=getView(feeding,{includePlanning:false}).hungerIncorporation.sites.find(s=>s.id===place.id).feedQuote;
  assert(quote.count>0&&quote.cost>0&&!quote.reason);assert.equal(quote.count,100);
  const feed=scenario(feeding,'life-incorporation-feed',{siteId:place.id,count:quote.count,confirm:true});
  const fed=expectedHungerOutcome(feed);
  assert.equal(site(fed,place.id).population,place.population,'Commitment is not an early death');
  assert.equal(fed.hungerIncorporation.jobs.at(-1).yielded,0,'Commitment gives no early food');
  until(fed,s=>s.hungerIncorporation.jobs.at(-1)?.status==='complete','Paid finite feeding');
  assert.equal(site(fed,place.id).population,place.population-quote.count);
  assert.equal(fed.hungerIncorporation.jobs.at(-1).yielded,quote.yield);
  assert.equal(metric(fed,'consumed'),quote.count);assert.equal(metric(fed,'recovered-food'),quote.yield);

  // Open a native promise through its actual gateway. The browser funds it.
  const paths=structuredClone(base.mode.state);
  const current=getView(paths,{includePlanning:false}).hungerPaths.current;
  hungerCommand(paths,'life-path-open',{pairId:current.id,siteId:current.siteId});
  const path=paths.hungerPaths.journeys.at(-1);
  const offer=getView(paths,{includePlanning:false}).hungerPaths.journeys.find(j=>j.id===path.id).choices.find(c=>c.id==='protect');
  assert(offer&&!offer.reason&&offer.cost>0);
  const localPath=scenario(paths,'life-path-choose',{id:path.id,choice:offer.id,maxCost:offer.cost});
  const result={nativePetition:petition,nativeIncorporation:incorporation,nativeSupported:{state:nativeHungerSnapshot(supported)},nativeFeeding:feed,nativeFed:{state:nativeHungerSnapshot(fed)},nativePath:localPath};
  verifyNativeBrowserFixtures(result);return result;
}
export function verifyNativeBrowserFixtures(fixtures){
  for(const [id,f]of Object.entries(fixtures)){
    assert.deepEqual(restoreGame(structuredClone(f.state)),f.state,`${id}: strict prepared native save`);
    if(!f.action)continue;
    const after=expectedHungerOutcome(f),place=f.payload.siteId||f.state.selectedSite;
    assert(site(f.state,place).biomass>site(after,place).biomass,`${id}: a real local debit`);
    assert.equal(after.elapsed,f.state.elapsed,'Paused action changes no simulation time');
    if(id==='nativePath')assert(after.hungerPaths.journeys.at(-1).receipt,'Path points to a native paid receipt');
    else assert(after.hungerIncorporation.jobs.some(j=>j.status==='building'),'A real supplied job is queued');
  }
  return {passed:true,preparedFixtures:true,browserChecksRun:false,campaignAcceptance:false,
    scenarios:['paid civic institution and petition','bounded paid incorporation','supported living census','paid finite feeding','completed receipt-based account','paid current-place path']};
}
