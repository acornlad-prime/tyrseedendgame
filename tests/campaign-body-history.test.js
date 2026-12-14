import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignBodyHistoryView} from '../src/campaign-body-history.js';
import {campaignBodyHistoryPanel} from '../src/campaign-body-history-ui.js';
import {renderMap,renderBodyNetworkOverlay} from '../src/visuals.js';
import {createGame,getView} from '../src/engine.js';
// Authored reusable module boundary, not an earned campaign or pacing run.
function fixture(){return {campaign:{act:3},selectedSite:'a',paused:false,sites:[{id:'a',name:'Birth hollow',discovered:true,owned:true,core:true,x:120,y:100,organs:{feeder:2,conduit:1},feedstock:90,biomass:12,health:.8},{id:'b',name:'Old port',discovered:true,owned:true,x:260,y:200,organs:{refinery:1,shell:3},feedstock:0,biomass:4,health:1},{id:'secret',name:'UNSEEN',discovered:false,organs:{shell:99}}],lifeBody:{originId:'a',landmarks:[{siteId:'a',kind:'origin',at:0}],scars:[{siteId:'a',kind:'wound',at:10,occurrences:1}]},feedingFronts:{plans:[{siteId:'a',receiverId:'b',delivered:7,growthCost:4,status:'completed',completedAt:20}]},livingConflict:{ruins:[{siteId:'a',remaining:3}]},communityHuntLedger:{digestion:[{siteId:'a',gutKg:5}]},projects:[]};}
const forecast=()=>({siteRates:{a:{gather:2,biomassRate:1,connected:true,maintenance:2},b:{gather:0,biomassRate:-1,connected:true}},transfers:[{from:'a',to:'b',rate:.5}]});
test('native lean view supplies the same selected-site store and visibility contract',()=>{
 const s=createGame('hollow',{initializeMicrobial:false}),view=getView(s,{includePlanning:false});
 assert.ok(view.campaignBodyHistory);assert.equal(view.campaignBodyHistory.selected?.id,s.selectedSite);
 assert.equal(view.campaignBodyHistory.selected?.biomass,s.sites.find(t=>t.id===s.selectedSite).biomass);
 assert.equal(view.campaignBodyHistory.selected?.netRate,view.siteRates[s.selectedSite].biomassRate);
});
test('projection uses native stores, transfer debits, installed capacity and bounded persistent records without mutation',()=>{
 const s=fixture(),before=JSON.stringify(s),m=campaignBodyHistoryView(s,{forecast:forecast()});
 assert.equal(JSON.stringify(s),before);assert.equal(m.selected.food,90);assert.equal(m.selected.digestion,5);assert.equal(m.selected.retained,3);assert.equal(m.selected.netRate,.5);assert.equal(m.selected.anatomy.find(g=>g.id==='feeding').count,2);assert.equal(m.selected.history.length,3);assert.match(m.selected.history[0].text,/Birth hollow delivered 7.0 kg to Old port/);
 s.sites[0].organs={};s.sites[0].ruined=true;const lost=campaignBodyHistoryView(s,{forecast:{siteRates:{},transfers:[]}});assert.equal(lost.selected.scars,1);assert.equal(lost.selected.history.length,3);assert.equal(lost.flows.length,0);assert.match(lost.selected.vulnerability,/Ruined/);
});
test('fog removes hidden body, flow and source history and never exposes raw enemy objects',()=>{
 const s=fixture(),view={forecast:forecast(),presentation:{mapSites:[{id:'a',information:{current:true}},{id:'b',information:{current:false}}]}};
 s.actors={secret:{name:'SECRET ENEMY'}};
 const m=campaignBodyHistoryView(s,view);assert.equal(m.sites.length,1);assert.equal(m.flows.length,0);assert.doesNotMatch(JSON.stringify(m),/Old port|UNSEEN|SECRET ENEMY/);assert.equal(m.selected.history.length,2);
});
test('independent body survives interrupted transfer; pause freezes flow animation and anatomy reflects actual installed counts',()=>{
 const s=fixture();s.paused=true;const m=campaignBodyHistoryView(s,{forecast:forecast()});
 const out=renderBodyNetworkOverlay(s.sites,m);assert.match(out.routes,/lh-body-flow paused/);assert.match(out.marks,/Defense: 3 installed/);assert.match(out.marks,/remembered wound/);
 const cut=campaignBodyHistoryView(s,{forecast:{...forecast(),transfers:[]}});assert.equal(renderBodyNetworkOverlay(s.sites,cut).routes,'');assert.equal(cut.sites.find(t=>t.id==='b').anatomy.find(g=>g.id==='defense').count,3);
 const html=renderMap({...s,campaignBodyHistoryView:m});assert.match(html,/lh-body-anatomy/);assert.match(html,/Logical supply link/);
});
test('panel escapes saved names and keeps controls in native panels; history is capped',()=>{
 const s=fixture();s.sites[0].name='<img src=x>';s.lifeBody.scars=Array.from({length:20},(_,i)=>({siteId:'a',kind:'wound',at:i}));
 const m=campaignBodyHistoryView(s,{forecast:forecast()}),html=campaignBodyHistoryPanel(m);assert.equal(m.selected.history.length,5);assert.doesNotMatch(html,/<img/);assert.match(html,/&lt;img/);assert.match(html,/data-inspect-site="a"/);assert.match(html,/Undigested prey/);assert.doesNotMatch(html,/data-action=/);
});
test('no adult diagram before emergence and partial map suppresses projected overlays',()=>{
 const s=fixture();s.microbialOrigin={stage:'cell'};assert.equal(campaignBodyHistoryView(s).visible,false);delete s.microbialOrigin;
 assert.doesNotMatch(renderMap({...s,presentation:{partial:true},campaignBodyHistoryView:campaignBodyHistoryView(s,{forecast:forecast()})}),/lh-body-anatomy|lh-body-flow/);
});
