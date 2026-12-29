// Что остаётся от тела после укуса. Пять мест: голова, рука с плечом, нога, бок, голова вместе с плечом и рукой.
// Сам укус - несколько шаров, по зубам: внутри них ткань и тело вырезаны в шейдере, а срез вылеплен заранее, с мясом, жиром под кожей и сломанной костью.
// Срез сидит на тех же костях, что и тело, поэтому не отстаёт от него ни в какой позе. Откушенное чудовище секунду держит в пасти.
import * as THREE from '../vendor/three.min.js';
import { surf, U } from './gfx.js';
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
    spot: [0.2, 1.14, 0.04], hold: [0.2, 1.14, 0.04], at: ['spine', 0.16, 0, 0], box: [[-0.04, 0.92, -0.2], [0.27, 1.36, 0.24]],
    cut: [[0.19, 1.13, 0.03, 0.14], [0.16, 1.235, 0.085, 0.1], [0.17, 1.02, 0.01, 0.105], [0.19, 1.26, -0.03, 0.095], [0.11, 1.06, 0.12, 0.09], [0.235, 1.18, 0.02, 0.11], [0.15, 1.13, -0.085, 0.085], [0.1, 1.15, 0.06, 0.075]],
    bone: [...arc([[0.03, 1.285, 0.115], [0.09, 1.275, 0.1], [0.135, 1.262, 0.06]], 0.0095), ...arc([[0.03, 1.232, 0.12], [0.085, 1.222, 0.108], [0.125, 1.208, 0.075]], 0.0095), ...arc([[0.03, 1.18, 0.12], [0.08, 1.168, 0.108]], 0.009), ...arc([[0.03, 1.26, -0.1], [0.1, 1.25, -0.075], [0.15, 1.238, -0.035]], 0.0095), ...arc([[0.03, 1.205, -0.1], [0.1, 1.195, -0.07], [0.145, 1.182, -0.03]], 0.0095), ...arc([[0.03, 1.15, -0.1], [0.095, 1.14, -0.06]], 0.009)],
    gut: [...arc([[0.0, 1.06, 0.05], [0.07, 1.045, 0.07], [0.12, 1.02, 0.05], [0.14, 0.985, 0.02]], 0.021), ...arc([[0.0, 1.1, 0.02], [0.075, 1.09, 0.03], [0.1, 1.06, -0.01], [0.09, 1.03, -0.03]], 0.02), ...arc([[0.03, 1.02, 0.06], [0.1, 0.995, 0.085], [0.16, 0.985, 0.07]], 0.018)],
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
export const HEAD = `uniform vec4 uMw[${N}]; uniform float uMn; float mvh(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float mvn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(mvh(i),mvh(i+vec3(1,0,0)),f.x),mix(mvh(i+vec3(0,1,0)),mvh(i+vec3(1,1,0)),f.x),f.y),mix(mix(mvh(i+vec3(0,0,1)),mvh(i+vec3(1,0,1)),f.x),mix(mvh(i+vec3(0,1,1)),mvh(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float mvd(vec3 p){ float d=9.; for(int i=0;i<${N};i++) d=min(d,length(p-uMw[i].xyz)-uMw[i].w); return d; }
  float mvS=0.;
`;
export const COLOR = `if(uMn>0.){ float mD=mvd(vBP); if(mD<.4){ float r1=mvn(vBP*34.+uMn*9.),r2=mvn(vBP*110.),r3=mvn(vBP*9.+uMn*5.); if(mD+(r1*.75+r2*.25)*.026-.004<0.) discard;
    float so=smoothstep(.17,.02,mD+(r3-.5)*.16+(r1-.5)*.05),rn=smoothstep(.34,.1,mD+(r3-.5)*.3)*smoothstep(.62,.7,mvn(vec3(vBP.x*38.,vBP.y*3.,vBP.z*38.)+uMn)); mvS=max(so,rn*.9);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.24,.03,.025)+vec3(.022,.0011,.001)*(.4+r1),mvS); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.0025,.0025)*(.4+r2),smoothstep(.03,.0,mD)*.8); } }`;
export const EMIT = 'if(mvS>.02) roughnessFactor=mix(roughnessFactor,.27,mvS*.85);';
// тень без откушенного
export function shade(u) { const m = new THREE.MeshDepthMaterial(); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = 'varying vec3 vBP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBP=position;'); s.fragmentShader = 'varying vec3 vBP;\n' + HEAD + s.fragmentShader.replace('void main() {', 'void main() { if(uMn>0.&&mvd(vBP)<0.) discard;'); }; m.customProgramCacheKey = () => 'maul'; return m; }

// ---- срез. f - поле тела, k - место: поверхность укуса внутри тела плюс кость и мягкое, которые из неё торчат
function wound(f, k, cell) {
  const T = TAB[k], [lo, hi] = T.box, bn = (x, y, z) => { let d = 9; for (const [a, b, r] of T.bone) d = Math.min(d, cap(x, y, z, a, b, r, r * 0.86)); return d + n3(x * 60, y * 60, z * 60) * 0.0022; }, gt = (x, y, z) => { let d = 9; for (const [a, b, r] of T.gut) d = smin(d, cap(x, y, z, a, b, r, r * 0.9), 0.012); return d + Math.sin(x * 190 + y * 120) * 0.0014; };
  const mt = (x, y, z) => -bite(k, x, y, z) - 0.004 - 0.011 * Math.max(0, n3(x * 31, y * 31, z * 31) + 0.25) - 0.0045 * n3(x * 75, y * 40, z * 75), body = (x, y, z) => f(x, y, z) + 0.007, F = (x, y, z) => Math.min(Math.max(body(x, y, z), mt(x, y, z)), Math.max(bn(x, y, z), body(x, y, z) - 0.05), Math.max(gt(x, y, z), body(x, y, z) - 0.03));
  const { P, I } = net(F, lo, hi, cell), n = P.length / 3, on = new Uint8Array(n), Nn = [], C = [], D = [], e = cell * 0.5;
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], b = bn(x, y, z), g = gt(x, y, z), m = mt(x, y, z), q = body(x, y, z), hard = b < 0.0035 && b <= g, soft = !hard && g < 0.0035; on[i] = hard || soft || m > q - 0.002 ? 1 : 0;
    let a = F(x + e, y, z) - F(x - e, y, z), c = F(x, y + e, z) - F(x, y - e, z), d = F(x, y, z + e) - F(x, y, z - e); const l = hyp(a, c, d) || 1; a /= l; c /= l; d /= l; Nn.push(a, c, d);
    let ao = 0; for (const [h, w] of [[0.012, 0.5], [0.03, 0.3], [0.07, 0.2]]) ao += w * cl(F(x + a * h, y + c * h, z + d * h) / h); ao = 0.2 + 0.8 * ao; const v = n3(x * 26, y * 26, z * 26), w = n3(x * 90, y * 24, z * 90), dep = -q; let o;
    if (hard) { const bl = cl(0.35 + v * 0.7 + (bite(k, x, y, z) + 0.02) * 9); o = [0.3 - bl * 0.22, 0.215 - bl * 0.205, 0.135 - bl * 0.128, 0.42]; }
    else if (soft) o = [0.13 + w * 0.04, 0.019 + v * 0.012, 0.02 + v * 0.012, 0.2];
    else if (dep < 0.01) o = [0.024, 0.0018, 0.0016, 0.4]; else if (dep < 0.019 + v * 0.008) { const u = cl(0.35 + v * 1.4), z = cl(w * 1.5 + 0.35); o = [0.085 + u * 0.1 * z, 0.012 + u * 0.055 * z, 0.007 + u * 0.022 * z, 0.3]; }   // кожа и жир под ней
    else { const u = cl(0.5 + w * 0.9), q2 = cl(v * 1.8); o = [(0.05 + 0.085 * u) * (1 - q2 * 0.75), (0.0022 + 0.007 * u) * (1 - q2 * 0.8), (0.0024 + 0.0065 * u) * (1 - q2 * 0.8), 0.27 + q2 * 0.1]; }
    C.push(o[0] * ao, o[1] * ao, o[2] * ao); D.push(o[3], hard ? 1 : 0, 0);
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
  const w = W.attributes, b = O.p.length / 3; for (let i = 0; i < w.position.count; i++) { O.p.push(w.position.getX(i) - h[0] * side, w.position.getY(i) - h[1], w.position.getZ(i) - h[2]); O.n.push(-w.normal.getX(i), -w.normal.getY(i), -w.normal.getZ(i)); O.c.push(w.color.getX(i) * 0.8, w.color.getY(i) * 0.8, w.color.getZ(i) * 0.8); O.d.push(w.aD.getX(i), 0, 1); } const X = W.index.array; for (let i = 0; i < X.length; i += 3) J.push(b + X[i], b + X[i + 2], b + X[i + 1]); return geo(O, J);
}
const kits = {};
// всё, что понадобится за ночь: по два среза на место. Лепится один раз на костюм. nap - дать странице вздохнуть
export async function maulKit(outfit, f, far, skin, nap, cell = 0.0105) {
  if (kits[outfit]) return kits[outfit]; const K = {}; for (const k in TAB) { const L = wound(f, k, cell), R = mirror(L); skin(L); skin(R); K[k] = { 1: { cut: L, piece: morsel(far, L, k, 1) }, '-1': { cut: R, piece: morsel(far, R, k, -1) } }; await nap?.(); } return (kits[outfit] = K);
}
export const kitOf = (outfit) => kits[outfit];
let FL; export const flesh = () => (FL ||= surf(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, envMapIntensity: 1.15 }), { vhead: 'attribute vec3 aD; varying vec3 vD,vBP;\n', vert: 'vD=aD; vBP=position;', fhead: HEAD.split('\n')[0].replace(/uniform vec4 uMw\[\d+\]; uniform float uMn;/, '') + '\nvarying vec3 vD,vBP;\n',
  color: 'float fb=mvn(vBP*vec3(210.,60.,210.)),fc=mvn(vBP*70.); diffuseColor.rgb*=mix(.55+.9*fb,.8+.3*fc,vD.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.0008,.0008),smoothstep(.62,.85,fc)*.7*(1.-vD.y*.6));', emit: 'roughnessFactor=clamp(vD.x+(fb-.5)*.2,.12,.6); { vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition); vec3 a1=cross(dy,normal),a2=cross(normal,dx); float dt=dot(dx,a1)*faceDirection,h=(fb*.6+fc)*.0016; vec3 g=sign(dt)*(dFdx(h)*a1+dFdy(h)*a2); g*=min(1.,abs(dt)*.7/(length(g)+1e-12)); normal=normalize(abs(dt)*normal-g); }', rim: 0.1 }));

// ---- кусок в пасти
export class Prize {
  constructor(scene) { this.u = { value: new THREE.Color() }; this.mat = surf(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, envMapIntensity: 0.6, side: THREE.DoubleSide }), { uniforms: { uCoat: this.u }, vhead: 'attribute vec3 aD; varying vec3 vD;\n', vert: 'vD=aD;', fhead: 'uniform vec3 uCoat; varying vec3 vD;\n', color: 'diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uCoat*1.5,smoothstep(0.,.3,vD.y)*(1.-vD.z));', emit: 'roughnessFactor=vD.x;' }); this.o = new THREE.Mesh(new THREE.BufferGeometry(), this.mat); this.o.castShadow = true; this.o.frustumCulled = false; this.o.visible = false; this.g = new THREE.Group(); this.g.add(this.o); scene.add(this.g); this.t = 9; }
  take(v, m, mon) { const K = kitOf(v.outfit)?.[m.k]?.[m.side]; if (!K) return; this.o.geometry = K.piece; this.u.value.copy(v.coat); this.m = m; this.mon = mon; this.t = 0; this.fr = v.yaw; }
  // держит, встряхивает, запрокидывает голову и глотает
  update(dt, far) {
    if (this.t > 1.5) { this.o.visible = false; return; } this.t += dt; const t = this.t, M = this.mon, y = M.yaw ?? M.root.rotation.y, sh = ss(0, 0.12, t) * (1 - ss(0.75, 1, t)), k = 1 - ss(1.12, 1.45, t), hang = ss(0, 0.35, t), big = this.m.k === 'side' || this.m.k === 'head'; this.o.visible = !far && M.root.visible; this.g.position.copy(M.maw); this.g.position.y += 0.1 * ss(0.9, 1.2, t) - (big ? 0.02 : 0.06);
    this.g.rotation.set(0, y + PI * 0.5 * (big ? 0 : 1) + Math.sin(t * 26) * 0.5 * sh, 0); this.o.rotation.set(Math.sin(t * 21) * 0.35 * sh, 0, (this.m.k === 'head' ? 0.5 : 0) * this.m.side + Math.sin(t * 24 + 1) * 0.5 * sh * hang); this.o.scale.setScalar(Math.max(0.001, k));
  }
}

// ---- лужи под телами. Растут, пока сердце ещё гонит кровь, и темнеют с краёв
export class Pools {
  constructor(scene) {
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), n = (this.n = 12); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', this.a);
    this.mesh = new THREE.InstancedMesh(g, surf(new THREE.MeshStandardMaterial({ color: 0x1c0202, roughness: 0.1, envMapIntensity: 1.5, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), { vhead: 'attribute vec2 aP; varying vec2 vC; varying vec2 vP;\n', vert: 'vC=position.xz; vP=aP;', fhead: HEAD.split('\n')[0].replace(/uniform vec4 uMw\[\d+\]; uniform float uMn;/, '') + '\nvarying vec2 vC,vP;\n',
      color: '{ float an=atan(vC.y,vC.x),s=vP.y*17.; float w=mvn(vec3(vC*2.2+s,s))*.78+mvn(vec3(vC*6.+s,s+4.))*.3+mvn(vec3(vC*17.,s))*.07; float d=length(vC)/(vP.x+.001)-.24-w; float al=smoothstep(.015,-.02,d); if(al<.01) discard; float th=smoothstep(0.,-.22,d); diffuseColor.rgb=mix(vec3(.034,.0016,.0014),vec3(.01,.0005,.0005),th)*(1.-.45*smoothstep(-.05,0.,d)); diffuseColor.a=al*mix(.93,1.,th); }', emit: 'roughnessFactor=.12;' }), n);
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; this.mesh.receiveShadow = true; scene.add(this.mesh); this.L = []; this.m4 = new THREE.Matrix4();
  }
  clear() { this.L = []; this.mesh.count = 0; }
  has(id) { return this.L.some((o) => o.id === id); }
  add(id, x, y, z, r, seed) { if (this.L.length >= this.n || this.L.some((o) => o.id === id)) return; this.L.push({ id, x, y, z, r, seed, t: 0 }); }
  update(dt) { const L = this.L; this.mesh.count = L.length; if (!L.length) return; L.forEach((o, i) => { if (o.t < 14 || !o.set) { o.t += dt; this.m4.makeScale(o.r, 1, o.r).setPosition(o.x, o.y + 0.012, o.z); this.mesh.setMatrixAt(i, this.m4); this.a.setXY(i, 0.12 + 0.62 * (1 - Math.exp(-o.t / 3.4)), o.seed); this.up = o.set = true; } }); if (this.up) { this.mesh.instanceMatrix.needsUpdate = this.a.needsUpdate = true; this.up = false; } }
}

// Тело узнаёт, чего лишилось: режет одежду, ставит срез, прячет то, чего больше нет
export function strip(v, m) {
  if (v.mk === (m || null)) return; v.mk = m || null; aim(v.cut, m); const K = m && kitOf(v.outfit)?.[m.k]?.[m.side];
  if (!v.stump) return; v.stump.visible = !!K; if (K) v.stump.geometry = K.cut; v.lan.userData.gone = !!m && (m.k === 'leg' || m.k === 'side') && m.side > 0;
}
export const lack = (m, i) => !!m && (m.k === 'arm' || m.k === 'half') && m.side === (i ? -1 : 1);   // этой руки больше нет
// где в мире рана: туда натечёт лужа, оттуда бьёт кровь
export function source(v, m, out) { const [n, x, y, z] = TAB[m.k].at; return out.set(x * m.side, y, z).applyMatrix4(v.b[n].matrixWorld); }
void U; void V;
