// Нарисованное при загрузке: заснеженный ельник за стеклом, морозные перья на стёклах, облака.
import * as THREE from '../vendor/three.min.js';
import { rng } from './map.js';

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

// Четыре разные ели в ряд. Ветви висят под снегом: хвоя штрихами, снег сверху по ветке
export function firTexture() {
  const N = 4, w = 256, h = 512, [c, x] = canvas(w * N, h), R = rng(771); x.lineCap = 'round';
  for (let k = 0; k < N; k++) {
    const cx = w * (k + 0.5), top = 14 + R() * 26, wide = 0.68 + R() * 0.32, bare = k === 3; x.strokeStyle = '#1c1916'; x.lineWidth = 7; x.beginPath(); x.moveTo(cx, h); x.lineTo(cx + (R() - 0.5) * 6, top); x.stroke();
    const rows = bare ? 34 : 60;
    for (let i = 0; i < rows; i++) {
      const t = i / rows, y = top + t * (h - top - 26), L = (8 + t ** 0.85 * 104 * wide) * (0.62 + R() * 0.5);
      for (const s of [-1, 1]) {
        if (bare && R() < 0.35) continue; const l = L * (0.8 + R() * 0.35), dr = 8 + l * (0.24 + R() * 0.18), P = (q) => [cx + s * l * q, y + dr * q * q + (q > 0.8 ? -(q - 0.8) * 16 : 0)];
        x.strokeStyle = '#201c17'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, y); for (let q = 0.2; q <= 1; q += 0.2) x.lineTo(...P(q)); x.stroke();
        for (let q = 0.06; q < 1; q += bare ? 0.05 : 0.021) { const [px, py] = P(q), n = (bare ? 7 : 13) * (1.15 - q * 0.75) * (0.7 + R() * 0.6), g = 20 + R() * 22; x.strokeStyle = `rgb(${g * 0.62 | 0},${g * 0.9 | 0},${g * 0.8 | 0})`; x.lineWidth = 1.6; x.beginPath(); x.moveTo(px, py); x.lineTo(px + s * n * 0.35 + (R() - 0.5) * 4, py + n); x.moveTo(px, py); x.lineTo(px + s * n * 0.75, py + n * 0.45); x.stroke(); }
        if (R() < 0.8) { const a = 0.25 + R() * 0.3, b = Math.min(1, a + 0.3 + R() * 0.4), g = 92 + R() * 46; x.strokeStyle = `rgb(${g * 0.82 | 0},${g * 0.94 | 0},${g * 1.1 | 0})`; x.lineWidth = 2 + R() * 3.4; x.beginPath(); x.moveTo(P(a)[0], P(a)[1] - 1.5); for (let q = a; q <= b; q += 0.1) x.lineTo(P(q)[0], P(q)[1] - 1.5); x.stroke(); }
      }
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
// Ближние ели стоят настоящими карточками, дальний лес один раз снимается в куб и рисуется вместе с небом
// по высоте лента занимает от -6 до 27 градусов
export const FIR = [-0.105, 0.47];
let belt;   // дальний лес снимается один раз на обе карты
export function forest(scene, uSky, R, r) {
  // две скрещённые карточки с вариантом ели в атрибуте; вершины кренятся от ветра
  const p = [], u = [], ix = []; for (let q = 0; q < 2; q++) { const a = q * Math.PI / 2, i = p.length / 3; for (const [s, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(Math.cos(a) * s * 0.5, y, Math.sin(a) * s * 0.5); u.push((s + 1) / 2, y); } ix.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
  const near = [], far = [];
  while (near.length + far.length < 620) { const x = -48 + R() * 200, z = -48 + R() * 176; if (x > -5 && x < 108 && z > -5 && z < 84) continue; const d = Math.max(-x, x - 103, -z, z - 79), hgt = 8 + R() * 9 + Math.min(8, d * 0.16); if (d > 26 && R() < 0.35) continue; (d < 13 ? near : far).push([x, z, hgt * (0.4 + R() * 0.12), hgt, (R() * 4) | 0, R() * 3.14, 0.65 + R() * 0.5]); }
  const fill = (L) => { const h = g.clone(); h.setAttribute('aT', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((q) => q.slice(0, 4))), 4)); h.setAttribute('aV', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((q) => q.slice(4))), 3)); h.instanceCount = L.length; return h; };
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { map: { value: firTexture() }, uTime: { value: 0 }, uSky },
    vertexShader: 'attribute vec4 aT; attribute vec3 aV; uniform float uTime; varying vec2 u; varying float vS; void main(){ u=vec2((uv.x+aV.x)*.25,uv.y); vS=aV.z*mix(.55,1.1,uv.y); float s=sin(aV.y),c=cos(aV.y); vec3 p=vec3((position.x*c-position.z*s)*aT.z,position.y*aT.w-.3,(position.x*s+position.z*c)*aT.z); p.xz+=aT.xy+vec2(sin(uTime*.6+aT.x),cos(uTime*.5+aT.y))*.16*uv.y*uv.y; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: 'uniform sampler2D map; uniform vec3 uSky; varying vec2 u; varying float vS; void main(){ vec4 t=texture2D(map,u); float a=clamp((t.a-.4)/max(fwidth(t.a),1e-4)+.5,0.,1.); if(a<.02) discard; gl_FragColor=vec4(t.rgb*uSky*(vS*2.1),a); }' });
  const o = new THREE.Mesh(fill(near), m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.userData.mine = true; scene.add(o); if (belt) return { near: o, band: belt };
  const bm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending, uniforms: { map: m.uniforms.map, uTime: { value: 0 } }, vertexShader: m.vertexShader, fragmentShader: 'uniform sampler2D map; varying vec2 u; varying float vS; void main(){ vec4 t=texture2D(map,u); if(t.a<.4) discard; gl_FragColor=vec4(sqrt(t.rgb*vS*2.1),1.); }' });
  const fs = new THREE.Scene(), fm = new THREE.Mesh(fill(far), bm); fm.frustumCulled = false; fs.add(fm); 
  // четыре стороны света по очереди в большой кадр, из него - в сглаженную ленту вокруг горизонта
  const n = Math.min(2048, r.capabilities.maxTextureSize), face = new THREE.WebGLRenderTarget(n, n, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }), band = new THREE.WebGLRenderTarget(n * 2, n / 4, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, depthBuffer: false }), cam = new THREE.PerspectiveCamera(90.5, 1, 1, 260); cam.position.set(52, 2.4, 39); band.texture.wrapS = THREE.RepeatWrapping;
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ blending: THREE.NoBlending, depthTest: false, depthWrite: false, uniforms: { t: { value: face.texture }, px: { value: new THREE.Vector2(1.5708 / (n / 2), (FIR[1] - FIR[0]) / (n / 4)) } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `uniform sampler2D t; uniform vec2 px; varying vec2 u; vec4 s(vec2 o){ float a=(u.x-.5)*1.5708+o.x*px.x, e=mix(${FIR[0].toFixed(3)},${FIR[1].toFixed(3)},u.y)+o.y*px.y; vec2 p=vec2(tan(a),tan(e)/cos(a))/1.00876; return texture2D(t,p*.5+.5); } void main(){ vec4 c=vec4(0.); for(int i=0;i<4;i++) for(int j=0;j<4;j++) c+=s((vec2(float(i),float(j))-1.5)*.27); gl_FragColor=c/16.; }` })), qs = new THREE.Scene(); q.frustumCulled = false; qs.add(q);
  const c0 = r.getClearColor(new THREE.Color()), a0 = r.getClearAlpha(), ac = r.autoClear; r.autoClear = false; r.setClearColor(0, 0); fs.updateMatrixWorld(); r.setRenderTarget(band); r.clear();
  for (let i = 0; i < 4; i++) { cam.rotation.set(0, -i * Math.PI / 2, 0); cam.updateMatrixWorld(); r.setRenderTarget(face); r.clear(); r.render(fs, cam); band.viewport.set(i * n / 2, 0, n / 2, n / 4); r.setRenderTarget(band); r.render(qs, cam); }
  r.setClearColor(c0, a0); r.autoClear = ac; r.setRenderTarget(null); fm.geometry.dispose(); bm.dispose(); face.dispose(); q.geometry.dispose(); q.material.dispose();
  return { near: o, band: (belt = band.texture) };
}

// Морозные узоры: перья, растущие от переплёта к середине стекла. R - иней, G - потёки
let frost; export function frostTexture() {
  if (frost) return frost;
  const n = 1024, [c, x] = canvas(n, n), R = rng(4711); x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.lineCap = 'round'; x.globalCompositeOperation = 'lighter';
  const feather = (px, py, a, L, d) => {
    let bx = px, by = py, an = a; const seg = 20, bend = (R() - 0.5) * 0.12;
    for (let i = 0; i < seg; i++) { const q = i / seg, nx = bx + Math.cos(an) * L / seg, ny = by + Math.sin(an) * L / seg; x.lineWidth = Math.max(0.5, 1.7 * (1 - q) * d); x.strokeStyle = `rgba(255,255,255,${0.3 * (1 - q * 0.6)})`; x.beginPath(); x.moveTo(bx, by); x.lineTo(nx, ny); x.stroke(); const l = L * 0.3 * Math.sin((q * 0.85 + 0.12) * Math.PI) * d * (0.55 + R() * 0.7); for (const s of [-1, 1]) { const e = an + s * (0.75 + R() * 0.25); x.lineWidth = 0.7; x.strokeStyle = `rgba(255,255,255,${0.1 + R() * 0.12})`; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + Math.cos(e) * l, by + Math.sin(e) * l); x.stroke(); for (let k = 0.3; k < 1; k += 0.22) { const mx = bx + Math.cos(e) * l * k, my = by + Math.sin(e) * l * k, f = e - s * 0.7; x.beginPath(); x.moveTo(mx, my); x.lineTo(mx + Math.cos(f) * l * 0.3, my + Math.sin(f) * l * 0.3); x.stroke(); } } bx = nx; by = ny; an += bend; }
  };
  // переплёт в картинке: вертикали через 256 точек (1 м), горизонтали по высоте рам
  const wrap = (px, py, a, L, d) => { for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) if (px + ox > -200 && px + ox < n + 200 && py + oy > -200 && py + oy < n + 200) { feather(px + ox, py + oy, a, L, d); } };
  for (let i = 0; i < 260; i++) { const v = R() < 0.5, k = (R() * 4) | 0; if (v) { const s = R() < 0.5 ? 1 : -1; wrap(k * 256 + s * 6, R() * n, (s > 0 ? 0 : Math.PI) + (R() - 0.5) * 1.5, 50 + R() * 90, 0.8 + R() * 0.5); } else wrap(R() * n, k * 256, (R() < 0.7 ? -1 : 1) * Math.PI / 2 + (R() - 0.5) * 1.4, 50 + R() * 110, 0.8 + R() * 0.6); }
  const d = x.getImageData(0, 0, n, n).data, o = new Uint8Array(n * n * 2), h = (a, b, s) => { const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const vn = (a, b, p, s) => { const i = Math.floor(a), j = Math.floor(b); let f = a - i, g = b - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const A = h(i % p, j % p, s), B = h((i + 1) % p, j % p, s), C = h(i % p, (j + 1) % p, s), D = h((i + 1) % p, (j + 1) % p, s); return A + (B - A) * f + (C - A + (A - B - C + D) * f) * g; };
  const S = 128, lo = new Float32Array(S * S), st = new Float32Array(S * S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { lo[j * S + i] = vn(i / S * 8, j / S * 8, 8, 1) * 0.6 + vn(i / S * 32, j / S * 32, 32, 2) * 0.4; st[j * S + i] = vn(i / S * 64, j / S * 4, 64, 4); }
  const bl = (T, a, b) => { const i = a | 0, j = b | 0, f = a - i, g = b - j, i1 = (i + 1) % S, j1 = (j + 1) % S; return (T[j * S + i] * (1 - f) + T[j * S + i1] * f) * (1 - g) + (T[j1 * S + i] * (1 - f) + T[j1 * S + i1] * f) * g; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = (j * n + i) * 2, m = bl(lo, i / 8, j / 8), cry = d[(j * n + i) * 4] / 255, ex = Math.min(i & 255, 255 - (i & 255), j & 255, 255 - (j & 255)) / 128, edge = Math.max(0, 1 - ex * 1.7); o[q] = 255 * Math.min(1, cry * (0.45 + m * 0.75) + edge * edge * (0.25 + 0.75 * m) * 0.55 + Math.max(0, m - 0.62) * 0.7); o[q + 1] = 255 * bl(st, i / 8, j / 8); }
  const t = new THREE.DataTexture(o, n, n, THREE.RGFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.generateMipmaps = true; t.needsUpdate = true; return (frost = t);
}

// Бесшовный мягкий шум одной картинкой: облака и клубы тумана без вычислений на пиксель
let puff; export function puffTexture() {
  if (puff) return puff; const n = 256, d = new Uint8Array(n * n), R = rng(99), oct = [[4, 0.5], [8, 0.27], [16, 0.14], [32, 0.09]].map(([p, k]) => [p, k, Float32Array.from({ length: p * p }, () => R())]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let v = 0; for (const [p, k, g] of oct) { const a = i / n * p, b = j / n * p, x = a | 0, y = b | 0; let f = a - x, e = b - y; f = f * f * (3 - 2 * f); e = e * e * (3 - 2 * e); const x1 = (x + 1) % p, y1 = (y + 1) % p; v += k * ((g[y * p + x] * (1 - f) + g[y * p + x1] * f) * (1 - e) + (g[y1 * p + x] * (1 - f) + g[y1 * p + x1] * f) * e); } d[j * n + i] = 255 * Math.min(1, Math.max(0, (v - 0.5) * 1.5 + 0.5)); }
  puff = new THREE.DataTexture(d, n, n, THREE.RedFormat, THREE.UnsignedByteType); puff.wrapS = puff.wrapT = THREE.RepeatWrapping; puff.minFilter = THREE.LinearMipmapLinearFilter; puff.magFilter = THREE.LinearFilter; puff.generateMipmaps = true; puff.needsUpdate = true; return puff;
}
