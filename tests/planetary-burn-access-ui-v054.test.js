import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {getView,restoreGame} from '../src/engine.js';
import {planetaryBodyProcess,planetaryDepletedAccessWarning} from '../src/planetary-invasion-ui.js';
test('actual burned continental front explains regional access threshold without inventing spatial overlap or food',()=>{
 const raw=JSON.parse(fs.readFileSync(new URL('../artifacts/v054-continuous/098-explicit-targeted-withdrawal/checkpoint.json',import.meta.url))).state,s=restoreGame(raw),before=JSON.stringify(s),v=getView(s),t=v.planetaryInvasion.theaters.find(t=>t.id==='sa_southern');
 const html=planetaryBodyProcess(t);assert.match(html,/No ordinary local ecological feeding access/);assert.match(html,/3,372\.7 additional km²/);assert.match(html,/smaller advance still yields no feeding access/);assert.match(html,/not in your body/);assert.match(html,/do not locate exact burned borders/);assert(html.indexOf('Regional accounting:')<html.indexOf('<summary>Follow tissue'));assert.equal(JSON.stringify(s),before);
});
test('warning is absent for accessible, unscorched, exhausted or unknown source reports',()=>{
 const t={controlledAreaKm2:10,consumedAreaKm2:100,convertedAreaKm2:0,scorchedKg:20,sourceStockKg:1000,harvestAccess:{ok:false}};
 assert(planetaryDepletedAccessWarning(t));for(const change of [{harvestAccess:{ok:true}},{scorchedKg:0},{sourceStockKg:0},{controlledAreaKm2:undefined},{convertedAreaKm2:undefined},{controlledAreaKm2:101}])assert.equal(planetaryDepletedAccessWarning({...t,...change}),'');
});
