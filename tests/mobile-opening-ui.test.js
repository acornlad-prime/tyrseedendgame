import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getView} from '../src/engine.js';
import {microbialOriginPanel,adultFilmChoices,adultFilmQuotes,adultFilmSummary} from '../src/microbial-origin-ui.js';
import {compactSections} from '../src/compact-navigation-ui.js';
import {formatMassRate} from '../src/physical-scale.js';
const fixture=name=>JSON.parse(readFileSync(new URL(`./fixtures/cellular-opening/earned-v4-${name}-20261022.json`,import.meta.url),'utf8'));
const source=name=>readFileSync(new URL(`../src/${name}`,import.meta.url),'utf8');
// Inspect actual renderer output, tracking whether primary controls are placed
// inside disclosures. This is not a browser layout or accessibility substitute.
function controls(html){
 const stack=[],result=[];
 for(const match of html.matchAll(/<(\/?)([a-z][\w-]*)\b([^>]*)>/gi)){
  const [,closing,tag,attrs]=match,name=tag.toLowerCase();
  if(closing){const i=stack.findLastIndex(n=>n.name===name);if(i>=0)stack.splice(i);continue;}
  if(name==='button')result.push({attrs,disclosures:stack.filter(n=>n.name==='details').map(n=>n.attrs)});
  if(!['input','img','br','hr','meta','link','area','source','wbr'].includes(name))stack.push({name,attrs});
 }
 return result;
}
test('earned colony shows current food and canonical actions before the long anatomy account',()=>{
 const s=fixture('early-colony'),v=getView(s),before=JSON.stringify(s),h=microbialOriginPanel(s,v);
 assert.ok(h.indexOf('data-key="micro-resources"')<h.indexOf('data-key="micro-situation"'));
 assert.ok(h.indexOf('micro-immediate-actions')<h.indexOf('data-key="micro-situation"'));
 assert.ok(h.indexOf('data-key="micro-next-decision"')<h.indexOf('class="micro-options'));
 assert.ok(h.indexOf('data-key="micro-origin-reference"')>h.indexOf('data-key="micro-situation"'));
 assert.match(h,/<details class="micro-reference micro-origin-reference"[^>]*><summary>Origin and emergence stages<\/summary><p class="micro-intro">/);
 for(const key of ['Stored food','Net food kept','Living body','Current intake','Into living tissue'])assert.ok(h.includes(key));
 assert.equal((h.match(/data-action="life-microbe-feed"/g)||[]).length,1);
 assert.equal((h.match(/class="micro-resources"/g)||[]).length,1);
 assert.doesNotMatch(h,/<aside class="micro-account"/);
 assert.ok(controls(h).filter(c=>/life-microbe-(feed|start)/.test(c.attrs)).every(c=>c.disclosures.length===0));
 assert.equal(JSON.stringify(s),before);
});
test('detailed pressure readings fold behind named conditions; readings and trends remain available',()=>{
 const s=fixture('early-colony'),v=getView(s),h=microbialOriginPanel(s,v);
 const situation=h.slice(h.indexOf('data-key="micro-situation"'),h.indexOf('data-key="micro-pressure-reference"'));
 assert.match(situation,/Digestive waste pressure/);assert.match(situation,/Predator pressure/);assert.match(situation,/Latest measured change:/);
 assert.match(h,/<details class="micro-reference" data-key="micro-condition-details"><summary>Habitat conditions/);
 assert.match(h,/data-key="micro-pressure-reference"><summary>About these pressure readings/);
});
test('unsurveyed sensing is one immediate visible action, not a second route or hidden menu',()=>{
 const s=fixture('early-colony');s.microbialOrigin.surveyed=false;
 const v=getView(s),h=microbialOriginPanel(s,v),sense=controls(h).filter(c=>c.attrs.includes('data-action="life-microbe-sense"'));
 assert.equal(sense.length,1);assert.deepEqual(sense[0].disclosures,[]);
 assert.ok(h.indexOf('data-action="life-microbe-sense"')<h.indexOf('data-key="micro-tissue"'));
});
test('all five adult feeding choices retain simultaneous food, trace and energy comparisons',()=>{
 const s=fixture('early-emerged'),v=getView(s),before=JSON.stringify(s),h=adultFilmChoices(s,v);
 assert.equal((h.match(/class="film-comparison-row/g)||[]).length,5);
 assert.equal((h.match(/data-film-quote=/g)||[]).length,5);
 for(const q of adultFilmQuotes(s,v)){
  const start=h.indexOf(`data-film-quote="${q.field}-${q.id}"`),end=h.indexOf('</p>',start),row=h.slice(start,end);
  for(const text of ['net food','film traces/s','local energy needed'])assert.ok(row.includes(text));
  assert.equal((row.match(/<span>/g)||[]).length,3);
 }
 assert.ok(controls(h).every(c=>c.disclosures.length===0));
 assert.ok(h.indexOf('data-film-quote="access-rich"')<h.indexOf('<details'));
 assert.equal(JSON.stringify(s),before);
});
test('short next-action account uses actual quote, organ costs and queued work',()=>{
 const s=fixture('early-emerged'),v=getView(s),before=JSON.stringify(s),h=adultFilmSummary(s,v);
 const net=(v.microbialRates||v.microbialOrigin.rates).biomassRate;assert.ok(net>0);assert.ok(h.includes(`Film nets <strong>${formatMassRate(net)}</strong>`),h);
 assert.match(h,/feeding tendrils \(18 kg\), replacing film intake/);assert.match(h,/Listening tissue costs 35 kg/);
 assert.match(h,/data-scroll-target="opening-organ-choices"/);assert.match(h,/data-scroll-target="opening-feeding-strategy"/);
 assert.equal(JSON.stringify(s),before);
 s.projects.push({kind:'build',target:'feeder',siteId:s.selectedSite});assert.match(adultFilmSummary(s,v),/Feeding tendrils are growing/);
});
test('mobile inspection shortcut suppression preserves every destination, disclosure and notice',()=>{
 const sections=[{id:'body-shape',title:'Inspect this body',html:'<p>Body</p>'},{id:'body-arrangements',title:'Living anatomy & senses',notice:'Paid work stopped',html:'<button data-action="inspect">Inspect</button>'}];
 const h=compactSections(sections,'Organism sections',null,{mobileShortcuts:false});
 assert.match(h,/compact-section-nav-mobile-redundant/);
 for(const id of ['body-shape','body-arrangements']){assert.match(h,new RegExp(`id="${id}"`));assert.match(h,new RegExp(`data-key="${id}-details"`));}
 assert.match(h,/Paid work stopped/);assert.match(h,/data-action="inspect"/);
 assert.doesNotMatch(compactSections(sections),/compact-section-nav-mobile-redundant/);
});
test('mobile layout has readable compact rows and a one-column narrow-screen fallback',()=>{
 const css=source('microbial-origin.css'),app=source('app.js');
 assert.match(css,/\.micro-resources dl,\.micro-live-readings,\.micro-tissue-ledger\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/);
 assert.match(css,/@media\(max-width:359px\)[\s\S]*grid-template-columns:1fr/);
 assert.match(css,/\.early-film-body \.anatomy-stage\{height:140px\}/);
 assert.match(css,/\.early-film-body \.organ-bottom button\{font-size:13px;min-height:44px\}/);
 assert.match(css,/#app \.microbial-origin-panel button,#app \.early-film-body button\{min-height:44px\}/);
 assert.match(css,/#app \.micro-opening-workspace>\.page-heading\{display:none\}/);
 assert.match(app,/tab==='body'&&!microbialOriginAdult\(state\)&&state\.microbialOrigin\?\.stage!=='frozen'\?' micro-opening-workspace'/);
 assert.match(app,/id="opening-organ-choices" class="growth-panel" tabindex="-1"/);
 assert.match(app,/earlyFilm&&!feedReason\?adultFilmSummary\(state,view\)/);
 assert.match(app,/'Organism sections',expandedDisclosures,\{mobileShortcuts:false\}/);
});
