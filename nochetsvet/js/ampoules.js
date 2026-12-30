// Демо «Девять ампул»: начало ночи в той же больнице, тем же светом и теми же телами, что в игре.
import * as THREE from '../vendor/three.min.js';
import { land, world } from './sim.js';
import { Gfx, Governor, QUALITY, Lightfield, U, makeEnv } from './gfx.js';
import { loadScans } from './scans.js';
import { makeTextures } from './textures.js';
import { stock } from './world.js';
import { buildWard } from './ward.js';
import { SETS } from './sets.js';
import { mould } from './sculpt.js';
import { Particles } from './fx.js';
import { Sound } from './audio.js';
import { Draw } from './draw9.js';

const $ = (i) => document.getElementById(i), nap = () => new Promise((r) => setTimeout(r, 0)), url = new URLSearchParams(location.search), snd = new Sound(), q0 = url.get('q') || ((navigator.deviceMemory || 8) <= 3 ? 'low' : 'medium');
let gfx, gov, D, last = 0, frozen = false;
const fit = () => gfx.resize(innerWidth, innerHeight, devicePixelRatio || 1);
const say = (t) => { const L = $('line'); L.classList.toggle('on', !!t); if (t) L.textContent = t; };
const clock = (s) => { const c = $('clock'), n = s === null ? '' : String(Math.ceil(s)); if ((c.hidden = !n)) return; if (c.textContent !== n) { c.textContent = n; c.classList.toggle('late', s <= 3); if (s <= 3) snd.play('tick', { v: 0.35, rate: 0.7 }); } };
// три фразы на выбор: каждая новая попытка показывает следующую
const LEAD = ['В одной из девяти ампул неизвестный вирус. Пьют все.', 'В одной ампуле неизвестный вирус. Если она твоя, бояться будут тебя.', 'В одной ампуле неизвестный вирус. Кто его выпьет, придёт за остальными.']; let turn = 0;
const lids = (k) => { for (const [i, s] of [['lidT', -1], ['lidB', 1]]) { const e = $(i); e.style.visibility = k > 0.001 ? 'visible' : 'hidden'; e.style.transform = `translateY(${s * (1 - k) * 104}%)`; } };
function finish({ role, name }) {
  const mon = role === 'monster'; $('fT').textContent = mon ? 'Ты Подкидыш' : 'Ты человек'; $('fP').textContent = mon ? 'Вирус был в твоей ампуле. Восемь человек разбежались по тёмной больнице, до рассвета их надо найти.' : `Вирус был в чужой ампуле. Подкидыш теперь ${name}. Вас осталось восемь, до рассвета надо дожить.`; $('fin').hidden = false;
}
function begin(fate) { $('fin').hidden = true; $('gate').classList.add('off'); say(''); clock(null); snd.start(); snd.voice = 'child'; snd.hall('tiled'); D.lead = LEAD[turn++ % 3]; D.start(fate); }

async function boot() {
  const bar = (p) => { $('bar').style.width = p + '%'; }, T = [], mark = (n) => T.push([n, Math.round(performance.now())]);
  gfx = new Gfx($('view'), q0); gfx.key = q0; const O = Object.keys(QUALITY); gov = new Governor(gfx, { drop: (i) => { const k = O.indexOf(gfx.key); if (k < 1 || url.has('q')) return false; gfx.setQuality(gfx.key = O[k - 1]); gov.set(i); fit(); return true; } }); gov.on = !url.has('fixed'); fit(); bar(5); await nap(); mark('gfx');
  const an = Math.min(gfx.q.aniso, gfx.r.capabilities.getMaxAnisotropy()), tex = makeTextures(gfx.r, gfx.q.tex, an, await loadScans(gfx.q.tex, an)); bar(24); await nap(); mark('tex');
  land('ward'); const M = world().map; gfx.ground(M); const lf = new Lightfield(M); lf.r = gfx.r; U.uFrost.value = 1e6; U.uCore.value.set(0, 0, M.W, M.H); U.uLF.value = lf.tex; const wv = await buildWard(gfx, M, tex, lf, async (p) => { bar(26 + p * 34); await nap(); }); lf.update(true); mark('ward');
  gfx.scene.environment = makeEnv(gfx.r); const s = SETS.find((q) => q.key === 'child'), kid = mould('child', () => new s.Monster(gfx.scene, tex, null)); kid.show(false); bar(70); await nap(); mark('kid');
  D = new Draw(gfx, { say, clock, lids, end: finish, snd, P: new Particles(gfx.scene) }); await D.build(tex, kid, wv.mats || stock(gfx, tex).mats, nap); bar(86); await nap(); mark('men');
  { let i = 0; for (const k of snd.prepare()) if (k && ++i % 6 === 0) await nap(); } mark('snd'); bar(94); await nap();
  await Promise.all([document.fonts?.load('400 40px Yeseva', 'Ящ'), document.fonts?.load('650 40px Onest', 'Ящ')]).catch(() => {});
  // все материалы собрать заранее: превращение не должно споткнуться
  D.start(null); D.show1(true); gfx.adopt(); draw(0.016); gfx.warm(); draw(0.016); D.show1(false); D.idleView(); draw(0.016); mark('warm'); bar(100); $('go').disabled = false; $('goText').textContent = 'Сесть за стол'; last = performance.now(); requestAnimationFrame(loop);
  $('go').addEventListener('click', () => begin(url.get('fate'))); $('again').addEventListener('click', () => begin(null)); for (const b of document.querySelectorAll('[data-f]')) b.addEventListener('click', () => begin(b.dataset.f));
  $('view').addEventListener('pointerdown', (e) => { e.preventDefault(); D.tap(e.clientX, e.clientY, innerWidth, innerHeight); }); addEventListener('keydown', (e) => { if (e.code === 'Space' || e.code === 'Enter') { if (D.phase && !e.target.closest?.('button')) { e.preventDefault(); D.tap(innerWidth / 2, innerHeight * 0.6, innerWidth, innerHeight); } } });
  window.__draw = { D, gfx, gov, snd, T, begin, draw, kid, wv, freeze(v) { frozen = v; } };
}
function draw(dt) { U.uTime.value += dt; D.tick(dt); fit(); gfx.render(); }
function loop(now) { requestAnimationFrame(loop); const ms = Math.max(0, now - last); last = now; if (frozen || document.hidden) return; draw(Math.min(0.05, ms / 1000)); gov.tick(ms); }
boot().catch((e) => { console.error(e); $('err').hidden = false; $('err').textContent = 'Не запустилось: ' + e.message + '. Нужен Safari или Chrome с WebGL 2.'; });
