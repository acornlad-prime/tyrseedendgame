// The living body, drawn. One canvas that survives re-rendering (data-static-key)
// and reads a small model each frame. It only shows the simulation: clicking it
// issues the ordinary feeding command, and nothing here changes the game.
const TAU = Math.PI * 2;
const STAGES = ['frozen', 'cell', 'colony', 'habitat', 'tissue', 'emerged'];
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : lo));
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const blend = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
// Deterministic so a body looks the same after every reload.
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const WATER = { shelter: [[30, 62, 70], [8, 18, 24]], brine: [[38, 58, 74], [12, 15, 28]], surface: [[62, 96, 92], [12, 30, 32]] };
const FLESH = { aerobic: [176, 198, 142], ferment: [201, 166, 104], mixed: [188, 184, 126], photo: [140, 196, 128], thermal: [214, 140, 104] };

export function sceneModel(state, view) {
  const v = view?.microbialOrigin, m = state?.microbialOrigin;
  if (!m || m.legacy) return null;
  const stage = STAGES.indexOf(m.stage), site = state.sites?.find(s => s.id === m.siteId), organs = site?.organs || {};
  const cap = [1e-14, 1e-10, 2e-6, .003, 1, 60][stage] || 1, floor = [1e-15, 1e-14, 1e-11, 1e-6, .003, 4][stage] || 1e-15;
  const body = stage === 5 ? 4 + Object.values(organs).reduce((a, n) => a + n * 12, 0) : v?.bodyMassKg || floor;
  const f = v?.rates?.feedingPerformance;
  const visitor = view?.communityHunting?.opportunity, squad = stage === 5 && (state.forces?.operations || []).find(o => o.communityRoute && o.targetId === site?.id && ['moving', 'fighting'].includes(o.status));
  const march = squad ? view?.communityHunting?.armedResponses?.find(r => r.operationId === squad.id)?.remaining ?? 0 : 0;
  return {
    stage, growth: clamp(Math.log(Math.max(body, floor) / floor) / Math.log(cap / floor)),
    feeding: stage === 0 ? 0 : clamp(stage === 5 ? .35 + (organs.feeder || 0) * .3 : f?.fraction ?? .5),
    foul: stage > 1 && stage < 5 ? clamp(v?.cellular?.wastePressure || 0) : 0,
    air: stage > 1 && stage < 5 ? clamp(v?.cellular?.oxygen ?? 1) : 1,
    patch: v?.cellular?.patch || 'shelter', metabolism: v?.cellular?.metabolism || 'aerobic', shape: v?.cellular?.geometry || 'film',
    resting: v?.allocation === 'rest', job: v?.job ? v.job.progress / v.job.duration : state.projects?.length ? clamp(state.projects[0].progress / state.projects[0].duration) : 0,
    organs: { feeder: organs.feeder || 0, senses: organs.senses || 0, cortex: organs.cortex || 0, shell: organs.shell || 0, collector: organs.collector || 0, heart: organs.heart || 0 },
    hears: (organs.senses || 0) > 0, visitor: squad ? clamp(1 - march / 60) : stage === 5 && visitor ? clamp(1 - (visitor.remaining || 0) / 95) : 0, visitorHere: squad ? squad.status === 'fighting' : visitor?.status === 'contact', people: squad ? 4 : Math.min(4, visitor?.count || 1), soldiers: !!squad,
    threat: stage < 5 ? clamp(v?.cellular?.threat || 0) : clamp((state.exposure || 0) / 100),
  };
}

export function mountOriginScene({ root, getModel, isPaused, getSpeed = () => 1, onFeed }) {
  const reduced = () => document.documentElement.dataset.motion === 'reduce';
  const food = Array.from({ length: 90 }, (_, i) => ({ x: hash(i) * 2 - 1, y: hash(i + 200) * 2 - 1, s: hash(i + 400), a: hash(i + 600) * TAU, eaten: 0 }));
  const waste = Array.from({ length: 60 }, (_, i) => ({ x: hash(i + 900) * 2 - 1, y: hash(i + 1100) * 2 - 1, s: hash(i + 1300) }));
  let canvas = null, ctx = null, last = 0, clock = 0, shown = null, stageAt = -9, pulse = 0, gulp = 0, lean = { x: 0, y: 0 }, pointer = null, ripples = [], gains = [], drawnAt = 0, seen = '';

  const bind = node => {
    canvas = node; ctx = node.getContext('2d'); seen = '';
    node.addEventListener('pointermove', e => { const r = node.getBoundingClientRect(); pointer = { x: (e.clientX - r.left) / r.width * 2 - 1, y: (e.clientY - r.top) / r.height * 2 - 1 }; });
    node.addEventListener('pointerleave', () => { pointer = null; });
    node.addEventListener('click', () => { if (pointer) ripples.push({ ...pointer, t: 0 }); onFeed?.(); });
  };
  const size = () => {
    const r = canvas.getBoundingClientRect(), d = Math.min(1.5, window.devicePixelRatio || 1), w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; seen = ''; }
    return { w, h, u: Math.min(w * .62, h) / 2 };
  };
  // A closed, breathing outline: one shape language from first cell to grown body.
  const outline = (cx, cy, rx, ry, seed, wobble, n = 44) => {
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = i / n * TAU, k = 1 + wobble * (Math.sin(a * 3 + clock * .7 + seed) * .5 + Math.sin(a * 5 - clock * .45 + seed * 2.3) * .32 + Math.sin(a * 2 + clock * .3 + seed * .7) * .4);
      const x = cx + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath();
  };
  const cell = (x, y, r, seed, flesh, alpha = 1) => {
    outline(x, y, r, r * .82, seed, .07, 26);
    const g = ctx.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r * 1.1);
    g.addColorStop(0, rgb(blend(flesh, [255, 255, 235], .45), .85 * alpha)); g.addColorStop(.7, rgb(flesh, .42 * alpha)); g.addColorStop(1, rgb(blend(flesh, [20, 40, 40], .35), .75 * alpha));
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = Math.max(1, r * .06); ctx.strokeStyle = rgb(blend(flesh, [255, 255, 240], .5), .7 * alpha); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x + r * .12 * Math.sin(clock * .6 + seed), y + r * .1 * Math.cos(clock * .5 + seed), r * .3, r * .24, seed, 0, TAU); ctx.fillStyle = rgb(blend(flesh, [60, 70, 40], .55), .75 * alpha); ctx.fill();
  };
  const tendril = (x, y, angle, length, width, seed, flesh, reach) => {
    let px = x, py = y, a = angle; const n = 16;
    for (let i = 0; i < n; i++) {
      const t = i / n, step = length / n; a += Math.sin(clock * .9 + seed + i * .45) * .09 + (hash(seed + i) - .5) * .12;
      if (reach) a += Math.atan2(Math.sin(reach - a), Math.cos(reach - a)) * .05 * t;
      const nx = px + Math.cos(a) * step, ny = py + Math.sin(a) * step;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(nx, ny); ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1, width * (1 - t * .85));
      const peristalsis = .5 + .5 * Math.sin(i * .9 + clock * 3.2 + seed); // swallowed matter moves inward
      ctx.strokeStyle = rgb(blend(flesh, [250, 236, 190], peristalsis * .4), .9); ctx.stroke(); px = nx; py = ny;
    }
  };

  function draw(m, dt) {
    const { w, h, u } = size(), still = isPaused();
    if (!still && !reduced()) clock += dt * (m.resting ? .45 : 1) * Math.min(2, 1 + Math.log10(getSpeed() || 1) * .6);
    if (!shown || shown.stage !== m.stage) { if (shown && m.stage === shown.stage + 1) stageAt = clock; shown = { ...m }; }
    if (still) stageAt = -9;
    for (const k of ['growth', 'foul', 'air', 'feeding', 'visitor']) shown[k] = mix(shown[k], m[k], Math.min(1, dt * 1.6));
    pulse = Math.max(0, pulse - dt * 1.4); gulp = Math.max(0, gulp - dt * 2.4);
    const target = pointer || { x: 0, y: 0 }; lean.x = mix(lean.x, target.x * .1, Math.min(1, dt * 2)); lean.y = mix(lean.y, target.y * .08, Math.min(1, dt * 2));
    // After a change of stage the view falls back from very close.
    const settle = clamp((clock - stageAt) / 2.6), zoom = 1 + (1 - settle) ** 3 * 1.8, breathe = 1 + Math.sin(clock * (m.resting ? .7 : 1.5)) * .014 + pulse * .07;
    const [near, far] = WATER[m.patch] || WATER.shelter, murk = [58, 46, 24], choke = 1 - shown.air;
    const midY = h * (m.title ? .5 : .43), cx = w * .5 + lean.x * u, cy = midY + lean.y * u;
    const bg = ctx.createRadialGradient(cx, cy, u * .1, cx, cy, Math.max(w, h) * .72);
    bg.addColorStop(0, rgb(blend(blend(near, murk, shown.foul * .7), [26, 28, 40], choke * .45))); bg.addColorStop(1, rgb(blend(far, [16, 12, 8], shown.foul * .5)));
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    if (m.patch === 'surface' && m.stage < 5) for (let i = 0; i < 5; i++) { const x = w * (.08 + i * .22) + Math.sin(clock * .2 + i) * w * .03; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + w * .09, 0); ctx.lineTo(x + w * .02, h); ctx.lineTo(x - w * .16, h); ctx.fillStyle = 'rgba(214,236,190,.045)'; ctx.fill(); }
    const bodyR = m.stage === 0 ? u * .13 : u * mix([.13, .15, .24, .34, .36, .4][m.stage], [.13, .26, .46, .72, .6, .62][m.stage], shown.growth) * zoom * breathe;
    const flesh = blend(blend(FLESH[m.metabolism] || FLESH.aerobic, [150, 146, 132], choke * .35), m.stage === 5 ? [188, 150, 128] : [188, 172, 142], m.stage >= 4 ? .6 : 0);

    // Food: carried toward the body, faster when it feeds well.
    const pull = m.stage === 0 ? 0 : (.02 + shown.feeding * .16) * (m.resting ? .4 : 1) + pulse * .5, still2 = still || reduced();
    for (const p of food) {
      if (!still2) {
        const px = p.x * w * .5, py = p.y * h * .5 + h * .5 - midY, d = Math.hypot(px, py) || 1, near2 = pointer ? Math.hypot(p.x - pointer.x, p.y - pointer.y) : 9;
        const drift = .012 + p.s * .014; p.a += (hash(p.s * 99 + (clock | 0)) - .5) * .3;
        p.x += (Math.cos(p.a) * drift - px / d * pull * u / w * 2) * dt; p.y += (Math.sin(p.a) * drift - py / d * pull * u / h * 2) * dt;
        if (near2 < .16) { p.x += (pointer.x - p.x) * dt * .5; p.y += (pointer.y - p.y) * dt * .5; }
        if (m.stage > 0 && d < bodyR * .82) { gulp = Math.min(1, gulp + .12); const a = hash(p.x * 31 + clock) * TAU, r = 1.02 + hash(p.y * 17 + clock) * .2; p.x = Math.cos(a) * r; p.y = Math.sin(a) * r; }
        if (Math.abs(p.x) > 1.3 || Math.abs(p.y) > 1.3) { p.x *= -.8; p.y *= -.8; }
      }
      const r = u * (.006 + p.s * .012); ctx.beginPath(); ctx.arc(w * .5 + p.x * w * .5, h * .5 + p.y * h * .5, r, 0, TAU); ctx.fillStyle = rgb([226, 214, 150], .35 + p.s * .45); ctx.fill();
    }
    const sour = Math.round(shown.foul * waste.length);
    for (let i = 0; i < sour; i++) { const p = waste[i], a = i * 2.4 + clock * .05, r = bodyR * (1.05 + p.s * .7); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r + p.x * u * .05, cy + Math.sin(a) * r * .8 + p.y * u * .05, u * (.012 + p.s * .02), 0, TAU); ctx.fillStyle = 'rgba(74,54,26,.6)'; ctx.fill(); }

    const reach = pointer ? Math.atan2(pointer.y * h - (midY - h * .5) - lean.y * u, pointer.x * w - lean.x * u) : null;
    const glow = ctx.createRadialGradient(cx, cy, bodyR * .2, cx, cy, bodyR * 1.9); glow.addColorStop(0, rgb(flesh, .22 + gulp * .16 + pulse * .2)); glow.addColorStop(1, rgb(flesh, 0)); ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
    if (m.stage <= 1) cell(cx, cy, bodyR, 1, m.stage ? flesh : [150, 176, 180], m.stage ? 1 : .7);
    else if (m.stage <= 3) {
      if (m.shape === 'branch' && m.stage === 3) for (let i = 0; i < 7; i++) tendril(cx, cy, i / 7 * TAU + .3, bodyR * 1.55, u * .05, i * 3.1, flesh, reach);
      if (m.stage === 3) { outline(cx, cy, bodyR * 1.22, bodyR * .86, 2, .13); ctx.fillStyle = rgb(flesh, .2); ctx.fill(); ctx.strokeStyle = rgb(blend(flesh, [255, 255, 230], .3), .5); ctx.lineWidth = u * .008; ctx.stroke(); }
      const n = m.stage === 2 ? 4 + Math.round(shown.growth * 15) : 26 + Math.round(shown.growth * 34), spread = m.shape === 'cluster' ? .68 : 1;
      for (let i = n - 1; i >= 0; i--) { const a = i * 2.39996, r = Math.sqrt((i + .4) / n) * bodyR * .92 * spread, wob = Math.sin(clock * .8 + i) * u * .006; cell(cx + Math.cos(a) * r * (m.stage === 3 ? 1.22 : 1.08) + wob, cy + Math.sin(a) * r * (m.stage === 3 ? .84 : .92) - wob, bodyR * (m.stage === 2 ? .92 : .9) / Math.sqrt(n) * (.85 + hash(i + 40) * .4), i, flesh, .92); }
    } else {
      if (m.stage === 5) {
        const arms = m.organs.feeder ? Math.min(14, 4 + m.organs.feeder * 3) : 3, long = m.organs.feeder ? 1.05 : .4;
        for (let i = 0; i < arms; i++) { const a = i / arms * TAU + .4; tendril(cx + Math.cos(a) * bodyR * .75, cy + Math.sin(a) * bodyR * .6, a, bodyR * (long + hash(i) * .35), u * (m.organs.feeder ? .055 : .035), i * 5.7, flesh, reach); }
      }
      // Folded flesh: a dark body, then lobes catching light.
      outline(cx, cy, bodyR * 1.04, bodyR * .8, 3, .1); const g = ctx.createRadialGradient(cx - bodyR * .3, cy - bodyR * .4, bodyR * .1, cx, cy, bodyR * 1.15); g.addColorStop(0, rgb(blend(flesh, [250, 232, 206], .35))); g.addColorStop(.6, rgb(flesh)); g.addColorStop(1, rgb(blend(flesh, [52, 30, 34], .62))); ctx.fillStyle = g; ctx.fill();
      ctx.save(); outline(cx, cy, bodyR * 1.04, bodyR * .8, 3, .1); ctx.clip();
      for (let i = 0; i < 9; i++) { const y = cy - bodyR * .75 + i * bodyR * .19; ctx.beginPath(); for (let j = 0; j <= 22; j++) { const x = cx - bodyR * 1.1 + j * bodyR * .1, yy = y + Math.sin(j * .62 + i * 1.7 + clock * .35) * bodyR * .075 + Math.sin(j * 1.4 + i) * bodyR * .03; if (j) ctx.lineTo(x, yy); else ctx.moveTo(x, yy); } ctx.lineWidth = bodyR * .035; ctx.strokeStyle = rgb([70, 38, 40], .38); ctx.stroke(); ctx.lineWidth = bodyR * .012; ctx.strokeStyle = rgb([255, 236, 210], .16); ctx.stroke(); }
      const beat = Math.max(0, Math.sin(clock * 2.1)) ** 6; // one slow heart
      const heart = ctx.createRadialGradient(cx, cy, 0, cx, cy, bodyR * .55); heart.addColorStop(0, rgb([222, 92, 74], .18 + beat * .3 + gulp * .2)); heart.addColorStop(1, rgb([222, 92, 74], 0)); ctx.fillStyle = heart; ctx.fillRect(cx - bodyR, cy - bodyR, bodyR * 2, bodyR * 2);
      if (m.organs.cortex) for (let i = 0; i < 10; i++) { const a = hash(i) * TAU, r = hash(i + 9) * bodyR * .6, on = Math.max(0, Math.sin(clock * 2 + i * 1.9)); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .75, bodyR * .025, 0, TAU); ctx.fillStyle = rgb([190, 214, 255], .25 + on * .7); ctx.fill(); }
      ctx.restore();
      if (m.organs.shell) for (let i = 0; i < 7; i++) { const a = Math.PI + (i + .5) / 7 * Math.PI, x = cx + Math.cos(a) * bodyR * .92, y = cy + Math.sin(a) * bodyR * .7; ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2); ctx.beginPath(); ctx.ellipse(0, 0, bodyR * .2, bodyR * .12, 0, 0, TAU); ctx.fillStyle = 'rgba(214,212,192,.92)'; ctx.fill(); ctx.strokeStyle = 'rgba(80,74,60,.7)'; ctx.lineWidth = u * .006; ctx.stroke(); ctx.restore(); }
      const eyes = Math.min(9, m.organs.senses * 3); // they follow you
      for (let i = 0; i < eyes; i++) { const a = -2.4 + i * .62, x = cx + Math.cos(a) * bodyR * (.34 + (i % 2) * .22), y = cy + Math.sin(a) * bodyR * (.28 + (i % 3) * .1), r = bodyR * (.055 + (i % 3) * .016), shut = Math.sin(clock * .8 + i * 2.7) > .985; const look = reach ?? Math.sin(clock * .3) * 2; ctx.beginPath(); ctx.ellipse(x, y, r, shut ? r * .12 : r * .8, 0, 0, TAU); ctx.fillStyle = 'rgba(236,232,204,.95)'; ctx.fill(); if (!shut) { ctx.beginPath(); ctx.arc(x + Math.cos(look) * r * .35, y + Math.sin(look) * r * .25, r * .42, 0, TAU); ctx.fillStyle = '#17120f'; ctx.fill(); } }
      if (shown.visitor > .02 || m.visitorHere) { // somebody small, with a light
       for (let who = m.people - 1; who >= 0; who--) {
        // Soldiers close in from both sides; visitors arrive together.
        const t = m.visitorHere ? 1 : shown.visitor, side = m.soldiers && who % 2 ? -1 : 1, rank = m.soldiers ? who >> 1 : who, x = mix(side > 0 ? w * .97 : w * .03, cx + side * bodyR * (1.45 - (m.soldiers && m.visitorHere ? .25 : 0)), t) + side * rank * u * .2, y = h * (.55 + (who % 3) * .02), s = u * (.17 - rank * .012), glow = m.soldiers ? '255,190,150' : '255,226,160', sway = Math.sin(clock * 3.2) * s * .05 * (m.visitorHere ? 0 : 1);
        const lamp = ctx.createRadialGradient(x - s * .3, y - s * .3, 0, x - s * .3, y - s * .3, s * 3.2); lamp.addColorStop(0, `rgba(${glow},${who ? .2 : .42})`); lamp.addColorStop(1, `rgba(${glow},0)`); ctx.fillStyle = lamp; ctx.fillRect(x - s * 4, y - s * 4, s * 8, s * 8);
        if (m.hears || m.visitorHere || m.soldiers) { ctx.fillStyle = '#0d0f10'; ctx.beginPath(); ctx.arc(x, y - s * .78 + sway, s * .17, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - s * .2, y - s * .58 + sway); ctx.lineTo(x + s * .2, y - s * .58 + sway); ctx.lineTo(x + s * .15, y); ctx.lineTo(x + s * .17, y + s * .55); ctx.lineTo(x + s * .02, y + s * .55); ctx.lineTo(x, y + s * .1); ctx.lineTo(x - s * .02, y + s * .55); ctx.lineTo(x - s * .17, y + s * .55); ctx.lineTo(x - s * .15, y); ctx.fill(); }
        ctx.beginPath(); ctx.arc(x - s * .3, y - s * .3, s * .06, 0, TAU); ctx.fillStyle = 'rgba(255,240,200,1)'; ctx.fill();
       }
      }
    }
    if (m.job > 0) { ctx.beginPath(); ctx.ellipse(cx, cy, bodyR * 1.34, bodyR * 1.08, 0, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(m.job)); ctx.strokeStyle = 'rgba(222,236,180,.55)'; ctx.lineWidth = u * .009; ctx.lineCap = 'round'; ctx.stroke(); }
    if (m.stage === 0) { // ice closing over the first droplet
      const open = .2 + m.job * .8; for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, side < 0 ? 0 : h); for (let i = 0; i <= 14; i++) { const x = i / 14 * w, y = midY + side * (u * (.16 + open * .62) + hash(i + (side > 0 ? 50 : 0)) * u * .3 + Math.abs(i - 7) * -u * .015); ctx.lineTo(x, y); } ctx.lineTo(w, side < 0 ? 0 : h); ctx.closePath(); const ice = ctx.createLinearGradient(0, side < 0 ? 0 : h, 0, h / 2); ice.addColorStop(0, 'rgba(150,186,198,.5)'); ice.addColorStop(1, 'rgba(196,222,226,.2)'); ctx.fillStyle = ice; ctx.fill(); ctx.strokeStyle = 'rgba(226,242,244,.35)'; ctx.lineWidth = u * .006; ctx.stroke(); }
    }
    ripples = ripples.filter(r => (r.t += dt) < .9);
    for (const r of ripples) { ctx.beginPath(); ctx.arc(w * .5 + r.x * w * .5, h * .5 + r.y * h * .5, r.t * u * .5, 0, TAU); ctx.strokeStyle = `rgba(236,242,206,${.6 * (1 - r.t / .9)})`; ctx.lineWidth = u * .008; ctx.stroke(); }
    gains = gains.filter(g => (g.t += dt) < 1.6);
    for (const g of gains) { ctx.font = `600 ${Math.round(u * .075)}px 'DM Sans', Arial, sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = `rgba(240,246,206,${1 - (g.t / 1.6) ** 2})`; ctx.fillText(g.text, w * .5 + g.x * w * .5, h * .5 + g.y * h * .5 - g.t * u * .22); }
    const edge = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .68); edge.addColorStop(0, 'rgba(0,0,0,0)'); edge.addColorStop(1, 'rgba(4,8,8,.62)'); ctx.fillStyle = edge; ctx.fillRect(0, 0, w, h);
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const node = root.querySelector('.modal canvas[data-origin-scene]') || root.querySelector('canvas[data-origin-scene]');
    if (!node) { canvas = null; last = now; return; }
    if (node !== canvas) bind(node);
    if (now - drawnAt < 24) return; // about 40 frames a second is plenty for something this slow
    drawnAt = now; const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
    if (document.hidden) return;
    const m = getModel(); if (!m) return;
    // With reduced motion the picture changes only when the body does.
    if (reduced()) { size(); const key = JSON.stringify([m.stage, m.growth.toFixed(2), m.foul.toFixed(1), m.air.toFixed(1), m.patch, m.metabolism, m.shape, m.job.toFixed(2), m.organs, m.visitor.toFixed(1), m.visitorHere, m.people, m.soldiers]); if (key === seen) return; draw(m, 1); seen = key; return; }
    draw(m, dt);
  }
  requestAnimationFrame(t => { last = t; frame(t); });
  return {
    feed(text = '') { pulse = 1; if (text) gains.push({ text, t: 0, x: pointer?.x ?? 0, y: pointer?.y ?? -.05 }); },
    nudge() { pulse = Math.max(pulse, .15); },
  };
}
