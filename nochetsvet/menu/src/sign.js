// «Вывеска». Холл больницы ночью, свет даёт только имя игры. Общее «on» переходит из рук в руки: белым горит online, красным infecti.on.
// Каждое слово снято отдельным светом, поэтому стены, пол и люди отвечают на любую вспышку честно. Палец держит фонарь.
import { cl, mix, ss, rnd, NOISE, FILM } from './gl.js';
const PA = 1536 / 750, TX = 0.75, TY = TX / PA, ST = ['a', 'b', 'c', 'd'], PANEL = [0.0219, 0.3437, 0.2809, 0.6026];
// стопка серых снимков раскладывается в каналы один раз: R infecti., G on, B line, A близость
const PACK = `uniform sampler2D A;uniform float k;void main(){vec4 q;for(int i=0;i<4;i++)q[i]=texture(A,vec2(uv.x,(uv.y+float(3-i))/4.)).r;o=q;}`;
const GLOW = `uniform sampler2D A;uniform vec2 d;uniform float first;void main(){vec3 s=vec3(0.);float W=0.;for(int i=-12;i<=12;i++){float w=exp(-float(i*i)/50.);vec3 c=texture(A,uv+d*float(i)).rgb;if(first>.5){c*=c;c=min(c/max(1.-c,.06),6.);c=max(c-1.1,0.);}s+=c*w;W+=w;}o=vec4(s/W,1.);}`;
const VIEW = `uniform sampler2D LT,AL,NR,GA,GB,T;uniform vec4 fp,pan;uniform vec3 cI,cO,cL,tp,amp;uniform float frt;uniform vec2 sh,bt;uniform float asp,t,torch,pnl,zoom,fade;uniform vec2 zc;${NOISE}${FILM}
const vec2 TN=vec2(${TX},${TY.toFixed(5)});
float sst(float a,float b,float x){float q=clamp((x-a)/(b-a),0.,1.);return q*q*(3.-2.*q);}
float near_(vec2 u){float a=texture(LT,u).a;return a*a;}
vec3 dec(vec3 c){c*=c;return c/max(1.-c,.045);}
void main(){vec2 p=(uv-.5)/zoom+zc,u=(p-.5)*fp.xy+fp.zw;
 // рука дрожит: ближнее сдвигается сильнее дальнего
 float iz=near_(u);u+=sh*(iz-.12);iz=max(near_(u),.02);float z=1./iz;
 vec3 l=dec(texture(LT,u).rgb);l=l/(1.+l*.22);vec3 al=texture(AL,u).rgb;al*=al;vec3 g=max(al,.02);
 vec3 col=(l.r/max(mix(g.r,1.,.15),.05))*mix(g,vec3(g.r),.35)*cI+(l.g/max(mix(g.g,1.,.15),.05))*g*cO+(l.b/max(mix(g.b,1.,.15),.05))*g*cL;
 // сами буквы: у них своего цвета нет, светятся как есть
 float em=sst(.9,1.9,max(l.r,max(l.g,l.b)))*step(abs(z-6.5),.9);float mr=sst(frt+.004,frt-.004,u.x+(vn(u*90.+t*3.)-.5)*.008);vec3 eR=vec3(1.9,.055,.032),eW=vec3(2.3,2.45,2.6);vec3 k=l/max(max(l.r,l.g),max(l.b,.001));k*=k;float body=.78+.22*sst(1.3,4.,max(l.r,max(l.g,l.b)));vec3 le=(k.r*eR*(amp.r+.05)+k.g*mix(eW,eR,mr)*(amp.g+.02)+k.b*eW*(amp.b+.02))*body;le+=k.g*amp.g*vec3(3.,1.6,.9)*exp(-abs(u.x-frt)*260.)*step(.535,frt)*step(frt,.668);col=mix(col,le,em);
 vec3 N=vec3(texture(NR,u).rg*2.-1.,0.);N.z=sqrt(max(.02,1.-dot(N.xy,N.xy)));N=normalize(N);
 vec3 P=vec3((u*2.-1.)*TN*z,z),V=normalize(-P);
 // фонарь: держат сбоку от глаз, тени настоящие, по расстояниям снимка
 vec3 Lp=vec3(.30,-.34,.10),Dr=normalize(vec3((tp.xy*2.-1.)*TN*tp.z,tp.z)-Lp),L=P-Lp;float d=length(L);L/=d;float ca=dot(L,Dr),r=acos(min(ca,1.));vec2 off=(L-Dr*ca).xy;float a=atan(off.y,off.x);
 float hot=exp(-r*r*155.)*1.25+sst(.235,.155,r)*.34*(1.+.18*sin(r*95.))+exp(-r*9.)*.035;
 float s=1.;if(hot*torch>.01){vec3 st=(Lp-P);for(int i=1;i<=14;i++){float k=float(i)/15.;k*=k*.55;vec3 Q=P+st*k;if(Q.z<.5)break;vec2 w=Q.xy/Q.z/TN*.5+.5;float qz=1./max(near_(w),.02);float df=Q.z-qz;if(df>.06+.035*Q.z&&df<1.7){s*=.55;}}}
 vec3 nl=vec3(N.x,N.y,-N.z);float df=max(dot(nl,-L),0.);vec3 hv=normalize(V-L);float sp=pow(max(dot(nl,hv),0.),42.)*.55;
 col+=vec3(1.,.97,.90)*torch*hot*s*(al*(df*.86+.14)+sp*.35)*44./(6.5+d*d)*min(1.,.22+d*.16);
 // указатель: стекло и свет от строк
 vec2 q=(u-pan.xy)/(pan.zw-pan.xy);float in_=step(0.,q.x)*step(0.,q.y)*step(q.x,1.)*step(q.y,1.)*sst(7.,5.5,z)*step(3.9,z);
 vec3 pl=vec3(-2.43,-.05,4.3)-P;float pd=length(pl);col+=al*vec3(.30,.95,.62)*pnl*.30*max(dot(nl,pl/pd),0.)/(.25+pd*pd)*(1.-in_);
 vec2 ink=texture(T,p).rg;float near2=step(3.9,z),tall=step(asp,1.25);in_*=1.-tall;near2=max(near2,tall);col=mix(col,col*.35+vec3(.004,.006,.006),in_);col+=near2*(ink.r*vec3(.16,1.02,.56)*2.1+ink.g*vec3(.86,.95,1.)*1.0)*pnl;
 // сияние букв в воздухе
 vec3 ga=texture(GA,u).rgb,gb=texture(GB,u).rgb;vec3 gl=ga*.16+gb*.30;col+=gl.r*cI*.8+gl.g*mix(vec3(.86,.95,1.),vec3(.8,.03,.02),sst(frt+.03,frt-.03,u.x))*amp.g+gl.b*cL;
 col+=vec3(1.,.97,.9)*torch*exp(-length((p-tp.xy)*vec2(asp,1.))*5.)*.012*(.7+.6*vn(p*vec2(asp,1.)*5.+t*.3));
 if(tall>.5){float e_=sst(-.02,.10,u.y)*sst(1.02,.90,u.y);col=(col-near2*0.)*e_+(1.-e_)*((ink.r*vec3(.16,1.02,.56)*2.1+ink.g*vec3(.86,.95,1.))*pnl);}vec2 v=uv-.5;col*=1.-dot(v,v)*.9;col=aces(col*1.22);col=pow(col,vec3(1./2.2));col*=fade;col+=(hs(gl_FragCoord.xy+fract(t)*61.)-.5)*.028;o=vec4(col,1.);}`;
// искры: короткие раскалённые чёрточки вдоль скорости
const SPV = `#version 300 es
layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform float asp;out vec2 q;out float e;void main(){vec2 c=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;q=c;e=b.x;vec2 d=vec2(a.z*asp,a.w);float l=length(d);d=l>1e-5?d/l:vec2(0.,1.);vec2 n=vec2(-d.y,d.x);vec2 w=d*c.y*(b.y+l*.011)+n*c.x*b.y;gl_Position=vec4((a.xy+w/vec2(asp,1.))*2.-1.,0.,1.);}`;
const SPF = `#version 300 es
precision highp float;in vec2 q;in float e;out vec4 o;void main(){float k=max(0.,1.-dot(q,q));o=vec4(vec3(1.,.72,.42)*k*k*e+vec3(1.)*pow(k,6.)*e,1.);}`;
export class Sign {
  constructor(g, A) {
    this.g = g; this.exit = 1650; this.P = { pack: g.prog(PACK), glow: g.prog(GLOW), view: g.prog(VIEW), sp: g.prog(SPF, SPV) }; const gl = g.gl, kill = (t) => gl.deleteTexture(t.tex);
    this.S = ST.map((s) => { const im = A[`g-${s}-l`], st = g.texture(im), lt = g.target(im.width, im.height / 4, { half: false }); g.draw(this.P.pack, { A: st }, lt); kill(st); const blur = (w, h, k) => { const a = g.target(w, h), b = g.target(w, h); g.draw(this.P.glow, { A: lt, d: [k / w, 0], first: 1 }, a); g.draw(this.P.glow, { A: a, d: [0, k / h], first: 0 }, b); kill(a); gl.deleteFramebuffer(a.fb); return b; }; return { LT: lt, AL: g.texture(A[`g-${s}-a`]), NR: g.texture(A[`g-${s}-n`]), GA: blur(384, 188, 0.7), GB: blur(128, 62, 0.9) }; });
    this.ink = document.createElement('canvas'); this.ink.width = this.ink.height = 8; this.T = g.texture(this.ink); this.N = 90; this.spr = g.sprites(this.N, 2); this.reset();
  }
  reset() { this.t = 0; this.i = 0; this.o = 0; this.l = 0; this.red = 0; this.fr = 0.52; this.own = 0; this.at = 0; this.phase = 0; this.next = 3.4; this.dark = 0; this.tx = 0.62; this.ty = 0.42; this.torch = 0; this.rush = 0; this.sp = []; this.tk = 0; }
  // кадр кроется по экрану целиком, строки указателя стоят ровно на нём
  cover(asp) { return asp < 1.25 ? [1, PA / asp, 0.5, 0.5 - (0.62 - 0.5) * PA / asp] : asp < PA ? [asp / PA, 1, 0.5, 0.5] : [1, PA / asp, 0.5, 0.53]; }
  place(W, H, el) { const f = this.cover(W / H), X = (u) => ((u - f[2]) / f[0] + 0.5) * W, Y = (v) => (1 - ((v - f[3]) / f[1] + 0.5)) * H, x0 = X(PANEL[0]), x1 = X(PANEL[2]), y0 = Y(PANEL[3]), y1 = Y(PANEL[1]), w = x1 - x0, h = y1 - y0, put = (e, a, b, k) => Object.assign(e.style, { left: x0 + 'px', top: y0 + h * a + 'px', width: w + 'px', height: h * (b - a) + 'px', fontSize: w * k + 'px' }); put(el.querySelector('.go'), 0, 0.58, 0.20); put(el.querySelector('.mon'), 0.58, 1, 0.082); if (W / H < 1.25) { put(el.querySelector('.go'), 0, 1, 1); Object.assign(el.querySelector('.go').style, { left: W * 0.2 + 'px', width: W * 0.6 + 'px', top: H * 0.66 + 'px', height: H * 0.1 + 'px', fontSize: W * 0.095 + 'px' }); Object.assign(el.querySelector('.mon').style, { left: W * 0.2 + 'px', width: W * 0.6 + 'px', top: H * 0.785 + 'px', height: H * 0.07 + 'px', fontSize: W * 0.05 + 'px' }); } const t = el.querySelector('h1'); Object.assign(t.style, { left: X(0.163) + 'px', top: Y(0.868) + 'px', width: X(0.837) - X(0.163) + 'px', height: Y(0.69) - Y(0.868) + 'px' }); }
  layout(W, H, boxes) {
    this.asp = W / H; this.fp = this.cover(this.asp); const c = this.ink, x = c.getContext('2d'), k = Math.min(2, 1800 / W); c.width = Math.round(W * k); c.height = Math.round(H * k); x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.textBaseline = 'alphabetic'; x.globalCompositeOperation = 'lighter';
    const a = boxes[0], b = boxes[1], pass = (blur, al) => { x.filter = blur ? `blur(${blur * k}px)` : 'none'; x.globalAlpha = al; x.fillStyle = x.strokeStyle = '#f00'; x.font = `700 ${a.size}px Golos`; const tw = x.measureText(a.text).width, s = a.size * 0.72, gap = a.size * 0.42, X = a.x + (a.w - tw - gap - s) / 2, Y = a.y + a.h * 0.56; x.fillText(a.text, X + s + gap, Y + a.size * 0.33); x.lineWidth = a.size * 0.13; x.lineJoin = x.lineCap = 'round'; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + s, Y); x.moveTo(X + s * 0.58, Y - s * 0.40); x.lineTo(X + s, Y); x.lineTo(X + s * 0.58, Y + s * 0.40); x.stroke(); x.fillStyle = '#0f0'; x.font = `600 ${b.size}px Golos`; x.textAlign = 'center'; x.fillText(b.text, b.x + b.w / 2, b.y + b.h * 0.42 + b.size * 0.35); x.textAlign = 'left'; x.fillStyle = '#040'; x.fillRect(a.x + a.w * 0.08, b.y - a.h * 0.02, a.w * 0.84, Math.max(1, a.h * 0.012)); };
    pass(0, 1); pass(a.size * 0.16, 0.45); x.filter = 'none'; x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; this.g.refill(this.T, c);
  }
  spark(n, x0, x1, y) { for (let i = 0; i < n && this.sp.length < this.N; i++) { const s = rnd(0.2, 1); this.sp.push({ x: rnd(x0, x1), y: y + rnd(-0.02, 0.05), vx: rnd(-0.32, 0.32) * s / this.asp, vy: rnd(-0.15, 0.55) * s, e: rnd(1.4, 3.4), r: rnd(0.0009, 0.002), fl: rnd(0.10, 0.17) }); } }
  flip(red) { this.own = red; this.at = this.t; const f = this.fp, X = (u) => (u - f[2]) / f[0] + 0.5; this.spark(red ? 8 : 14, X(0.545), X(0.65), (0.70 - f[3]) / f[1] + 0.5); }
  frame(dt, f) {
    const g = this.g, t = (this.t += dt), K = (v, to, r) => v + (to - v) * Math.min(1, dt * r); f.take();
    // ход событий: белое online, потом красное забирает «on», потом гаснет всё, и в темноте кто-то переставляет людей
    const Q = [[0, 0, 3.2], [0, 1, 4.6], [1, 0, 2.6], [1, 1, 4.4], [2, 0, 2.6], [2, 1, 4.4], [3, 1, 4.6]], n = Q.length;
    if (!this.rush && t > this.next) { this.phase++; const [pl, red, len] = Q[this.phase % n], [was] = Q[(this.phase - 1) % n]; if (pl !== was) this.dark = pl === 3 ? 0.62 : pl === 0 ? 1.2 : 0.30; this.next = t + len + this.dark; if (red) this.flip(1); else this.own = 0, this.at = t + this.dark; }
    // тронули вывеску: «on» меняет хозяина
    if (f.tap) { const f_ = this.fp, u = (f.tap[0] - 0.5) * f_[0] + f_[2], v = (f.tap[1] - 0.5) * f_[1] + f_[3]; if (u > 0.16 && u < 0.84 && v > 0.68 && v < 0.89 && !this.rush) { this.flip(this.own ? 0 : 1); this.next = Math.max(this.next, t + 2.4); } f.tap = null; }
    this.dark = Math.max(0, this.dark - dt); if (this.dark <= 0.08 || this.dark > 0.5) { } const pl = this.rush ? (this.rush > 0.3 ? 3 : Q[this.phase % n][0]) : Q[(this.dark > 0.15 ? this.phase + n - 1 : this.phase) % n][0], S = this.S[pl];
    const on = this.dark > 0 ? 0 : 1, hum = 1 + 0.025 * Math.sin(t * 61) + 0.02 * Math.sin(t * 23.7), age = t - this.at, buzz = age < 0.55 && age > 0 ? (Math.sin(age * 15) > -0.35 ? 1 : 0.2) : 1, start = (a) => (t < a ? 0 : t < a + 0.7 ? (Math.sin((t - a) * 16) > -0.2 ? 1 : 0.2) : 1), sick = Math.sin(t * 13.1) * Math.sin(t * 7.3) * Math.sin(t * 3.1) > 0.55 ? 0.35 : 1;
    this.i = K(this.i, on * (this.own ? start(2.2) * buzz * sick : 0.05) , this.own ? 40 : 14); this.o = K(this.o, on * start(0.5) * (0.35 + 0.65 * buzz), 45); this.l = K(this.l, on * start(0.3) * (this.own ? 0.42 : 1), 24); this.fr = this.own ? Math.min(0.69, this.fr + dt * (this.fr < 0.535 ? 0.5 : 0.085) * (0.35 + 1.3 * Math.max(0, Math.sin(t * 7)) )) : Math.max(0.52, this.fr - dt * 0.9); this.red = cl((this.fr - 0.535) / 0.133, 0, 1); if (this.own && this.fr > 0.54 && this.fr < 0.665 && Math.random() < dt * 26) { const f_ = this.fp; this.spark(1, (this.fr - f_[2]) / f_[0] + 0.5, (this.fr - f_[2]) / f_[0] + 0.503, (rnd(0.70, 0.80) - f_[3]) / f_[1] + 0.5); }
    // фонарь сам обводит людей, пока его не взяли пальцем
    const held = f.idle < 2.6 && (f.on || f.moved), scan = [[0.5 + 0.14 * Math.sin(t * 0.43), 0.44 + 0.05 * Math.sin(t * 0.67)], [0.55 + 0.13 * Math.sin(t * 0.5), 0.45 + 0.04 * Math.sin(t * 0.8)], [0.53 + 0.17 * Math.sin(t * 0.55), 0.40 + 0.07 * Math.sin(t * 0.7)], [0.70, 0.50 + 0.03 * Math.sin(t)]][pl]; this.tx = K(this.tx, held ? f.x : scan[0], held ? 14 : 1.5); this.ty = K(this.ty, held ? f.y : scan[1], held ? 14 : 1.5); this.torch = K(this.torch, t < 1.4 ? 0 : held ? 1 : pl === 3 ? 0.85 : 0.5, 6); const jx = 0.004 * Math.sin(t * 2.3) + 0.002 * Math.sin(t * 5.1), jy = 0.004 * Math.sin(t * 1.9 + 1);
    if (this.rush) { this.rush += dt; if (this.rush > 0.3 && this.rush - dt <= 0.3) this.spark(60, 0.4, 0.75, 0.8); this.i = this.rush < 0.3 ? 0 : 0.42 + 0.06 * Math.sin(this.rush * 14); this.o = this.i * 2; this.red = 1; this.fr = 0.69; this.l = 0; this.torch = this.rush < 0.3 ? 0 : 1.25; this.tx = 0.70; this.ty = 0.52; }
    const f_ = this.fp, u = [(this.tx + jx - 0.5) * f_[0] + f_[2], (this.ty + jy - 0.5) * f_[1] + f_[3]], rd = [1, 0.045, 0.03], wh = [0.86, 0.95, 1], oc = rd.map((v, i) => mix(wh[i], v, this.red) * this.o * hum * mix(1, 0.6, this.red)), zoom = this.rush > 0.3 ? 1 + Math.pow((this.rush - 0.3) * 1.25, 2) * 1.5 : 1 + 0.006 * Math.sin(t * 0.5);
    if (window.__skip) return;
    g.draw(this.P.view, { ...S, T: this.T, fp: f_, pan: PANEL, frt: this.fr, amp: [this.i * hum, this.o * hum, this.l * hum], cI: rd.map((v) => v * this.i * hum * 0.55), cO: oc, cL: wh.map((v) => v * this.l * hum), tp: [u[0], u[1], 6.5], sh: [0.010 * Math.sin(t * 0.61) + (this.tx - 0.5) * 0.012, 0.006 * Math.sin(t * 0.83)], asp: this.asp, t, torch: this.torch, pnl: (0.9 + 0.1 * hum) * (this.rush ? Math.max(0, 1 - this.rush * 6) : start(0.1)), zoom, zc: [Math.min(mix(0.5, 0.86, ss(1, 1.5, zoom)), 1 - 0.5 / zoom), 0.5], fade: this.rush ? ss(1.45, 1.05, this.rush) : ss(0, 0.3, t) });
    // искры падают и отскакивают от пола
    const D = this.spr.data; let m = 0; this.sp = this.sp.filter((p) => { p.vy -= 1.9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y < p.fl && p.vy < 0) { p.vy *= -0.34; p.vx *= 0.6; p.e *= 0.6; } p.e *= Math.exp(-dt * 1.7); if (p.e < 0.05) return false; D.set([p.x, p.y, p.vx, p.vy, p.e, p.r, 0, 0], m++ * 8); return true; }); if (m) g.many(this.P.sp, { asp: this.asp }, this.spr, m, null, ['ONE', 'ONE']);
  }
  enter() { this.rush = 0.001; this.dark = 0; }
}
