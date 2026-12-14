import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, getView } from '../src/engine.js';
import { createLifeBody, lifeBodyAction, lifeBodyTick, lifeBodyView, lifeBodyEffects, lifeBodyWork, lifeBodyWorkReason, lifeBodyQuote, restoreLifeBody, BODY_TENDENCIES, BODY_SPECIALIZATIONS } from '../src/life-body.js';
import { lifeBodyPanel } from '../src/life-body-ui.js';

const clone = value => structuredClone(value);
const at = (s, id = 'hollow') => s.sites.find(x => x.id === id);
const api = { attention: () => 50, usedAttention: () => 0, forecast: s => ({siteRates:Object.fromEntries(s.sites.filter(x=>x.owned).map(x=>[x.id,{maintenanceFactor:1}]))}) };
function life(origin = 'hollow') { const s = createGame(origin); s.lifeBody = createLifeBody(s); s.event = null; at(s, origin).biomass = 5000; s.discoveries = ['rooting','defense','symbiosis','mobility']; return s; }
function install(s, counts, id = s.selectedSite) { const site = at(s,id); for (const [id,n] of Object.entries(counts)) { site.organs[id] = n; site.organCosts[id] = Array(n).fill(100); } }
function ready(s, specialization, id = s.selectedSite) { const d = BODY_SPECIALIZATIONS.find(d=>d.id===specialization); for (const need of d.needs) install(s,{[need.ids.find(id=>id!=='core')||'heart']:need.amount},id); if(d.peer){const target=at(s,at(s,id).neighbors[0]);target.owned=true;target.discovered=true;target.organs.heart=1;} if(d.residents)at(s,id).population=10000; }
function tick(s, amount=1, rate=1) { s.elapsed+=amount; lifeBodyTick(s,{lifeBodyRates:Object.fromEntries(lifeBodyWork(s).map(j=>[j.id,{rate,reason:rate<1?'Local energy limited':''}]))},amount,api); }
function start(s,id,siteId=s.selectedSite){const result=lifeBodyAction(s,'life-body-start',{id,siteId},api);assert.equal(result.ok,true,result.message);return s.lifeBody.jobs.at(-1);}
function complete(s,id,siteId=s.selectedSite){ready(s,id,siteId);const j=start(s,id,siteId);tick(s,j.duration);return s.lifeBody.layouts.find(x=>x.id===j.id);}
function native(s){return restoreLifeBody(clone(s.lifeBody),s);}

test('four mixed body tendencies each have two substantial paid specializations',()=>{
  assert.equal(BODY_TENDENCIES.length,4);assert.equal(BODY_SPECIALIZATIONS.length,8);
  for(const t of BODY_TENDENCIES)assert.equal(BODY_SPECIALIZATIONS.filter(d=>d.tendency===t.id).length,2);
  for(const d of BODY_SPECIALIZATIONS){assert.ok(d.needs.length>=2);assert.ok(d.cost>0&&d.duration>0);assert.ok(d.maneuver.cost>0&&d.maneuver.duration>0);assert.ok(Object.keys(d.effects).length>=3);}
});
test('all eight specializations are executable paid work, with separate maneuvers and native restoration',()=>{
  for(const d of BODY_SPECIALIZATIONS){const s=life();ready(s,d.id);const original=clone(at(s).organs),before=at(s).biomass,j=start(s,d.id);
    assert.equal(at(s).biomass,before-j.cost);assert.equal(s.lifeBody.layouts.length,0);assert.deepEqual(lifeBodyEffects(s,'hollow'),{supply:0,maintenance:j.residentCost||j.dependencyCost?1:0,gatherMultiplier:1,regeneration:0,defense:0,transport:0,projectMultiplier:1,relocationMultiplier:1});
    tick(s,j.duration);const r=s.lifeBody.layouts[0];assert.equal(r.specializationId,d.id);assert.deepEqual(at(s).organs,original);assert.equal(lifeBodyWork(s).length,0);assert.deepEqual(native(s),s.lifeBody);
    if(d.maneuver.repair)at(s).health=.7;
    const material=at(s).biomass,effects=lifeBodyEffects(s,'hollow');assert.equal(lifeBodyAction(s,'life-body-maneuver',{id:r.id},api).ok,true);
    assert.equal(at(s).biomass,material-d.maneuver.cost);assert.notDeepEqual(lifeBodyEffects(s,'hollow'),effects);assert.deepEqual(native(s),s.lifeBody);
    const replay=clone(s);assert.equal(lifeBodyAction(s,'life-body-maneuver',{id:r.id},api).ok,false);assert.deepEqual(s,replay);
    tick(s,d.maneuver.duration);assert.deepEqual(lifeBodyEffects(s,'hollow'),effects);
  }
});
test('zero allocation does not build and fractional allocation makes fractional progress',()=>{
  const s=life();ready(s,'sun-fan');const j=start(s,'sun-fan');tick(s,20,0);assert.equal(j.progress,0);tick(s,10,.5);assert.equal(j.progress,5);assert.equal(s.lifeBody.layouts.length,0);assert.deepEqual(native(s),s.lifeBody);
});
test('cancel returns only the exact unspent cost to its original reserve and cannot replay',()=>{
  const s=life();ready(s,'sun-fan');const before=at(s).biomass,j=start(s,'sun-fan');tick(s,j.duration/4);
  assert.equal(lifeBodyAction(s,'life-body-cancel',{id:j.id},api).ok,true);assert.equal(at(s).biomass,before-j.cost/4);assert.equal(s.stats.recovered,j.cost*.75);assert.equal(s.stats.lost,j.cost*.25);
  const old=clone(s);assert.equal(lifeBodyAction(s,'life-body-cancel',{id:j.id},api).ok,false);assert.deepEqual(s,old);assert.deepEqual(native(s),s.lifeBody);
});
test('tendencies combine through installed anatomy; replacement retires only the same tendency',()=>{
  const s=life();const fan=complete(s,'sun-fan'),fort=complete(s,'fortress-ring');assert.equal(s.lifeBody.layouts.length,2);
  let effects=lifeBodyEffects(s,'hollow');assert.equal(effects.supply,4);assert.equal(effects.defense,7);assert.ok(effects.gatherMultiplier<1);
  ready(s,'deep-roots');const j=start(s,'deep-roots');assert.equal(j.replacedId,fan.id);assert.equal(s.lifeBody.layouts.length,2);assert.equal(lifeBodyEffects(s,'hollow').supply,0,'old benefit goes dormant during actual restructuring');
  tick(s,j.duration);assert.equal(s.lifeBody.layouts.length,2);assert.ok(s.lifeBody.layouts.some(r=>r.id===fort.id));assert.equal(lifeBodyEffects(s,'hollow').regeneration,.35);assert.ok(!s.lifeBody.layouts.some(r=>r.id===fan.id));assert.ok(s.stats.lost>=fan.cost);assert.deepEqual(native(s),s.lifeBody);
});
test('paid dismantling leaves organs, residents, civic industry and other tendencies intact',()=>{
  const s=life();const fan=complete(s,'sun-fan'),old=clone(at(s).organs),before=at(s).biomass;
  assert.equal(lifeBodyAction(s,'life-body-remove',{id:'sun-fan'},api).ok,true);const j=s.lifeBody.jobs.at(-1);assert.equal(at(s).biomass,before-j.cost);tick(s,j.duration);
  assert.equal(s.lifeBody.layouts.length,0);assert.deepEqual(at(s).organs,old);assert.ok(s.stats.lost>=fan.cost);assert.deepEqual(native(s),s.lifeBody);
});
test('missing actual anatomy suspends benefits but keeps paid arrangement upkeep and requires rebuilding',()=>{
  const s=life();complete(s,'sun-fan');at(s).organs.collector=1;let e=lifeBodyEffects(s,'hollow');assert.equal(e.supply,0);assert.equal(e.maintenance,1);
  s.projects.push({kind:'build',target:'collector',siteId:'hollow'});s.mobility.cargo.push({organId:'collector',capital:28});assert.equal(lifeBodyEffects(s,'hollow').supply,0);
  install(s,{collector:2});assert.equal(lifeBodyEffects(s,'hollow').supply,4);
});
test('reciprocal mesh depends on a healthy reachable heart and actual daughter transit consent',()=>{
  const s=life();complete(s,'exchange-mesh');assert.equal(lifeBodyEffects(s,'hollow').transport,3);at(s,'marsh').health=.2;assert.equal(lifeBodyEffects(s,'hollow').transport,0);at(s,'marsh').health=1;
  s.campaign.daughters.push({id:'daughter-1',name:'Iris',siteId:'marsh',holdings:['marsh'],status:'independent'});assert.equal(lifeBodyEffects(s,'hollow').transport,0);
  s.governance.agreements.push({id:'agreement-1',kind:'daughter-compact',status:'active',participants:['player','daughter-1'],siteIds:['marsh'],rights:{transit:true}});assert.equal(lifeBodyEffects(s,'hollow').transport,3);
  at(s,'marsh').neighbors=[];assert.equal(lifeBodyEffects(s,'hollow').transport,0);
});
test('resident and dependency protection increases paid price, duration and energy without moving people',()=>{
  const s=life();ready(s,'sun-fan');const bare=lifeBodyQuote(s,'sun-fan','hollow');at(s).population=100000;at(s).industry=15;s.settlements.programs.push({id:'homes',siteId:'hollow',status:'active'});
  const q=lifeBodyQuote(s,'sun-fan','hollow');assert.ok(q.cost>bare.cost&&q.duration>bare.duration&&q.energy>bare.energy);assert.equal(q.dependencyCost,12);assert.equal(q.population,100000);
  const j=start(s,'sun-fan');assert.equal(lifeBodyEffects(s,'hollow').maintenance,1,'paid temporary service bypass still needs real energy');tick(s,j.duration);assert.equal(at(s).population,100000);assert.equal(at(s).industry,15);assert.deepEqual(native(s),s.lifeBody);
});
function civic(s){const site=at(s);site.owner='cities';site.population=10000;s.campaign.factions.cities.treaty=true;
  s.governance.agreements.push({id:'access',kind:'access',status:'active',participants:['player','cities'],siteIds:['hollow'],rights:{access:true}});
  s.governance.agreements.push({id:'permit',kind:'land-permission',status:'active',participants:['player','cities'],siteIds:['hollow'],rights:{purpose:'infrastructure'}});}
test('civic consent is named, survives nominal expiry, suspends on withdrawal and can renew without repaying capital',()=>{
  const s=life();ready(s,'sun-fan');civic(s);const j=start(s,'sun-fan');s.governance.agreements[1].status='completed';assert.equal(lifeBodyWorkReason(s,j,api),'');tick(s,j.duration);assert.equal(lifeBodyEffects(s,'hollow').supply,4);
  s.governance.agreements[1].status='terminated';assert.equal(lifeBodyEffects(s,'hollow').supply,0);
  s.governance.agreements.push({...clone(s.governance.agreements[1]),id:'renewed',status:'active'});const before=at(s).biomass;
  assert.equal(lifeBodyAction(s,'life-body-renew',{id:j.id},api).ok,true);assert.equal(lifeBodyEffects(s,'hollow').supply,4);assert.equal(at(s).biomass,before);assert.deepEqual(native(s),s.lifeBody);
});
test('foreign, daughter, absent civic consent, low attention and insufficient funds block atomically',()=>{
  const changes=[s=>at(s).owned=false,s=>at(s).owner='sibling',s=>s.campaign.daughters.push({id:'daughter-1',name:'Iris',holdings:['hollow'],status:'independent'}),s=>{at(s).owner='cities';},s=>at(s).biomass=0,s=>s.event={id:'moment'},s=>s.ending={kind:'extinction'}];
  for(const change of changes){const s=life();ready(s,'sun-fan');change(s);const old=clone(s);assert.equal(lifeBodyAction(s,'life-body-start',{id:'sun-fan'},api).ok,false);assert.deepEqual(s,old);}
  const s=life();ready(s,'sun-fan');const old=clone(s);assert.equal(lifeBodyAction(s,'life-body-start',{id:'sun-fan'},{attention:()=>1,usedAttention:()=>1}).ok,false);assert.deepEqual(s,old);
});
test('two sites restructure independently and cannot double-book one body',()=>{
  const s=life();at(s,'marsh').owned=true;at(s,'marsh').discovered=true;at(s,'marsh').biomass=1000;ready(s,'sun-fan');ready(s,'sun-fan','marsh');const j=start(s,'sun-fan'),k=start(s,'sun-fan','marsh');assert.notEqual(j.id,k.id);
  const old=clone(s);assert.equal(lifeBodyAction(s,'life-body-start',{id:'sun-fan'},api).ok,false);assert.deepEqual(s,old);tick(s,100);assert.equal(s.lifeBody.layouts.length,2);assert.deepEqual(native(s),s.lifeBody);
});
test('lost bodies lose their paid arrangements and work exactly once, leaving durable located scars',()=>{
  const s=life();complete(s,'sun-fan');ready(s,'fortress-ring');const j=start(s,'fortress-ring');at(s).owned=false;at(s).ruined=true;tick(s);assert.equal(j.status,'lost');assert.equal(s.lifeBody.layouts.length,0);assert.equal(s.lifeBody.scars.filter(x=>x.kind==='lost-branch').length,1);
  const lost=s.stats.lost;tick(s,100);assert.equal(s.stats.lost,lost);at(s).owned=true;at(s).ruined=false;at(s).health=1;tick(s);assert.ok(s.lifeBody.scars.some(x=>x.kind==='lost-branch'));assert.deepEqual(native(s),s.lifeBody);
});
test('origin and named first landmarks persist when the primary body moves or is lost',()=>{
  const s=life('marsh');assert.equal(s.lifeBody.originId,'marsh');assert.equal(s.lifeBody.landmarks[0].name,'Glasswater marsh');at(s,'city').owned=true;at(s,'city').discovered=true;tick(s);at(s,'marsh').owned=false;at(s,'hollow').owned=true;at(s,'hollow').core=true;s.selectedSite='hollow';tick(s);
  const b=lifeBodyView(s);assert.equal(b.landmarks[0].siteId,'marsh');assert.equal(b.landmarks[0].surviving,false);assert.ok(b.landmarks.some(x=>x.siteId==='city'));assert.deepEqual(native(s),s.lifeBody);
});
test('local, planetary and stellar maps use actual visible organs, cities, routes and fleet positions',()=>{
  const s=life();install(s,{collector:2,feeder:1});at(s,'city').owned=true;at(s,'city').discovered=true;at(s,'marsh').discovered=true;
  let b=lifeBodyView(s);assert.ok(b.nodes.some(n=>n.organId==='collector'&&n.count===2));assert.ok(!b.nodes.some(n=>n.siteId==='metropolis'));assert.equal(lifeBodyAction(s,'life-body-scale',{id:'planetary'}).ok,false);
  s.campaign.act=3;assert.equal(lifeBodyAction(s,'life-body-scale',{id:'planetary'}).ok,true);b=lifeBodyView(s);assert.ok(b.nodes.some(n=>n.siteId==='city'&&n.population===18000));assert.ok(b.nodes.some(n=>n.origin));
  s.campaign.act=5;const target=at(s,'lunar_refuge');target.discovered=true;const vessel=s.fleet.vessels[0];Object.assign(vessel.body,{built:true,siteId:'orbital',location:'orbital',biomass:99,voyage:{from:'orbital',to:'lunar_refuge',progress:50,duration:100}});lifeBodyAction(s,'life-body-scale',{id:'stellar'});b=lifeBodyView(s);assert.ok(b.nodes.some(n=>n.kind==='earth'));assert.ok(b.nodes.some(n=>n.vesselId===vessel.id&&n.progress===.5));assert.ok(b.links.some(l=>l.kind==='voyage'));
});
test('selected detail traces real local support, owned reserves and dependency controls',()=>{
  const s=life();ready(s,'sun-fan');const f=getView(s);lifeBodyAction(s,'life-body-inspect',{id:'organ:hollow:collector'});const b=lifeBodyView(s,api,f);
  assert.equal(b.detail.organId,'collector');assert.ok(b.detail.dependencies.some(d=>d.id==='energy'));assert.ok(b.detail.dependencies.some(d=>d.id==='space'));assert.ok(b.detail.dependencies.some(d=>d.id==='authority'));assert.equal(b.detail.biomass,at(s).biomass);
  let delegated;const old=clone(s);assert.equal(lifeBodyAction(s,'life-body-grow',{id:'heart',siteId:'hollow'},{command:(state,action,p)=>{delegated={action,p};return {ok:true};}}).ok,true);assert.deepEqual(delegated,{action:'build',p:{id:'heart',siteId:'hollow'}});assert.deepEqual(s,old,'growth adapter cannot fabricate tissue');
});
test('all pure views escape malicious names and preserve hidden geography and immutable state',()=>{
  const s=life();ready(s,'sun-fan');at(s).name='<img src=x onerror=alert(1)>';const before=clone(s),b=lifeBodyView(s,api,getView(s)),html=lifeBodyPanel(s,{lifeBody:b});assert.deepEqual(s,before);
  assert.match(html,/&lt;img/);assert.doesNotMatch(html,/<img/);assert.match(html,/data-life-payload/);assert.match(html,/role="button" tabindex="0"/);assert.doesNotMatch(html,/Planetary anatomy/);assert.doesNotMatch(html,/The City of Leth/);assert.equal(lifeBodyPanel(s,{}),'');
});
test('legacy restoration changes no economy, organs, population, rights, history or coordinates',()=>{
  const s=life('quarry');install(s,{collector:3,heart:1});s.elapsed=500;const old=clone(s);const migrated=restoreLifeBody(undefined,s,true);assert.equal(migrated.originId,'quarry');assert.equal(migrated.layouts.length,0);assert.equal(migrated.jobs.length,0);assert.deepEqual(s,old);assert.throws(()=>restoreLifeBody(undefined,s));
});
test('strict native schema rejects forged capital, duplicate slots, wrong origins and unearned maneuvers',()=>{
  const s=life();complete(s,'sun-fan');const mutations=[r=>delete r.version,r=>r.extra=true,r=>r.originId='marsh',r=>r.layouts[0].cost=0,r=>r.layouts.push(clone(r.layouts[0])),r=>r.jobs[0].cost++,r=>r.jobs[0].duration++,r=>r.jobs[0].refund=1,r=>r.jobs[0].progress=-1,r=>r.layouts[0].maneuverUntil=s.elapsed+1,r=>r.layouts[0].maneuverSpent=1,r=>r.observed.hollow.health=Infinity,r=>r.landmarks[0].at=1,r=>r.landmarks[0].kind='city',r=>r.scars[0].siteId='imaginary',r=>r.jobs[0].dependencyIds.push('free'),r=>r.layouts[0].ownerId='sibling'];
  for(const mutate of mutations){const r=clone(s.lifeBody);mutate(r);assert.throws(()=>restoreLifeBody(r,s));}assert.deepEqual(native(s),s.lifeBody);
});
test('unknown actions and missing repair maintenance do nothing; inspection remains possible after ending',()=>{
  const s=life();const row=complete(s,'reserve-vault');at(s).health=.5;const before=clone(s);assert.equal(lifeBodyAction(s,'life-body-maneuver',{id:row.id},{}).ok,false);assert.deepEqual(s,before);assert.equal(lifeBodyAction(s,'other',{}),null);assert.equal(lifeBodyAction(s,'life-body-nonsense').ok,false);
  s.ending={kind:'extinction'};assert.equal(lifeBodyAction(s,'life-body-inspect',{id:'site:hollow'}).ok,true);assert.equal(lifeBodyAction(s,'life-body-grow',{id:'heart'},{command:()=>({ok:true})}).ok,false);
});
test('atlas connection state respects transit refusal and local cores do not invent a primary heart',()=>{
  const s=life();at(s,'marsh').owned=true;at(s,'marsh').discovered=true;at(s,'marsh').organs.heart=1;s.campaign.daughters.push({id:'daughter-1',name:'Iris',holdings:['marsh'],status:'independent'});
  let b=lifeBodyView(s);assert.equal(b.links.find(l=>l.to==='site:marsh').active,false);
  s.campaign.act=3;lifeBodyAction(s,'life-body-scale',{id:'planetary'});b=lifeBodyView(s);assert.equal(b.links.find(l=>[l.from,l.to].includes('site:marsh')&&[l.from,l.to].includes('site:hollow')).active,false);
  s.selectedSite='marsh';lifeBodyAction(s,'life-body-scale',{id:'local'});b=lifeBodyView(s);assert.equal(b.nodes.find(n=>n.id==='site:marsh').heart,false);assert.ok(b.nodes.some(n=>n.organId==='heart'&&n.count===1));
});
test('suspended funded civic work exposes renewal before completion',()=>{
  const s=life();ready(s,'sun-fan');civic(s);const j=start(s,'sun-fan');s.governance.agreements[1].status='terminated';s.governance.agreements.push({...clone(s.governance.agreements[1]),id:'new-permission',status:'active'});
  const b=lifeBodyView(s);assert.equal(b.jobs[0].renewalNeeded,true);assert.equal(b.jobs[0].renewalReason,'');assert.match(lifeBodyPanel(s,{lifeBody:b}),/Renew the building agreement/);
  assert.equal(lifeBodyAction(s,'life-body-renew',{id:j.id},api).ok,true);tick(s,j.duration);assert.equal(s.lifeBody.layouts.length,1);assert.deepEqual(native(s),s.lifeBody);
});

test('renewal help links to the existing relationships screen',()=>{
 const s=life();ready(s,'sun-fan');civic(s);const j=start(s,'sun-fan');tick(s,j.duration);
 s.governance.agreements[1].status='terminated';
 const html=lifeBodyPanel(s,{lifeBody:lifeBodyView(s)});
 assert.match(html,/data-tab="relations"[^>]*>Inspect local agreements/);
 assert.doesNotMatch(html,/data-tab="others"/);
});
