import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryInvasionPanel} from '../src/planetary-invasion-ui.js';
import {formatMass} from '../src/physical-scale.js';

test('only role captions suppress sub-picogram residues; source stock and actual role metadata stay exact',()=>{
 const residue=5e-16,boundary=1e-15,t={id:'eu_atlantic',name:'Selected body',tissueKg:100,reserveKg:1e6,availableReserveKg:1e6,fuelKg:100,stockKg:residue,reclaimingKg:0,roles:{feeding:residue,freight:boundary,synapse:50},neighborIds:[],namedSites:[]};
 const v={visible:true,active:true,theaters:[t],roles:[{id:'feeding',name:'Feeding'},{id:'freight',name:'Freight'},{id:'synapse',name:'Synapse'}]},before=JSON.stringify(v),html=planetaryInvasionPanel(v,{selectedId:t.id});
 const captions=html.match(/<ul class="invasion-role-list">([\s\S]*?)<\/ul>/)?.[1];assert.ok(captions,'Actual rendered role list is present');assert.match(captions,/Feeding: 0 kg/);assert.match(captions,/Freight: 1 pg/);
 const option=html.match(/<option value="feeding"([^>]*data-invasion-reclaim-kg[^>]*)>([^<]*)<\/option>/);assert.ok(option,'Actual mature-role option remains selectable');assert.equal(option[2],'Feeding · 0 kg mature');assert.equal(Number(option[1].match(/data-invasion-reclaim-kg="([^"]*)"/)?.[1]),residue);
 assert.equal(formatMass(residue),'0.5 pg');assert.ok(html.includes('0.5 pg finite native matter remains in this theater'),'Strict positive source-stock caption must not be zeroed');assert.equal(JSON.stringify(v),before);
});
