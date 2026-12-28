// Конвейер кадра. Дорогой свет заменён световой картой: стены честно отбрасывают тень
// от каждой лампы, а стоит это одну выборку текстуры на пиксель.
import * as THREE from '../vendor/three.min.js';
import { W, H, R as ROOM, DOME, T } from './map.js';

// Настроено под планшеты: у чипов Apple сглаживание почти бесплатно, а полноэкранные проходы - нет
export const QUALITY = {
  low:    { name: 'Скорость', dpr: 1,    msaa: 2, vol: 6,  volScale: 0.2,  ao: false, shadow: 1024, shadowEvery: 3, foliage: 0.42, tex: 512,  bloom: 4 },
  medium: { name: 'Баланс',   dpr: 1.35, msaa: 4, vol: 9,  volScale: 0.25, ao: false, shadow: 1024, shadowEvery: 2, foliage: 0.62, tex: 1024, bloom: 5 },
  high:   { name: 'Красота',  dpr: 1.7,  msaa: 4, vol: 14, volScale: 0.34, ao: true,  shadow: 2048, shadowEvery: 2, foliage: 0.9,  tex: 1024, bloom: 6 },
};

export const MOON_DIR = new THREE.Vector3(-0.42, 0.8, -0.38).normalize();
const LW = W * 2, LH = H * 2;

export class Lightfield {
  constructor(map) {
    this.map = map;
    this.data = new Uint16Array(LW * LH * 4);
    this.tex = new THREE.DataTexture(this.data, LW, LH, THREE.RGBAFormat, THREE.HalfFloatType);
    this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; this.tex.wrapS = this.tex.wrapT = THREE.ClampToEdgeWrapping;
    this.base = new Float32Array(LW * LH * 3); this.sky = new Float32Array(LW * LH);
    this.masks = []; this.levels = []; this.last = [];
    this.occlusion();
  }
  blocked(x, z) { const tx = x | 0, tz = z | 0; if (tx < 0 || tz < 0 || tx >= W || tz >= H) return true; const i = tz * W + tx; return this.map.sight[i] > 2.2; }
  // Маска одной лампы: затухание, умноженное на видимость с мягким краем
  mask(lx, lz, rad) {
    const out = new Float32Array(LW * LH), c = this.map;
    const x0 = Math.max(0, ((lx - rad) * 2) | 0), x1 = Math.min(LW - 1, ((lx + rad) * 2) | 0), z0 = Math.max(0, ((lz - rad) * 2) | 0), z1 = Math.min(LH - 1, ((lz + rad) * 2) | 0);
    const src = [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]];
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
      out[j * LW + i] = v / src.length * f * f / (0.35 + d * d * 0.055);
    }
    return out;
  }
  add(x, z, rad, r, g, b) { const m = this.mask(x, z, rad), o = this.base; for (let i = 0; i < m.length; i++) if (m[i]) { o[i * 3] += m[i] * r; o[i * 3 + 1] += m[i] * g; o[i * 3 + 2] += m[i] * b; } }
  lamp(x, z, rad, color) { this.masks.push({ m: this.mask(x, z, rad), c: color }); this.levels.push(0); this.last.push(-1); }
  // Затенение у стен и под мебелью + сколько неба видно из комнаты
  occlusion() {
    const M = this.map;
    for (let j = 0; j < LH; j++) for (let i = 0; i < LW; i++) {
      const x = (i + 0.5) / 2, z = (j + 0.5) / 2; let near = 9;
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        const tx = (x | 0) + dx, tz = (z | 0) + dz; if (tx < 0 || tz < 0 || tx >= W || tz >= H) continue;
        const h = M.top[tz * W + tx], ty = M.type[tz * W + tx]; if (h < 0.7 && ty !== T.VOID) continue;
        const cx = Math.max(tx, Math.min(x, tx + 1)) - x, cz = Math.max(tz, Math.min(z, tz + 1)) - z; near = Math.min(near, Math.hypot(cx, cz) + (h < 2 && ty !== T.VOID ? 0.35 : 0));
      }
      const r = M.region[(z | 0) * W + (x | 0)], dark = r === ROOM.SHED || r === ROOM.BOILER ? 0.22 : r === ROOM.PASS ? 0.6 : 1;
      this.sky[j * LW + i] = dark * (0.38 + 0.62 * Math.min(1, near / 1.5));
    }
    const a = this.sky.slice(), s = this.sky;   // смягчить границы комнат
    for (let j = 2; j < LH - 2; j++) for (let i = 2; i < LW - 2; i++) { let v = 0; for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) v += a[(j + q) * LW + i + p]; s[j * LW + i] = v / 25; }
  }
  update(force) {
    let dirty = force; for (let k = 0; k < this.levels.length; k++) if (Math.abs(this.levels[k] - this.last[k]) > 0.004) dirty = true;
    if (!dirty) return;
    const D = this.data, half = THREE.DataUtils.toHalfFloat, b = this.base, n = LW * LH, L = [];
    for (let k = 0; k < this.levels.length; k++) { this.last[k] = this.levels[k]; if (this.levels[k] > 0.002) L.push([this.masks[k].m, this.masks[k].c, this.levels[k]]); }
    for (let i = 0; i < n; i++) {
      let r = b[i * 3], g = b[i * 3 + 1], q = b[i * 3 + 2];
      for (const [m, c, v] of L) { const w = m[i] * v; if (w) { r += w * c[0]; g += w * c[1]; q += w * c[2]; } }
      D[i * 4] = half(r); D[i * 4 + 1] = half(g); D[i * 4 + 2] = half(q); D[i * 4 + 3] = half(this.sky[i]);
    }
    this.tex.needsUpdate = true;
  }
}

// Общие для всех материалов значения
export const U = {
  uLF: { value: null }, uMap: { value: new THREE.Vector2(W, H) }, uTime: { value: 0 }, uDawn: { value: 0 },
  uPush: { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, -99, 0, 1)) }, uSky: { value: new THREE.Color(0.1, 0.14, 0.2) },
};

const VARY = 'varying vec3 vWP;\n';
const WIND = /* glsl */`
uniform float uTime; uniform vec4 uPush[5]; attribute float aBend;
vec3 sway(vec3 wp,float k){ float t=uTime; float g=sin(t*.7+wp.x*.21+wp.z*.17)*.5+sin(t*1.9+wp.x*.9+wp.z*1.3)*.22; vec3 d=vec3(g,0.,g*.6+sin(t*1.3+wp.z)*.15)*.075*k;
  for(int i=0;i<5;i++){ vec3 q=wp-uPush[i].xyz; float r=uPush[i].w, l=length(q.xz); float f=smoothstep(r,.1,l)*step(abs(q.y-.6),2.2); d.xz+=q.xz/max(l,.08)*f*.62*k; d.y-=f*.34*k; }
  return d; }
`;

// Встраивает световую карту в любой MeshStandardMaterial
export function surf(mat, o = {}) {
  const extra = o.uniforms || {};
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, extra);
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
    s.fragmentShader = VARY + `uniform sampler2D uLF; uniform vec2 uMap; uniform float uTime,uDawn; uniform vec3 uSky;\n` + (o.fhead || '') + '\n' + s.fragmentShader;
    if (o.orm) s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'vec4 ormT=texture2D(roughnessMap,vRoughnessMapUv); float roughnessFactor=roughness*ormT.g; float cav=ormT.r;');
    if (o.color) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + o.color);
    if (o.leaf) s.fragmentShader = s.fragmentShader.replace('float faceDirection', 'float faceDirection').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,.45));');
    if (o.emit) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.emit);
    s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { vec3 nW=inverseTransformDirection(normal,viewMatrix);
        vec4 lf=texture2D(uLF,(vWP.xz+nW.xz*1.0)/uMap); float hy=max(vWP.y,0.);
        float fall=exp(-max(hy-2.4,0.)*.3); float occ=mix(1.,lf.a,exp(-hy*.55));
        ${o.orm ? 'occ*=mix(.45,1.,cav);' : ''}
        reflectedLight.indirectDiffuse*=occ; reflectedLight.indirectSpecular*=occ*occ;
        vec3 lamp=lf.rgb*fall; vec3 alb=material.diffuseContribution*RECIPROCAL_PI;
        float shade1=1.;
        ${o.leaf ? '' : `{ const vec3 LU=vec3(.3,.6,.1); vec2 pu=vWP.xz/uMap; float l0=dot(texture2D(uLF,pu).rgb,LU); vec2 gr=vec2(dot(texture2D(uLF,pu+vec2(.9,0.)/uMap).rgb,LU),dot(texture2D(uLF,pu+vec2(0.,.9)/uMap).rgb,LU))-l0; float gl1=length(gr); vec3 ld=normalize(vec3(gr.x,gl1*.55+1e-5,gr.y)); float st=smoothstep(.0,.05,gl1/(l0+.004)); shade1=mix(.8,pow(max(0.,dot(nW,ld)*.62+.38),1.5)*1.75,st); }`}
        reflectedLight.indirectDiffuse+=lamp*alb*shade1*${o.orm ? 'mix(.5,1.,cav)' : '1.'};
        ${o.leaf ? '' : `vec3 vW=normalize(cameraPosition-vWP), rW=reflect(-vW,nW); float gl=(1.-roughnessFactor); gl*=gl;
        vec3 far1=texture2D(uLF,(vWP.xz+rW.xz*2.2)/uMap).rgb, far2=texture2D(uLF,(vWP.xz+rW.xz*5.)/uMap).rgb;
        float fr=.045+.7*pow(1.-max(dot(nW,vW),0.),4.); reflectedLight.indirectSpecular+=(far1+far2)*.5*fall*gl*fr*mix(vec3(1.),diffuseColor.rgb*3.,metalnessFactor);`}
      }`);
    if (o.rim) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float rf=pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.); outgoingLight+=uSky*rf*${o.rim.toFixed(2)}; }\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => JSON.stringify([o.wind, o.orm, o.leaf, o.rim, o.color, o.emit, o.vert, o.vnorm, o.fhead, o.vhead]);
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
const pass = (frag, uniforms, defines) => new THREE.ShaderMaterial({ vertexShader: FS, fragmentShader: 'precision highp float; varying vec2 vUv;\n' + frag, uniforms, defines: defines || {}, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });

export class Gfx {
  constructor(canvas, q) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
    r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.info.autoReset = false;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(72, 1, 0.08, 260);
    this.q = QUALITY[q]; this.scale = 1; this.frame = 0;
    this.moon = new THREE.DirectionalLight(0xa9c4ff, 1.5); this.moon.castShadow = true;
    const c = this.moon.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 1; c.far = 90; this.moon.shadow.bias = -0.0006; this.moon.shadow.normalBias = 0.035; this.moon.shadow.radius = 2.2;
    this.hemi = new THREE.HemisphereLight(0x5a7396, 0x14100c, 0.5);
    this.torch = new THREE.SpotLight(0xffd9a2, 0, 24, 0.5, 0.75, 1.5);
    this.hero = new THREE.PointLight(0xffc896, 0, 8, 1.7); this.maw = new THREE.PointLight(0xff2438, 0, 13, 1.6); this.near = new THREE.PointLight(0xffb45e, 0, 12, 1.6);
    this.scene.add(this.moon, this.moon.target, this.hemi, this.torch, this.torch.target, this.hero, this.maw, this.near);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
    this.fx = { fear: 0, hurt: 0, flash: new THREE.Color(0, 0, 0), sat: 1, fade: 1, sense: 0, exp: 1.25 };
    this.size = [0, 0]; this.setup();
  }
  setQuality(k) { this.q = QUALITY[k]; this.scale = 1; this.dispose(); this.setup(); this.size = [0, 0]; if (this.moon.shadow.map) { this.moon.shadow.map.dispose(); this.moon.shadow.map = null; } this.moon.shadow.mapSize.set(this.q.shadow, this.q.shadow); }
  dispose() { for (const t of this.targets || []) t.dispose(); this.targets = []; }
  setup() {
    this.moon.shadow.mapSize.set(this.q.shadow, this.q.shadow);
    const v = (x) => ({ value: x });
    this.mVol = pass(`uniform sampler2D tD,uLF; uniform mat4 uInv; uniform vec3 uCam,uMoon,uFog,uSun,uTorchP,uTorchD,uMaw,uMawC; uniform vec2 uMap; uniform float uTime,uTorch,uMawI,uDens;
      float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 u=i.xy+i.z*37.; vec4 h=fract(sin(vec4(dot(u,vec2(127.1,311.7)),dot(u+vec2(1,0),vec2(127.1,311.7)),dot(u+vec2(0,1),vec2(127.1,311.7)),dot(u+vec2(1,1),vec2(127.1,311.7))))*43758.5); u+=37.; vec4 g=fract(sin(vec4(dot(u,vec2(127.1,311.7)),dot(u+vec2(1,0),vec2(127.1,311.7)),dot(u+vec2(0,1),vec2(127.1,311.7)),dot(u+vec2(1,1),vec2(127.1,311.7))))*43758.5); vec4 m=mix(h,g,f.z); vec2 q=mix(m.xz,m.yw,f.x); return mix(q.x,q.y,f.y); }
      // решётка крыши режет лунный свет на лучи
      float gobo(vec3 p){ vec2 q=p.xz+uMoon.xz/uMoon.y*(7.-p.y); vec2 a=abs(fract(q*.25)-.5)*4.; float b=smoothstep(.1,.35,a.x)*smoothstep(.1,.35,a.y); return b*smoothstep(.35,.7,n3(vec3(q*.16,2.))); }
      void main(){ float d=texture2D(tD,vUv).r; vec4 w=uInv*vec4(vUv*2.-1.,d*2.-1.,1.); w.xyz/=w.w; vec3 r=w.xyz-uCam; float L=length(r); r/=L; L=min(L,34.);
        ivec2 bp=ivec2(gl_FragCoord.xy)&3; int bi=((bp.x^bp.y)&1)*8+(bp.y&1)*4+(((bp.x^bp.y)>>1)&1)*2+((bp.y>>1)&1); float j=(float(bi)+.5)/16.; vec3 acc=vec3(0.); float T=1.;
        for(int i=0;i<STEPS;i++){ float q0=(float(i)+j)/float(STEPS), t=L*q0*q0, st=L*2.*q0/float(STEPS); vec3 p=uCam+r*t; float dn=uDens*exp(-max(p.y,0.)*.24)*(.35+1.3*n3(vec3(p.x*.22+uTime*.09,p.y*.5-uTime*.04,p.z*.22))); if(p.y<0.)dn*=.3;
          vec4 lf=texture2D(uLF,p.xz/uMap); vec3 l=uFog*lf.a+lf.rgb*exp(-max(p.y-2.2,0.)*.3)*.085+uSun*gobo(p)*lf.a*.8;
          vec3 q=p-uTorchP; float ql=length(q); float c=dot(q/max(ql,.01),uTorchD); l+=vec3(1.,.8,.55)*uTorch*smoothstep(.87,.985,c)/(1.+ql*ql*.05);
          vec3 m=p-uMaw; l+=uMawC*uMawI/(1.+dot(m,m)*.85);
          float a=exp(-dn*st); acc+=T*(1.-a)*l; T*=a; }
        gl_FragColor=vec4(acc,T); }`,
      { tD: v(null), uLF: U.uLF, uInv: v(new THREE.Matrix4()), uCam: v(new THREE.Vector3()), uMoon: v(MOON_DIR), uFog: v(new THREE.Color()), uSun: v(new THREE.Color()), uTorchP: v(new THREE.Vector3()), uTorchD: v(new THREE.Vector3()), uMaw: v(new THREE.Vector3()), uMawC: v(new THREE.Color(1, 0.07, 0.12)), uMap: U.uMap, uTime: U.uTime, uTorch: v(0), uMawI: v(0), uDens: v(0.075) }, { STEPS: this.q.vol });
    this.mBlur = pass(`uniform sampler2D t,tD; uniform vec2 px; float ld(vec2 u){ float d=texture2D(tD,u).r; return .08*260./(260.-d*(260.-.08)); }
      void main(){ float d0=ld(vUv),ws=0.; vec4 s=vec4(0.); for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){ vec2 q=vUv+(vec2(x,y)+.5)*px*vec2(1.); vec2 qc=vUv+vec2(x,y)*px; float w=1./(.06+abs(min(ld(qc),34.)-min(d0,34.))/min(d0,34.)); s+=texture2D(t,qc)*w; ws+=w; } gl_FragColor=s/ws; }`, { t: v(null), tD: v(null), px: v(new THREE.Vector2()) });
    this.mAO = pass(`uniform sampler2D tD; uniform mat4 uIP,uP; uniform vec2 uPx;
      vec3 vp(vec2 u){ float d=texture2D(tD,u).r; vec4 p=uIP*vec4(u*2.-1.,d*2.-1.,1.); return p.xyz/p.w; }
      void main(){ vec3 p=vp(vUv); if(-p.z>45.){ gl_FragColor=vec4(1.); return; } vec3 a=vp(vUv+vec2(uPx.x,0.))-p,b=p-vp(vUv-vec2(uPx.x,0.)),c=vp(vUv+vec2(0.,uPx.y))-p,d=p-vp(vUv-vec2(0.,uPx.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
        float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831, R=.75, o=0.; vec2 s=vec2(uP[0][0],uP[1][1])*R/(-p.z)*.5;
        for(int i=0;i<11;i++){ float t=(float(i)+.5)/11., g=j+float(i)*2.39996; vec3 q=vp(vUv+vec2(cos(g),sin(g))*sqrt(t)*s)-p; float l=dot(q,q); o+=max(0.,dot(q,n)/sqrt(l+.0004)-.12)*smoothstep(R*R*1.6,0.,l); }
        gl_FragColor=vec4(vec3(pow(clamp(1.-o/11.*2.3,0.,1.),1.35)),1.); }`,
      { tD: v(null), uIP: v(new THREE.Matrix4()), uP: v(new THREE.Matrix4()), uPx: v(new THREE.Vector2()) });
    this.mDown = pass(`uniform sampler2D t; uniform vec2 px; uniform float first;
      vec3 s(vec2 o){ vec3 c=texture2D(t,vUv+o*px).rgb; if(first>.5){ c=min(c,vec3(30.)); float l=max(c.r,max(c.g,c.b)); c*=max(0.,l-.72)/max(l,.001); c/=1.+l*.06; } return c; }
      void main(){ vec3 c=s(vec2(0.))*4.+s(vec2(-1.))+s(vec2(1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.)); gl_FragColor=vec4(c/8.,1.); }`, { t: v(null), px: v(new THREE.Vector2()), first: v(0) });
    this.mUp = pass(`uniform sampler2D t,b; uniform vec2 px; uniform float k;
      void main(){ vec3 c=texture2D(t,vUv+vec2(-2.,0.)*px).rgb+texture2D(t,vUv+vec2(2.,0.)*px).rgb+texture2D(t,vUv+vec2(0.,2.)*px).rgb+texture2D(t,vUv+vec2(0.,-2.)*px).rgb+2.*(texture2D(t,vUv+vec2(-1.,1.)*px).rgb+texture2D(t,vUv+px).rgb+texture2D(t,vUv+vec2(1.,-1.)*px).rgb+texture2D(t,vUv-px).rgb);
        gl_FragColor=vec4(texture2D(b,vUv).rgb+c/12.*k,1.); }`, { t: v(null), b: v(null), px: v(new THREE.Vector2()), k: v(0.86) });
    this.mOut = pass(`uniform sampler2D tC,tV,tB,tA,tD; uniform vec2 vpx,apx; float ld(vec2 u){ float d=texture2D(tD,u).r; return .08*260./(260.-d*(260.-.08)); } uniform float uTime,uFear,uHurt,uSat,uFade,uSense,uDawn,uExp; uniform vec3 uFlash;
      vec3 aces(vec3 x){ x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*x; vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.4329510)+.238081; x=a/b; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.); }
      float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      void main(){ vec2 c=vUv-.5; float r2=dot(c,c); vec2 u=vUv;
        float beat=uFear*.5; vec2 ca=c*r2*(.006+.03*beat+.05*uHurt);
        vec3 col=vec3(texture2D(tC,u+ca).r,texture2D(tC,u).g,texture2D(tC,u-ca).b);
        #ifdef AO
        float ao=0.; for(int y=0;y<2;y++)for(int x=0;x<2;x++) ao+=texture2D(tA,u+(vec2(x,y)*2.-1.)*apx).r; ao*=.25; float lm=dot(col,vec3(.3,.6,.1)); col*=mix(ao,1.,smoothstep(.3,2.2,lm));
        #endif
        float d0=ld(u), ws=0.; vec4 v=vec4(0.); for(int y=0;y<2;y++)for(int x=0;x<2;x++){ vec2 q=(floor(u/vpx-.5)+vec2(x,y)+.5)*vpx; vec2 fr=1.-abs(u/vpx-.5-floor(u/vpx-.5)-vec2(x,y)); float w=(fr.x*fr.y+.01)/(.05+abs(min(ld(q),34.)-min(d0,34.))/min(d0,34.)); v+=texture2D(tV,q)*w; ws+=w; } v/=ws;
        col=col*v.a+v.rgb; col+=texture2D(tB,u).rgb*.1; col+=uFlash;
        float g=dot(col,vec3(.3,.59,.11)); col=mix(vec3(g),col,uSat*(1.-.45*uFear)); col=mix(col,vec3(g*.9,g*1.0,g*1.25)+vec3(col.r,0.,col.b*.3)*.7,uSense*.8);
        col*=uExp; col=aces(col); col=pow(col,vec3(1./2.2));
        col=mix(col,col*col*(3.-2.*col),.42); col+=vec3(-.006,.0,.012)*(1.-smoothstep(0.,.35,g));
        float vg=1.-smoothstep(.12,.78,r2*(1.35+uFear*.9)); col*=mix(.16,1.,vg); col=mix(col,vec3(.32,0.,.035),uHurt*smoothstep(.06,.5,r2)*.75);
        col+=(hs(vUv*vec2(913.,717.)+fract(uTime)*7.)-.5)*(.028+.03*uFear); gl_FragColor=vec4(col*uFade,1.); }`,
      { tC: v(null), tV: v(null), tB: v(null), tA: v(null), tD: v(null), vpx: v(new THREE.Vector2()), apx: v(new THREE.Vector2()), uTime: U.uTime, uFear: v(0), uHurt: v(0), uSat: v(1), uFade: v(1), uSense: v(0), uExp: v(1.25), uDawn: U.uDawn, uFlash: v(new THREE.Color(0, 0, 0)) }, this.q.ao ? { AO: 1 } : {});
  }
  resize(w, h, dpr) {
    const s = Math.min(dpr, this.q.dpr) * this.scale, W2 = Math.max(2, Math.round(w * s)), H2 = Math.max(2, Math.round(h * s));
    if (this.size[0] === W2 && this.size[1] === H2) return;
    this.size = [W2, H2]; this.r.setPixelRatio(1); this.r.setSize(W2, H2, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.dispose();
    const mk = (a, b, o = {}) => { const t = new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o }); this.targets.push(t); return t; };
    const dt = new THREE.DepthTexture(W2, H2, THREE.UnsignedIntType);
    this.tMain = mk(W2, H2, { depthBuffer: true, depthTexture: dt, samples: this.q.msaa });
    this.tVol = mk(W2 * this.q.volScale, H2 * this.q.volScale, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.tVol2 = mk(this.tVol.width, this.tVol.height, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    if (this.q.ao) this.tAO = mk(W2 / 2, H2 / 2, { type: THREE.UnsignedByteType });
    this.dn = []; this.up = []; let a = W2 / 2, b = H2 / 2;
    for (let i = 0; i < this.q.bloom && Math.min(a, b) > 4; i++) { this.dn.push(mk(a, b)); if (i) this.up.push(mk(this.dn[i - 1].width, this.dn[i - 1].height)); a /= 2; b /= 2; }
  }
  blit(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.qs, this.qc); }
  render() {
    const r = this.r, c = this.cam, q = this.q; this.frame++; r.info.reset();
    if (this.frame % q.shadowEvery === 0 || this.frame < 4) r.shadowMap.needsUpdate = true;
    r.setRenderTarget(this.tMain); r.render(this.scene, c); this.stats = { calls: r.info.render.calls, tris: r.info.render.triangles };
    const inv = this.mVol.uniforms.uInv.value.copy(c.matrixWorld).multiply(c.projectionMatrixInverse), vu = this.mVol.uniforms;
    vu.tD.value = this.tMain.depthTexture; vu.uCam.value.copy(c.position);
    vu.uTorchP.value.copy(this.torch.position); vu.uTorchD.value.copy(this.torch.target.position).sub(this.torch.position).normalize(); vu.uTorch.value = this.torch.intensity * 0.011;
    vu.uMaw.value.copy(this.maw.position); vu.uMawI.value = this.maw.intensity * 0.05;
    this.blit(this.mVol, this.tVol); { const b = this.mBlur.uniforms; b.t.value = this.tVol.texture; b.tD.value = this.tMain.depthTexture; b.px.value.set(1 / this.tVol.width, 1 / this.tVol.height); this.blit(this.mBlur, this.tVol2); }
    if (q.ao) { const a = this.mAO.uniforms; a.tD.value = this.tMain.depthTexture; a.uIP.value.copy(c.projectionMatrixInverse); a.uP.value.copy(c.projectionMatrix); a.uPx.value.set(1 / this.size[0], 1 / this.size[1]); this.blit(this.mAO, this.tAO); }
    let src = this.tMain;
    this.dn.forEach((t, i) => { const u = this.mDown.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.first.value = i ? 0 : 1; this.blit(this.mDown, t); src = t; });
    for (let i = this.up.length - 1; i >= 0; i--) { const u = this.mUp.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.b.value = this.dn[i].texture; this.blit(this.mUp, this.up[i]); src = this.up[i]; }
    const o = this.mOut.uniforms, f = this.fx; o.tC.value = this.tMain.texture; o.tV.value = this.tVol2.texture; o.tB.value = src.texture; o.tD.value = this.tMain.depthTexture; if (q.ao) o.tA.value = this.tAO.texture;
    o.vpx.value.set(1 / this.tVol.width, 1 / this.tVol.height); if (q.ao) o.apx.value.set(1 / this.tAO.width, 1 / this.tAO.height);
    o.uFear.value = f.fear; o.uHurt.value = f.hurt; o.uSat.value = f.sat; o.uFade.value = f.fade; o.uSense.value = f.sense; o.uExp.value = f.exp; o.uFlash.value.copy(f.flash);
    this.blit(this.mOut, null); void inv;
  }
}

// Держит частоту кадров: сначала снижает разрешение, потом качество
export class Governor {
  constructor(gfx, onDrop) { this.g = gfx; this.a = []; this.fps = 60; this.hold = 0; this.low = 0; this.onDrop = onDrop; this.on = true; this.best = 16.7; }
  tick(ms) {
    if (ms > 250) return;
    this.a.push(ms); if (this.a.length < 40) return;
    const s = this.a.slice().sort((x, y) => x - y), mid = s[20], avg = this.a.reduce((x, y) => x + y, 0) / 40; this.a.length = 0; this.fps = 1000 / avg;
    this.best = Math.min(this.best, s[4]); if (!this.on) return;
    // ниже 60 кадров не падаем любой ценой; к 120 стремимся, пока картинка остаётся чёткой
    const must = 17.6, want = this.best < 10 ? 9.6 : must;
    if (mid > must) {
      this.hold = 0;
      if (this.g.scale > 0.56) this.g.scale = Math.max(0.55, this.g.scale * (mid > 26 ? 0.8 : 0.9)); else if (++this.low > 2) { this.low = 0; this.onDrop?.(); }
    } else if (mid > want && this.g.scale > 0.76) { this.hold = 0; this.g.scale = Math.max(0.75, this.g.scale * 0.94); }
    else { this.low = 0; if (++this.hold > 5 && this.g.scale < 1 && mid < want * 1.02) { this.hold = -8; this.g.scale = Math.min(1, this.g.scale * 1.05); } }
  }
}
export { DOME };
