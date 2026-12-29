// Ровность хода: не только средняя скорость, но и худшие кадры. Именно они и чувствуются рывками.
export class Pace {
  constructor(n = 7200) { this.b = new Float32Array(n); this.clear(); }
  clear() { this.i = this.n = 0; }
  push(ms) { if (!(ms > 0) || ms > 1000) return; this.b[this.i] = ms; this.i = (this.i + 1) % this.b.length; if (this.n < this.b.length) this.n++; }   // дольше секунды - это свёрнутая вкладка, а не рывок
  // худшие p кадров усредняются: так считают «1 % low»
  stats() {
    if (this.n < 60) return null; const a = this.b.slice(0, this.n).sort(), n = a.length, mean = (k) => { let s = 0; for (let i = n - k; i < n; i++) s += a[i]; return s / k; }, low = (p) => 1000 / mean(Math.max(1, Math.round(n * p)));
    return { n, avg: 1000 / mean(n), ms: mean(n), mid: a[n >> 1], worst: a[n - 1], low1: n >= 300 ? low(0.01) : null, low01: n >= 2000 ? low(0.001) : null };
  }
  text() { const s = this.stats(), f = (v, d = 0) => v.toFixed(d).replace('.', ','); return s ? `В игре, ${s.n} кадров: в среднем ${f(s.avg)} к/с (${f(s.ms, 1)} мс)${s.low1 ? `, худший 1 %: ${f(s.low1)}` : ''}${s.low01 ? `, худшие 0,1 %: ${f(s.low01)}` : ''}, самый долгий кадр ${f(s.worst)} мс` : 'В игре кадров пока мало: поиграйте минуту и проверьте снова'; }
}
