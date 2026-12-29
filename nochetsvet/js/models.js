// Витрина: три комплекта в настоящей сцене игры, тем же светом и теми же материалами.
import * as THREE from '../vendor/three.min.js';
import { world } from './sim.js';
import { Gfx, Governor, QUALITY, Lightfield, U, makeEnv } from './gfx.js';
import { loadScans } from './scans.js';
import { makeTextures, makeLeafAtlas } from './textures.js';
import { buildWorld } from './world.js';
import { GardenerView } from './gardener.js';
import { SETS } from './sets.js';
import { C, bare, Stage } from './stage.js';

const $ = (i) => document.getElementById(i), nap = () => new Promise((r) => setTimeout(r, 0)), url = new URLSearchParams(location.search), PI = Math.PI;
let gfx, gov, lf, wv, set = 0, act = 'calm', bright = false, last = 0, frozen = false; const kits = [], O = { yaw: 0.3, pitch: 0.03, dist: 5.4, idle: 0, f: 'all', v: [0, 1.45, 0], d: 1 };
let stage, make;
async function boot() {
  const bar = (p) => { $('bar').firstChild.style.width = p + '%'; }; gfx = new Gfx($('view'), gfx0()); gfx.key = gfx0(); gov = new Governor(gfx, { drop: (i) => { const O = Object.keys(QUALITY), k = O.indexOf(gfx.key); if (k < 1 || url.has('q')) return false; gfx.setQuality(gfx.key = O[k - 1]); gov.set(i); fit(); return true; } }); gov.on = !url.has('fixed'); fit(); bar(8); await nap();
  const M = world().map, tex = makeTextures(gfx.r, gfx.q.tex, 8, await loadScans(gfx.q.tex, 8)); bar(24); await nap(); const atlas = makeLeafAtlas(8); bar(34); await nap();
  lf = new Lightfield(M); U.uLF.value = lf.tex; lf.lamp(C.x - 4.4, C.z + 3.6, 14, [2.5, 1.32, 0.5]); gfx.ground(M); wv = buildWorld(gfx, M, tex, atlas, lf, bare); stage = new Stage(gfx, lf, wv); lf.update(true); bar(58); await nap();
  gfx.scene.environment = makeEnv(gfx.r);
  make = (i) => { if (kits[i]) return; const s = SETS[i], m = new s.Monster(gfx.scene, tex, atlas), h = new GardenerView(gfx.scene, { coat: s.coat }, tex, true, s.outfit); kits[i] = { m, h }; gfx.adopt(); };
  const first = Math.max(0, Math.min(SETS.length, SETS.findIndex((s) => s.key === url.get('set')) + 1 || +url.get('set') || 1) - 1); bar(70); await nap(); make(first); bar(94); await nap();
  $('sets').innerHTML = SETS.map((s, i) => `<button data-i="${i}">${i + 1}. ${s.name}<small>${s.short}</small></button>`).join(''); $('sets').hidden = $('acts').hidden = $('focus').hidden = $('fps').hidden = false; $('bar').hidden = true; pick(first); mood(url.get('act') || 'calm');
  $('sets').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); }); $('acts').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) mood(b.dataset.a); }); $('focus').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) focus(b.dataset.f); }); focus(url.get('focus') || 'all', true); orbit(); last = performance.now(); requestAnimationFrame(loop);
  window.__game = { focus, gfx, O, C, pick, mood, draw, freeze(v) { frozen = v; }, stage, kits };
}
const gfx0 = () => url.get('q') || ((navigator.deviceMemory || 8) <= 3 ? 'low' : 'medium'), fit = () => gfx.resize(innerWidth, innerHeight, devicePixelRatio || 1);
function pick(i) { make(i); set = i; kits.forEach((k, j) => { k.m.show(i === j); k.h.root.visible = i === j; }); $('name').textContent = SETS[i].name; $('about').textContent = SETS[i].about; [...$('sets').children].forEach((b, j) => b.setAttribute('aria-pressed', i === j)); }
function mood(a) { if (a === 'light') bright = !bright; else { act = a; stage.lt = 0; } for (const b of $('acts').children) b.setAttribute('aria-pressed', b.dataset.a === act || (b.dataset.a === 'light' && bright)); }
const VIEW = { all: [0, 1.42, 0, 5.4], monster: [0.7, 1.72, -0.35, 3.5], head: [0.7, 2.42, -0.1, 1.9], man: [-1.25, 1.12, 0.95, 2.5] };
function focus(f, now) { O.f = f; O.dist = VIEW[f][3]; if (now) { O.v = VIEW[f].slice(0, 3); O.d = O.dist; } for (const b of $('focus').children) b.setAttribute('aria-pressed', b.dataset.f === f); }
function orbit() { const v = $('view'), P = new Map(); let pd = 0; v.addEventListener('pointerdown', (e) => { P.set(e.pointerId, [e.clientX, e.clientY]); v.setPointerCapture(e.pointerId); O.idle = 0; }); v.addEventListener('pointermove', (e) => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) { O.yaw -= dx * 0.006; O.pitch = Math.max(-0.12, Math.min(0.9, O.pitch + dy * 0.004)); } else { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) O.dist = Math.max(1.1, Math.min(10, O.dist * pd / d)); pd = d; } O.idle = 0; }); const u = (e) => { P.delete(e.pointerId); pd = 0; }; v.addEventListener('pointerup', u); v.addEventListener('pointercancel', u); v.addEventListener('wheel', (e) => { O.dist = Math.max(1.1, Math.min(10, O.dist * (1 + e.deltaY * 0.001))); O.idle = 0; }, { passive: true }); addEventListener('resize', fit); }
let shown = 0;
function loop(now) { requestAnimationFrame(loop); const ms = Math.max(0, now - last); last = now; if (frozen || document.hidden) return; draw(Math.min(0.05, ms / 1000)); gov.tick(ms); if ((shown += ms) > 700) { shown = 0; $('fps').textContent = (gov.fps ? Math.round(gov.fps) + ' кадров/с, ' : 'Считаем кадры, ') + gfx.size.join('×') + ', ' + QUALITY[gfx.key].name; } }
// камера не заходит за колонны и стены
function clear(x, z, d) { const M = world().map, s = Math.sin(O.yaw), c = Math.cos(O.yaw); for (let q = 1; q < d; q += 0.1) { const px = x + s * q, pz = z + c * q; if (M.opaque(px, pz, 1.4) || M.discs.some((k) => k.top > 1 && Math.hypot(px - k.x, pz - k.z) < k.r + 0.35)) return Math.max(1, q - 0.25); } return d; }
function draw(dt) {
  const t = (U.uTime.value += dt), c = gfx.cam, k = kits[set]; O.idle += dt; if (O.idle > 4) O.yaw += dt * 0.12;
  const port = innerWidth < innerHeight, kf = 1 - Math.exp(-dt * 5), vw = (O.f === 'all' && act !== 'calm' && SETS[set].wide) || VIEW[O.f].slice(); if (O.f === 'head' && k.m.maw.y) { vw[0] = k.m.maw.x - C.x; vw[1] = k.m.maw.y + 0.04; vw[2] = k.m.maw.z - C.z - 0.3; } for (let i = 0; i < 3; i++) O.v[i] += (vw[i] - O.v[i]) * kf; O.d += (O.dist * (O.f === 'head' || O.f === 'monster' ? SETS[set].close || 1 : 1) - O.d) * kf; const cx = C.x + O.v[0], cy = O.v[1], cz = C.z + O.v[2], cp = Math.cos(O.pitch), D = clear(cx, cz, O.d * (port ? 1.12 : 1) * cp) / cp; c.position.set(cx + Math.sin(O.yaw) * cp * D, Math.max(0.22, cy - 0.1 + Math.sin(O.pitch) * D), cz + Math.cos(O.yaw) * cp * D); c.lookAt(cx, cy, cz); c.fov = port ? 58 : 42; c.updateProjectionMatrix(); c.updateMatrixWorld();
  stage.draw(dt, t, act, k.m, k.h, SETS[set], bright ? 1 : 0);
  fit(); gfx.fx.sat = 0.95; gfx.render();
}
boot().catch((e) => { console.error(e); $('err').hidden = false; $('err').textContent = 'Не запустилось: ' + e.message + '. Нужен Safari или Chrome с WebGL 2.'; });
