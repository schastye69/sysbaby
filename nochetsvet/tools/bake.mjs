// Запекание своей одежды: node tools/bake.mjs папка [масштаб 1] [костюмы] -> по два сырых файла на атлас (цвет RGB, данные nx ny шероховатость материал)
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
const [, , dir = '.', K = '1', kinds = 'rain,winter,bee,props', only = ''] = process.argv;
if (isMainThread) {
  const { ATLAS } = await import('../js/ownshape.js'), t0 = Date.now(), jobs = []; for (const kind of kinds.split(',')) for (const atlas of kind === 'props' ? ['p'] : ['h', 'b']) if (!only || only === atlas) jobs.push({ kind, atlas });
  for (const j of jobs) {
    const [W, H] = ATLAS[j.atlas].map((q) => Math.round(q * +K)), N = 4, col = new Uint8Array(new SharedArrayBuffer(W * H * 3)), dat = new Uint8Array(new SharedArrayBuffer(W * H * 4)), hit = new Uint8Array(new SharedArrayBuffer(W * H));
    await Promise.all([...Array(N)].map((_, i) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { ...j, i, N, W, H, col, dat, hit } }); w.on('message', (m) => m && console.log(m)); w.on('error', no); w.on('exit', ok); })));
    // поля вокруг островков: иначе на стыках видна чужая краска
    for (let pass = 0; pass < 6; pass++) { const add = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = y * W + x; if (hit[p]) continue; let n = 0, s = [0, 0, 0, 0, 0, 0, 0]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = Y * W + X; if (!hit[q]) continue; n++; for (let k = 0; k < 3; k++) s[k] += col[q * 3 + k]; for (let k = 0; k < 4; k++) s[3 + k] += dat[q * 4 + k]; } if (n) add.push([p, s.map((v) => v / n)]); } for (const [p, s] of add) { for (let k = 0; k < 3; k++) col[p * 3 + k] = s[k]; for (let k = 0; k < 4; k++) dat[p * 4 + k] = s[3 + k]; hit[p] = 1; } }
    for (let p = 0; p < W * H; p++) if (!hit[p]) { dat[p * 4] = dat[p * 4 + 1] = 128; dat[p * 4 + 2] = 200; col[p * 3] = col[p * 3 + 1] = col[p * 3 + 2] = 40; }
    writeFileSync(`${dir}/${j.kind}-${j.atlas}.raw`, Buffer.concat([Buffer.from(new Uint32Array([W, H]).buffer), Buffer.from(col), Buffer.from(dat)])); console.log(j.kind, j.atlas, W, H, ((Date.now() - t0) / 1000).toFixed(0) + ' с');
  }
} else {
  const { PARTS, build, ATLAS } = await import('../js/ownshape.js'), { DETAIL } = await import('./detail.mjs'), { kind, atlas, i: me, N, W, H, col, dat, hit } = workerData, { hypot, max, min, floor, ceil } = Math;
  for (const p of PARTS(kind)) {
    if (p.atlas !== atlas) continue; const g = build(p), P = g.attributes.position.array, Nn = g.attributes.normal.array, T = g.attributes.tangent.array, UV = g.attributes.uv.array, I = g.index.array, D = DETAIL[p.key](kind), f = (x, y, z) => p.f(x, y, z) - D.h(x, y, z), e = p.key === 'torch' ? 0.00012 : p.key === 'glove' ? 0.00016 : p.key === 'sleeve' ? 0.0003 : 0.00055, S = p.key === 'torch' ? 0.8 : p.key === 'glove' ? 1 : p.key === 'sleeve' ? 1.7 : 3; if (!me) parentPort.postMessage(`${kind} ${p.key}: ${I.length / 3} тр., ${P.length / 3} верш.`);
    let bad = 0; for (let t = 0; t < I.length; t += 3) {
      const a = I[t], b = I[t + 1], c = I[t + 2], ax = UV[a * 2] * W, ay = UV[a * 2 + 1] * H, bx = UV[b * 2] * W, by = UV[b * 2 + 1] * H, cx = UV[c * 2] * W, cy = UV[c * 2 + 1] * H, A = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(A) < 1e-6) continue; if (Math.abs(A) > 4e4) bad++;
      const x0 = max(0, floor(min(ax, bx, cx) - 1)), x1 = min(W - 1, ceil(max(ax, bx, cx) + 1)), y0 = max(0, floor(min(ay, by, cy) - 1)), y1 = min(H - 1, ceil(max(ay, by, cy) + 1));
      for (let y = y0; y <= y1; y++) { if ((y >> 3) % N !== me) continue; for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5; let w1 = ((px - ax) * (cy - ay) - (cx - ax) * (py - ay)) / A, w2 = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / A, w0 = 1 - w1 - w2; const q = y * W + x, eps = 0.35 / Math.sqrt(Math.abs(A)) ; if (w0 < -eps || w1 < -eps || w2 < -eps) continue; const inside = w0 >= 0 && w1 >= 0 && w2 >= 0; if (hit[q] && !inside) continue;
        const v = (R, s, k) => R[a * s + k] * w0 + R[b * s + k] * w1 + R[c * s + k] * w2; let X = v(P, 3, 0), Y = v(P, 3, 1), Z = v(P, 3, 2), nx = v(Nn, 3, 0), ny = v(Nn, 3, 1), nz = v(Nn, 3, 2), l = hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; let tx = v(T, 4, 0), ty = v(T, 4, 1), tz = v(T, 4, 2); l = hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; const w = T[a * 4 + 3], ux = (ny * tz - nz * ty) * w, uy = (nz * tx - nx * tz) * w, uz = (nx * ty - ny * tx) * w;
        for (let k = 0; k < 4; k++) { const d = max(-0.003 * S, min(0.003 * S, f(X, Y, Z))) * 0.9; X -= nx * d; Y -= ny * d; Z -= nz * d; }
        let mx = f(X + e, Y, Z) - f(X - e, Y, Z), my = f(X, Y + e, Z) - f(X, Y - e, Z), mz = f(X, Y, Z + e) - f(X, Y, Z - e); l = hypot(mx, my, mz) || 1; mx /= l; my /= l; mz /= l;
        let ao = 0; for (const [h, k] of [[0.0006, 0.3], [0.0018, 0.3], [0.006, 0.22], [0.02, 0.18]]) { const d = h * (h > 0.005 ? 1 : S); ao += k * max(0, min(1, f(X + mx * d, Y + my * d, Z + mz * d) / d * 1.06)); } const d = 0.0011 * S, cav = max(0, min(1, f(X + nx * d, Y + ny * d, Z + nz * d) / d)), edge = max(0, min(1, 1.15 - max(0, -f(X - nx * d, Y - ny * d, Z - nz * d) / d) * 1.05 + (D.h(X, Y, Z) > 0.0002 ? 0.12 : 0)));
        const s = D.paint(X, Y, Z, { cav, edge }), sh = 0.16 + 0.84 * ao ** 1.5; for (let k = 0; k < 3; k++) { const u = max(0, min(1, s[k] * sh)); col[q * 3 + k] = Math.round(255 * (u < 0.0031308 ? u * 12.92 : 1.055 * u ** (1 / 2.4) - 0.055)); }
        dat[q * 4] = Math.round(127.5 + 127.5 * (mx * tx + my * ty + mz * tz)); dat[q * 4 + 1] = Math.round(127.5 + 127.5 * (mx * ux + my * uy + mz * uz)); dat[q * 4 + 2] = Math.round(255 * max(0, min(1, s[3]))); dat[q * 4 + 3] = Math.round(255 * s[4]); hit[q] = inside ? 1 : hit[q] || 1;
      } }
    } if (bad && !me) parentPort.postMessage(`  ${bad} растянутых треугольников`); void ATLAS;
  }
}
