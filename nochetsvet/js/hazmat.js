// Пять костюмов химзащиты. Сетки и карты собраны заранее: выкройка, расчёт ткани, запекание складок, швов и лент (own/hz*.js, hz*-c, hz*-d).
// Кости те же шестнадцать, что у остальных людей, поэтому походка, падения, укус и хват работают без переделок.
// Крови на костюмах нет: она появляется только от укуса, раны или разрыва, шейдером по месту.
import * as THREE from '../vendor/three.min.js';
import { surf } from './gfx.js';
import { img, paint, quads } from './hands.js';
import * as BITE from './bite.js';
import * as MAUL from './maul.js';

export const SUITS = ['hz1', 'hz2', 'hz3', 'hz4', 'hz5'];
const kits = {}, bytes = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
// порядок в файле: место, развёртка, нормаль, касательная, кости, веса, цвет (только у дальней), грани
export function unpack(o) {
  const B = bytes(o.d), n = o.n, g = new THREE.BufferGeometry(); let at = 0; const take = (T, k) => { const a = new T(B.slice(at, at + n * k * T.BYTES_PER_ELEMENT)); at += n * k * T.BYTES_PER_ELEMENT; return a; };
  const q = take(Uint16Array, 3), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = o.lo[i % 3] + q[i] / 65535 * o.s[i % 3];
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(take(Uint16Array, 2), 2, true));
  const wide = (a, k) => { const r = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) r[i * 4 + j] = a[i * k + j]; return r; };   // видеокарте нужны четвёрки байт
  g.setAttribute('normal', new THREE.BufferAttribute(wide(take(Int8Array, 3), 3), 4, true)); g.setAttribute('tangent', new THREE.BufferAttribute(take(Int8Array, 4), 4, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(take(Uint8Array, 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(take(Uint8Array, 4), 4, true));
  if (o.x) g.setAttribute('aD', new THREE.BufferAttribute(take(Uint8Array, 4), 4, true));   // чудовище: челюсть, ткань, глаз, волосы
  if (o.c) { const c = take(Uint8Array, 3), f = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) f[i] = c[i] / 255; g.userData.color = f; }
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(B.slice(at, at + o.t * 6)), 1)); g.computeBoundingSphere(); return g;
}
export async function suitKit(key, q) {
  if (kits[key]) return kits[key]; const k = q.tex < 1024 ? 0.5 : 1, [m, c, d] = await Promise.all([import(`../own/${key}.js`), img(key + '-c'), img(key + '-d')]), [near, far] = m.default.map(unpack);
  return (kits[key] = { key, near, far, map: paint(c, k, q.aniso), data: quads(d, k, q.aniso) });
}
export const suitOf = (key) => kits[key];

const HEAD = BITE.HEAD + MAUL.HEAD + 'varying vec3 vBP; uniform float uGone; float gh3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }\n';
export function suitMaterial(wound, cut, gone, K) {
  return surf(new THREE.MeshStandardMaterial({ map: K.map, normalMap: K.data, roughness: 0.6, envMapIntensity: 0.8 }), {
    uniforms: { ...wound, ...cut, uGone: gone }, vhead: 'varying vec3 vBP;\n', vert: 'vBP=position;', fhead: HEAD, rim: 0.05, mute: 1, ownNormal: true, lift: 0.5,
    color: 'if(uGone>0.){ if(gh3(floor(vBP*70.))<uGone*1.5-.5) discard; diffuseColor.rgb*=1.-min(1.,uGone*1.8)*.93; }' + BITE.COLOR + MAUL.COLOR,
    emit: 'vec4 oD=texture2D(normalMap,vNormalMapUv); { vec2 on=oD.xy*2.-1.; normal=normalize(tbn*vec3(on,sqrt(max(.06,1.-dot(on,on))))); roughnessFactor=clamp(oD.b,.05,1.); metalnessFactor=oD.a; }' + BITE.EMIT + MAUL.EMIT });
}
// изнанка: у разорванного костюма видно не пустоту, а тёмную ткань с той стороны
export const lining = (cut) => surf(new THREE.MeshStandardMaterial({ color: 0x1c1a17, roughness: 0.9, side: THREE.BackSide, envMapIntensity: 0.3 }), { uniforms: { ...cut }, vhead: 'varying vec3 vBP;\n', vert: 'vBP=position;', fhead: MAUL.HEAD + 'varying vec3 vBP;\n', color: MAUL.COLOR, emit: MAUL.EMIT });

// тело внутри костюма: по нему лепятся срезы. Сетка расстояний, шаг 2,5 см, общая на все пять
let BODY; export async function suitBody() {
  if (BODY) return BODY; const o = (await import('../own/hz-body.js')).default, D = new Int8Array(bytes(o.d)), [X, Y, Z] = o.n, [x0, y0, z0] = o.lo, h = o.h, at = (i, j, k) => D[(i * Y + j) * Z + k];
  return (BODY = (x, y, z) => {
    x = (x - x0) / h; y = (y - y0) / h; z = (z - z0) / h; let out = 0; const c = (v, n) => { const q = v < 0 ? 0 : v > n - 1.001 ? n - 1.001 : v; out += Math.abs(v - q); return q; }; x = c(x, X); y = c(y, Y); z = c(z, Z); const i = x | 0, j = y | 0, k = z | 0, u = x - i, v = y - j, w = z - k, L = (a, b, t) => a + (b - a) * t;
    return L(L(L(at(i, j, k), at(i + 1, j, k), u), L(at(i, j + 1, k), at(i + 1, j + 1, k), u), v), L(L(at(i, j, k + 1), at(i + 1, j, k + 1), u), L(at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1), u), v), w) * 0.002 + out * h;
  });
}
// кому какой костюм: все пять есть каждую ночь, остальные выпадают случайно
export function deal(n, rnd) { const L = []; while (L.length < n) { const p = [...SUITS]; for (let i = p.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [p[i], p[j]] = [p[j], p[i]]; } L.push(...p); } return L.slice(0, n); }
