import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame,quoteRegionalTransport} from '../src/engine.js';
test('exact regional transport quote API is exported and unknown instructions fail closed',()=>{
 const state=createGame(),before=JSON.stringify(state);
 assert.equal(typeof quoteRegionalTransport,'function');
 assert.deepEqual(quoteRegionalTransport(state,'unknown',{}),{ok:false,reason:'Unknown regional transport quote.'});
 assert.equal(JSON.stringify(state),before);
});
test('campaign planner requires native transport quotes instead of silently losing exact payloads',()=>{
 const source=readFileSync(new URL('../scripts/helpers/planetary-campaign-planner.mjs',import.meta.url),'utf8');
 assert.match(source,/import \{quoteRegionalTransport\} from '\.\.\/\.\.\/src\/engine\.js'/);
 assert.match(source,/engine\.quotePlanetaryCivilization:quoteRegionalTransport/);
});
