// «Простыня». Белая больничная ткань во весь экран. Она живёт по законам ткани: натянута, имеет вес, колышется, ложится на то, что под ней.
// Ничего не нарисовано поверх: имя проступает, потому что буквы давят снизу; лицо видно, потому что ткань на него натянулась.
import { cl, mix, ss, rnd, NOISE, FILM } from './gl.js';
// сетка ткани: столько-то узлов на экран, клетка всегда квадратная, при любом повороте планшета
const CELLS = 180000, FINE = 577000, LIGHT = 153000, grid = (n, asp) => [Math.round(Math.sqrt(n * asp)), Math.round(Math.sqrt(n / asp))];
// что лежит под тканью: лицо, две кисти, буквы. Высота в долях высоты экрана
const OBST = `uniform sampler2D Fc,Hn,Tt;uniform float asp,lift[17],jaw,tx0,tx1;uniform vec4 fa,h0,h1;uniform vec2 fr;uniform vec3 z;uniform float tk;
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c)*p;}
float smx(float a,float b,float k){float h=clamp(.5+.5*(a-b)/k,0.,1.);return mix(b,a,h)+k*h*(1.-h);}
float hand(vec2 p,vec4 h,float zz,float m){vec2 q=rot(p-h.xy,h.w)/h.z;q.x*=m;q+=.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return -.2;float a=texture(Hn,q).r;return a<.004?-.2:(a*.125-.125)*h.z/.55+zz;}
void main(){vec2 p=uv*vec2(asp,1.);float o_=-.25,le=0.;
 vec2 q=rot(p-fa.xy,fa.w)/fa.z;q/=vec2(.8,1.);q.x+=fr.x*.10*(1.-4.*q.x*q.x);vec2 t=q+vec2(.5,.52);if(t.x>0.&&t.y>0.&&t.x<1.&&t.y<1.){vec2 u=t;float m=smoothstep(.56,.28,u.y);u.y+=(1.-jaw)*-.030*m;float a=texture(Fc,u).r;if(a>.02)o_=max(o_,(a-1.)*.42*fa.z+z.x+fr.x*(t.x-.5)*.10+fr.y*(t.y-.6)*.16);}
 o_=max(o_,hand(p,h0,z.y,1.));o_=max(o_,hand(p,h1,z.z,-1.));
 float L=texture(Tt,uv).r;if(L>.002){float i=clamp((uv.x-tx0)/(tx1-tx0),0.,1.)*16.;int k=int(i);float l=mix(lift[k],lift[min(k+1,16)],fract(i));float y=((L-1.)*.040+.046*l-.04*(1.-l))*tk;if(y>o_){o_=y;le=L*l;}}
 o=vec4(o_,le,0.,1.);}`;
// ткань: волна с трением, вес, вдох и выдох, палец давит сверху
const CLOTH = `uniform sampler2D A,O;uniform float asp,dt,air,on;uniform vec2 f,m;uniform vec3 tap;
void main(){vec2 p=1./vec2(textureSize(A,0));vec4 c=texture(A,uv);float l=texture(A,uv-vec2(p.x,0.)).r,r=texture(A,uv+vec2(p.x,0.)).r,b=texture(A,uv-vec2(0.,p.y)).r,t=texture(A,uv+vec2(0.,p.y)).r;float h=c.r,v=c.g,ob=texture(O,uv).r,le=texture(O,uv).g;
 float lap=l+r+b+t-4.*h;vec2 q=uv*vec2(asp,1.),d=(uv-m)*vec2(asp,1.);float mouth=exp(-dot(d,d)*260.);
 float a=lap*.92-h*.0024-.000016-v*.085+air*mouth*.0009;v+=a*dt;h+=v*dt;if(h<-.004)h=mix(h,-.004,.14);
 vec2 g=(uv-f)*vec2(asp,1.);float r2=dot(g,g),bowl=-.050*on+r2*9.;if(on>.01&&bowl<h){h=mix(h,max(bowl,ob-.012),.5*on);v*=.5;}
 vec2 k=(uv-tap.xy)*vec2(asp,1.);v-=tap.z*.0045*exp(-dot(k,k)*420.);
 if(h<ob){v=max(v,(ob-h)*.35);h=mix(h,ob,.72);}
 vec2 e=min(uv,1.-uv);h*=smoothstep(0.,.012,min(e.x*asp,e.y));o=vec4(h,v,le*smoothstep(.012,.002,h-ob),clamp(1.-(h-ob)*90.,0.,1.));}`;
// высота хранится в 16 битах: старший и младший байт
const UNPK = `uniform sampler2D A;void main(){ivec2 s=textureSize(A,0);vec4 q=texelFetch(A,min(ivec2(uv*vec2(s)),s-1),0);o=vec4((q.r*65280.+q.g*255.)/65535.);}`;
// как лежит сама простыня: длинные мягкие складки и заломы от утюга, сложенная вчетверо. Считается один раз
const FOLD = `uniform float asp;uniform vec4 F[16],K[16];${NOISE}
void main(){vec2 p=uv*vec2(asp,1.);p+=(vec2(fbm(p*2.3),fbm(p*2.3+31.))-.47)*.085;float h=0.;
 for(int i=0;i<16;i++){vec2 a=F[i].xy*vec2(asp,1.),d=F[i].zw*vec2(asp,1.)-a;float L=length(d);d/=L;vec2 q=p-a;float s=dot(q,d)/L;float c=dot(q,vec2(-d.y,d.x))-K[i].x*4.*s*(1.-s);float w=K[i].y*(.55+.45*smoothstep(0.,.6,s));float u=c/w;u*=u<0.?1.5:.62;float tp=smoothstep(-.05,.30,s)*smoothstep(1.05,.55,s);h+=K[i].z*tp*exp(-u*u)-K[i].z*.34*tp*exp(-(u-1.9)*(u-1.9)*.5);}
 vec2 g=uv*vec2(asp,1.);g+=(vec2(vn(g*5.),vn(g*5.+7.))-.5)*.006;float cr=0.;for(int i=0;i<3;i++){float x=abs(g.x-asp*(.23+.29*float(i)));cr+=(mod(float(i),2.)<.5?1.:-1.)*exp(-x/.011)*.0016;}for(int i=0;i<2;i++){float y=abs(g.y-(.345+.36*float(i)));cr+=(i<1?-1.:1.)*exp(-y/.011)*.0015;}
 h+=(fbm(uv*vec2(asp,1.)*3.1+4.)-.47)*.020;o=vec4(h+cr*(.5+.7*vn(g*4.)),0.,0.,1.);}`;
// сборки: ткань собирается вдоль натяжения. Шум тянется по склону, от каждой вершины расходятся лучи
const WRIN = `uniform sampler2D A,Fo;uniform float asp;${NOISE}
void main(){vec2 p=1./vec2(textureSize(A,0));float s=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){float w=(2.-abs(float(i)))*(2.-abs(float(j)))/16.;s+=texture(A,uv+vec2(i,j)*p).r*w;}
 vec2 w=p*6.;vec2 G=vec2(texture(A,uv+vec2(w.x,0.)).r-texture(A,uv-vec2(w.x,0.)).r,texture(A,uv+vec2(0.,w.y)).r-texture(A,uv-vec2(0.,w.y)).r)/p.y/12.;float sl=length(G);vec2 dir=sl>1e-5?G/sl:vec2(1.,0.);
 vec2 q=uv*vec2(asp,1.);float n=0.,n2=0.,W=0.;for(int i=-4;i<=4;i++){vec2 u=q+dir*float(i)*.019;float k=1.-abs(float(i))/5.;n+=vn(u*24.)*k;n2+=vn(u*47.+9.)*k;W+=k;}n=n/W-.5;n2=n2/W-.5;float rg=(1.-abs(n)*5.)*.68+(1.-abs(n2)*5.)*.32;
 float am=smoothstep(.015,.20,sl)*(1.-smoothstep(.6,1.4,sl)*.6);float ct=texture(A,uv).a;am*=1.-ct*.85;float fo=texture(Fo,uv).r,calm=1./(1.+sl*sl*40.);
 o=vec4(s+max(rg,-.3)*am*.0072+fo*calm*(1.-ct*.7),s,ct,texture(A,uv).b);}`;
// плавно увеличить высоту до чёткости экрана: кубический сплайн, иначе видна сетка
const UP = `uniform sampler2D A;void main(){vec2 R=vec2(textureSize(A,0)),x=uv*R-.5,i=floor(x),f=x-i;vec2 a=f*f*f/6.,w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=2./3.-.5*f*f*(2.-f),w3=a,w2=1.-w0-w1-w3;vec2 g0=w0+w1,g1=w2+w3;vec2 h0=(i-.5+w1/g0)/R,h1=(i+1.5+w3/g1)/R;o=(texture(A,h0)*g0.x+texture(A,vec2(h1.x,h0.y))*g1.x)*g0.y+(texture(A,vec2(h0.x,h1.y))*g0.x+texture(A,h1)*g1.x)*g1.y;}`;
const SHAD = `uniform sampler2D W;uniform float asp;uniform vec3 L;void main(){float h=texture(W,uv).r;vec2 d=(L.xy-uv*vec2(asp,1.));float D=length(d);d=d/D/vec2(asp,1.);float sl=L.z/D;float s=1.;for(int i=1;i<=10;i++){float k=float(i)*float(i)*.0023+.004;float q=texture(W,uv+d*k).r-h-k*sl;s=min(s,1.-clamp(q/(k*.16+.0015),0.,1.));}float a=0.;for(int i=0;i<8;i++){float t=float(i)*2.4,r=.006+.0068*float(i);vec2 e=vec2(cos(t),sin(t))*r;a+=clamp((texture(W,uv+e/vec2(asp,1.)).r-h)/r*.85,0.,1.);}o=vec4(s,1.-a/8.*1.25,h,1.);}`;
const VIEW = `uniform sampler2D W,S,T;uniform vec3 L,bl3;uniform float asp,t,lit,key_;${NOISE}${FILM}
void main(){vec2 q=uv*vec2(asp,1.);vec2 p=1./vec2(textureSize(W,0));vec4 w=texture(W,uv);float h=w.r;
 vec2 g=vec2(texture(W,uv+vec2(p.x,0.)).r-texture(W,uv-vec2(p.x,0.)).r,texture(W,uv+vec2(0.,p.y)).r-texture(W,uv-vec2(0.,p.y)).r)/p.y/2.;
 // полотняное переплетение: неровная нить вдоль и поперёк
 float a1=vn(vec2(q.x*620.,q.y*46.)),a2=vn(vec2(q.x*46.,q.y*620.));float weave=(a1+a2-1.);vec2 wn=vec2(a1-.5,a2-.5)*.11;vec3 n=normalize(vec3(-g*1.05+wn,1.));
 vec3 l=vec3(L.xy-q,L.z);float D=length(l);l/=D;vec4 s=texture(S,uv);float sh=mix(1.,smoothstep(.0,.9,s.r),.80),ao=clamp(s.g,0.,1.);float nl=dot(n,l),df=max(0.,(nl+.12)/1.12);
 float fall=1.15/(.34+D*D*1.55);vec3 key=vec3(1.,.985,.955)*df*sh*fall*1.12*key_;vec3 sky=vec3(.50,.60,.72)*(.5+.5*n.y*.6+.2)*ao*.075;vec3 bounce=vec3(.9,.92,.95)*max(0.,dot(n,normalize(vec3(-l.xy,.5))))*.045*ao;
 // сквозь ткань чуть темнеет то, чего она касается
 float ct=w.b;vec3 alb=vec3(.845,.850,.845)*(1.+weave*.075);alb=mix(alb,alb*vec3(.86,.825,.81),ct*.8);alb=mix(alb,alb*vec3(.50,.50,.53),smoothstep(.25,.8,w.a)*.85);
 // кровь впиталась: край гуще, ткань темнеет и липнет
 float bl=0.;if(bl3.z>.001){vec2 d=q-bl3.xy;float R=bl3.z;float e=length(d)+(fbm(q*7.)-.47)*.52*min(R,.5)+(fbm(vec2(q.x*60.,q.y*17.))-.47)*.07*min(R,.4)-h*.25;bl=smoothstep(R,R*.93-.006,e);float rim=bl*smoothstep(R*.80-.01,R*.95,e);vec3 red=mix(vec3(.30,.005,.006),vec3(.085,.0012,.002),smoothstep(R,0.,e));red=mix(red,vec3(.16,.002,.003),rim*.6);alb=mix(alb,red*(1.+weave*.2),bl);}
 // клеймо прачечной: краска в ткани, едет вместе с ней
 vec2 tu=uv+n.xy*h*.10/vec2(asp,1.);float ink=texture(T,tu).r;ink*=.86+.28*vn(q*210.)*step(.02,ink);ink*=mix(.62,1.,smoothstep(-.55,-.05,weave));alb=mix(alb,vec3(.020,.022,.026),clamp(ink,0.,1.)*.95);
 vec3 col=alb*(key+sky+bounce);vec3 hv=normalize(l+vec3(0.,0.,1.));float sp=pow(max(0.,dot(n,hv)),mix(14.,70.,bl));col+=sp*sh*fall*mix(.022,.22,bl)*vec3(1.);
 // тонкая ткань просвечивает на гребнях
 col+=vec3(.9,.86,.80)*pow(clamp(1.-abs(nl),0.,1.),3.)*.018*fall;vec2 v=uv-.5;col*=1.-dot(v*vec2(1.,1.1),v)*1.5;col*=lit;col=aces(col*1.02);col=pow(col,vec3(1./2.2));col+=(hs(gl_FragCoord.xy+fract(t)*61.)-.5)*.020;o=vec4(col,1.);}`;
export class Sheet {
  constructor(g, A) {
    this.g = g; this.exit = 1700; const U = g.prog(UNPK), big = (q, w, h) => { const t = g.texture(q), o = g.target(w, h); g.draw(U, { A: t }, o); return o; }; this.Fc = big(A['s-face'], 320, 400); this.Hn = big(A['s-hand'], 256, 256);  this.P = { ob: g.prog(OBST), cloth: g.prog(CLOTH), fold: g.prog(FOLD), up: g.prog(UP), wr: g.prog(WRIN), sh: g.prog(SHAD), view: g.prog(VIEW) };
    this.ink = document.createElement('canvas'); this.ink.width = this.ink.height = 8; this.T = g.texture(this.ink); this.let = document.createElement('canvas'); this.let.width = this.let.height = 8; this.Tt = g.texture(this.let); this.size(2); this.reset();
  }
  size(asp) {
    const g = this.g, gl = g.gl, [w, h] = grid(CELLS, asp); if (this.gw === w && this.gh === h) return; if (this.C) { this.C.free(); for (const t of [this.Fo, this.R, this.O, this.W, this.S]) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); } } this.gw = w; this.gh = h;
    this.Fo = g.target(w, h); this.R = g.target(w, h); this.O = g.target(w, h); this.C = g.pair(w, h); this.W = g.target(...grid(FINE, asp)); this.S = g.target(...grid(LIGHT, asp)); this.let.width = w; this.let.height = h;
  }
  reset() { this.t = 0; this.lit = 0; this.fx = 0.5; this.fy = 0.64; this.fz = -0.3; this.fw = 0; this.jaw = 0; this.turn = [0, 0]; this.fs = 1; this.hands = [{ x: 0.2, y: 0.5, z: -0.3, s: 0.5, a: 0.25 }, { x: 0.8, y: 0.5, z: -0.3, s: 0.5, a: -0.25 }]; this.on = 0; this.tap = [0, 0, 0]; this.rush = 0; const gl = this.g.gl; for (const P of [this.C]) for (let i = 0; i < 2; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, P.r.fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); P.swap(); } }
  layout(W, H, boxes) {
    this.asp = W / H; this.tall = H > W; this.size(W / H); const GW = this.gw, GH = this.gh, c = this.ink, x = c.getContext('2d'), k = Math.min(2, 1800 / W); c.width = Math.round(W * k); c.height = Math.round(H * k); x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; x.filter = `blur(${0.4 * k}px)`;
    for (const q of Object.values(boxes)) if (q.text) { x.font = `${q.ring ? 800 : 700} ${q.size}px Golos`; const L = q.lines || [q.text]; L.forEach((v, i) => x.fillText(v, q.x, q.y + q.h * (i + 0.5) / L.length + q.size * 0.35)); if (q.ring) { x.lineWidth = Math.max(3, q.size * 0.085); x.strokeStyle = '#fff'; const px = q.size * 0.52, py = q.size * 0.10; x.beginPath(); x.roundRect(q.x - px, q.y - py, q.w + px * 2, q.h + py * 2, q.size * 0.22); x.stroke(); } } x.filter = 'none'; this.g.refill(this.T, c);
    // буквы под тканью: края скруглены, как у вырезанных из доски
    const b = boxes.title, l = this.let, y = l.getContext('2d'); y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'source-over'; y.fillStyle = '#000'; y.fillRect(0, 0, GW, GH); let z = 200; y.font = `800 ${z}px "Sofia Sans Condensed"`; y.letterSpacing = '8px'; z = Math.min(z * b.w / y.measureText('infection.online').width, b.h * 1.28); const q = document.createElement('canvas'); q.width = GW; q.height = GH; const d = q.getContext('2d'); d.setTransform(GW / W, 0, 0, GH / H, 0, 0); d.fillStyle = '#fff'; d.font = `800 ${z}px "Sofia Sans Condensed"`; d.letterSpacing = `${z * 0.04}px`; d.textAlign = 'center'; d.fillText('infection.online', b.x + b.w / 2, b.y + b.h / 2 + z * 0.27); y.globalCompositeOperation = 'lighter'; this.tk = cl(z / H / 0.22, 0.3, 1); for (const [r, a] of [[0.6, 0.62], [1.6, 0.38]]) { y.filter = `blur(${r}px)`; y.globalAlpha = a; y.drawImage(q, 0, 0); } y.filter = 'none'; y.globalAlpha = 1; this.g.refill(this.Tt, l); this.tb = [b.x / W, (b.x + b.w) / W]; const F = [[.03,.98,.30,.52,.05,.030,.011],[.16,1.02,.35,.60,-.03,.020,.008],[.00,.62,.24,.40,.03,.026,.009],[.97,1.02,.74,.55,-.05,.032,.011],[1.02,.80,.70,.47,.03,.022,.008],[.86,.99,.69,.74,.02,.017,.006],[.02,.30,.34,.20,-.04,.028,.008],[.99,.34,.72,.24,.04,.026,.008],[.42,1.03,.47,.70,.02,.020,.007],[.60,1.03,.55,.72,-.02,.016,.006],[.06,.10,.44,.04,.02,.024,.007],[.95,.09,.56,.05,-.02,.022,.007],[.10,.46,.02,.20,.02,.018,.005],[.92,.52,.99,.22,-.02,.018,.006],[.30,.99,.20,.74,.01,.013,.004],[.78,.66,.99,.60,.02,.014,.004]]; this.g.draw(this.P.fold, { asp: this.asp, F: new Float32Array(F.flatMap((q) => q.slice(0, 4))), K: new Float32Array(F.flatMap((q) => [...q.slice(4), 0])) }, this.Fo);
  }
  frame(dt, f) {
    const g = this.g, t = (this.t += dt), asp = this.asp, segs = f.take(), K = (v, to, r) => v + (to - v) * Math.min(1, dt * r); this.lit = K(this.lit, t < 0.3 ? 0 : t < 1 ? (Math.sin(t * 52) * Math.sin(t * 19) > 0.05 ? 0.9 : 0.1) : 1 + 0.012 * Math.sin(t * 9), 26);
    const lift = new Float32Array(17); for (let i = 0; i < 17; i++) lift[i] = ss(1.3 + i * 0.13, 1.75 + i * 0.13, t) * (1 + 0.28 * Math.exp(-(((t - 1.9 - i * 0.13) / 0.22) ** 2)) + 0.05 * Math.sin(t * 1.7 - i * 0.55));
    // лицо: поднимается, ищет, замирает. К пальцу поворачивается и ползёт
    const near = f.idle < 4.5 && t > 3, cyc = (t - 3.6) % 27, out = t > 3.6 ? ss(0, 3.4, cyc) * (1 - ss(22, 25, cyc)) : 0, rise = Math.max(out, near ? 0.9 : 0), hx = this.tall ? 0.5 : 0.5, hy = this.tall ? 0.60 : 0.665; const gx = hx + (near ? cl(f.x - hx, -0.24, 0.24) * 0.62 : 0.018 * Math.sin(t * 0.31)), gy = hy + (near ? cl(f.y - hy, -0.25, 0.16) * 0.45 : 0.016 * Math.sin(t * 0.43)); this.fx = K(this.fx, gx, near ? 1.5 : 0.8); this.fy = K(this.fy, gy, near ? 1.5 : 0.8); const br = Math.sin(t * (near ? 2.6 : 1.75)); this.fz = K(this.fz, mix(-0.36, this.tall ? 0.13 : 0.172, rise) + 0.008 * br + this.rush * 0.05, 2.2); this.fw = K(this.fw, near ? cl((this.fx - f.x) * 1.5, -0.3, 0.3) : 0.10 * Math.sin(t * 0.37), 1.6); this.turn[0] = K(this.turn[0], near ? cl((f.x - this.fx) * 3, -1, 1) : 0.7 * Math.sin(t * 0.53), 2); this.turn[1] = K(this.turn[1], near ? cl((f.y - this.fy) * 2, -0.6, 0.6) : 0.25 * Math.sin(t * 0.41), 2); this.jaw = K(this.jaw, near && f.on ? 1 : 0.55 + 0.45 * Math.sin(t * 0.9), 3);
    const S = (this.tall ? 0.72 * asp / 0.66 : 0.98) * (1 + this.rush * 0.25); this.hands.forEach((h, i) => { const sd = i ? 1 : -1, hc = (t - 8.6 - i * 2.1) % 9.5, free = t > 8.6 + i * 2.1 && out > 0.5 ? ss(0, 0.9, hc) * (1 - ss(5.6, 7.2, hc)) : 0, mine = near && (sd > 0 ? f.x >= this.fx : f.x < this.fx); if (!mine && (free < 0.02 || t < 2)) { h.x = K(h.x, this.fx + sd * (this.tall ? 0.34 : sd < 0 ? 0.165 : 0.2) + 0.02 * Math.sin(t + i), 3); h.y = K(h.y, this.fy - 0.12 + 0.03 * Math.sin(t * 0.7 + i * 2), 3); } else if (mine) { const d = Math.hypot((f.x - h.x) * asp, f.y - h.y); h.x = K(h.x, f.x - sd * 0.0, d > 0.02 ? 3.4 : 1); h.y = K(h.y, f.y - 0.05, 3.4); } h.z = K(h.z, mine ? 0.098 + 0.008 * Math.sin(t * 7) : mix(-0.3, (this.tall ? 0.088 : 0.102) + 0.006 * Math.sin(t * 5 + i), free), mine ? 4.5 : 3.2); h.a = K(h.a, sd * -0.28 + 0.08 * Math.sin(t * 0.9 + i * 3), 2); });
    const Hz = this.tall ? 0.40 * asp / 0.66 : 0.50, H = this.hands.map((h) => [h.x * asp, h.y, Hz, h.a]), ca = Math.cos(this.fw), sa = Math.sin(this.fw), mx = -this.turn[0] * 0.08 * S, my = -0.105 * S, mouth = [this.fx + (ca * mx + sa * my) / asp, this.fy - sa * mx + ca * my];
    g.draw(this.P.ob, { Fc: this.Fc, Hn: this.Hn, Tt: this.Tt, asp, lift, jaw: this.jaw, tx0: this.tb[0], tx1: this.tb[1], fa: [this.fx * asp, this.fy, S, this.fw], fr: this.turn, h0: H[0], h1: H[1], z: [this.fz, this.hands[0].z, this.hands[1].z], tk: this.tk }, this.O);
    if (segs.length && f.tap) { this.tap = [f.tap[0], f.tap[1], 1]; f.tap = null; } this.on = K(this.on, f.on ? 1 : 0, 12); this.sub = Math.min(3, (this.sub || 0) + dt * 60); const n = Math.floor(this.sub); this.sub -= n; const air = (br > 0 ? br * 0.5 : br) * (rise > 0.5 ? 1 : 0); for (let i = 0; i < n * 5; i++) { g.draw(this.P.cloth, { A: this.C.r, O: this.O, asp, dt: 0.62, air, on: this.on, f: [f.x, f.y], m: mouth, tap: i < 3 ? this.tap : [0, 0, 0] }, this.C.w_); this.C.swap(); } this.tap[2] = 0;
    this.lx = (this.tall ? 0.42 : 0.31) + (this.tall ? 0.1 : 0.17) * Math.sin(t * 0.46 + 3.6) + 0.02 * Math.sin(t * 1.9); const L = [this.lx * asp, (this.tall ? 1.10 : 1.40) + 0.03 * Math.sin(t * 0.92 + 1), this.tall ? 0.41 : 0.46]; if (!window.__skip) g.draw(this.P.wr, { A: this.C.r, Fo: this.Fo, asp }, this.R); if (!window.__skip) g.draw(this.P.up, { A: this.R }, this.W); if (!window.__skip) g.draw(this.P.sh, { W: this.W, asp, L }, this.S);
    // вход: лицо рвётся наружу, кровь проходит сквозь ткань от рта к краям
    if (this.rush) this.rush = Math.min(1.6, this.rush + dt * 1.05); const R = this.rush > 0.18 ? Math.pow((this.rush - 0.18) / 1.25, 2.3) * 2.6 + 0.02 : 0;
    if (window.__skip) return; g.draw(this.P.view, { W: this.W, S: this.S, T: this.T, bl3: [mouth[0] * asp, mouth[1], R], L, asp, t, key_: this.tall ? 0.8 : 1.45, lit: this.lit });
  }
  enter() { this.rush = 0.01; this.t = Math.max(this.t, 17); }
}
