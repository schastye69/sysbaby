// Проводка больницы. Здание питают три щита в коридорах: северный, левый и правый. Чудовище рвёт провода сколько хочет, и гаснет та часть, которую питал щит.
// Сам свет не возвращается: провода надо скрутить руками. Это долго, слышно издалека, и стоишь спиной к коридору. Порвать можно снова, и тогда всё сначала.
// Пульт охраны без сети команд не отдаёт, но опущенные шторы держат ригели: им ток не нужен.
import { WIRES as W } from './config.js';
import { Q } from './hospital.js';
const hyp = Math.hypot;

// Помещения, у которых своя линия: каждая комната и каждый отрезок коридора длиной с десяток метров. К ним же - места для щитков: глухая стена коридора, без дверей, кнопок и мебели рядом
export function circuits(M, wall, free) {
  const parts = [], of = new Int16Array(M.W * M.H).fill(-1), put = (x0, z0, x1, z1, r) => { const id = parts.length; parts.push({ id, x0, z0, x1, z1, r, n: (x1 - x0) * (z1 - z0) }); for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) of[z * M.W + x] = id; };
  for (const r of M.rooms) { const w = r.x1 - r.x0, d = r.z1 - r.z0, n = r.r === Q.HALL ? Math.round(Math.max(w, d) / 11.5) : 1, c = (i, a, b) => Math.round(a + (b - a) * i / n); for (let i = 0; i < n; i++) w > d ? put(c(i, r.x0, r.x1), r.z0, c(i + 1, r.x0, r.x1), r.z1, r.r) : put(r.x0, c(i, r.z0, r.z1), r.x1, c(i + 1, r.z0, r.z1), r.r); }
  for (const d of M.doors) { const j = d.ax === 'x' ? [(d.z0 - 1) * M.W + (d.x | 0), d.z1 * M.W + (d.x | 0)] : [(d.z | 0) * M.W + d.x0 - 1, (d.z | 0) * M.W + d.x1], p = of[j[0]] >= 0 ? of[j[0]] : of[j[1]]; for (let z = d.z0; z < d.z1; z++) for (let x = d.x0; x < d.x1; x++) of[z * M.W + x] = p; }   // проём светится вместе с тем, что за ним
  for (const h of M.holes) of[h.z * M.W + h.x] = Math.max(of[h.z * M.W + h.x - 1], of[h.z * M.W + h.x + 1], of[(h.z - 1) * M.W + h.x], of[(h.z + 1) * M.W + h.x]);
  const box = [], ok = (x, z, nx, nz) => { const a = nz ? 1 : 0, b = nx ? 1 : 0; for (let t = -1.1; t <= 1.11; t += 0.55) if (!wall(x + a * t - nx * 0.3, z + b * t - nz * 0.3) || !free(x + a * t + nx * 0.5, z + b * t + nz * 0.5) || !free(x + a * t * 0.8 + nx * 1.5, z + b * t * 0.8 + nz * 1.5)) return false; return M.doors.every((d) => d.btn.every((q) => hyp(q.x - x, q.z - z) > 1.2)) && M.windows.every((w) => hyp(w.x - x, w.z - z) > 2.2) && M.loose.every((o) => hyp(o.x - x, o.z - z) > 0.9); };
  for (const [x, z, nx, nz] of [[45, 17, 0, 1], [21, 43, 0, 1], [85, 47, 0, -1]]) for (let t = 0, s = 0; t < 9; t += 0.5) { for (const e of [t, -t]) { const a = x + (nz ? e : 0), b = z + (nx ? e : 0); if (!s && ok(a, b, nx, nz)) { box.push({ id: box.length, k: 'wires', x: a, z: b, y: 0, nx, nz }); s = 1; } } if (s) break; }
  // чья это часть здания: до какого щита от середины помещения ближе идти. Волна идёт от всех щитов сразу, стены обходит
  const N = M.W * M.H, own = new Int8Array(N).fill(-1), q = []; for (const s of box) { const i = ((s.z + s.nz * 0.5) | 0) * M.W + ((s.x + s.nx * 0.5) | 0); own[i] = s.id; q.push(i); } for (let i = 0; i < q.length; i++) for (const e of [1, -1, M.W, -M.W]) { const j = q[i] + e; if (j >= 0 && j < N && own[j] < 0 && of[j] >= 0) { own[j] = own[q[i]]; q.push(j); } }
  for (const p of parts) { const n = new Array(box.length).fill(0); for (let z = p.z0; z < p.z1; z++) for (let x = p.x0; x < p.x1; x++) { const k = own[z * M.W + x]; if (k >= 0) n[k]++; } p.zone = n.indexOf(Math.max(...n)); }
  return Object.assign(M, { parts, partOf: of, shields: box });
}
export const SIDES = ['северная часть', 'левое крыло', 'правое крыло'], IN = ['в северной части', 'в левом крыле', 'в правом крыле'];
const at = (M, x, z) => M.partOf[(z | 0) * M.W + (x | 0)];
// line - от какого щита питается помещение: почти всегда от своего, но несколько линий в каждой части перекинуты к соседям, какие - каждую ночь по-своему.
// cut - порван ли щит, fix - на сколько уже скручен, off - какие помещения сейчас без света
export function current(M, rnd) {
  const n = M.shields.length, line = Int8Array.from(M.parts, (p) => p.zone), keep = new Set(M.shields.map((s) => at(M, s.x + s.nx, s.z + s.nz))); if (M.post) keep.add(at(M, M.post.x1 + 0.5, M.post.z));
  for (let z = 0; z < n; z++) { const L = M.parts.filter((p) => p.zone === z && !keep.has(p.id)).map((p) => [rnd(), p.id]).sort((a, b) => a[0] - b[0]), k = Math.round(M.parts.filter((p) => p.zone === z).length * W.stray); L.slice(0, k).forEach(([, id], i) => { line[id] = (z + 1 + (i % (n - 1))) % n; }); }
  return { line, cut: new Array(n).fill(false), fix: new Array(n).fill(0), at: new Array(n).fill(-99), off: new Uint8Array(M.parts.length), dark: 0, n: 0, mended: 0 };
}
const spread = (S) => { const w = S.wires; w.dark = 0; for (let i = 0; i < w.off.length; i++) { w.off[i] = w.cut[w.line[i]] ? 1 : 0; w.dark += w.off[i]; } };
export const unlit = (S, x, z) => { const w = S.wires; if (!w || !w.dark) return false; const p = at(S.map, x, z); return p >= 0 && w.off[p] === 1; };
// пост охраны без сети: экраны чёрные, команд не отдать
export const blind = (S) => { const P = S.map.post; return !!S.wires?.dark && !!P && unlit(S, P.x1 + 0.5, P.z); };
const nearest = (S, o, r, f) => { let b = null, bd = r; for (const s of S.map.shields) { const x = o.x - s.x, z = o.z - s.z, d = hyp(x, z); if (d < bd && f(s) && x * s.nx + z * s.nz > 0.2) { bd = d; b = s; } } return b; };
// Целый щит, до которого достаёт лапа, и порванный, до которого достают руки
export const shield = (S, m, r = W.reach) => (S.wires ? nearest(S, m, r, (s) => !S.wires.cut[s.id]) : null);
export const broken = (S, g, r = W.hand) => (S.wires?.dark ? nearest(S, g, r, (s) => S.wires.cut[s.id]) : null);
export function rip(S, m, s, dt) {
  const w = S.wires, was = m.jack || 0, n = 5; m.jack = was + dt / W.tear; if (!was || ((m.jack * n) | 0) !== ((was * n) | 0)) { S.emit({ t: 'spark', m: m.id, x: s.x + s.nx * 0.12, y: 1.5, z: s.z + s.nz * 0.12, nx: s.nx, nz: s.nz, k: m.jack }); S.noise(s.x, s.z, 16, m.id); }
  if (m.jack < 1) return false; m.jack = 0; w.cut[s.id] = true; w.fix[s.id] = 0; w.at[s.id] = S.t; w.n++; spread(S); if (m.stat) m.stat.wires = (m.stat.wires || 0) + 1;
  S.emit({ t: 'dark', m: m.id, x: s.x, y: 1.5, z: s.z, s: s.id, share: w.dark / w.off.length }); S.noise(s.x, s.z, 24, m.id); return true;
}
// Скрутка: жила за жилой. Каждая схватывается с искрой, и этот треск слышно. Скрученное не пропадает, если пришлось бросить и бежать. Вдвоём вдвое быстрее
export function mend(S, g, s, dt) {
  const w = S.wires, was = w.fix[s.id], v = (g.knit = w.fix[s.id] = was + dt / W.mend), n = W.cores; if (((v * n + 1e-6) | 0) !== ((was * n + 1e-6) | 0)) { S.emit({ t: 'join', id: g.id, s: s.id, x: s.x + s.nx * 0.12, y: 1.45, z: s.z + s.nz * 0.12, k: v }); S.noise(s.x, s.z, W.hum, g.id); }
  if (v < 1) return false; w.cut[s.id] = false; w.fix[s.id] = 0; w.mended++; spread(S); if (g.stat) g.stat.mends = (g.stat.mends || 0) + 1;
  S.emit({ t: 'light', id: g.id, s: s.id, x: s.x, y: 1.5, z: s.z }); S.noise(s.x, s.z, 14, g.id); return true;
}
