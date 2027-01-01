// Запись с камеры. Кадр проходит тот же путь, что у настоящей системы наблюдения, и портится по тем же причинам:
// матрица снимает 15 раз в секунду и шумит, когда мало света; широкий объектив гнёт прямые; регистратор печатает дату и имя камеры;
// кодек режет картинку на блоки 8x8, считает разницу с прошлым кадром, раскладывает её на косинусы и огрубляет. Отсюда замёрзшие стены, квадраты вокруг бегущего и вздох картинки раз в две секунды на опорном кадре.
import * as THREE from '../vendor/three.min.js';
import { pass, U } from './gfx.js';

export const TAPE = { lines: 480, fps: 15, gop: 30, step: 0.085 };   // строк в кадре, кадров в секунду, кадров между опорными, шаг квантования
const v = (x) => ({ value: x }), DAYS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'], STRIP = 40, two = (n) => String(n).padStart(2, '0');
const COS = 'float ck(float n,float u){ return cos((2.*n+1.)*u*.19634954)*(u<.5?.35355339:.5); }\n';

export class Tape {
  constructor(gfx) {
    this.g = gfx; this.t = 0; this.n = 0; this.w = 0; const px = (this.px = v(new THREE.Vector2()));
    // объектив и матрица
    this.mSee = pass(`uniform sampler2D tC,tB,tP,tO; uniform vec2 px,pc; uniform float uTime,uExp,uSat,uGain,uAsp,uHold,uStrip;
      uniform uint uSeed; uvec3 pcg(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
      vec3 ga(ivec2 p,uint k){ uvec3 a=pcg(uvec3(p,uSeed*4u+k)), b=pcg(a); return vec3(a>>8u)/16777216.+vec3(b>>8u)/16777216.-1.; }
      vec3 tm(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); } vec3 un(vec3 m){ m=clamp(m,0.,.985); return m/max(1.-max(m.r,max(m.g,m.b)),.012); }
      vec3 four(vec2 u){ vec2 d=px*.25; return (tm(texture2D(tC,u+d).rgb)+tm(texture2D(tC,u-d).rgb)+tm(texture2D(tC,u+vec2(d.x,-d.y)).rgb)+tm(texture2D(tC,u+vec2(-d.x,d.y)).rgb))*.25; }
      void main(){ vec2 c=vUv*2.-1., q=c*vec2(uAsp,1.); float r2=dot(q,q)/(uAsp*uAsp+1.); vec2 u=.5+.5*c*(1.+.36*r2)/1.36, ca=c*r2*.0013;
        vec3 m=four(u); m.r=mix(m.r,four(u+ca).r,.8); m.b=mix(m.b,four(u-ca).b,.8); float soft=.9+r2*1.1;
        vec3 a=tm(texture2D(tC,u+vec2(px.x*soft,0.)).rgb)+tm(texture2D(tC,u-vec2(px.x*soft,0.)).rgb)+tm(texture2D(tC,u+vec2(0.,px.y*soft)).rgb)+tm(texture2D(tC,u-vec2(0.,px.y*soft)).rgb);
        m=mix(m+(m*4.-a)*.34,a*.25,smoothstep(.5,1.1,r2)*.7); vec3 col=un(m)+texture2D(tB,u).rgb*.3;
        float g=dot(col,vec3(.3,.59,.11)), red=clamp((col.r-max(col.g,col.b)*1.7)/max(col.r,.001)*1.6,0.,1.); col=mix(vec3(g),col,mix(uSat,1.1,red)); col*=uExp*mix(.5,1.,1.-smoothstep(.35,1.1,r2)); col*=1.+(1.-min(1.,uGain*9.))*.014*sin(6.2832*(vUv.y*1.6+uTime*.31));
        ivec2 f=ivec2(gl_FragCoord.xy); float sh=sqrt(clamp(g*uExp,.02,1.)); col+=(vec3(ga(f,0u).x)+ga(f/2,1u)*vec3(.6,.3,.7))*uGain*(.22+sh*.5);
        col=clamp(col/(1.+.3*max(col,0.)),0.,1.); col=pow(col,vec3(1./2.2)); col=mix(col,col*col*(3.-2.*col),.5); col=.035+col*vec3(.935,.955,.945);
        col=mix(col,texture2D(tP,vUv).rgb,uHold);
        float top=(1.-vUv.y)*pc.y/uStrip, bot=vUv.y*pc.y/uStrip; vec4 o=top<1.?texture2D(tO,vec2(vUv.x,1.-top*.5)):bot<1.?texture2D(tO,vec2(vUv.x,bot*.5)):vec4(0.); col=mix(col,o.rgb/max(o.a,.001),o.a); gl_FragColor=vec4(col,1.); }`,
      { tC: v(null), tB: v(null), tP: v(null), tO: v(null), px, pc: v(new THREE.Vector2()), uTime: U.uTime, uExp: v(1), uSat: v(1), uGain: v(0), uAsp: v(2), uHold: v(0), uStrip: v(STRIP), uSeed: v(0) });
    // кодек: разница с прошлым кадром -> косинусы по строкам -> по столбцам и огрубление -> обратно
    this.mFwd = pass(COS + `uniform sampler2D tS,tR; uniform float uKey; vec3 yc(vec3 c){ float y=dot(c,vec3(.299,.587,.114)); return vec3(y,(c.b-y)*.564,(c.r-y)*.713); }
      void main(){ ivec2 p=ivec2(gl_FragCoord.xy); int b=p.x/8*8; float u=float(p.x-b); vec3 s=vec3(0.); for(int n=0;n<8;n++){ ivec2 q=ivec2(b+n,p.y); vec3 r=uKey>.5?vec3(.5,0.,0.):texelFetch(tR,q,0).rgb-vec3(0.,.5,.5); s+=(yc(texelFetch(tS,q,0).rgb)-r)*ck(float(n),u); } gl_FragColor=vec4(s,1.); }`, { tS: v(null), tR: v(null), uKey: v(1) });
    this.mQnt = pass(COS + `uniform sampler2D tA; uniform float uKey,uStep; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); int b=p.y/8*8; float w=float(p.y-b), u=float(p.x%8); vec3 s=vec3(0.); for(int n=0;n<8;n++) s+=texelFetch(tA,ivec2(p.x,b+n),0).rgb*ck(float(n),w);
        float f=u+w; vec3 q=uStep*vec3(f<.5&&uKey>.5?.22:.75+f*.09); q.yz*=1.25; float dz=uKey>.5?.38:.22; s=sign(s)*floor(abs(s)/q+dz)*q; if(max(u,w)>3.5) s.yz=vec2(0.); gl_FragColor=vec4(s,1.); }`, { tA: v(null), uKey: v(1), uStep: v(0.1) });
    this.mInv = pass(COS + `uniform sampler2D tA; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); int b=p.y/8*8; float n=float(p.y-b); vec3 s=vec3(0.); for(int k=0;k<8;k++) s+=texelFetch(tA,ivec2(p.x,b+k),0).rgb*ck(n,float(k)); gl_FragColor=vec4(s,1.); }`, { tA: v(null) });
    this.mRec = pass(COS + `uniform sampler2D tA,tR; uniform float uKey; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); int b=p.x/8*8; float n=float(p.x-b); vec3 s=vec3(0.); for(int k=0;k<8;k++) s+=texelFetch(tA,ivec2(b+k,p.y),0).rgb*ck(n,float(k)); vec3 r=uKey>.5?vec3(.5,.5,.5):texelFetch(tR,p,0).rgb; gl_FragColor=vec4(r+s,1.); }`, { tA: v(null), tR: v(null), uKey: v(1) });
    // сглаживание стыков блоков: там, где ступенька мала. Большая - это край предмета, её не трогают
    this.mLoop = pass(`uniform sampler2D tR; uniform float uStep; void main(){ ivec2 p=ivec2(gl_FragCoord.xy), e=p%8; vec3 c=texelFetch(tR,p,0).rgb, o=c; ivec2 hi=textureSize(tR,0)-1; float lim=uStep*.55;
        if(e.x<2||e.x>5){ int d=e.x<2?-1:1; int k=e.x<2?e.x+1:8-e.x; vec3 a=texelFetch(tR,clamp(p+ivec2(d*(2*k-1),0),ivec2(0),hi),0).rgb; if(abs(a.x-c.x)<lim) o+=(a-c)*(k==1?.42:.2); }
        if(e.y<2||e.y>5){ int d=e.y<2?-1:1; int k=e.y<2?e.y+1:8-e.y; vec3 a=texelFetch(tR,clamp(p+ivec2(0,d*(2*k-1)),ivec2(0),hi),0).rgb; if(abs(a.x-c.x)<lim) o+=(a-c)*(k==1?.42:.2); } gl_FragColor=vec4(o,1.); }`, { tR: v(null), uStep: v(0.1) });
    // монитор: растянуть запись на экран
    this.mShow = pass(`uniform sampler2D tR; uniform vec2 pc; uniform float uFade; void main(){ vec2 p=vUv*pc-.5, i=floor(p), f=p-i; f=f*f*(3.-2.*f)*.55+f*.45; vec3 y=texture2D(tR,(i+f+.5)/pc).rgb-vec3(0.,.5,.5); gl_FragColor=vec4(clamp(vec3(y.x+1.403*y.z,y.x-.344*y.y-.714*y.z,y.x+1.773*y.y),0.,1.)*uFade,1.); }`, { tR: v(null), pc: this.mSee.uniforms.pc, uFade: v(1) });
    const c = (this.c = document.createElement('canvas')); this.ink = new THREE.CanvasTexture(c); this.ink.minFilter = this.ink.magFilter = THREE.LinearFilter; this.ink.generateMipmaps = false; this.ink.premultiplyAlpha = true;
  }
  size(asp) {
    const h = TAPE.lines, w = Math.round(h * asp / 8) * 8; if (w === this.w) return; this.drop(); this.w = w; const mk = (o) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }), F = { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    this.S = [mk(), mk()]; this.R = [mk(), mk(), mk()]; this.A = [mk(F), mk(F)]; this.mSee.uniforms.pc.value.set(w, h); this.c.width = w; this.c.height = STRIP * 2; this.ink.dispose(); this.text = ''; this.n = 0;
  }
  drop() { for (const t of [...(this.S || []), ...(this.R || []), ...(this.A || [])]) t.dispose(); this.w = 0; }
  // включили другую камеру: пока не придёт её опорный кадр, показывать нечего
  cut() { this.n = 0; this.t = -0.12; this.rough = 2.6; }
  // пора ли матрице снимать
  due(dt) { this.t += dt; if (this.t < 1 / TAPE.fps) return false; this.t = Math.min(this.t - 1 / TAPE.fps, 1 / TAPE.fps); return true; }
  // что печатает регистратор: дата и время слева сверху, камера справа снизу
  print(no, name, clock) {
    const s = no + name + clock; if (s === this.text) return; this.text = s; const c = this.c, x = c.getContext('2d'), d = new Date(), put = (t, a, y, al) => { x.textAlign = al; x.strokeText(t, a, y); x.fillText(t, a, y); }; x.clearRect(0, 0, c.width, c.height); x.font = '700 19px "DejaVu Sans Mono","Roboto Mono","Courier New",monospace'; x.textBaseline = 'middle'; x.lineWidth = 3; x.lineJoin = 'miter'; x.strokeStyle = 'rgba(8,8,8,.92)'; x.fillStyle = '#f4f4f0';
    put(`${two(d.getDate())}-${two(d.getMonth() + 1)}-${d.getFullYear()} ${DAYS[d.getDay()]} ${clock}`, 16, 25, 'left'); put(`КАМ ${no}  ${name.toUpperCase()}`, c.width - 16, STRIP + 15, 'right'); this.ink.needsUpdate = true;
  }
  // снять кадр: tC, tB - что увидел объектив и ореолы; f - свет и шум; busy - сколько в кадре движения, от него кодек грубее
  take(tC, tB, f, busy) {
    const g = this.g, key = this.n % TAPE.gop === 0, S = this.S, R = this.R, A = this.A, first = this.n === 0; this.rough = Math.max(1, (this.rough || 1) * 0.72); const step = TAPE.step * (1 + busy) * this.rough * (1 + f.lens.gain * 4), u = this.mSee.uniforms;
    u.tC.value = tC; u.tB.value = tB; u.tP.value = S[1].texture; u.tO.value = this.ink; this.px.value.set(1 / this.w, 1 / TAPE.lines); u.uExp.value = f.exp; u.uSat.value = f.sat; u.uGain.value = f.lens.gain; u.uSeed.value = (u.uSeed.value + 1) % 65536; u.uAsp.value = this.w / TAPE.lines; u.uHold.value = first ? 0 : f.lens.hold; g.blit(this.mSee, S[0]); S.reverse();
    const a = this.mFwd.uniforms, q = this.mQnt.uniforms, r = this.mRec.uniforms; a.uKey.value = q.uKey.value = r.uKey.value = key ? 1 : 0; q.uStep.value = this.mLoop.uniforms.uStep.value = step; a.tS.value = S[1].texture; a.tR.value = r.tR.value = R[1].texture;
    g.blit(this.mFwd, A[0]); q.tA.value = A[0].texture; g.blit(this.mQnt, A[1]); this.mInv.uniforms.tA.value = A[1].texture; g.blit(this.mInv, A[0]); r.tA.value = A[0].texture; g.blit(this.mRec, R[2]); this.mLoop.uniforms.tR.value = R[2].texture; g.blit(this.mLoop, R[0]); [R[0], R[1]] = [R[1], R[0]]; this.n++;
  }
  show() { this.mShow.uniforms.tR.value = this.R[1].texture; this.mShow.uniforms.uFade.value = this.n ? 1 : 0; this.g.blit(this.mShow, null); }
}
