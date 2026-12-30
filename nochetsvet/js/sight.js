// Что видно из глаз. Сверху, по клеткам карты, во все стороны идут лучи и останавливаются о стены до потолка и опущенные шторы.
// Комнаты за стеной, люди в них и их тени не рисуются вовсе: в больнице это больше половины кадра.
import { T } from './map.js';

const RAYS = 360, DX = new Float32Array(RAYS), DZ = new Float32Array(RAYS); for (let i = 0; i < RAYS; i++) { const a = (i + 0.37) * Math.PI * 2 / RAYS; DX[i] = Math.cos(a); DZ[i] = Math.sin(a); }
export class Sight {
  constructor(M, high) { this.M = M; const n = M.W * M.H; this.wall = new Uint8Array(n); for (let i = 0; i < n; i++) this.wall[i] = M.type[i] === T.VOID || (M.type[i] === T.WALL && M.top[i] > high) ? 1 : 0; this.see = new Uint32Array(n); this.n = 0; this.x = this.z = 1e9; this.shut = -1; this.all = true; }
  look(x, z, far) {
    const { M, wall, see } = this, { W, H, gate } = M; let shut = 0; for (const d of M.doors) if (d.y < 0.06) shut += 1 + d.id * 97; if (Math.abs(x - this.x) + Math.abs(z - this.z) < 1e-3 && shut === this.shut) return; this.x = x; this.z = z; this.shut = shut;
    const cx = Math.floor(x), cz = Math.floor(z); if ((this.all = cx < 0 || cz < 0 || cx >= W || cz >= H || !!wall[cz * W + cx])) return;   // глаза внутри стены: ничего не прячем
    const n = ++this.n; see[cz * W + cx] = n;
    for (let r = 0; r < RAYS; r++) {
      const dx = DX[r], dz = DZ[r], sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ix = Math.abs(1 / dx), iz = Math.abs(1 / dz); let gx = cx, gz = cz, tx = (dx > 0 ? cx + 1 - x : x - cx) * ix, tz = (dz > 0 ? cz + 1 - z : z - cz) * iz;
      for (;;) { let t; if (tx < tz) { t = tx; tx += ix; gx += sx; } else { t = tz; tz += iz; gz += sz; } if (t > far || gx < 0 || gz < 0 || gx >= W || gz >= H) break; const i = gz * W + gx; if (wall[i]) break; see[i] = n; const d = gate[i]; if (d && d.y < 0.06) break; }
    }
  }
  // есть ли внутри прямоугольника пол больницы: то, что снаружи за окнами, стенами не прячем
  inside(x0, z0, x1, z1) { const { W, H } = this.M; for (let z = Math.max(0, Math.floor(z0)), e = Math.min(H - 1, Math.floor(z1)); z <= e; z++) for (let x = Math.max(0, Math.floor(x0)), f = Math.min(W - 1, Math.floor(x1)); x <= f; x++) if (!this.wall[z * W + x]) return true; return false; }
  // видна ли хоть одна клетка прямоугольника
  box(x0, z0, x1, z1) { if (this.all) return true; const { W, H } = this.M, { see, n } = this; for (let z = Math.max(0, Math.floor(z0)), e = Math.min(H - 1, Math.floor(z1)); z <= e; z++) for (let x = Math.max(0, Math.floor(x0)), f = Math.min(W - 1, Math.floor(x1)); x <= f; x++) if (see[z * W + x] === n) return true; return false; }
  near(x, z, r) { return this.box(x - r, z - r, x + r, z + r); }
}
