import test from 'node:test';import assert from 'node:assert/strict';
import {planetaryWarKnownNamedThreat,planetaryWarNamedResistance} from '../src/planetary-war.js';
import {PLANETARY_NAMED_SITE_THEATERS} from '../src/planetary-theater-content.js';
import {makeAuditPair} from '../scripts/helpers/v048-active-audit-scenario.mjs';
const oldSlice=(s,id)=>{const proof=planetaryWarNamedResistance(s);return proof.strongholds.some(t=>t.known&&PLANETARY_NAMED_SITE_THEATERS[t.siteId]===id)||proof.formations.some(f=>{const g=(s.forces?.groups||[]).find(g=>g.id===f.id),siteId=g?.location?.kind==='site'?g.location.siteId:null;return !!(siteId&&s.sites.some(t=>t.id===siteId&&t.discovered)&&PLANETARY_NAMED_SITE_THEATERS[siteId]===id);});};
test('known local named resistance equals the original global proof filter across physical and intel changes',()=>{
 const s=makeAuditPair().active,ids=[...new Set(Object.values(PLANETARY_NAMED_SITE_THEATERS)),'missing'];
 const verify=()=>{const before=JSON.stringify(s);for(const id of ids)assert.equal(planetaryWarKnownNamedThreat(s,id),oldSlice(s,id),id);assert.equal(JSON.stringify(s),before);};verify();
 const target=s.sites.find(t=>PLANETARY_NAMED_SITE_THEATERS[t.id]);assert.ok(target);const id=PLANETARY_NAMED_SITE_THEATERS[target.id];
 Object.assign(target,{owned:false,owner:'cities',ruined:false,administration:null,population:1000,industry:10,discovered:false});delete s.planetaryTheaters.namedSites[target.id];s.forces.occupations=s.forces.occupations.filter(o=>o.siteId!==target.id);verify();
 target.discovered=true;verify();target.population=0;verify();target.industry=0;verify();
 s.forces.groups.push({id:'authored-known-probe',actorId:'cities',location:{kind:'site',siteId:target.id},capital:[1],biomass:1});verify();
 const group=s.forces.groups.at(-1);group.biomass=0;verify();s.forces.operations.push({id:'authored-support-probe',groupIds:[group.id],status:'holding',support:1});verify();
 group.location={kind:'travel',from:target.id,to:target.id};verify();group.location={kind:'site',siteId:target.id};target.discovered=false;verify();
 group.capital=[0];verify();target.discovered=true;target.population=100;target.industry=2;s.forces.occupations.push({siteId:target.id,actorId:'player'});verify();
});
