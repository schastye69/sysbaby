// «Кровоток». Имя выдуто из лабораторного стекла. В трубках чистая сыворотка, слева толчками, как пульс, входит кровь.
// Путь крови посчитан по самому стеклу: от шланга через каждую букву. Общее «on» переходит из рук в руки. Палец ведёт свет и качает кровь.
import { cl, mix, ss, rnd, NOISE, FILM } from './gl.js';
const PA = 1536 / 750, P0 = [0.0288, 0.2766, 0.2787, 0.4675], P1 = [0.3290, 0.2766, 0.7861, 0.4675], NAME = [0.0432, 0.5791, 0.9590, 0.8100], S_DOT = 0.506, S_ON = 0.716, SST = 'float sst(float a,float b,float x){float q=clamp((x-a)/(b-a),0.,1.);return q*q*(3.-2.*q);}';
const PACK = `uniform sampler2D A,M;void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(A,p,0).rgb;o=vec4((c.r*255.*256.+c.g*255.)/65535.,c.b,0.,1.);}`;
const VIEW = `uniform sampler2D W0,W1,W2,W3,B0,B1,B2,B3,FL,MK,T,NX;uniform vec4 fp,L,pa,pb,near;uniform float asp,t,F,bg,zoom,fade,pulse,tall,cut;uniform vec2 zc,sh;${NOISE}${FILM}${SST}
vec3 d(vec3 c){c*=c;return c/max(1.-c,.04);}
vec3 cw(vec2 u){return d(texture(W0,u).rgb)*L.x+d(texture(W1,u).rgb)*L.y+d(texture(W2,u).rgb)*L.z+d(texture(W3,u).rgb)*L.w;}
vec3 cb(vec2 u){return d(texture(B0,u).rgb)*L.x+d(texture(B1,u).rgb)*L.y+d(texture(B2,u).rgb)*L.z+d(texture(B3,u).rgb)*L.w;}
void main(){vec2 q=uv;
 vec2 p=(q-.5)/zoom+zc,u=(p-.5)*fp.xy+fp.zw+sh;vec2 m2=texture(FL,u).rg;float mk=texture(MK,u).r,s=m2.r,c=m2.g;
 // фронт крови: в середине трубки он впереди, у стенок отстаёт, край расходится дымом
 vec2 w=vec2(u.x*PA_,u.y)*34.;float n=fbm(w+vec2(fbm(w*.9+t*.35),fbm(w*.9+7.-t*.3))*2.4-vec2(t*.9,0.))-.5;float dy=F-s+(c*(2.-c)-.72)*.020+n*.052*sst(0.,.03,F);float k=sst(-.006,.016,dy);float wisps=sst(-.034,.01,dy)*(1.-k)*.55*sst(.35,.75,fbm(w*1.9+vec2(-t*1.4,t*.2)));k=max(k,wisps)*mk;
 vec3 a=cw(u),b=cb(u);vec3 back=mix(a,b,bg);vec3 col=mix(back,mix(a,b,k),mk);
 // сыворотка впереди крови ещё светится, кровь на толчке вспыхивает глубиной
 col+=mk*(1.-k)*a*.06;col*=1.+mk*k*pulse*.45;
 // пластины: матовая гравировка, свет входит с торца
 for(int i=0;i<2;i++){vec4 r=i==0?pa:pb;vec2 z=(u-r.xy)/(r.zw-r.xy);float in_=step(0.,z.x)*step(0.,z.y)*step(z.x,1.)*step(z.y,1.)*(1.-tall);col=mix(col,col*.50+vec3(.010,.013,.015)*min(L.y+L.w+L.x+L.z,1.),in_*.85);}
 vec2 e=vec2(1.2/1307.,0.);float ink=texture(T,p).r,glw=texture(T,p).g,ix=texture(T,p+e).r-texture(T,p-e).r,iy=texture(T,p+e.yx*asp).r-texture(T,p-e.yx*asp).r;float lit=.62+.5*min(L.y+L.w*.5+mix(L.x,L.z,p.x),1.3);float fr=.86+.20*vn(p*vec2(asp,1.)*420.);vec3 et=vec3(.80,.90,.96)*fr*lit*.80+max(0.,-iy*.9+ix*.3*(L.x-L.z))*vec3(1.1);col=mix(col,et,ink*.94);col+=glw*vec3(.55,.75,.85)*.07*lit;
 if(tall>.5){float e_=sst(-.02,.12,u.y)*sst(1.02,.88,u.y);col=mix(ink*et+glw*vec3(.55,.75,.85)*.13,col,e_);}
 // дымка в луче сверху
 col+=vec3(.55,.66,.74)*(L.y*.020+L.w*.012)*(.5+fbm(vec2(u.x*3.-t*.03,u.y*2.+t*.02)))*sst(.15,1.,u.y)*(1.-tall);
 // вход: оно вплотную за стеклом, отдельный снимок
 if(near.x>=0.){float pa_=PA_;vec2 cv=asp<pa_?vec2(asp/pa_,1.):vec2(1.,pa_/asp);vec2 c=(uv-.5)*cv/near.y+vec2(.495,.52)+near.zw;col=d(texture(NX,c).rgb)*near.x;}
 vec2 v=uv-.5;col*=1.-dot(v,v)*1.05;col=aces(col*1.25);col=pow(col,vec3(1./2.2));col*=fade;col+=(hs(gl_FragCoord.xy+fract(t)*61.)-.5)*.026;o=vec4(col,1.);}`.replaceAll('PA_', PA.toFixed(4));
export class Flow {
  constructor(g, A) { this.g = g; this.exit = 1700; this.P = { pack: g.prog(PACK), view: g.prog(VIEW) }; const gl = g.gl, im = A['t-map'], m = g.texture(im, { flip: true }); gl.bindTexture(gl.TEXTURE_2D, m.tex); this.FL = g.target(im.width, im.height); g.draw(this.P.pack, { A: m }, this.FL); gl.deleteTexture(m.tex); this.X = { MK: g.texture(A['t-mask']), NX: g.texture(A['t-x']) }; for (const l of 'wb') for (let i = 0; i < 4; i++) this.X[l.toUpperCase() + i] = g.texture(A[`t-${l}${i}`]); this.ink = document.createElement('canvas'); this.ink.width = this.ink.height = 8; this.T = g.texture(this.ink);
    // путь крови под пальцем: маленькая копия карты
    const c = document.createElement('canvas'); c.width = 384; c.height = 188; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, 384, 188); this.map = x.getImageData(0, 0, 384, 188).data; this.reset(); }
  reset() { this.t = 0; this.F = -0.03; this.v = 0; this.bg = 0; this.want = 0; this.stage = 0; this.wait = 0; this.out = 0; this.L = [0, 0, 0, 0]; this.lx = 0.5; this.ly = 0.6; this.go = 0; this.pu = 0; this.ph = 0; }
  cover(asp) { return asp < 1.25 ? [1, PA / asp, 0.5, 0.5 - 0.12 * PA / asp] : asp < PA ? [asp / PA, 1, 0.5, 0.5] : [1, PA / asp, 0.5, 0.52]; }
  place(W, H, el) { const a = W / H, f = a < 1.25 ? this.cover(a) : [1, PA / a, 0.5, a < PA ? 0.52 : 0.52], X = (u) => ((u - f[2]) / f[0] + 0.5) * W, Y = (v) => (1 - ((v - f[3]) / f[1] + 0.5)) * H, put = (e, r, k) => { const w = X(r[2]) - X(r[0]), h = Y(r[1]) - Y(r[3]); Object.assign(e.style, { left: X(r[0]) + 'px', top: Y(r[3]) + 'px', width: w + 'px', height: h + 'px', fontSize: Math.min(h * 0.62, w * k) + 'px' }); }, go = el.querySelector('.go'), mo = el.querySelector('.mon'); put(go, P0, 0.25); put(mo, P1, 0.092); if (a < 1.25) { Object.assign(go.style, { left: W * 0.2 + 'px', width: W * 0.6 + 'px', top: H * 0.66 + 'px', height: H * 0.1 + 'px', fontSize: W * 0.11 + 'px' }); Object.assign(mo.style, { left: W * 0.14 + 'px', width: W * 0.72 + 'px', top: H * 0.785 + 'px', height: H * 0.07 + 'px', fontSize: W * 0.058 + 'px' }); } put(el.querySelector('h1'), NAME, 0.01); }
  layout(W, H, boxes) { this.asp = W / H; this.tall = this.asp < 1.25 ? 1 : 0; this.fp = this.tall ? this.cover(this.asp) : [1, PA / this.asp, 0.5, 0.52]; const c = this.ink, x = c.getContext('2d'), k = Math.min(2, 1800 / W); c.width = Math.round(W * k); c.height = Math.round(H * k); x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighter'; x.textAlign = 'center'; for (const [bl, co] of [[0, '#f00'], [9, '#0f0']]) for (const q of [boxes[0], boxes[1]]) { x.filter = bl ? `blur(${bl * k}px)` : 'none'; x.fillStyle = co; x.font = `${q.i ? 600 : 700} ${q.size}px Golos`; x.fillText(q.text, q.x + q.w / 2, q.y + q.h / 2 + q.size * 0.35); } x.filter = 'none'; x.textAlign = 'left'; x.globalCompositeOperation = 'source-over'; this.g.refill(this.T, c); }
  at(x, y) { const f = this.fp, u = (x - 0.5) * f[0] + f[2], v = (y - 0.5) * f[1] + f[3]; if (v < NAME[1] - 0.05 || v > NAME[3] + 0.05 || u < 0 || u > 1) return -1; const i = (cl(Math.floor((1 - v) * 188), 0, 187) * 384 + cl(Math.floor(u * 384), 0, 383)) * 4; return (this.map[i] * 256 + this.map[i + 1]) / 65535; }
  frame(dt, f) {
    const g = this.g, t = (this.t += dt), K = (v, to, r) => v + (to - v) * Math.min(1, dt * r); f.take();
    // сердце: два удара подряд и пауза
    this.ph += dt * (f.on ? 1.9 : 1.15); const h = this.ph % 1, beat = Math.exp(-h * 9) + 0.7 * Math.exp(-Math.pow((h - 0.24) * 13, 2)); this.pu = K(this.pu, beat, 30);
    // 0 чисто, 1 кровь дошла до точки и ждёт, 2 берёт «on», 3 держит, 4 сыворотка выталкивает обратно
    const hit = f.on ? this.at(f.x, f.y) : -1; let to = this.F, sp = 0; if (this.stage === 0) { to = S_DOT - 0.01; sp = t > 1.6 ? 0.085 : 0; if (this.F > S_DOT - 0.014) { this.stage = 1; this.wait = 1.5; } } else if (this.stage === 1) { to = S_DOT - 0.01; sp = 0.1; if ((this.wait -= dt) < 0) this.stage = 2; } else if (this.stage === 2) { to = S_ON; sp = 0.055; if (this.F > S_ON - 0.05 && !this.want) this.flick(1); if (this.F > S_ON - 0.003) { this.stage = 3; this.wait = 5.2; } } else if (this.stage === 3) { to = S_ON + 0.006 * Math.sin(t * 2); sp = 0.1; if ((this.wait -= dt) < 0) { this.stage = 4; } } else { to = S_DOT - 0.01; sp = 0.10; if (this.F < S_ON - 0.09 && this.want) this.flick(0); if (this.F < S_DOT - 0.008) { this.stage = 1; this.wait = 1.8; } }
    if (hit > 0 && t > 2) { to = hit + 0.02; sp = 0.34; if (to > S_ON - 0.05 && this.F > S_ON - 0.05 && !this.want) this.flick(1); if (this.stage === 1 && to > S_DOT + 0.05) this.stage = 2; } else if (this.F > S_ON + 0.02) { to = S_ON; sp = 0.2; }
    if (this.go) { to = 1.1; sp = 0.95; } const d = to - this.F; this.F += Math.sign(d) * Math.min(Math.abs(d), dt * sp * (0.25 + 1.5 * beat) * (Math.abs(d) < 0.02 ? 0.5 : 1));
    // свет: палец двигает лампу, без пальца она качается сама; перед сменой того, кто за стеклом, гаснет всё
    this.out = Math.max(0, this.out - dt); if (this.out <= 0.16) this.bg = this.want; const held = f.on || (f.moved && f.idle < 2.5), lx = this.lx = K(this.lx, held ? f.x : 0.5 + 0.34 * Math.sin(t * 0.37), held ? 9 : 1.6), ly = this.ly = K(this.ly, held ? f.y : 0.62 + 0.2 * Math.sin(t * 0.29 + 1), held ? 9 : 1.6), on = this.out > 0 ? (this.out > 0.40 ? 0.45 : 0.0) : 1, st = (a) => (t < a ? 0 : t < a + 0.6 ? (Math.sin((t - a) * 16) > -0.2 ? 1 : 0.25) : 1), hum = 1 + 0.02 * Math.sin(t * 57), T = [1.5 * Math.pow(cl(1.15 - lx * 1.5, 0, 1), 1.2) * st(0.9), (0.55 + 0.75 * ss(0.3, 0.9, ly) * (1 - Math.abs(lx - 0.5))) * st(0.35), 1.5 * Math.pow(cl(lx * 1.5 - 0.35, 0, 1), 1.2) * st(1.1), (0.15 + 0.16 * (1 - ly) + (this.bg ? 0.07 : 0)) * st(1.3)]; for (let i = 0; i < 4; i++) this.L[i] = K(this.L[i], T[i] * on * hum, 45);
    if (this.go) { this.go += dt; if (this.go > 0.42) this.L.fill(0); } if (window.__skip) return;
    const z = this.go ? 1.012 + Math.pow(this.go, 2) * 0.5 : 1.012 + 0.008 * Math.sin(t * 0.33), zk = ss(1, 1.5, z) * (this.go ? 1 : 0), fz = [cl(mix(0.5, 0.62, zk), 0.5 / z, 1 - 0.5 / z), cl(mix(0.5, 0.66, zk), 0.5 / z, 1 - 0.5 / z)];
    g.draw(this.P.view, { ...this.X, FL: this.FL, T: this.T, fp: this.fp, L: this.L, pa: P0, pb: P1, asp: this.asp, t, F: this.F, bg: this.bg, zoom: z, zc: fz, sh: [0.0016 * Math.sin(t * 0.5), 0.0014 * Math.sin(t * 0.41)], pulse: this.pu, tall: this.tall, near: this.close(), fade: this.go ? ss(1.60, 1.5, this.go) : ss(0, 0.2, t) });
  }
  // одна короткая вспышка, темнота, потом ровный свет: частого мигания нет нигде, не больше трёх вспышек в секунду; оно держится в кадре и рвётся вперёд
  close() { const k = this.go; if (!k || k < 0.42) return [-1, 1, 0, 0]; const a = k < 0.66 ? 0 : k < 0.72 ? 1.5 : k < 0.86 ? 0 : 1.2 + 0.08 * Math.sin(k * 15), z = k < 0.86 ? 1 : 1.12 + Math.pow((k - 0.86) * 1.45, 2) * 1.5, s = k > 0.86 ? 0.006 : 0; return [a, z, s * Math.sin(k * 83), s * Math.sin(k * 67 + 1)]; }
  flick(b) { this.want = b; this.out = 0.62; }
  enter() { this.go = 0.001; }
}
