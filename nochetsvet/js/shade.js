// Ночецвет: тень, которая встаёт из собственной лужи. Ног нет, вместо головы бутон.
// Все щупальца - одна сетка: точки кривых живут в текстуре, изгиб считает видеокарта.
import * as THREE from '../vendor/three.min.js';
import { surf, U } from './gfx.js';
import { LEAF, leafUV } from './textures.js';
import { smin, cap, ell, n3, sculpt, easyGrid, lods, keep } from './sculpt.js';
import { life, floor } from './beasts.js';
import { spotOf } from './hold.js';
import { Crawl, cl, mix, ss } from './motion.js';

const V = THREE.Vector3, PI = Math.PI, hyp = Math.hypot;
const SKIRT = 13, ARMS = 2, FING = 8, HAIR = 9, NT = SKIRT + ARMS + FING + HAIR, NP = 5;

const CURVE = /* glsl */`
uniform sampler2D uPts; attribute vec3 aT; varying float vT; varying float vK;
vec4 cp(float r,int i){ return texelFetch(uPts,ivec2(clamp(i,0,${NP - 1}),int(r)),0); }
vec4 crv(float r,float t){ float s=t*${(NP - 1).toFixed(1)}; int i=int(min(floor(s),${(NP - 2).toFixed(1)})); float f=s-float(i); vec4 a=cp(r,i-1),b=cp(r,i),c=cp(r,i+1),d=cp(r,i+2);
  return .5*((2.*b)+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f); }
void tube(out vec3 P,out vec3 N){ float r=aT.x,t=aT.y,a=aT.z; vec4 c=crv(r,t); vec3 d=normalize(crv(r,min(1.,t+.02)).xyz-crv(r,max(0.,t-.02)).xyz+vec3(1e-5)); vec3 s=normalize(cross(d,abs(d.y)>.93?vec3(1.,0.,0.):vec3(0.,1.,0.))),q=cross(s,d);
  float b=1.+.16*sin(t*34.+r*3.)+.13*sin(a*3.+t*17.+r); N=s*cos(a)+q*sin(a); P=c.xyz+N*max(c.w,.001)*b; }
`;

function body() {
  // грудная клетка, сплетённая из корней: сгорбленная, с провалом внутри
  const f = (x, y, z) => {
    const hunch = z + 0.0;
    let d = smin(ell(x, y, hunch, [0, 1.95, -0.04], [0.34, 0.46, 0.25]), ell(x, y, hunch, [0, 1.42, -0.05], [0.17, 0.42, 0.14]), 0.22);
    d = smin(d, cap(Math.abs(x), y, z, [0.1, 2.22, -0.05], [0.44, 2.2, 0], 0.13, 0.1), 0.14);
    d = smin(d, cap(x, y, z, [0, 2.24, -0.02], [0, 2.52, 0.2], 0.12, 0.08), 0.12);
    d = smin(d, ell(x, y, z, [0, 0.98, -0.02], [0.23, 0.3, 0.2]), 0.2);
    d = Math.max(d, -ell(x, y, z, [0, 1.86, 0.25], [0.17, 0.3, 0.2]));                 // раскрытая грудь
    const a = Math.atan2(z, x), tw = Math.sin(a * 7 + y * 6 + n3(x * 4, y * 2, z * 4) * 3) * 0.024 + Math.sin(a * 13 - y * 9) * 0.011;
    for (let i = 0; i < 5; i++) { const y0 = 1.68 + i * 0.105, r = Math.hypot(x / 0.29, (z - 0.02) / 0.27) - 1; d = smin(d, Math.hypot(r * 0.27, y - y0 + Math.abs(x) * 0.42 - 0.07) - 0.021, 0.025); }   // рёбра-корни
    for (let i = 0; i < 7; i++) d = smin(d, ell(x, y, z, [0, 1.2 + i * 0.17, -0.2 - Math.sin(i / 6 * PI) * 0.09], [0.035, 0.05, 0.075]), 0.05);  // хребет
    return d + tw + n3(x * 13, y * 9, z * 13) * 0.012;
  };
  const paint = (x, y, z) => { const v = 1 - Math.abs(n3(x * 5, y * 4 + 7, z * 5)), h = Math.max(0, 1 - hyp((x) / 0.2, (y - 1.86) / 0.3, (z - 0.12) / 0.2)); return [1, 1, 1, 0.35, Math.max(0, v - 0.955) * 12 + h * 1.4, 0]; };
  return sculpt(f, [-0.64, 0.62, -0.44], [0.64, 2.68, 0.42], 0.024, paint);
}

export class ShadeView {
  constructor(scene, tex, atlas, lite) {
    this.root = new THREE.Group(); scene.add(this.root);
    this.heat = { value: 0 }; this.gone = { value: 0 }; this.open = { value: 0 }; this.pulse = { value: 0 };
    const smoke = `uniform float uHeat,uGone,uPulse; float sh(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float sn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(sh(i),sh(i+vec3(1,0,0)),f.x),mix(sh(i+vec3(0,1,0)),sh(i+vec3(1,1,0)),f.x),f.y),mix(mix(sh(i+vec3(0,0,1)),sh(i+vec3(1,0,1)),f.x),mix(sh(i+vec3(0,1,1)),sh(i+vec3(1,1,1)),f.x),f.y),f.z); }\n`;
    // края тела истлевают в дым: чем острее угол взгляда, тем больше дыр
    const edge = 'float ed=1.-abs(dot(normalize(vViewPosition),normalize(vNormal))); float ns=sn(vWP*7.-vec3(0.,uTime*1.4,0.))*.65+sn(vWP*21.-vec3(0.,uTime*2.6,0.))*.35; if(ns<smoothstep(.55,1.,ed)*.62+uGone) discard;';
    const uni = { uHeat: this.heat, uGone: this.gone, uPulse: this.pulse };
    const base = { color: 0x08080a, roughness: 0.27, metalness: 0, normalMap: tex.bark.normalMap, normalScale: new THREE.Vector2(1.5, 1.5), envMapIntensity: 1.5 };
    const matB = surf(new THREE.MeshStandardMaterial({ ...base }), { uniforms: uni, vhead: 'attribute vec3 aD; varying vec3 vD;\n', vert: 'vD=aD; transformed+=normal*sin(position.y*9.+uTimeV*2.3)*.008;', fhead: smoke + 'varying vec3 vD;\n', color: edge, emit: 'totalEmissiveRadiance+=vec3(1.,.015,.03)*vD.y*(.03+uHeat*.7)*(.55+.45*uPulse);', rim: 0.35 });
    const h0 = matB.onBeforeCompile; matB.onBeforeCompile = (s) => { h0(s); s.uniforms.uTimeV = U.uTime; s.vertexShader = 'uniform float uTimeV;\n' + s.vertexShader; };
    this.body = new THREE.Mesh(body(), matB); this.body.castShadow = true; this.body.frustumCulled = false; this.root.add(this.body);

    // щупальца
    this.data = new Float32Array(NT * NP * 4); this.pts = new THREE.DataTexture(this.data, NP, NT, THREE.RGBAFormat, THREE.FloatType); this.pts.minFilter = this.pts.magFilter = THREE.NearestFilter;
    const g = keep(() => { const P = [], UV = [], I = [], T = [], GR = []; for (let r = 0; r < NT; r++) { const seg = r < SKIRT ? 20 : r < SKIRT + ARMS ? 26 : 12, rad = r < SKIRT + ARMS ? 9 : 6; const b = T.length / 3; GR.push([b, seg, rad]); for (let i = 0; i <= seg; i++) for (let j = 0; j <= rad; j++) { T.push(r, i / seg, j / rad * PI * 2); P.push(0, 0, 0); UV.push(j / rad * 2, i / seg * 3 + r * 0.37); if (i < seg && j < rad) { const q = b + i * (rad + 1) + j; I.push(q, q + rad + 1, q + 1, q + 1, q + rad + 1, q + rad + 2); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 3)); g.setIndex(I); return easyGrid(g, GR); });
    const matT = surf(new THREE.MeshStandardMaterial({ ...base }), { uniforms: { ...uni, uPts: { value: this.pts } }, vhead: CURVE, vnorm: 'vec3 tP,tN; tube(tP,tN); objectNormal=tN; vT=aT.y; vK=aT.x;', vert: 'transformed=tP;', fhead: smoke + 'varying float vT; varying float vK;\n', color: edge, emit: 'totalEmissiveRadiance+=vec3(1.,.015,.03)*smoothstep(.93,1.,sn(vWP*5.+vK))*(uHeat*.35+.01);', rim: 0.35 });
    this.limbs = new THREE.Mesh(g, matT); this.limbs.frustumCulled = false; this.limbs.castShadow = true;
    const dm = new THREE.MeshDepthMaterial(); dm.onBeforeCompile = (s) => { s.uniforms.uPts = { value: this.pts }; s.vertexShader = CURVE + s.vertexShader.replace('#include <begin_vertex>', 'vec3 tP,tN; tube(tP,tN); vec3 transformed=tP;'); }; this.limbs.customDepthMaterial = dm; scene.add(this.limbs);

    // бутон ночного цереуса: узкие мясистые лепестки в два слоя, по краям шипы. Форму гнёт видеокарта по осевой линии слоя
    this.head = new THREE.Group(); this.root.add(this.head);
    const NL = 13, SP = [{ n: 11, off: 0, L: 0.86, w: 0.098 }, { n: 8, off: 0.5, L: 0.5, w: 0.07 }]; this.NL = NL; this.SP = SP; this.line = { value: Array.from({ length: NL * 2 }, () => new V()) };
    const pg = keep(() => { const pp = [], pu = [], pa = [], po = [], pi = [], SH = [], TH = []; SP.forEach((c, l) => { for (let k = 0; k < c.n; k++) { const an = (k + c.off) / c.n * PI * 2 + n3(k * 3.3, l, 2) * 0.17, wk = 1 + n3(k * 5.1, l, 7) * 0.2, W = (v, s) => s * c.w * wk * (Math.sin(Math.min(1, 0.13 + v * 0.87) * PI) ** 0.72 * (1 - 0.25 * v) + 0.004) * (1 + (Math.abs(s) > 0.9 ? 0.1 * n3(v * 21, k * 3 + s, l) : 0)), nv = 24, nu = 6;
      for (const side of [1, -1]) { const b = pa.length / 4; SH.push([b, side]); for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) { const v = i / nv, s = j / nu * 2 - 1; pp.push(0, 0, 0); pa.push(an, v, W(v, s), side * (l + 1)); po.push(s, k * 1.7 + l * 9, 0, 0); pu.push(s * 0.5 + k * 0.31, v * 1.6 + l * 0.4); if (i < nv && j < nu) { const q = b + i * (nu + 1) + j; if (side > 0) pi.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); else pi.push(q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2); } } }
      for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, v = 0.24 + (i >> 1) / 7 * 0.66, len = (0.03 + 0.035 * Math.abs(n3(i * 7.1, k, l))) * (l ? 0.75 : 1), b = pa.length / 4; for (let q = 0; q < 5; q++) { const g = q * PI * 0.4, r = 0.007; pp.push(0, 0, 0); pa.push(an, v + Math.cos(g) * r / c.L, W(v, s * 0.84) + Math.sin(g) * r, -(l + 1)); po.push(s, 0, 0.001, 0); pu.push(0, 0); } pp.push(0, 0, 0); pa.push(an, v, W(v, s * 0.8), -(l + 1)); po.push(s, 0, len, 1); pu.push(0, 0); TH.push(b); for (let q = 0; q < 5; q++) pi.push(b + q, b + (q + 1) % 5, b + 5); } } });
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); pg.setAttribute('normal', new THREE.Float32BufferAttribute(pp, 3)); pg.setAttribute('uv', new THREE.Float32BufferAttribute(pu, 2)); pg.setAttribute('aP', new THREE.Float32BufferAttribute(pa, 4)); pg.setAttribute('aO', new THREE.Float32BufferAttribute(po, 4)); pg.setIndex(pi);
      return lods(pg, (n) => { if (n < 2) return pi; const di = n, dj = n - 1, I = []; for (const [b, side] of SH) for (let i = 0; i < 24; i += di) for (let j = 0; j < 6; j += dj) { const at = (p, q) => b + (i + p * di) * 7 + j + q * dj, a = at(0, 0), c = at(0, 1), d = at(1, 0), e = at(1, 1); if (side > 0) I.push(a, c, d, c, e, d); else I.push(a, d, c, c, d, e); } TH.forEach((b, i) => { if (n < 3 || i % 2) for (let q = 0; q < 5; q++) I.push(b + q, b + (q + 1) % 5, b + 5); }); return I; }); });
    const PET = `uniform vec3 uL[${NL * 2}]; uniform float uOpen,uTimeP; attribute vec4 aP; attribute vec4 aO; varying vec4 vV;
      vec3 pt(float v,float w,float sd,float h){ int l=abs(sd)>1.5?${NL}:0; float q=clamp(v,0.,1.)*${NL - 1}.; int i=int(min(floor(q),${NL - 2}.)); vec3 c=mix(uL[l+i],uL[l+i+1],q-float(i)); c.z+=sin(uTimeP*2.3+aP.x*3.+v*3.)*.05*v+sin(aP.x*5.3+1.)*.16*v*smoothstep(.12,.6,uOpen); float th=c.z;
        float Rc=mix(max(c.x,.035)*1.15,.3+.25*v,smoothstep(.12,.9,uOpen)); float f=clamp(w/Rc,-1.7,1.7); vec2 n=vec2(cos(th),-sin(th)); float wv=abs(w)*9.; float vein=abs(sin(wv*2.2+v*17.))*(1.-v)*.007+abs(sin(w*46.+v*7.+aO.y))*.004; float t=.02*(1.-v*.8)*(1.-aO.x*aO.x)+.002; float off=sd>0.?t+vein*1.3:-t*.7-vein+.012*exp(-w*w*2600.)*(1.-v); off-=h; off+=.018*sin(v*15.+aO.y)*aO.x*aO.x*(.3+uOpen);
        vec2 rz=c.xy+n*(off+Rc*(cos(f)-1.)); float tw=sin(f)*Rc; float ca=cos(aP.x),sa=sin(aP.x); return vec3(ca*rz.x-sa*tw,sa*rz.x+ca*tw,rz.y); }`;
    const matP = surf(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, normalMap: tex.bark.normalMap, normalScale: new THREE.Vector2(0.9, 0.9), envMapIntensity: 1.3 }), { uniforms: { ...uni, uL: this.line, uOpen: this.open, uTimeP: U.uTime }, vhead: PET, vnorm: 'float tz=aO.z*mix(.12,1.,smoothstep(.08,.45,uOpen)); vec3 pA=pt(aP.y,aP.z,aP.w,tz),pB=pt(aP.y+.02,aP.z,aP.w,tz),pC=pt(aP.y,aP.z+.006,aP.w,tz); objectNormal=normalize(cross(pB-pA,pC-pA)*-sign(aP.w)+vec3(1e-6)); if(aO.z>0.) objectNormal=normalize(pt(aP.y,aP.z,aP.w,.05)-pt(aP.y,aP.z,aP.w,0.)+(pC-pA)*aO.x*60.); vV=vec4(aP.y,aO.x,aP.w,aO.z>0.?1.+aO.w:0.);', vert: 'transformed=pA;', fhead: smoke + 'varying vec4 vV;\n',
      color: 'float ins=step(vV.z,0.),tooth=step(.5,vV.w); if(tooth<.5&&sn(vWP*9.-vec3(0.,uTime,0.))<uGone) discard; float vr=sn(vec3(vV.y*7.,vV.x*5.,vV.z)); float vl=smoothstep(.12,.0,abs(fract(vV.y*3.5+vV.x*2.4*sign(vV.y)+vr*.35)-.5)); vec3 meat=mix(vec3(.16,.008,.012),vec3(.022,.003,.006),smoothstep(.1,.95,vV.x+abs(vV.y)*.35)); meat=mix(meat,vec3(.035,.0,.008),vl*.8)*(.5+.9*vr); vec3 rind=vec3(.011,.010,.012)+vec3(.02,.002,.004)*vr; diffuseColor.rgb=mix(rind,meat,ins); if(tooth>.5) diffuseColor.rgb=mix(vec3(.02,.004,.006),vec3(.15,.12,.085),pow(vV.w-1.,2.));',
      emit: 'roughnessFactor=mix(mix(.52,.16+.2*vr,ins),.3,tooth); totalEmissiveRadiance+=vec3(.55,.006,.012)*ins*(1.-tooth)*pow(max(0.,1.-vV.x*1.25),2.2)*(1.-vl*.7)*(.004+uHeat*.1)*(.6+.4*uPulse);', rim: 0.28 });
    this.petals = new THREE.Mesh(pg, matP); this.petals.frustumCulled = false; this.head.add(this.petals);
    const cx = sculpt((x, y, z) => { const a = Math.atan2(y, x); return smin(ell(x, y, z, [0, 0, -0.07], [0.15, 0.15, 0.17]), cap(x, y, z, [0, -0.02, -0.12], [0, -0.26, -0.3], 0.1, 0.13), 0.12) + Math.sin(a * 6 + z * 14) * 0.012 + n3(x * 16, y * 16, z * 16) * 0.014; }, [-0.3, -0.5, -0.5], [0.3, 0.26, 0.2], 0.02, () => [1, 1, 1, 0.4, 0, 0]);
    const cm = new THREE.Mesh(cx, surf(new THREE.MeshStandardMaterial({ ...base }), { rim: 0.35 })); cm.castShadow = true; this.head.add(cm);
    // глотка: кольца шипов
    const th = new THREE.InstancedMesh(new THREE.ConeGeometry(0.016, 0.15, 5).translate(0, 0.075, 0), new THREE.MeshStandardMaterial({ color: 0x4a3a30, roughness: 0.35 }), 44), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); for (let i = 0; i < 44; i++) { const ring = i < 20 ? 0 : i < 34 ? 1 : 2, n = [20, 14, 10][ring], a = i / n * PI * 2 + ring * 0.3, r = [0.13, 0.095, 0.06][ring]; const dir = new V(-Math.cos(a) * 0.55, -Math.sin(a) * 0.55, 0.85).normalize(); q.setFromUnitVectors(new V(0, 1, 0), dir); m.compose(new V(Math.cos(a) * r, Math.sin(a) * r, 0.13 - ring * 0.055), q, new V(1, 1.15 - ring * 0.2, 1)); th.setMatrixAt(i, m); } this.thorns = th; this.head.add(th); void e;
    this.core = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: 0x000000 })); this.core.position.z = -0.01; this.head.add(this.core);

    // лужа тени на полу
    this.pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { uTime: U.uTime, uHeat: this.heat, uGone: this.gone, uR: { value: 1 } }, vertexShader: 'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: smoke.replace('uniform float uHeat,uGone,uPulse;', 'uniform float uHeat,uGone,uTime,uR; varying vec2 p;') + 'void main(){ float r=length(p),a=atan(p.y,p.x); float n=sn(vec3(cos(a)*2.4,sin(a)*2.4,uTime*.35))*1.5+sn(vec3(cos(a)*7.,sin(a)*7.,uTime*.6-r*.7))*1.1; float e=(1.25+n)*uR; float k=smoothstep(e,e*.32,r); k*=.75+.35*sn(vec3(p*3.,uTime*.5)); gl_FragColor=vec4(vec3(.05,0.,.004)*uHeat*smoothstep(.35,.6,k)*(1.-k),clamp(k*.97,0.,1.)*(1.-uGone)); }' }));
    this.pool.renderOrder = 1; scene.add(this.pool);

    // чёрный дым, отстающий от тела
    const NS = this.ns = lite ? 12 : 34, sg = new THREE.InstancedBufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); sg.setIndex([0, 1, 2, 0, 2, 3]); this.sp = new THREE.InstancedBufferAttribute(new Float32Array(NS * 4), 4).setUsage(THREE.DynamicDrawUsage); this.sa = new THREE.InstancedBufferAttribute(new Float32Array(NS * 2), 2).setUsage(THREE.DynamicDrawUsage); sg.setAttribute('aS', this.sp); sg.setAttribute('aA', this.sa); sg.instanceCount = NS;
    this.smoke = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uHeat: this.heat }, vertexShader: 'attribute vec4 aS; attribute vec2 aA; varying vec2 u; varying vec2 k; void main(){ u=position.xy; k=aA; float s=sin(aA.y),c=cos(aA.y); vec4 v=viewMatrix*vec4(aS.xyz,1.); v.xy+=mat2(c,s,-s,c)*position.xy*aS.w; gl_Position=projectionMatrix*v; }', fragmentShader: smoke.replace('uniform float uHeat,uGone,uPulse;', 'uniform float uHeat,uTime; varying vec2 u; varying vec2 k;') + 'void main(){ float r=length(u); float n=sn(vec3(u*1.7+k.y*9.,uTime*.4+k.y))*.65+sn(vec3(u*4.3-k.y*5.,uTime*.7))*.35; float a=smoothstep(1.,.15,r+(.5-n)*.9)*k.x; gl_FragColor=vec4(vec3(.012,.012,.016),a*.62); }' }));
    this.smoke.frustumCulled = false; this.smoke.renderOrder = 6; scene.add(this.smoke); this.puff = Array.from({ length: NS }, (_, i) => ({ t: i / NS, x: 0, y: -50, z: 0, vx: 0, vz: 0, s: 1, r: Math.random() * 6 }));

    this.trail = Array.from({ length: 5 }, () => new V()); this.yaw = 0; this.y = 0; this.lean = 0; this.sidev = 0; this.reach = 0; this.wake = 0; this.vel = new V(); this.phase = 0; this.headY = 0; this.stun = 0; 
    this.maw = new V(); this.born(); this.face = [this.head]; this.foot = new Crawl(SKIRT, (i) => i % 3, (i) => Math.sin(i / SKIRT * PI * 2 + 0.2)); this.hand = new Crawl(2, (i) => i, (i) => (i ? -1 : 1));
  }
  show(v) { for (const o of [this.root, this.limbs, this.pool]) o.visible = v; this.smoke.visible = v && !this.own; }
  glow() { return this.open.value * (0.3 + this.heat.value * 0.7) * (0.7 + 0.3 * this.pulse.value); }
  pt(r, i, x, y, z, w) { const o = (r * NP + i) * 4, d = this.data; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = w; }
  update(m, a, dt, t, prey) {
    const L = (p, q) => p + (q - p) * a, k = (s) => 1 - Math.exp(-dt * s), x = L(m.px, m.x), z = L(m.pz, m.z), y = L(m.py, m.y); this.y += (y - this.y) * k(16);
    let dy = m.yaw - m.pyaw; if (dy > PI) dy -= 2 * PI; if (dy < -PI) dy += 2 * PI; const yaw = m.pyaw + dy * a; this.yaw = yaw;
    this.vel.x += (m.vx - this.vel.x) * k(7); this.vel.z += (m.vz - this.vel.z) * k(7); const sp = hyp(this.vel.x, this.vel.z), sy = Math.sin(yaw), cy = Math.cos(yaw), fw = (this.vel.x * sy + this.vel.z * cy) / 9;
    const awake = m.sleep > 0 ? Math.max(0, 1 - m.sleep / 2.4) : 1; this.wake += (awake - this.wake) * k(3); this.stun += ((m.stun > 0 ? 1 : 0) - this.stun) * k(10); const rise = this.wake * (1 - this.stun * 0.42);
    const hunt = m.wind > 0 || m.lunge > 0 ? 1 : m.grab ? (this.hb > 0.86 ? 0.3 : 0.62 + 0.46 * Math.min(1, (this.hb || 0) * 1.6)) : m.eat > 0 ? 0.9 : m.chasing ? 0.72 : m.stoop > 0.3 ? 0.4 : m.sense > 0 ? 0.85 : 0.1; this.open.value += (hunt * this.wake - this.open.value) * k(m.wind > 0 || this.hb > 0.86 ? 20 : 6); this.heat.value += ((m.chasing || m.lunge > 0 || m.grab ? 1 : 0.16) * this.wake - this.heat.value) * k(4); this.pulse.value = 0.5 + 0.5 * Math.sin(t * (4 + this.heat.value * 7)); this.gone.value = Math.max(0, 0.9 * (1 - this.wake)) + this.stun * 0.22;
    const lunge = m.lunge > 0 ? 1 : m.wind > 0 ? -0.75 : 0; this.reach += (lunge - this.reach) * k(lunge > 0 ? 24 : 12); const calm = 1 - ss(0.3, 0.75, this.heat.value); this.weigh(m, dt, yaw, fw, (this.dip || 0) * 0.95 + (m.grab ? (m.grab.k === 'drag' ? 0.34 : -0.1) + (this.hb || 0) * 0.3 : 0) + (m.eat > 0 ? 0.7 : 0) + (m.act > 0 ? 0.3 : 0) + 0.2 * calm * Math.min(1, sp / 2));
    const bob = Math.sin(t * 1.7) * 0.03 + this.foot.drop.x * 2.2 + this.hand.drop.x * 0.8, H = 0.12 + rise * 0.88; this.phase += dt * (0.8 + sp * 0.85);
    this.root.position.set(x, this.y + bob - (1 - rise) * 1.5, z); this.root.rotation.set(0, yaw, 0); this.body.rotation.set(this.own ? this.lean * 0.4 : this.lean, this.twist + Math.sin(t * 0.9) * 0.05, this.bank + this.foot.roll.x * 1.6 + this.hand.roll.x * 0.5 + Math.sin(t * 1.3) * 0.03); const tw = this.stun * Math.sin(t * 42) * 0.12; this.body.rotation.z += tw;
    // осевые линии лепестков: закрытый бутон сходится остриём, раскрытый выгибается наружу
    { const o = Math.max(0, Math.min(1.08, (this.open.value - 0.12) * 1.24)), N = this.NL; this.SP.forEach((c, l) => { const a0 = l ? 0.72 - o * 0.07 : 0.66 + o * 0.27, a1 = l ? -1.5 + o * 1.65 : -1.5 + o * 2.0, a4 = l ? -o * 0.35 : o * 1.15; let r = l ? 0.05 : 0.085, zz = l ? 0.03 : -0.03; for (let i = 0; i < N; i++) { const v = i / (N - 1), th = a0 + a1 * v + a4 * v ** 4; this.line.value[l * N + i].set(r, zz, th); const h = a0 + a1 * (v + 0.04) + a4 * (v + 0.04) ** 4; r = Math.max(0.004, r + Math.sin(h) * c.L / (N - 1)); zz += Math.cos(h) * c.L / (N - 1); } }); }
    // голова смотрит на жертву и подёргивается
    const top = new V(0, 2.56, 0.24).applyEuler(this.body.rotation); this.head.position.copy(top); let hy = 0; if (prey) { hy = Math.atan2(prey.x - x, prey.z - z) - yaw; while (hy > PI) hy -= 2 * PI; while (hy < -PI) hy += 2 * PI; hy = Math.max(-1, Math.min(1, hy)); } const jerk = n3(t * 6, 3, 1) * 0.14 * (0.4 + this.heat.value); this.headY = this.sp1.head.to(hy, dt); this.head.rotation.set(0.12 + jerk - this.lean * 0.3 + (m.eat > 0 ? 0.7 : 0), this.headY + n3(t * 2, 9, 4) * 0.2, n3(t * 4, 1, 7) * 0.25 * this.heat.value + this.stun * 0.5); const hs = 0.9 + this.open.value * 0.35; this.head.scale.setScalar(hs * (0.3 + 0.7 * rise));
    const HG = this.grasp(m, a, dt), hb = this.hb || 0; if (HG && hb > 0) {   // бутон опускается на голову и плечи и смыкается
      const w = ss(0.12, 0.8, hb), f = VA.set(sy, 0, cy); this.root.updateMatrixWorld(true); this.bitAt(HG, 0, 1.6, 0, VB); VC.copy(VB).addScaledVector(f, -0.3 + 0.2 * ss(0.7, 1, hb)); VC.y += 0.24 - 0.12 * ss(0.7, 1, hb); QA.setFromUnitVectors(ZZ, VB.sub(VC).normalize()); QB.copy(this.root.quaternion).invert(); this.root.worldToLocal(VC); this.head.position.lerp(VC, w); this.head.quaternion.slerp(QB.multiply(QA), w); }
    this.core.material.color.setRGB(0.35, 0.004, 0.006).multiplyScalar(this.open.value * (0.35 + 0.65 * this.pulse.value)); this.root.updateMatrixWorld(true); this.maw.set(0, -0.02, 0.3).applyMatrix4(this.head.matrixWorld); const e0 = new V(0, 2.42, 0.4).applyMatrix4(this.body.matrixWorld); this.seen(e0, x, z);
    if (this.own) { this.root.position.x += this.eye.p.x - e0.x; this.root.position.z += this.eye.p.z - e0.z; this.root.updateMatrixWorld(true); this.lamp(); }

    const W = (lx, ly, lz) => { const v = new V(lx, ly, lz).applyMatrix4(this.body.matrixWorld); return v; }, fl = this.y;
    // юбка из корней: кончики волочатся по полу и отстают
    // корни-ноги: каждый врастает в пол, тянет тело и выдёргивается, когда оно ушло вперёд
    const O = this.wo || (this.wo = {}); O.x = x; O.y = fl; O.z = z; O.vx = m.vx; O.vz = m.vz; O.reach = 1.25; O.lift = 0.2 + Math.min(0.24, sp * 0.03); O.slow = 0.42; const ring = (r) => 0.98 + (r % 3) * 0.3;
    this.foot.update(dt, O, (r, v) => { const an = r / SKIRT * PI * 2 + 0.2, q = ring(r) * (1.25 - 0.25 * this.wake); return v.set(x + Math.cos(an) * q, fl, z + Math.sin(an) * q); }, floor);
    for (let r = 0; r < SKIRT; r++) {
      const an = r / SKIRT * PI * 2 + 0.2, F0 = this.foot.f[r], ft = F0.p, sw = F0.t < 1 ? Math.sin(PI * F0.t) : 0, ox = Math.cos(F0.out), oz = Math.sin(F0.out);
      const p0 = W(Math.cos(an - yaw) * 0.1, 1.28, Math.sin(an - yaw) * 0.08), dx = ft.x - p0.x, dz = ft.z - p0.z, far = Math.min(1, hyp(dx, dz) / 1.9), qx = -oz * Math.sin(r * 2.4) * 0.12, qz = ox * Math.sin(r * 2.4) * 0.12, wr = Math.sin(t * 1.5 + r * 1.9) * 0.02;
      this.pt(r, 0, p0.x, p0.y, p0.z, 0.085); this.pt(r, 1, p0.x + dx * 0.36 + ox * 0.05 + qx, L2(p0.y, ft.y, 0.4) - 0.02 + (0.16 - far * 0.12) * H + sw * 0.16, p0.z + dz * 0.36 + oz * 0.05 + qz, 0.08); this.pt(r, 2, p0.x + dx * 0.7 + qx * 1.4 + wr, L2(p0.y, ft.y, 0.84) + sw * 0.1, p0.z + dz * 0.7 + qz * 1.4 + wr, 0.064); this.pt(r, 3, ft.x, ft.y + 0.045, ft.z, 0.04);
      const cu = F0.out + Math.sin(r * 5.1) * 0.8 + sw * Math.sin(r) * 0.5, tl = 0.52 * (1 - sw * 0.35); this.pt(r, 4, ft.x + Math.cos(cu) * tl - m.vx * 0.035 * sw, Math.max(fl + 0.012, ft.y + 0.02 - sw * 0.2), ft.z + Math.sin(cu) * tl - m.vz * 0.035 * sw, 0.004);
    }
    // руки: в покое идёт на костяшках, на охоте поднимает их, в броске выстреливает вперёд
    const rc = Math.max(0, this.reach), wd = Math.max(0, -this.reach), hunting = this.heat.value, f = new V(sy, 0, cy), si = new V(cy, 0, -sy), up = Math.max(rc, wd, 1 - calm, m.eat > 0 || m.act > 0 ? 1 : 0, this.stun);
    O.reach = 1.55; O.lift = 0.34; O.slow = 0.5; this.hand.update(dt, O, (i, v) => v.set(x, fl, z).addScaledVector(si, (i ? -1 : 1) * 0.6).addScaledVector(f, 0.72), floor);
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, sw = Math.sin(this.phase * 1.35 + i * PI) * Math.min(1, sp / 5), sh = W(0.44 * s, 2.18, 0), hd = this.hq || (this.hq = new V()), G = this.hand.f[i]; let el, bend = 0, CL = null;
      if (this.own) { this.paw(i, dt, m, t, OWN, hd); if (CL = HG && this.clasp(i, s, si, f)) hd.lerp(this.ringAt(CL, 0, 0, 0.045, VA), CL.w); el = sh.clone().lerp(hd, 0.52).addScaledVector(this.eye.R, -s * 0.2).addScaledVector(this.eye.U, -0.16); }
      else {
        hd.copy(sh).addScaledVector(si, s * (0.5 - rc * 0.28 + wd * 0.3)).addScaledVector(f, 0.42 + sw * 0.32 + rc * 1.5 - wd * 0.1 + hunting * 0.5); hd.y = sh.y - 0.62 + hunting * 0.42 - rc * 0.42 + wd * 1.1 + sw * 0.1; if (m.act > 0) hd.y = sh.y + Math.sin(t * 13 + i * PI) * 0.42; if (m.eat > 0) { hd.y = this.maw.y - 0.35 + Math.sin(t * 9 + i * 2) * 0.12; hd.addScaledVector(si, -s * 0.2); } if (this.stun > 0.3) { hd.copy(this.maw).addScaledVector(si, s * 0.16); hd.y += 0.05 + Math.sin(t * 31 + i) * 0.03; }
        const kn = 1 - ss(0, 1, up); if (kn > 0) { hd.x = L2(hd.x, G.p.x, kn); hd.z = L2(hd.z, G.p.z, kn); hd.y = L2(hd.y, G.p.y + 0.34, kn); bend = kn; } this.heavy(i, dt, x, fl, z, kn > 0.7 ? 11 : rc > 0.2 ? 8 : 3.4, hd); if (s === this.snS && Math.abs(this.sn) > 0.02) { this.snatch(s, sh, si, f, hd); bend *= 1 - Math.min(1, Math.abs(this.sn) * 2); }
        if (CL = HG && this.clasp(i, s, si, f)) { hd.lerp(this.ringAt(CL, 0, 0, 0.045, VA), CL.w); bend *= 1 - CL.w; }
        el = sh.clone().lerp(hd, 0.5).addScaledVector(si, s * (0.3 + wd * 0.2)).addScaledVector(f, -0.16 - wd * 0.2 + rc * 0.1); el.y += 0.06 + wd * 0.1;
      }
      const mid = el.clone().lerp(hd, 0.5).addScaledVector(si, s * 0.05), A = SKIRT + i; this.pt(A, 0, sh.x, sh.y, sh.z, 0.095); const q = sh.clone().lerp(el, 0.55); this.pt(A, 1, q.x, q.y + 0.04, q.z, 0.062); this.pt(A, 2, el.x, el.y, el.z, 0.064); this.pt(A, 3, mid.x, mid.y, mid.z, 0.046); this.pt(A, 4, hd.x, hd.y, hd.z, 0.05);
      const dir = hd.clone().sub(el).normalize(), Sd = this.own ? this.eye.R : si, Ud = this.own ? this.eye.U : UP, sg = this.own ? -1 : 1; if (this.own) dir.addScaledVector(this.eye.F, 0.55).normalize();
      for (let j = 0; j < 4; j++) { const F = SKIRT + ARMS + i * 4 + j, sp2 = (j - 1.5) * (0.2 + rc * 0.14 + hunting * 0.08 + this.stun * 0.1), grab = m.eat > 0 ? 0.5 + 0.3 * Math.sin(t * 9 + j) : 0, c0 = 0.3 + Math.sin(t * 3 + j * 1.3 + i) * 0.1 + Math.sin(t * 1.1 + j * 0.9) * 0.08 - rc * 0.3 + wd * 0.15 + grab, fd = dir.clone().addScaledVector(Sd, sp2 * 1.3 * sg).normalize(), len = 0.62 - Math.abs(j - 1.5) * 0.09; for (let n = 0; n < 5; n++) { const e = n / 4, dn = Math.sin(e * PI) * 0.09 - c0 * e * e * 0.55 * (1 - bend); let px = hd.x + fd.x * len * e + Ud.x * dn, py = hd.y + fd.y * len * e + Ud.y * dn, pz = hd.z + fd.z * len * e + Ud.z * dn; if (bend > 0) { const gy = G.p.y + 0.03, over = Math.max(0, gy - py) * bend; py = Math.max(py, gy); px += sy * over * 0.9; pz += cy * over * 0.9; } if (CL) { this.ringAt(CL, (j - 1.5) * (CL.two ? 0.06 : 0.032), e * len / (CL.R + 0.03), 0.03 + Math.sin(e * PI) * 0.012, VA); px = L2(px, VA.x, CL.w); py = L2(py, VA.y, CL.w); pz = L2(pz, VA.z, CL.w); } this.pt(F, n, px, py, pz, [0.03, 0.027, 0.024, 0.015, 0.002][n]); } }
    }
    // космы за головой развеваются против движения
    for (let j = 0; j < HAIR; j++) { const r = SKIRT + ARMS + FING + j, an = (j / (HAIR - 1) - 0.5) * 2.5, p = new V(Math.sin(an) * 0.13, 0.05 + Math.cos(an) * 0.1, -0.02).applyMatrix4(this.head.matrixWorld), len = 0.95 + (j % 3) * 0.3; for (let n = 0; n < 5; n++) { const e = n / 4, w = Math.sin(t * 2.3 + j * 1.7 - e * 3) * 0.17 * e; this.pt(r, n, p.x + (-sy * 0.55 + cy * Math.sin(an) * 0.45) * len * e - this.vel.x * 0.055 * e * e + cy * w, p.y + (0.12 * Math.sin(e * PI) - 0.72 * e * e) * len * H + w * 0.4, p.z + (-cy * 0.55 - sy * Math.sin(an) * 0.45) * len * e - this.vel.z * 0.055 * e * e - sy * w, [0.034, 0.028, 0.02, 0.012, 0.001][n]); } }
    this.pts.needsUpdate = true;
    this.pool.position.set(x, this.y + 0.03, z); this.pool.material.uniforms.uR.value = (0.72 + sp * 0.035 + this.heat.value * 0.22 + (1 - this.wake) * 0.5); this.pool.rotation.y = 0;
    this.puff.forEach((p, i) => { p.t += dt * (0.62 + (i % 5) * 0.1); if (p.t >= 1) { p.t -= 1; const h = Math.random(), an = Math.random() * 6.28, r = 0.18 + Math.random() * 0.36; p.x = x + Math.cos(an) * r; p.z = z + Math.sin(an) * r; p.y = this.y + 0.25 + h * 2.35 * rise; p.vx = m.vx * 0.22 + (Math.random() - 0.5) * 0.7; p.vz = m.vz * 0.22 + (Math.random() - 0.5) * 0.7; p.s = 0.42 + Math.random() * 0.5; } p.x += p.vx * dt; p.z += p.vz * dt; p.y += dt * 0.42; this.sp.setXYZW(i, p.x, p.y, p.z, p.s * (0.7 + p.t * 1.3)); this.sa.setXY(i, Math.sin(Math.min(1, p.t * 1.05) * PI) * (0.25 + 0.75 * this.wake), p.r + p.t * 0.9); }); this.sp.needsUpdate = this.sa.needsUpdate = true;
  }
}
const VA = new V(), VB = new V(), VC = new V(), ZZ = new V(0, 0, 1), QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), L2 = (a, b, t) => a + (b - a) * t, UP = new V(0, 1, 0), OWN = { x: 0.36, y: -0.5, z: 0.92, r: 0.75, tip: 0.26 };
Object.assign(ShadeView.prototype, life, { show: ShadeView.prototype.show });
