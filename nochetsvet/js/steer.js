// Обвод препятствий для живого игрока. Пальцем по стеклу в проём не попасть с точностью до полуметра, а плечи и щупальца
// у настоящего тела сами чувствуют косяк и обходят угол кровати. Здесь то же самое: вперёд пущен щуп шириной с тело.
// Если прямо занято, а рядом, не дальше lim метров вбок, есть проход на ту же сторону, тело заранее смещается к нему.
// Направление взгляда и скорость не меняются, в глухую стену никто не сворачивает.
const P = { x: 0, z: 0 }, hyp = Math.hypot;
// сколько метров из точки x,z по ходу u проходит круг радиуса r; top - дальше не смотреть
function run(M, x, z, ux, uz, r, lim, top) { for (let d = 0; d <= top; d += 0.3) { P.x = x + ux * d; P.z = z + uz * d; if (M.collide(P, r, lim)) { const e = (P.x - x - ux * d) * ux + (P.z - z - uz * d) * uz; if (hyp(P.x - x - ux * d, P.z - z - uz * d) > 0.03 || e < -0.01) return d; } } return top; }
// o: состояние, хранится у того, кто идёт (side - выбранная сторона, чтобы не метаться). Возвращает боковую скорость, м/с: плюс - вправо от хода
export function steer(M, o, p, ux, uz, v, r, limit, lim = 1.9, see = 3.4) {
  const need = 2.2, a = run(M, p.x, p.z, ux, uz, r, limit, see); if (a >= see) { o.side = 0; return 0; }
  let best = 0, cost = 1e9; for (let s = 0.2; s <= lim; s += 0.2) for (const g of [1, -1]) {
    if (s > cost) break; const k = s * g, x = p.x - uz * k, z = p.z + ux * k; P.x = x; P.z = z; if (M.collide(P, r, limit)) continue;
    if (run(M, x, z, ux, uz, r, limit, a + need) < a + need) continue; const d = hyp(k, 0.01), w = run(M, p.x, p.z, -uz * g, ux * g, r * 0.9, limit, d); if (w < d - 0.15) continue;
    const c = s + (o.side && o.side !== g ? 0.5 : 0); if (c < cost) { cost = c; best = k; }
  }
  if (!best) { o.side = 0; return 0; } o.side = Math.sign(best); const t = Math.max(0.08, (a - 0.05) / Math.max(v, 1)); return o.side * Math.min(Math.abs(best) / t * 1.25 + 0.6, Math.max(3, v) * 1.1);
}
