// Проверка регулятора кадров на выдуманных планшетах: node test/governor.mjs
// Планшет задан ценой полного кадра в мс при масштабе 1 и частотой экрана.
import { Governor } from '../js/gfx.js';
function run(cost, hz, sec = 40, spike = 0) {
  const g = { scale: 1 }, v = 1000 / hz; let drops = 0; const q = new Governor(g, () => { drops++; cost *= 0.6; q.set(1); }, 1); let t = 0, moves = 0, was = g.scale; const late = [];
  while (t < sec * 1000) { const c = cost * (0.25 + 0.75 * g.scale * g.scale) + (spike && Math.random() < spike ? 20 : 0), ms = Math.max(1, Math.ceil(c / v - 0.02)) * v + (Math.random() - 0.5) * 0.6; q.tick(ms); t += ms; if (g.scale !== was) { moves++; was = g.scale; } if (t > 10000) late.push(ms); }
  late.sort((a, b) => a - b); return `цена ${cost.toFixed(0).padStart(3)} мс, экран ${hz} Гц: ${(1000 / (late.reduce((a, b) => a + b, 0) / late.length)).toFixed(0)} к/с после разгона, масштаб ${g.scale}, смен ${moves}, понижений качества ${drops}`;
}
for (const hz of [60, 120]) for (const c of [6, 12, 20, 30, 45, 70]) console.log(run(c, hz));
console.log('с редкими рывками:', run(12, 60, 40, 0.02));
