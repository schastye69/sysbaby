// Витрина: три комплекта в настоящей сцене игры, тем же светом и теми же материалами.
import * as THREE from '../vendor/three.min.js';
import { CREW } from './config.js';
import { world, createMatch } from './sim.js';
import { Gfx, Governor, Lightfield, U, MOON_DIR, makeEnv } from './gfx.js';
import { makeTextures, makeLeafAtlas } from './textures.js';
import { buildWorld } from './world.js';
import { GardenerView } from './gardener.js';
import { SETS } from './sets.js';

const $ = (i) => document.getElementById(i), nap = () => new Promise((r) => setTimeout(r, 0)), url = new URLSearchParams(location.search), PI = Math.PI;
let gfx, gov, lf, wv, set = 0, act = 'calm', bright = false, last = 0, frozen = false; const kits = [], O = { yaw: 0.3, pitch: 0.03, dist: 5.4, idle: 0, f: 'all', v: [0, 1.45, 0], d: 1 }, C = { x: 63.2, z: 38 };
const mon = { x: C.x + 0.7, y: 0, z: C.z - 0.35, px: C.x + 0.7, py: 0, pz: C.z - 0.35, vx: 0, vz: 0, yaw: -0.12, pyaw: -0.12, sleep: 0, stun: 0, wind: 0, lunge: 0, eat: 0, sense: 0, act: 0, chasing: false };
const man = { id: 1, state: 'free', x: C.x - 1.25, y: 0, z: C.z + 0.95, vx: 0, vy: 0, vz: 0, yaw: 0.35, ground: true, roll: 0, sneak: false, acting: 0, landT: 0, fear: 0 };
async function boot() {
  const bar = (p) => { $('bar').firstChild.style.width = p + '%'; }; gfx = new Gfx($('view'), gfx0()); gfx.key = gfx0(); gov = new Governor(gfx); gov.on = !url.has('fixed'); fit(); bar(8); await nap();
  const M = world().map, tex = makeTextures(gfx.r, gfx.q.tex, 8); bar(24); await nap(); const atlas = makeLeafAtlas(8); bar(34); await nap();
  lf = new Lightfield(M); U.uLF.value = lf.tex; lf.lamp(C.x - 4.4, C.z + 3.6, 14, [2.5, 1.32, 0.5]); wv = buildWorld(gfx.scene, M, tex, atlas, gfx.q, lf, (x, z) => Math.hypot(x - C.x, z - C.z) < 9); lf.update(true); bar(58); await nap();
  gfx.scene.environment = makeEnv(gfx.r);
  for (let i = 0; i < SETS.length; i++) { const s = SETS[i], m = new s.Monster(gfx.scene, tex, atlas), h = new GardenerView(gfx.scene, { coat: s.coat }, tex, true, s.outfit); kits.push({ m, h }); bar(66 + i * 11); await nap(); }
  $('sets').innerHTML = SETS.map((s, i) => `<button data-i="${i}">${i + 1}. ${s.name}<small>${s.short}</small></button>`).join(''); $('sets').hidden = $('acts').hidden = $('focus').hidden = $('fps').hidden = false; $('bar').hidden = true; pick(+(url.get('set') || 1) - 1); mood(url.get('act') || 'calm');
  $('sets').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); }); $('acts').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) mood(b.dataset.a); }); $('focus').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) focus(b.dataset.f); }); focus(url.get('focus') || 'all', true); orbit(); last = performance.now(); requestAnimationFrame(loop);
  window.__game = { focus, gfx, O, C, pick, mood, draw, freeze(v) { frozen = v; }, mon, man, kits };
}
const gfx0 = () => url.get('q') || ((navigator.deviceMemory || 8) <= 3 ? 'low' : 'medium'), fit = () => gfx.resize(innerWidth, innerHeight, devicePixelRatio || 1);
function pick(i) { set = i; kits.forEach((k, j) => { k.m.show(i === j); k.h.root.visible = i === j; }); $('name').textContent = SETS[i].name; $('about').textContent = SETS[i].about; [...$('sets').children].forEach((b, j) => b.setAttribute('aria-pressed', i === j)); }
let lt = 0; function mood(a) { if (a === 'light') bright = !bright; else { act = a; lt = 0; } for (const b of $('acts').children) b.setAttribute('aria-pressed', b.dataset.a === act || (b.dataset.a === 'light' && bright)); }
const VIEW = { all: [0, 1.42, 0, 5.4], monster: [0.7, 1.72, -0.35, 3.5], head: [0.7, 2.42, -0.1, 1.9], man: [-1.25, 1.12, 0.95, 2.5] };
function focus(f, now) { O.f = f; O.dist = VIEW[f][3]; if (now) { O.v = VIEW[f].slice(0, 3); O.d = O.dist; } for (const b of $('focus').children) b.setAttribute('aria-pressed', b.dataset.f === f); }
function orbit() { const v = $('view'), P = new Map(); let pd = 0; v.addEventListener('pointerdown', (e) => { P.set(e.pointerId, [e.clientX, e.clientY]); v.setPointerCapture(e.pointerId); O.idle = 0; }); v.addEventListener('pointermove', (e) => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) { O.yaw -= dx * 0.006; O.pitch = Math.max(-0.12, Math.min(0.9, O.pitch + dy * 0.004)); } else { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) O.dist = Math.max(1.1, Math.min(10, O.dist * pd / d)); pd = d; } O.idle = 0; }); const u = (e) => { P.delete(e.pointerId); pd = 0; }; v.addEventListener('pointerup', u); v.addEventListener('pointercancel', u); v.addEventListener('wheel', (e) => { O.dist = Math.max(1.1, Math.min(10, O.dist * (1 + e.deltaY * 0.001))); O.idle = 0; }, { passive: true }); addEventListener('resize', fit); }
let shown = 0;
function loop(now) { requestAnimationFrame(loop); const ms = now - last; last = now; if (frozen || document.hidden) return; draw(Math.min(0.05, ms / 1000)); gov.tick(ms); if ((shown += ms) > 700) { shown = 0; $('fps').textContent = Math.round(gov.fps) + ' кадров/с, ' + gfx.size.join('×'); } }
// камера не заходит за колонны и стены
function clear(x, z, d) { const M = world().map, s = Math.sin(O.yaw), c = Math.cos(O.yaw); for (let q = 1; q < d; q += 0.1) { const px = x + s * q, pz = z + c * q; if (M.opaque(px, pz, 1.4) || M.discs.some((k) => k.top > 1 && Math.hypot(px - k.x, pz - k.z) < k.r + 0.35)) return Math.max(1, q - 0.25); } return d; }
function draw(dt) {
  const t = (U.uTime.value += dt), c = gfx.cam, k = kits[set]; lt += dt; O.idle += dt; if (O.idle > 4) O.yaw += dt * 0.12;
  mon.yaw += ((act === 'calm' ? -0.12 : act === 'hunt' ? -0.5 : -0.95) - mon.yaw) * (1 - Math.exp(-dt * 4)); mon.pyaw = mon.yaw; Object.assign(mon, { chasing: act !== 'calm', wind: 0, lunge: 0 }); if (act === 'lunge') { const q = lt % 2.4; if (q < 0.7) mon.wind = 0.2; else if (q < 1.35) mon.lunge = 0.2; }
  man.fear = act === 'calm' ? 0.15 : 1; man.sneak = act === 'lunge'; man.px = man.x; man.py = man.y; man.pz = man.z; man.pyaw = man.yaw; k.m.update(mon, 1, dt, t, act === 'calm' ? null : man); k.h.update(man, 1, dt, c, true);
  const port = innerWidth < innerHeight, kf = 1 - Math.exp(-dt * 5), vw = O.f === 'all' && set === 2 && act !== 'calm' ? [0.55, 1.5, -0.6] : VIEW[O.f]; for (let i = 0; i < 3; i++) O.v[i] += (vw[i] - O.v[i]) * kf; O.d += (O.dist - O.d) * kf; const cx = C.x + O.v[0], cy = O.v[1], cz = C.z + O.v[2], cp = Math.cos(O.pitch), D = clear(cx, cz, O.d * (port ? 1.12 : 1) * cp) / cp; c.position.set(cx + Math.sin(O.yaw) * cp * D, Math.max(0.22, cy - 0.1 + Math.sin(O.pitch) * D), cz + Math.cos(O.yaw) * cp * D); c.lookAt(cx, cy, cz); c.fov = port ? 58 : 42; c.updateProjectionMatrix(); c.updateMatrixWorld();
  const b = bright ? 1 : 0; lf.levels[0] = 0.16 + b * 0.6; lf.update(); gfx.near.position.set(C.x - 4, 2.9, C.z + 3.6); gfx.near.intensity = 9 + b * 34; gfx.near.distance = 16; gfx.near.color.setRGB(1, 0.66, 0.36); gfx.moon.target.position.set(C.x, 0, C.z); gfx.moon.position.set(C.x, 0, C.z).addScaledVector(MOON_DIR, 45); gfx.moon.target.updateMatrixWorld(); gfx.moon.intensity = 1.5 + b * 2; gfx.hemi.intensity = 0.16 + b * 1;
  gfx.torch.position.set(C.x + 3.4, 4.2, C.z - 4.8); gfx.torch.target.position.set(C.x + 0.4, 1.7, C.z); gfx.torch.target.updateMatrixWorld(); gfx.torch.color.setRGB(0.55, 0.75, 1); gfx.torch.intensity = 62 + b * 60; gfx.torch.angle = 0.6; gfx.hero.position.set(man.x + 0.3, 0.9, man.z + 0.45); gfx.hero.intensity = 0.55; gfx.maw.position.copy(k.m.maw); gfx.maw.color.set(SETS[set].glow); gfx.maw.intensity = k.m.glow() * [1.7, 3.4, 1.2][set];
  const u = gfx.mVol.uniforms; u.uDens.value = 0.055; u.uFog.value.setRGB(0.006, 0.009, 0.014).multiplyScalar(1 + b * 0.6); u.uSun.value.setRGB(0.035, 0.055, 0.09); U.uSky.value.setRGB(0.06, 0.085, 0.125); u.uMawC.value.set(SETS[set].glow); gfx.scene.environmentIntensity = 0.9 + b * 1.5; for (const p of [wv.snow, wv.dust]) { p.material.uniforms.uC.value.copy(c.position); p.material.uniforms.uPx.value = gfx.size[1]; } for (const q of U.uPush.value) q.set(0, -99, 0, 1);
  fit(); gfx.fx.sat = 0.95; gfx.render();
}
boot().catch((e) => { console.error(e); $('err').hidden = false; $('err').textContent = 'Не запустилось: ' + e.message + '. Нужен Safari или Chrome с WebGL 2.'; });
