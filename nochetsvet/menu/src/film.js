// «Снимок». Живой рентген: человек дышит, сердце бьётся. Яркость точки считается так же, как в аппарате: сколько лучей прошло сквозь кость и ткань.
// Мало лучей, картинка шумит и темна; палец добавляет дозу, шум уходит, и становится видно, кто ещё внутри.
import { cl, mix, ss, rnd, NOISE, FILM } from './gl.js';
const TW = 1100, TH = 537, MAXB = 120;
const V2 = `#version 300 es
precision highp float;layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform vec4 cam;uniform float asp;out vec2 q;out float L;flat out vec4 k;void main(){vec2 d=a.zw-a.xy;L=max(length(d),1e-5);vec2 u=d/L,n=vec2(-u.y,u.x);vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);float m=b.x*1.7;q=vec2(mix(-m,L+m,c.x),mix(-m,m,c.y));vec2 w=a.xy+u*q.x+n*q.y;k=b;vec2 s=(w-cam.xy)/vec2(asp,1.)/cam.z;gl_Position=vec4(s*2.,0,1);}`;
// кость: утолщена к суставам, снаружи плотная корка, внутри рыхлая
const F2 = `#version 300 es
precision highp float;in vec2 q;in float L;flat in vec4 k;out vec4 o;void main(){float u=clamp(q.x/L,0.,1.),e=abs(2.*u-1.);float r=k.x*mix(.60,1.,smoothstep(.45,1.,e))*mix(1.,k.w,u);float dx=q.x-clamp(q.x,0.,L);float d=length(vec2(dx*1.25,q.y));float f=2.*sqrt(max(0.,r*r-d*d));float ri=r*.68;float g=2.*sqrt(max(0.,ri*ri-d*d));float R=k.x*1.7;float fl=2.*sqrt(max(0.,R*R-d*d*.9))*.18;o=vec4((f-g*.62)*k.y,fl*k.y,0.,1.);}`;
const SK = `uniform sampler2D S;uniform vec4 cam,at;uniform vec2 jaw;uniform float asp;void main(){vec2 w=(uv-.5)*vec2(asp,1.)*cam.z+cam.xy-at.xy;float c=cos(at.w),s=sin(at.w);w=mat2(c,s,-s,c)*w/at.z;vec2 t=w/vec2(.186,.276)+vec2(.5,.572);vec2 j=w-vec2(0.,-.02);j.y+=jaw.x;j.y*=1.-jaw.x*1.2;vec2 t2=(j+vec2(0.,-.02))/vec2(.186,.276)+vec2(.5,.572);float a=0.,b=0.;if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.)a=texture(S,t).r;if(t2.x>0.&&t2.x<1.&&t2.y>0.&&t2.y<1.)b=texture(S,t2).g;o=vec4((a*a+b*b)*.060*at.z*jaw.y,0.,0.,1.);}`;
const DOSE = `uniform sampler2D A;uniform vec2 f,g;uniform float on,dt,asp;void main(){float a=texture(A,uv).r;vec2 p=(uv-f)*vec2(asp,1.),d=(g-f)*vec2(asp,1.);float k=clamp(dot(p,d)/max(dot(d,d),1e-6),0.,1.);p-=d*k;float w=exp(-dot(p,p)/.021);a+=dt*on*w*3.2*(1.-a);a*=exp(-dt*.33);o=vec4(a);}`;
const VIEW = `uniform sampler2D Bn,So,C,D,T;uniform vec4 cam;uniform float asp,t,br,beat,lit,tick,shut,gone;uniform vec2 tb;uniform vec3 hit;${NOISE}${FILM}
float in_(vec2 q){vec2 a=smoothstep(vec2(-.002,-.002),vec2(.006,.006),q)*smoothstep(vec2(1.002,1.002),vec2(.994,.994),q);return a.x*a.y;}
vec2 tc(vec2 w){return vec2((w.x+.28)/.56,(w.y+.255)/.35);}
float mu(vec2 w,float sharp){
 float sx=clamp(w.x/.14,-1.25,1.25),low=smoothstep(.02,-.20,w.y);vec2 rb=vec2(sx*.0042*low,.0034*(.35+.65*abs(sx)))*br;
 vec2 qr=tc(w-rb),qs=tc(w),qv=tc(w-rb*.55);float R=texture(Bn,qr).r,G=texture(Bn,qs).g,V=texture(Bn,qv).b;R=R*R*.036;G=G*G*.060;V=V*V*.0105;
 vec2 hc=vec2(.018,-.178),h=w-hc;float sq=1.+beat*(.055+.03*smoothstep(0.,.05,-h.y));h*=sq;h.x+=beat*.0016;float H=texture(So,tc(hc+h-vec2(0.,-.004*br))).r;H=H*H*.045;
 vec2 ql=tc(w+vec2(0.,.0095*br*smoothstep(-.10,-.25,w.y))-rb*.4);float S=texture(So,tc(w-vec2(sx*.0026*br*low,0.))).g,A=texture(So,ql).b;S=S*S*.30;A=A*A*.16*(1.+.05*br);
 float soft=max(0.,S-A+H);float ok=in_(qs);return (soft*9.0+(R*1.05+G)*44.+V*27.*smoothstep(.0,.06,A))*ok;}
void main(){vec2 w=(uv-.5)*vec2(asp,1.)*cam.z+cam.xy;
 // толчок изнутри сдвигает всё
 vec2 hv=w-hit.xy;w-=hv*hit.z*exp(-dot(hv,hv)*900.)*.35;
 float dose=texture(D,uv).r;float m=mu(w,0.);vec4 c=texture(C,uv);vec2 e=vec2(1.5/${TW}.,0.);float see=gone*(.80+.55*dose);float mc=(c.r*96.+c.g*10.)*see*smoothstep(-.254,-.248,w.y);m+=mc;
 vec2 tu=uv;float L=texture(T,tu).r;float lead=L*3.6;
 // мягкая тень букв: свинец лежит на кассете, край чуть размыт
 float I=exp(-m*mix(.60,.78,dose))*(1.-.96*clamp(L,0.,1.));float field=1.;
 // шум счёта лучей: чем меньше их дошло, тем он сильнее
 float N=mix(190.,2600.,dose);vec2 gp=gl_FragCoord.xy;float ph=(hs(gp+tick*17.3)+hs(gp+tick*29.1+5.)+.8*vn(gp*.55+tick*13.7)+.8*vn(gp*.55-tick*9.1+40.)-1.8)*1.05;float In=max(I+ph*sqrt(max(I,.002)/N)*1.0,.0004);
 float od=clamp(1.-pow(In,.80)*1.045,0.,1.);float v=pow(od,mix(1.72,1.48,dose))*(1.24+.20*dose);v=mix(v,1.06,clamp(L*.94,0.,1.));
 // негатоскоп: две трубки за матовым стеклом
 float box=.86+.14*cos((uv.x-.5)*9.)*.35-.34*dot(uv-.5,uv-.5)*1.5;vec3 base=vec3(.0021,.0027,.0036),hi=vec3(.84,.935,1.);vec3 col=base*(1.4+.5*box)+hi*v*v*(.62+.38*v)*box*1.05;
 col+=hi*dose*.006;col*=lit;float gr=fbm(uv*vec2(asp,1.)*420.)-.47;col*=1.+gr*.10;
 col*=1.-.0;col=aces(col*1.12);col=pow(col,vec3(1./2.2));col+=(hs(gl_FragCoord.xy+fract(t)*61.)-.5)*.016;o=vec4(col,1.);}`;
const J = (a, n, l) => [a[0] + Math.cos(n) * l, a[1] + Math.sin(n) * l];
export class Film {
  constructor(g, A) {
    this.g = g; this.exit = 1500; this.Bn = g.texture(A['x-bone']); this.So = g.texture(A['x-soft']); this.Sk = g.texture(A['x-skull'], { mip: true }); this.C = g.target(TW, TH); this.D = g.pair(160, 78); this.S = g.sprites(MAXB, 2); this.P = { bone: g.prog(F2, V2), sk: g.prog(SK), dose: g.prog(DOSE), view: g.prog(VIEW) }; this.ink = document.createElement('canvas'); this.ink.width = 16; this.ink.height = 16; this.T = g.texture(this.ink);
    // руки: корень за диафрагмой, длины костей, куда гнётся локоть, за какое ребро держится
    this.arms = [{ r: [0.004, -0.285], a: 0.128, b: 0.122, s: 1, w: [[-0.088, -0.118], [-0.070, -0.060], [-0.105, -0.165]], k: 1 }, { r: [0.046, -0.282], a: 0.118, b: 0.124, s: -1, w: [[0.100, -0.140], [0.082, -0.078], [0.112, -0.190]], k: 1 }, { r: [-0.030, -0.288], a: 0.085, b: 0.088, s: 1, w: [[-0.112, -0.205], [-0.090, -0.172]], k: 0.82 }, { r: [0.066, -0.286], a: 0.080, b: 0.080, s: -1, w: [[0.118, -0.232], [0.106, -0.205]], k: 0.8 }]; this.reset();
  }
  reset() { this.t = 0; this.lit = 0; this.ph = 0; this.beat = 0; this.out = 0; this.tickT = 0; this.tick = 0; this.hit = [0, 0, 0]; this.sk = [0.012, -0.36, 0, 0]; this.jaw = 0; this.rush = 0; for (const a of this.arms) Object.assign(a, { h: [a.r[0], a.r[1] - 0.06], v: [0, 0], i: 0, n: rnd(2, 6), c: 1, j: rnd(9), sp: 0 }); const gl = this.g.gl; for (let i = 0; i < 2; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.D.r.fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); this.D.swap(); } }
  layout(W, H, boxes) {
    this.asp = W / H; const tall = H > W; this.cam = tall ? [0.006, -0.18, 0.40 / this.asp * 0.78, 0] : [0, -0.103, 0.300, 0]; if (!tall) this.cam[0] = -(0.66 - 0.5) * this.asp * this.cam[2]; else this.cam[1] = -0.08 - 0.035 * (1 / this.asp - 1);
    const c = this.ink, x = c.getContext('2d'), k = Math.min(2, 1800 / W); c.width = Math.round(W * k); c.height = Math.round(H * k); x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; const fam = '"Sofia Sans Condensed"', b = boxes.title; x.font = `800 200px ${fam}`; let z = 200 * b.w / x.measureText('infection.online').width; z = Math.min(z, b.h / 0.86); x.font = `800 ${z}px ${fam}`; x.filter = `blur(${0.55 * k}px)`; x.fillText('infection.online', b.x, b.y + z * 0.74);
    for (const q of Object.values(boxes)) if (q.text) { x.font = `${q.ring ? 800 : 700} ${q.size}px ${fam}`; x.fillText(q.text, q.x, q.y + q.h / 2 + q.size * 0.345); if (q.on) x.fillRect(q.x, q.y + q.h / 2 + q.size * 0.52, q.w, Math.max(3, q.size * 0.1)); if (q.ring) { x.lineWidth = 4; x.strokeStyle = '#fff'; x.strokeRect(q.x - q.size * 0.55, q.y - q.size * 0.06, q.w + q.size * 1.1, q.h + q.size * 0.12); } } x.filter = 'none'; this.g.refill(this.T, c);
  }
  world(x, y) { return [(x - 0.5) * this.asp * this.cam[2] + this.cam[0], (y - 0.5) * this.cam[2] + this.cam[1]]; }
  arm(a, dt, goal, near) {
    const t = this.t, D = this.S.data, put = (p, q, r, d, tp = 1) => { if (this.n >= MAXB) return; D.set([p[0], p[1], q[0], q[1], r, d, 0, tp], this.n++ * 8); }, K = a.k;
    // рука идёт рывками, как насекомое: замерла, рванула, замерла
    a.n -= dt; if (a.n < 0) { a.n = rnd(1.6, 4.6); if (!near) a.i = (a.i + 1) % a.w.length; a.tw = rnd(-1, 1); } const g = near ? goal : a.w[a.i], jit = 0.0012 * Math.sin(t * 9 + a.j) * Math.sin(t * 2.3 + a.j); let gx = mix(a.r[0], g[0], this.up(a)) + jit, gy = mix(a.r[1] - 0.06, g[1], this.up(a)) + jit; const pull = near ? 62 : 34, damp = near ? 11 : 9; a.v[0] += ((gx - a.h[0]) * pull - a.v[0] * damp) * dt; a.v[1] += ((gy - a.h[1]) * pull - a.v[1] * damp) * dt; a.h[0] += a.v[0] * dt; a.h[1] += a.v[1] * dt;
    let dx = a.h[0] - a.r[0], dy = a.h[1] - a.r[1], d = Math.hypot(dx, dy), A = a.a, B = a.b; const mx = (A + B) * 0.985; let root = a.r; if (d > mx) { const f = (d - mx) / d; root = [a.r[0] + dx * f, a.r[1] + dy * f]; dx = a.h[0] - root[0]; dy = a.h[1] - root[1]; d = mx; } const sh = mix(0.72, 1, cl(d / mx)); A *= sh; B *= sh; d = Math.max(d, Math.abs(A - B) + 1e-4); const th = Math.atan2(dy, dx), al = Math.acos(cl((A * A + d * d - B * B) / (2 * A * d), -1, 1)), el = J(root, th + al * a.s, A), fa = Math.atan2(a.h[1] - el[1], a.h[0] - el[0]);
    put(root, el, 0.0058 * K, 1.15, 0.9); const nx = -Math.sin(fa), ny = Math.cos(fa), o1 = 0.0030 * K, o2 = 0.0040 * K; put([el[0] + nx * o1, el[1] + ny * o1], [a.h[0] + nx * o2, a.h[1] + ny * o2], 0.0036 * K, 1.15, 1.15); put([el[0] - nx * o1, el[1] - ny * o1], [a.h[0] - nx * o2, a.h[1] - ny * o2], 0.0031 * K, 1.1, 0.85);
    // запястье и пальцы: сжимаются на ребре, раскрываются навстречу
    const open = near ? ss(0.10, 0.02, Math.hypot(goal[0] - a.h[0], goal[1] - a.h[1])) : 0; a.c += ((near ? 0.16 + 0.10 * Math.sin(t * 3.1) : 0.72 + 0.20 * Math.sin(t * 0.9 + a.j)) - a.c) * Math.min(1, dt * 3.5); a.sp += ((near ? 0.34 : 0.19) - a.sp) * Math.min(1, dt * 3); const aim = fa + (a.tw || 0) * 0.18, W = a.h; for (let i = 0; i < 6; i++) { const p = J(W, aim + (i % 3 - 1) * 0.9, (0.004 + (i > 2 ? 0.0058 : 0)) * K), q = J(p, aim + (i % 3 - 1) * 0.3, 0.0022 * K); put(p, q, 0.0026 * K, 0.9); }
    for (let f = 0; f < 5; f++) { const th_ = f === 4, sp = th_ ? a.s * 1.05 : (f - 1.5) * a.sp, m0 = J(W, aim + (th_ ? a.s * 0.9 : (f - 1.5) * 0.24), 0.0105 * K); let an = aim + sp * (th_ ? 1 : 0.72), p = J(m0, an, (th_ ? 0.016 : 0.029) * K); put(m0, p, 0.0022 * K, 1.25, 1.05); const Ls = th_ ? [0.020, 0.018] : [0.027, 0.0215, 0.017]; const wig = Math.sin(t * (near ? 4.2 : 1.7) + f * 1.1 + a.j) * 0.10; for (let j = 0; j < Ls.length; j++) { const c = a.c * (0.75 + 0.3 * j) + wig, fs = Math.max(0.32, Math.cos(c * 1.15)); an += (th_ ? -a.s : a.s * 0.55) * c * 0.42 + (f - 1.5) * 0.02; const q = J(p, an, Ls[j] * K * fs); put(J(p, an, 0.0011), q, (0.00205 - j * 0.00032) * K, 1.35 / Math.sqrt(fs), j === Ls.length - 1 ? 0.35 : 0.88); p = q; } }
  }
  up(a) { return ss(3.2 + this.arms.indexOf(a) * 1.1, 5.4 + this.arms.indexOf(a) * 1.3, this.t); }
  frame(dt, f) {
    const g = this.g, t = (this.t += dt), asp = this.asp; const segs = f.take(); this.lit += ((t < 0.35 ? 0 : t < 1.15 ? (Math.sin(t * 43) * Math.sin(t * 17) > 0.1 ? 0.9 : 0.06) : 1 + 0.012 * Math.sin(t * 11)) - this.lit) * Math.min(1, dt * 26);
    // сердце: два толчка и пауза. Чем ближе чужое, тем чаще
    const near = f.idle < 4 && t > 4, rate = mix(1.15, near ? 2.1 : 1.45, ss(4, 9, t)); this.ph = (this.ph + dt * rate) % 1; const p = this.ph, beat = Math.exp(-(((p - 0.12) / 0.055) ** 2)) + 0.45 * Math.exp(-(((p - 0.33) / 0.06) ** 2)); this.beat += (beat - this.beat) * Math.min(1, dt * 30); const br = Math.sin(t * (near ? 2.3 : 1.45) - 0.6) * 0.5 + 0.5; this.tickT += dt; if (this.tickT > 1 / 15) { this.tickT = 0; this.tick = (this.tick + 1) % 97; }
    const go = this.world(f.x, f.y); let best = null, bd = 9; for (const a of this.arms) { const d = Math.hypot(go[0] - a.r[0], go[1] - a.r[1]) / a.k; if (d < bd && d < (a.a + a.b) * 1.35) { bd = d; best = a; } } this.n = 0; for (const a of this.arms) { const second = near && a !== best && Math.hypot(go[0] - a.h[0], go[1] - a.h[1]) < 0.07; this.arm(a, dt, a === best ? [go[0] - 0.0 + (a.r[0] - go[0]) * 0.13, go[1] + (a.r[1] - go[1]) * 0.13] : go, near && (a === best || second)); }
    // голова поднимается из-за печени, косится на палец
    const rise = ss(8.5, 15, t); let tx = near ? cl(go[0] * 0.55, -0.075, 0.07) : -0.052 + 0.018 * Math.sin(t * 0.23), ty = mix(-0.36, near ? cl(go[1] - 0.035, -0.205, -0.105) : -0.178 + 0.012 * Math.sin(t * 0.37), rise); if (this.rush) { tx = this.cam[0] * 0.3 - 0.01; ty = -0.105 - 0.02 * this.rush; } this.sk[0] += (tx - this.sk[0]) * Math.min(1, dt * (this.rush ? 5 : 1.5)); this.sk[1] += (ty - this.sk[1]) * Math.min(1, dt * (this.rush ? 5 : 1.3)); this.sk[2] = mix(this.sk[2], cl((this.sk[0] - go[0]) * (near ? -2.2 : 0.4), -0.35, 0.35) + 0.05 * Math.sin(t * 0.7), Math.min(1, dt * 2)); this.jaw += ((near && f.on ? 0.030 : 0.006 + 0.006 * Math.max(0, Math.sin(t * 0.8))) + this.rush * 0.03 - this.jaw) * Math.min(1, dt * 5);
    const cam = this.cam, gl = g.gl; g.draw(this.P.sk, { S: this.Sk, cam, asp, at: [this.sk[0], this.sk[1], 0.58 + this.rush * 0.9, this.sk[2]], jaw: [this.jaw, rise] }, this.C); g.many(this.P.bone, { cam, asp }, this.S, this.n, this.C, ['ONE', 'ONE']);
    const s = segs.length ? segs : f.on ? [[f.x, f.y, f.x, f.y]] : [[f.x, f.y, f.x, f.y]], q = s.at(-1); g.draw(this.P.dose, { A: this.D.r, f: [s[0][0], s[0][1]], g: [q[2], q[3]], on: f.on || segs.length ? 1 : f.idle < 1.2 ? 0.5 : 0, dt, asp }, this.D.w_); this.D.swap();
    this.hit[2] *= Math.exp(-dt * 6); if (this.rush) this.rush = Math.min(1, this.rush + dt * 1.6);
    g.draw(this.P.view, { Bn: this.Bn, So: this.So, C: this.C, D: this.D.r, T: this.T, cam, asp, t, br, beat: this.beat, lit: this.lit, tick: this.tick, gone: 1, hit: this.hit, tb: [0, 0] });
  }
  enter() { this.rush = 0.01; this.t = Math.max(this.t, 16); this.hit = [this.sk[0], this.sk[1], 1]; }
}
