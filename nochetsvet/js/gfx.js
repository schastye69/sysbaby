// Конвейер кадра. Дорогой свет заменён световой картой: стены честно отбрасывают тень
// от каждой лампы, а стоит это одну выборку текстуры на пиксель.
import * as THREE from '../vendor/three.min.js';
import { R as ROOM, DOME, T } from './map.js';
import { Z } from './estate.js';
import { Shadows } from './shadow.js';
import { detail, NEAR } from './sculpt.js';
import { frostTexture, puffTexture } from './scenery.js';

// Настроено под планшеты: у чипов Apple сглаживание почти бесплатно, а полноэкранные проходы - нет
// geo - насколько прорежены сетки фигур (0 - полные), near - с какого расстояния человек рисуется подробно, m
export const QUALITY = {
  turbo:  { name: 'Турбо',    dpr: 1,    msaa: 2, lod: [0, 6, 0],    fog: 32, shadow: 2048, dyn: 384,  torch: 0,    far: 25, leafFar: 14, aniso: 1, foliage: 0.32, tex: 512,  bloom: 2, geo: 2, near: 2.5, key: 512 },
  low:    { name: 'Скорость', dpr: 1,    msaa: 2, lod: [0, 12, 12], fog: 44, shadow: 2048, dyn: 512,  torch: 0,    far: 30, leafFar: 20, aniso: 2, foliage: 0.5,  tex: 512,  bloom: 3, geo: 1, near: 5, key: 640 },
  medium: { name: 'Баланс',   dpr: 1.35, msaa: 2, lod: [11, 17, 17], fog: 56, shadow: 3072, dyn: 768,  torch: 768,  far: 38, leafFar: 27, aniso: 4, foliage: 0.75, tex: 1024, bloom: 4, geo: 0, own: 1, near: 7, key: 1024 },
  high:   { name: 'Красота',  dpr: 1.8,  msaa: 4, lod: [20, 25, 28], fog: 84, shadow: 4096, dyn: 1024, torch: 1024, far: 48, leafFar: 36, aniso: 8, foliage: 1,    tex: 1024, bloom: 4, geo: 0, near: 13, key: 1536 },
};

export const MOON_DIR = new THREE.Vector3(-0.42, 0.8, -0.38).normalize();

// Световая карта: две точки на метр. На большой карте на видеокарту уходят только изменившиеся строки
export class Lightfield {
  constructor(map) {
    this.map = map; const LW = this.w = map.W * 2, LH = this.h = map.H * 2; this.big = !!(map.big || map.clean);
    this.data = new Uint16Array(LW * LH * 4);
    this.tex = new THREE.DataTexture(this.data, LW, LH, THREE.RGBAFormat, THREE.HalfFloatType);
    this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; this.tex.wrapS = this.tex.wrapT = THREE.ClampToEdgeWrapping;
    this.base = new Float32Array(LW * LH * 3); this.sky = new Float32Array(LW * LH);
    this.masks = []; this.levels = []; this.last = [];
    this.occlusion();
  }
  blocked(x, z) { const { W, H, sight } = this.map, tx = x | 0, tz = z | 0; if (tx < 0 || tz < 0 || tx >= W || tz >= H) return true; return sight[tz * W + tx] > 2.2; }
  // Маска одной лампы: затухание, умноженное на видимость с мягким краем. Хранится только её квадрат
  mask(lx, lz, rad, soft) {
    const LW = this.w, LH = this.h, x0 = Math.max(0, ((lx - rad) * 2) | 0), x1 = Math.min(LW - 1, ((lx + rad) * 2) | 0), z0 = Math.max(0, ((lz - rad) * 2) | 0), z1 = Math.min(LH - 1, ((lz + rad) * 2) | 0);
    const w = x1 - x0 + 1, out = new Float32Array(w * (z1 - z0 + 1)), src = soft ? [[0, 0], [0.4, 0.4], [-0.4, -0.4]] : [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]];
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) {
      const x = (i + 0.5) / 2, z = (j + 0.5) / 2, d = Math.hypot(x - lx, z - lz);
      if (d > rad) continue;
      let v = 0;
      for (const [ox, oz] of src) {
        const n = Math.ceil(d / 0.45); let ok = 1;
        for (let s = 1; s < n; s++) { const t = s / n, px = lx + ox + (x - lx - ox) * t, pz = lz + oz + (z - lz - oz) * t; if (this.blocked(px, pz)) { ok = 0; break; } }
        v += ok;
      }
      const f = 1 - d / rad;
      out[(j - z0) * w + i - x0] = v / src.length * f * f / (soft ? 0.5 + d * d * 0.045 : 0.35 + d * d * 0.055);
    }
    return { m: out, w, x0, x1, z0, z1 };
  }
  add(x, z, rad, r, g, b) { const { m, w, x0, x1, z0, z1 } = this.mask(x, z, rad), o = this.base; for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const v = m[(j - z0) * w + i - x0], q = (j * this.w + i) * 3; if (v) { o[q] += v * r; o[q + 1] += v * g; o[q + 2] += v * b; } } }
  lamp(x, z, rad, color, soft) { this.masks.push({ ...this.mask(x, z, rad, soft), c: color }); this.levels.push(0); this.last.push(-1); return this.masks.length - 1; }
  // достаёт ли лампа k до точки
  reach(k, x, z) { const { m, w, x0, x1, z0, z1 } = this.masks[k], i = (x * 2) | 0, j = (z * 2) | 0; return i < x0 || i > x1 || j < z0 || j > z1 ? 0 : m[(j - z0) * w + i - x0]; }
  // докуда от лампы видно по прямой: туда и ложится тень. Считается один раз на лампу
  view(lx, lz, R = 20) {
    const LW = this.w, LH = this.h, x0 = Math.max(0, ((lx - R) * 2) | 0), x1 = Math.min(LW - 1, ((lx + R) * 2) | 0), z0 = Math.max(0, ((lz - R) * 2) | 0), z1 = Math.min(LH - 1, ((lz + R) * 2) | 0), w = x1 - x0 + 1, m = new Uint8Array(w * (z1 - z0 + 1));
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const dx = (i + 0.5) / 2 - lx, dz = (j + 0.5) / 2 - lz, d = Math.hypot(dx, dz); if (d > R) continue; const n = Math.ceil(d / 0.45); let ok = 1; for (let s = 1; s < n; s++) if (this.blocked(lx + dx * s / n, lz + dz * s / n)) { ok = 0; break; } if (ok) m[(j - z0) * w + i - x0] = 255 * Math.min(1, (1 - d / R) * 2.2); }
    return { m, w, x0, x1, z0, z1 };
  }
  // насколько темна тень в каждой клетке: на ярком месте её размывает свет соседних ламп
  share(v) {
    const LW = this.w, t = (this.ks ||= (() => { const q = new THREE.DataTexture(new Uint8Array(LW * this.h), LW, this.h, THREE.RedFormat, THREE.UnsignedByteType); q.minFilter = q.magFilter = THREE.LinearFilter; q.unpackAlignment = 1; return q; })()), D = t.image.data, A = this.acc; D.fill(0);
    const { m, w, x0, x1, z0, z1 } = v; for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const q = m[(j - z0) * w + i - x0]; if (q) D[j * LW + i] = q * (0.97 - 0.27 * Math.min(1, A[(j * LW + i) * 3 + 1] / 2)); }
    t.needsUpdate = true; return t;
  }
  // Затенение у стен и под мебелью + сколько неба видно из комнаты
  occlusion() {
    const M = this.map, { W, H } = M, LW = this.w, LH = this.h, YARD = (r) => r === Z.YARD || r === Z.ICE;
    for (let j = 0; j < LH; j++) for (let i = 0; i < LW; i++) {
      const x = (i + 0.5) / 2, z = (j + 0.5) / 2; let near = 9;
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        const tx = (x | 0) + dx, tz = (z | 0) + dz; if (tx < 0 || tz < 0 || tx >= W || tz >= H) continue;
        const h = M.top[tz * W + tx], ty = M.type[tz * W + tx]; if (h < 0.7 && ty !== T.VOID) continue;
        const cx = Math.max(tx, Math.min(x, tx + 1)) - x, cz = Math.max(tz, Math.min(z, tz + 1)) - z; near = Math.min(near, Math.hypot(cx, cz) + (h < 2 && ty !== T.VOID ? 0.35 : 0));
      }
      const r = M.region[(z | 0) * W + (x | 0)], dark = M.dusk ? M.dusk(x, z) : r === ROOM.SHED || r === ROOM.BOILER || r === Z.HOUSE || r === Z.BARN ? 0.42 : r === ROOM.PASS ? 0.6 : YARD(r) ? 1.15 : 1;
      this.sky[j * LW + i] = dark * (0.38 + 0.62 * Math.min(1, near / 1.5));
    }
    const a = this.sky.slice(), s = this.sky;   // смягчить границы комнат
    for (let j = 2; j < LH - 2; j++) for (let i = 2; i < LW - 2; i++) { let v = 0; for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) v += a[(j + q) * LW + i + p]; s[j * LW + i] = v / 25; }
  }
  // какие строки поменялись
  rows(a, b, c, d) { if (a < this.r0) this.r0 = a; if (b > this.r1) this.r1 = b; if (c < this.c0) this.c0 = c; if (d > this.c1) this.c1 = d; }
  update(force) {
    const LW = this.w, LH = this.h, D = this.data; this.r0 = LH; this.c0 = LW; this.r1 = this.c1 = -1; const half = THREE.DataUtils.toHalfFloat, b = this.base, A = (this.acc ||= new Float32Array(LW * LH * 3)); let dirty = force;
    if (force) { A.set(b); this.last.fill(0); for (let i = 0; i < LW * LH; i++) { D[i * 4] = half(b[i * 3]); D[i * 4 + 1] = half(b[i * 3 + 1]); D[i * 4 + 2] = half(b[i * 3 + 2]); D[i * 4 + 3] = half(this.sky[i]); } }
    for (let k = 0; k < this.levels.length; k++) {
      const v = this.levels[k], dv = v - Math.max(0, this.last[k]); if (Math.abs(dv) <= 0.012 && !(v === 0 && dv) && !(v === 1 && dv)) continue;
      const { m, w: mw, c, x0, x1, z0, z1 } = this.masks[k]; this.last[k] = v; dirty = true; this.rows(z0, z1, x0, x1);
      for (let j = z0; j <= z1; j++) for (let i = j * LW + x0, e = j * LW + x1, o = (j - z0) * mw - j * LW - x0; i <= e; i++) { const w = m[i + o] * dv; if (w) for (let q = 0; q < 3; q++) D[i * 4 + q] = half(Math.max(0, (A[i * 3 + q] += w * c[q]))); }
    }
    if (this.hitN || this.hit) { this.splat(-1); dirty = true; } if (this.hit) this.splat(1); if (dirty) this.send(force);
  }
  // На большой карте уходит один прямоугольник, где свет поменялся, а не вся картинка
  send(all) {
    const t = this.tex, r = this.r, w = this.big && !all && r?.properties.get(t).__webglTexture; if (!w || !this.sent) { t.needsUpdate = true; this.sent = true; return; }
    const g = r.getContext(), s = r.state, n = this.c1 - this.c0 + 1, k = [[g.UNPACK_ROW_LENGTH, this.w, 0], [g.UNPACK_SKIP_PIXELS, this.c0, 0], [g.UNPACK_SKIP_ROWS, this.r0, 0], [g.UNPACK_ALIGNMENT, 4, 4], [g.UNPACK_FLIP_Y_WEBGL, false, false], [g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false, false]]; if (n < 1) return;
    s.bindTexture(g.TEXTURE_2D, w); for (const [q, v] of k) s.pixelStorei(q, v); s.texSubImage2D(g.TEXTURE_2D, 0, this.c0, this.r0, n, this.r1 - this.r0 + 1, g.RGBA, g.HALF_FLOAT, this.data); for (const [q, , v] of k) s.pixelStorei(q, v);
  }
  // отражённый свет фонарика: пятно на стене само подсвечивает комнату вокруг себя
  splat(sign) {
    const LW = this.w, LH = this.h, A = this.acc, D = this.data, half = THREE.DataUtils.toHalfFloat, B = this.hitB || (this.hitB = { i: new Int32Array(400), v: new Float32Array(400) }); if (!A) return;
    if (sign > 0) { const { x, z, k } = this.hit, R = 4.4, x0 = Math.max(0, ((x - R) * 2) | 0), x1 = Math.min(LW - 1, ((x + R) * 2) | 0), z0 = Math.max(0, ((z - R) * 2) | 0), z1 = Math.min(LH - 1, ((z + R) * 2) | 0); let n = 0;
      for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const px = (i + 0.5) / 2, pz = (j + 0.5) / 2, dx = px - x, dz = pz - z, d = Math.hypot(dx, dz); if (d >= R || n >= 400) continue; let ok = true; for (let s = 1; s < d / 0.6; s++) { const t = s * 0.6 / d; if (this.blocked(x + dx * t, z + dz * t)) { ok = false; break; } } if (!ok) continue; const f = 1 - d / R; B.i[n] = j * LW + i; B.v[n++] = k * f * f / (0.7 + d * d * 0.5); } this.hitN = n; this.rows(z0, z1, x0, x1); this.hz = [z0, z1, x0, x1]; } else if (this.hz) this.rows(...this.hz);
    for (let q = 0; q < this.hitN; q++) { const i = B.i[q], w = B.v[q] * sign; D[i * 4] = half(Math.max(0, A[i * 3] += w)); D[i * 4 + 1] = half(Math.max(0, A[i * 3 + 1] += w * 0.78)); D[i * 4 + 2] = half(Math.max(0, A[i * 3 + 2] += w * 0.5)); } if (sign < 0) this.hitN = 0;
  }
}

// Общие для всех материалов значения
export const U = {
  uCut: { value: new THREE.Vector4(0, 0, 0, -1) },   // ящик, в котором сидит человек: x, z, полуширина и высота сплошной крышки, которую на это время убирает настоящая (nook.js); высота < 0 - убирать нечего
  uLF: { value: null }, uMap: { value: new THREE.Vector2(104, 80) }, uTime: { value: 0 }, uDawn: { value: 0 },
  uPush: { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, -99, 0, 1)) }, uSky: { value: new THREE.Color(0.1, 0.14, 0.2) }, uCore: { value: new THREE.Vector4(0, 0, 1, 1) }, uFrost: { value: 1e6 },   // стены оранжереи и на сколько метров от них ещё нет мороза
  uWood: { value: 30 },   // до какого расстояния видны ели
  uKin: { value: 1 },   // сколько отсвета стен получают тела и вещи: в белой комнате вдвое больше
  uPan: { value: null }, uReg: { value: null },   // белая больница: где на потолке горят панели и какой комнате принадлежит клетка
};

// Рассеянный свет окружения: косинусное среднее makeEnv для верха, горизонта и низа, посчитано заранее вместо выборки из куба
export const AMB = 'vec3 envAmb(float y){ return y>0.?mix(vec3(.048,.0455,.0518),vec3(.0926,.1099,.1455),y):mix(vec3(.048,.0455,.0518),vec3(.0053,.0059,.0065),-y); }\n';
const VARY = 'varying vec3 vWP;\n';
// Тени: неподвижная карта луны на всю оранжерею, малая карта для живых и карта фонарика
export const SHADOW = `
uniform highp sampler2DShadow uSh,uSd,uSt; uniform mat4 uShM,uSdM,uStM; uniform vec4 uTx; uniform vec3 uLod;
bool inb(vec3 a){ return all(greaterThan(a,vec3(0.)))&&all(lessThan(a,vec3(1.))); }
float shFix(vec3 p){ vec3 a=(uShM*vec4(p,1.)).xyz; a.z-=.0005; return inb(a)?textureLod(uSh,a,0.):1.; }
float shMoon(vec3 p,vec3 n,float vd){ vec3 a=(uShM*vec4(p+n*.045,1.)).xyz; float s=1.; a.z-=.0004; if(inb(a)){ s=textureLod(uSh,a+vec3(uTx.x,uTx.y*.5,0.),0.); if(s>0.&&vd<uLod.x) s=(s+textureLod(uSh,a+vec3(-uTx.x*.8,uTx.y*.4,0.),0.)+textureLod(uSh,a+vec3(-uTx.x*.1,-uTx.y,0.),0.))*.3333; }
  if(s>0.){ vec3 b=(uSdM*vec4(p+n*.035,1.)).xyz; b.z-=.0008; if(inb(b)) s*=vd<uLod.x?(textureLod(uSd,b+vec3(uTx.z,uTx.z*.4,0.),0.)+textureLod(uSd,b-vec3(uTx.z*.4,uTx.z,0.),0.))*.5:textureLod(uSd,b,0.); } return s; }
float shTorch1(vec3 p){ if(uTx.w==0.) return 1.; vec4 q=uStM*vec4(p,1.); if(q.w<.3) return 1.; vec3 a=q.xyz/q.w; a.z-=.0012/q.w; return inb(a)?textureLod(uSt,a,0.):1.; }
float shTorch(vec3 p,vec3 n){ if(uTx.w==0.) return 1.; vec4 q=uStM*vec4(p+n*.03,1.); if(q.w<.3) return 1.; vec3 a=q.xyz/q.w; a.z-=.0012/q.w; if(!inb(a)) return 1.; float w=uTx.w*(1.+q.w*.06); return (textureLod(uSt,a+vec3(w,w*.4,0.),0.)+textureLod(uSt,a+vec3(-w*.8,w*.6,0.),0.)+textureLod(uSt,a+vec3(-w*.1,-w,0.),0.))*.3333; }
`;
// Тень от одной потолочной лампы, той, что ближе к чудовищу. uKs - какую долю света в этом месте даёт именно она: за стеной ноль, и тень туда не протекает
export const KEYSH = `
uniform highp sampler2DShadow uSk; uniform mat4 uSkM; uniform vec4 uKey; uniform sampler2D uKs;
float keySh(vec3 p,vec3 n){ if(uKey.x<=0.) return 1.; vec4 q=uSkM*vec4(p+n*.035,1.); if(q.w<.3) return 1.; vec3 a=q.xyz/q.w; a.z-=.0011/q.w; vec2 e=abs(a.xy-.5); float m=max(e.x,e.y); if(m>.5||a.z>1.) return 1.; float w=uKey.y*(1.+q.w*.10);
  float s=(textureLod(uSk,a+vec3(w,w*.4,0.),0.)+textureLod(uSk,a+vec3(-w*.8,w*.6,0.),0.)+textureLod(uSk,a+vec3(-w*.1,-w,0.),0.))*.3333; if(s>=1.) return 1.; return 1.-(1.-s)*smoothstep(.5,.42,m)*uKey.x*min(1.,textureLod(uKs,(p.xz+n.xz*.6)/uMap,0.).r*uKey.z); }
`;
// То же для стен и пола, но с полутенью. Лампа - не точка, а полоса света: чем дальше тень ушла от того, кто её отбрасывает, тем она мягче, а у ног резкая.
// Ширина полутени из подобия треугольников: размер лампы * (путь от человека до стены) / (путь от лампы до человека). uKey.w - половина размера лампы в долях картинки на метре
export const KEYSOFT = `
uniform sampler2D uSm; uniform mat4 uSkM; uniform vec4 uKey; uniform sampler2D uKs;
float keySh(vec3 p,vec3 n){ if(uKey.x<=0.) return 1.; vec4 q=uSkM*vec4(p+n*.02,1.); if(q.w<.55) return 1.; vec3 a=q.xyz/q.w; vec2 e=abs(a.xy-.5); float m=max(e.x,e.y); if(m>.5||a.z>1.) return 1.;
  float sz=log2(1.1/uKey.y); vec2 b=textureLod(uSm,a.xy,sz-4.6).ra; if(b.y<.003) return 1.;
  float d=${(0.5 * 30 / 29.5).toFixed(5)}/(b.x/b.y+${(0.5 / 29.5).toFixed(5)}), R=clamp(uKey.w*max(q.w-d,0.)/(d*q.w),.45*uKey.y,.06), l=max(0.,log2(R*1.1/uKey.y)-.1), h=R*.6; vec2 g=textureLod(uSm,a.xy+vec2(h,h*.3),l).ra+textureLod(uSm,a.xy+vec2(-h*.76,h*.72),l).ra+textureLod(uSm,a.xy+vec2(-h*.24,-h),l).ra; if(g.y<.004) return 1.;
  float u=.5/(q.w*q.w), s=g.y*.3333*smoothstep(-.02*u,.07*u,g.x/g.y-1.+a.z); return 1.-s*smoothstep(.5,.42,m)*uKey.x*min(1.,textureLod(uKs,(p.xz+n.xz*.6)/uMap,0.).r*uKey.z); }
`;
// Туман посчитан заранее в грубом объёме перед камерой, материал лишь берёт из него две точки.
// Поэтому кадру больше не нужна глубина: ни сохранять её, ни читать.
const FAR = 34;
export const FOG = `
uniform sampler2D uFx; uniform vec4 uFr;
vec4 fxT(float k,vec2 u){ return textureLod(uFx,(vec2(mod(k,4.),floor(k*.25))+clamp(u,uFr.zw,1.-uFr.zw))*.25,0.); }
vec4 fogUV(vec2 u,float z){ float s=min(sqrt(max(z,0.)*${(1 / FAR).toFixed(7)})*16.,15.99),k=floor(s); vec4 b=fxT(k,u); return k<1.?mix(vec4(0.,0.,0.,1.),b,s):mix(fxT(k-1.,u),b,s-k); }
`; export const FOGF = FOG + 'vec4 fogF(){ return fogUV(gl_FragCoord.xy*uFr.xy,1./gl_FragCoord.w); }\n';
// Дописывает туман в конец любого материала
export function fogged(m) {
  if (!m || m.userData.fx || m.colorWrite === false) return; m.userData.fx = 1; const end = m.blending === THREE.AdditiveBlending ? 'gl_FragColor.rgb*=fogF().a;' : m.blending === THREE.CustomBlending ? '{ vec4 ff=fogF(); gl_FragColor.rgb=gl_FragColor.rgb*ff.a+ff.rgb*gl_FragColor.a; }' : '{ vec4 ff=fogF(); gl_FragColor.rgb=gl_FragColor.rgb*ff.a+ff.rgb; }';
  if (m.isShaderMaterial) { m.uniforms.uFx = LGT.uFx; m.uniforms.uFr = LGT.uFr; const f = m.fragmentShader, i = f.lastIndexOf('}'); m.fragmentShader = FOGF + f.slice(0, i) + end + f.slice(i); }
  else { const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.uFx = LGT.uFx; s.uniforms.uFr = LGT.uFr; s.fragmentShader = s.fragmentShader.replace('void main() {', FOGF + 'void main() {').replace('#include <fog_fragment>', end); }; m.customProgramCacheKey = () => key + '|fx' + end.length; }
  m.needsUpdate = true;
}
const WIND = /* glsl */`
uniform float uTime; uniform vec4 uPush[5]; attribute float aBend;
vec3 sway(vec3 wp,float k){ float t=uTime; float g=sin(t*.7+wp.x*.21+wp.z*.17)*.5+sin(t*1.9+wp.x*.9+wp.z*1.3)*.22; vec3 d=vec3(g,0.,g*.6+sin(t*1.3+wp.z)*.15)*.075*k;
  if(distance(wp,cameraPosition)<16.) for(int i=0;i<5;i++){ vec3 q=wp-uPush[i].xyz; float r=uPush[i].w, l=length(q.xz); float f=smoothstep(r,.1,l)*step(abs(q.y-.6),2.2); d.xz+=q.xz/max(l,.08)*f*.62*k; d.y-=f*.34*k; }
  return d; }
`;

// Свой расчёт света вместо стандартного: стандартный занимал 95% кадра.
// Луна с тенью, фонарик, три точечных, небо и одно отражение; у листвы только рассеянный свет.
const LIGHTS = `
float spc(vec3 L,vec3 V,vec3 N,float al,float a2){ vec3 H=normalize(L+V); float nh=max(dot(N,H),0.),lh=max(dot(L,H),.0),d=nh*nh*(a2-1.)+1.00001; return a2/(d*d*max(.1,lh*lh)*(al*4.+2.))*RECIPROCAL_PI; }
float win(float d,float c){ float q=d/c; q*=q; q=max(0.,1.-q*q); return q*q; }
`;
const lighting = (leaf) => `
  vec3 V1=normalize(vViewPosition), P1=-vViewPosition, alb1=material.diffuseContribution*RECIPROCAL_PI;
  ${leaf ? '' : 'float al1=max(roughnessFactor*roughnessFactor,.0064), a21=al1*al1; vec3 f01=mix(vec3(.04),diffuseColor.rgb,metalnessFactor), S1=vec3(0.);'}
  vec3 D1=vec3(0.);
  vec3 nWs=inverseTransformDirection(normal,viewMatrix);
  { vec3 L=directionalLights[0].direction; float nl=${leaf ? 'dot(normal,L)*.6+.4' : 'dot(normal,L)'}; if(nl>0.){ float sh=shMoon(vWP,nWs,length(P1));
    vec3 c=directionalLights[0].color*(nl*sh); D1+=c; ${leaf ? '' : 'S1+=c*spc(L,V1,normal,al1,a21);'} } }
  { vec3 q=spotLights[0].position-P1; float d=length(q); vec3 L=q/d; float cn=smoothstep(spotLights[0].coneCos,spotLights[0].penumbraCos,dot(L,spotLights[0].direction)); if(cn>0.){ vec3 c=spotLights[0].color*(cn*(.45+1.1*cn*cn)*shTorch(vWP,nWs)*max(${leaf ? 'dot(normal,L)*.6+.4' : 'dot(normal,L)'},0.)*win(d,24.)/max(d*sqrt(d),.62)); D1+=c; ${leaf ? '' : 'S1+=c*spc(L,V1,normal,al1,a21);'} } }
  for(int i=0;i<3;i++){ vec3 q=pointLights[i].position-P1; float d2=dot(q,q), c1=pointLights[i].distance; if(d2<c1*c1){ float d=sqrt(d2); vec3 L=q/d; vec3 c=pointLights[i].color*(max(${leaf ? 'dot(normal,L)*.6+.4' : 'dot(normal,L)'},0.)*win(d,c1)/max(pow(d,1.62),.01)); D1+=c; ${leaf ? '' : 'if(i>0) S1+=c*spc(L,V1,normal,al1,a21);'} } }
  reflectedLight.directDiffuse+=D1*alb1; ${leaf ? '' : 'reflectedLight.directSpecular+=S1*f01;'}
  reflectedLight.indirectDiffuse+=(ambientLightColor+mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,dot(normal,hemisphereLights[0].direction)*.5+.5))*alb1;
  ${leaf ? '' : `
  #ifdef ENVMAP_TYPE_PMREM
  { vec3 R=inverseTransformDirection(reflect(-V1,normal),viewMatrix); vec4 k=roughnessFactor*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float nv=max(dot(normal,V1),0.); float a4=min(k.x*k.x,exp2(-9.28*nv))*k.x+k.y; vec2 ab=vec2(-1.04,1.04)*a4+k.zw;
    reflectedLight.indirectSpecular+=textureLod(envMap,envMapRotation*R,roughnessToMip(roughnessFactor)).rgb*envMapIntensity*(f01*ab.x+ab.y);
    reflectedLight.indirectDiffuse+=envAmb(inverseTransformDirection(normal,viewMatrix).y)*envMapIntensity*material.diffuseContribution; }
  #endif`}
`;

// Свет для листвы: те же лампы, но посчитанные в вершинах. На пиксель остаётся одна выборка атласа.
const c3 = () => new THREE.Vector3();
export const LGT = {
  uMD: { value: MOON_DIR }, uMC: { value: c3() }, uSh: { value: null }, uSd: { value: null }, uSt: { value: null }, uShM: { value: new THREE.Matrix4() }, uSdM: { value: new THREE.Matrix4() }, uStM: { value: new THREE.Matrix4() }, uTx: { value: new THREE.Vector4() }, uLod: { value: new THREE.Vector3(11, 17, 17) },
  uFx: { value: null }, uFr: { value: new THREE.Vector4() }, uBl: { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, -99, 0, 0)) }, uFine: { value: 1 }, uMr: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uTP: { value: c3() }, uTD: { value: c3() }, uTC: { value: c3() }, uTK: { value: new THREE.Vector2(0.88, 0.97) },
  uPP: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, uPC: { value: [c3(), c3(), c3()] }, uHS: { value: c3() }, uHG: { value: c3() }, uFar: { value: 25 }, uEnv: { value: null }, uEL: { value: 5 }, uEI: { value: 1 },
  uSk: { value: null }, uSm: { value: null }, uSkM: { value: new THREE.Matrix4() }, uKey: { value: new THREE.Vector4() }, uKs: { value: null },
  uIR: { value: 0 },   // ночная съёмка: прожектор стоит у самого объектива, и глаза отсвечивают прямо в него
};
export function leafMaterial(atlas, far = LGT.uFar) {
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, alphaToCoverage: true, toneMapped: false, uniforms: { map: { value: atlas }, uLF: U.uLF, uMap: U.uMap, uTime: U.uTime, uPush: U.uPush, uSky: U.uSky, ...LGT, uFar: far, uLoose: { value: far === LGT.uFar ? 0.55 : 0 } },
    vertexShader: `precision highp sampler2DShadow; ${WIND} ${SHADOW} ${FOG}
      uniform sampler2D uLF; uniform vec2 uMap; uniform vec3 uMD,uMC,uTP,uTD,uTC,uHS,uHG,uSky; uniform float uFar,uLoose; uniform vec2 uTK; uniform vec4 uPP[3]; uniform vec3 uPC[3];
      varying vec2 vUv; varying vec3 vL,vF; varying float vK;
      float win(float d,float c){ float q=d/c; q*=q; q=max(0.,1.-q*q); return q*q; }
      void main(){ vUv=uv; vec3 o=instanceMatrix[3].xyz, wp=(instanceMatrix*vec4(position,1.)).xyz; float od=distance(o.xz,cameraPosition.xz); float rk=fract(o.x*7.31+o.z*3.17); vK=smoothstep(.45,1.,fract(o.x*3.77+o.z*5.91)); float fr=uFar*(1.-rk*rk*uLoose); if(od>fr){ gl_Position=vec4(2.,2.,2.,1.); vL=vF=vec3(0.); return; } wp=mix(o,wp,smoothstep(fr,fr*.8,od)); wp+=sway(wp,aBend);
        vec3 N=normalize(mix(normalize(mat3(instanceMatrix)*normal),vec3(0.,1.,0.),.45)), D=vec3(0.);
        D+=uMC*(max(dot(N,uMD)*.6+.4,0.)*shFix(wp+uMD*.12));
        { vec3 q=uTP-wp; float d=length(q); vec3 L=q/d; float cn=smoothstep(uTK.x,uTK.y,dot(L,uTD)); if(cn>0.) D+=uTC*(cn*(.45+1.1*cn*cn)*shTorch1(wp+L*.16)*max(dot(N,L)*.6+.4,0.)*win(d,24.)/max(d*sqrt(d),.62)); }
        for(int i=0;i<3;i++){ vec3 q=uPP[i].xyz-wp; float d=length(q); if(d<uPP[i].w) D+=uPC[i]*(max(dot(N,q/d)*.6+.4,0.)*win(d,uPP[i].w)/max(pow(d,1.62),.01)); }
        vec4 lf=textureLod(uLF,(wp.xz+N.xz)/uMap,0.); float hy=max(wp.y,0.); D+=mix(uHG,uHS,N.y*.5+.5)*mix(1.,lf.a,exp(-hy*.55))+lf.rgb*exp(-max(hy-2.4,0.)*.3);
        vL=D*RECIPROCAL_PI;
        #ifdef USE_INSTANCING_COLOR
          vL*=instanceColor;
        #endif
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.); vec4 ff=fogUV(gl_Position.xy/max(gl_Position.w,.05)*.5+.5,gl_Position.w); vL*=ff.a; vF=ff.rgb; }`.replace('RECIPROCAL_PI', '.31830989'),
    fragmentShader: 'uniform sampler2D map; varying vec2 vUv; varying vec3 vL,vF; varying float vK; void main(){ vec4 t=texture2D(map,vUv); float a=clamp((t.a-.42)/max(fwidth(t.a),1e-4)+.5,0.,1.); if(a<.02) discard; float l=dot(t.rgb,vec3(.3,.6,.1)); vec3 c=mix(mix(vec3(l)*vec3(.88,1.,.9),t.rgb,.5),vec3(l)*vec3(1.2,.92,.62),vK*.85); gl_FragColor=vec4(c*vL*.88+vF,a); }' });
  m.userData.fx = 1; return m;
}

// Стены, полы, стволы, железо: скан, карта высот, лужи, тени и отражения одним коротким шейдером.
// o: { map, orm, normalMap, metal, env, wet: [от, до, темнота], neat: чистое (без грязи, с мягкой тенью в углах), shine: пол, в котором отражаются потолочные панели }
let dots; const noise64 = () => { if (!dots) { const d = new Uint8Array(4096); let s = 9; for (let i = 0; i < 4096; i++) { s = (s * 16807) % 2147483647; d[i] = s >> 8; } dots = new THREE.DataTexture(d, 64, 64, THREE.RedFormat, THREE.UnsignedByteType); dots.wrapS = dots.wrapT = THREE.RepeatWrapping; dots.minFilter = dots.magFilter = THREE.LinearFilter; dots.unpackAlignment = 1; dots.needsUpdate = true; } return dots; };
export function worldMaterial(o) {
  o.orm.anisotropy = 1; o.normalMap.anisotropy = Math.min(2, o.normalMap.anisotropy);
  const w = o.wet, wm = new THREE.ShaderMaterial({ toneMapped: false, vertexColors: true, ...(o.blend ? { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 } : {}), uniforms: { map: { value: o.map }, orm: { value: o.orm }, nrm: { value: o.normalMap }, uNz: { value: noise64() }, uPf: { value: puffTexture() }, uLF: U.uLF, uMap: U.uMap, uCut: U.uCut, ...(o.shine ? { uPan: U.uPan, uReg: U.uReg } : {}), ...LGT },
    vertexShader: 'uniform vec4 uCut; varying vec2 vUv; varying vec3 vP,vN; varying float vC,vS; void main(){ vUv=uv; vC=' + (o.neat ? 'mix(1.,color.r,.38)' : 'color.r') + '; vS=color.g; vN=mat3(modelMatrix)*normal; vec4 p=modelMatrix*vec4(position,1.); if(uCut.w>0.&&normal.y>.5&&abs(p.y-uCut.w)<.006&&max(abs(p.x-uCut.x),abs(p.z-uCut.y))<uCut.z) p.xyz=vec3(uCut.x,uCut.w-.5,uCut.y); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `precision highp float;
      uniform sampler2D map,orm,nrm,uLF${o.shine ? ',uPan,uReg' : ''}; uniform vec2 uMap; uniform vec3 uMD,uMC,uTP,uTD,uTC,uHS,uHG; uniform float uEL,uEI; uniform vec2 uTK; uniform vec4 uBl[5]; ${SHADOW} ${FOGF} uniform vec4 uPP[3]; uniform vec3 uPC[3]; uniform samplerCube uEnv;
      varying vec2 vUv; varying vec3 vP,vN; varying float vC,vS;
      #define LD uLod.y
      ${AMB}
      float win(float d,float c){ float q=d/c; q*=q; q=max(0.,1.-q*q); return q*q; }
      uniform sampler2D uNz,uPf; float wn(vec2 p){ vec2 i=floor(p),f=p-i; return textureLod(uNz,(i+f*f*(3.-2.*f)+.5)/64.,0.).r; }
      void main(){
        vec3 V=cameraPosition-vP; float vd=length(V); V/=vd; vec4 tx=texture2D(map,vUv); ${o.blend ? 'if(tx.a<.035) discard;' : ''} vec3 alb=tx.rgb*vC${o.tint ? `*vec3(${o.tint.map((q) => q.toFixed(3)).join(',')})` : ''};
        ${o.blend ? `if(uLod.x<.5||vd>LD*.45){   // быстрым наборам и вдали пятну хватает рассеянного света, луны и фонарика
          vec3 M0=normalize(vN),q=uTP-vP; float rd=smoothstep(2.2,5.,alb.r/(max(alb.g,alb.b)+.0025)); vec4 l1=textureLod(uLF,(vP.xz+M0.xz)/uMap,0.); vec3 E=(mix(uHG,uHS,M0.y*.5+.5)+envAmb(M0.y)*uEI*2.8)*l1.a+l1.rgb*(.62*exp(-max(vP.y-2.4,0.)*.3)); float m0=dot(M0,uMD), d=length(q), c0=smoothstep(uTK.x,uTK.y,dot(q,uTD)/d);
          if(m0>0.) E+=uMC*(m0*shMoon(vP,M0,vd)); if(c0>0.) E+=uTC*(c0*(.45+1.1*c0*c0)*max(dot(M0,q)/d,0.)*win(d,24.)/max(d*sqrt(d),.62)); E=mix(E,vec3(max(max(E.r,dot(E,vec3(.25,.6,.15))),.05)),rd); vec4 fg=fogF(); gl_FragColor=vec4(alb*E*(.3183*fg.a)+fg.rgb,tx.a); return; }` : ''}
        vec3 om=texture2D(orm,vUv).rgb; float cav=om.r, ro=${o.dull ? 'max(om.g,.62)' : 'om.g'}; vec3 N0=normalize(vN),N=N0;
        // запущенность: крупные разводы ломают повтор плитки, по стенам подтёки, у пола чернота и плесень, на верхних гранях иней
        ${w ? 'float g1=wn(vP.xz*.42);' : ''}
        ${o.blend || o.neat ? '' : `float gd=uLod.x<.5?1.2:1.7; if(vd<LD*gd){ float gk=smoothstep(LD*gd,LD*gd*.6,vd), g0=${w ? 'g1' : 'textureLod(uPf,vP.xz*.06+vP.y*vec2(.05,.071),0.).r'}; alb*=mix(1.,.5+.95*g0,gk);
          if(abs(N0.y)<.35){ float hx=vP.x+vP.z, st=smoothstep(.56,.84,textureLod(uPf,vec2(hx*.31,vP.y*.018+.3),0.).r)*gk; alb*=1.-.58*st; ro=mix(ro,.3,st*.6); float bs=smoothstep(.75,.0,vP.y+(g0-.5)*.9)*gk; alb=mix(alb,vec3(.012,.016,.009),bs*.7); }
          else if(N0.y>.6&&vP.y>.2){ float fr=smoothstep(.4,.66,textureLod(uPf,vP.xz*.47,0.).r)*gk; alb=mix(alb,vec3(.19,.225,.28),fr*${o.metal ? '.62' : '.5'}); ro=mix(ro,.62,fr); } }`}
        ${w ? `float wt=g1*.62+wn(vP.xz*1.7+vP.y)*.38; wt=smoothstep(${w[0]},${w[1]},wt); alb*=mix(1.,${w[2]},wt); ro=mix(ro,.07,wt);` : ''}
        ${o.snow ? 'float sn=0.; if(vS>.004){ vec2 sp=vP.xz+vP.y*vec2(.83,.57); float h1=wn(sp*2.3)*.6+.2, gr=1.; if(vd<30.) h1+=(wn(sp*7.1)-.5)*.28*smoothstep(30.,13.,vd); if(vd<13.) h1+=(wn(sp*21.)-.5)*.12*smoothstep(13.,5.,vd); if(vd<6.5) gr+=(wn(sp*63.)-.5)*.28*smoothstep(6.5,2.5,vd); sn=smoothstep(.44,.66,vS+(h1-.5)*.8); alb=mix(alb,vec3(.25,.29,.355)*(.4+.95*h1)*gr,sn); ro=mix(ro,.78,sn); cav=mix(cav,.35+.8*h1,sn); }' : ''}
        if(vd<LD){ vec3 m=texture2D(nrm,vUv).xyz*2.-1.; m.xy*=smoothstep(LD,LD*.65,vd)*${w ? '(1.-wt*.8)' : '1.'}; ${o.snow ? 'if(sn>0.){ vec2 e=vec2(.09,0.); float a=wn(vP.xz*4.1),b=wn((vP.xz+e)*4.1),c=wn((vP.xz+e.yx)*4.1); m=mix(m,vec3((a-b)*2.1,(a-c)*2.1,1.),sn); }' : ''}
        vec3 q0=dFdx(vP),q1=dFdy(vP); vec2 s0=dFdx(vUv),s1=dFdy(vUv); vec3 a1=cross(q1,N0),a0=cross(N0,q0),T=a1*s0.x+a0*s1.x,B=a1*s0.y+a0*s1.y; float dt=max(dot(T,T),dot(B,B)); if(dt>0.){ dt=inversesqrt(dt); N=normalize(T*(m.x*dt)+B*(m.y*dt)+N0*m.z); } }
        float al=max(ro*ro,.0064), a2=al*al, nv=max(dot(N,V),0.); vec3 D=vec3(0.),S=vec3(0.),H; float nl,nh,lh,g;
        #define SPEC(L,c) H=normalize(L+V); nh=max(dot(N,H),0.); lh=max(dot(L,H),0.); g=nh*nh*(a2-1.)+1.00001; S+=(c)*(a2/(g*g*max(.1,lh*lh)*(al*4.+2.)));
        nl=dot(N,uMD); if(nl>0.){ float sh=shMoon(vP,N0,vd); if(sh>0.){ vec3 c=uMC*(nl*sh); D+=c; SPEC(uMD,c) } }
        { vec3 q=uTP-vP; float d=length(q); vec3 L=q/d; float cn=smoothstep(uTK.x,uTK.y,dot(L,uTD)); nl=dot(N,L); if(cn>0.&&nl>0.){ vec3 c=uTC*(cn*(.45+1.1*cn*cn)*nl*shTorch(vP,N0)*win(d,24.)/max(d*sqrt(d),.62)); D+=c; SPEC(L,c) } }
        // пятно под ногами и длинная тень от ближней лампы: люди и чудовище считаются столбиками, без карты теней
        float blo=1., ls=1.; if(vd<min(26.,2.+LD*2.)){ vec2 lq=uPP[2].xz-vP.xz; float ll=dot(lq,lq)+.01, lf0=uPC[2].r>.02?smoothstep(210.,50.,ll):0.;
          for(int i=0;i<5;i++){ float bw=uBl[i].w; if(bw<=0.) break; vec3 q=uBl[i].xyz-vP; float d2=dot(q,q)+.02; blo*=1.-clamp(max(dot(N0,q),0.)*bw/(d2*sqrt(d2)),0.,.8);
            if(lf0>0.){ float t=clamp(dot(q.xz,lq)/ll,0.,1.), e=length(q.xz-lq*t), big=step(.5,bw), h=(uPP[2].y-vP.y)*t-q.y, rw=mix(.3,.62,big)*(1.-.28*max(h,0.)/mix(1.,1.7,big)); ls*=1.-lf0*smoothstep(rw+.1+t*.5*sqrt(ll)*.12,rw*.45,e)*smoothstep(mix(1.45,2.5,big),mix(1.1,1.9,big),h)*smoothstep(0.,.04,t); } } }
        for(int i=0;i<3;i++){ vec3 q=uPP[i].xyz-vP; float d2=dot(q,q),r=uPP[i].w; if(d2<r*r){ float d=sqrt(d2); vec3 L=q/d; nl=dot(N,L); if(nl>0.){ vec3 c=uPC[i]*(nl*win(d,r)/max(pow(d,1.62),.01)*(i==2?ls:1.)); D+=c; SPEC(L,c) } } }
        // световая карта: свет ламп, его направление и отсвет вдоль отражения
        const vec3 LU=vec3(.3,.6,.1); vec2 pu=(vP.xz+N.xz)/uMap; vec4 lf=textureLod(uLF,pu,0.); lf.rgb*=mix(.22,1.,ls); ${o.neat ? 'if(N0.y<-.5){ vec2 t1=vec2(1.7,0.)/uMap, t2=vec2(0.,1.7)/uMap; lf.rgb=max(lf.rgb,.82*max(max(textureLod(uLF,pu+t1,0.).rgb,textureLod(uLF,pu-t1,0.).rgb),max(textureLod(uLF,pu+t2,0.).rgb,textureLod(uLF,pu-t2,0.).rgb))); }' : ''} float hy=max(vP.y,0.), fall=exp(-max(hy-2.4,0.)*.3), occ=mix(1.,lf.a,exp(-hy*.55))*mix(.45,1.,cav)*blo, l0=dot(lf.rgb,LU), k1=.8;
        if(l0>.004&&vd<LD*1.3){ vec2 gr=vec2(dot(textureLod(uLF,pu+vec2(.9,0.)/uMap,0.).rgb,LU),dot(textureLod(uLF,pu+vec2(0.,.9)/uMap,0.).rgb,LU))-l0; float gl1=length(gr); vec3 ld=normalize(vec3(gr.x,gl1*.55+1e-5,gr.y)); k1=mix(.8,pow(max(0.,dot(N,ld)*.62+.38),1.5)*1.75,smoothstep(0.,.05,gl1/(l0+.004))*smoothstep(LD*1.3,LD*.8,vd)); }
        ${o.neat ? 'k1=max(k1,N0.y<-.5?1.85:.7);' : ''}
        ${o.blend ? 'float rd=smoothstep(2.2,5.,alb.r/(max(alb.g,alb.b)+.0025)); lf.rgb=mix(lf.rgb,vec3(max(lf.r,dot(lf.rgb,vec3(.25,.6,.15)))+.05),rd); D=mix(D,vec3(max(D.r,dot(D,vec3(.25,.6,.15)))),rd);' : ''}
        vec3 dc=alb*${(1 - (o.metal || 0)).toFixed(2)}, f0=mix(vec3(.04),alb,${(o.metal || 0).toFixed(2)}), R=reflect(-V,N);
        vec4 k=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a4=min(k.x*k.x,exp2(-9.28*nv))*k.x+k.y; vec2 ab=vec2(-1.04,1.04)*a4+k.zw;
        vec3 amb=mix(uHG,uHS,N.y*.5+.5)*.3183+envAmb(N.y)*uEI*${(o.env || 0.9).toFixed(2)}, evs=envAmb(R.y); float ew=smoothstep(uLod.z,uLod.z*.7,vd); if(ew>0.) evs=mix(evs,textureLod(uEnv,R,uEL*ro*(2.-ro)).rgb,ew);
        vec3 col=dc*(D*.3183+amb*occ+lf.rgb*(fall*.3183*k1*mix(.5,1.,cav)*(.35+.65*blo)))+S*f0*.3183+evs*(uEI*${(o.env || 0.9).toFixed(2)}*occ*occ)*(f0*ab.x+ab.y);
        float gl=(1.-ro)*(1.-ro); if(gl>.02&&vd<LD*2.5){ float fr=.045+.7*pow(1.-nv,4.); col+=textureLod(uLF,(vP.xz+R.xz*3.4)/uMap,0.).rgb*(fall*gl*fr)*${o.metal ? `mix(vec3(1.),alb*3.,${o.metal.toFixed(2)})` : '1.'}; }
        ${o.neat ? 'float ao=mix(.7,1.,smoothstep(.36,.95,lf.a)); if(abs(N0.y)<.35) ao*=(1.-.36*exp(-hy*6.))*(1.-.2*exp(-max(4.1-hy,0.)*3.5)); else if(hy>.2&&hy<3.9) ao=1.; col*=ao;' : ''}
        ${o.shine ? 'if(R.y>.03&&vP.y<.05){ float tt=4.08/R.y; vec2 hp=vP.xz+R.xz*tt; if(hp.x>0.&&hp.y>0.&&hp.x<uMap.x&&hp.y<uMap.y&&abs(texelFetch(uReg,ivec2(hp),0).r-texelFetch(uReg,ivec2(vP.xz),0).r)<.002){ float pn=textureLod(uPan,hp/uMap,clamp(log2(1.+ro*tt*4.2),0.,6.)).r; col+=vec3(.95,1.,1.05)*(pn*blo*(.045+.955*pow(1.-nv,5.))*3.4); } }' : ''}
        vec4 ff=fogF(); gl_FragColor=vec4(col*ff.a+ff.rgb,${o.blend ? 'tx.a' : '1.'}); }` }); wm.userData.fx = 1; return wm;
}

// Стёкла: занимают пол-экрана, поэтому изморозь и потёки взяты из готовой картинки шума
export function glassMaterial(neat) {   // neat - вымытое стекло
  const t = frostTexture();
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, uniforms: { nz: { value: t }, uLF: U.uLF, uMap: U.uMap, ...LGT },
    vertexShader: 'varying vec3 vP,vN; void main(){ vN=mat3(modelMatrix)*normal; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `precision highp float; uniform sampler2D nz,uLF; uniform vec2 uMap,uTK; uniform vec3 uMD,uMC,uTP,uTD,uTC,uHS; uniform float uEL,uEI; uniform vec4 uPP[3]; uniform vec3 uPC[3]; uniform samplerCube uEnv; varying vec3 vP,vN;
      void main(){ vec3 V=cameraPosition-vP; float vd=length(V); V/=vd; vec3 N=normalize(vN); if(dot(N,V)<0.) N=-N; vec2 z=texture2D(nz,vec2(vP.x+vP.z,vP.y)*.25).rg;
        float zz=z.x; if(vd<7.){ vec2 y2=texture2D(nz,vec2(vP.y*.83+(vP.x+vP.z)*.31,(vP.x+vP.z)*.9-vP.y*.27)).rg; zz*=mix(1.,.45+1.25*y2.x,smoothstep(7.,2.5,vd)); } float fs=smoothstep(.06,.8,zz*(.75+.6*smoothstep(4.,.9,vP.y)))${neat ? '*.07' : ''}, a=.05+fs*.5+smoothstep(.7,.95,z.y)*.05; vec3 alb=mix(vec3(.10,.15,.15),vec3(.70,.80,.86),fs), D=uHS+uMC*max(dot(N,uMD),0.), S=vec3(0.);
        { vec3 q=uTP-vP; float d=length(q); vec3 L=q/d; float cn=smoothstep(uTK.x,uTK.y,dot(L,uTD))*max(dot(N,L),0.); if(cn>0.&&d<24.){ vec3 c=uTC*(cn/max(d*sqrt(d),.62)); D+=c; vec3 H=normalize(L+V); float nh=max(dot(N,H),0.),g=nh*nh*(.0006554-1.)+1.00001; S+=c*(.0006554/(g*g*max(.1,dot(L,H)*dot(L,H))*2.1)); } }
        for(int i=1;i<3;i++){ vec3 q=uPP[i].xyz-vP; float d2=dot(q,q),r=uPP[i].w; if(d2<r*r){ float d=sqrt(d2),w=1.-d/r; D+=uPC[i]*(abs(dot(N,q/d))*w*w/max(d*sqrt(d),.62)); } }
        vec4 lf=textureLod(uLF,(vP.xz+N.xz)/uMap,0.); D=D*mix(1.,lf.a,.4)+lf.rgb*exp(-max(vP.y-2.4,0.)*.3); float f=.04+.96*pow(1.-max(dot(N,V),0.),5.);
        gl_FragColor=vec4(alb*D*.3183+S*.0127+textureLod(uEnv,reflect(-V,N),uEL*.29).rgb*(uEI*1.6*f),a); }` });
}

// Кровь: слой жидкости с толщиной. Тонкий край алый, в глубине темнее, сверху мокрый блеск с лампами и потолком.
// Красной остаётся под любой лампой: свет берётся по яркости, а не по цвету, иначе под зелёной она стала бы чёрной
export const REDLIT = `{ vec4 rl=texture2D(uLF,vWP.xz/uMap); float rr=max(0.,diffuseColor.r-2.*max(diffuseColor.g,diffuseColor.b)); totalEmissiveRadiance+=vec3(rr,rr*.018,rr*.02)*(max(0.,dot(rl.rgb,vec3(.25,.6,.15))-rl.r)*.3+.035); }`;
export function bloodMaterial(tex) {
  // кровь непрозрачна: край сглаживает сама видеокарта (alphaToCoverage), а под верхним слоем нижние не считаются вовсе
  const m = new THREE.ShaderMaterial({ alphaToCoverage: true, depthFunc: THREE.LessDepth, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6, uniforms: { uB: { value: tex }, uNow: { value: 0 }, uEye: { value: 0 }, uPn: { value: 0 }, uPan: { value: null }, uLF: U.uLF, uMap: U.uMap, ...LGT },
    vertexShader: `attribute vec4 aG; attribute vec2 aH; uniform float uNow; varying vec2 vU; varying vec3 vP,vN,vT; varying float vA,vE,vK,vO; flat varying vec2 vC; void main(){ vec4 p=instanceMatrix*vec4(position,1.); if(aH.y==0.){ gl_Position=vec4(2.,2.,2.,1.); return; } vU=uv; vC=vec2(mod(aG.x,4.),floor(aG.x*.25)); vA=uNow-aG.y; vK=aG.z; vO=aG.w; vE=aG.z==1.?mix(.97,aH.x,1.-exp(-vA/aH.y)):aH.x; vN=normalize(instanceMatrix[2].xyz); vT=normalize(instanceMatrix[0].xyz); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `precision highp float; uniform sampler2D uB,uLF,uPan; uniform vec2 uMap,uTK; uniform vec3 uMD,uMC,uTP,uTD,uTC,uHS,uHG; uniform float uEL,uEI,uEye,uPn; uniform vec4 uPP[3]; uniform vec3 uPC[3]; uniform samplerCube uEnv; ${SHADOW} ${FOGF} ${AMB}
      varying vec2 vU; varying vec3 vP,vN,vT; varying float vA,vE,vK,vO; flat varying vec2 vC;
      float win(float d,float c){ float q=d/c; q*=q; q=max(0.,1.-q*q); return q*q; }
      float B(vec2 q){ return texture2D(uB,(vC+clamp(q,.008,.992))*.25).r; }
      void main(){ float f=B(vU), run=1.; if(vK==2.){ float y=.60-.62*(1.-exp(-vA*.42)); run=smoothstep(y-.02,y+.05,vU.y); f*=run; }
        float w=clamp(fwidth(f),.006,.2), a=smoothstep(vE-w,vE+w,f); if(a<.02) discard; float t=clamp((f-vE)/(.62-vE*.5),0.,1.);
        vec3 V=cameraPosition-vP; float vd=length(V); V/=vd; vec3 N0=vN; if(dot(N0,V)<0.) N0=-N0; vec3 N=N0;
        if(vd<14.){ float e=.006+vd*.0008, h0=smoothstep(vE-.02,vE+.3,f), hx=smoothstep(vE-.02,vE+.3,B(vU+vec2(e,0.)))-h0, hy=smoothstep(vE-.02,vE+.3,B(vU+vec2(0.,e)))-h0; vec3 bt=cross(N0,vT); N=normalize(N0-(vT*hx+bt*hy)*(.0085/e)*smoothstep(14.,6.,vd)); }
        vec3 alb=mix(vec3(.42,.004,.004),vec3(.25,.0015,.002),smoothstep(0.,.75,t))*(1.+.28*uPn); if(vK==1.) alb*=.76; float nv=max(dot(N,V),0.); vec3 D=vec3(0.),S=vec3(0.); const vec3 LU=vec3(.25,.6,.15);
        #define SP(L,c) { vec3 H=normalize(L+V); float nh=max(dot(N,H),0.),lh=max(dot(L,H),0.),g=nh*nh*(.0009-1.)+1.00001; S+=(c)*min(24.,.0009/(g*g*max(.1,lh*lh)*2.12)); }
        { vec3 q=uTP-vP; float d=length(q); vec3 L=q/d; float cn=smoothstep(uTK.x,uTK.y,dot(L,uTD)), nl=dot(N,L); if(cn>0.&&nl>0.){ vec3 c=uTC*(cn*(.45+1.1*cn*cn)*nl*shTorch1(vP+N0*.03)*win(d,24.)/max(d*sqrt(d),.62)); D+=c; SP(L,c) } }
        { float nl=dot(N0,uMD); if(nl>0.) D+=uMC*(nl*shMoon(vP,N0,vd)); }
        for(int i=0;i<3;i++){ vec3 q=uPP[i].xyz-vP; float d2=dot(q,q),r=uPP[i].w; if(d2<r*r){ float d=sqrt(d2); vec3 L=q/d; float nl=dot(N,L); if(nl>0.){ vec3 c=uPC[i]*(nl*win(d,r)/max(pow(d,1.62),.01)); D+=c; if(i>0) SP(L,c) } } }
        vec4 lf=textureLod(uLF,(vP.xz+N0.xz)/uMap,0.); float hy=max(vP.y,0.),fall=exp(-max(hy-2.4,0.)*.3); vec3 E=D+lf.rgb*(fall*.72)+(mix(uHG,uHS,N0.y*.5+.5)+envAmb(N0.y)*uEI*2.8)*mix(1.,lf.a,exp(-hy*.55));
        float lum=max(max(dot(E,LU),E.r),.055); vec3 R=reflect(-V,N); float fr=.028+.3*pow(1.-nv,5.); vec3 col=alb*(lum*.3183);
        vec3 gl=textureLod(uEnv,R,uEL*.16).rgb*uEI*.7*lf.a+textureLod(uLF,(vP.xz+R.xz*3.2)/uMap,0.).rgb*(fall*.14); if(uPn>0.&&R.y>.05){ vec2 hp=vP.xz+R.xz*((4.08-vP.y)/R.y); gl+=vec3(1.,1.04,1.08)*(uPn*textureLod(uPan,hp/uMap,1.).r); }
        col+=gl*fr*mix(.35,1.,t)+S*.0127; if(vK==3.) col+=uEye*vec3(.075,.0016,.002)*exp(-vA*.07)*(.8+.2*sin(vA*3.));
        vec4 ff=fogF(); gl_FragColor=vec4(col*ff.a+ff.rgb,a*vO); }` }); m.userData.fx = 1; return m;
}

// Встраивает световую карту в любой MeshStandardMaterial
export function surf(mat, o = {}) {
  const extra = o.uniforms || {};
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, extra); for (const k of ['uSh', 'uSd', 'uSt', 'uShM', 'uSdM', 'uStM', 'uTx', 'uLod', 'uSk', 'uSkM', 'uKey', 'uKs']) s.uniforms[k] = LGT[k];
    s.vertexShader = VARY + (o.wind ? WIND : '') + (o.vhead || '') + '\n' + s.vertexShader;
    if (o.wind) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 wq=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz; mat3 iMt=mat3(instanceMatrix); vec3 dSw=sway(wq,aBend); transformed+=(dSw*iMt)/vec3(dot(iMt[0],iMt[0]),dot(iMt[1],iMt[1]),dot(iMt[2],iMt[2]));
      #else
        transformed+=sway((modelMatrix*vec4(position,1.)).xyz,aBend);
      #endif`);
    if (o.vert) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + o.vert);
    if (o.vnorm) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + o.vnorm);
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 w4=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        w4=instanceMatrix*w4;
      #endif
      vWP=(modelMatrix*w4).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', 'PhysicalMaterial material; material.diffuseColor=diffuseColor.rgb; material.diffuseContribution=diffuseColor.rgb*(1.-metalnessFactor);')
      .replace('#include <lights_fragment_begin>', lighting(!!o.leaf)).replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', '').replace('void main() {', LIGHTS + 'void main() {');
    s.fragmentShader = VARY + `uniform sampler2D uLF; uniform vec2 uMap; uniform float uTime,uDawn,uKin; uniform vec3 uSky;\n` + AMB + SHADOW + (o.key ? KEYSH : '') + (o.fhead || '') + '\n' + s.fragmentShader;
    if (o.orm) s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'vec4 ormT=texture2D(roughnessMap,vRoughnessMapUv); float roughnessFactor=roughness*ormT.g; float cav=ormT.r;');
    if (o.color) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + o.color);
    if (o.leaf) s.fragmentShader = s.fragmentShader.replace('float faceDirection', 'float faceDirection').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,.45));');
    if (o.ownNormal) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '');
    if (o.emit) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.emit);
    s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { vec3 nW=inverseTransformDirection(normal,viewMatrix);
        vec4 lf=texture2D(uLF,(vWP.xz+nW.xz*1.0)/uMap); float hy=max(vWP.y,0.);
        float fall=exp(-max(hy-2.4,0.)*.3); float occ=mix(1.,lf.a,exp(-hy*.55));
        ${o.orm ? 'occ*=mix(.45,1.,cav);' : ''}
        reflectedLight.indirectDiffuse*=occ; reflectedLight.indirectSpecular*=occ*occ;
        vec3 lamp=lf.rgb*(fall${o.key ? '*keySh(vWP,nW)' : ''}${o.neat ? '' : `*mix(1.,uKin,${(o.kin ?? 1).toFixed(2)})`}); vec3 alb=material.diffuseContribution*RECIPROCAL_PI;
        float shade1=1.;
        ${o.leaf ? '' : `{ const vec3 LU=vec3(.3,.6,.1); vec2 pu=(vWP.xz+nW.xz)/uMap; float l0=dot(lf.rgb,LU); vec2 gr=vec2(dot(texture2D(uLF,pu+vec2(.9,0.)/uMap).rgb,LU),dot(texture2D(uLF,pu+vec2(0.,.9)/uMap).rgb,LU))-l0; float gl1=length(gr); vec3 ld=normalize(vec3(gr.x,gl1*.55+1e-5,gr.y)); float st=smoothstep(.0,.05,gl1/(l0+.004)); shade1=mix(.8,pow(max(0.,dot(nW,ld)*.62+.38),1.5)*1.75,st); ${o.neat ? 'shade1=max(shade1,.7);' : o.lift ? `shade1=mix(shade1,1.,${o.lift.toFixed(2)}*smoothstep(1.,2.,uKin));` : ''} }`}
        reflectedLight.indirectDiffuse+=lamp*alb*shade1*${o.orm ? 'mix(.5,1.,cav)' : '1.'};
        ${o.leaf ? '' : `vec3 vW=normalize(cameraPosition-vWP), rW=reflect(-vW,nW); float gl=(1.-roughnessFactor); gl*=gl;
        vec3 far1=texture2D(uLF,(vWP.xz+rW.xz*3.4)/uMap).rgb;
        float fr=.045+${o.mute ? '.16' : '.7'}*pow(1.-max(dot(nW,vW),0.),4.); reflectedLight.indirectSpecular+=far1*fall*gl*fr*mix(vec3(1.),diffuseColor.rgb*3.,metalnessFactor);`}
      }`);
    if (o.rim) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float rf=pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.); outgoingLight+=uSky*rf*${o.rim.toFixed(2)}; }\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => JSON.stringify([o.wind, o.orm, o.leaf, o.rim, o.color, o.emit, o.vert, o.vnorm, o.fhead, o.vhead, o.mute, o.ownNormal, o.neat, o.kin, o.key, o.lift]);
  return mat;
}

// Что отражают мокрые поверхности: переплёт окон с луной за стеклом и тёплый отсвет лампы сбоку
export function makeEnv(renderer) {
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 40), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uMoon: { value: MOON_DIR } }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform vec3 uMoon; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
    void main(){ vec3 n=normalize(d); vec2 q=vec2(atan(n.z,n.x)*3.1831,n.y*5.5); vec2 i=floor(q),f=fract(q); float pane=smoothstep(.05,.09,f.x)*smoothstep(.95,.91,f.x)*smoothstep(.06,.1,f.y)*smoothstep(.94,.9,f.y); float r=h(i); float m=max(0.,dot(n,uMoon)); float up=smoothstep(.02,.3,n.y);
      vec3 c=vec3(.004,.005,.006); c+=vec3(.16,.24,.36)*pane*up*(.12+.55*r*r)*(.25+1.7*pow(m,2.)); c+=vec3(1.6,2.1,2.9)*pow(m,60.)*pane; vec3 L=normalize(vec3(-.75,.28,.62)); c+=vec3(2.2,1.02,.34)*pow(max(0.,dot(n,L)),70.); c+=vec3(.05,.035,.02)*pow(max(0.,dot(n,L)),4.); gl_FragColor=vec4(c,1.); }` })));
  return new THREE.PMREMGenerator(renderer).fromScene(s, 0.012).texture;
}

const FS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
export const pass = (frag, uniforms, defines) => new THREE.ShaderMaterial({ vertexShader: FS, fragmentShader: 'precision highp float; varying vec2 vUv;\n' + frag, uniforms, defines: defines || {}, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });

const FR = new THREE.Frustum(), PM = new THREE.Matrix4();
export class Gfx {
  constructor(canvas, q) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
    r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false;
    // ближнее рисуется первым: закрытое им видеокарта отбросит, не считая свет
    r.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(72, 1, 0.08, 260);
    this.q = QUALITY[q]; this.scale = 1; this.frame = 0; this.thin = []; this.veil = [];   // veil - кого не видно, а тень его видна: он за углом
    this.moon = new THREE.DirectionalLight(0xa9c4ff, 1.5); this.focus = new THREE.Vector3(); this.own = null;
    this.hemi = new THREE.HemisphereLight(0x5a7396, 0x1c1814, 0.5);
    this.torch = new THREE.SpotLight(0xffd9a2, 0, 24, 0.5, 0.75, 1.5);
    this.hero = new THREE.PointLight(0xffe2c4, 0, 8, 1.7); this.maw = new THREE.PointLight(0xff2438, 0, 13, 1.6); this.near = new THREE.PointLight(0xffb45e, 0, 12, 1.6);
    this.scene.add(this.moon, this.moon.target, this.hemi, this.torch, this.torch.target, this.hero, this.maw, this.near);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
    this.fx = { fear: 0, hurt: 0, flash: new THREE.Color(0, 0, 0), sat: 1, fade: 1, sense: 0, cold: 0, exp: 1.25, vig: 0.16 };
    this.sh = new Shadows(r, MOON_DIR); this.sh.resize(this.q);
    this.size = [0, 0]; this.pack = this.canPack(); this.setup();
  }
  // Цвет в 4 байтах вместо 8: вдвое меньше обмена с памятью, а на планшете кадр упирается именно в неё
  canPack() {
    const gl = this.r.getContext(); if (!gl.getExtension('EXT_color_buffer_float') || !THREE.UnsignedInt101111Type) return false;
    const b = gl.createRenderbuffer(), f = gl.createFramebuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 2, gl.R11F_G11F_B10F, 8, 8); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, b);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE && !gl.getError(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindRenderbuffer(gl.RENDERBUFFER, null); gl.deleteFramebuffer(f); gl.deleteRenderbuffer(b); return ok;
  }
  shapes() { detail(this.q.geo, this.q.own || 0); NEAR.m = this.q.near; this.scene.traverse((o) => { if (o.userData.fur) o.geometry.instanceCount = o.userData.fur / (this.q.geo === 2 ? 2 : 1); }); }
  setQuality(k) { const was = this.q; this.q = QUALITY[k]; this.scale = 1; this.dispose(); this.setup(); this.size = [0, 0]; this.sh.resize(this.q); if (was.shadow !== this.q.shadow && this.sh.map) this.sh.bake(this.q.shadow, this.focus); this.density(); this.shapes(); }
  // Густота травы меняется на ходу: лишние кустики просто не рисуются
  density() { for (const im of this.thin) im.count = Math.max(1, Math.round(im.userData.all * this.q.foliage)); }
  dispose() { for (const t of this.targets || []) t.dispose(); this.targets = []; }
  setup() {
    const v = (x) => ({ value: x });
    // Объём тумана: 16 слоёв по глубине в одной картинке 4x4. Первый проход - сколько света рассеивает каждая ячейка
    this.mFog = pass(`uniform sampler2D uLF; uniform mat4 uInv; uniform vec3 uCam,uFwd,uMoon,uFog,uSun,uTorchP,uTorchD,uTorchC,uMaw,uMawC; uniform vec2 uMap,uTile; uniform vec4 uCore; uniform float uTime,uTorch,uMawI,uDens,uFrost; ${SHADOW}
      uniform sampler2D uPf; float n3(vec3 p){ return textureLod(uPf,p.xz*.125+p.y*vec2(.171,.113),1.).r; }
      // решётка крыши режет лунный свет на лучи; под открытым небом её нет
      float away(vec3 p){ return length(max(max(uCore.xy-p.xz,p.xz-uCore.zw),0.)); }
      float gobo(vec3 p){ vec2 q=p.xz+uMoon.xz/uMoon.y*(7.-p.y); vec2 a=abs(fract(q*.25)-.5)*4.; float b=mix(smoothstep(.1,.35,a.x)*smoothstep(.1,.35,a.y),1.,min(1.,away(p))); return b*smoothstep(.3,.7,n3(vec3(q.x*.16,2.,q.y*.16))); }
      void main(){ vec2 px=floor(gl_FragCoord.xy), tl=floor(px/uTile); float k=tl.x+tl.y*4.; vec2 uv=(px-tl*uTile+.5)/uTile;
        vec4 w=uInv*vec4(uv*2.-1.,1.,1.); vec3 r=w.xyz/w.w-uCam; r/=dot(r,uFwd); float z0=k/16., z1=(k+1.)/16.; z0*=z0*${FAR}.; z1*=z1*${FAR}.; float st=length(r)*(z1-z0)*.5; vec3 acc=vec3(0.); float T=1.;
        for(int i=0;i<2;i++){ vec3 p=uCam+r*mix(z0,z1,.25+.5*float(i)); float dn=uDens*exp(-max(p.y,0.)*.24)*(.3+1.4*n3(vec3(p.x*.22+uTime*.09,p.y*.5-uTime*.04,p.z*.22))); if(p.y<0.) dn*=.3; float fz=smoothstep(-7.,15.,away(p)-uFrost); dn=dn*(1.+fz*2.6)+fz*(.05+.07*n3(vec3(p.x*.13-uTime*.12,p.y*.3,p.z*.13)));
          vec4 lf=textureLod(uLF,p.xz/uMap,0.); vec3 l=uFog*lf.a+lf.rgb*exp(-max(p.y-2.2,0.)*.3)*.085+uSun*(gobo(p)*lf.a*shFix(p))+fz*vec3(.058,.074,.098);
          vec3 q=p-uTorchP; float ql=length(q), c=dot(q/max(ql,.01),uTorchD); if(c>.86&&uTorch>0.){ float bm=smoothstep(.87,.995,c), ws=smoothstep(.34,.72,n3(vec3(p.x*.9+uTime*.05,p.y*1.4-uTime*.07,p.z*.9))); l+=uTorchC*(uTorch*bm*bm*(.12+.88*ws)*shTorch(p,vec3(0.))/(1.+ql*ql*.05)); }
          vec3 m=p-uMaw; l+=uMawC*uMawI/(1.+dot(m,m)*.85);
          float a=exp(-dn*st); acc+=T*(1.-a)*l; T*=a; }
        gl_FragColor=vec4(acc,T); }`,
      { uPf: v(puffTexture()), uLF: U.uLF, uInv: v(new THREE.Matrix4()), uCam: v(new THREE.Vector3()), uFwd: v(new THREE.Vector3()), uTile: v(new THREE.Vector2()), uMoon: v(MOON_DIR), uFog: v(new THREE.Color()), uSun: v(new THREE.Color()), uTorchP: v(new THREE.Vector3()), uTorchD: v(new THREE.Vector3()), uTorchC: v(new THREE.Color(1, 0.8, 0.55)), uMaw: v(new THREE.Vector3()), uMawC: v(new THREE.Color(1, 0.07, 0.12)), uMap: U.uMap, uCore: U.uCore, uFrost: U.uFrost, uTime: U.uTime, uTorch: v(0), uMawI: v(0), uDens: v(0.075), uSh: LGT.uSh, uSd: LGT.uSd, uSt: LGT.uSt, uShM: LGT.uShM, uSdM: LGT.uSdM, uStM: LGT.uStM, uTx: LGT.uTx });
    // Второй проход: накопить слои от глаза вглубь
    this.mSum = pass(`uniform sampler2D t; uniform vec2 uTile; void main(){ vec2 px=floor(gl_FragCoord.xy), tl=floor(px/uTile), b=px-tl*uTile; int k=int(tl.x+tl.y*4.+.5); vec3 c=vec3(0.); float T=1.; for(int i=0;i<16;i++){ if(i>k) break; vec4 s=texelFetch(t,ivec2(b+vec2(i%4,i/4)*uTile),0); c+=T*s.rgb; T*=s.a; } gl_FragColor=vec4(c,T); }`, { t: v(null), uTile: v(new THREE.Vector2()) });
    this.mDown = pass(`uniform sampler2D t; uniform vec2 px; uniform float first;
      vec3 s(vec2 o){ vec3 c=texture2D(t,vUv+o*px).rgb; if(first>.5){ c=min(c,vec3(30.)); float l=max(c.r,max(c.g,c.b)); c*=max(0.,l-.72)/max(l,.001); c/=1.+l*.06; } return c; }
      void main(){ gl_FragColor=vec4((s(vec2(-1.))+s(vec2(1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.)))*.25,1.); }`, { t: v(null), px: v(new THREE.Vector2()), first: v(0) });
    this.mUp = pass(`uniform sampler2D t,b; uniform vec2 px; uniform float k;
      void main(){ vec3 c=texture2D(t,vUv+vec2(-2.,0.)*px).rgb+texture2D(t,vUv+vec2(2.,0.)*px).rgb+texture2D(t,vUv+vec2(0.,2.)*px).rgb+texture2D(t,vUv+vec2(0.,-2.)*px).rgb+2.*(texture2D(t,vUv+vec2(-1.,1.)*px).rgb+texture2D(t,vUv+px).rgb+texture2D(t,vUv+vec2(1.,-1.)*px).rgb+texture2D(t,vUv-px).rgb);
        gl_FragColor=vec4(texture2D(b,vUv).rgb+c/12.*k,1.); }`, { t: v(null), b: v(null), px: v(new THREE.Vector2()), k: v(0.9) });
    this.mOut = pass(`uniform sampler2D tC,tB,tF; uniform vec2 px; uniform float uTime,uFear,uHurt,uSat,uFade,uSense,uDawn,uExp,uCold,uVig; uniform vec3 uFlash;
      vec3 aces(vec3 x){ x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*x; vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.4329510)+.238081; x=a/b; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.); }
      float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      vec3 tm(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); }
      void main(){ vec2 c=vUv-.5; float r2=dot(c,c); vec2 u=vUv; vec3 col=texture2D(tC,u).rgb;
        // резкость: разрешение можно держать ниже, а детали остаются чёткими
        { vec3 m=tm(col), a=tm(texture2D(tC,u+vec2(px.x,0.)).rgb),b=tm(texture2D(tC,u-vec2(px.x,0.)).rgb),d=tm(texture2D(tC,u+vec2(0.,px.y)).rgb),e=tm(texture2D(tC,u-vec2(0.,px.y)).rgb); vec3 lo=min(m,min(min(a,b),min(d,e))),hi=max(m,max(max(a,b),max(d,e))); m=clamp(m+(m*4.-a-b-d-e)*.32,lo,hi); col=m/max(1.-max(m.r,max(m.g,m.b)),.001); }
        float ab=.018*uFear+.05*uHurt; if(ab>.0015){ vec2 ca=c*r2*ab; col.r=texture2D(tC,u+ca).r; col.b=texture2D(tC,u-ca).b; }
        col+=texture2D(tB,u).rgb*.11+uFlash;
        float g=dot(col,vec3(.3,.59,.11)); col=mix(vec3(g),col,uSat*(1.-.45*uFear)); col=mix(col,vec3(g*.9,g*1.0,g*1.25)+vec3(col.r,0.,col.b*.3)*.7,uSense*.8);
        col*=uExp; col=aces(col); col=pow(col,vec3(1./2.2));
        col=mix(col,col*col*(3.-2.*col),.42); col+=vec3(-.006,.0,.012)*(1.-smoothstep(0.,.35,g));
        float vg=1.-smoothstep(.12,.78,r2*(1.35+uFear*.9)); col*=mix(uVig,1.,vg); col=mix(col,vec3(.32,0.,.035),uHurt*smoothstep(.06,.5,r2)*.75);
        // мороз: иней нарастает от краёв к середине
        if(uCold>.01){ vec2 q=vec2(vUv.x*px.y/px.x,vUv.y); float n=texture2D(tF,q*.55).r*.65+texture2D(tF,q*1.7+.31).r*.35, e=smoothstep(.86-uCold*.5,1.02-uCold*.3,sqrt(r2)*1.32+(n-.45)*.55); col=mix(col,vec3(.52,.64,.76)*(.25+.85*n),e*min(1.,uCold*1.6)*.88); }
        col+=(hs(vUv*vec2(913.,717.)+fract(uTime)*7.)-.5)*(.028+.03*uFear); gl_FragColor=vec4(col*uFade,1.); }`,
      { tC: v(null), tB: v(null), px: v(new THREE.Vector2()), uTime: U.uTime, uFear: v(0), uHurt: v(0), uCold: v(0), tF: v(frostTexture()), uSat: v(1), uVig: v(0.16), uFade: v(1), uSense: v(0), uExp: v(1.25), uDawn: U.uDawn, uFlash: v(new THREE.Color(0, 0, 0)) });
  }
  resize(w, h, dpr) {
    const s = Math.min(dpr, this.q.dpr) * this.scale, W2 = Math.max(2, Math.round(w * s)), H2 = Math.max(2, Math.round(h * s));
    if (this.size[0] === W2 && this.size[1] === H2) return;
    this.size = [W2, H2]; this.r.setPixelRatio(1); this.r.setSize(W2, H2, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.dispose();
    const mk = (a, b, o = {}) => { const t = new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: this.pack ? THREE.UnsignedInt101111Type : THREE.HalfFloatType, format: this.pack ? THREE.RGBFormat : THREE.RGBAFormat, depthBuffer: false, ...o }); this.targets.push(t); return t; };
    this.tMain = mk(W2, H2, { depthBuffer: true, resolveDepthBuffer: false, samples: this.q.msaa });
    const f = this.q.fog, tw = W2 > H2 ? f : Math.round(f * W2 / H2), th = W2 > H2 ? Math.round(f * H2 / W2) : f, near = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    this.tFog = mk(tw * 4, th * 4, near); this.tSum = mk(tw * 4, th * 4, { ...near, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.mFog.uniforms.uTile.value.set(tw, th); this.mSum.uniforms.uTile.value.set(tw, th); LGT.uFr.value.set(1 / W2, 1 / H2, 0.5 / tw, 0.5 / th);
    this.dn = []; this.up = []; let a = W2 / 4, b = H2 / 4;
    for (let i = 0; i < this.q.bloom && Math.min(a, b) > 4; i++) { this.dn.push(mk(a, b)); if (i) this.up.push(mk(this.dn[i - 1].width, this.dn[i - 1].height)); a /= 2; b /= 2; }
  }
  // положение и цвет ламп для листвы
  lights() {
    LGT.uLod.value.fromArray(this.q.lod); const L = LGT, col = (v, l) => v.set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.visible ? l.intensity : 0), sh = this.sh;
    col(L.uMC.value, this.moon); L.uSh.value = sh.map.depthTexture; L.uSd.value = sh.dyn.depthTexture; L.uSt.value = sh.lamp ? sh.lamp.depthTexture : sh.dyn.depthTexture; L.uShM.value.copy(sh.uShM); L.uSdM.value.copy(sh.uSdM); L.uStM.value.copy(sh.uStM); L.uTx.value.set(sh.tx[0], sh.tx[1], 0.7 / this.q.dyn, sh.lamp && this.torch.intensity > 0 ? 1.1 / this.q.torch : 0);
    const K = sh.key; L.uSk.value = sh.one.depthTexture; L.uSm.value = sh.one.texture; L.uFine.value = this.q.torch ? 1 : 0; L.uSkM.value.copy(sh.uKeyM); L.uKey.value.set(K ? K.k : 0, 1.1 / this.q.key, K?.shift ? 1.5 : K?.r > 2.8 ? 1.3 : 1, 0.5 * (K?.size || 0.34) * (sh.keyCot || 0)); L.uFar.value = this.q.leafFar; U.uWood.value = this.q.far + 60; const ev = this.scene.environment; if (ev) { L.uEnv.value = ev; L.uEL.value = Math.max(1, (ev.mipmaps?.length || 6) - 1); L.uEI.value = this.scene.environmentIntensity; }
    L.uTP.value.copy(this.torch.position); L.uTD.value.copy(this.torch.position).sub(this.torch.target.position).normalize(); col(L.uTC.value, this.torch); L.uTK.value.set(Math.cos(this.torch.angle), Math.cos(this.torch.angle * (1 - this.torch.penumbra)));
    for (let i = 0; i < 3; i++) { const l = i ? i > 1 ? this.near : this.maw : this.hero; L.uPP.value[i].set(l.position.x, l.position.y, l.position.z, l.distance); col(L.uPC.value[i], l); }
    const h = this.hemi, k = h.intensity; L.uHS.value.set(h.color.r, h.color.g, h.color.b).multiplyScalar(k); L.uHG.value.set(h.groundColor.r, h.groundColor.g, h.groundColor.b).multiplyScalar(k);
  }
  // Всё, что дальше тумана, не рисуется вовсе: туман к этому расстоянию уже непрозрачен
  cull(cam = this.cam, eye = this.sight) {
    if (!this.far) { this.far = []; this.whole = []; this.scene.updateMatrixWorld(); this.scene.traverse((o) => { const c = o.userData.cull; if (o.userData.parts) { const S = this.sight, u = 0.9; for (const q of o.userData.parts) { const B = [q.box.min.x - u, q.box.min.z - u, q.box.max.x + u, q.box.max.z + u]; q.in = S?.inside(...B) ? B : null; } this.whole.push(o); } else if (c) { if (!o.boundingSphere && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const s = o.boundingSphere || o.geometry.boundingSphere, e = o.matrixWorld.elements; const q = [o, s.center.x + e[12], s.center.z + e[14], s.radius, c !== 'wall' && c !== 'wood', null]; if (this.sight) { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const B = g.boundingBox, u = 0.9; const b = [B.min.x + e[12] - u, B.min.z + e[14] - u, B.max.x + e[12] + u, B.max.z + e[14] + u]; if (!o.isInstancedMesh && this.sight.inside(...b)) q[5] = b; } this.far.push(q); } }); }
    const { x, z } = cam.position, a = this.q.far, b = this.q.leafFar, S = eye; S?.look(x, z, a + 14); for (const [o, ox, oz, r, leaf, B] of this.far) { const d = (leaf ? b : a) + r, dx = ox - x, dz = oz - z; o.visible = dx * dx + dz * dz < d * d && (!B || S.box(B[0], B[1], B[2], B[3])); }
    if (!this.whole.length) return; cam.updateMatrixWorld(); const F = FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), seen = [];
    for (const o of this.whole) { seen.length = 0; const lim = o.userData.cull === 'wall' ? a : b; for (const q of o.userData.parts) { const d = Math.hypot(q.x - x, q.z - z) - q.r; if (d < lim && F.intersectsBox(q.box) && (!q.in || S.box(q.in[0], q.in[1], q.in[2], q.in[3]))) { q.d = d; seen.push(q); } } seen.sort((p, q) => p.d - q.d); o.visible = seen.length > 0; o._multiDrawCount = seen.length; for (let i = 0; i < seen.length; i++) { o._multiDrawStarts[i] = seen[i].s; o._multiDrawCounts[i] = seen[i].n; } }
  }
  // После добавления чего угодно в сцену: туман в материалы, тени для подвижного
  adopt() { this.scene.traverse((o) => { if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) fogged(m); }); this.sh.scan(this.scene); this.shapes(); if (!this.sh.map) { this.scene.updateMatrixWorld(); this.sh.bake(this.q.shadow, this.focus); this.density(); } }
  // Убрать прежнюю карту целиком и освободить её память. Возвращает пустую корзину для новой
  ground(M) {
    if (this.world) { this.world.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.userData.mine) o.material.dispose(); o.userData.roof?.dispose(); }); this.scene.remove(this.world); this.world.parent = null; }
    this.far = this.sight = null; this.thin.length = 0; this.sh.clear([2, 2, M.W - 2, M.H - 2], !!M.big); U.uMap.value.set(M.W, M.H); this.scene.add(this.world = new THREE.Group()); return this.world;
  }
  // Собрать все программы и отправить на видеокарту все текстуры до начала игры, чтобы не было рывков при первом появлении
  warm() {
    const was = []; this.scene.traverse((o) => { if (!o.isLight) { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; } });
    this.frame = 0; this.render(true); for (const [o, v, f] of was) { o.visible = v; o.frustumCulled = f; }
  }
  // Сколько миллисекунд видеокарта на самом деле тратит на кадр: readPixels ждёт, пока она закончит
  measure(ms = 260) {
    const gl = this.r.getContext(), px = new Uint8Array(4), sync = () => { this.r.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
    this.render(); this.render(); sync(); const t = performance.now(); let n = 0; do { for (let i = 0; i < 4; i++) this.render(); sync(); n += 4; } while (performance.now() - t < ms); return (performance.now() - t) / n;
  }
  blit(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.qs, this.qc); }
  render(all) {
    const r = this.r, c = this.cam, sc = this.scene; this.frame++; r.info.reset(); if (!all && (this.sight || (this.frame & 3) === 1)) this.cull(); sc.updateMatrixWorld(); sc.matrixWorldAutoUpdate = false; c.updateMatrixWorld();
    for (const [v] of this.veil) v.show(true); this.sh.update(sc, this.focus, this.torch, this.own, all); for (const [v, on] of this.veil) v.show(on); this.lights();
    const vu = this.mFog.uniforms; vu.uInv.value.copy(c.matrixWorld).multiply(c.projectionMatrixInverse); vu.uCam.value.copy(c.position); c.getWorldDirection(vu.uFwd.value);
    vu.uTorchP.value.copy(this.torch.position); vu.uTorchD.value.copy(this.torch.target.position).sub(this.torch.position).normalize(); vu.uTorch.value = this.torch.intensity * 0.0034;
    vu.uMaw.value.copy(this.maw.position); vu.uMawI.value = this.maw.intensity * 0.05; // в лёгких наборах туман считается через кадр, в очередь с тенью: он мягкий, отставания на 1/60 с не видно
    if (!this.fogOff && (all || !this.q.geo || this.frame < 5 || (this.sh.n & 1))) { this.blit(this.mFog, this.tFog); this.mSum.uniforms.t.value = this.tFog.texture; this.blit(this.mSum, this.tSum); } LGT.uFx.value = this.tSum.texture;
    r.setRenderTarget(this.tMain); r.render(sc, c); this.post();
  }
  // Снимок с другой точки в слой маленькой картинки: стена мониторов. Тени общие с главным кадром, тумана нет, свой свет только у ночной камеры. night - сила её прожектора
  shot(cam, to, layer, eye, night) {
    const r = this.r, sc = this.scene, h = this.hero, p = h.position, was = [p.x, p.y, p.z, h.intensity, h.distance, h.color.getHex(), LGT.uIR.value], on = h.visible; if (!this.sh.map) return;
    this.cull(cam, eye); sc.updateMatrixWorld(); sc.matrixWorldAutoUpdate = false; h.visible = true; p.copy(cam.position); h.intensity = night; h.distance = 30; h.color.set(0xdfe9ff); LGT.uIR.value = night > 0 ? 1 : 0; this.lights(); LGT.uFx.value = (this.air ||= (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; })());
    r.setRenderTarget(to, layer); r.render(sc, cam); r.setRenderTarget(null); [p.x, p.y, p.z, h.intensity, h.distance] = was; h.color.setHex(was[5]); h.visible = on; LGT.uIR.value = was[6]; this.shots = (this.shots || 0) + 1;
  }
  // свечение, резкость, цвет
  post() {
    const r = this.r; let src = this.tMain; const dn = this.dn, up = this.up, d = this.mDown.uniforms, p = this.mUp.uniforms;
    for (let i = 0; i < dn.length; i++) { d.t.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); d.first.value = i ? 0 : 1; this.blit(this.mDown, dn[i]); src = dn[i]; }
    for (let i = up.length - 1; i >= 0; i--) { p.t.value = src.texture; p.px.value.set(1 / src.width, 1 / src.height); p.b.value = dn[i].texture; this.blit(this.mUp, up[i]); src = up[i]; }
    const o = this.mOut.uniforms, f = this.fx; o.tC.value = this.tMain.texture; o.tB.value = src.texture; o.px.value.set(1 / this.size[0], 1 / this.size[1]);
    o.uFear.value = f.fear; o.uHurt.value = f.hurt; o.uCold.value = f.cold || 0; o.uSat.value = f.sat; o.uFade.value = f.fade; o.uVig.value = f.vig; o.uSense.value = f.sense; o.uExp.value = f.exp; o.uFlash.value.copy(f.flash);
    if (f.lens) { f.lens.tape.take(o.tC.value, o.tB.value, f, f.lens.busy); f.lens.tape.show(); } else this.blit(this.mOut, null); this.stats = { calls: r.info.render.calls, tris: r.info.render.triangles };
  }
}

// Держит частоту кадров. Плавность важнее чёткости: при просадке разрешение падает сразу,
// а вверх возвращается осторожно и с каждой неудачей реже. Найденный уровень запоминается.
// Если разрешение упало на треть, а кадр не ускорился, дело не в точках: резкость возвращается, а набор становится проще.
const STEPS = [1, 0.88, 0.78, 0.69, 0.61, 0.54, 0.47];
// Во сколько раз дешевле кадр на этом шаге: часть работы от разрешения не зависит
const cost = (i) => 0.3 + 0.7 * STEPS[i] ** 2;
export class Governor {
  constructor(gfx, { drop, rise, step }, saved = 1) { this.g = gfx; this.a = []; this.fps = 0; this.drop = drop; this.rise = rise; this.onStep = step; this.on = true; this.best = 16.7; this.good = 0; this.wait = 8; this.skip = 30; this.tried = false; this.low = 0; this.top = 0; this.ref = null; this.hold = 0; this.set(saved); }
  set(i) { this.i = Math.max(0, Math.min(STEPS.length - 1, i)); this.g.scale = STEPS[this.i]; this.skip = 8; this.a.length = 0; this.onStep?.(this.i); }
  // Шаг разрешения под измеренное время кадра: запас нужен на погоню, частицы и нагрев
  fit(ms, budget = 11) { let i = 0; while (i < STEPS.length - 1 && ms * cost(i) > budget) i++; this.set(i); return ms * cost(i) <= budget * 1.15; }
  tick(ms) {
    if (ms > 250) { this.skip = 12; this.a.length = 0; return; }
    if (this.skip > 0) { this.skip--; return; }
    this.a.push(ms); if (this.a.length < 30) return;
    const s = this.a.slice().sort((x, y) => x - y), mid = s[15], slow = s[25], avg = this.a.reduce((x, y) => x + y, 0) / 30; this.a.length = 0; this.fps = 1000 / avg;
    this.best = Math.min(this.best, Math.max(6.9, s[3])); if (!this.on) return;
    // экран 120 Гц: держим 120, пока не слишком мутно, ниже этого порога довольствуемся ровными 60
    const fast = this.best < 10 && this.i < 4, goal = fast ? 8.34 : 16.7;
    if (this.hold > 0) { this.hold -= avg * 0.03; return; }
    if (mid > goal * 1.08 || slow > goal * 1.7) {
      const r = this.ref, px = STEPS[this.i] ** 2;
      if (r && mid < r.mid * 0.9) this.ref = null;
      else if (r && px < r.px * 0.68) { this.ref = null; this.good = this.top = this.low = 0; if (this.drop?.(r.i) !== true) { this.set(r.i); this.hold = 20; } return; }
      this.ref ||= { mid, px, i: this.i };
      this.good = this.top = 0; if (this.tried) { this.wait = Math.min(240, this.wait * 2.5); this.tried = false; }
      if (this.i < STEPS.length - 1) this.set(this.i + (mid > goal * 1.7 ? 2 : 1)); else if (++this.low > 2) { this.low = 0; this.drop?.(1); }
    } else {
      this.low = 0; this.ref = null; const t = avg * 30 / 1000; this.good += t; if (this.tried && this.good > 3) this.tried = false;
      if (this.good > this.wait && this.i > 0) { this.good = 0; this.tried = true; this.set(this.i - 1); }
      if (this.i === 0 && (this.top += t) > 25) { this.top = 0; this.rise?.(); }     // запас есть давно: пробуем набор богаче
    }
  }
}
export { DOME };
