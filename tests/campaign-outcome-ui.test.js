/** A31 authored known-projection rendering boundaries only, not authored native
 * completions or browser screenshots. Native outcome owners are exercised in
 * devouring-campaign, hunger-domains and living-conflict tests separately. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {swarmRaidsPanel} from '../src/swarm-raids-ui.js';
import {forcesPanel} from '../src/forces-ui.js';
import {hungerDomainsPanel} from '../src/hunger-domains-ui.js';
import {campaignCommandPanel} from '../src/campaign-command-ui.js';
import {renderMap,renderCampaignMapOverlay} from '../src/visuals.js';
const places=()=>[{id:'source',name:'Known supporting body',owned:true,discovered:true,biomass:200,x:160,y:170,neighbors:['target']},{id:'target',name:'Known objective',owned:false,discovered:true,x:420,y:210,neighbors:['source']}];
const escape=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const helpers={escape,num:x=>String(x??0),icon:()=>'',actionButton:()=>''};
const theater=(front)=>({visible:true,theaters:[{id:'scope',name:'Bounded campaign',scale:'continental',fronts:[{id:'front',name:'Actual objective',sourceId:'source',sourceName:'Known supporting body',targetId:'target',targetName:'Known objective',supplySiteIds:['source','target'],supplyNames:['Known supporting body','Known objective'],status:'active',reserveKg:200,activeOrders:0,...front}]}],orders:[],exceptions:[]});

test('A31 raid custody and actual occupation use different native panels without annexing the raid target',()=>{
 const sites=places(),before=structuredClone(sites),raid={selectedSiteId:'source',sources:[],targets:[],livingCaptives:2,totals:{processed:0,rescued:0,released:0},records:[{id:'known-raid',sourceId:'source',targetId:'target',status:'held',remaining:2,processed:0,rescued:0,released:0,carriedYield:0,delivered:0,kitCapital:0,location:{kind:'site',siteId:'source'}}]};
 const raidHtml=swarmRaidsPanel(raid);assert.match(raidHtml,/Capture is not occupation or food/);assert.match(raidHtml,/2 alive in custody; 0 processed/);assert.match(raidHtml,/0 kg output still carried; 0 kg delivered/);
 const occupied=forcesPanel({selectedSite:'source',sites},{forces:{groups:[],operations:[],targets:[],occupations:[{name:'Known occupied ground',resistance:45,garrison:2,required:4}]}},helpers,{kind:'secure',siteId:'target',groupIds:[],support:40,withdrawAt:.35});
 assert.match(occupied,/Occupied ground/);assert.match(occupied,/Resistance 45%/);assert.match(occupied,/rising: reinforce the garrison/);assert.match(occupied,/At 100%, the region rejects your control/);
 const map=renderMap({sites,forceView:{operations:[{id:'known-raid',kind:'raid',name:'Supplied raid',actorId:'player',targetId:'target',status:'returning'}]}});
 assert.match(map,/Supplied raid at Known objective/);const target=map.match(/<g class="lh-map-site[^"]*"[^>]*data-site="target"[^>]*>/)?.[0];assert.ok(target);assert.doesNotMatch(target,/is-owned|Your rooted territory/);assert.deepEqual(sites,before);
});

test('A31 converted tissue, depleted native habitat and abandoned aftermath retain distinct known receipts',()=>{
 const jobs=[{id:'conversion',domainName:'Known remainder',mode:'convert',modeName:'Converted living field',status:'returned',siteName:'Known supporting body',affectedArea:.2,targetArea:.2,cost:500,frontCapital:120,remoteFuel:30,cargo:0,cargoDelivered:0,upkeep:.1,residentsLost:4,bodyLoss:0,effective:true,maintainedSeconds:130},{id:'depleted',domainName:'Known remainder',mode:'harvest',modeName:'Harvested native habitat',status:'completed',siteName:'Known supporting body',affectedArea:.4,targetArea:.4,cost:500,frontCapital:0,remoteFuel:0,cargo:0,cargoDelivered:80,upkeep:0,residentsLost:8,bodyLoss:0,effective:false,maintainedSeconds:0},{id:'abandoned',domainName:'Known remainder',mode:'convert',modeName:'Relinquished field',status:'abandoned',siteName:'Known supporting body',affectedArea:.1,targetArea:.1,cost:200,frontCapital:0,remoteFuel:0,cargo:0,cargoDelivered:0,upkeep:0,residentsLost:2,bodyLoss:0,effective:false,maintainedSeconds:0,reason:'Earlier ecological changes remain; no material is refunded.'}];
 const view={hungerDomains:{visible:true,jobs,qualification:{},domains:[{id:'known',name:'Known remainder',countries:'Known region',areaScope:'Only the recorded tract',areaKm2:10,population:100,stock:0,initialStock:1000,civicReserve:20,ecology:{surveyed:true,nativeAreaKm2:9.3},convertedArea:.3,consumedArea:.4,stewardArea:0,tributeArea:0,uncommittedArea:9.3,gateways:[{name:'Known supporting body',owned:true}],offers:[]}]}};
 const before=structuredClone(view),html=hungerDomainsPanel({},view);assert.match(html,/alien-converted 0.3 km²; harvested\/barren 0.4 km²/);assert.match(html,/Native recovery stock 0 kg of 1 t/);assert.match(html,/abandoned through Known supporting body/);assert.match(html,/Earlier ecological changes remain; no material is refunded/);assert.match(html,/A gateway itself grants no territory beyond its own footprint/);assert.doesNotMatch(html,/Planetary harvest remainder threshold met/);assert.deepEqual(view,before);
 const campaign=theater({domainJobs:jobs}),command=campaignCommandPanel({selectedSite:'source',sites:places()},{campaignTheaters:campaign});
 assert.match(command,/convert · returned/);assert.match(command,/harvest · completed/);assert.match(command,/convert · abandoned/);
 const overlay=renderCampaignMapOverlay(places(),campaign);assert.match(overlay.badges,/0.7 km² actually affected. 0.2 km² sustained by 120 kg/);assert.match(overlay.badges,/Historical affected ground is not current ownership/);assert.doesNotMatch(overlay.badges,/campaign-territory|campaign-border|annex/);
});

test('A31 severed supply and abandoned commands remain distinct without erasing affected history or inventing borders',()=>{
 const sites=places(),jobs=[{id:'old-field',mode:'convert',status:'abandoned',affectedArea:.1,frontCapital:0,effective:false,maintainedSeconds:0}];
 const cut=theater({status:'isolated',reason:'The actual supply connection is severed.',domainJobs:jobs}),withdrawn=theater({status:'withdrawn',reason:'New commitments stopped; native survivors retain their return journey.',domainJobs:jobs});
 const a=renderCampaignMapOverlay(sites,cut),b=renderCampaignMapOverlay(sites,withdrawn);
 assert.match(a.routes,/data-status="isolated"[^>]*stroke-dasharray="7 5"/);assert.match(b.routes,/data-status="withdrawn"[^>]*stroke-dasharray="2 6"/);
 for(const overlay of [a,b]){assert.match(overlay.badges,/0.1 km² actually affected. 0 km² sustained by 0 kg/);assert.doesNotMatch(overlay.routes+overlay.badges,/campaign-territory|campaign-border/);}
 const s={selectedSite:'source',sites};assert.match(campaignCommandPanel(s,{campaignTheaters:cut}),/actual supply connection is severed/);assert.match(campaignCommandPanel(s,{campaignTheaters:withdrawn}),/native survivors retain their return journey/);assert.equal(sites[1].owned,false,'Inspecting any aftermath never changes ownership');
});
