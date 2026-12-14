import test from 'node:test';
import assert from 'node:assert/strict';
import {HIVE_MUTATIONS} from '../src/hive-mutations-content.js';
import {GAME_ART_ICONS,GAME_ACTION_ICON_BINDINGS,GAME_ROLE_ICON_BINDINGS,gameArtIcon,gameActionIcon} from '../src/game-art-icons.js';
test('forty authored glyphs have distinct complete geometry, including every native mutation',()=>{
 assert.equal(GAME_ART_ICONS.length,40);
 assert.equal(new Set(GAME_ART_ICONS.map(x=>x.id)).size,40);
 assert.equal(new Set(GAME_ART_ICONS.map(x=>x.shape)).size,40);
 assert.deepEqual(GAME_ART_ICONS.filter(x=>x.kind==='adaptation').map(x=>x.id).sort(),HIVE_MUTATIONS.map(x=>x.id).sort());
 assert.equal(GAME_ART_ICONS.filter(x=>x.kind==='action').length,19);
 for(const x of GAME_ART_ICONS){assert(x.label.length>5);assert.match(x.shape,/<path /);assert.doesNotMatch(x.shape,/<(?:use|image|script|filter|animate)|href=|url\(|#[a-f\d]{3,8}|on\w+=/i);}
});
test('glyph API is inert decorative SVG with bounded dimensions and no unknown fallback',()=>{
 for(const x of GAME_ART_ICONS){const svg=gameArtIcon(x.id,20);assert.match(svg,/viewBox="0 0 24 24"/);assert.match(svg,/aria-hidden="true" focusable="false"/);assert.match(svg,/stroke="currentColor"/);assert(svg.includes(x.shape));}
 assert.equal(gameArtIcon('future-unknown'), '');assert.equal(gameArtIcon('<script>'), '');
 assert.match(gameArtIcon('web',-50),/width="8"/);assert.match(gameArtIcon('web',Infinity),/width="128"/);assert.match(gameArtIcon('web',NaN),/width="24"/);
});
test('bindings map real command semantics without introducing ambiguous generic commands',()=>{
 const ids=new Set(GAME_ART_ICONS.map(x=>x.id));
 assert(GAME_ACTION_ICON_BINDINGS.every(x=>ids.has(x.icon)));
 assert(Object.values(GAME_ROLE_ICON_BINDINGS).every(id=>ids.has(id)));
 assert.match(gameActionIcon('hive-mutation',{kind:'learn',id:'web'}),/data-game-icon="action:study"/);
 assert.equal(gameActionIcon('hive-mutation',{kind:'cancel'}),'');
 assert.match(gameActionIcon('planetary-metabolism-process'),/data-game-icon="action:process"/);
 assert.match(gameActionIcon('community-hunt',{id:'release'}),/data-game-icon="action:release"/);
 assert.equal(gameActionIcon('unrecognized-action'), '');
});
import {hiveMutationsPanel} from '../src/hive-mutations-ui.js';
test('known native mutation rows render all twenty-one distinct adaptation glyphs in actual UI',()=>{
 const v={siteId:'hollow',description:'Known mutation choices',learnedCount:0,pendingKg:0,broods:[],branches:{feeding:'Feeding',bodies:'Bodies',adaptations:'Adaptations',regional:'Regional',planetary:'Planetary'},nodes:HIVE_MUTATIONS.map(d=>({...d,parents:[],learned:false,quote:{sources:[],costKg:d.cost,duration:d.duration,name:d.name,reason:'',acquisition:{detail:'Source not yet accessible'}},expressionOffer:{}}))};
 const before=structuredClone(v),html=hiveMutationsPanel(v);
 for(const d of HIVE_MUTATIONS)assert(html.includes(`data-game-icon="${d.id}"`));
 assert.match(html,/data-game-icon="action:study"/);assert.deepEqual(v,before);
 assert.doesNotMatch(html,/<img|preload|fetch\(/);
});

import {gameArtActionLegend} from '../src/game-art-icons.js';
test('all nineteen action glyphs have an honest visible reference key without creating commands',()=>{
 const key=gameArtActionLegend();
 for(const a of GAME_ART_ICONS.filter(a=>a.kind==='action'))assert.match(key,new RegExp('data-game-icon="'+a.id+'"'));
 assert.equal((key.match(/data-game-icon=/g)||[]).length,19);assert.doesNotMatch(key,/<button|data-action|data-invasion/);assert.match(key,/observed role/);assert.match(key,/not an available order/);
 assert.match(gameActionIcon('group-move'),/action:migrate/);assert.match(gameActionIcon('group-supply'),/action:supply/);assert.match(gameActionIcon('operation-withdraw'),/action:retreat/);
});
