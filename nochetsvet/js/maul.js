// Что остаётся от тела после укуса. Пять мест: голова, рука с плечом, нога, бок, голова вместе с плечом и рукой.
// Сам укус - несколько шаров, по зубам: внутри них ткань и тело вырезаны в шейдере, а срез вылеплен заранее, с мясом, жиром под кожей и сломанной костью.
// Срез сидит на тех же костях, что и тело, поэтому не отстаёт от него ни в какой позе. Откушенное чудовище мотает в пасти и швыряет (gore.js).
import * as THREE from '../vendor/three.min.js';
import { surf, REDLIT } from './gfx.js';
import { net, n3, cap, smin } from './sculpt.js';
const V = THREE.Vector3, PI = Math.PI, hyp = Math.hypot, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };

export const N = 10;
const arc = (p, r) => p.slice(1).map((q, i) => [p[i], q, r]);
// Левая сторона (x > 0); правая - зеркало. cut - шары x,y,z,радиус; bone - обломки a,b,радиус; gut - мягкое; spot - куда целит пасть; hold - за что откушенное висит в зубах; at - кость, у которой собирается лужа
const TAB = {
  head: {
    spot: [0, 1.62, 0.02], hold: [0, 1.66, 0.02], at: ['chest', 0, 0.2, 0], box: [[-0.22, 1.3, -0.2], [0.22, 1.62, 0.2]],
    cut: [[0, 1.82, 0, 0.3], [0, 1.64, 0.03, 0.2], [0.09, 1.55, 0.05, 0.105], [-0.1, 1.56, 0.02, 0.105], [0.05, 1.5, -0.08, 0.085], [-0.045, 1.505, 0.1, 0.08], [0.015, 1.49, 0.02, 0.06]],
    bone: [[[0, 1.38, -0.045], [0.004, 1.515, -0.038], 0.024], [[0.004, 1.47, -0.07], [0.006, 1.49, -0.105], 0.009], [[0, 1.45, -0.04], [0.03, 1.462, -0.045], 0.012], [[0, 1.45, -0.04], [-0.028, 1.455, -0.045], 0.012]],
    gut: [[[0.004, 1.4, 0.03], [0.008, 1.49, 0.04], 0.017], [[-0.024, 1.4, 0.01], [-0.03, 1.475, 0.02], 0.01], [[0.03, 1.41, 0.0], [0.04, 1.48, 0.012], 0.01]],
  },
  arm: {
    spot: [0.24, 1.4, 0], hold: [0.27, 1.34, 0], at: ['chest', 0.12, 0.05, 0], box: [[-0.02, 1.14, -0.2], [0.3, 1.58, 0.2]],
    cut: [[0.22, 1.42, 0, 0.145], [0.31, 1.3, 0, 0.15], [0.43, 1.1, 0, 0.16], [0.53, 0.93, 0.04, 0.155], [0.57, 0.8, 0.05, 0.125], [0.145, 1.5, 0.05, 0.085], [0.16, 1.32, 0.09, 0.095], [0.16, 1.36, -0.09, 0.095], [0.185, 1.22, 0.02, 0.09], [0.1, 1.42, 0.02, 0.055]],
    bone: [[[0, 1.46, 0.045], [0.135, 1.468, 0.025], 0.0125], [[0.05, 1.39, -0.08], [0.145, 1.43, -0.062], 0.016], ...arc([[0.02, 1.37, 0.1], [0.09, 1.365, 0.085], [0.135, 1.36, 0.045]], 0.009), ...arc([[0.02, 1.315, 0.11], [0.09, 1.31, 0.09], [0.14, 1.305, 0.05]], 0.009), ...arc([[0.05, 1.33, -0.1], [0.12, 1.325, -0.06]], 0.009)],
    gut: [[[0.07, 1.41, 0.02], [0.145, 1.4, 0.035], 0.012], [[0.06, 1.38, -0.01], [0.135, 1.375, -0.002], 0.009]],
  },
  leg: {
    spot: [0.13, 0.8, 0.02], hold: [0.14, 0.76, 0], at: ['hips', 0.12, -0.05, 0], box: [[-0.08, 0.66, -0.22], [0.3, 1.02, 0.22]],
    cut: [[0.175, 0.77, 0, 0.165], [0.19, 0.62, 0, 0.2], [0.195, 0.46, 0, 0.2], [0.17, 0.3, 0, 0.16], [0.15, 0.13, 0.02, 0.15], [0.14, 0.05, 0.13, 0.12], [0.24, 0.9, 0.04, 0.085], [0.12, 0.86, 0.12, 0.08], [0.13, 0.86, -0.12, 0.085], [0.29, 0.7, 0, 0.15]],
    bone: [[[0.05, 0.96, 0], [0.105, 0.9, 0.0], 0.034], [[0.1, 0.92, 0], [0.118, 0.775, 0.004], 0.021], [[0.116, 0.79, 0.006], [0.128, 0.752, 0.016], 0.008]],
    gut: [[[0.06, 0.9, 0.05], [0.075, 0.81, 0.06], 0.011], [[0.15, 0.9, -0.03], [0.165, 0.82, -0.04], 0.012]],
  },
  side: {
    spot: [0.2, 1.14, 0.04], hold: [0.2, 1.14, 0.04], at: ['spine', 0.16, 0, 0], out: 0.2, box: [[-0.04, 0.76, -0.2], [0.38, 1.36, 0.3]],
    cut: [[0.19, 1.13, 0.03, 0.14], [0.16, 1.235, 0.085, 0.1], [0.17, 1.02, 0.01, 0.105], [0.19, 1.26, -0.03, 0.095], [0.11, 1.06, 0.12, 0.09], [0.235, 1.18, 0.02, 0.11], [0.15, 1.13, -0.085, 0.085], [0.1, 1.15, 0.06, 0.075]],
    bone: [...arc([[0.03, 1.285, 0.115], [0.09, 1.275, 0.1], [0.135, 1.262, 0.06]], 0.0095), ...arc([[0.03, 1.232, 0.12], [0.085, 1.222, 0.108], [0.125, 1.208, 0.075]], 0.0095), ...arc([[0.03, 1.18, 0.12], [0.08, 1.168, 0.108]], 0.009), ...arc([[0.03, 1.26, -0.1], [0.1, 1.25, -0.075], [0.15, 1.238, -0.035]], 0.0095), ...arc([[0.03, 1.205, -0.1], [0.1, 1.195, -0.07], [0.145, 1.182, -0.03]], 0.0095), ...arc([[0.03, 1.15, -0.1], [0.095, 1.14, -0.06]], 0.009)],
    gut: [...arc([[0.0, 1.06, 0.05], [0.07, 1.045, 0.08], [0.13, 1.03, 0.1], [0.19, 1.0, 0.14], [0.225, 0.95, 0.17], [0.215, 0.89, 0.19], [0.17, 0.86, 0.205], [0.12, 0.875, 0.2], [0.1, 0.92, 0.175]], 0.023), ...arc([[0.0, 1.1, 0.02], [0.08, 1.09, 0.04], [0.15, 1.07, 0.06], [0.22, 1.04, 0.08], [0.275, 0.99, 0.1], [0.3, 0.92, 0.11], [0.285, 0.85, 0.12], [0.24, 0.815, 0.14]], 0.022), ...arc([[0.03, 1.02, 0.06], [0.1, 0.995, 0.085], [0.16, 0.985, 0.07], [0.2, 1.01, 0.03], [0.17, 1.05, -0.01], [0.11, 1.06, -0.02]], 0.021), ...arc([[0.05, 1.13, 0.05], [0.12, 1.12, 0.09], [0.15, 1.08, 0.12]], 0.018)],
  },
  half: {
    spot: [0.11, 1.52, 0], hold: [0.16, 1.5, 0], at: ['chest', 0.06, 0.05, 0], box: [[-0.2, 1.16, -0.2], [0.3, 1.62, 0.2]],
    cut: [[0, 1.82, 0, 0.3], [0.03, 1.63, 0.02, 0.2], [0.2, 1.46, 0, 0.165], [0.31, 1.3, 0, 0.145], [0.43, 1.1, 0, 0.155], [0.55, 0.88, 0.045, 0.19], [-0.085, 1.55, 0, 0.1], [0.13, 1.36, 0.09, 0.085], [0.15, 1.33, -0.07, 0.085], [0.06, 1.47, 0.03, 0.08]],
    bone: [[[0, 1.32, -0.05], [0.0, 1.475, -0.045], 0.024], [[-0.13, 1.45, 0.05], [0.005, 1.44, 0.075], 0.0125], ...arc([[-0.02, 1.36, 0.11], [0.05, 1.35, 0.105], [0.09, 1.335, 0.07]], 0.0095), ...arc([[-0.02, 1.305, 0.115], [0.06, 1.295, 0.105], [0.115, 1.28, 0.065]], 0.0095), ...arc([[0.02, 1.34, -0.1], [0.09, 1.325, -0.075], [0.12, 1.31, -0.03]], 0.0095), [[-0.02, 1.43, -0.05], [0.035, 1.44, -0.06], 0.012]],
    gut: [[[-0.012, 1.36, 0.02], [-0.004, 1.455, 0.03], 0.016], [[-0.045, 1.38, 0.0], [-0.05, 1.46, 0.01], 0.01], ...arc([[0.02, 1.31, 0.02], [0.07, 1.33, 0.03], [0.09, 1.3, 0.0]], 0.026)],
  },
};
export const spot = (m, out) => out.set(TAB[m.k].spot[0] * m.side, TAB[m.k].spot[1], TAB[m.k].spot[2]);
const bite = (k, x, y, z) => { let d = 9; for (const c of TAB[k].cut) d = Math.min(d, hyp(x - c[0], y - c[1], z - c[2]) - c[3]); return d; };

// ---- шейдер одежды: вырезать укус, оставить по краю лохмотья и напитать ткань кровью
export const cutter = () => ({ uMw: { value: Array.from({ length: N }, () => new THREE.Vector4(0, 0, 0, -9)) }, uMn: { value: 0 } });
export function aim(u, m) { u.uMn.value = m ? 1 + m.seed : 0; const C = m ? TAB[m.k].cut : []; u.uMw.value.forEach((v, i) => { const c = C[i]; if (c) v.set(c[0] * m.side, c[1], c[2], c[3]); else v.set(0, 0, 0, -9); }); }
const MVN = `float mvh(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float mvn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(mvh(i),mvh(i+vec3(1,0,0)),f.x),mix(mvh(i+vec3(0,1,0)),mvh(i+vec3(1,1,0)),f.x),f.y),mix(mix(mvh(i+vec3(0,0,1)),mvh(i+vec3(1,0,1)),f.x),mix(mvh(i+vec3(0,1,1)),mvh(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
export const HEAD = `uniform vec4 uMw[${N}]; uniform float uMn; ${MVN}
  float mvd(vec3 p){ float d=9.; for(int i=0;i<${N};i++) d=min(d,length(p-uMw[i].xyz)-uMw[i].w); return d; }
  float mvS=0.;
`;
export const COLOR = `if(uMn>0.){ float mD=mvd(vBP); if(mD<.8){ float r1=mvn(vBP*34.+uMn*9.),r2=mvn(vBP*110.),r3=mvn(vBP*9.+uMn*5.); if(mD+(r1*.75+r2*.25)*.026-.004<0.) discard;
    float so=smoothstep(.30,.12,mD+(r3-.5)*.26+(r1-.5)*.06),rn=smoothstep(.72,.3,mD+(r3-.5)*.3)*smoothstep(.5,.6,mvn(vec3(vBP.x*38.,vBP.y*3.,vBP.z*38.)+uMn)); mvS=max(so,rn*.9);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.03,.025)+vec3(.17,.0026,.003)*(.35+r1*.9)*(.6+.8*r2),mvS); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.006,.006)*(.4+r2),smoothstep(.045,.0,mD)*.9); } }`;
export const EMIT = 'if(mvS>.02){ roughnessFactor=mix(roughnessFactor,.5,mvS*.9); ' + REDLIT + ' }';
// тень без откушенного
export function shade(u) { const m = new THREE.MeshDepthMaterial(); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = 'varying vec3 vBP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBP=position;'); s.fragmentShader = 'varying vec3 vBP;\n' + HEAD + s.fragmentShader.replace('void main() {', 'void main() { if(uMn>0.&&mvd(vBP)<0.) discard;'); }; m.customProgramCacheKey = () => 'maul'; return m; }

// ---- срез. f - поле тела, k - место: поверхность укуса внутри тела плюс кость и мягкое, которые из неё торчат
function wound(f, k, cell) {
  const T = TAB[k], [lo, hi] = T.box, bn = (x, y, z) => { let d = 9; for (const [a, b, r] of T.bone) d = Math.min(d, cap(x, y, z, a, b, r, r * 0.86)); return d + n3(x * 60, y * 60, z * 60) * 0.0022; }, gt = (x, y, z) => { let d = 9; for (const [a, b, r] of T.gut) d = smin(d, cap(x, y, z, a, b, r, r * 0.9), 0.012); return d + Math.sin(x * 190 + y * 120) * 0.0014; };
  const mt = (x, y, z) => -bite(k, x, y, z) - 0.004 - 0.011 * Math.max(0, n3(x * 31, y * 31, z * 31) + 0.25) - 0.0045 * n3(x * 75, y * 40, z * 75), body = (x, y, z) => f(x, y, z) + 0.007, F = (x, y, z) => Math.min(Math.max(body(x, y, z), mt(x, y, z)), Math.max(bn(x, y, z), body(x, y, z) - 0.05), Math.max(gt(x, y, z), body(x, y, z) - (T.out || 0.03)));
  const { P, I } = net(F, lo, hi, cell), n = P.length / 3, on = new Uint8Array(n), Nn = [], C = [], D = [], e = cell * 0.5;
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], b = bn(x, y, z), g = gt(x, y, z), m = mt(x, y, z), q = body(x, y, z), hard = b < 0.0035 && b <= g, soft = !hard && g < 0.0035; on[i] = hard || soft || m > q - 0.002 ? 1 : 0;
    let a = F(x + e, y, z) - F(x - e, y, z), c = F(x, y + e, z) - F(x, y - e, z), d = F(x, y, z + e) - F(x, y, z - e); const l = hyp(a, c, d) || 1; a /= l; c /= l; d /= l; Nn.push(a, c, d);
    let ao = 0; for (const [h, w] of [[0.012, 0.5], [0.03, 0.3], [0.07, 0.2]]) ao += w * cl(F(x + a * h, y + c * h, z + d * h) / h); ao = 0.2 + 0.8 * ao; const v = n3(x * 26, y * 26, z * 26), w = n3(x * 90, y * 24, z * 90), dep = -q; let o;
    if (hard) { const bl = cl(0.35 + v * 0.7 + (bite(k, x, y, z) + 0.02) * 9); o = [0.78 - bl * 0.36, 0.66 - bl * 0.62, 0.5 - bl * 0.47, 0.3]; }
    else if (soft) o = [0.5 + w * 0.1, 0.09 + v * 0.05, 0.085 + v * 0.045, 0.14];
    else if (dep < 0.01) o = [0.3, 0.012, 0.011, 0.25]; else if (dep < 0.021 + v * 0.008) { const u = cl(0.35 + v * 1.4), z = cl(w * 1.5 + 0.35); o = [0.46 + u * 0.22 * z, 0.07 + u * 0.3 * z, 0.04 + u * 0.13 * z, 0.22]; }   // кожа и жир под ней
    else { const u = cl(0.5 + w * 0.9), q2 = cl(v * 1.8); o = [(0.26 + 0.3 * u) * (1 - q2 * 0.45), (0.006 + 0.036 * u) * (1 - q2 * 0.7), (0.007 + 0.03 * u) * (1 - q2 * 0.7), 0.18 + q2 * 0.08]; }
    C.push(o[0] * ao, o[1] * ao, o[2] * ao); D.push(o[3], hard ? 1 : 0, soft && q > 0.004 ? 2 : 0);
  }
  const J = []; for (let i = 0; i < I.length; i += 3) if (on[I[i]] && on[I[i + 1]] && on[I[i + 2]]) J.push(I[i], I[i + 1], I[i + 2]);
  const id = new Int32Array(n).fill(-1), O = { p: [], n: [], c: [], d: [] }; let c = 0; for (const i of J) if (id[i] < 0) { id[i] = c++; for (let q = 0; q < 3; q++) { O.p.push(P[i * 3 + q]); O.n.push(Nn[i * 3 + q]); O.c.push(C[i * 3 + q]); O.d.push(D[i * 3 + q]); } } return geo(O, J.map((i) => id[i]));
}
const geo = (O, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(O.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(O.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(O.c, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(O.d, 3)); g.setIndex(I); return g; };
const mirror = (g) => { const o = g.clone(), flip = (k) => { const a = o.attributes[k].array; for (let i = 0; i < a.length; i += 3) a[i] = -a[i]; }; flip('position'); flip('normal'); const I = o.index.array; for (let i = 0; i < I.length; i += 3) { const q = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = q; } return o; };
// откушенный кусок: треугольники тела внутри укуса и тот же срез, вывернутый наружу
function morsel(src, W, k, side) {
  const P = src.attributes.position, Q = src.attributes.normal, K = src.attributes.color, A = src.attributes.aD, I = src.index.array, T = TAB[k], h = T.hold, O = { p: [], n: [], c: [], d: [] }, id = new Map(), J = []; const into = (i) => bite(k, P.getX(i) * side, P.getY(i), P.getZ(i)) + n3(P.getX(i) * 30, P.getY(i) * 30, P.getZ(i) * 30) * 0.008 < 0;
  const put = (i) => { let v = id.get(i); if (v === undefined) { v = O.p.length / 3; id.set(i, v); O.p.push(P.getX(i) - h[0] * side, P.getY(i) - h[1], P.getZ(i) - h[2]); O.n.push(Q.getX(i), Q.getY(i), Q.getZ(i)); O.c.push(K.getX(i), K.getY(i), K.getZ(i)); O.d.push(A.getX(i), A.getY(i), A.getZ(i)); } return v; };
  for (let i = 0; i < I.length; i += 3) if (into(I[i]) && into(I[i + 1]) && into(I[i + 2])) J.push(put(I[i]), put(I[i + 1]), put(I[i + 2]));
  const w = W.attributes, b = O.p.length / 3; for (let i = 0; i < w.position.count; i++) { O.p.push(w.position.getX(i) - h[0] * side, w.position.getY(i) - h[1], w.position.getZ(i) - h[2]); O.n.push(-w.normal.getX(i), -w.normal.getY(i), -w.normal.getZ(i)); O.c.push(w.color.getX(i) * 0.8, w.color.getY(i) * 0.8, w.color.getZ(i) * 0.8); O.d.push(w.aD.getX(i), 0, 1); } const X = W.index.array, Z = w.aD.array; for (let i = 0; i < X.length; i += 3) if (Z[X[i] * 3 + 2] < 1 && Z[X[i + 1] * 3 + 2] < 1 && Z[X[i + 2] * 3 + 2] < 1) J.push(b + X[i], b + X[i + 2], b + X[i + 1]); return geo(O, J);
}
// что вывалилось наружу, держится за таз и поясницу, а не за руку, которая рядом
function loose(g) { const D = g.attributes.aD, P = g.attributes.position, I = g.attributes.skinIndex, S = g.attributes.skinWeight; for (let i = 0; i < D.count; i++) if (D.getZ(i) > 1) { const h = 1 - ss(0.98, 1.1, P.getY(i)); I.setXYZW(i, 0, 1, 0, 0); S.setXYZW(i, h, 1 - h, 0, 0); } }
const kits = {};
// всё, что понадобится за ночь: по два среза на место. Лепится один раз на костюм. nap - дать странице вздохнуть
// far пуст у химзащиты: там кусков пять на каждое место, их собирает bitOf
export async function maulKit(outfit, f, far, skin, nap, cell = 0.0105) {
  if (kits[outfit]) return kits[outfit]; const K = {}; for (const k in TAB) { const L = wound(f, k, cell), R = mirror(L); for (const g of [L, R]) loose(skin(g)); K[k] = { 1: { cut: L, piece: far && morsel(far, L, k, 1) }, '-1': { cut: R, piece: far && morsel(far, R, k, -1) } }; await nap?.(); } return (kits[outfit] = K);
}
export const kitOf = (outfit) => kits[outfit];
// кусок одежды у каждого костюма свой: собирается в миг укуса из треугольников дальней сетки
const bits = {}; export function bitOf(v, m) {
  const K = kits[v.outfit]?.[m.k]?.[m.side]; if (!K || !v.suit) return K?.piece; const key = v.suit + m.k + m.side; if (bits[key]) return bits[key];
  const s = v.lod[1].geometry, n = s.attributes.position.count, g = new THREE.BufferGeometry(), d = new Float32Array(n * 3); for (let i = 0; i < n; i++) d[i * 3] = 0.45; for (const k of ['position', 'normal']) g.setAttribute(k, s.attributes[k]); g.setAttribute('color', new THREE.BufferAttribute(s.userData.color, 3)); g.setAttribute('aD', new THREE.BufferAttribute(d, 3)); g.setIndex(s.index); return (bits[key] = morsel(g, K.cut, m.k, m.side));
}
let FL; export const flesh = () => (FL ||= surf(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, envMapIntensity: 0.55 }), { vhead: 'attribute vec3 aD; varying vec3 vD,vBP;\n', vert: 'vD=aD; vBP=position;', fhead: MVN + '\nvarying vec3 vD,vBP;\n',
  color: 'float fb=mvn(vBP*vec3(210.,60.,210.)),fc=mvn(vBP*70.); diffuseColor.rgb*=mix(.55+.9*fb,.8+.3*fc,vD.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.0015,.002),smoothstep(.6,.85,fc)*.75*(1.-vD.y*.55));', emit: 'roughnessFactor=clamp(vD.x+.12+(fb-.5)*.2,.2,.7); { vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition); vec3 a1=cross(dy,normal),a2=cross(normal,dx); float dt=dot(dx,a1)*faceDirection,h=(fb*.6+fc)*.0016; vec3 g=sign(dt)*(dFdx(h)*a1+dFdy(h)*a2); g*=min(1.,abs(dt)*.7/(length(g)+1e-12)); normal=normalize(abs(dt)*normal-g); }' + REDLIT, rim: 0.05, mute: 1 }));

// ---- откушенный кусок: своя ткань и мясо на срезе
export function prizeMaterial() {
  const u = { value: new THREE.Color() }, m = surf(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, envMapIntensity: 0.5, side: THREE.DoubleSide }), { mute: 1, rim: 0.05, uniforms: { uCoat: u }, vhead: 'attribute vec3 aD; varying vec3 vD,vBP;\n', vert: 'vD=aD; vBP=position;', fhead: MVN + '\nuniform vec3 uCoat; varying vec3 vD,vBP;\n',
    color: 'float ps=0.; { float n1=mvn(vBP*13.),n2=mvn(vBP*44.); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uCoat*1.5,smoothstep(0.,.3,vD.y)*(1.-vD.z)); ps=(1.-vD.z)*smoothstep(.38,.72,n1*.7+n2*.3)*.9; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.4,.05,.04)+vec3(.15,.0025,.003)*(.5+n2),ps); }', emit: 'roughnessFactor=clamp(mix(vD.x,.45,ps)+vD.z*.12,.2,1.);' + REDLIT }); m.userData.coat = u; return m;
}

// Тело узнаёт, чего лишилось: режет одежду, ставит срез, прячет то, чего больше нет
export function strip(v, m) {
  if (v.mk === (m || null)) return; v.mk = m || null; aim(v.cut, m); const K = m && kitOf(v.outfit)?.[m.k]?.[m.side];
  if (!v.stump) return; v.stump.visible = !!K; if (v.back) v.back.visible = !!K; if (K) v.stump.geometry = K.cut; v.lan.userData.gone = !!m && (m.k === 'leg' || m.k === 'side') && m.side > 0;
}
export const lack = (m, i) => !!m && (m.k === 'arm' || m.k === 'half') && m.side === (i ? -1 : 1);   // этой руки больше нет
// где в мире рана: туда натечёт лужа, оттуда бьёт кровь
export function source(v, m, out) { const [n, x, y, z] = TAB[m.k].at; return out.set(x * m.side, y, z).applyMatrix4(v.b[n].matrixWorld); }
void V;
