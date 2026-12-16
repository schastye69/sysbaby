/* kahjuabi24 · page overture (site v46, founder 09.12.2026): M2 «Без деревьев» · speed «Быстрая» (ts .6, ~3.9 s) ·
   traffic «Поток 2» (sparse) and «Поток 3» (busy) a fresh draw each visit (no storage). Reduced motion: the calm
   version. Tap / click / key: sooner. Any error or 12 s: gone. Files: this one = options + traffic9.js + kload2.js. */
(function () {
  var W = window, t = 'mix';   /* v48 (founder 10.12): one flow instead of Поток 2 / 3 (between them); overture twice as fast */
  var ph = false; try { ph = W.matchMedia('(orientation:portrait) and (max-width:599px), (orientation:landscape) and (max-height:599px)').matches; } catch (e) {}   /* v48y (founder 11.12): a phone flies the short way — from the road, past the car, into the page */
  W.__kl2Opt = { traffic: t, ts: .39, road: true, air: true, t0: ph ? 2.2 : 1.3, hold: ph ? .5 : .8 };   /* v48e (founder 10.12): open on the road itself — cars going, the hazard car blinking — then fly */
  W.__heroOpt = { trees: false, tl: false, fog2: false, plan: true, traffic: true };
})();

/* kahjuabi24 · demo v46 «Поток» (founder 09.12.2026): the night traffic on the other roads — never on ours, where the car with
   its hazards stands. One source for both places it is seen: the overture (kload2 M draws it through its own camera, every
   frame) and the first screen (hero-real.js asks for a strip canvas over the cross road; it is painted only while a car is in
   sight, asleep otherwise). One clock: performance.now() since epoch(), which the overture calls when it starts — so the page
   continues exactly where the overture leaves (same cars, same places, same speeds; no jump, no restart).
   Modes  'cols'   v45's columns: the same 13 cars, s0 + v·t (Поток 1, as before).
          'sparse' night: few cars, both directions, irregular gaps, own speeds (Поток 2).
          'busy'   a bit livelier: more cars, a few lorries with short queues behind them (Поток 3).
   The random modes draw a new seed on every play: how many cars (within a range), where, the gaps, the speeds, the kinds
   (LED or halogen eyes, a lorry now and then) — so a replay never shows the same picture twice. Nobody passes through the car
   ahead while the overture runs (a faster car keeps its distance). prefers-reduced-motion: the cars stand still (t = 3 s),
   as the overture's calm frame shows them. window.__kahTraffic. */
(function () {
  'use strict';
  var W = window, D = document, PI = Math.PI, ZF = 276;
  /* v48r (founder 11.12: «слишком долгая задержка … максимально сократи зависание в начале»): the page's faces start loading now, not
     when the first text is laid out — the page's single paint (under the still first frame) waits for them, so they are ready ~1 s sooner */
  try { if (D.fonts && D.fonts.forEach) D.fonts.forEach(function (f) { if (f.status === 'unloaded') f.load().catch(function () {}); }); } catch (e) {}
  function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ss(a, b, x) { var t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rnd(s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  var reduce = false; try { reduce = W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ── the roads: kload2.js ROADS_M, the same splines (so the cars stay on the asphalt the overture's maps draw) ── */
  function spline(pts, step) {
    var out = [], i, t;
    for (i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), n = Math.max(2, Math.ceil(len / 6));
      for (t = 0; t < n; t++) { var u = t / n, u2 = u * u, u3 = u2 * u;
        out.push([.5 * (2 * p1[0] + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3),
                  .5 * (2 * p1[1] + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3)]); }
    }
    out.push(pts[pts.length - 1]);
    var res = [out[0]], acc = 0, L = [0];
    for (i = 1; i < out.length; i++) { var d = Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]); acc += d; if (acc >= step) { res.push(out[i]); L.push((L[L.length - 1] || 0) + acc); acc = 0; } }
    res.L = L; return res;
  }
  function onLine(pl, s) { var L = pl.L, n = L.length, lo = 0, hi = n - 2; s = cl(s, 0, L[n - 1] - .01);
    while (lo < hi) { var m = (lo + hi + 1) >> 1; if (L[m] <= s) lo = m; else hi = m - 1; }
    var t = (s - L[lo]) / ((L[lo + 1] - L[lo]) || 1), p = pl[lo], q = pl[lo + 1];
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, q[0] - p[0], q[1] - p[1]]; }
  var R2 = spline([[-1800, 210], [-900, 420], [-380, 575], [26.5, 660], [420, 780], [780, 900], [1250, 1120], [1800, 1350]], 4),
      R3 = spline([[0, -560], [-260, -590], [-620, -720], [-1050, -700], [-1800, -820]], 4),
      R4 = spline([[92, 1000], [-150, 1120], [-500, 1320], [-900, 1720]], 4), ROADS = [R2, R3, R4];
  var SJ = (function () { var b = 1e9, s = 0; for (var i = 0; i < R2.length; i++) { var d = Math.hypot(R2[i][0] - 26.5, R2[i][1] - 660); if (d < b) { b = d; s = R2.L[i]; } } return s; })();   /* the junction, along R2 */

  /* ── the cars of one play ── */
  var COLS = [[0, 300, 21, 1], [0, 2600, 19, -1], [0, 1700, 23, 1], [0, 1050, 20, -1], [0, 2150, 24, -1], [0, 3150, 22, 1], [0, 1880, 18, -1],
    [2, 380, 17, -1], [2, 120, 18, 1], [2, 800, 16, -1], [1, 900, 18, -1], [1, 300, 20, 1], [1, 1500, 16, 1]];   /* v45 CARS_M: road, s0, v, dir */
  /* per lane (a road, one direction): how many cars on the stretch that can ever be seen, and the character of the flow */
  var MODES = {
    sparse: { n: [[2, 4], [0, 1], [0, 1]], vb: [18.5, 22.5], vs: 2.4, lorry: .1, queue: 0, view: [2, 4], end: [1, 3] },
    busy: { n: [[5, 8], [1, 2], [1, 2]], vb: [17.5, 23.5], vs: 3, lorry: .2, queue: .45, view: [4, 9], end: [2, 7] },
    mix: { n: [[4, 7], [0, 2], [1, 3]], vb: [18, 23], vs: 2.7, lorry: .15, queue: .25, view: [4, 8], end: [2, 6] }   /* v48: +20 % cars (founder 10.12) */
  };
  /* the first screen sees the cross road from ≈ SJ−300 to SJ+160 m (desktop) and SJ−240 … SJ+270 (phone): a play is kept only if
     there are end[0] … end[1] cars on the stretch both of them see (BAND) all the while the overture may end and the first screen
     is looked at (3 … 10.5 s on the world's clock: Быстрая hands over at 3.9 s, Обычная at 6.55 s) — never an empty cross road */
  var BAND = [-240, 157], TEND = [3, 3.93, 5.2, 6.55, 8.5, 10.5];
  var STRETCH = [[SJ - 1350, SJ + 1350], [0, 1500], [0, 1300]];       /* R2 around the junction · R3 · R4 (the rest is never in sight) */
  var VK = +((/[?&]vk=([0-9.]+)/.exec(location.search) || [])[1] || 2);   /* v48: cars cover twice the road (founder 10.12) */
  var ST = null, E0 = null, H = 30;                                    /* H: nobody catches the car ahead within 30 s */
  function lane(r, ri, dir, M, out) {
    var A = STRETCH[ri][0], B = STRETCH[ri][1], nr = M.n[ri], n = nr[0] + Math.floor(r() * (nr[1] - nr[0] + 1)), cars = [], i;
    for (i = 0; i < n; i++) cars.push({ ri: ri, s0: A + r() * (B - A), dir: dir, k: r() < M.lorry ? 2 : r() < .55 ? 0 : 1 });
    if (M.queue && r() < M.queue) {                                    /* a lorry with a short queue behind it */
      var s = A + r() * (B - A), m = 1 + Math.floor(r() * 2.4); cars.push({ ri: ri, s0: s, dir: dir, k: 2, lead: 1 });
      for (i = 1; i <= m; i++) { s -= dir * (24 + r() * 26); cars.push({ ri: ri, s0: s, dir: dir, k: r() < .5 ? 0 : 1, q: 1 }); } }
    cars.sort(function (a, b) { return (b.s0 - a.s0) * dir; });        /* front first */
    var vb = lerp(M.vb[0], M.vb[1], r()), prev = null;
    cars.forEach(function (c) {
      var g = 0; for (var j = 0; j < 3; j++) g += r(); g = (g - 1.5) * 2;   /* ~N(0,1) */
      c.v = cl(vb + g * M.vs, 13.5, 26.5); if (c.k === 2) c.v = Math.min(c.v, 15.5 + r() * 3);
      if (prev) { var gap = (prev.s0 - c.s0) * dir;
        if (gap < 20) { c.s0 = prev.s0 - dir * (20 + r() * 8); gap = (prev.s0 - c.s0) * dir; }     /* never on top of each other */
        if (c.q) c.v = Math.min(c.v, prev.v + r() * .35);
        if (c.v > prev.v) c.v = Math.min(c.v, prev.v + Math.max(0, gap - 18) / H); }
      c.hl = c.k === 2 ? .9 + r() * .25 : .8 + r() * .4;               /* each pair of eyes its own brightness */
      prev = c; out.push(c); });
  }
  function gen(mode, seed) {
    var cars = [], i; SPN.r = null;
    if (!MODES[mode]) { mode = 'cols';
      for (i = 0; i < COLS.length; i++) cars.push({ ri: COLS[i][0], s0: COLS[i][1], v: COLS[i][2], dir: COLS[i][3], k: 0, hl: 1, clamp: 1 });
      ST = { mode: mode, seed: 0, cars: cars, tries: 0 }; restart(); return info(); }
    var M = MODES[mode], s0 = seed == null ? (Math.random() * 4294967296) >>> 0 : seed >>> 0, tries = 0, sd = s0;
    for (; tries < 400; tries++) {                                     /* draw until the junction's window holds a believable count, all along */
      var r = rnd(sd ^ 0x9e3779b9); for (i = 0; i < 3; i++) r(); cars = [];
      for (var ri = 0; ri < 3; ri++) { lane(r, ri, 1, M, cars); lane(r, ri, -1, M, cars); }
      var nv = inR2(cars, 2.2, -520, 500), ok = nv >= M.view[0] && nv <= M.view[1];
      for (var k = 0; ok && k < TEND.length; k++) { var ne = inR2(cars, TEND[k], BAND[0], BAND[1]); ok = ne >= M.end[0] && ne <= M.end[1]; }
      if (ok) break; sd = (sd * 1103515245 + 12345 + tries) >>> 0; }
    oppGen(rnd(s0 ^ 0x5bd1e995));
    ST = { mode: mode, seed: s0, cars: cars, tries: tries }; restart(); return info();
  }
  function inR2(cars, T, a, b) { var n = 0; cars.forEach(function (c) { var s = c.s0 + c.dir * c.v * T - SJ; if (c.ri === 0 && s > a && s < b) n++; }); return n; }
  /* v48n (founder 10.12: «одну машину, которая едет по дороге напротив … иногда ехала, а иногда не ехала … иногда поворачивала на
     перекрёстке. Только на нашу дорогу никто не выезжает»): beyond the junction our road goes on (ROADS_M.M); now and then one car
     comes down it out of the fog towards the junction, signals, slows and turns onto the cross road — left or right, never straight on.
     Its own seeded timetable per play: gaps of 7 … 34 s after each run, a third of the slots left empty (sometimes nobody comes). */
  function MX(z) { return z > ZF ? .00018 * (z - ZF) * (z - ZF) : 0; }
  var OPP = [], ODT = .05, OPL = null;
  function oppPath(side) { var pts = [[MX(1080), 1080], [MX(960), 960], [MX(860), 860], [MX(760), 760], [MX(700), 700], [26.5, 660]], k;
    for (k = 0; k < 5; k++) { var q = onLine(R2, SJ + side * [22, 55, 120, 260, 420][k]); pts.push([q[0], q[1]]); }
    var pl = spline(pts, 2), sj = 0, b = 1e9; for (k = 0; k < pl.length; k++) { var d = Math.hypot(pl[k][0] - 26.5, pl[k][1] - 660); if (d < b) { b = d; sj = pl.L[k]; } }
    var hx = pl[1][0] - pl[0][0], hz = pl[1][1] - pl[0][1], ex = pl[pl.length - 1][0] - pl[0][0], ez = pl[pl.length - 1][1] - pl[0][1];
    pl.sj = sj; pl.tsd = (-hz * ex + hx * ez) > 0 ? 1 : -1; return pl; }   /* tsd: which of draw()'s two lamp sides the indicator is on */
  function oppGen(r) { if (!OPL) OPL = { '1': oppPath(1), '-1': oppPath(-1) }; OPP = []; var t = -16 + r() * 22;   /* the first one is under way already: out of the fog 6 … 28 s in */
    for (var i = 0; i < 40; i++) { var side = r() < .5 ? 1 : -1, c = { t0: t, pl: OPL[side], v0: 14 + r() * 4.5, vt: 6 + r() * 2.2, k: r() < .55 ? 0 : 1, hl: .85 + r() * .3, tt: null };
      oppS(c, t); if (!i || r() > .33) OPP.push(c); t += c.tt.length * ODT + 6 + r() * 30; } }   /* one at a time: the next only after this one is gone, then a gap */
  function oppS(c, T) { var t = T - c.t0; if (t < 0) return -1;
    if (!c.tt) { var pl = c.pl, Lm = pl.L[pl.L.length - 1], arr = [0], x = 0;   /* s(t): cruise, ease down into the turn, pull away again */
      while (x < Lm && arr.length < 6000) { var u = Math.abs(x - pl.sj), v = c.vt + (c.v0 - c.vt) * ss(8, x < pl.sj ? 120 : 90, u); x += v * ODT; arr.push(x); }
      c.tt = arr; }
    var f = t / ODT, i = Math.floor(f); if (i >= c.tt.length - 1) return -1; return c.tt[i] + (c.tt[i + 1] - c.tt[i]) * (f - i); }
  var HE0 = null;
  function epoch(t0) { E0 = t0 == null ? performance.now() : t0; restart(); }
  function now() { if (reduce) return 3; if (E0 === null) E0 = performance.now(); var ks = window.__kload2 && window.__kload2.state; if (ks === 'hold' || ks === 'prep' || ks === 'wait') { if (HE0 === null) HE0 = performance.now() - E0; E0 = performance.now() - HE0; } else HE0 = null;   /* v48w: the still first frame stops the cars' clock — they go on from where they stood */ var e = (performance.now() - E0) / 1000, D = 2.4;   /* v48: cars run up to VK× during the overture, easing to true speed by the first screen (no jump) */
    return e + (VK - 1) * (e < D ? e - e * e * e / (3 * D * D) : 2 * D / 3); }
  function where(c, T) {                                               /* → [x, z, fx, fz] (centre of the car, keeping right) or null */
    var pl = ROADS[c.ri], s = c.s0 + c.dir * c.v * T, Lm = pl.L[pl.L.length - 1];
    if (!c.clamp && (s < 1 || s > Lm - 1)) return null;
    var q = onLine(pl, s), dl = Math.hypot(q[2], q[3]) || 1, fx = q[2] / dl * c.dir, fz = q[3] / dl * c.dir;
    return [q[0] - fz * 1.9, q[1] + fx * 1.9, fx, fz];
  }
  function info() { return ST ? { mode: ST.mode, seed: ST.seed, n: ST.cars.length, tries: ST.tries, end: TEND.map(function (T) { return inR2(ST.cars, T, BAND[0], BAND[1]); }) } : null; }

  /* ── light sprites (kload2's glow(): the same eyes) ── */
  var SPR = null;
  function glow(rgb, hard) { var n = 128, c = D.createElement('canvas'); c.width = c.height = n; var g = c.getContext('2d'), gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(hard ? .06 : .02, 'rgba(' + rgb + ',1)'); gr.addColorStop(hard ? .2 : .16, 'rgba(' + rgb + ',.35)');
    gr.addColorStop(.5, 'rgba(' + rgb + ',.08)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); g.fillStyle = gr; g.fillRect(0, 0, n, n); return c; }
  function sprites() { if (!SPR) SPR = { wh: [glow('235,240,255', true), glow('255,224,172', true), glow('240,242,255', true)], red: glow('255,30,20', true), amb: glow('255,160,30', true), soft: glow('255,236,210', false) }; }
  function spr(g, im, x, y, r, al) { if (al < .01 || r < .2) return; g.globalAlpha = Math.min(1, al); g.drawImage(im, x - r, y - r, 2 * r, 2 * r); }
  var KIND = [{ hw: .75, hh: .7, th: .8, len: 2.2 }, { hw: .72, hh: .68, th: .8, len: 2.2 }, { hw: 1.02, hh: 1.05, th: 1.1, len: 4.2 }];

  /* ── one frame of the traffic. P(x, y, z) → [sx, sy, depth] | null (canvas px); o = { cam: [x, y, z], F: px per unit at depth 1,
     fog(depth) → how much of a point light gets through, T: the clock (default now()) } — kload2's car lights, 1:1 for 'cols' ── */
  function draw(g, P, o) {
    if (!ST) return; sprites();
    var T = o.T == null ? now() : o.T, cm = o.cam, F = o.F, bk = o.beam == null ? 1 : o.beam, i, j;   /* bk: the beams' share (low down the eyes lead) */
    g.globalCompositeOperation = 'lighter';
    for (i = 0; i < ST.cars.length; i++) { var c = ST.cars[i], w = where(c, T); if (!w) continue;
      var K = KIND[c.k], cx = w[0], cz = w[1], fx = w[2], fz = w[3], sx = -fz, sz = fx, p0 = P(cx, 1, cz); if (!p0) continue;
      var d = p0[2], f = o.fog(d); if (f < .01) continue;
      var tox = cm[0] - cx, toz = cm[2] - cz, facing = (tox * fx + toz * fz) / (Math.hypot(tox, toz) || 1), r = cl(F * .35 / d, .5, 30);
      var BM = [[9, 7, .30], [20, 12, .22], [34, 15, .12]];
      for (j = 0; j < 3; j++) { var b = P(cx + fx * BM[j][0], 0, cz + fz * BM[j][0]); if (b) spr(g, SPR.soft, b[0], b[1], cl(F * BM[j][1] / d, 1, 320), f * BM[j][2] * c.hl * bk); }
      for (j = -1; j <= 1; j += 2) { var hx = cx + sx * K.hw * j, hz = cz + sz * K.hw * j;
        var pf = P(hx + fx * K.len, K.hh, hz + fz * K.len), pr = P(hx - fx * K.len, K.th, hz - fz * K.len);
        if (pf) spr(g, SPR.wh[c.k], pf[0], pf[1], r * (2.4 + 3 * cl(facing, 0, 1)), f * (.45 + .55 * cl(facing + .3, 0, 1)) * c.hl);
        if (pr) spr(g, SPR.red, pr[0], pr[1], r * 2.2, f * (.35 + .5 * cl(-facing + .3, 0, 1))); } }
    for (i = 0; i < OPP.length; i++) { var oc_ = OPP[i], os = oppS(oc_, T); if (os < 0) { if (T < oc_.t0) break; continue; }
      var oq = onLine(oc_.pl, os), ol = Math.hypot(oq[2], oq[3]) || 1, ofx = oq[2] / ol, ofz = oq[3] / ol, ox = oq[0] - ofz * 1.9, oz = oq[1] + ofx * 1.9, op = P(ox, 1, oz); if (!op) continue;
      var od = op[2], of = o.fog(od); if (of < .01) continue;
      var OK = KIND[oc_.k], otx = cm[0] - ox, otz = cm[2] - oz, ofc = (otx * ofx + otz * ofz) / (Math.hypot(otx, otz) || 1), orr = cl(F * .35 / od, .5, 30), sj = oc_.pl.sj;
      var OBM = [[9, 7, .30], [20, 12, .22], [34, 15, .12]];
      for (j = 0; j < 3; j++) { var ob = P(ox + ofx * OBM[j][0], 0, oz + ofz * OBM[j][0]); if (ob) spr(g, SPR.soft, ob[0], ob[1], cl(F * OBM[j][1] / od, 1, 320), of * OBM[j][2] * oc_.hl * bk); }
      var sig = os > sj - 160 && os < sj + 25 && ((T - oc_.t0) % .7) < .36, brk = os > sj - 130 && os < sj - 5 ? 1.7 : 1;   /* indicator ~85/min from 160 m out until round; brake lamps while slowing */
      for (j = -1; j <= 1; j += 2) { var ohx = ox - ofz * OK.hw * j, ohz = oz + ofx * OK.hw * j;
        var opf = P(ohx + ofx * OK.len, OK.hh, ohz + ofz * OK.len), opr = P(ohx - ofx * OK.len, OK.th, ohz - ofz * OK.len);
        if (opf) spr(g, SPR.wh[oc_.k], opf[0], opf[1], orr * (2.4 + 3 * cl(ofc, 0, 1)), of * (.45 + .55 * cl(ofc + .3, 0, 1)) * oc_.hl);
        if (opr) spr(g, SPR.red, opr[0], opr[1], orr * 2.2, of * (.35 + .5 * cl(-ofc + .3, 0, 1)) * brk);
        if (sig && j === oc_.pl.tsd) { var oi = P(ohx + ofx * OK.len - ofz * .25 * j, OK.hh, ohz + ofz * OK.len + ofx * .25 * j), oi2 = P(ohx - ofx * OK.len - ofz * .25 * j, OK.th, ohz - ofz * OK.len + ofx * .25 * j);
          if (oi) spr(g, SPR.amb, oi[0], oi[1], orr * 2.2, of * .85); if (oi2) spr(g, SPR.amb, oi2[0], oi2[1], orr * 1.8, of * .7); } } }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  /* ── the first screen: hero-real's camera (pitch 0 at z = 276, its lens), the overture's light fog at that height ── */
  /* low down the overture's haze alone would drown the cross road's cars; they get through it as hero-real's plate lets its lamps
     through (air: 0 high up … 1 under 10 m — kload2's AIR); the loader and the first screen use this same law, so nothing changes at the hand-over */
  var KCAR = .85, DCAR = 90;
  function airFog(d, air) { return air > 0 ? air * Math.min(1, KCAR * Math.exp(-(d - 375) / DCAR)) : 0; }
  function heroFog(d, h) { var dist = Math.max(0, d - 7 * ss(30, 6, h)), dens = lerp(1 / 120, 1 / 2600, ss(3, 170, h)) * (1 + 1.4 * ss(40, 6, h));
    return Math.max(Math.pow(Math.exp(-dist * dens), .3), airFog(d, 1 - ss(10, 60, h))); }
  function heroP(L, k, x0, y0) { return function (x, y, z) { var Z = z - ZF; if (Z < .3) return null; return [(L.vx + L.F * x / Z - x0) * k, (L.hy - L.F * (y - L.camH) / Z - y0) * k, Z]; }; }
  var ov = null, oc = null, OS = null, rq = 0, tmr = 0, vis = true, io = null;
  function stop() { if (rq) cancelAnimationFrame(rq); clearTimeout(tmr); rq = 0; tmr = 0; }
  function restart() { if (OS) { stop(); tick(); } }
  function paint(T) { var w = ov.width, h = ov.height; oc.setTransform(1, 0, 0, 1, 0, 0); oc.clearRect(0, 0, w, h);
    var L = OS.L; draw(oc, heroP(L, OS.k, OS.x, OS.y), { cam: [0, L.camH, ZF], F: L.F * OS.k, fog: function (d) { return heroFog(d, L.camH); }, beam: 1 - .45 * (1 - ss(10, 60, L.camH)), T: T }); }
  /* v53 (founder 15.12): after the overture the cross road is never deserted for good — now and then a car (usually one, sometimes
     2–3, very rarely 4) comes along it in either direction, at uneven gaps; only rarely close one after another. Drawn by draw() like
     every other car. Planned lazily a minute ahead on the traffic's own clock, so the sleeping hero layer wakes only when one is in sight;
     the cars that have gone are dropped. No new cars with reduced motion (the clock stands still there). */
  var SPN = { t: null, r: null }, SP0 = 9;
  function spawn(T) {
    if (reduce || !ST || ST.mode === 'cols') return;
    if (!SPN.r) { SPN.r = rnd((ST.seed ^ 0x2545f491) >>> 0); SPN.t = Math.max(SP0, T) + 3 + SPN.r() * 14; }
    var r = SPN.r, A = STRETCH[0][0], B = STRETCH[0][1];
    while (SPN.t < T + 60) {
      var u = r(), n = u < .7 ? 1 : u < .97 ? 2 + (r() < .5 ? 1 : 0) : 4, dir = r() < .5 ? 1 : -1, te = SPN.t, v = 18 + r() * 5, j;
      for (j = 0; j < n; j++) {
        if (j) { te += r() < .12 ? 1.2 + r() * .8 : 2.5 + r() * r() * 14; v = Math.min(v, 17 + r() * 6); }   /* uneven; rarely close behind */
        var k = r() < .1 ? 2 : r() < .55 ? 0 : 1, vv = k === 2 ? Math.min(v, 15.5 + r() * 3) : v;
        ST.cars.push({ ri: 0, s0: (dir > 0 ? A : B) - dir * vv * te, v: vv, dir: dir, k: k, hl: k === 2 ? .9 + r() * .25 : .8 + r() * .4, sp: 1 });
        v = vv; }
      SPN.t = te + 6 + r() * r() * 40 + r() * 8; }                   /* the next group: seconds to most of a minute */
    if (ST.cars.length > 40) ST.cars = ST.cars.filter(function (c) { var s = c.s0 + c.dir * c.v * T; return !c.sp || (c.dir > 0 ? s < B + 20 : s > A - 20); });
  }
  function nextIn(T) {                                                 /* 0: a car is in sight now · s: the next one comes in s seconds · ∞: none will */
    if (!ST) return Infinity; spawn(T); var best = Infinity;
    for (var oi = 0; oi < OPP.length; oi++) { var oo = OPP[oi]; if (T < oo.t0) { best = Math.min(best, oo.t0 - T); break; } if (oppS(oo, T) >= 0) return 0; }
    for (var i = 0; i < ST.cars.length; i++) { var c = ST.cars[i], iv = OS.iv[c.ri], s = c.s0 + c.dir * c.v * T;
      for (var k = 0; k < iv.length; k++) { var a = iv[k][0], b = iv[k][1];
        if (s >= a && s <= b) return 0;
        var e = c.dir > 0 ? a - s : s - b; if (e > 0) best = Math.min(best, e / c.v); } }
    return best;
  }
  function tick() {
    rq = 0; tmr = 0; if (!ov || !OS) return; var T = now(); paint(T); W.__kahTraffic.painted = (W.__kahTraffic.painted || 0) + 1;
    if (reduce || !vis || D.hidden) return; var nx = nextIn(T);
    if (nx === 0) rq = requestAnimationFrame(tick); else if (nx < 3600) tmr = setTimeout(tick, Math.max(40, nx * 1000 - 60));
  }
  function hero(o) {
    if (!o || !o.L || !o.base || !o.cam) { stop(); if (ov && ov.parentNode) ov.parentNode.removeChild(ov); OS = null; return; }
    var L = o.L; if (!(L.F > 0) || !(L.w > 0)) return;
    var k = Math.min(W.devicePixelRatio || 1, 2), P = heroP(L, 1, 0, 0), y0 = 1e9, y1 = -1e9, iv = [];
    for (var ri = 0; ri < 3; ri++) { var pl = ROADS[ri], cur = null, ivr = [];       /* where along each road a car can be seen at all */
      for (var i = 0; i < pl.length; i++) { var p = P(pl[i][0], .9, pl[i][1]), on = !!p && p[0] > -90 && p[0] < L.w + 90 && heroFog(p[2], L.camH) >= .01;
        if (on) { var rb = Math.min(320, L.F * 15 / p[2]) * .7 + 12; y0 = Math.min(y0, p[1] - 16); y1 = Math.max(y1, p[1] + rb); }
        if (on && !cur) { cur = [pl.L[i] - 8, pl.L[i] + 8]; ivr.push(cur); } else if (on) cur[1] = pl.L[i] + 8; else cur = null; }
      iv.push(ivr); }
    if (!(y1 > y0)) { hero(null); return; }
    y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(L.H || L.h, Math.ceil(y1)); if (y1 - y0 < 4) { hero(null); return; }
    if (!ov) { ov = D.createElement('canvas'); ov.className = 'trf'; ov.setAttribute('aria-hidden', 'true'); oc = ov.getContext('2d'); }
    ov.style.cssText = 'position:absolute;display:block;pointer-events:none;left:0;top:' + y0 + 'px;width:' + L.w + 'px;height:' + (y1 - y0) + 'px';
    ov.width = Math.max(2, Math.round(L.w * k)); ov.height = Math.max(2, Math.round((y1 - y0) * k));
    var after = o.base.nextSibling && o.base.nextSibling.className === 'tlr' ? o.base.nextSibling : o.base;
    if (ov.parentNode !== o.cam || ov.previousSibling !== after) o.cam.insertBefore(ov, after.nextSibling);
    OS = { L: L, k: k, x: 0, y: y0, iv: iv }; stop(); tick();
    if (!io && 'IntersectionObserver' in W && o.cam.closest) { var hr = o.cam.closest('.hero') || o.cam;
      D.addEventListener('visibilitychange', function () { if (D.hidden) stop(); else if (vis && OS && !tmr && !rq) tick(); });
      io = new IntersectionObserver(function (en) { vis = en[0].isIntersecting; if (vis && OS && !tmr && !rq) tick(); else if (!vis) stop(); }); io.observe(hr); }
  }

  W.__kahTraffic = { gen: gen, epoch: epoch, now: now, draw: draw, hero: hero, info: info, junction: SJ, airFog: airFog, opp: function () { return OPP; },
    pos: function (T) { if (!ST) return []; return ST.cars.map(function (c) { var w = where(c, T == null ? now() : T); return w ? [+w[0].toFixed(1), +w[1].toFixed(1)] : null; }); },
    awake: function () { return !!(rq || tmr); }, inSight: function () { return OS ? nextIn(now()) === 0 : false; }, spawned: function () { return ST ? ST.cars.filter(function (c) { return c.sp; }).length : 0; } };
})();

/* kahjuabi24 · page overtures, round 2 (founder 09.12.2026: «вид с высоты птичьего полёта, темно, дороги, камера опускается
   вниз и оказывается на дороге … машина на обочине с аварийками … оказываемся от первого лица»)
   A · ПОСАДКА   Night over Ida-Virumaa: a few roads, a junction with a village, sodium lights, a river, cars moving.
                 The camera sinks in one arc, tilts to the horizon and lands on the night road of the first screen.
   B · АВАРИЙКА  The same night from above; on a shoulder a car blinks its hazards. We sink behind it, our headlights
                 find its rear, we glide into the driver's seat — first person, the road of the first screen.
   C · СЛИЯНИЕ   (founder 09.12) A's night world and descent, B's hazard car standing on the hero camera's own line; one
                 C2 spline camera path, no hold anywhere, a lens shift that lands exactly in the hero's camera; traffic only on
                 the other roads, never on the landing road.
   M · ИТОГ      (founder 09.12, final) C's night from above (cross-road lamps at an even 38 m pitch, the junction midway
                 between two; our road and the road opposite unlit) seen through R's camera path (pose, lens and the paced
                 clock ported 1:1 from kload5.js; yaw folded into a lens shift + roll, ≤ 1 % off in the first second);
                 the car on the RIGHT shoulder (camera passes 3 m to its left), dirty, «247 KAH», no shadow; R's landing
                 road (hero dash, side lines, bend, roadside spruces/birches/sign as fogged silhouettes) under hero-real's
                 fog and sky; in the last metres the frame becomes hero-real's own canvas (+ its bottom fade and scrim),
                 so the overture ends exactly in the hero-real background. Canvas2D only: no WebGL, light everywhere.
   No words, no numbers. Tap / click / key: sooner, never cut. Reduced motion: a calm ~1.5 s version. Any error, 12 s: gone. */
(function () {
  'use strict';
  var D = document, H = D.documentElement, W = window;
  var SWITCHER = false, KEY = 'kahjuabi24.kload2', Q = location.search || '';
  function osCalm() { try { return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function pick() { return /[?&]kload2=0/.test(Q) ? '0' : 'M2'; }   /* site v46: always M2 «Без деревьев» (?kload2=0 — off) */
  var V = pick(), calmQ = /[?&]calm=1/.test(Q);
  if (V === '0') V = '';
  W.__kload2 = { state: V ? 'wait' : 'off', v: V, t: 0 };
  var safety = 0, cv, ctx, raf = 0, ended = false, run = null;
  var MOP = { sub: 1, trees: true, tl: false, fog2: false, fix: false };   /* M1…M4 (demo v45): 1 trees · 2 no trees · 3 + the junction's traffic light · 4 + the old hero fog */
  if (V) { H.classList.add('kl2-on'); if (!W.__kl2Test) safety = setTimeout(hardEnd, 12000); }

  function domReady(fn) { if (D.readyState !== 'loading') fn(); else D.addEventListener('DOMContentLoaded', fn); }
  function fontsReady(fn) { var done = false, f = function () { if (!done) { done = true; fn(); } };
    try { if (D.fonts && D.fonts.ready) D.fonts.ready.then(f, f); else f(); } catch (e) { f(); } setTimeout(f, 1500); }
  /* v48 (founder 10.12: «вначале сильно тормозит … идеально кадр шёл»): the first screen's plate and its road plan are one long GPU
     task (draw + readPixels); while the overture flew they landed mid-flight and froze it. Now the flight waits for them (fonts, then
     the plate with its plan) on a still dark screen, and only then starts its clock — every frame after that is light. Cap: 2.5 s. */
  function heroSettled() { var hr = W.__heroReal; return !hr || hr.mode === 'old' || !!hr.plan || !!hr.planErr || !!hr.err; }
  function whenSettled(fn) { var t0 = performance.now(), done = false, go = function () { if (!done) { done = true; requestAnimationFrame(function () { requestAnimationFrame(fn); }); } };
    (function poll() { if (done) return; if (heroSettled() || performance.now() - t0 > 2500) go(); else setTimeout(poll, 30); })(); }
  domReady(function () { if (SWITCHER) mkSwitcher(); if (V) { W.__kload2.state = 'prep'; requestAnimationFrame(function () { try { start(V); } catch (e) { hardEnd(); } }); } });   /* v48c: at once — the plate waits for the landing (app.js), not the flight for the plate */

  /* ── maths ───────────────────────────────────────────────────────────────────────────── */
  var PI = Math.PI;
  function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ss(a, b, x) { var t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function eio(t) { t = cl(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function rnd(s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  /* ── the world (metres; x east, z north, y up). The landing road runs north along x = 0. ── */
  function spline(pts, step, div) {      /* Catmull-Rom through pts, resampled every `step` metres (div: sampling, v46) */
    var out = [], i, t;
    for (i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), n = Math.max(2, Math.ceil(len / (div || 6)));
      for (t = 0; t < n; t++) { var u = t / n, u2 = u * u, u3 = u2 * u;
        out.push([.5 * (2 * p1[0] + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3),
                  .5 * (2 * p1[1] + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3)]); }
    }
    out.push(pts[pts.length - 1]);
    var res = [out[0]], acc = 0, L = [0];          /* even spacing */
    for (i = 1; i < out.length; i++) { var d = Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]); acc += d; if (acc >= step) { res.push(out[i]); L.push((L[L.length - 1] || 0) + acc); acc = 0; } }
    res.L = L; return res;
  }
  var ROADS = {
    M: spline([[0, -1700], [0, -400], [0, 500], [6, 700], [60, 1000], [210, 1400], [330, 1800]], 4),
    R2: spline([[-1800, 210], [-900, 420], [-380, 575], [0, 660], [420, 780], [780, 900], [1250, 1120], [1800, 1350]], 4),
    R3: spline([[0, -560], [-260, -590], [-620, -720], [-1050, -700], [-1800, -820]], 4),
    R4: spline([[60, 1000], [-180, 1120], [-520, 1320], [-900, 1720]], 4)
  };
  var RIVER = spline([[1700, 1650], [980, 1050], [640, 620], [470, 120], [540, -480], [880, -1050], [1700, -1600]], 8);
  var ZC = 260, ZF = 276;                /* variant C: the car's rear, and where the hero camera stands (we pass through the car) */
  var CAR_B = { x: 3.25, z: 92 }, CAR_C = { x: -.35, z: ZC }, CAR = CAR_B;   /* B: right shoulder · C: on the hero camera's line (x = 0 runs through its body) */
  var LIT = [];                          /* streetlights: [x, z, side-height] */
  (function () {
    function along(pl, a, b, every, off, both) { for (var i = 0; i < pl.length - 1; i++) { var d = pl.L[i]; if (d < a || d > b) continue;
      if (Math.round(d / 4) % Math.round(every / 4)) continue; var p = pl[i], q = pl[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1;
      LIT.push([p[0] + dz / l * off, p[1] - dx / l * off]); if (both) LIT.push([p[0] - dz / l * off, p[1] + dx / l * off]); } }
    along(ROADS.M, 2180, 2900, 36, 6.5, false);          /* the village stretch of the main road */
    along(ROADS.R2, 1250, 2500, 36, 7, false);
    along(ROADS.R2, 2500, 3100, 44, 7, false);            /* towards the bridge */
    along(ROADS.R4, 0, 420, 40, 6, false);
  })();
  var HOUSES = (function () { var r = rnd(7), out = [], i;
    var spots = [[-120, 720, 160, 120], [150, 760, 120, 110], [-330, 600, 110, 70], [90, 1060, 120, 90], [-260, 1160, 140, 90]];
    spots.forEach(function (s) { for (i = 0; i < 14; i++) { var x = s[0] + (r() - .5) * s[2], z = s[1] + (r() - .5) * s[3];
      out.push([x, z, r() * PI, 8 + r() * 6, 7 + r() * 5, r() < .55]); } });
    return out; })();
  var CARS_C = [ { pl: ROADS.R2, s0: 300, v: 21, dir: 1 }, { pl: ROADS.R2, s0: 2600, v: 19, dir: -1 }, { pl: ROADS.R2, s0: 1700, v: 23, dir: 1 },
    { pl: ROADS.R2, s0: 1050, v: 20, dir: -1 }, { pl: ROADS.R2, s0: 2150, v: 24, dir: -1 }, { pl: ROADS.R2, s0: 3150, v: 22, dir: 1 }, { pl: ROADS.R2, s0: 1880, v: 18, dir: -1 },
    { pl: ROADS.R4, s0: 380, v: 17, dir: -1 }, { pl: ROADS.R4, s0: 120, v: 18, dir: 1 }, { pl: ROADS.R4, s0: 800, v: 16, dir: -1 },
    { pl: ROADS.R3, s0: 900, v: 18, dir: -1 }, { pl: ROADS.R3, s0: 300, v: 20, dir: 1 }, { pl: ROADS.R3, s0: 1500, v: 16, dir: 1 } ];   /* C: nothing on the landing road */
  function carsOn() { if (run && run.v === 'C') return CARS_C; if (run && run.v === 'M') return CARS_M; return [
    { pl: ROADS.R2, s0: 300, v: 21, dir: 1 }, { pl: ROADS.R2, s0: 2600, v: 19, dir: -1 }, { pl: ROADS.R2, s0: 1700, v: 23, dir: 1 },
    { pl: ROADS.M, s0: 2650, v: 22, dir: 1 }, { pl: ROADS.R4, s0: 380, v: 17, dir: -1 }, { pl: ROADS.R3, s0: 900, v: 18, dir: -1 } ].concat(run && run.v === 'A' ? [{ pl: ROADS.M, s0: 2162, v: 26, dir: -1 }] : []); }   /* A: an oncoming car slides under us, its beam on the asphalt */
  function onLine(pl, s) { var L = pl.L, n = L.length, i = 0; s = cl(s, 0, L[n - 1] - .01);
    while (i < n - 2 && L[i + 1] < s) i++; var t = (s - L[i]) / ((L[i + 1] - L[i]) || 1), p = pl[i], q = pl[i + 1];
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, q[0] - p[0], q[1] - p[1]]; }
  /* M: R's road geometry (our road takes the hero's bend, the cross road meets it at x = 26.5), lamps only on the cross road */
  var MPM = []; for (var zm = -1700; zm <= 900; zm += 20) MPM.push([zm > ZF ? .00018 * (zm - ZF) * (zm - ZF) : 0, zm]);
  MPM.push([115, 1100], [175, 1350], [260, 1650], [330, 1900]);
  var ROADS_C = ROADS, LIT_C = LIT, ROADS_M = { M: spline(MPM, 4), R2: spline([[-1800, 210], [-900, 420], [-380, 575], [26.5, 660], [420, 780], [780, 900], [1250, 1120], [1800, 1350]], 4),
    R3: ROADS.R3, R4: spline([[92, 1000], [-150, 1120], [-500, 1320], [-900, 1720]], 4) };
  var LIT_M = (function () { var pl = ROADS_M.R2, L = pl.L, out = [], a = -1, b = 0, sj = 0, dj = 1e9, i;
    for (i = 0; i < pl.length; i++) { if (a < 0 && pl[i][0] > -470) a = L[i]; if (pl[i][0] < 960) b = L[i];
      var d = Math.hypot(pl[i][0] - 26.5, pl[i][1] - 660); if (d < dj) { dj = d; sj = L[i]; } }
    var s0 = sj + 19 - Math.floor((sj + 19 - a) / 38) * 38;     /* the junction sits midway between two lamps */
    for (var sl = s0; sl <= b; sl += 38) { var q = onLine(pl, sl), l = Math.hypot(q[2], q[3]) || 1; out.push([q[0] - q[3] / l * 3.6, q[1] + q[2] / l * 3.6]); }
    return out; })();
  var LIT_MH = null;   /* v46 (air): the lamps exactly where hero-real has them — its spline is sampled finer, so they sit ~3 m further along the cross road */
  function litH() { if (LIT_MH) return LIT_MH; var pl = spline([[-1800, 210], [-900, 420], [-380, 575], [26.5, 660], [420, 780], [780, 900], [1250, 1120], [1800, 1350]], 4, 3), L = pl.L, out = [], a = -1, b = 0, sj = 0, dj = 1e9, i;
    for (i = 0; i < pl.length; i++) { if (a < 0 && pl[i][0] > -470) a = L[i]; if (pl[i][0] < 960) b = L[i];
      var d = Math.hypot(pl[i][0] - 26.5, pl[i][1] - 660); if (d < dj) { dj = d; sj = L[i]; } }
    var s0 = sj + 19 - Math.floor((sj + 19 - a) / 38) * 38;
    for (var sl = s0; sl <= b; sl += 38) { var q = onLine(pl, sl), l = Math.hypot(q[2], q[3]) || 1; out.push([q[0] - q[3] / l * 3.6, q[1] + q[2] / l * 3.6]); }
    return (LIT_MH = out); }
  var CARS_M = CARS_C.map(function (c) { return { pl: c.pl === ROADS_C.R2 ? ROADS_M.R2 : c.pl === ROADS_C.R4 ? ROADS_M.R4 : ROADS_M.R3, s0: c.s0, v: c.v, dir: c.dir }; });
  var PROPS_M = (function () { var r = rnd(4242), out = [], i;   /* hero-real's roadside (kload5 heroProps): X from the road centre, z ahead of the hero camera */
    for (i = 0; i < 14; i++) out.push({ t: 0, X: 10.5 + r() * 8 + (i % 3) * 3.6, z: 36 + i * 9.5 + r() * 6, h: 11 + r() * 8, c: i % 3 });
    [[-13.5, 27], [-17.5, 42], [-12.6, 58]].forEach(function (b, k) { out.push({ t: 1, X: b[0] + r(), z: b[1] + r() * 3, h: 9 + r() * 4, c: k % 2 }); });
    for (i = 0; i < 6; i++) out.push({ t: 0, X: -28 - r() * 16, z: 92 + i * 12 + r() * 6, h: 12 + r() * 7, c: i % 3 });
    out.push({ t: 2, X: 4.35, z: 72, h: 2.35, c: 0 });
    return out.sort(function (a, b) { return b.z - a.z; }); })();

  /* ── the night maps: a coarse one (3.2 km) and a fine one around the landing ──────────── */
  function mkCanvas(w, h) { var c = D.createElement('canvas'); c.width = w; c.height = h; return c; }
  function noiseTile(n, a, b, seed) { var c = mkCanvas(n, n), g = c.getContext('2d'), im = g.createImageData(n, n), r = rnd(seed);
    for (var i = 0; i < n * n; i++) { var v = a + (b - a) * r(); im.data[i * 4] = v; im.data[i * 4 + 1] = v; im.data[i * 4 + 2] = v * 1.04; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); return c; }
  /* v48o (founder 10.12: «самое реалистичное поле … сейчас там линии некрасивые»): the old land was 230 rectangles at random angles,
     piled over each other and hatched in black every 7 m — from above it read as scratched glass. Three calmer lands to choose from:
     1 · one soft field, the tone wandering slowly as soil and moisture do; 2 · farmland: long parcels lined up with the roads (as
     Estonian fields are), each its own soft shade, quiet ditches between, no hatching; 3 · wet meadow: the soft field with damp
     hollows that keep a faint cold sheen of the sky. */
  function FIELDV() { var v = +(W.__kahFieldV != null ? W.__kahFieldV : 5);   /* v48q: founder chose «после дождя» */ return v >= 1 && v <= 6 ? v : 0; }
  function softNoise(n, seed, lo, hi) { var r = rnd(seed), c = mkCanvas(n, n), g = c.getContext('2d'), im = g.createImageData(n, n), i;
    for (i = 0; i < n * n; i++) { var v = lo + (hi - lo) * r(); im.data[i * 4] = v; im.data[i * 4 + 1] = v * 1.05; im.data[i * 4 + 2] = v * .9; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); var c2 = mkCanvas(n * 4, n * 4), g2 = c2.getContext('2d'); g2.imageSmoothingEnabled = true; g2.imageSmoothingQuality = 'high'; g2.drawImage(c, 0, 0, n * 4, n * 4);
    var c3 = mkCanvas(n * 8, n * 8), g3 = c3.getContext('2d'); g3.imageSmoothingEnabled = true; g3.imageSmoothingQuality = 'high'; g3.drawImage(c2, 0, 0, n * 8, n * 8); return c3; }
  function fieldsM(g, V, fine) { var E = 1750, r = rnd(77 + V);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    var lay = function (n, seed, lo, hi, al) { g.globalAlpha = al; g.drawImage(softNoise(n, seed, lo, hi), -E, -E, 2 * E, 2 * E); };
    lay(14, 101, 6.4, 10.4, 1); lay(46, 102, 6, 11, V === 2 ? .25 : .5); lay(150, 103, 6.5, 10, fine ? .22 : .14);
    if (V === 2) {   /* parcels in blocks, each block lined up with its road */
      [[0, -1700, 560, 0], [.27, -1700, 1700, 690], [-.42, -1700, 1700, -560]].forEach(function (B, bi) {
        g.save(); g.rotate(B[0]); var zA = bi === 1 ? 700 : bi === 2 ? -1700 : -540, zB = bi === 1 ? 1700 : bi === 2 ? -575 : 650;
        for (var x = -1750; x < 1750;) { var fw = 45 + r() * 120;
          for (var z = zA; z < zB;) { var fl = 180 + r() * 420, v = 5.4 + r() * 6.4, gap = 3.5;
            if (Math.abs(x + fw / 2) < 22 + fw / 2 && bi === 0) { z += fl; continue; }   /* our road keeps its verge */
            g.fillStyle = 'rgb(' + v.toFixed(1) + ',' + (v * 1.05).toFixed(1) + ',' + (v * .88).toFixed(1) + ')';
            g.globalAlpha = .6; g.fillRect(x + gap * .5, z + gap * .5, fw - gap, Math.min(fl, zB - z) - gap);
            g.globalAlpha = .7; g.fillRect(x + gap * 1.6, z + gap * 1.6, fw - gap * 3.2, Math.min(fl, zB - z) - gap * 3.2);
            z += fl; }
          x += fw; }
        g.restore(); });
      lay(150, 104, 6.5, 10, .12); }
    if (V === 3) {   /* damp hollows: darker soil, a cold faint sky sheen */
      for (var i = 0; i < 140; i++) { var hx = (r() - .5) * 3400, hz = (r() - .5) * 3400, rad = 18 + r() * 75, sq = .55 + r() * .6;
        if (Math.abs(hx) < 30 && hz > -1700 && hz < 700) hx += hx < 0 ? -40 : 40;
        g.save(); g.translate(hx, hz); g.rotate(r() * PI); g.scale(1, sq);
        var gd = g.createRadialGradient(0, 0, 0, 0, 0, rad); gd.addColorStop(0, 'rgba(2,3,3,.45)'); gd.addColorStop(1, 'rgba(2,3,3,0)'); g.globalAlpha = 1; g.fillStyle = gd; g.beginPath(); g.arc(0, 0, rad, 0, 2 * PI); g.fill();
        g.globalCompositeOperation = 'lighter'; var gs = g.createRadialGradient(0, 0, 0, 0, 0, rad * .7); gs.addColorStop(0, 'rgba(26,32,42,.2)'); gs.addColorStop(.6, 'rgba(18,22,30,.08)'); gs.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gs; g.beginPath(); g.arc(0, 0, rad * .7, 0, 2 * PI); g.fill(); g.globalCompositeOperation = 'source-over'; g.restore(); } }
    if (V >= 4) {   /* v48p (founder 10.12: «влажный луг … ещё реалистичнее, еле слабо видно, как с дрона ночью»): the wet meadow, three ways.
         Hollows are never ellipses: each is a cluster of a few soft lobes. 4 · ground mist pooled in the hollows (what a night drone
         over an Estonian meadow mostly sees); 5 · after rain: standing water in the hollows, the sky in it cold, warm near the street
         lamps, the soil darker round it; 6 · tussocky wet grass: fine mottle of the tussocks, damp darker hollows, almost no sheen. */
      var lobes = function (hx, hz, rad, fnc) { var n = 3 + Math.floor(r() * 5); for (var q = 0; q < n; q++) { var a = r() * 2 * PI, d = r() * rad * .6, rr = rad * (.3 + r() * .35);
        fnc(hx + Math.cos(a) * d, hz + Math.sin(a) * d * (.6 + r() * .5), rr); } };
      var blob = function (x, z, rr, c0, c1, k) { var gd = g.createRadialGradient(x, z, 0, x, z, rr); gd.addColorStop(0, c0); if (k) gd.addColorStop(k, c0); gd.addColorStop(1, c1); g.fillStyle = gd; g.fillRect(x - rr, z - rr, 2 * rr, 2 * rr); };
      var nearLamp = function (x, z) { var b = 1e9; LIT.forEach(function (l) { b = Math.min(b, Math.hypot(l[0] - x, l[1] - z)); }); return b; };
      if (V === 6) { var tc = mkCanvas(256, 256), tg = tc.getContext('2d'), tim = tg.createImageData(256, 256), tr = rnd(606);
        for (var t = 0; t < 65536; t++) { var tv = 128 + (tr() - .5) * 120; tim.data[t * 4] = tim.data[t * 4 + 1] = tim.data[t * 4 + 2] = tv; tim.data[t * 4 + 3] = 255; } tg.putImageData(tim, 0, 0);
        var tc2 = mkCanvas(1024, 1024), tg2 = tc2.getContext('2d'); tg2.imageSmoothingEnabled = true; tg2.drawImage(tc, 0, 0, 1024, 1024);
        g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = fine ? .35 : .2; g.scale(.35, .35); g.fillStyle = g.createPattern(tc2, 'repeat'); g.fillRect(-E / .35, -E / .35, 2 * E / .35, 2 * E / .35); g.restore(); g.globalCompositeOperation = 'source-over'; }
      for (var i2 = 0; i2 < 170; i2++) { var hx2 = (r() - .5) * 3400, hz2 = (r() - .5) * 3400, rad2 = 16 + r() * 70;
        if (Math.abs(hx2) < 32 && hz2 > -1700 && hz2 < 700) hx2 += hx2 < 0 ? -45 : 45;
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        lobes(hx2, hz2, rad2, function (x, z, rr) { blob(x, z, rr * 1.15, 'rgba(2,3,3,' + (V === 6 ? .5 : .35) + ')', 'rgba(2,3,3,0)'); });   /* damp soil: darker */
        if (V === 4) { g.globalCompositeOperation = 'screen'; lobes(hx2, hz2, rad2 * 1.3, function (x, z, rr) { blob(x, z, rr * 1.5, 'rgba(24,26,30,.22)', 'rgba(24,26,30,0)'); }); }
        if (V === 5) { g.globalCompositeOperation = 'lighter';   /* many small pools in the hollow, each only a faint sheen */
          for (var pq = 0, pn = 4 + Math.floor(r() * 10); pq < pn; pq++) { var pa = r() * 2 * PI, pd = Math.sqrt(r()) * rad2 * .7, px2 = hx2 + Math.cos(pa) * pd, pz2 = hz2 + Math.sin(pa) * pd * .8,
            warm = 0, prr = 2.5 + r() * 9;
            blob(px2, pz2, prr, 'rgba(' + Math.round(14 + 36 * warm) + ',' + Math.round(17 + 20 * warm) + ',' + Math.round(23 + 3 * warm) + ',.3)', 'rgba(0,0,0,0)'); } }
        if (V === 6) { g.globalCompositeOperation = 'lighter'; lobes(hx2, hz2, rad2 * .5, function (x, z, rr) { blob(x, z, rr, 'rgba(14,17,22,.12)', 'rgba(0,0,0,0)'); }); } }
      g.globalCompositeOperation = 'source-over'; }
    g.globalAlpha = 1; }
  function drawWorld(g, X0, Z1, res, w, h, fine) {
    var r = rnd(11), i;
    g.setTransform(1 / res, 0, 0, -1 / res, -X0 / res, Z1 / res);   /* world metres → pixels, north up */
    g.fillStyle = '#070807'; g.fillRect(X0, Z1 - h * res, w * res, h * res);
    /* fields: long strips, the Estonian way */
    var isM = MOP.fix;   /* M (v45): calmer fields, no hard-edged forest corridor, a soft dark verge along our road, no trees on request */
    if (isM && FIELDV()) fieldsM(g, FIELDV(), fine); else for (i = 0; i < 230; i++) { var cx = (r() - .5) * 3400, cz = (r() - .5) * 3400, a = r() * PI, fw = 90 + r() * 260, fl = 120 + r() * 380, v = isM ? 7.2 + r() * 2.8 : 8 + r() * 7;
      g.save(); g.translate(cx, cz); g.rotate(a); g.fillStyle = 'rgb(' + (v | 0) + ',' + (v * 1.05 | 0) + ',' + (v * .9 | 0) + ')'; g.fillRect(-fw / 2, -fl / 2, fw, fl);
      g.globalAlpha = isM ? .14 : .28; g.strokeStyle = '#000'; g.lineWidth = 1.2; for (var k = -fw / 2; k < fw / 2; k += 7) { g.beginPath(); g.moveTo(k, -fl / 2); g.lineTo(k, fl / 2); g.stroke(); }
      g.globalAlpha = 1; g.restore(); }
    /* forest: dense, very dark crowns */
    var fr = rnd(23);
    for (i = 0; i < (isM && !MOP.trees ? 0 : 70); i++) { var fx = (fr() - .5) * 3400, fz = (fr() - .5) * 3400, rad = 90 + fr() * 260;
      if (Math.abs(fx) < 40 && fz > -700 && fz < 600) fx += fx < 0 ? -120 : 120;       /* keep the landing road clear */
      g.save(); if (!isM) { g.beginPath(); g.rect(-5000, -5000, 10000, 10000); g.rect(14, -1700, -28, 2220); g.clip('evenodd'); } g.translate(fx, fz); g.scale(1, .8); var cg = g.createRadialGradient(0, 0, rad * .55, 0, 0, rad * 1.08);   /* the canopy: one dark mass, crowns are only its grain */
      cg.addColorStop(0, 'rgba(6,8,7,.96)'); cg.addColorStop(1, 'rgba(6,8,7,0)'); g.fillStyle = cg; g.beginPath(); g.arc(0, 0, rad * 1.08, 0, 2 * PI); g.fill(); g.restore();
      for (var j = 0; j < (fine ? 2600 : 700); j++) { var an = fr() * 2 * PI, rr = Math.sqrt(fr()) * rad, px = fx + Math.cos(an) * rr, pz = fz + Math.sin(an) * rr * .8;
        if (!isM && Math.abs(px) < 14 && pz > -1700 && pz < 520) continue;
        var cr = 1.1 + fr() * 2.2, vv = 3 + fr() * 7; g.fillStyle = 'rgb(' + (vv | 0) + ',' + (vv * 1.15 | 0) + ',' + (vv | 0) + ')';
        g.beginPath(); g.arc(px, pz, cr, 0, 2 * PI); g.fill(); } }
    /* the river: black water, a faint sky sheen */
    function path(pl) { g.beginPath(); g.moveTo(pl[0][0], pl[0][1]); for (var q = 1; q < pl.length; q++) g.lineTo(pl[q][0], pl[q][1]); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    path(RIVER); g.strokeStyle = '#0a0d12'; g.lineWidth = 62; g.stroke(); g.strokeStyle = 'rgba(70,82,100,.10)'; g.lineWidth = 30; g.stroke();
    if (isM) { path(ROADS.M); g.strokeStyle = 'rgba(7,8,7,.24)'; [48, 40, 33, 27, 22, 18].forEach(function (wd) { g.lineWidth = wd; g.stroke(); }); }   /* the verge: the land by our road as dark as the rest, no strips */
    /* roads: asphalt, shoulders, faint markings */
    function road(pl, wd, mark) { path(pl); g.strokeStyle = '#0c0d0d'; g.lineWidth = wd + 3; g.stroke(); g.strokeStyle = '#141517'; g.lineWidth = wd; g.stroke();
      if (mark) { g.strokeStyle = 'rgba(210,210,200,.22)'; g.lineWidth = .15; g.setLineDash([3, 9]); g.stroke(); g.setLineDash([]);
        g.strokeStyle = 'rgba(210,210,200,.16)'; g.lineWidth = .14; g.save(); g.translate(wd / 2 - .5, 0); g.restore(); } }
    road(ROADS.R3, 6, fine); road(ROADS.R4, 6.5, fine); road(ROADS.R2, 8, fine); road(ROADS.M, 7.5, fine);
    /* the junction and village yards */
    g.fillStyle = '#151618'; g.beginPath(); g.arc(0, 660, 16, 0, 2 * PI); g.fill();
    if (!(isM && FIELDV())) HOUSES.forEach(function (hs) { g.save(); g.translate(hs[0], hs[1]); g.rotate(hs[2]); g.fillStyle = '#141312'; g.fillRect(-hs[3] / 2, -hs[4] / 2, hs[3], hs[4]);
      g.fillStyle = '#121211'; g.fillRect(-hs[3] / 2, 0, hs[3], hs[4] / 2); g.restore(); });
    /* the bridge */
    g.strokeStyle = '#232426'; g.lineWidth = 11; g.beginPath(); g.moveTo(560, 735); g.lineTo(730, 875); g.stroke();
    /* sodium light pools, baked */
    g.globalCompositeOperation = 'lighter';
    LIT.forEach(function (l) { var gr = g.createRadialGradient(l[0], l[1], 0, l[0], l[1], 26); gr.addColorStop(0, 'rgba(255,150,60,.42)'); gr.addColorStop(.35, 'rgba(230,120,40,.16)'); gr.addColorStop(1, 'rgba(200,90,20,0)');
      g.fillStyle = gr; g.fillRect(l[0] - 26, l[1] - 26, 52, 52); });
    if (!(isM && FIELDV())) HOUSES.forEach(function (hs) { if (!hs[5]) return;   /* v48q (founder: «не должен гореть нигде свет на поле. Абсолютно нигде»): no yards, no windows on the land */ var gr = g.createRadialGradient(hs[0], hs[1], 0, hs[0], hs[1], 14); gr.addColorStop(0, 'rgba(255,190,120,.16)'); gr.addColorStop(1, 'rgba(255,160,90,0)');
      g.fillStyle = gr; g.fillRect(hs[0] - 14, hs[1] - 14, 28, 28); });
    g.globalCompositeOperation = 'source-over';
    /* grain of the land */
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = fine ? .22 : .16; g.globalCompositeOperation = 'multiply';
    g.fillStyle = g.createPattern(noiseTile(128, 150, 255, fine ? 5 : 3), 'repeat'); g.fillRect(0, 0, w, h);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  var MAPS = null;
  function mkMaps(small) {
    var cr = small ? 2.0 : 1.6, cs = Math.round(3200 / cr), fr = .42, fw = Math.round(560 / fr), fh = Math.round(640 / fr);
    var C = mkCanvas(cs, cs), F = mkCanvas(fw, fh);
    drawWorld(C.getContext('2d'), -1600, 1600, cr, cs, cs, false);
    drawWorld(F.getContext('2d'), -280, 360, fr, fw, fh, true);
    var fg = F.getContext('2d'), FE = Math.round(40 / fr); fg.setTransform(1, 0, 0, 1, 0, 0); fg.globalCompositeOperation = 'destination-out';   /* the fine map's rim fades into the coarse map: no seam */
    [[0, 0, FE, 0, 0, 0, FE, fh], [fw, 0, fw - FE, 0, fw - FE, 0, FE, fh], [0, 0, 0, FE, 0, 0, fw, FE], [0, fh, 0, fh - FE, 0, fh - FE, fw, FE]].forEach(function (q) {
      var gr = fg.createLinearGradient(q[0], q[1], q[2], q[3]); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.35, 'rgba(0,0,0,.62)'); gr.addColorStop(.7, 'rgba(0,0,0,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      fg.fillStyle = gr; fg.fillRect(q[4], q[5], q[6], q[7]); });
    fg.globalCompositeOperation = 'source-over';
    return { C: { c: C, X0: -1600, Z1: 1600, res: cr, w: cs, h: cs }, F: { c: F, X0: -280, Z1: 360, res: fr, w: fw, h: fh, fe: FE } };
  }

  /* ── light sprites ─────────────────────────────────────────────────────────────────────── */
  function glow(rgb, hard) { var n = 128, c = mkCanvas(n, n), g = c.getContext('2d'), gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(hard ? .06 : .02, 'rgba(' + rgb + ',1)'); gr.addColorStop(hard ? .2 : .16, 'rgba(' + rgb + ',.35)');
    gr.addColorStop(.5, 'rgba(' + rgb + ',.08)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); g.fillStyle = gr; g.fillRect(0, 0, n, n); return c; }
  function dot(rgb) { var n = 16, c = mkCanvas(n, n), g = c.getContext('2d'), gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);   /* v46: a hot pin-point */
    gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(.35, 'rgba(255,120,40,.55)'); gr.addColorStop(.7, 'rgba(255,130,45,.12)'); gr.addColorStop(1, 'rgba(255,130,45,0)');
    g.fillStyle = gr; g.fillRect(0, 0, n, n); return c; }
  var KCORE = .62, KHALO = .11;
  function streak(rgb) { var c = mkCanvas(256, 16), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 256, 0);
    gr.addColorStop(0, 'rgba(' + rgb + ',0)'); gr.addColorStop(.5, 'rgba(' + rgb + ',.55)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = gr; var v = g.createLinearGradient(0, 0, 0, 16); g.fillRect(0, 6, 256, 4); return c; }
  var SPR = null;
  function mkSprites() { return { na: glow('255,152,58', true), wh: glow('235,240,255', true), red: glow('255,30,20', true), amb: glow('255,138,10', true),
    core: dot('255,128,32'), warm: glow('255,196,130', false), soft: glow('255,236,210', false), sAmb: streak('255,150,30'), sWh: streak('220,230,255') }; }

  /* ── the camera ────────────────────────────────────────────────────────────────────────── */
  var CW, CH, F_, FA, PX, PY, FOGM = 1, CA = 1, cam = { x: 0, y: 600, z: 0, p: PI / 2, roll: 0 };   /* PX, PY: principal point (C shifts it onto the hero's) */
  function proj(x, y, z) { var dx = x - cam.x, dy = y - cam.y, dz = z - cam.z, sp = Math.sin(cam.p), cp = Math.cos(cam.p);
    var zc = -dy * sp + dz * cp; if (zc < .3) return null; var yc = dy * cp + dz * sp;
    return [PX + F_ * dx / zc, PY - F_ * yc / zc, zc]; }
  function fogC() { var k = ss(4, 150, cam.y), lo = run && run.v === 'M' ? (AIR > 0 ? mix3(FOG_M, FOG_G, AIR) : FOG_M) : [38, 41, 47]; return [Math.round(lerp(lo[0], 11, k)), Math.round(lerp(lo[1], 13, k)), Math.round(lerp(lo[2], 17, k))]; }
  var FOG_M = [54, 54, 58], FOG_H = [62, 59, 60], FOG_G = [58, 58, 61];   /* v46 (air): hero-real's own sky on the horizon, and its haze over the ground (its plate, measured) */
  function mix3(a, b, k) { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }                                   /* M: hero-real's haze just under the horizon */
  function mixc(a, b, k) { return 'rgb(' + Math.round(lerp(a[0], b[0], k)) + ',' + Math.round(lerp(a[1], b[1], k)) + ',' + Math.round(lerp(a[2], b[2], k)) + ')'; }
  function fogK(dist) { var dens = lerp(1 / 120, 1 / 2600, ss(3, 170, cam.y)) * FOGM; if (run && run.v === 'M') dist = Math.max(0, dist - 7 * ss(30, 6, cam.y)); return Math.exp(-dist * dens); }   /* M low: clear air for the first metres, as hero-real */
  function fogL(dist) { return Math.pow(fogK(dist), .3); }   /* point lights punch through the haze */
  var FOG = [38, 41, 47];

  /* ── drawing a frame ───────────────────────────────────────────────────────────────────── */
  var ASPH = null;
  /* v46 (MOP.road): hero-real's road in plan view (its own shader, shaded as its camera sees it), row by row under the haze */
  var PLAN = null, PW = 0, PA = 1, PR = [], AIR = 0;   /* AIR (v46): how much of hero-real's own look (lamp cores, vignette, grain) this height takes */
  function planNow() { var hr = W.__heroReal, pl = hr && (hr.ok || (run && run.lw)) && hr.mode === 'real' ? hr.plan : null;   /* v48u: on a first visit the plan comes before the plate (hr.ok) — the flight flies over this very road */ return pl && pl.tiles && pl.tiles.length ? pl : null; }
  function pcov(z) { return PLAN ? ss(-150, -110, z) * (1 - ss(ZF + 260, ZF + 340, z)) : 0; }   /* how much of our road at z is the plan's */
  function rowPlan(g, z, z2, mpp, y, sh) {   /* sh: the sheen layer (added on top, ×PW) instead of the base */
    var T = PLAN.tiles, dz = Math.abs(z - z2), i;
    for (i = 0; i < T.length; i++) { var t = T[i]; if (t.near ? (z < t.n0 || z > t.n1) : (z < t.n0 || z >= t.n1)) continue;
      var sx = PX + (t.xa - cam.x) / mpp, sw = (t.xb - t.xa) / mpp; if (sx >= CW || sx + sw <= 0 || sw < 1) continue;
      var rows = dz / t.r, k = 0; if (t.lv.length && rows > 1.5) k = Math.min(t.lv.length, Math.floor(Math.log(rows) / Math.LN2));   /* z-halved copies: a far row averages its own metres, no sparkle */
      var im = k ? (sh ? t.sv : t.lv)[k - 1] : sh ? t.s : t.c, sc = 1 << k, rh = Math.max(.5, rows / sc), ry = cl((t.zb - z) / t.r / sc - rh / 2, 0, im.height - rh);
      var xa = Math.max(0, sx), xb = Math.min(CW, sx + sw), u0 = (xa - sx) / sw * t.w, u1 = (xb - sx) / sw * t.w;
      if (u1 - u0 > .01) g.drawImage(im, u0, ry, u1 - u0, rh, xa, y, xb - xa, 1.02); } }
  function rowIn(M, z, mpp) { var sx = (cam.x - PX * mpp - M.X0) / M.res, sw = CW * mpp / M.res, sy = (M.Z1 - z) / M.res; return sx >= M.fe && sx + sw <= M.w - M.fe && sy >= M.fe && sy <= M.h - M.fe; }
  function rowMap(g, M, z, z2, mpp, y, a, base) {   /* one screen row from a map; base: the parts no map covers get the land's mean (never a stale strip) */
    var sx = (cam.x - PX * mpp - M.X0) / M.res, sw = CW * mpp / M.res, sy = (M.Z1 - z) / M.res, sh = Math.max(.6, Math.abs(z - z2) / M.res);
    if (base && (sy < 0 || sy >= M.h || sx < 0 || sx + sw > M.w)) { g.fillStyle = '#080908'; g.fillRect(0, y, CW, 1.02); }
    if (sy < 0 || sy >= M.h) return;
    var xa = 0, xb = CW; if (sx < 0) xa = -sx / sw * CW; if (sx + sw > M.w) xb = (M.w - sx) / sw * CW;   /* clip the source rect to the map, keep proportions */
    var sxa = Math.max(0, sx), swa = Math.min(M.w, sx + sw) - sxa;
    if (swa > 0 && xb > xa) { g.globalAlpha = a; g.drawImage(M.c, sxa, sy, swa, Math.min(sh, M.h - sy), xa, y, xb - xa, 1.02); g.globalAlpha = 1; } }
  function drawGround(g) {
    FOG = fogC(); var sp = Math.sin(cam.p), cp = Math.cos(cam.p), s0 = cam.p > 1.55 ? -PY : Math.max(-PY, -F_ * sp / cp + 1), y0 = Math.floor(PY + s0);
    var sky = g.createLinearGradient(0, 0, 0, Math.max(1, y0 + 2));
    var kM = run && run.v === 'M' ? ss(90, 12, cam.y) : 0;      /* M: low down the sky becomes hero-real's lit haze */
    var bs = kM ? cl(1 - CH * .05 / Math.max(1, y0 + 2), .3, .97) : .7;   /* its warm glow only a thin band on the horizon */
    var c0 = mix3([7, 8, 11], [58, 56, 59], kM), c1 = mix3([18, 20, 25], [62, 58, 60], kM), c2 = mix3(FOG, [68, 61, 60], kM);
    if (AIR > 0) { c0 = mix3(c0, [58, 56, 58], AIR); c1 = mix3(c1, [61, 58, 60], AIR); c2 = mix3(c2, FOG_H, AIR); }   /* v46 (air): the plate's flat grey sky */
    sky.addColorStop(0, mixc(c0, c0, 0)); sky.addColorStop(bs, mixc(c1, c1, 0)); sky.addColorStop(1, mixc(c2, c2, 0));
    g.fillStyle = sky; g.fillRect(0, 0, CW, Math.max(0, y0 + 2));
    if (y0 > 2) {      /* Narva's glow low in the north-east, and the haze */
      var hx = CW * .72, gr = g.createRadialGradient(hx, y0, 0, hx, y0, CW * .5); gr.addColorStop(0, 'rgba(120,80,48,' + (.22 * (1 - AIR)).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(120,80,48,0)');
      g.fillStyle = gr; g.fillRect(0, 0, CW, y0 + 2); }
    var stops = [], y, last = null, lastM = 1;
    for (y = Math.max(0, y0); y < CH; y += 1) {
      var s = y + .5 - PY, den = sp + cp * s / F_; if (den <= 1e-4) continue;
      var t = cam.y / den, z = cam.z + t * (cp - sp * s / F_), mpp = t / F_;
      var den2 = sp + cp * (s + 1) / F_, z2 = den2 > 1e-4 ? cam.z + cam.y / den2 * (cp - sp * (s + 1) / F_) : z - 50;
      var MF = MAPS.F, fa = (MF && z > MF.Z1 - MF.h * MF.res && z < MF.Z1) ? 1 - ss(.72, .9, mpp) : 0;   /* the fine map fades out before the coarse one takes over */
      if (fa < .999 || !rowIn(MF, z, mpp)) rowMap(g, MAPS.C, z, z2, mpp, y, 1, true);   /* every pixel of every row is painted each frame */
      if (fa > .001) rowMap(g, MF, z, z2, mpp, y, fa, false);
      if (PLAN) { if (PA < 1) g.globalAlpha = PA; rowPlan(g, z, z2, mpp, y, false); g.globalAlpha = 1; if (PW > .004) PR.push(y, z, z2, mpp); }   /* high up the maps' grey road line still reads (v45) */
      /* the asphalt up close: grain you can feel (only very low, only on the road) */
      if (!PLAN && cam.y < 9 && t < 46) { var ex = 3.9, xl = PX + (-ex - cam.x) / mpp, xr = PX + (ex - cam.x) / mpp;
        ASPH.setTransform(new DOMMatrix([.01 / mpp, 0, 0, 1, PX - cam.x / mpp, y - ((z * 100) % 256)]));
        g.globalAlpha = (run.v === 'M' ? .3 : .55) * (1 - ss(28, 46, t)) * (1 - ss(5, 9, cam.y)); g.fillStyle = ASPH; g.fillRect(Math.max(0, xl), y, Math.min(CW, xr) - Math.max(0, xl), 1); g.globalAlpha = 1; }
      var dist = t * Math.sqrt(1 + (s / F_) * (s / F_)), k = 1 - fogK(dist), md = 1;
      if (AIR > 0) { var rdy = den / Math.sqrt(1 + (s / F_) * (s / F_)); k = lerp(k, 1 - Math.exp(-.0222 * Math.max(0, dist - 3.9)), AIR);   /* v46 (air): hero-real's haze, */
        md = lerp(1, Math.sqrt(lerp(1, .3, ss(0, .5, rdy))), AIR); }                                                      /* fitted to its plate; darker where one looks down (its fogIn) */
      if (last === null || Math.abs(k - last) > .02 || Math.abs(md - lastM) > .02 || y >= CH - 1) { stops.push([y, k, md]); last = k; lastM = md; }
    }
    if (PR.length) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = PW;   /* v46: the wet sheen, as the plate sees it, grows as we come down */
      for (var pr = 0; pr < PR.length; pr += 4) rowPlan(g, PR[pr + 1], PR[pr + 2], PR[pr + 3], PR[pr], true);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; PR.length = 0; }
    if (stops.length > 1) { var y1 = stops[0][0], y2 = stops[stops.length - 1][0] + 1, fg = g.createLinearGradient(0, y1, 0, y2);
      stops.forEach(function (st) { var fc = st[2] === 1 ? FOG : [Math.round(FOG[0] * st[2]), Math.round(FOG[1] * st[2]), Math.round(FOG[2] * st[2])];
        fg.addColorStop(cl((st[0] - y1) / (y2 - y1), 0, 1), 'rgba(' + fc + ',' + st[1].toFixed(3) + ')'); });
      g.fillStyle = fg; g.fillRect(0, y1, CW, y2 - y1); }
    return y0;
  }
  function roadDetail(g, a) {         /* the landing road, sharp, when we are low: edge lines and the dashed centre */
    if (a <= .01) return;
    var isC = run && (run.v === 'C' || run.v === 'M'), isM = run && run.v === 'M'; function bx(z) { var d = z - ZF; return isC && d > 0 ? .00018 * d * d : 0; }
    function quad(x0, x1, za, zb, col, al) { var ba = bx(za), bb = bx(zb), p1 = proj(ba + x0, 0, za), p2 = proj(ba + x1, 0, za), p3 = proj(bb + x1, 0, zb), p4 = proj(bb + x0, 0, zb); if (!p1 || !p2 || !p3 || !p4) return;
      var f = fogK(Math.hypot((za + zb) / 2 - cam.z, cam.y)) * (PLAN ? 1 - pcov((za + zb) / 2) : 1); if (f < .02) return;
      g.globalAlpha = al * a * f; g.fillStyle = col; g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.lineTo(p3[0], p3[1]); g.lineTo(p4[0], p4[1]); g.closePath(); g.fill(); }
    var z0 = Math.max(cam.z + .6, -1600), z, step;
    var ea = isC ? 3.27 : 3.75, e0 = isC ? 3.14 : 3.5, e1 = isC ? 3.26 : 3.62;
    for (z = z0; z < cam.z + 520; z += step) { step = Math.max(1.5, (z - cam.z) * .14);
      quad(-ea, ea, z, z + step + .3, isM ? '#161618' : '#1f2022', .85);
      quad(-e1, -e0, z, z + step + .3, '#c9c8c0', isM ? .42 : .62); quad(e0, e1, z, z + step + .3, '#c9c8c0', isM ? .42 : .62); }
    if (isC && HPs && HPs.z0 > 1) { var q0 = HPs.z0, dP = q0 * .32, k0 = Math.floor((ZF + q0 * .97 - (cam.z + 360)) / dP), k1 = Math.ceil((ZF + q0 * .97 - z0) / dP);   /* the hero's own worn dash */
      for (var kk = k0; kk <= k1; kk++) { var ze = ZF + q0 * .97 - kk * dP, zs = ze - dP * .25, zr = ze - ZF; if (zr > q0 * .985 && zs - ZF < HPs.zf + .3) continue; if (ze > z0) quad(-.06, .06, Math.max(zs, z0), ze, '#d8d6cc', isM ? .5 : .7); } }
    else for (z = Math.floor(z0 / 12) * 12; z < cam.z + 360; z += 12) quad(isC ? -.06 : -.07, isC ? .06 : .07, z, z + 3, '#d8d6cc', .7);
    g.globalAlpha = 1;
  }
  function spr(g, im, x, y, r, al) { if (al < .01 || r < .2) return; g.globalAlpha = Math.min(1, al); g.drawImage(im, x - r, y - r, 2 * r, 2 * r); }
  function lights(g, T, haz) {
    g.globalCompositeOperation = 'lighter';
    var low = cam.y < 30;
    var air = MOP.air && run.v === 'M', CR = Math.max(1.3, F_ * .003);
    (air ? litH() : LIT).forEach(function (l) { var p = proj(l[0], air ? 8.38 : 9, l[1]); if (!p) return; var d = p[2], f = fogL(d); if (f < .01) return;
      var r = cl(F_ * 1.1 / d, .7, 60), a = f * (.55 + .45 * ss(.7, 3, r));
      spr(g, SPR.na, p[0], p[1], r * 9, a * .55); spr(g, SPR.na, p[0], p[1], r * 2.2, a);
      if (AIR > .004) { var ek = AIR * Math.exp(-(d - 375) / 70);   /* v46: the lamp's hot core and its bloom, as the plate shows them (fitted to it) */
        spr(g, SPR.na, p[0], p[1], CR * 14.4, ek * KHALO); for (var ca = ek * KCORE; ca > .01; ca -= 1) spr(g, SPR.core, p[0], p[1], CR, Math.min(1, ca)); }
      if (low && Math.abs(l[0]) < 12) { var q = proj(l[0] * .6, 0, l[1]), q2 = proj(l[0] * .6, 0, l[1] - Math.min(60, d * .6));          /* wet road: the long reflection */
        if (q && q2) { g.globalAlpha = a * .35; g.save(); g.translate(q[0], q[1]); g.scale(Math.max(1, r * .9) / 8, Math.max(2, q2[1] - q[1]) / 64); g.drawImage(SPR.na, -8, 0, 16, 64); g.restore(); } } });
    if (!(run.v === "M" && FIELDV())) HOUSES.forEach(function (hs, i) { if (!hs[5]) return;   /* v48q: no lit windows on the land either */ var p = proj(hs[0], 2.5, hs[1]); if (!p) return; var f = fogL(p[2]); var r = cl(F_ * .5 / p[2], .45, 14);
      spr(g, SPR.warm, p[0], p[1], r * 3.2, f * .75); });
    /* cars: two white eyes ahead, two red behind, and the beam on the asphalt (v46: traffic9.js draws them, in heroM) */
    if (!MOP.traffic) carsOn().forEach(function (c) { var s = c.s0 + c.dir * c.v * T, q = onLine(c.pl, s), dl = Math.hypot(q[2], q[3]) || 1, fx = q[2] / dl * c.dir, fz = q[3] / dl * c.dir;
      var sx = -fz, sz = fx, off = 1.9;                         /* keep right */
      var cx = q[0] + sx * off, cz = q[1] + sz * off, p0 = proj(cx, 1, cz); if (!p0) return; var d = p0[2], f = fogL(d); if (f < .01) return;
      var tox = cam.x - cx, toz = cam.z - cz, facing = (tox * fx + toz * fz) / (Math.hypot(tox, toz) || 1), r = cl(F_ * .35 / d, .5, 30);
      [[9, 7, .30], [20, 12, .22], [34, 15, .12]].forEach(function (k) { var b = proj(cx + fx * k[0], 0, cz + fz * k[0]); if (b) spr(g, SPR.soft, b[0], b[1], cl(F_ * k[1] / d, 1, 320), f * k[2]); });
      [[-.75], [.75]].forEach(function (o) { var hx = cx + sx * o[0], hz = cz + sz * o[0];
        var pf = proj(hx + fx * 2.2, .7, hz + fz * 2.2), pr = proj(hx - fx * 2.2, .8, hz - fz * 2.2);
        if (pf) spr(g, SPR.wh, pf[0], pf[1], r * (2.4 + 3 * cl(facing, 0, 1)), f * (.45 + .55 * cl(facing + .3, 0, 1)));
        if (pr) spr(g, SPR.red, pr[0], pr[1], r * 2.2, f * (.35 + .5 * cl(-facing + .3, 0, 1))); }); });
    if (haz) hazards(g, T);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  function blink(T) { if (W.__kl2BlinkOn != null) return +W.__kl2BlinkOn; if (run && run.hold) return 0;   /* v48l: while the first frame is held the canvas lamps stay dark — the live overlay blinks all four */
    if (run && !run.calm && run.w0) T = (performance.now() - run.w0) / 1000;
    var P = 1 / HZF, t = ((T % P) + P) % P, on = P * .5;   /* v48j: a flasher relay and a filament — current on for half the cycle: the bulb comes up in ~40 ms
       (1 − e^(−t/14 ms)), and when the relay opens it does not snap off: it dies in an afterglow (e^(−t/55 ms)) */
    if (t < on) return 1 - Math.exp(-t / .014); var a = 1 - Math.exp(-on / .014); return a * Math.exp(-(t - on) / .055); }
  var HZF = 1.4;   /* v48j: hazard flasher — 84 flashes a minute (UNECE R48: 90 ± 30 per minute), the rate of a typical car */
  function hazards(g, T) { var on = blink(T); if (on < .01) return;
    [[-.78, 0], [.78, 0], [-.74, 4.45], [.74, 4.45]].forEach(function (o, i) { var p = proj(CAR.x + o[0], i < 2 ? .9 : .72, CAR.z + o[1]); if (!p) return;
      var d = p[2], f = fogL(d), r = cl(F_ * .16 / d, 1.3, 34), rear = i < 2; if (!rear && cam.y < 12) return;
      spr(g, SPR.amb, p[0], p[1], r * 6.5, f * on * .5); spr(g, SPR.amb, p[0], p[1], r * 2.6, f * on);
      if (rear && r > 3) { g.globalAlpha = f * on * cl((r - 3) / 12, 0, .5); g.drawImage(SPR.sAmb, p[0] - r * 14, p[1] - r * .5, r * 28, r); }
      if (cam.y < 20) { var q = proj(CAR.x + o[0] * .9, 0, CAR.z + o[1] - .4), q2 = proj(CAR.x + o[0] * .9, 0, CAR.z + o[1] - Math.min(14, d * .5));   /* on the wet asphalt */
        if (q && q2 && rear) { g.globalAlpha = f * on * .42; g.save(); g.translate(q[0], q[1]); g.scale(Math.max(1, r) / 8, Math.max(2, q2[1] - q[1]) / 64); g.drawImage(SPR.amb, -8, 0, 16, 64); g.restore(); } } });
    pools(g, on);
  }
  /* the car, read the way one reads a car at night: by its lights, its shine and its shape against our headlights */
  function car(g, T, L) {
    var c = CAR, P = function (x, y, z) { return proj(c.x + x, y, c.z + z); };
    var r0 = P(0, .7, 0); if (!r0 || r0[2] > 900) return; var f = fogK(r0[2]);
    var on = blink(T), lit = L * f, amb = .06 + .05 * on;
    /* shadow under and ahead (our light throws it forwards) */
    var s1 = P(-1.02, 0, -.2), s2 = P(1.02, 0, -.2), s3 = P(1.25, 0, 7.5), s4 = P(-1.25, 0, 7.5);
    if (s1 && s2 && s3 && s4 && run.v !== 'M') { g.globalAlpha = .75 * f * CA; g.fillStyle = '#060607'; g.beginPath(); g.moveTo(s1[0], s1[1]); g.lineTo(s2[0], s2[1]); g.lineTo(s3[0], s3[1]); g.lineTo(s4[0], s4[1]); g.fill(); g.globalAlpha = CA; }
    var side = cam.x < c.x - .9 ? -1 : cam.x > c.x + .9 ? 1 : 0;
    function poly(pts, fill) { var q = pts.map(function (p) { return P(p[0], p[1], p[2]); }); if (q.some(function (x) { return !x; })) return null;
      g.beginPath(); g.moveTo(q[0][0], q[0][1]); for (var i = 1; i < q.length; i++) g.lineTo(q[i][0], q[i][1]); g.closePath(); g.fillStyle = fill; g.fill(); return q; }
    var body = 'rgb(' + Math.round(10 + 34 * (amb + lit)) + ',' + Math.round(11 + 36 * (amb + lit)) + ',' + Math.round(13 + 40 * (amb + lit)) + ')';
    var bodyD = 'rgb(' + Math.round(7 + 14 * (amb + lit * .5)) + ',' + Math.round(7 + 15 * (amb + lit * .5)) + ',' + Math.round(9 + 17 * (amb + lit * .5)) + ')';
    if (side) { var sx = side * .9;      /* the visible flank, receding */
      poly([[sx, .28, 0], [sx, .98, 0], [sx * .97, 1.0, 3.4], [sx * .96, .78, 4.5], [sx * .96, .3, 4.5]], bodyD);
      poly([[sx * .74, 1.43, .55], [sx * .86, 1.0, .1], [sx * .86, 1.0, 2.9], [sx * .7, 1.42, 2.4]], '#050608'); }
    /* tyres */
    [[-.76], [.76]].forEach(function (o) { poly([[o[0] - .13, 0, .7], [o[0] + .13, 0, .7], [o[0] + .13, .34, .7], [o[0] - .13, .34, .7]], '#030304'); });
    /* the rear: bumper, boot, shoulders, roof */
    var rear = [[-.86, .24, 0], [.86, .24, 0], [.9, .56, 0], [.89, .95, .04], [.8, 1.0, .1], [.66, 1.42, .6], [0, 1.46, .64], [-.66, 1.42, .6], [-.8, 1.0, .1], [-.89, .95, .04], [-.9, .56, 0]];
    var q = poly(rear, body); if (!q) return;
    if (run.v === 'M') { var db = P(0, .24, 0), dm = P(0, 1.0, .1); if (db && dm) {   /* M: road dirt, heavy on the bumper, thinning up the tailgate */
      var dg = g.createLinearGradient(0, db[1], 0, dm[1]); dg.addColorStop(0, 'rgba(52,40,26,.62)'); dg.addColorStop(.45, 'rgba(46,36,24,.3)'); dg.addColorStop(1, 'rgba(46,36,24,.06)'); g.fillStyle = dg; g.fill(); } }
    /* the light from our headlights falls on its lower half: a soft warm pool across the boot and bumper */
    var mid = P(0, .55, -.02), top = P(0, 1.4, .6);
    if (mid && top) { var bot = P(0, .24, 0), gr = g.createLinearGradient(0, bot ? bot[1] : mid[1], 0, top[1]);    /* our light: strongest low on the bumper, dying up the boot */
      gr.addColorStop(0, 'rgba(255,240,220,' + (.075 * lit).toFixed(3) + ')'); gr.addColorStop(.45, 'rgba(255,240,220,' + (.03 * lit).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,240,220,0)');
      g.fillStyle = gr; g.globalCompositeOperation = 'lighter'; g.fill();
      var hx = P(0, .62, -.01), hr = Math.abs(mid[1] - top[1]) * 1.3;        /* the hot spot where both beams overlap */
      if (hx) { var g2 = g.createRadialGradient(hx[0], hx[1], 0, hx[0], hx[1], hr); g2.addColorStop(0, 'rgba(255,246,232,' + (.05 * lit).toFixed(3) + ')'); g2.addColorStop(1, 'rgba(255,246,232,0)'); g.fillStyle = g2; g.fill(); }
      g.globalCompositeOperation = 'source-over'; }
    /* rear window: black glass with one cold highlight along its top */
    var w = poly([[-.62, 1.37, .56], [.62, 1.37, .56], [.76, 1.03, .16], [-.76, 1.03, .16]], '#040507');
    if (w) { g.strokeStyle = 'rgba(190,205,225,' + (.22 * (amb * 3 + lit)).toFixed(3) + ')'; g.lineWidth = Math.max(.6, Math.abs(w[0][1] - w[3][1]) * .05);
      g.beginPath(); g.moveTo(w[0][0], w[0][1] + g.lineWidth); g.lineTo(w[1][0], w[1][1] + g.lineWidth); g.stroke(); }
    /* the crease under the window and the bumper line catch the light */
    function line(a, b, al, wd) { var p1 = P(a[0], a[1], a[2]), p2 = P(b[0], b[1], b[2]); if (!p1 || !p2) return; g.strokeStyle = 'rgba(235,238,245,' + al.toFixed(3) + ')';
      g.lineWidth = Math.max(.5, wd * F_ / p1[2]); g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.stroke(); }
    line([-.84, .97, .05], [.84, .97, .05], .10 + .35 * lit, .012); line([-.88, .56, 0], [.88, .56, 0], .06 + .30 * lit, .01);
    /* plate: a lit white field and its blue strip; the characters are a blur at this distance — no letters drawn */
    var pl = poly([[-.26, .55, -.01], [.26, .55, -.01], [.26, .67, -.01], [-.26, .67, -.01]], 'rgb(' + Math.round(70 + 150 * cl(lit + .25, 0, 1)) + ',' + Math.round(70 + 150 * cl(lit + .25, 0, 1)) + ',' + Math.round(66 + 140 * cl(lit + .25, 0, 1)) + ')');
    if (pl && run && (run.v === 'C' || run.v === 'M')) estPlate(g, P, cl(lit + .25, 0, 1));
    else if (pl) { poly([[-.26, .55, -.012], [-.215, .55, -.012], [-.215, .67, -.012], [-.26, .67, -.012]], '#1b3d8f'); g.globalAlpha = .28; poly([[-.18, .585, -.012], [.22, .585, -.012], [.22, .635, -.012], [-.18, .635, -.012]], '#2a2a2a'); g.globalAlpha = 1; }
    /* tail lamps: dark red glass, the amber segment blinks; reflectors glow back at our headlights */
    [-1, 1].forEach(function (sg) {
      var tl = poly([[sg * .58, .86, .02], [sg * .88, .86, .03], [sg * .87, .98, .05], [sg * .6, .97, .04]], 'rgb(' + Math.round(60 + 80 * lit) + ',8,10)');
      var am = poly([[sg * .6, .875, .021], [sg * .7, .875, .022], [sg * .7, .955, .03], [sg * .6, .955, .03]], 'rgb(' + Math.round(40 + 215 * on) + ',' + Math.round(18 + 120 * on) + ',' + Math.round(4 + 6 * on) + ')');
      poly([[sg * .7, .36, -.01], [sg * .83, .36, -.01], [sg * .83, .41, -.01], [sg * .7, .41, -.01]], 'rgb(' + Math.round(90 + 165 * lit) + ',' + Math.round(12 + 30 * lit) + ',10)');
    });
    g.globalAlpha = 1;
  }
  /* the Estonian plate (520 × 110 mm): white field, black «247 KAH», the blue EU band with its ring of stars and «EST» */
  function estPlate(g, P, lum) {
    var a = P(-.26, .67, -.013), b = P(.26, .67, -.013), c = P(-.26, .55, -.013); if (!a || !b || !c) return;
    var wpx = Math.hypot(b[0] - a[0], b[1] - a[1]); if (wpx < 3) return; var al = g.globalAlpha;
    g.save(); g.setTransform((b[0] - a[0]) / 520, (b[1] - a[1]) / 520, (c[0] - a[0]) / 110, (c[1] - a[1]) / 110, a[0], a[1]);
    var v = Math.round(120 + 128 * lum); g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v - 6) + ')'; g.fillRect(0, 0, 520, 110);
    g.fillStyle = 'rgb(' + Math.round(10 + 20 * lum) + ',' + Math.round(40 + 50 * lum) + ',' + Math.round(110 + 70 * lum) + ')'; g.fillRect(0, 0, 50, 110);
    if (wpx > 14) { g.fillStyle = 'rgb(' + Math.round(150 + 105 * lum) + ',' + Math.round(130 + 90 * lum) + ',20)';
      for (var i = 0; i < 12; i++) { var an = i / 12 * 2 * PI; g.beginPath(); g.arc(25 + Math.cos(an) * 13, 33 + Math.sin(an) * 13, 2.6, 0, 2 * PI); g.fill(); }
      g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.font = 'bold 25px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EST', 25, 84);
      g.fillStyle = '#0b0b0c'; g.font = 'bold 82px "Arial Narrow", Arial, Helvetica, sans-serif'; var tw = g.measureText('247 KAH').width, sc = Math.min(1, 440 / (tw || 1));
      g.save(); g.translate(285, 58); g.scale(sc, 1); g.fillText('247 KAH', 0, 3); g.restore(); }
    else { g.fillStyle = 'rgba(20,20,22,.45)'; g.fillRect(90, 38, 380, 36); }
    g.strokeStyle = 'rgba(10,10,12,.85)'; g.lineWidth = 5; g.strokeRect(2.5, 2.5, 515, 105);
    g.restore(); g.globalAlpha = al; }
  function headBeam(g, a) {     /* our own headlights on the road ahead, with an honest inverse-square fall-off */
    if (a < .01) return; g.globalCompositeOperation = 'lighter';
    for (var k = 0; k < 7; k++) { var z = cam.z + 4 + k * k * 1.6, p = proj(cam.x, 0, z); if (!p) continue; var w = proj(cam.x + 2.6 + k * .5, 0, z);
      var rx = w ? Math.abs(w[0] - p[0]) : 10; spr(g, SPR.soft, p[0], p[1], rx, a * .22 / (1 + k * .45)); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  /* ── C: the hero's camera, read from the page (same maths as hero-fog.js layout()) ────────── */
  function heroParams() {
    var w = H.clientWidth || innerWidth, h = innerHeight, r = { vx: w / 2, hy: h * .3, F: .8 * w, camH: 4, z0: 0, zf: 0, top: 0, left: 0, fA: h * .9, fB: h, wd: w, scr: 0 };
    try { var hero = D.querySelector('.hero'); if (!hero || !hero.clientWidth) return r;
      var hb = hero.getBoundingClientRect(), hw = hero.clientWidth, hh = hero.clientHeight, RC = W.RW_CFG || {}, yb, hf, big = 6;
      var land = W.matchMedia ? W.matchMedia('(orientation:landscape) and (min-width:640px)').matches : false, narrow = hw < 1000 && !(land && innerHeight >= 560);
      var bx = hero.querySelector('.hgates--onroad.is-road--tall'), bw = hero.querySelector('.hgates--onroad.is-road');
      if (narrow && bx && bx.clientHeight > 100) { var st = bx.getBoundingClientRect().top - hb.top, S = bx.clientHeight;
        r.hy = st + (+bx.dataset.hy || -(RC.tallVp || 1.1) * S); yb = st + S; r.vx = hw / 2; hf = innerWidth > innerHeight * 1.2 ? .5 : (RC.tallHalf || .61); big = 60; r.fA = yb - S * .04; r.fB = Math.min(hh, yb + 90); }
      else if (narrow) { r.hy = Math.max(75, hh * .12); yb = hh * .35; r.vx = hw * .54; hf = .52; r.fA = hh * .28; r.fB = hh * .35; }
      else { r.hy = W.__kahHz ? W.__kahHz(hero, hh) : Math.max(150, hh * .3); yb = hh; r.vx = hw * .66; hf = .3; r.fA = hh * .9; r.fB = hh * .995; }
      var scr = hero.querySelector('.scrim'); r.scr = scr && getComputedStyle(scr).backgroundImage.indexOf('gradient') >= 0 ? 1 : 0; r.wd = hw;
      if (bw) { r.z0 = +bw.dataset.z0 || 0; r.zf = +bw.dataset.zf || 0; }
      r.F = .8 * hw; r.top = hb.top; r.left = hb.left; r.camH = Math.max(1.2, Math.min(big, 3.5 * (yb - r.hy) / (hf * hw)));
    } catch (e) {}
    return r; }
  var HP = null, HPs = null, HPt = 0, PC = null;
  /* one camera path: clamped cubic splines (C2) through a few poses, driven by a C2 time warp (gentle start, gentle settle) */
  function csp(T, Y, d0, dn) { var n = T.length - 1, h = [], a = [], b = [], c = [], r = [], M = [], i;
    for (i = 0; i < n; i++) h[i] = T[i + 1] - T[i];
    for (i = 0; i <= n; i++) { a[i] = i ? h[i - 1] : 0; c[i] = i < n ? h[i] : 0; b[i] = 2 * ((i ? h[i - 1] : 0) + (i < n ? h[i] : 0));
      r[i] = 6 * ((i < n ? (Y[i + 1] - Y[i]) / h[i] : dn) - (i ? (Y[i] - Y[i - 1]) / h[i - 1] : d0)); }
    for (i = 1; i <= n; i++) { var m = a[i] / b[i - 1]; b[i] -= m * c[i - 1]; r[i] -= m * r[i - 1]; }
    M[n] = r[n] / b[n]; for (i = n - 1; i >= 0; i--) M[i] = (r[i] - c[i] * M[i + 1]) / b[i];
    return function (t) { var k = 0; t = cl(t, T[0], T[n]); while (k < n - 1 && t > T[k + 1]) k++; var hk = h[k], A = (T[k + 1] - t) / hk, B = 1 - A;
      return A * Y[k] + B * Y[k + 1] + ((A * A * A - A) * M[k] + (B * B * B - B) * M[k + 1]) * hk * hk / 6; }; }
  function S5(x) { x = cl(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); }
  function I5(x) { x = cl(x, 0, 1); return x * x * x * x * (x * (x - 3) + 2.5); }          /* ∫₀ˣ S5 */
  var WC = { a0: .55, tr: .8, te: 5.4 };                                                    /* start at 55 % pace, full pace by .8 s; path time te */
  function warpC(t, T) { var a0 = WC.a0, tr = WC.tr, base = a0 * tr + (1 - a0) * tr * .5, ts = 2 * (WC.te - base + tr - .5 * T);
    if (t <= 0) return 0; if (t < tr) return a0 * t + (1 - a0) * tr * I5(t / tr); if (t < ts) return base + t - tr;
    var X = cl((t - ts) / (T - ts), 0, 1); return base + ts - tr + (T - ts) * (X - I5(X)); }
  function mkPathC(camH) { var T = [0, 1.3, 2.1, 2.8, 3.35, 3.8, 4.1, 4.4, WC.te], L = Math.log;
    return { camH: camH,
      z: csp(T, [540, ZC + 2, ZC - 38, ZC - 23, ZC - 10, ZC - 2.2, ZC + 1.6, ZC + 5.2, ZF], -110, 6),
      lh: csp(T, [L(560), L(175), L(48), L(11), L(3), L(1.45), L(1.32), L(1.5), L(camH)], -.45, .6),
      p: csp(T, [PI / 2 - .002, 1.40, .80, .34, .13, .045, .014, .004, 0], -.12, 0) }; }

  /* ── timelines ─────────────────────────────────────────────────────────────────────────── */
  var TL = {
    A: { dur: 5.4, cam: function (t) {
      var p = t / 4.75, e = eio(p), h = Math.exp(lerp(Math.log(560), Math.log(1.35), eio(cl((t - .25) / 4.35, 0, 1))));
      var tilt = ss(.3, .97, e), pitch = lerp(PI / 2 - .002, .045, tilt), zT = lerp(600, 31, eio(cl(t / 4.6, 0, 1)));
      cam.y = h; cam.p = pitch; cam.x = lerp(-40, 0, ss(0, .9, e)) + Math.sin(t * 1.7) * .02 * h / 50; cam.z = zT - h / Math.tan(pitch) + Math.max(0, t - 4.6) * 6;
      cam.roll = lerp(.05, 0, ss(.05, .85, e)); return { detail: ss(60, 12, h), beam: 0, car: 0, haz: false }; } },
    B: { dur: 6.4, cam: function (t) {
      var e = eio(cl((t - .2) / 3.9, 0, 1)), h = Math.exp(lerp(Math.log(430), Math.log(1.3), e));
      var pitch = lerp(PI / 2 - .002, .04, ss(.28, .98, e));
      var al = lerp(pitch * .9, Math.atan(1.3 / 22), ss(.85, 1, e)), D = Math.max(22, h / Math.tan(Math.max(.02, al)));   /* the car stays in frame, we only ever close in */
      var x = lerp(CAR.x - 6, 1.1, ss(0, .7, e)), z = CAR.z - D, y = h;
      var a = ss(4.1, 5.35, t);                        /* the glide into the driver's seat */
      if (a > 0) { var aa = eio(a); x = lerp(1.1, CAR.x - .38, aa); z = lerp(CAR.z - 22, CAR.z + 1.6, aa); y = lerp(1.3, 1.16, aa); pitch = lerp(.04, .03, aa); }
      var po = eio(ss(5.35, 6.25, t));                  /* first person: we pull off the shoulder onto the road — the home page's view */
      if (po > 0) { x = lerp(CAR.x - .38, 0, po); y = lerp(1.16, 1.35, po); pitch = lerp(.03, .045, po); }
      cam.x = x + Math.sin(t * 2.3) * .006; cam.y = y; cam.p = pitch; cam.z = z + Math.max(0, t - 5.35) * 4 * (.3 + po); cam.roll = lerp(.04, 0, ss(.1, .8, e));
      var inside = ss(-.6, .25, Math.min(cam.z - CAR.z, 2 - 3 * po)) * (1 - ss(.5, 1, po));       /* 0 behind the car, 1 once we are in it */
      return { detail: ss(60, 12, h), beam: ss(14, 3, h) * (1 - inside) * (po > 0 ? 0 : 1), car: po > 0 ? 0 : 1 - inside, haz: true, inside: inside, through: po > 0 ? 0 : 1 - ss(1.2, 7.5, CAR.z - cam.z) * (1 - inside) - inside * ss(.4, 1.6, cam.z - CAR.z), near: ss(3.5, 8, CAR.z - cam.z) };   /* close up we dive into its dark, lit only by the blinks */ } },
    C: { dur: 6.3, cam: function (t) {
      var hp = HPs || (HPs = heroParams()); if (!PC || Math.abs(PC.camH - hp.camH) > 1e-4) PC = mkPathC(hp.camH);
      var u = warpC(t, this.dur), k = CW / (H.clientWidth || innerWidth), e = S5(u / 2.6);
      cam.x = -40 * (1 - S5(u / 2.4)); cam.y = Math.exp(PC.lh(u)); cam.z = PC.z(u); cam.p = PC.p(u); cam.roll = .05 * (1 - S5(u / 2.2));
      F_ = Math.exp(lerp(Math.log(FA), Math.log(hp.F * k), e)); PX = lerp(CW / 2, (hp.vx + hp.left) * k, e); PY = lerp(CH / 2, (hp.hy + hp.top) * k, e);   /* lens shift onto the hero's */
      FOGM = 1 + 1.4 * S5((u - 4.2) / 1.2);
      var dz = cam.z - CAR.z;
      return { detail: ss(60, 12, cam.y), beam: ss(16, 3, cam.y) * (1 - ss(-1.5, .4, dz)), car: 1 - ss(-2.4, -.5, dz), haz: true, near: 1,
        inside: ss(-.6, .6, dz) * (1 - ss(3.6, 5.2, dz)), through: .9 * ss(-4.6, -.6, dz) * (1 - ss(3.6, 5.6, dz)), u: u }; } }
  };
  W.__kload2.camAt = function (t) { if (!run || (run.v !== 'C' && run.v !== 'M')) return null; var st = TL[run.v].cam(t); return { x: cam.x, y: cam.y, z: cam.z, p: cam.p, roll: cam.roll, u: st.u, hero: st.hero, ov: st.ov, F: F_, PX: PX, PY: PY, CW: CW, CH: CH, k: CW / (H.clientWidth || innerWidth), hp: HPs }; };

  /* ── M «Итог»: R's camera path, ported 1:1 from kload5.js (pose, lens, the paced clock) ──────────────────────────────
     u ∈ [0,1] is progress along z; every channel but z reaches the hero's value at the lock ZL = ZF − 16 and stays; then the
     camera only glides forward, ~2.5 m above the car's roof line, 3 m left of the car, and stops in the hero camera.
     The pitch-only renderer takes R's yaw as a lens shift (−F·tan(ψ·cos p)) plus a roll (−ψ·sin p): ≤ 1 % off, first second only. */
  var CAR_M = { x: 3.0, z: 272.0 }, MZ0 = -260, MZL = ZF - 16, MH0 = 480, MUL = (MZL - MZ0) / (ZF - MZ0), MP0 = 52 * PI / 180, MTP = 6.25, MDUR = 6.55;
  var MSEG = [1.25, 2.05, 1.5, 1.45], MO = {}, MPX = 0, MPY = 0, PSPR = null, MUCALM = (CAR_M.z - 14 - MZ0) / (ZF - MZ0);
  function mSwoop(d) { return Math.pow(d, 1.6) * Math.pow(d * d / (d * d + 400), .7); }
  var MSW1 = mSwoop(MZL - MZ0);
  function mPose(u, o) {
    var hp = HPs, k = CW / (H.clientWidth || innerWidth), FAm = .5 * Math.max(CW, CH * 1.1) / Math.tan(32 * PI / 180);
    var z = MZ0 + (ZF - MZ0) * u, s = cl((z - MZ0) / (MZL - MZ0), 0, 1), ch = hp.camH;
    var h = ch + (MH0 - ch) * mSwoop(Math.max(0, MZL - z)) / MSW1, x = -60 * Math.pow(1 - s, 3);
    var dc = Math.atan2(h - .8, Math.max(2, CAR_M.z - z)), dj = Math.atan2(h, 660 - z);
    o.x = x; o.y = h; o.z = z; o.pitch = lerp(MP0, (dc + dj) * .5 * (1 - S5((s - .7) / .3)), S5(s / .55));
    o.yaw = Math.atan2(5 - x, 640) * (1 - S5((s - .55) / .45)); o.roll = .042 * (1 - S5(s / .85));
    var e = S5((s - .08) / .84);
    o.F = Math.exp(lerp(Math.log(FAm), Math.log(hp.F * k), e)); o.PX = lerp(CW / 2, (hp.vx + hp.left) * k, e); o.PY = lerp(CH / 2, (hp.hy + hp.top) * k, e);
    if (MOP.tl && W.__kahTL) { var tp = W.__kahTL.pos, kk = .03, cap = Math.atan2(h - tp[1], Math.hypot(tp[0] - x, tp[2] - z)) + Math.atan(Math.max(CH * .05, o.PY - CH * .11) / o.F);   /* M3/M4: the junction's light never leaves the frame (a soft cap on the dive) */
      o.pitch = lerp(-kk * Math.log(Math.exp(-o.pitch / kk) + Math.exp(-cap / kk)), o.pitch, S5((s - .8) / .2)); }
    return o; }
  function mBasis(c) { var cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
    var f = [sy * cp, -sp, cy * cp], r0 = [cy, 0, -sy], u0 = [f[1] * r0[2] - f[2] * r0[1], f[2] * r0[0] - f[0] * r0[2], f[0] * r0[1] - f[1] * r0[0]], cr = Math.cos(c.roll), sr = Math.sin(c.roll);
    return { f: f, r: [r0[0] * cr + u0[0] * sr, r0[1] * cr + u0[1] * sr, r0[2] * cr + u0[2] * sr], u: [u0[0] * cr - r0[0] * sr, u0[1] * cr - r0[1] * sr, u0[2] * cr - r0[2] * sr] }; }
  function mProj(c, b, X) { var d = [X[0] - c.x, X[1] - c.y, X[2] - c.z], zv = d[0] * b.f[0] + d[1] * b.f[1] + d[2] * b.f[2]; if (zv < .3) return null;
    return [c.PX + c.F * (d[0] * b.r[0] + d[1] * b.r[1] + d[2] * b.r[2]) / zv, c.PY - c.F * (d[0] * b.u[0] + d[1] * b.u[1] + d[2] * b.u[2]) / zv]; }
  function mFlow(u, du) {               /* typical screen motion (css px per unit u) over the ground under a 9 × 7 grid (kload5 flowAt) */
    var a = mPose(u, {}), b = mPose(Math.min(1, u + du), {}), ba = mBasis(a), bb = mBasis(b), k = CW / (H.clientWidth || innerWidth), sw = 0, sl = 0;
    for (var gx = 1; gx <= 9; gx++) for (var gy = 1; gy <= 7; gy++) {
      var sx = (CW * gx / 10 - a.PX) / a.F, sy = (CH * gy / 8 - a.PY) / a.F, r = [ba.f[0] + ba.r[0] * sx - ba.u[0] * sy, ba.f[1] + ba.r[1] * sx - ba.u[1] * sy, ba.f[2] + ba.r[2] * sx - ba.u[2] * sy];
      var wt = ss(.004, .03, -r[1] / Math.hypot(r[0], r[1], r[2])); if (wt <= 0) continue;
      var tt = a.y / -r[1]; wt *= 1 - ss(2500, 5000, tt); if (wt <= 0) continue;
      var X = [a.x + r[0] * tt, 0, a.z + r[2] * tt], p0 = mProj(a, ba, X), p1 = mProj(b, bb, X); if (!p0 || !p1) continue;
      sw += wt; sl += wt * Math.log(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + 1e-9); }
    return sw > 0 ? Math.exp(sl / sw) / k / (Math.min(1, u + du) - u) : 0; }
  function mkWarpM() {                  /* u(t): du/dt = V·env(t)·w(u)/flow(u) — kload5 mkWarp, same aims, same 2× cap */
    var N = 400, fl = new Float64Array(N + 1), hu = new Float64Array(N + 1), i, o = {};
    for (i = 0; i <= N; i++) { var uu = i / N; fl[i] = Math.max(2, mFlow(Math.min(uu, .9995), .0012)); hu[i] = mPose(uu, o).y; }
    var B = [0, 0, 0, MUL]; for (i = 0; i <= N; i++) { if (hu[i] > 250) B[1] = i / N; if (hu[i] > 30) B[2] = i / N; }
    var lw = [0, 0, 0, 0], fw = new Float64Array(N + 1);
    function wAt(u) { var l = lw[0]; for (var k = 1; k < 4; k++) l += (lw[k] - lw[k - 1]) * S5((u - B[k]) / .2 + .5); return Math.exp(l); }
    function f(u) { var x = cl(u, 0, 1) * N, k = Math.min(N - 1, x | 0); return fw[k] + (fw[k + 1] - fw[k]) * (x - k); }
    function env(t) { var e = t < .9 ? .55 + .45 * S5(t / .9) : 1, te = 2.1; if (t > MTP - te) e *= 1 - S5((t - (MTP - te)) / te); return e; }
    function integ(Vv, rec, seg) { var u = 0, h = 1 / 240;
      for (var t = 0; t < MTP - 1e-9; t += h) { var k1 = Vv * env(t) / f(u), k2 = Vv * env(t + h) / f(u + k1 * h); u += .5 * (k1 + k2) * h; if (rec) rec.push(Math.min(1, u));
        if (seg) { var sg = u < B[1] ? 0 : u < B[2] ? 1 : u < B[3] ? 2 : 3; seg[sg] += h; } } return u; }
    function solve() { for (var q = 0; q <= N; q++) fw[q] = fl[q] / wAt(q / N);
      var lo = 1e-3, hi = 1e7; for (var k = 0; k < 50; k++) { var mid = Math.sqrt(lo * hi); if (integ(mid) < 1) lo = mid; else hi = mid; } return Math.sqrt(lo * hi); }
    for (var it = 0; it < 6; it++) { var Vv = solve(), seg = [0, 0, 0, 0]; integ(Vv, null, seg);
      for (i = 0; i < 4; i++) lw[i] += .85 * Math.log(Math.max(.05, seg[i]) / MSEG[i]);
      var lo = Math.min.apply(0, lw), rg = Math.max.apply(0, lw) - lo, cm = Math.log(2); if (rg > cm) for (i = 0; i < 4; i++) lw[i] = lo + (lw[i] - lo) * cm / rg;
      var m = lw[3]; for (i = 0; i < 4; i++) lw[i] -= m; }
    var tab = [0], Vf = solve(), sg2 = [0, 0, 0, 0]; integ(Vf, tab, sg2); W.__kload2.seg = sg2.map(function (x) { return +x.toFixed(2); });
    var last = tab[tab.length - 1]; for (i = 0; i < tab.length; i++) tab[i] /= last;
    return function (t) { var x = cl(t, 0, MTP) * 240, k = Math.min(tab.length - 2, x | 0); return Math.min(1, tab[k] + (tab[k + 1] - tab[k]) * (x - k)); }; }
  TL.M = { dur: MDUR, cam: function (t) {
    var hp = HPs || (HPs = heroParams()); if (!run.calm && !run.warp) run.warp = mkWarpM();
    var u = run.calm ? MUCALM : run.warp(Math.min(t, MTP)), o = mPose(u, MO), sp = Math.sin(o.pitch), cp = Math.cos(o.pitch);
    var th = o.roll - o.yaw * sp, sc = 1 + 3 * Math.abs(th);
    cam.x = o.x; cam.y = o.y; cam.z = o.z; cam.p = o.pitch; cam.roll = th; cam.sc = sc; MPX = o.PX; MPY = o.PY;
    F_ = o.F / sc; PX = o.PX - o.F * Math.tan(o.yaw * cp) / sc; PY = o.PY;
    FOGM = 1 + 1.4 * ss(40, 6, cam.y);
    var dz = cam.z - CAR_M.z;
    return { detail: ss(60, 12, cam.y), beam: 0, car: 1 - ss(4.6, 6, dz), haz: true, near: 1, inside: 0, through: 0, u: u, props: ss(80, 30, cam.y),
      ov: run.calm ? 0 : S5((t - (MTP - 1.9)) / 1.7), hero: run.calm || W.__kl2NoHero ? 0 : run.lw ? (run.hr0 ? S5((t - run.hr0) / .6) : 0) : MOP.road && PLAN ? S5((t - 5.45) / .6) : S5((t - 5.0) / .8),   /* v46: the same road all along, so the plate comes in only in the last metre */ fog2: run.calm || W.__kl2NoHero ? 0 : S5((t - 4.3) / 1.3) }; } };
  /* M: hero-real's roadside as fogged silhouettes, so nothing appears when its own frame takes over */
  function mkPropSpr() { var r = rnd(99), sp = [], bi = [], k, i;
    for (k = 0; k < 3; k++) { var c = mkCanvas(64, 192), g = c.getContext('2d'), n = 9 + k, pts = [];
      for (i = 1; i <= n; i++) { var t = i / n, y = 6 + t * 168, w = (3 + t * 26) * (.85 + r() * .3); pts.push([w, y], [w * .45, y + 3 - r() * 9]); }
      g.fillStyle = '#0a0b0b'; g.beginPath(); g.moveTo(32, 0); pts.forEach(function (p) { g.lineTo(32 + p[0], p[1]); });
      g.lineTo(33.5, 176); g.lineTo(33.5, 192); g.lineTo(30.5, 192); g.lineTo(30.5, 176);
      for (i = pts.length - 1; i >= 0; i--) g.lineTo(32 - pts[i][0] * (.9 + r() * .2), pts[i][1]); g.closePath(); g.fill(); sp.push(c); }
    for (k = 0; k < 2; k++) { var c2 = mkCanvas(64, 192), b = c2.getContext('2d'); b.strokeStyle = '#1a1b1b'; b.lineCap = 'round';
      (function br(x, y, a, len, wd, dp) { var x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; b.lineWidth = wd; b.beginPath(); b.moveTo(x, y); b.lineTo(x2, y2); b.stroke();
        if (dp < 4) { br(x2, y2, a - .3 - r() * .35, len * .7, wd * .6, dp + 1); br(x2, y2, a + .3 + r() * .35, len * .7, wd * .6, dp + 1); } })(32, 192, -PI / 2 + (k - .5) * .06, 62, 3.4, 0);
      bi.push(c2); }
    var c3 = mkCanvas(32, 64), s = c3.getContext('2d'); s.fillStyle = '#0a0b0b'; s.fillRect(14.5, 20, 3, 44);
    s.beginPath(); s.moveTo(16, 1); s.lineTo(31, 27); s.lineTo(1, 27); s.closePath(); s.fill();
    s.fillStyle = 'rgb(120,118,112)'; s.beginPath(); s.moveTo(16, 8); s.lineTo(26, 24); s.lineTo(6, 24); s.closePath(); s.fill();
    return { sp: sp, bi: bi, sg: c3 }; }
  function propsM(g, a) { if (a < .01 || !PSPR) return;
    for (var i = 0; i < PROPS_M.length; i++) { if (!MOP.trees && PROPS_M[i].t !== 2) continue; var p = PROPS_M[i], wz = ZF + p.z, wx = p.X + .00018 * p.z * p.z, b = proj(wx, 0, wz), tp = proj(wx, p.h, wz); if (!b || !tp) continue;
      var f = fogK(b[2]) * a, hp = b[1] - tp[1]; if (f < .01 || hp < 2) continue;
      var im = p.t === 0 ? PSPR.sp[p.c] : p.t === 1 ? PSPR.bi[p.c] : PSPR.sg, wp = hp * im.width / im.height;
      g.globalAlpha = f; g.drawImage(im, b[0] - wp / 2, tp[1], wp, hp); }
    g.globalAlpha = 1; }
  /* M: the hand-over — hero-real's own canvas, then the page's bottom fade and scrim (as kload5's uOv / uSc) */
  function blitEl(g, el, k, a) { if (!el || !(a > .002) || !(el.width > 1)) return; var r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
    g.globalAlpha = Math.min(1, a); g.drawImage(el, r.left * k, r.top * k, r.width * k, r.height * k); g.globalAlpha = 1; }
  function tlScene(g, part) { var T = W.__kahTL; if (!T) return; var c = T.pos, d = Math.hypot(c[0] - cam.x, c[1] - cam.y, c[2] - cam.z);   /* M3/M4: the junction's light through our camera */
    T.draw(g, proj, { eye: [cam.x, cam.y, cam.z], s: CW / (H.clientWidth || innerWidth), haze: 1 - Math.max(fogK(d), .48), fog: FOG, lt: Math.max(fogL(d), .42), part: part, calm: run.calm }); }
  function heroM(g, st) { var hm = st.hero || 0, k = CW / (H.clientWidth || innerWidth);
    if (hm > .001) { var c = null; try { var hr = W.__heroReal; if (hr && hr.ok && hr.mode === 'real') c = D.querySelector('.hero.hero--real .scene .base-r'); } catch (e) {}
      if (c && c.width > 2) { var rc = c.getBoundingClientRect(); g.globalAlpha = hm; g.drawImage(c, rc.left * k, rc.top * k, rc.width * k, rc.height * k); g.globalAlpha = 1;
        if (MOP.tl) blitEl(g, D.querySelector('.hero.hero--real .scene .tlr'), k, hm); } else hm = 0; }   /* M3/M4: the light's own overlay, exactly as the page shows it */
    if (MOP.traffic) { var TF = W.__kahTraffic; TF.draw(g, proj, { cam: [cam.x, cam.y, cam.z], F: F_, fog: AIR > 0 && TF.airFog ? function (d) { return Math.max(fogL(d), TF.airFog(d, AIR)); } : fogL, beam: 1 - .45 * AIR, T: run.tw }); }   /* v46: the cars over whatever frame this is; the page's strip carries them on */
    if (MOP.fog2 && st.fog2 > .001) [].forEach.call(D.querySelectorAll('.hero.hero--real.hero--fog2 .scene .fogl'), function (el) { var op = 1; try { op = +getComputedStyle(el).opacity; } catch (e) {} blitEl(g, el, k, st.fog2 * (op >= 0 ? op : 1)); });   /* M4: the old hero fog drifts in */
    var ov = st.ov || 0, hp = HPs; if (ov > .001 && hp) { var pg = function (a) { return 'rgba(11,11,14,' + (a * ov).toFixed(3) + ')'; };
      var A = (hp.top + hp.fA) * k, Bb = (hp.top + hp.fB) * k;
      if (Bb > A + 1) { var gr = g.createLinearGradient(0, A, 0, Bb); gr.addColorStop(0, pg(0)); gr.addColorStop(.35, pg(.35)); gr.addColorStop(.7, pg(.8)); gr.addColorStop(1, pg(1));
        g.fillStyle = gr; g.fillRect(0, A, CW, Bb - A); g.fillStyle = pg(1); g.fillRect(0, Bb, CW, CH - Bb); }
      if (hp.scr > .5) { var x0 = (hp.left) * k, wd = hp.wd * k, gs = g.createLinearGradient(x0, 0, x0 + wd, 0);
        gs.addColorStop(0, pg(.82)); gs.addColorStop(.34, pg(.6)); gs.addColorStop(.6, pg(.12)); gs.addColorStop(.74, pg(0)); g.fillStyle = gs; g.fillRect(0, 0, CW, CH); } }
    return hm; }

  /* v46 (air): low down, hero-real's own vignette (round its principal point, ×(1 − .5·smoothstep(.35, 1.3, r / viewport height)))
     and a grain that does not lift the blacks (overlay: the plate's grain has no mean either) take over from the loader's */
  function airPost(g, hm) { var a = 1 - hm, q = AIR, kk = CW / (H.clientWidth || innerWidth), vn = innerHeight * kk, gr, i;
    if (q < 1) { g.globalAlpha = a * (1 - q); g.drawImage(vig, 0, 0); }
    gr = g.createRadialGradient(MPX, MPY, 0, MPX, MPY, 1.3 * vn);
    for (i = 0; i <= 8; i++) { var u = i / 8, sm = u * u * (3 - 2 * u); gr.addColorStop((.35 + .95 * u) / 1.3, 'rgba(0,0,0,' + (.5 * sm).toFixed(4) + ')'); }
    gr.addColorStop(0, 'rgba(0,0,0,0)'); g.globalAlpha = a * q; g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
    var pat = g.createPattern(grainC, 'repeat'), ox = (Math.random() * 196) | 0, oy = (Math.random() * 196) | 0;
    g.save(); g.translate(ox, oy);
    if (q < 1) { g.globalAlpha = .055 * a * (1 - q); g.fillStyle = pat; g.fillRect(-196, -196, CW + 392, CH + 392); }
    g.globalCompositeOperation = 'overlay'; g.globalAlpha = .1 * a * q; g.fillStyle = pat; g.fillRect(-196, -196, CW + 392, CH + 392);
    g.restore(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }

  /* ── run ───────────────────────────────────────────────────────────────────────────────── */
  var buf, bg, grainC, vig;
  var QS = 1, QN = 0, QD = [];   /* v48c: the backing store's scale — measured on this device in the first frames, so every frame fits in 16 ms */
  function size(keep) { var dpr = Math.min(W.devicePixelRatio || 1, 2), k = cl(dpr * .78, .9, 1.3) * QS, w = H.clientWidth || innerWidth, h = innerHeight;
    CW = Math.round(w * k); CH = Math.round(h * k); cv.width = CW; cv.height = CH; if (run) { run.primed = 0; if (keep !== true) run.warp = null; } buf.width = CW; buf.height = CH;
    F_ = FA = .5 * Math.max(CW, CH * 1.15) / Math.tan(31 * PI / 180); PX = CW / 2; PY = CH / 2;
    vig = mkCanvas(CW, CH); var vg = vig.getContext('2d'), gr = vg.createRadialGradient(CW / 2, CH * .52, 0, CW / 2, CH * .52, Math.hypot(CW, CH) * .62);   /* v48h (founder: «светлый круг по центру»): no flat centre with an edge — one smooth fall from the middle out */
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.3, 'rgba(0,0,0,.03)'); gr.addColorStop(.55, 'rgba(0,0,0,.13)'); gr.addColorStop(.8, 'rgba(0,0,0,.34)'); gr.addColorStop(1, 'rgba(0,0,0,.55)'); vg.fillStyle = gr; vg.fillRect(0, 0, CW, CH); }
  var rsW = 0, rsH = 0;   /* v48c: a synthetic resize (the page re-fitting itself) with the same viewport is not a resize: no re-plan mid-flight */
  function onRs() { var w = H.clientWidth || innerWidth, h = innerHeight; if (w === rsW && h === rsH) return; rsW = w; rsH = h; size(); }
  function start(v) {
    var sub = 1; if (/^M[1-4]$/.test(v)) { sub = +v.charAt(1); v = 'M'; }
    MOP = { sub: sub, trees: v !== 'M' || sub === 1, tl: v === 'M' && sub >= 3, fog2: v === 'M' && sub === 4, fix: v === 'M' };
    /* demo v46 (additive, only when the page sets window.__kl2Opt; without it every variant runs exactly as before):
       traffic 'cols' | 'sparse' | 'busy' — the cars come from traffic9.js (one clock with the page's first screen, which carries
       them on) · ts < 1 — Быстрая: the choreography runs on a faster clock (×1/ts), the world (hazards, cars) on real time ·
       road — the near road is hero-real's own road in plan view (window.__heroReal.plan) at every height · air — low down the
       haze, the sky and the vignette are hero-real's own model, evaluated for this camera, so the hand-over shows nothing new */
    var o2 = W.__kl2Opt || {}, isM = v === 'M';
    MOP.traffic = isM && W.__kahTraffic && /^(cols|sparse|busy|mix)$/.test(o2.traffic || '') ? o2.traffic : '';
    MOP.ts = isM && o2.ts >= .3 && o2.ts < 1 ? +o2.ts : 1; MOP.t0 = isM && o2.t0 > 0 ? +o2.t0 : 0; MOP.hold = isM && o2.hold > 0 ? +o2.hold : 0; MOP.road = isM && !!o2.road; MOP.air = isM && !!o2.air;
    MOP.v46 = isM && !!(MOP.traffic || MOP.road || MOP.air || MOP.ts !== 1);
    if (MOP.traffic) W.__kahTraffic.gen(MOP.traffic);   /* a new draw of cars for this play (its clock starts with the first frame, below) */
    if (MOP.tl && W.__kahTL) W.__kahTL.epoch();   /* the light starts its cycle (green) with the flight; the page's overlay keeps the same clock */
    var calm = calmQ || osCalm(); var T0 = TL[v]; CAR = v === 'C' ? CAR_C : v === 'M' ? CAR_M : CAR_B; FOGM = 1; CA = 1; PC = null; HPs = v === 'C' || v === 'M' ? heroParams() : null; HPt = 0;
    ROADS = v === 'M' ? ROADS_M : ROADS_C; LIT = v === 'M' ? LIT_M : LIT_C;   /* M bakes its own lamps and road geometry into the maps */
    cv = D.createElement('canvas'); cv.id = 'kl2'; cv.setAttribute('aria-hidden', 'true'); cv.style.visibility = 'hidden'; D.body.appendChild(cv);   /* v48r: no black frame between the poster and the first drawn frame (founder's video, 11.12) */ ctx = cv.getContext('2d', { alpha: false });
    buf = mkCanvas(2, 2); bg = buf.getContext('2d', { alpha: false });
    var small = Math.min(innerWidth, innerHeight) < 500, tm0 = performance.now(); MAPS = mkMaps(small); SPR = mkSprites(); PSPR = v === 'M' ? mkPropSpr() : null; W.__kload2.build = Math.round(performance.now() - tm0);
    ASPH = bg.createPattern(noiseTile(256, 10, 46, 9), 'repeat'); grainC = noiseTile(196, 0, 255, 17);
    size(); W.addEventListener('resize', onRs, { passive: true }); rsW = H.clientWidth || innerWidth; rsH = innerHeight; QS = W.__kl2Q > 0 ? +W.__kl2Q : 1; QN = W.__kl2Q > 0 ? 2 : 0; QD = []; size(true);
    /* v48s (founder 11.12 video: «сайт в начале, в первых кадрах появляется»): the poster stays until the canvas has its first frame — kl2-canvas is set there, below */
    run = { v: v, vt: 0, speed: 1, calm: calm, dur: calm ? 1.5 : T0.dur, last: performance.now(), fade: calm ? .6 : .75, ts: calm ? 1 : MOP.ts, w0: performance.now() };
    if (MOP.traffic) W.__kahTraffic.epoch(run.w0);   /* v46: the traffic's clock = the world's clock of this run (the page goes on with it) */
    if (v === 'M' && !calm) { var tw = performance.now(); run.warp = mkWarpM(); W.__kload2.warpMs = Math.round(performance.now() - tw); }
    W.__kload2.state = 'run'; W.__kload2.v = v; W.__kload2.sub = sub; W.__kload2.calm = calm; W.__kload2.dur = run.dur; W.__kload2.durReal = +(run.dur * run.ts).toFixed(2);
    W.__kload2.opt = MOP.v46 ? { traffic: MOP.traffic, ts: MOP.ts, road: MOP.road, air: MOP.air } : null;
    clearTimeout(safety); if (!W.__kl2Test) safety = setTimeout(hardEnd, 12000); else cv.style.animation = 'none';
    W.addEventListener('pointerdown', onTap, true); W.addEventListener('keydown', onTap, true); W.addEventListener('wheel', onTap, { capture: true, passive: true });
    var sw = D.getElementById('kl2Sw'); if (sw) sw.classList.add('is-hid');
    /* v48d (founder 10.12: «меню появляется, но нету картинки»): the first frame stands still while the page paints its first-screen
       plate and the road plan under it (one long task — on a still frame it shows nothing); then the clock starts and every frame is
       light, and the landing hands over to the plate itself. Cap 4 s. */
    /* v48t (founder 11.12: «в начале кадр стоит секунды 3–4 … нужно просто убрать эту задержку первого кадра»): on a first visit the
       page has not painted its plate yet. The flight no longer waits for it: it starts at once, and the page paints at the end, when
       the camera has already come to rest at the car's nose (a still frame anyway) — then the plate comes in and the page takes over. */
    var hr0 = W.__heroReal; run.lw = !calm && v === 'M' && !!hr0 && hr0.mode === 'real' && !hr0.err && !(hr0.paints > 0); W.__kload2.planFirst = run.lw;
    if (run.lw) { run.dur0 = run.dur; run.dur = 1e9; clearTimeout(safety); if (!W.__kl2Test) safety = setTimeout(hardEnd, 22000); }
    run.hold = true; W.__kload2.state = 'hold';
    raf = requestAnimationFrame(function (n) { frame(n); cancelAnimationFrame(raf); var late = MOP.t0 >= 3; if (!late) { if (cv) cv.style.visibility = ''; H.classList.add('kl2-canvas'); }   /* v48y: low on the road the still frame is the poster until the plan is there (the maps alone draw a false V) */ var live = null; try { live = mkLive(); } catch (e) {} var h0 = performance.now();
      (function poll() { if (!run) return; var hr = W.__heroReal, ok = !hr || hr.mode !== 'real' || hr.err || ((run.lw || hr.paints > 0) && (hr.plan || hr.planErr || !MOP.road));   /* v48t: on a first visit only the plan is waited for */
        if (ok || performance.now() - h0 > 4000) { W.__kload2.holdMs = Math.round(performance.now() - h0); requestAnimationFrame(function (n2) { if (!run) return; run.hold = false; run.last = n2; run.vt = 0; run.w0 = performance.now();
            if (MOP.t0 >= 3) { if (cv) cv.style.visibility = ''; H.classList.add('kl2-canvas'); }
            if (MOP.t0 > 2 && cv && run.lw) { try { var snap = D.createElement('canvas'); snap.width = cv.width; snap.height = cv.height; snap.getContext('2d').drawImage(cv, 0, 0); snap.setAttribute('aria-hidden', 'true');   /* v48z: the still frame (drawn before the road's plan) melts into the flight (with it) — no jump */
              snap.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:2147483601;pointer-events:none;transition:opacity .5s linear'; cv.parentNode.insertBefore(snap, cv.nextSibling);
              requestAnimationFrame(function () { requestAnimationFrame(function () { snap.style.opacity = '0'; }); }); setTimeout(function () { if (snap.parentNode) snap.parentNode.removeChild(snap); }, 800); } catch (e) {} }
            W.__kload2.state = 'run';   /* v48w: no new epoch — the cars' clock stood still on the first frame and goes on from there */ frame(n2); if (live) { live.style.opacity = '0'; setTimeout(function () { if (live.parentNode) live.parentNode.removeChild(live); }, 400); } }); }
        else setTimeout(poll, 40); })(); });
  }
  /* v48h (founder 10.12: «машины должны ехать сразу, аварийки сразу работать»): while the page paints its plate under the still
     first frame (one long task), the cars on the far highway and the hazard lamps live on the compositor — CSS transforms and
     opacity keep moving while the main thread is busy. Positions come from this very frame's camera; gone when the flight starts. */
  function mkLive() {
    if (!run || run.v !== 'M' || run.calm) return null;
    var k = (H.clientWidth || innerWidth) / CW, c = Math.cos(cam.roll || 0), sn = Math.sin(cam.roll || 0), sc = cam.sc || 1;
    var S = function (p) { var dx = p[0] - MPX, dy = p[1] - MPY; return [(MPX + sc * (c * dx - sn * dy)) * k, (MPY + sc * (sn * dx + c * dy)) * k]; };
    var box = D.createElement('div'); box.setAttribute('aria-hidden', 'true');
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483602;pointer-events:none;overflow:hidden;transition:opacity .35s linear;contain:strict';
    var css = '@keyframes kl2hz{0%{opacity:0}2%{opacity:.86}4%{opacity:.98}6%{opacity:1}50%{opacity:1}52%{opacity:.48}54%{opacity:.23}57%{opacity:.08}61%{opacity:.02}64%{opacity:0}100%{opacity:0}}', html = '';
    var dot = function (x, y, r, col, anim) { return '<i style="position:absolute;left:' + (x - r).toFixed(1) + 'px;top:' + (y - r).toFixed(1) + 'px;width:' + (2 * r).toFixed(1) + 'px;height:' + (2 * r).toFixed(1) +
      'px;border-radius:50%;background:radial-gradient(circle,' + col + ' 0,' + col.replace(/,1\)$/, ',.35)') + ' 35%,rgba(0,0,0,0) 70%);will-change:transform,opacity;' + (anim || '') + '"></i>'; };
    /* v48l (founder 10.12: «в самом первом кадре обязательно передние и задние аварийки должны работать»): all four flashers, each at its
       own lamp (rear ±.78 m at .9 m, front ±.74 m at .72 m, 4.45 m ahead), sized as hazards() sizes them, one relay — one phase */
    var ph = (-((performance.now() - run.w0) / 1000) % (1 / HZF)).toFixed(3), an = 'animation:kl2hz ' + (1 / HZF).toFixed(3) + 's linear ' + ph + 's infinite;';
    [[-.78, .9, 0], [.78, .9, 0], [-.74, .72, 4.45], [.74, .72, 4.45]].forEach(function (o) { var hp = proj(CAR.x + o[0], o[1], CAR.z + o[2]); if (!hp) return;
      var h = S(hp), r = cl(F_ * .16 / hp[2], 1.3, 34) * k * sc;
      html += dot(h[0], h[1], Math.max(2.2, r * 6.5), 'rgba(255,150,30,1)', an + 'filter:opacity(.5);');
      html += dot(h[0], h[1], Math.max(1.4, r * 2.6), 'rgba(255,190,70,1)', an); });
    var R = ROADS_M.R2, lanes = [[2.2, 'rgba(255,244,222,1)', 1], [-2.2, 'rgba(255,70,50,1)', -1]];
    lanes.forEach(function (ln, li) { var pts = [], i;
      for (i = 1; i < R.length - 1; i += 3) { var dx = R[i + 1][0] - R[i - 1][0], dz = R[i + 1][1] - R[i - 1][1], l = Math.hypot(dx, dz) || 1, q = proj(R[i][0] - dz / l * ln[0], 0, R[i][1] + dx / l * ln[0]);
        if (!q) continue; var s2 = S(q); if (s2[0] < -60 || s2[0] > innerWidth + 60 || s2[1] < -60 || s2[1] > innerHeight + 60) continue; pts.push([s2, q[2]]); }
      if (pts.length < 2) return; if (ln[2] < 0) pts.reverse();
      var acc = [0], j; for (j = 1; j < pts.length; j++) acc.push(acc[j - 1] + Math.hypot(pts[j][0][0] - pts[j - 1][0][0], pts[j][0][1] - pts[j - 1][0][1]));
      var tot = acc[acc.length - 1] || 1, name = 'kl2c' + li, kf = '@keyframes ' + name + '{';
      for (j = 0; j < pts.length; j++) kf += (acc[j] / tot * 100).toFixed(2) + '%{transform:translate(' + pts[j][0][0].toFixed(1) + 'px,' + pts[j][0][1].toFixed(1) + 'px)}';
      css += kf + '}'; var dur = Math.max(9, tot / 55), n = li ? 5 : 7, d0 = pts[pts.length >> 1][1], r0 = Math.max(1.6, Math.min(5, F_ * 1.1 / d0 * k)) * 1.8;
      for (j = 0; j < n; j++) html += dot(0, 0, r0, ln[1], 'animation:' + name + ' ' + (dur * (.9 + .2 * ((j * 37) % 10) / 10)).toFixed(2) + 's linear ' + (-(dur * (j + .3 * (j % 2)) / n)).toFixed(2) + 's infinite;'); });
    box.innerHTML = '<style>' + css + '</style>' + html; D.body.appendChild(box); return box;
  }
  function onTap() { if (run) { if (run.v === 'C' || run.v === 'M') run.spT = 3; else run.speed = 3; } }   /* C: ×3 eased in over ~.3 s, the path never jerks */
  function frame(now) {
    try {
      var dms = now - run.last, dt = run.hold ? 0 : Math.min(.05, dms / 1000); run.last = now;
      if (QN < 2 && !run.calm && !run.hold) { QD.push(dms); if (QD.length >= 9) { var qs = QD.slice(1).sort(function (a, b) { return a - b; }), med = qs[qs.length >> 1]; QD = []; QN++;
          if (med > 18.5) { QS = Math.max(.42, QS * Math.sqrt(15.5 / med)); size(true); W.__kload2.q = +QS.toFixed(2); } else QN = 2; } } if (run.spT) run.speed += (run.spT - run.speed) * Math.min(1, dt * 7); run.vt += dt * run.speed;
      if (run.v === 'C' || run.v === 'M') { HPt += dt; if (HPt > .25) { HPt = 0; HP = heroParams(); var kq = Math.min(1, .25 / .35);   /* the page may still be settling (fonts): follow it softly */
          for (var hk in HP) if (typeof HP[hk] === 'number') HPs[hk] = HPs[hk] + (HP[hk] - HPs[hk]) * kq; } } else { PX = CW / 2; PY = CH / 2; F_ = FA; } var t = W.__kl2Fix != null ? W.__kl2Fix : run.vt; W.__kload2.t = t;
      var tc = run.calm ? t : MOP.t0 ? MOP.t0 + Math.max(0, t - MOP.hold) / run.ts : t / run.ts, tb = t;   /* v48e: the flight starts where the road is seen (t0) and the camera stands still for `hold` s while the cars go by */                    /* v46: tc — the choreography's clock (Быстрая: faster); tb — the world's */
      if (MOP.v46) { tb = run.calm ? 3 : W.__kl2FixW != null ? W.__kl2FixW : W.__kl2Fix != null ? W.__kl2Fix : MOP.traffic ? W.__kahTraffic.now() : (performance.now() - run.w0) / 1000; run.tw = tb; PLAN = MOP.road ? planNow() : null; }
      else PLAN = null;
      W.__kload2.tc = tc;
      var tl = TL[run.v], st;
      if (run.calm) { st = tl.cam(tl.dur - .6); } else st = tl.cam(tc);
      var pr0 = !run.primed; if (!run.primed) { run.primed = 1; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#07080b'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.restore(); }
      var g = bg; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      PW = PLAN ? 1 - ss(14, 90, cam.y) : 0;   /* v46: how much of the plate's sheen this height sees */
      PA = PLAN ? 1 - .9 * ss(50, 200, cam.y) : 1;   /* v46: the plan road comes in on the way down, while its puddles are still specks */
      AIR = MOP.air ? 1 - ss(10, 60, cam.y) : 0;
      drawGround(g); roadDetail(g, st.detail); if (run.v === 'M') { if (MOP.tl) tlScene(g, 'body'); propsM(g, st.props); }
      if (st.beam) headBeam(g, st.beam);
      if ((run.v === 'B' || run.v === 'C' || run.v === 'M') && st.car > .01 && (st.near == null || st.near > .01)) { CA = run.v !== 'B' ? st.car : 1; g.globalAlpha = st.car * (st.near == null ? 1 : st.near); car(g, run.calm ? 3 : tb, run.v === 'M' ? .32 : st.beam); g.globalAlpha = 1; CA = 1; }
      lights(g, run.calm ? 3 : tb, st.haz && (st.car > .01 || cam.y > 12));
      if (run.v === 'M' && MOP.tl) tlScene(g, 'glow');
      if (st.through) { g.globalAlpha = st.through * .96; g.fillStyle = '#050506'; g.fillRect(0, 0, CW, CH); g.globalAlpha = 1; }
      if (st.through > .05 && (run.v === 'B' || run.v === 'C')) { var on2 = blink(t); g.globalCompositeOperation = 'lighter'; var gx = g.createRadialGradient(CW * .5, CH * .55, 0, CW * .5, CH * .55, Math.max(CW, CH) * .7);
        gx.addColorStop(0, 'rgba(255,135,25,' + (.10 * on2 * st.through).toFixed(3) + ')'); gx.addColorStop(1, 'rgba(255,135,25,0)'); g.fillStyle = gx; g.fillRect(0, 0, CW, CH); g.globalCompositeOperation = 'source-over'; }
      if (st.inside) { var on = blink(t); g.globalCompositeOperation = 'lighter';             /* inside: the hazards breathe amber on the pillars and the dash */
        var gr = g.createLinearGradient(0, CH, 0, CH * .7); gr.addColorStop(0, 'rgba(255,140,20,' + (.11 * on * st.inside).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,140,20,0)');
        g.fillStyle = gr; g.fillRect(0, CH * .7, CW, CH * .3); g.globalCompositeOperation = 'source-over'; }
      var hm = run.v === 'M' ? heroM(g, st) : 0; if (run.v === 'M' && !run.calm) wash(g, tb);                    /* M: the last metres are hero-real's own frame */
      if (AIR > 0) airPost(g, hm); else {
      g.globalAlpha = 1 - hm; g.drawImage(vig, 0, 0);
      g.globalAlpha = .055 * (1 - hm); g.fillStyle = g.createPattern(grainC, 'repeat'); g.save(); g.translate((Math.random() * 196) | 0, (Math.random() * 196) | 0); g.fillRect(-196, -196, CW + 392, CH + 392); g.restore(); g.globalAlpha = 1; }
      /* to the screen: a breath of motion blur while the camera moves fast, a hand that is never quite still */
      var mv = run.calm ? 0 : cl(.55 * (1 - ss(1.5, 4.4, t)), 0, .55), jit = run.calm ? 0 : .6 * Math.sin(t * 7.1) * (1 - ss(4.2, 5.2, t));
      if (run.v === 'M') { mv = run.calm ? 0 : .4 * (1 - ss(1, 3.6, tc));   /* M: R's steady camera (no hand-shake); roll about the principal point */
        ctx.save(); ctx.globalAlpha = pr0 ? 1 : 1 - mv; ctx.translate(MPX, MPY);   /* v48e: a fresh backing store gets a whole frame, not a blend over black */ ctx.rotate(cam.roll); ctx.scale(cam.sc, cam.sc); ctx.drawImage(buf, -MPX, -MPY); ctx.restore(); }
      else { ctx.save(); ctx.globalAlpha = 1 - mv; ctx.translate(CW / 2, CH / 2); ctx.rotate(cam.roll); ctx.scale(1 + Math.abs(cam.roll) * 1.6, 1 + Math.abs(cam.roll) * 1.6);
      ctx.drawImage(buf, -CW / 2 + jit, -CH / 2 + jit * .5); ctx.restore(); }
      if (run.calm) { var a0 = ss(0, .35, t); cv.style.opacity = (a0 * (1 - ss(run.dur - run.fade, run.dur, t))).toFixed(3); }
      else { var fin = ss(run.dur - run.fade, run.dur, tc), fi = 1; cv.style.opacity = (fi * (1 - fin)).toFixed(3); }
      if (run.lw && !run.hr0) { var hrw = W.__heroReal;
        if (tc >= MTP && W.__kload2.state === 'run') { W.__kload2.state = 'land'; W.__kload2.landAt = Math.round(performance.now()); }   /* the page may paint now: the camera is settling */
        if (hrw && (hrw.paints > 0 || hrw.err || hrw.mode !== 'real')) { run.hr0 = Math.max(tc, 5.45); run.dur = tc <= 5.45 ? run.dur0 : Math.max(run.dur0, tc + .6 + run.fade);   /* v48v: the plate is painted during the flight, so it comes in exactly as before (5.45-6.05) */ W.__kload2.landMs = Math.round(performance.now() - (W.__kload2.landAt || performance.now())); } }
      if (tc >= run.dur) { finish(); return; }
      raf = requestAnimationFrame(frame);
    } catch (e) { W.__kload2.err = String(e && e.stack || e); hardEnd(); }
  }
  function cleanup() { cancelAnimationFrame(raf); W.removeEventListener('pointerdown', onTap, true); W.removeEventListener('keydown', onTap, true);
    W.removeEventListener('resize', onRs); W.removeEventListener('wheel', onTap, { capture: true }); if (cv && cv.parentNode) cv.parentNode.removeChild(cv); cv = null; MAPS = null;
    H.classList.remove('kl2-on', 'kl2-canvas'); clearTimeout(safety); var sw = D.getElementById('kl2Sw'); if (sw) sw.classList.remove('is-hid'); }
  /* v48i (founder 10.12: «от авариек свет слегка падает на дорогу … и на странице лёгкое мигание»): the parked car's front flashers
     throw a soft amber pool on the wet asphalt ahead of it. In the flight it grows as we come down onto the car; at the landing the
     camera stands at the car's nose, so the pool lies at the foot of the frame — and the page keeps it, flashing on the same clock. */
  /* v48j (founder 10.12: «свет от авариек максимально реалистично, спереди и сзади»): each flasher is a small lamp with a lens — most of
     its light goes out horizontally, front lamps forward, rear lamps back, a little wraps round the corner. What reaches the wet asphalt is
     worked out once per end, top-down, physically: lobe(angle) · cos(incidence) / distance², with the car's own body shading the ground under
     it; at run time that map is laid onto the road in perspective (a few affine strips) and flashes with the bulbs. */
  var POOLR = null, POOLF = null, PPM = 24;
  function poolTex(front) {
    var X0 = -3.4, X1 = 3.4, Z0 = front ? 3.9 : -6, Z1 = front ? 10.5 : .3, w = Math.round((X1 - X0) * PPM), h = Math.round((Z1 - Z0) * PPM), c = mkCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    var L = front ? [[-.74, .72, 4.45, 1], [.74, .72, 4.45, 1], [-.93, .95, 3.55, .22], [.93, .95, 3.55, .22]] : [[-.78, .9, 0, 1], [.78, .9, 0, 1]], dir = front ? 1 : -1, buf = new Float32Array(w * h), mx = 0, x, y, i;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var gx = X0 + (x + .5) / PPM, gz = Z1 - (y + .5) / PPM, I = 0;
      if (Math.abs(gx) < .92 && gz > .05 && gz < 4.4) { buf[y * w + x] = 0; continue; }   /* under the car: its own shadow */
      for (i = 0; i < L.length; i++) { var l = L[i], vx = gx - l[0], vy = -l[1], vz = gz - l[2], r2 = vx * vx + vy * vy + vz * vz, r = Math.sqrt(r2), ax = (vz * dir) / r;
        var side = l[3] < 1 ? Math.max(0, Math.abs(vx) / r * (vx * l[0] > 0 ? 1 : 0)) : 0, lobe = l[3] < 1 ? side * side * l[3] : Math.max(0, ax) * Math.max(0, ax) * .85 + .15 * Math.max(0, (vx * l[0] > 0 ? Math.abs(vx) / r : 0));
        I += lobe * (l[1] / r) / r2; }
      buf[y * w + x] = I; if (I > mx) mx = I; }
    var Ik = (mx || 1) * .22;   /* a soft knee (film-like), not a stretch: bright only near the lamps; the map's own border goes to zero */
    for (i = 0; i < w * h; i++) { var px = i % w, py = (i / w) | 0, ex = Math.min(px, w - 1 - px) / (w * .34), ey = Math.min(py, h - 1 - py) / (h * .3), win = ss(0, 1, Math.min(1, ex)) * ss(0, 1, Math.min(1, ey));
      var v = buf[i] / (buf[i] + Ik) * win, a = Math.min(1, v); d[i * 4] = 255; d[i * 4 + 1] = Math.round(128 + 40 * v); d[i * 4 + 2] = Math.round(26 + 30 * v); d[i * 4 + 3] = Math.round(a * 255); }
    g.putImageData(im, 0, 0); return { c: c, X0: X0, X1: X1, Z0: Z0, Z1: Z1, w: w, h: h };
  }
  function laid(g, T, k) {   /* T's map laid on the road at the car, in perspective: n strips, each an affine piece between projected corners */
    var n = 12, j; for (j = 0; j < n; j++) { var za = T.Z1 - (T.Z1 - T.Z0) * j / n, zb = T.Z1 - (T.Z1 - T.Z0) * (j + 1) / n,
        p00 = proj(CAR.x + T.X0, 0, CAR.z + za), p10 = proj(CAR.x + T.X1, 0, CAR.z + za), p01 = proj(CAR.x + T.X0, 0, CAR.z + zb); if (!p00 || !p10 || !p01) continue;
      var sy = T.h * j / n, sh = T.h / n, f = fogL((p00[2] + p01[2]) / 2); if (f < .01) continue;
      g.save(); g.globalAlpha = k * f; g.setTransform((p10[0] - p00[0]) / T.w, (p10[1] - p00[1]) / T.w, (p01[0] - p00[0]) / sh, (p01[1] - p00[1]) / sh, p00[0], p00[1]);
      g.drawImage(T.c, 0, sy, T.w, sh, 0, 0, T.w, sh); g.restore(); } }
  function pools(g, on) { if (on < .01) return; if (!POOLR) { POOLR = poolTex(false); POOLF = poolTex(true); }
    var op = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; laid(g, POOLR, .55 * on * CA); laid(g, POOLF, .5 * on * CA); g.globalCompositeOperation = op; }
  /* the landing: the camera stands at the car's nose, the front flashers just behind and below it — their light comes past us onto the
     wet road at the foot of the frame. The same wash goes on in the page, on the same clock (compositor only). */
  var WASH = .026;   /* v48m: founder «ещё в 2-3 раза слабее» (.065 → .026, ×2.5); v48k (founder: «в 4 раза слабее, еле-еле … машина справа на обочине»): barely there, and to the right */
  function wash(g, T) { var k = ss(9, 2.5, cam.y); if (k < .01) return; var on = blink(T); if (on < .01) return; var cx = CW * .9, gr = g.createRadialGradient(cx, CH * 1.08, 0, cx, CH * 1.08, CH * .55);
    gr.addColorStop(0, 'rgba(255,140,32,' + (WASH * on * k).toFixed(3) + ')'); gr.addColorStop(.5, 'rgba(255,128,28,' + (WASH * .35 * on * k).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,120,20,0)');
    var op = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(0, CH * .4, CW, CH * .6); g.globalCompositeOperation = op; }
  function pageWash() {
    try { if (!run) return; var hero = D.querySelector('.hero'); if (!hero) return; var sc = hero.querySelector('.scene') || hero, hb = sc.getBoundingClientRect(), vw = H.clientWidth || innerWidth, vh = innerHeight;
      var P = 1 / HZF, ph = ((performance.now() - run.w0) / 1000) % P, cx = vw * .9 - hb.left, cy = vh * 1.08 - hb.top, r = vh * .55;
      var el = D.createElement('div'); el.className = 'kah-hz'; el.setAttribute('aria-hidden', 'true');
      el.style.cssText = 'position:absolute;pointer-events:none;left:' + (cx - r).toFixed(1) + 'px;top:' + (cy - r).toFixed(1) + 'px;width:' + (2 * r).toFixed(1) + 'px;height:' + (2 * r).toFixed(1) + 'px;' +
        'background:radial-gradient(closest-side,rgba(255,140,32,' + WASH + '),rgba(255,128,28,' + (WASH * .35).toFixed(3) + ') 50%,rgba(255,120,20,0));mix-blend-mode:screen;will-change:opacity;animation:kahHz ' + P.toFixed(3) + 's linear ' + (-ph).toFixed(3) + 's infinite';
      if (!D.getElementById('kahHzK')) { var st = D.createElement('style'); st.id = 'kahHzK';   /* the filament curve of blink(), sampled */
        st.textContent = '@keyframes kahHz{0%{opacity:0}2%{opacity:.86}4%{opacity:.98}6%{opacity:1}50%{opacity:1}52%{opacity:.48}54%{opacity:.23}57%{opacity:.08}61%{opacity:.02}64%{opacity:0}100%{opacity:0}}@media (prefers-reduced-motion:reduce){.kah-hz{animation:none!important;opacity:.45}}'; D.head.appendChild(st); }
      sc.appendChild(el); W.__kload2.wash = 1; } catch (e) {} }
  function finish() { if (ended) return; ended = true; pageWash(); cleanup(); run = null; W.__kload2.state = 'done'; }
  function hardEnd() { cleanup(); run = null; ended = true; W.__kload2.state = 'done'; }
  W.__kload2.play = function (v) { if (run) return; ended = false; V = v; try { start(v); } catch (e) { hardEnd(); } };

  /* ── demo switcher: A / B / none / replay ─────────────────────────────────────────────── */
  function mkSwitcher() {
    var s = D.createElement('div'); s.id = 'kl2Sw'; s.setAttribute('role', 'group');
    var lab = { A: 'Посадка', B: 'Аварийка', C: 'Слияние', '0': '—' }, cur = V || '0';
    s.innerHTML = ['A', 'B', 'C', '0'].map(function (k) { return '<button type="button" data-v="' + k + '" aria-pressed="' + (k === cur) + '" title="' + lab[k] + '">' + (k === '0' ? '0' : lab[k]) + '</button>'; }).join('') +
      '<button type="button" data-r="1" aria-label="↻">↻</button>';
    D.body.appendChild(s);
    s.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; e.stopPropagation();
      if (b.getAttribute('data-r')) { if ((V || cur) && (V || cur) !== '0') W.__kload2.play(V || cur); return; }
      var k = b.getAttribute('data-v'); cur = k; 
      [].forEach.call(s.querySelectorAll('[data-v]'), function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-v') === k)); });
      if (k !== '0') W.__kload2.play(k); });
  }
})();
