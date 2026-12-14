import test from 'node:test';import assert from 'node:assert/strict';
import{cpSync,mkdtempSync,readFileSync,writeFileSync,rmSync}from'node:fs';import{tmpdir}from'node:os';import{join}from'node:path';import{pathToFileURL}from'node:url';
import{getView}from'../src/engine.js';import{makeAuditPair}from'../scripts/helpers/v048-active-audit-scenario.mjs';
test('same-phase threat reuse preserves full reports and sees changed war, knowledge and physical owners on the next read',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'hunger-threat-reference-'));
 try{
  cpSync(new URL('../src',import.meta.url),join(dir,'src'),{recursive:true});writeFileSync(join(dir,'package.json'),'{"type":"module"}');
  const p=join(dir,'src/planetary-cognition.js'),code=readFileSync(p,'utf8'),marker='const scope=sourceReadPhase;if(!scope)return computeKnownLocalThreat(s,id,read);';assert(code.includes(marker));writeFileSync(p,code.replace(marker,'const scope=null;if(!scope)return computeKnownLocalThreat(s,id,read);'));
  const reference=await import(pathToFileURL(join(dir,'src/engine.js'))),s=makeAuditPair().active;
  const check=label=>{const before=JSON.stringify(s);assert.deepEqual(getView(s),reference.getView(s),label);assert.equal(JSON.stringify(s),before);};
  check('unchanged active earned-derived state');
  for(const f of s.planetaryWar.formations){f.supplyUnits=0;f.fuelUnits=0;f.status='retired';}check('formations stop supplying threats');
  for(const a of Object.values(s.planetaryWar.accounts)){a.infrastructureUnits=0;a.materielUnits=0;a.fuelUnits=0;a.rawMaterialsUnits=0;a.refineryFeedUnits=0;}check('production and reserves gone');
  for(const site of s.sites){site.discovered=true;site.owned=false;site.ruined=false;site.population=Math.max(1,site.population||0);site.industry=10;}check('newly observed named ground');
  for(const site of s.sites){site.owned=true;site.administration='rule';}check('changed named control');
  for(const link of s.planetaryMetabolism.links)link.enabled=false;check('changed connectivity');
 }finally{rmSync(dir,{recursive:true,force:true});}
});
