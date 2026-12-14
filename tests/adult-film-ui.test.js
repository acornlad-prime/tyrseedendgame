import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getView,act} from '../src/engine.js';
import {adultFilmQuotes,adultFilmChoices,microbialOriginMemory,microbialRetainedTemplate} from '../src/microbial-origin-ui.js';
import {firstGrowthHint} from '../src/progressive-ui.js';
import {detectionStrip} from '../src/opening-guidance-ui.js';
const fixture=()=>JSON.parse(readFileSync(new URL('./fixtures/cellular-opening/earned-v4-early-emerged-20261022.json',import.meta.url),'utf8'));
for(const energy of [8,1.25])test(`adult film quotes equal native public choices with ${energy} energy and do not mutate`,()=>{
 const s=fixture();s.sites.find(x=>x.id===s.microbialOrigin.siteId).baseEnergy=energy;const v=getView(s),before=JSON.stringify(s),viewBefore=JSON.stringify(v),quotes=adultFilmQuotes(s,v);assert.equal(quotes.length,5);
 for(const q of quotes){const changed=structuredClone(s);const result=act(changed,`life-microbe-${q.field}`,{id:q.id});assert.equal(result.ok,true);const actual=getView(changed).microbialRates;for(const key of ['biomassRate','energyDemand','energyUsed','powerFactor','exposurePerSecond'])assert.ok(Math.abs(q.rates[key]-actual[key])<1e-12,`${q.id}: ${key}: ${q.rates[key]} != ${actual[key]}`);}
 assert.equal(JSON.stringify(s),before);assert.equal(JSON.stringify(v),viewBefore);
});
test('adult original film offers single visible controls with honest snapshot consequences',()=>{
 const s=fixture(),v=getView(s),h=microbialOriginMemory(s,v);assert.equal((h.match(/data-action="life-microbe-allocation"/g)||[]).length,3);assert.equal((h.match(/data-action="life-microbe-access"/g)||[]).length,2);
 assert.ok(h.indexOf('adult-film-choices')<h.indexOf('<details'));assert.match(h,/196 g\/s net food/);assert.match(h,/film traces\/s/);assert.match(h,/local energy needed/);assert.match(h,/does not slow organ construction/);assert.doesNotMatch(h,/10% speed|reduce upkeep to 8%|undefined|NaN/);
 assert.match(h,/Global concealment separately/);assert.match(firstGrowthHint(s,v),/Choose faster saving or fewer traces/);assert.doesNotMatch(firstGrowthHint(s,v),/waiting gathers/);assert.match(detectionStrip(s),/not original-film feeding/);
 const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');assert.match(app,/const originalFeeding=originalFilm\?\(state.microbialOrigin.version===4\?`<section/);
});
test('quotes disappear after feeder, away from original site and for legacy presentation',()=>{
 const s=fixture(),v=getView(s);s.selectedSite='elsewhere';assert.equal(adultFilmChoices(s,v),'');s.selectedSite=s.microbialOrigin.siteId;s.sites.find(x=>x.id===s.selectedSite).organs.feeder=1;assert.deepEqual(adultFilmQuotes(s,v),[]);s.sites.find(x=>x.id===s.selectedSite).organs.feeder=0;s.microbialOrigin.version=3;assert.deepEqual(adultFilmQuotes(s,v),[]);
});

test('pre-feeder layout gives organs the top row and puts decisions across full width',()=>{
 const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 assert.match(app,/const earlyFilm=originalFilm&&state.microbialOrigin.version===4/);
 assert.match(app,/main-grid\$\{earlyFilm\?' early-film-body'/);
 assert.match(app,/earlyFilm\|\|localBody\?'':microbialRetainedTemplate\(state,view\)\+originalFeeding/);
 assert.ok(app.indexOf('${organCards(view)}</div></section>${earlyFilm?')>=0);
 assert.match(app,/early-film-decisions[\s\S]*microbialRetainedTemplate\(state,view,\{compact:true\}\)/);
 const css=readFileSync(new URL('../src/microbial-origin.css',import.meta.url),'utf8');
 assert.match(css,/\.early-film-body>\.early-film-decisions\{grid-column:1\/-1/);
 assert.match(css,/\.early-film-body \.anatomy-stage\{height:140px/);
 assert.match(css,/\.early-film-body>\.early-film-decisions\{order:2/);
});
test('compact retained template leaves five live effects visible and only folds explanation',()=>{
 const s=fixture(),v=getView(s),normal=microbialRetainedTemplate(s,v),compact=microbialRetainedTemplate(s,v,{compact:true});
 assert.doesNotMatch(normal,/<details>/);assert.match(compact,/<details><summary>How the retained template applies/);
 const visible=compact.split('<details>')[0];for(const effect of ['food intake','energy maintenance','traces','defense','sensing'])assert.ok(visible.includes(effect));
 assert.equal(compact.replace('<details><summary>How the retained template applies</summary>','').replace('</details>',''),normal);
 const h=adultFilmChoices(s,v);assert.equal((h.split('<details')[0].match(/data-film-quote=/g)||[]).length,5);
});
