import test from'node:test';import assert from'node:assert/strict';import{readFileSync}from'node:fs';
import{ART_CHECKS,artOwners,validateArtCarry}from'../scripts/verify-game-art-v056.mjs';
test('bounded recipe has exactly nine desktop checks and uses explicit v056 dispatch without modifying old recipe',()=>{
 assert.equal(ART_CHECKS.length,9);assert.equal(new Set(ART_CHECKS).size,9);
 assert.match(readFileSync('scripts/later-mobile-browser-v053.mjs','utf8'),/version==='0.56.0'.*game-art-browser-v056/);
 assert.match(readFileSync('scripts/verify-planetary-mind-browser.mjs','utf8'),/version==='0.56.0'.*verify-game-art-v056/);
 const code=readFileSync('scripts/game-art-browser-v056.mjs','utf8');assert.match(code,/Actual GitHub Actions only/);assert.match(code,/210000/);assert.match(code,/target=page\.locator\('#body-organ-detail'\)/);assert.match(code,/target\.locator\('\[data-action="build"\]'\)/);assert.doesNotMatch(code,/page\.evaluate\([^\n]*localStorage\.setItem|addInitScript|__debug|nativeStep/);
});
test('owner comparison permits only selection/guidance/read UI changes, never time, population, body or published facts',()=>{
 const s={elapsed:10,paused:true,selectedSite:'a',openingGuidance:{seen:[]},sites:[{population:10,biomass:5}],worldNews:{publications:[{id:1,body:'Actual report',read:false}]}},ui=structuredClone(s);ui.selectedSite='b';ui.openingGuidance.seen.push('first-organs');ui.worldNews.publications[0].read=true;assert.deepEqual(artOwners(ui),artOwners(s));
 for(const f of [x=>x.elapsed++,x=>x.sites[0].population--,x=>x.sites[0].biomass++,x=>x.worldNews.publications[0].body='Different fact']){const changed=structuredClone(s);f(changed);assert.notDeepEqual(artOwners(changed),artOwners(s));}
});
test('failed/unreached resume preserves exact source/build/recipe/input identity and refuses failed or duplicate carried checks',()=>{
 const identity={source:'same',recipe:'same'},inputs={sha:'same'},prior={kind:'v056-game-art-browser',build:identity,inputs,errors:[],checks:[{name:ART_CHECKS[0],passed:true,ownersUnchanged:true,horizontalOverflow:false,artifacts:[1,2,3]}]};
 assert.deepEqual(validateArtCarry(prior,{identity,inputs}),[ART_CHECKS[0]]);
 for(const change of [{build:{source:'changed'}},{inputs:{sha:'changed'}},{errors:['error']},{checks:[...prior.checks,...prior.checks]},{checks:[{...prior.checks[0],passed:false}]}])assert.throws(()=>validateArtCarry({...prior,...change},{identity,inputs}));
});
