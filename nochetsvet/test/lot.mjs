// Честен ли жребий: node test/lot.mjs [сколько]. Игрок ведёт себя по-разному, а шанс стать чудовищем обязан остаться 1 из 9.
import { Lot, N } from '../js/lot.js';
const K = +process.argv[2] || 200000, WAYS = { 'берёт сразу, не меняется': [0, 0], 'ждёт последнюю': [8, 0], 'берёт сразу, меняется направо': [0, 1], 'берёт четвёртой, меняется налево': [3, 8], 'как попало': [-1, -1] };
let bad = 0; for (const [name, [turn, side]] of Object.entries(WAYS)) {
  let hit = 0, far = 0; const seat = Array(N).fill(0);
  for (let k = 0; k < K; k++) {
    const L = new Lot(), t = turn < 0 ? (Math.random() * N) | 0 : turn, men = [1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5);
    for (let i = 0; i <= 8; i++) { if (i === t) { const s = [...L.slot.keys()].filter((q) => L.slot[q] >= 0); L.take(0, s[(Math.random() * s.length) | 0]); } if (i < 8) { const s = L.choose(men[i]); far = Math.max(far, Math.min(Math.abs(s - men[i]), N - Math.abs(s - men[i]))); if (!L.take(men[i], s)) throw Error('занято'); } }
    if (new Set(L.own).size !== N || L.own.includes(-1)) throw Error('ампул не девять'); L.swap(3, 4); const q = side < 0 ? [0, 1, 8][(Math.random() * 3) | 0] : side; if (q) L.swap(0, q); const w = L.who(); seat[w]++; if (!w) hit++;
  }
  const p = hit / K, e = 4 * Math.sqrt((1 / 9) * (8 / 9) / K), ok = Math.abs(p - 1 / 9) < e; if (!ok) bad++; console.log(ok ? 'да ' : 'НЕТ', name.padEnd(36), (p * 100).toFixed(2) + ' %, должно быть 11.11 ± ' + (e * 100).toFixed(2), '| по местам', seat.map((v) => (v / K * 100).toFixed(1)).join(' '), '| тянулись не дальше', far);
}
for (const f of ['man', 'mon']) for (let k = 0; k < 2000; k++) { const L = new Lot(Math.random, f); for (let i = 0; i < 9; i++) L.take(i, i); if ((L.who() === 0) !== (f === 'mon')) { bad++; console.log('НЕТ заданный исход', f); break; } }
process.exit(bad ? 1 : 0);
