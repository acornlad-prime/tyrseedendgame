import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame, restoreGame } from '../src/engine.js';
import { lifeBodyView, lifeBodyTick, lifeBodyAction } from '../src/life-body.js';
import { experienceBodyView, experienceBodySpecimenModel, experienceBodyKey, scarMark } from '../src/experience-body.js';
import { experienceBodySpecimen, embodiedNodeGraphic, firstHeartSeal } from '../src/experience-body-ui.js';
import { lifeBodyPanel, lifeBodyMap } from '../src/life-body-ui.js';
const at = (s, id = s.selectedSite) => s.sites.find(site => site.id === id);
function life() { const s = createGame(); s.event = null; s.paused = false; return s; }
function view(s) { return { lifeBody: lifeBodyView(s) }; }
function form(s) { return experienceBodySpecimenModel(s, view(s)).embodiment; }
function install(s, organs, site = at(s)) { Object.assign(site.organs, organs); }
function scar(s, kind = 'wound', siteId = s.selectedSite) { const row = { id: `scar-${s.lifeBody.scars.length + 1}`, kind, siteId, name: at(s, siteId).name, at: s.elapsed, severity: .35, occurrences: 1 }; s.lifeBody.scars.push(row); return row; }

// Prepared visual-state contracts, not earned campaign/balance acceptance.
test('the prominent specimen reads selected actual anatomy rather than global aggregate or cargo', () => {
  const s = life(), other = at(s, 'marsh'); other.owned = other.discovered = true;
  install(s, { collector: 4, shell: 3 }); install(s, { feeder: 1 }, other);
  s.selectedSite = other.id;
  s.mobility.cargo.push({ organId: 'solar', capital: 200, vesselId: 'vessel-1' });
  assert.equal(form(s).collecting, 0); assert.equal(form(s).armored, 0); assert.equal(form(s).rooting, 1);
  assert.doesNotMatch(experienceBodySpecimen(s, view(s)), /data-surface="collecting"|data-surface="armored"/);
});
test('collectors, armor, inhabited cavities and mobile anatomy produce different actual silhouettes', () => {
  const base = life(), variants = [{ collector: 4 }, { shell: 4 }, { mobile_nursery: 2 }, { canopy_organ: 1 }];
  const drawings = variants.map((organs, i) => {
    const s = structuredClone(base); install(s, organs); if (i === 3) at(s).population = 18000;
    return experienceBodySpecimen(s, view(s));
  });
  assert.equal(new Set(drawings).size, 4);
  for (const [i, surface] of ['collecting', 'armored', 'mobile', 'inhabited'].entries()) assert.match(drawings[i], new RegExp(`data-surface="${surface}"`));
  assert.match(drawings[3], /18,000 residents within the actual body/);
  at(base).population = 0; assert.doesNotMatch(experienceBodySpecimen(base, view(base)), /eb-resident-lights/);
});
test('installed arrangements and paid maneuvers change physical form without fabricating missing organs', () => {
  const s = life(); install(s, { collector: 3, feeder: 1 });
  const before = experienceBodySpecimen(s, view(s));
  s.lifeBody.layouts.push({ id: 'body-1', siteId: s.selectedSite, specializationId: 'sun-fan', maneuverUntil: 0 });
  const arranged = experienceBodySpecimen(s, view(s)); assert.notEqual(before, arranged); assert.match(arranged, /eb-layout-sun-fan/);
  s.lifeBody.layouts[0].maneuverUntil = 40;
  const arrangedView = view(s); arrangedView.lifeBody.activeSpecializations = [{ layoutId: 'body-1' }];
  assert.notEqual(arranged, experienceBodySpecimen(s, arrangedView));
  at(s).organs.collector = 0; assert.doesNotMatch(experienceBodySpecimen(s, arrangedView), /data-surface="collecting"/);
});
test('first-heart seal remains at its original place after relocation, loss and zoom', () => {
  const s = life(), home = at(s), next = at(s, 'marsh');
  next.owned = next.discovered = true; next.core = true; home.core = false; home.owned = false; s.selectedSite = next.id;
  assert.equal(form(s).origin, false); assert.equal(form(s).originMemory.siteId, home.id);
  assert.match(experienceBodySpecimen(s, view(s)), /REMEMBERED AT ITS ORIGINAL LOCATION/);
  s.campaign.act = 5;
  for (const scale of ['local', 'planetary', 'stellar']) {
    s.lifeBody.scale = scale;
    const body = experienceBodyView(s, lifeBodyView(s)), html = lifeBodyMap(body);
    assert.equal(body.firstHeart.siteId, home.id); assert.match(html, /data-memory="first-heart"/);
    assert.match(html, new RegExp(`data-inspect-site="${home.id}"`));
  }
  assert.match(firstHeartSeal(), /M0 13C-4 5-12 2-11-5/);
});
test('located scars keep their exact identifying marks after healing, reload and scale changes', () => {
  const s = life(); install(s, { collector: 2, shell: 2 }); const wound = scar(s), loss = scar(s, 'lost-branch');
  at(s).health = .4; const marks = form(s).scars, wounded = experienceBodySpecimen(s, view(s));
  assert.match(wounded, /is-hurt/); assert.match(wounded, /data-scar-id="scar-1"/);
  at(s).health = 1; const healed = experienceBodySpecimen(s, view(s)); assert.doesNotMatch(healed, /is-hurt/); assert.match(healed, /data-scar-id="scar-1"/);
  assert.deepEqual(form(structuredClone(s)).scars, marks);
  assert.deepEqual(scarMark(wound), marks[0]); assert.deepEqual(scarMark(loss), marks[1]);
  s.campaign.act = 5;
  for (const scale of ['local', 'planetary', 'stellar']) { s.lifeBody.scale = scale; const body = experienceBodyView(s, lifeBodyView(s)); assert.match(lifeBodyMap(body), /data-scar-id="scar-1"/); }
});
test('actual life-body damage observation supplies the rendered scars without a second history store', () => {
  const s = life(); at(s).health = .5; s.elapsed += 1; lifeBodyTick(s, {}, 1);
  assert(s.lifeBody.scars.some(row => row.kind === 'wound'));
  const html = experienceBodySpecimen(s, view(s)); assert.match(html, /eb-scar-wound/);
  assert.equal(Object.hasOwn(s, 'experienceBody'), false);
  at(s).health = 1;
  const restored = restoreGame(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(form(restored).scars, form(s).scars);
  assert.match(experienceBodySpecimen(restored, view(restored)), /eb-scar-wound/);
});
test('settlements stay on their actual region and unrooted civic cities are not swallowed into tissue', () => {
  const s = life(), city = at(s, 'city'); city.discovered = true; city.owned = false;
  s.campaign.act = 3; s.lifeBody.scale = 'planetary';
  const body = experienceBodyView(s, lifeBodyView(s)), cityNode = body.nodes.find(node => node.siteId === city.id);
  assert.equal(cityNode.embodiment.inhabited, false); assert(cityNode.embodiment.population > 0);
  assert.match(embodiedNodeGraphic(cityNode), /eb-unrooted-ground/); assert.doesNotMatch(embodiedNodeGraphic(cityNode), /eb-cavity/);
  at(s).population = 5000; s.lifeBody.scale = 'local';
  const local = experienceBodyView(s, lifeBodyView(s)), center = local.nodes.find(node => node.kind === 'site'), homes = local.nodes.find(node => node.kind === 'city');
  assert.equal(homes.siteId, center.siteId); assert(Math.hypot(homes.x - center.x, homes.y - center.y) < center.radius);
  assert.match(lifeBodyMap(local), /Inspect 5,000 residents/);
});
test('stellar mobile bodies use actual voyage state and residents, not packed working anatomy', () => {
  const s = life(); s.campaign.act = 5; s.lifeBody.scale = 'stellar';
  const vessel = s.fleet.vessels[0]; Object.assign(vessel.body, { built: true, location: s.selectedSite, siteId: s.selectedSite, passengers: 700 });
  at(s, 'lunar_refuge').discovered = true;
  s.mobility.cargo.push({ organId: 'solar', capital: 500, vesselId: vessel.id });
  let node = experienceBodyView(s, lifeBodyView(s)).nodes.find(node => node.kind === 'vessel');
  assert.doesNotMatch(embodiedNodeGraphic(node), /eb-wake|data-surface="collecting"/);
  assert.match(embodiedNodeGraphic(node), /eb-resident-lights/);
  vessel.body.voyage = { from: s.selectedSite, to: 'lunar_refuge', progress: 50, duration: 100 };
  node = experienceBodyView(s, lifeBodyView(s)).nodes.find(node => node.kind === 'vessel');
  assert.equal(node.progress, .5); assert.match(embodiedNodeGraphic(node), /eb-wake/);
});
test('rendering is pure and excludes undiscovered geography and hostile names are escaped', () => {
  const s = life(); at(s).name = '<img src=x onerror=alert(1)>'; const secret = at(s, 'metropolis'); secret.name = 'SECRET UNDISCOVERED CITY'; secret.population = 123456789;
  const snapshot = structuredClone(s), v = view(s), html = experienceBodySpecimen(s, v) + lifeBodyPanel(s, v);
  assert.deepEqual(s, snapshot); assert.match(html, /&lt;img/); assert.doesNotMatch(html, /<img|SECRET UNDISCOVERED CITY|123,456,789/);
  assert.match(html, /aria-labelledby="eb-specimen-title eb-specimen-desc"/);
});
test('all maps keep focusable inspection and equivalent native controls', () => {
  const s = life(); install(s, { collector: 2 }); s.campaign.act = 5;
  for (const scale of ['local', 'planetary', 'stellar']) {
    s.lifeBody.scale = scale; const v = view(s), html = lifeBodyPanel(s, v);
    for (const node of v.lifeBody.nodes) assert.match(html, new RegExp(`data-key="anatomy-node-${node.id}"`));
    assert.match(html, /role="button" tabindex="0"/); assert.match(html, /Inspect an observed part/);
    assert.equal(lifeBodyAction(s, 'life-body-inspect', { id: v.lifeBody.nodes[0].id }).ok, true);
  }
});
test('static cache invalidates for meaningful identity changes but not resource or clock ticks', () => {
  const s = life(), initial = experienceBodyKey(s, view(s)); s.elapsed += 3; at(s).biomass += 1;
  assert.equal(experienceBodyKey(s, view(s)), initial);
  scar(s); const scarKey = experienceBodyKey(s, view(s)); assert.notEqual(initial, scarKey);
  at(s).health = .5; assert.notEqual(scarKey, experienceBodyKey(s, view(s)));
  const healthKey = experienceBodyKey(s, view(s)); s.paused = true; assert.notEqual(healthKey, experienceBodyKey(s, view(s)));
});
test('SVG detail stays bounded at extreme actual organ counts without filters, timers or new audio', () => {
  const s = life(); install(s, { collector: 1000000, shell: 1000000, feeder: 1000000, mobile_nursery: 1000000, conduit: 1000000 }); at(s).population = 1e9;
  const html = experienceBodySpecimen(s, view(s));
  assert((html.match(/<path\b/g) || []).length < 160); assert(html.length < 30000);
  assert.doesNotMatch(html, /<filter|<image|<animate|<script|onload=/);
  const js = readFileSync(new URL('../src/experience-body-ui.js', import.meta.url), 'utf8');
  assert.doesNotMatch(js, /AudioContext|setInterval|requestAnimationFrame|Math\.random/);
});
test('motion is disabled by pause, endings, application preference and device reduction', () => {
  const s = life(); install(s, { collector: 2 });
  assert.equal(form(s).still, false); s.paused = true; assert.equal(form(s).still, true);
  s.paused = false; s.ending = { kind: 'extinction' }; assert.equal(form(s).still, true);
  const css = readFileSync(new URL('../src/experience-body.css', import.meta.url), 'utf8');
  assert.match(css, /prefers-reduced-motion:reduce/); assert.match(css, /html\[data-motion="reduce"\]/);
  assert.match(css, /animation:none!important/); assert.match(css, /data-contrast="high"/); assert.match(css, /data-text-size="large"/);
});
