// Жребий «Девять ампул»: кто какую взял, кто с кем поменялся и у кого была та самая. Только правила, без картинки.
export const N = 9;
const ring = (a, b) => { const d = Math.abs(a - b) % N; return Math.min(d, N - d); };
export class Lot {
  // fate: 'man' или 'mon' - исход задан заранее, это нужно только для показа. В игре его не передают
  constructor(R = Math.random, fate = null) {
    this.R = R; this.fate = fate; this.slot = Array.from({ length: N }, (_, i) => i); this.own = Array(N).fill(-1); this.used = Array(N).fill(false); this.bad = (R() * N) | 0;
  }
  get left() { return this.slot.filter((a) => a >= 0); }
  // место i забирает ампулу со своего места на подносе s
  take(i, s) { if (this.own[i] >= 0 || this.slot[s] < 0) return false; this.own[i] = this.slot[s]; this.slot[s] = -1; return true; }
  // хватит ли оставшимся рук: каждому достаётся ампула не дальше d мест от него. Живому игроку (место 0) годится любая
  fits(men, slots, d) {
    const to = new Map(), go = (m, seen) => { for (const s of slots) if (ring(m, s) <= d && !seen.has(s)) { seen.add(s); if (!to.has(s) || go(to.get(s), seen)) { to.set(s, m); return true; } } return false; };
    return men.every((m) => go(m, new Set()));
  }
  // что возьмёт бот: обычно соседнюю, иногда тянется дальше, но так, чтобы и другим хватило рук
  choose(i) {
    const slots = [...Array(N).keys()].filter((s) => this.slot[s] >= 0), men = [...Array(N).keys()].filter((m) => m && m !== i && this.own[m] < 0);
    for (let d = 1; d < N; d++) { const L = slots.filter((s) => ring(i, s) <= d && this.fits(men, slots.filter((q) => q !== s), Math.max(d, 2))); if (L.length) return L[(this.R() * L.length) | 0]; }
    return slots[0];
  }
  swap(a, b) { if (this.used[a] || this.used[b]) return false; [this.own[a], this.own[b]] = [this.own[b], this.own[a]]; this.used[a] = this.used[b] = true; return true; }
  // у кого она была. Все ампулы на вид одинаковы, поэтому заданный исход подменяет только номер
  who() {
    if (this.fate === 'mon') this.bad = this.own[0]; else if (this.fate === 'man' && this.own[0] === this.bad) this.bad = this.own[1 + ((this.R() * (N - 1)) | 0)];
    return this.own.indexOf(this.bad);
  }
}
