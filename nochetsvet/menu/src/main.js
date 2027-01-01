// Три меню на одном холсте. Каждое знает только себя: собраться, разложить текст, нарисовать кадр, показать вход в игру
import { $, GL, Finger, load, cl } from './gl.js';
import { Glass } from './glass.js';
import { Agar } from './agar.js';
import { Film } from './film.js';
import { Sheet } from './sheet.js';
import { Sign } from './sign.js';
import { Crowd } from './crowd.js';
import { Flow } from './flow.js';
const KINDS = { glass: { make: Glass, art: ['w-none', 'r-none', 'z-none', 'w-far', 'r-far', 'z-far', 'w-mid', 'r-mid', 'z-mid', 'w-near', 'r-near', 'z-near', 'dew', 'palm'] }, agar: { make: Agar, art: [] }, film: { make: Film, art: ['x-bone', 'x-soft', 'x-skull'] }, sheet: { make: Sheet, art: ['s-face', 's-hand'] }, sign: { make: Sign, art: ['g-a-l', 'g-a-a', 'g-a-n', 'g-b-l', 'g-b-a', 'g-b-n', 'g-c-l', 'g-c-a', 'g-c-n', 'g-d-l', 'g-d-a', 'g-d-n'] }, crowd: { make: Crowd, art: ['c-man', 'c-sh', 'y-man', 'y-sh'] }, flow: { make: Flow, art: ['t-map', 't-mask', 't-w0', 't-w1', 't-w2', 't-w3', 't-b0', 't-b1', 't-b2', 't-b3', 't-x'] } };
const ART = window.__ART || null, src = (k) => (ART ? ART[k] : `../art/${k}.webp`), cv = $('view'), g = new GL(cv), finger = new Finger(cv), made = {}; let kind = null, last = 0, scale = 1, slow = 0, fast = 0, frames = 0;
const boxes = (k) => { const B = {}, R = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, el = $(k); B.title = R(el.querySelector('h1')); let i = 0; for (const e of el.querySelectorAll('button')) B[i] = { ...R(e), text: e.textContent, lines: e.children.length ? [...e.children].map((c) => c.textContent) : null, size: parseFloat(getComputedStyle(e).fontSize), i: i++, ring: e.classList.contains('go') }; return B; };
const fit = () => { const d = Math.min(devicePixelRatio || 1, 1.6) * scale, w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }, lay = () => { fit(); if (made[kind]) made[kind].place?.(innerWidth, innerHeight, $(kind)), made[kind].layout(innerWidth, innerHeight, boxes(kind)); };
async function show(k) {
  if (!KINDS[k]) return; for (const b of $('pick').children) b.setAttribute('aria-pressed', b.dataset.k === k); for (const m of document.querySelectorAll('.menu')) m.classList.toggle('on', m.id === k); kind = null; try { localStorage.setItem('menu', k); } catch {}
  if (!made[k]) { $('wait').classList.remove('off'); const A = {}, L = KINDS[k].art; let n = 0; await Promise.all([document.fonts.load('600 40px "Shantell Sans"', 'Войти'), document.fonts.load('500 20px Golos', 'Войти'), document.fonts.load('800 99px Golos', 'infecti'), document.fonts.load('800 99px "Sofia Sans Condensed"', 'infecti'), document.fonts.load('700 40px "Sofia Sans Condensed"', 'Войти'), ...L.map(async (a) => { A[a] = await load(src(a)); $('wait').textContent = `Загружаю ${Math.round(++n / L.length * 100)} %`; })]); made[k] = new KINDS[k].make(g, A); $('wait').classList.add('off'); } else made[k].reset(); kind = k; lay(); last = performance.now();
}
function loop(now) {
  requestAnimationFrame(loop); if (!kind || window.__hold) return; const ms = now - last, dt = cl(ms / 1000, 0.001, 0.05); last = now; frames++;
  // чёткость держит плавность: не успевает, холст мельче; запас есть, крупнее
  if (ms < 200 && frames > 30) { slow = ms > 21 ? slow + 1 : Math.max(0, slow - 0.5); fast = ms < 17.6 ? fast + 1 : 0; if (slow > 24 && scale > 0.5) { scale = Math.max(0.5, scale * 0.86); slow = fast = 0; fit(); } else if (fast > 420 && scale < 1) { scale = Math.min(1, scale * 1.1); fast = 0; fit(); } }
  finger.step(dt); made[kind].frame(dt, finger, scale);
}
$('pick').addEventListener('click', (e) => { const k = e.target.dataset.k; if (k) show(k); });
document.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (!b || !kind) return; made[kind].enter?.(); setTimeout(() => { $('end').firstElementChild.textContent = `Здесь начнётся ночь: вы ${b.dataset.go}. Коснитесь, чтобы вернуться в меню`; $('end').classList.add('on'); }, made[kind].exit || 900); });
$('end').addEventListener('click', () => { $('end').classList.remove('on'); made[kind]?.reset(); lay(); });
for (const t of ['resize', 'orientationchange']) addEventListener(t, () => setTimeout(lay, 60)); document.addEventListener('contextmenu', (e) => e.preventDefault());
window.__menu = { show, made, finger, g, get kind() { return kind; }, run(n, dt = 1 / 60, f) { for (let i = 0; i < n; i++) { f?.(i, finger); finger.step(dt); made[kind].frame(dt, finger, 1); } } };
let first = 'crowd'; try { first = KINDS[location.hash.slice(1)] ? location.hash.slice(1) : localStorage.getItem('menu') || first; } catch {} show(KINDS[first] ? first : 'crowd').catch((e) => { $('wait').classList.remove('off'); $('wait').textContent = 'Не запустилось: ' + e.message.slice(0, 200); console.error(e); }); requestAnimationFrame(loop);
