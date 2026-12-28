// Проверка регулятора кадров на выдуманных планшетах: node test/governor.mjs
// Планшет задан ценой полного кадра в мс при масштабе 1 и частотой экрана. Начало игры - с шага, выбранного замером.
import { Governor } from '../js/gfx.js';
function run(cost, hz, { sec = 60, spike = 0, start = null, heat = 1 } = {}) {
  const g = { scale: 1 }, v = 1000 / hz; let drops = 0, rises = 0; const c0 = cost;
  const q = new Governor(g, { drop: () => { drops++; cost *= 0.6; q.set(1); }, rise: () => { rises++; } }, 0); start === null ? q.fit(cost) : q.set(start);
  const first = q.i; let t = 0, moves = 0, was = g.scale; const late = [];
  while (t < sec * 1000) { const c = cost * (t > sec * 500 ? heat : 1) * (0.25 + 0.75 * g.scale * g.scale) + (spike && Math.random() < spike ? 20 : 0), ms = Math.max(1, Math.ceil(c / v - 0.02)) * v + (Math.random() - 0.5) * 0.6; q.tick(ms); t += ms; if (g.scale !== was) { moves++; was = g.scale; } if (t > 10000) late.push(ms); }
  const slow = late.filter((m) => m > 17.6).length / late.length * 100;
  return `цена ${String(c0).padStart(3)} мс, экран ${String(hz).padStart(3)} Гц: ${(1000 / (late.reduce((a, b) => a + b, 0) / late.length)).toFixed(0).padStart(3)} к/с, кадров дольше 1/60 с: ${slow.toFixed(1)}%, шаг ${first}→${q.i}, смен ${moves}, проще ${drops}, богаче ${rises}`;
}
for (const hz of [60, 120]) for (const c of [4, 8, 14, 22, 35, 60]) console.log(run(c, hz));
console.log('редкие рывки:   ', run(12, 60, { spike: 0.02 }));
console.log('нагрелся на 60%:', run(14, 60, { heat: 1.6 }));
console.log('начал с худшего:', run(6, 60, { start: 6, sec: 90 }));
// Планшет, у которого кадр съедают не точки, а вершины: резкость менять бесполезно, помогает только набор проще
function stiff(cost, tiers, { sec = 40 } = {}) {
  const g = { scale: 1 }, v = 1000 / 60; let k = tiers, t = 0, first = 0; const q = new Governor(g, { drop: (i) => { if (!k) return false; k--; cost *= 0.55; q.set(i); return true; } }, 0), c0 = cost, late = [];
  while (t < sec * 1000) { const c = cost * (0.92 + 0.08 * g.scale * g.scale), ms = Math.max(1, Math.ceil(c / v - 0.02)) * v + (Math.random() - 0.5) * 0.6; q.tick(ms); t += ms; if (!first && ms < 17.6) first = t; if (t > sec * 700) late.push(ms); }
  return `вершины ${String(c0).padStart(3)} мс, наборов ниже ${tiers}: ${(1000 / (late.reduce((a, b) => a + b, 0) / late.length)).toFixed(0).padStart(3)} к/с, шаг разрешения ${q.i}, осталось наборов ${k}, 60 к/с через ${first ? (first / 1000).toFixed(1) + ' с' : '-'}`;
}
console.log(stiff(28, 2)); console.log(stiff(66, 2)); console.log(stiff(66, 3)); console.log(stiff(66, 0));
