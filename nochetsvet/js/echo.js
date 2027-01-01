// Как звук доходит до уха. Сквозь стену он глухой и тихий, а по воздуху огибает углы и приходит из дверного проёма. Закрытая штора этот путь перекрывает.
// От уха по открытым клеткам расходится волна; до любого источника тогда известны и длина пути, и последний угол, из-за которого его слышно.
import { T } from './map.js';
const hyp = Math.hypot, STEP = [[1, 0, 5], [-1, 0, 5], [0, 1, 5], [0, -1, 5], [1, 1, 7], [1, -1, 7], [-1, 1, 7], [-1, -1, 7]], FAR = 48, SPEED = 343;

export class Echo {
  constructor(M) { this.M = M; const n = M.W * M.H; this.d = new Uint16Array(n); this.from = new Int32Array(n); this.solid = new Uint8Array(n); for (let i = 0; i < n; i++) this.solid[i] = M.type[i] === T.VOID || M.top[i] > 2.4 ? 1 : 0; this.B = Array.from({ length: 8 }, () => []); this.x = this.z = -99; this.sig = -1; this.out = { d: 0, x: 0, z: 0, turn: 0 }; }
  open(i) { if (this.solid[i]) return false; const g = this.M.gate?.[i]; return !g || !(g.y <= 0.35); }
  // волна пересчитывается, только когда ухо сдвинулось или где-то закрылась штора
  listen(x, z) {
    const M = this.M; let sig = 0; if (M.doors) for (const g of M.doors) sig = sig * 2 % 1000003 + (g.y <= 0.35 ? 0 : 1); if (sig === this.sig && hyp(x - this.x, z - this.z) < 0.7) return false; this.sig = sig; this.x = x; this.z = z;
    const { W } = M, D = this.d.fill(65535), F = this.from, B = this.B, s = (z | 0) * W + (x | 0), lim = FAR * 5; for (const b of B) b.length = 0; D[s] = 0; F[s] = -1; B[0].push(s); let left = 1;
    for (let c = 0; left > 0 && c <= lim; c++) { const b = B[c & 7]; for (let k = 0; k < b.length; k++) { const i = b[k]; left--; if (D[i] !== c) continue; const X = i % W, Z = (i / W) | 0; for (const [a, e, w] of STEP) { const j = i + a + e * W; if (X + a < 0 || X + a >= W || j < 0 || j >= D.length || D[j] <= c + w || !this.open(j) || (w === 7 && (!this.open(i + a) || !this.open(i + e * W)))) continue; D[j] = c + w; F[j] = i; B[(c + w) & 7].push(j); left++; } } b.length = 0; }
    return true;
  }
  clear(x0, z0, x1, z1) { const M = this.M, d = hyp(x1 - x0, z1 - z0), n = Math.ceil(d / 0.3); for (let i = 1; i < n; i++) { const t = i / n; if (!this.open(((z0 + (z1 - z0) * t) | 0) * M.W + ((x0 + (x1 - x0) * t) | 0))) return false; } return true; }
  // откуда на самом деле слышно то, что звучит в (x, z). null - по воздуху не доходит
  way(x, z) {
    const { W } = this.M, D = this.d, F = this.from; let i = (z | 0) * W + (x | 0); if (D[i] === 65535) { let b = -1, bd = 65535; for (const [a, e] of STEP) { const j = i + a + e * W; if (D[j] < bd) { bd = D[j]; b = j; } } if (b < 0) return null; i = b; }
    const o = this.out, L = (this.L ||= []); L.length = 0; for (let j = i; j >= 0 && L.length < 400; j = F[j]) L.push(j); let lo = 0, hi = L.length - 1; while (lo < hi) { const m = (lo + hi) >> 1, j = L[m]; if (this.clear(this.x, this.z, (j % W) + 0.5, ((j / W) | 0) + 0.5)) hi = m; else lo = m + 1; }
    const j = L[lo]; o.x = (j % W) + 0.5; o.z = ((j / W) | 0) + 0.5; o.d = D[i] / 5; const ax = o.x - this.x, az = o.z - this.z, bx = x - o.x, bz = z - o.z, a = hyp(ax, az), b = hyp(bx, bz); o.turn = a > 0.3 && b > 0.3 ? Math.acos(Math.max(-1, Math.min(1, (ax * bx + az * bz) / a / b))) : 0; return o;
  }
  // стена впереди по лучу: от неё вернётся эхо
  wall(x, z, dx, dz, far = 60) { const M = this.M; for (let d = 1; d < far; d += 0.5) if (!this.open(((z + dz * d) | 0) * M.W + ((x + dx * d) | 0))) return d; return 0; }
}
export const delayOf = (d) => d / SPEED;
