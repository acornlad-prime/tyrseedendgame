import test from 'node:test';
import assert from 'node:assert/strict';
import {hungerSwarmPanel} from '../src/hunger-swarm-ui.js';
test('swarm upkeep prices retain fractional rates rather than rounding to double or zero',()=>{
 const m={visible:true,options:[],jobs:[],traits:[.025,.03,.035,.05,.04].map((upkeep,i)=>({id:String(i),name:'Trait',upkeep,maintenance:1.4,evidence:[]})),qualification:{proof:[]},history:[]};
 const html=hungerSwarmPanel({},m);
 for(const price of ['0.025','0.03','0.035','0.05','0.04'])assert.ok(html.includes(`${price} biomass/s and 1.4 energy/s upkeep`));
 assert.ok(!html.includes('0.1 biomass/s'));assert.ok(!html.includes('0 biomass/s'));
});

test('local assimilation losses are visible before folded work and history',()=>{
 const m={visible:true,options:[],jobs:[],traits:[],territory:{converted:0,yielded:0,residentsLost:239800},qualification:{proof:[]},history:[]};
 const html=hungerSwarmPanel({},m);
 assert.match(html,/Assimilation has destroyed 239,800 residents here/);
 assert.ok(html.indexOf('Assimilation has destroyed')<html.indexOf('<details'));
 assert.match(html,/consumed in separate feeding orders are recorded separately/);
});
