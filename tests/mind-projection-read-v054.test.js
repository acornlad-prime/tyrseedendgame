import test from 'node:test';import assert from 'node:assert/strict';import{cpSync,mkdtempSync,readFileSync,writeFileSync,rmSync}from'node:fs';import{tmpdir}from'node:os';import{join}from'node:path';import{pathToFileURL}from'node:url';
import{getView,createGame}from'../src/engine.js';import{withMindContinuityProjectionRead,mindContinuitySiteProjection}from'../src/mind-continuity.js';import{makeAuditPair}from'../scripts/helpers/v048-active-audit-scenario.mjs';
test('scoped mind projections preserve complete reports across changed knowledge and physical owners',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'hunger-mind-reference-'));
 try{cpSync(new URL('../src',import.meta.url),join(dir,'src'),{recursive:true});writeFileSync(join(dir,'package.json'),'{"type":"module"}');const p=join(dir,'src/mind-continuity.js'),code=readFileSync(p,'utf8'),marker='const phase=projectionReadPhase;if(!phase)return computeSiteProjection(s,site,api);';assert(code.includes(marker));writeFileSync(p,code.replace(marker,'const phase=null;if(!phase)return computeSiteProjection(s,site,api);'));const reference=await import(pathToFileURL(join(dir,'src/engine.js'))),s=makeAuditPair().active;
 const check=label=>{const before=JSON.stringify(s);assert.deepEqual(getView(s),reference.getView(s),label);assert.equal(JSON.stringify(s),before);};check('active earned-derived report');
 const site=s.sites.find(t=>t.discovered);site.population+=10;site.organs.senses=0;site.biomass=0;check('same-time population, anatomy and supply');
 site.owned=false;site.ruined=true;check('lost observer');site.discovered=false;check('unknown site');
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('scope returns independent values and separates exact roots, APIs, vessels and exceptions',()=>{
 const s=createGame(),site=s.sites.find(t=>t.owned);site.discovered=true;const api={},expected=mindContinuitySiteProjection(s,site,api),other=structuredClone(s);other.sites.find(t=>t.id===site.id).population+=4;
 withMindContinuityProjectionRead(s,()=>{const first=mindContinuitySiteProjection(s,site,api);assert.deepEqual(first,expected);first.organs.feeder=999;assert.deepEqual(mindContinuitySiteProjection(s,site,api),expected);assert.notDeepEqual(mindContinuitySiteProjection(other,site.id,api),expected);assert.deepEqual(mindContinuitySiteProjection(s,site,{}),expected);const old=s.late.ark;s.late.ark={...old};assert.deepEqual(mindContinuitySiteProjection(s,site,api),expected);s.late.ark=old;});
 assert.throws(()=>withMindContinuityProjectionRead(s,()=>{mindContinuitySiteProjection(s,site,api);throw Error('scope exit');}),/scope exit/);site.population+=10;assert.equal(withMindContinuityProjectionRead(s,()=>mindContinuitySiteProjection(s,site,api)).population,expected.population+10);
});
test('same-phase observation callbacks and vessel aliases cannot promote hidden facts across contexts',()=>{
 const s=createGame(),home=s.sites.find(t=>t.owned),target=s.sites.find(t=>home.neighbors.includes(t.id));home.organs.senses=1;target.discovered=true;target.owned=false;
 const visible={mindContinuityObservationReason:()=>''},blocked={mindContinuityObservationReason:()=> 'blocked'},old=s.late.ark,vesselApi={mindContinuityObservationReason:state=>state.late.ark===old?'':'blocked'};
 withMindContinuityProjectionRead(s,()=>{
  assert.equal(mindContinuitySiteProjection(s,target,visible).information.status,'local');assert.equal(mindContinuitySiteProjection(s,target,blocked).information.status,'unknown');
  assert.equal(mindContinuitySiteProjection(s,target,vesselApi).information.status,'local');s.late.ark={...old};assert.equal(mindContinuitySiteProjection(s,target,vesselApi).information.status,'unknown');s.late.ark=old;assert.equal(mindContinuitySiteProjection(s,target,vesselApi).information.status,'local');
 });
});
