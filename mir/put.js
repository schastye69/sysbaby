/* sys.baby · живой мир Born */
(function(){
"use strict";
var B5=window.B5,W=window,D=document,clamp=B5.clamp,smooth=B5.smooth;
var RD=22,LN=Math.log,R0=1.54,TH0= .3579;
var VDH=1.1,NEB= .19,DH=[-0.01538,0.14576,0.235,0.24],GL={"d":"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","n":32,"h":42.0,"a":-0.73801,"b":2.00689};
var SLOI={k:["@p-306b348597.webp","@p-e8813b15ff.webp","@p-abf841bc46.webp"],z:"@p-2e3a3c3cda.webp",u:["@p-ec4fdce3a5.webp","@p-dfe0db770f.webp","@p-fddfcb2288.webp","@p-0c5c426ed7.webp","@p-011ae826f2.webp","@p-3e676ed312.webp","@p-61e0d67ceb.webp","@p-8c4d566626.webp","@p-67c3eaef4f.webp","@p-fa85a801be.webp","@p-8688a5881d.webp","@p-af2bc3a34a.webp"],m:["@p-e99f76b6f4.webp","@p-ce6d2aed9b.webp","@p-6122e9f369.webp","@p-305315eadd.webp","@p-33b6b12687.webp","@p-d6a9ce3949.webp","@p-7fbdb55460.webp"],d:"@p-6f601bbcb1.webp"};
var MU=[1240.0,394.24,157.696,24.64,9.856,1.6],MK=[3.896,1.54,.616,.1948,.0616,.01948,.00974];
var HEAD="#version 300 es\nprecision highp float;precision highp sampler2D;precision mediump sampler2DArray;\n";
var F_KOS="uniform vec2 uKr,uKc;uniform vec4 uKq,uKs;out vec4 o;\nuniform sampler2D uGa, uZa, uZb; uniform float uGu /* угол картины галактики, рад */, uZu /* поворот Земли, рад */, uPx /* 1 точка экрана в единицах q */;\nconst float FO = 1.7;\nfloat h1(vec2 v){ vec3 a = fract(vec3(v.xyx) * .1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }\nvec3 h3(vec3 v){ v = fract(v * vec3(.1031, .1030, .0973)); v += dot(v, v.yxz + 33.33); return fract((v.xxy + v.yxx) * v.zyx); }\nfloat sm(float a, float b, float x){ x = clamp((x - a) / (b - a), 0., 1.); return x * x * (3. - 2. * x); }\nuniform sampler2D uNo;\nfloat vn(vec2 v){ vec2 i = floor(v), f = v - i; return textureLod(uNo, (i + f * f * (3. - 2. * f) + .5) / 256., 0.).r; }\nvec3 zvezdy(vec3 C, vec3 r, float h, float c, float k){\nfloat s = (h - C.z) / r.z; if (s <= 0.) return vec3(0.);\nvec2 P = (C.xy + r.xy * s) / c, i = floor(P); vec3 a = h3(vec3(i, k)); vec2 e = P - i - .5 - (a.xy - .5) * .62;\nvec3 e3 = vec3(e, 0.); e3 -= r * dot(e3, r); float d = length(e3) * c * FO / (s * uPx); if (d > 16.) return vec3(0.); float L = .010 / (1.004 - a.z * a.z), R = .75 + 1.1 * min(L, 1.4);          \nfloat g = exp(-d * d / (R * R)) + .035 * L / (1. + d * d * .10) * sm(16., 6., d), u = fract(a.z * 57.3); vec2 kr = abs(P - i - .5); g *= sm(.5, .36, max(kr.x, kr.y)); return (u < .22 ? vec3(1., .72, .46) : u < .55 ? vec3(1., .92, .80) : vec3(.68, .82, 1.)) * g * L;\n}\nfloat dGal(float p){ return p < 5. ? 1.80 + (5. - p) * 1.6 : 1.80 * exp(-3.1 * (p - 5.) * (1. + 2.6 * (p - 5.)) * sm(-.08, .22, p - 5.)); }\nvec3 galaktika(vec2 q, float p, float t){\nfloat d = dGal(p); vec3 F = vec3(.866 * cos(1.93), .866 * sin(1.93), -.50), Ri = normalize(cross(F, vec3(0., 0., 1.))), Up = cross(Ri, F); const float cr = .913, sr = -.408; vec2 k = vec2(cr * q.x + sr * q.y, -sr * q.x + cr * q.y);\nvec3 r = normalize(F * FO + Ri * k.x + Up * k.y), C = vec3(-.36, -.30, 0.) - F * d, col = vec3(0.); float cg = cos(uGu), sg = sin(uGu); mat2 M = mat2(cg, sg, -sg, cg);          \nif (r.z < 0.) {\nvec2 P = C.xy - r.xy * C.z / r.z; float bl = sm(.95, .14, d), rr = length(P); if (rr < 1.35) {\nvec2 P2 = C.xy + r.xy * (.022 - C.z) / r.z; vec3 A = texture(uGa, M * P / 2.3 + .5).rgb, B = vec3(0.), ex = vec3(.35); A *= A; float bu = 0.; if (bl < .999) { B = texture(uGa, M * P2 / 2.3 + .5).rgb; B *= B;          \nex = exp(-(A.b * .55 + B.b * .45) * 5. * vec3(.72, 1.05, 1.52)); float cr_ = dot(C, r), b2 = dot(C, C) - cr_ * cr_; bu = 1.9 * pow(1. + b2 / .0022, -1.5) + .55 * exp(-sqrt(b2) / .085); }          \ncol = (vec3(1., .80, .57) * A.r * 1.10 + vec3(.40, .63, 1.) * A.g * 1.45) * (.20 + .80 * ex) + vec3(1., .80, .55) * bu * (.42 + .58 * ex); col *= (1. - .93 * bl) * mix(1., sm(1.12, .45, rr), sm(.34, .10, -r.z));\nvec3 z = vec3(0.), Cm = vec3(M * C.xy, C.z), rm = vec3(M * r.xy, r.z); float ld = log2(d / 1.80), f0 = fract(ld);          \nfor (int j = 0; j < 3; j++) { float o = floor(ld) + float(j) - 1., c = exp2(o) * .115, y = float(j) + 1. - f0; z += zvezdy(Cm, rm, c * (mod(o, 2.) < .5 ? .8 : -.5) * sm(2.2, .5, d), c, o + 40.) * sm(0., 1., y) * sm(3., 2., y); }\ncol += z * mix(clamp(A.g * 1.6 + A.r * .5, 0., 1.) * .55, 1.15, sm(.9, .15, d)) * sm(1.3, .55, rr) * sm(.03, .16, -r.z) + bl * vec3(.012, .012, .014) * (A.r + A.g);\n} }\nfloat bd = sm(1.0, .14, d), pl = r.z + .02; if (bd > 0. && abs(pl) < .72) { float az = atan(r.x, r.y); vec3 K = texture(uGa, vec2(.30 + az * .085, .36 + pl * .16)).rgb, K2 = texture(uGa, vec2(.62 - az * .21, .55 + pl * .42)).rgb; float ob = K.g * .9 + K2.g * .7 + .12, py = clamp((K.b + K2.b) * 1.5 - .22, 0., 1.); col += bd * mix(vec3(1., .84, .66), vec3(.80, .88, 1.), K.g) * .105 * exp(-abs(pl) / .13) * ob * (1. - .88 * py * exp(-pl * pl / .008)); }          \nreturn col;\n}\nvec3 dal(vec2 q, float n){ vec2 P = q * n, i = floor(P); vec3 a = h3(vec3(i, 7.)); float d = length(P - i - .5 - (a.xy - .5) * .7) / (uPx * n); if (d > 2.9) return vec3(0.); float L = .012 / (1.02 - a.z * a.z); return mix(vec3(1., .82, .62), vec3(.72, .85, 1.), fract(a.z * 31.)) * L * exp(-d * d / .9) * .8; }\nvec3 solnce(vec2 q, float p, float t, out float eks){\nfloat u = 235. * (5.772 - p); eks = 0.; if (p < 5.36 || u < .6) return vec3(0.); vec2 c = FO * vec2(5.2, 3.4) / u, e = q - c; float R = FO / u, r = length(e), a = sm(5.36, 5.56, p); eks = a * sm(.02, .10, R) * sm(4.5, 1.2, length(c));\nfloat Rm = max(R * a, uPx * 1.25), m = sm(Rm + uPx * 1.2, Rm - uPx * 1.2, r), mu = sqrt(max(1. - r * r / (Rm * Rm), 0.)); vec3 di = vec3(1., .955, .88) * (.42 + .58 * mu) * 3.2;\nif (R > .05 && m > 0.) { vec2 g = e / R * 26.; di *= .93 + .14 * (vn(g + vec2(t * .06, 0.)) * .6 + vn(g * 2.3 - vec2(0., t * .09)) * .4) * sm(.05, .14, R); }\nreturn (di * m + vec3(1., .90, .74) * (.55 * Rm * Rm / (r * r + Rm * Rm * .7) + .10 * Rm / (r + Rm)) * (1. - m) * a) * sm(5.36, 5.42, p);\n}\nfloat roZ(float p){ return p < 6. ? .74 * exp(-5.0 * pow((6. - p) / .22, 1.55)) : .74 * exp(5.4 * (p - 6.) * sm(-.10, .16, p - 6.)); }          \nvec3 zemlya(vec2 q, float p, float t, inout vec3 nebo){\nif (p < 5.70) return vec3(0.); float ro = roZ(p); if (ro < uPx * 2.5) { float R = max(ro, uPx * 1.35), dd = length(q) / R, A = min(1., ro / (uPx * 1.35)); return vec3(.40, .64, 1.) * (exp(-dd * dd) * 3. + .05 * exp(-dd * .55)) * sm(5.752, 5.775, p) * max(A * A, .45); }\nfloat D = sqrt(1. + FO * FO / (ro * ro)); vec3 r = normalize(vec3(q, -FO)), O = vec3(0., 0., D), L = normalize(vec3(.86, .40, -.10)), col = vec3(0.); float b = dot(O, r), di = b * b - D * D + 1., bm = sqrt(max(D * D - b * b, 0.)), w = uPx * D / FO, m = sm(1. + w * .8, 1. - w * .8, bm);          \nnebo *= mix(1., .10, sm(.05, .5, ro));          \nif (m > 0.) {\nvec3 n = normalize(O + r * (-b - sqrt(max(di, 0.)))); const float cl = .66897, sl = .74329, ck = .987, sk = -.159;          \nvec3 v = vec3(ck * n.x + sk * n.y, -sk * n.x + ck * n.y, n.z), g = vec3(v.x, v.y * cl + v.z * sl, -v.y * sl + v.z * cl); float lo = atan(g.x, g.z), fi = asin(clamp(g.y, -1., 1.)), cf = max(cos(fi), .12); vec2 uv = vec2((lo - uZu) / 6.2831853 + .5, .5 - fi / 3.14159265);\nfloat nz = max(n.z, .12); vec2 dy = vec2(0., w * .9 / (3.14159265 * nz)), dx = vec2(min(w * .9 / (6.2831853 * cf * nz), dy.y * 1.1), 0.), uo = uv + vec2(t * .0011, 0.); float ld = log2(max(max(dx.x * 3072., dy.y * 1536.), 1e-4));          \nvec3 al = textureLod(uZa, uv, ld).rgb, ma = textureLod(uZb, uv, ld).rgb; al *= al * (.35 + .65 * al); float cd = textureLod(uZb, uo - r.xy * .0016, ld).r, nl = dot(n, L), nv = max(-dot(n, r), 0.); if (ro > .5 && cd > .02) { vec2 y = vec2(uo.x * 2., uo.y) * 900.; float n = vn(y) * .44 + vn(y * 2.3 + 3.1) * .30 + vn(y * 5.1) * .17 + vn(y * 11.7) * .09, k = sm(.5, 1.6, ro); cd = mix(cd, clamp((cd - (1. - n) * .42 * sm(1., .55, cd)) * 1.30, 0., 1.), k * sm(0., .10, cd)); }          \nvec3 T = L - n * nl; T = vec3(ck * T.x + sk * T.y, -sk * T.x + ck * T.y, T.z); T = vec3(T.x, T.y * cl + T.z * sl, -T.y * sl + T.z * cl); vec2 to = vec2((T.x * cos(lo) - T.z * sin(lo)) / (6.2831853 * cf), -T.y / (cf * 3.14159265)); float te = nl < -.12 ? 0. : textureLod(uZb, uo + to * .0085 / max(nl + .14, .14), ld).r;          \nvec3 su = mix(vec3(1., .40, .16), vec3(1., .97, .92), sm(-.02, .30, nl)), H = normalize(L - r); float dn = sm(-.10, .22, nl) * max(nl + .05, 0.), nh = max(dot(n, H), 0.), fr = .02 + .98 * pow(1. - max(dot(H, -r), 0.), 5.);\nvec3 gd = al * su * dn * 2.6 * (1. - .72 * te * sm(-.02, .2, nl)) + ma.b * su * sm(0., .14, nl) * (pow(nh, 260.) * 5. + pow(nh, 42.) * .50) * (1. + 14. * fr) * (1. - te) * .55; float yl = cd * (.80 + .20 * cd) - .16 * te * cd * sm(.55, .05, nl);\ncol = mix(gd, su * sm(-.12, .16, nl) * max(nl * .86 + .14, 0.) * 2.05 * max(yl, 0.), sm(.02, .92, cd) * .96); float og = ma.g * ma.g; if (ro > 1.1 && og > .0006 && nl < .03) { vec2 y = vec2(uv.x * 2. * cos((floor(fi * 40.) + .5) / 40.), uv.y) * 5200., i = floor(y); vec3 h = h3(vec3(i, 2.)); vec2 e = y - i - .5 - (h.xy - .5) * .6; vec2 y2 = y * 2.7 + 11., i2 = floor(y2); vec3 h2 = h3(vec3(i2, 5.)); vec2 e2 = y2 - i2 - .5 - (h2.xy - .5) * .6; float q = pow(h.z, 7.) * exp(-dot(e, e) * 15.) * 9. + pow(h2.z, 6.) * exp(-dot(e2, e2) * 15.) * 6.; og = mix(og, (og * .30 + sqrt(og) * .045) * (q + .12), sm(1.1, 2.6, ro)); }          \nfloat noch = sm(.03, -.16, nl), vo = 1. - nv;\ncol += noch * (sm(.22, .75, ro) * (vec3(1., .68, .34) * og * 1.9 + vec3(1., .88, .68) * og * og * 3.) * (1. - .82 * sm(.1, .8, cd)) + vec3(.0022, .0034, .0062) * (.5 + 8. * cd * cd + 2. * al.g));          \nif (noch > 0. && cd > .35) for (int j = 0; j < 2; j++) { float X = t * .55 + float(j) * .47, i = floor(X), f = X - i; vec3 a = h3(vec3(i, float(j) * 9. + 3., 5.)); vec2 e = n.xy - vec2(-.62 + .75 * a.x, -.75 + a.y); col += noch * sm(.35, .9, cd) * vec3(.62, .72, 1.) * exp(-dot(e, e) / .00026) * (exp(-f * 26.) + .8 * step(.13, f) * exp(-(f - .13) * 34.)) * .42 * step(.45, a.z); }          \ncol = col * (1. - vec3(.10, .22, .45) * vo * vo * sm(-.1, .3, nl)) + vec3(.16, .36, .92) * sm(-.14, .35, nl) * (.030 + .62 * vo * vo * vo);\nfloat pf = degrees(fi) - 67. - 2.5 * sin(lo * 2. + 1.); if (abs(pf) < 6.) { pf -= 2.6 * (vn(vec2(lo * 7., t * .05)) - .5) + 1.1 * (vn(vec2(lo * 19. + 3., t * .09)) - .5); float rv = sm(.27, .66, .65 * vn(vec2(lo * 3.1 + 9., t * .03)) + .35 * vn(vec2(lo * 11., t * .06))); col += noch * (pf < 0. ? exp(-pf * pf / .22) : exp(-pf / 1.4)) * rv * (.35 + .65 * vn(vec2(lo * 44. + t * .14, t * .21))) * vec3(.12, .55, .30) * .038 * (1. + 2. * vo); }          \n}\nfloat hh = max(bm - 1., 0.), nn = dot(normalize(O - r * b), L); vec3 at = (vec3(.22, .48, 1.) * exp(-hh / .0065) * .75 + vec3(.10, .26, .80) * exp(-hh / .018) * .20) * sm(-.16, .30, nn) + vec3(1., .42, .16) * exp(-hh / .006) * .30 * sm(-.20, -.02, nn) * sm(.16, 0., nn);          \ncol = col * m + at * (1. - m) * sm(uPx * 2., uPx * 30., ro); nebo *= 1. - m; col *= mix(2.6, 1., sm(.008, .16, ro));\nvec2 le = q - vec2(19., 11.5) * ro; float lr = max(ro * .273, uPx * .9), ll = dot(le, le) / (lr * lr); if (ll < 4.) nebo += vec3(.80, .77, .72) * sm(1.5, .7, ll) * (max(dot(vec3(le / lr, sqrt(max(1. - ll, 0.))), L), 0.) * 1.3 + .10) * sm(5.77, 5.80, p);          \nreturn col;\n}\nvec3 kosmos(vec2 q, float p, float t){\nvec3 g = vec3(0.); float ek; vec3 so = solnce(q, p, t, ek); if (p < 5.80) g = galaktika(q, p, t) * sm(5.80, 5.55, p); vec3 n = (dal(q, 11.) * sm(4.8, 5., p) * .8 + (p > 5.3 ? dal(q + 3.7, 23.) * sm(5.3, 5.6, p) * sm(6., 5.8, p) * .9 : vec3(0.)) + g) * (1. - .93 * ek), e = zemlya(q, p, t, n); return n + so + e;\n}\nfloat klub(vec2 P){ float a = .5, r = 0.; for (int i = 0; i < 4; i++) { float v = vn(P); r += a * mix(v, 1. - abs(2. * v - 1.), .38); P = vec2(P.x * 1.66 - P.y * 1.24, P.x * 1.24 + P.y * 1.66) + 3.7; a *= .52; } return r; }\nvec4 oblaka(vec2 q, float p, float t){\nfloat sil = sm(6.24, 6.42, p) * sm(6.82, 6.52, p); if (sil <= 0.) return vec4(0.); float X = (p - 6.2) * 7.5 + t * .010, f = fract(X), a = 0.; vec3 c = vec3(0.); vec2 dr = vec2(t * .010, t * .003);\nfor (int j = 0; j < 3; j++) { float y = float(j) + 1. - f, m = exp2(y * 1.25) * .42, id = floor(X) + float(j); vec2 P = q * m + dr * m + h3(vec3(id, 4., 9.)).xy * 37.; float w = vn(P * .8) * .62 + vn(P * 1.9 + 8.) * .38, n = klub(P * 1.7), d = w * .62 + n * .46;          \nfloat po = .66 - .40 * sil, pl = sm(po - .03, po + .24 + .20 * sm(1., 0., y), d) * sm(0., .55, y) * sm(3., 2.3, y), n2 = klub((P + vec2(-.085, .040)) * 1.7), sv = sm(-.15, 1.15, .42 + (n - n2) * 1.05 + (d - po) * .85); c += (1. - a) * pl * mix(vec3(.0075, .0100, .0155), vec3(.050, .064, .090), sv); a += (1. - a) * pl; }\nfloat pk = sm(6.36, 6.42, p) * sm(6.58, 6.50, p); c += (1. - a) * vec3(.006, .009, .014) * pk; a = mix(a, 1., pk); return vec4(c, a);\n}\nvec3 plyonka(vec3 x){ x *= 1.15; float mx = max(x.r, max(x.g, x.b)), m2 = mx * (2.51 * mx + .03) / (mx * (2.43 * mx + .59) + .14); vec3 a = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); a = clamp(.5 * a + .5 * x / max(mx, 1e-5) * m2, 0., 1.); return mix(a * 12.92, 1.055 * pow(a, vec3(1. / 2.4)) - .055, step(.0031308, a)); }\nvoid main(){vec2 c=vec2(gl_FragCoord.x,uKr.y-gl_FragCoord.y)*uKq.w-uKc,q=vec2(c.x,-c.y)*uKq.x;float p=uKq.y,t=uKq.z;vec2 s=log(1.+exp(min(vec2(-c.x,c.y)*uKs.xy,9.)*1.7))*.588;float f=exp(-uKs.z*(1.-exp(-1.15*dot(s,s))))*(1.-.85*uKs.w),n=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;\n#ifdef TUCHI\nvec4 b=oblaka(q,p,t);o=vec4(plyonka(b.rgb/max(b.a,1e-3)*f)*b.a,b.a);\n#else\no=vec4(plyonka(kosmos(q,p,t)*sm(4.56,4.94,p)*f)+n,1.);\n#endif\n}",V_KOS="void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.);}";
var F_SL=HEAD+"uniform sampler2D uTk;uniform vec2 uRz;out vec4 o;void main(){vec4 c=textureLod(uTk,gl_FragCoord.xy/uRz,0.);o=vec4(c.rgb+c.a*(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,c.a);}";
function KOSMOS_HOD(){var gu=0,zu= -.30,D=[-122,-100,-80,2,17,30,50,75,105,125];return function(p,dt){gu+= .042*dt;if(p<=6.02||p>6.9)zu+= .026*dt;else{var m=9,T=Math.PI*2;for(var i=0;i<D.length;i++){var e= -D[i]*Math.PI/180-zu;e-=T*Math.round(e/T);if(Math.abs(e)<Math.abs(m))m=e;}zu+=m*(1-Math.exp(-dt*2.6));}return{gu:gu%(Math.PI*2),zu:zu%(Math.PI*2)};};}
var VUZ="float h1(vec2 v){ vec3 a = fract(vec3(v.xyx) * .1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }\nfloat sm(float a, float b, float x){ x = clamp((x - a) / (b - a), 0., 1.); return x * x * (3. - 2. * x); }\nuniform sampler2D uNo;\nfloat vn(vec2 v){ vec2 i = floor(v), f = v - i; return textureLod(uNo, (i + f * f * (3. - 2. * f) + .5) / 256., 0.).r; }\nvec3 plyonka(vec3 x){ x *= 1.15; float mx = max(x.r, max(x.g, x.b)), m2 = mx * (2.51 * mx + .03) / (mx * (2.43 * mx + .59) + .14); vec3 a = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); a = clamp(.5 * a + .5 * x / max(mx, 1e-5) * m2, 0., 1.); return mix(a * 12.92, 1.055 * pow(a, vec3(1. / 2.4)) - .055, step(.0031308, a)); }\n",VSG="layout(location=0) in vec2 aP;uniform vec4 uSk;uniform vec2 uT;out vec2 vC;\n#ifdef DVOR\nuniform vec4 uSn,uQ;uniform float uMp;\nconst vec2 VE = vec2(.8434, .5373);          \nfloat tuchi2(vec2 P, float t){ vec2 q = (P - VE * 11. * t) / 240. + 2.3; float c = 0., a = .5; for (int i = 0; i < 6; i++) { c += a * vn(q); q = vec2(q.x * 1.60 - q.y * 1.24, q.x * 1.24 + q.y * 1.60) + 5.1; a *= .54; } return mix(.34, 1.06, sm(.36, .66, c)); }          \nfloat tuchi(vec2 P, float t){ vec2 q = P - VE * 12. * t; float c = vn(q / 150. + 3.7) * .30 + vn(q / 52.) * .40 + vn(q / 21. + 9.) * .30; return mix(.34, 1.06, sm(.18, .80, c)) * (.72 + .42 * vn(q / 31. + vec2(1.3, -t * .05))); }\n\n#endif\nuniform vec2 uV,uC;uniform float uPr,uKu;uniform vec4 uVg,uE,uSv;out vec4 vA;out vec3 vB;\n#ifndef DVOR\nuniform vec4 uGs,uGv,uGz,uGr,uGh,uGp,uGn,uGl;uniform vec3 uGc,uGp2;uniform float uKt;uniform sampler2D uGf;out vec3 vG;\n#endif\nvoid main(){gl_Position=vec4(aP.x*2.-1.,1.-aP.y*2.,0.,1.);vec2 dc=aP*uV-uC;"+
"vec2 dv=dc*uVg.x;dv*=vec2(dv.x<0.?uVg.y:uVg.z,dv.y>0.?uVg.w:uE.w);float vd=dot(dv,dv),vg=mix(.1,1.,1./(1.+vd*vd*.5+vd*.35));"+
"float uz=.18*uE.z;vec2 ds=(vec2(-dc.x,dc.y)*uSv.xy+uz)/(1.+uz);ds=max(ds,-ds*(vec2(.16,.24)+.42*uz));float ws=1.-exp(-2.2*pow(dot(ds,ds),mix(2.2,1.3,uE.z))),zh=1.-uPr;"+
"vec2 y=vec2(-dc.x,dc.y)*uSv.xy*vec2(1.6,1.824);float q=1./(1.+exp(((uV.x<700.?.54:.68)-log(exp(y.x)+exp(y.y))/1.6)/.46));"+
"vA=vec4(vg*zh*exp(-uSv.z*ws),ws,mix(vg,1.,.2)/vg,q);vec2 s=log(1.+exp(min(vec2(-dc.x,dc.y)*uSv.xy,9.)*1.7))*.588;vB=vec3(zh*mix(vg,1.,.75)*(1.-.85*q),exp(-dot(dc,dc)*uKu),exp(-uE.y*(1.-exp(-1.15*dot(s,s))))*(1.-.85*uSv.w));vec2 p=(dc-uSk.xy)*uSk.z;vC=vec2(0.,1.);\n#ifdef DVOR\nvec2 s2=(dc-uSn.xy)*uSn.z,P=vec2(uQ.x*s2.x+uQ.y*s2.y,uQ.y*s2.x-uQ.x*s2.y);float mp=uMp,t=uT.x;vC.y=mp > .30 ? tuchi2(P, t) : mp > .13 ? mix(tuchi(P, t), tuchi2(P, t), sm(.13, .30, mp)) : tuchi(P, t);\n#else\nvG=vec3(1.);vC.x=1.;if(uGs.w>0.){vec2 sp=aP*uV,m=(dc-uSk.xy)*uSk.z*1e3;m.y=-m.y;"+
"vec2 db=m+vec2(0.,uGp2.z-.92),dk=(sp-uGv.xy)*uGv.z,dz=(sp-uGz.xy)*uGz.z;float kw=dot(dk,vec2(-uGr.y,uGr.x)),ku=dot(dk,uGr.xy)+uGr.z*kw*kw,kt=smoothstep(-.22,1.,ku),fv=mix(1.,uGv.w,kt)*(1.-uGh.w*smoothstep(.7,2.5,ku));fv*=fv*fv*(1.-uGz.w*exp(-dot(dz,dz)));"+
"vec3 lg=uGs.z*(1.+exp(-dot(db,db)*.17)*dot(db,vec2(.26,.16)))*exp(log(fv)*vec3(uGp.x,1.,uGp.y))*vec3(1.11,.947,.975);"+
"vec2 dg=(sp-mix(uV*.5,uGp2.xy,.35))/max(uV.x,uV.y),cn=(sp-uGn.xy)*vec2(abs(uGn.z),uGn.w),cl=(sp-uGl.xy)*vec2(abs(uGl.z),uGl.w);float gd=dot(dg,dg),en=exp(-.11*dot(cn,cn)),el=exp(-.11*dot(cl,cl));"+
"float te=(1.-uGs.x*.54*en)*(1.-uGs.y*.40*el);vC.x=.5+.5*te;lg*=te*mix(1./(1.+gd*gd*uGp.z+gd*uGp.w),1.,uGr.w);"+
"float tn=(1.-1.36*uGs.w*(1.-uGs.w)*smoothstep(.48,.78,aP.y))*(1.-uKt*smoothstep(.46,.57,aP.y));vC.x*=tn;vG=tn*tn*lg*exp(-uGc.x-uGc.y*textureLod(uGf,vec2(m.x,-m.y)*uGc.z+.5,0.).rgb);}\n#endif\n}";
var F_OB="in vec4 vA;in vec3 vB;in vec2 vC;uniform sampler2DArray uW;uniform vec2 uRz,uV,uC;uniform sampler2D uDh;uniform vec4 uE,uSk,uA0,uA1,uA2,uO,uDk;uniform vec4 uNb;uniform vec2 uT;out vec4 o;\n"+VUZ+
"vec4 ves(vec2 p,vec4 L){vec2 a=abs(p)*L.x;float m=max(a.x,a.y)-(abs(L.y-1.)<.5?.17:0.);return vec4(p*L.x*.5+.5,L.z>-90.?1.-smoothstep(.68,.80,m):0.,max(L.z,L.w*smoothstep(.36,.62,m)));}\n"+
"vec3 mozk(vec2 p,float bl){vec4 a=ves(p,uA2),b;vec3 c=vec3(0.);if(a.z<1.){b=ves(p,uA1);if(b.z<1.)c=textureLod(uW,vec3(p*uA0.x*.5+.5,uA0.y),uA0.z+bl).rgb;if(b.z>0.)c=mix(c,textureLod(uW,vec3(b.xy,uA1.y),b.w+bl).rgb,b.z);}if(a.z>0.)c=mix(c,textureLod(uW,vec3(a.xy,uA2.y),a.w+bl).rgb,a.z);return c;}\n"+
"vec3 komn(vec2 p,float bl){vec3 c=mozk(p,bl);vec2 d=(p-uDk.xy)*uDk.z;if(max(abs(d.x),abs(d.y))<.5){vec2 g=textureLod(uDh,d+.5,0.).rg;c*=1.+uDk.w*(g.x-.49804)+uNb.yzw*g.y;}float r=length(p);c+=vec3(.50,.76,1.12)*(uNb.x*c.g/((c.g+.10)*(1.+r*r*(.22+.03*r*r))));"+
"return c*(1.-.84*uO.x*smoothstep(.92,2.54,r))*(1.-smoothstep(2.9,3.8,r));}\n"+
"vec3 svet(vec3 c){vec3 k=c*vB.x;c*=vA.x;float L=(.5*dot(c,vec3(.25,.6,.15))+.39)*vA.y*3.7037;c*=inversesqrt(1.+L*L)*(1.+vA.y*vec3(.26,-.065,-.30))*vA.z;if(uE.z>0.){float q=vA.w;k+=.26*(1.-q)*k*(1.-min(k,1.));L=1.8*q*q*dot(k,vec3(.25,.6,.15));c=mix(c,k*inversesqrt(1.+L*L)*(1.+vec3(.195,-.04875,-.225)*q),uE.z);}return c;}\n";
var MAIN="void main(){vec2 dc=vec2(gl_FragCoord.x,uRz.y-gl_FragCoord.y)*(uV.x/uRz.x)-uC;float bl=uE.x*length(dc),n1=(fract(52.9829189*fract(dot(gl_FragCoord.xy+uT.y,vec2(.06711056,.00583715))))-.5)/255.;";
var F_KOM=F_OB+"in vec3 vG;uniform vec4 uGs,uGh,uGk;uniform vec2 uGe;\nvec3 kr(vec3 x){return x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);}\n"+
"vec3 obr(vec3 c){vec3 y=c*(c*(c*.305306+.682171)+.012523);float a=max(y.r,max(y.g,y.b)),q=.59*a-.03,m=(q+sqrt(q*q+.56*a*(2.51-2.43*a)))/(2.*(2.51-2.43*a)),k=a/max(m,1e-5);vec3 x=y/(.6+.5*k),n=x*(2.51*x+.03),d=x*(2.43*x+.59)+.14;return max(x-(.5*n/d+.5*k*x-y)/(.5*((5.02*x+.03)*d-n*(4.86*x+.59))/(d*d)+.5*k),0.);}\n"+
"float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}\n"+MAIN+
"vec3 k=komn((dc-uSk.xy)*uSk.z,bl),c=uGs.w<1.?svet(k)*vC.x:vec3(0.);if(uGs.w>0.){vec3 x=obr(k)*vG;float y0=dc.y+uC.y;if(y0<uGh.x){float yh=dot(x,vec3(.2126,.7152,.0722)),h=mix(uGh.y,uGh.z,smoothstep(uGk.z,uGk.w,dc.x+uC.x));x*=mix(1.,h*(1.-exp(-yh/h))/max(yh,1e-5),smoothstep(uGh.x-1.,uGh.x-4.,y0));}"+
"float m=max(x.r,max(x.g,x.b));vec3 y=min(.5*kr(x)+.5*kr(vec3(m))/max(m,1e-5)*x,1.),f=mix(y*12.92,1.055*pow(max(y,1e-6),vec3(1./2.4))-.055,step(.0031308,y));float L=min(dot(f,vec3(.25,.6,.15)),1.);f+=(h21(floor(gl_FragCoord.xy/uGe.x)+uGe.y)-.5)*(.007+.09*L*(1.-L));c=mix(c,f,uGs.w);}o=vec4(c+n1,1.);}";
var F_DVOR=F_OB+"uniform vec4 uSn,uQ,uB0,uB1,uB2;uniform float uMp;uniform vec2 uGa;\nuniform vec4 uMa[4];uniform int uMk;\nuniform sampler2D uZi /* zhizn.png, LINEAR без mipmap: r дым; через texelFetch: g дом, b крона (старшие 4 бита) и сила окна (младшие); ±200 м */;\nconst vec2 VE = vec2(.8434, .5373);          \nfloat dymS(vec2 P, float t){ vec2 q = P - vec2(-5.102, 1.081); float u = dot(q, VE), v = dot(q, vec2(-VE.y, VE.x)); if (u < -.3 || u > 22. || abs(v) > 6.) return 0.; v -= (vn(vec2(u * .42 - t * .95, 3.)) - .5) * u * .42; float w = .15 + .135 * max(u, 0.); vec2 a = q - VE * 2.4 * t; float n = mix(vn(a * 2.6) * .6 + vn(a * 5.9 + 4.) * .4, vn(a * 1.05 + 2.) * .62 + vn(a * 2.6) * .38, sm(.5, 7., u)); return exp(-v * v / (w * w)) * exp(-max(u, 0.) / 7.5) * sm(.12, .95, n + .25 * exp(-u * .8)) * sm(-.25, .05, u) * .92; }\nvec3 derevnya(vec3 Lu, vec3 La, vec2 P, float mp, float t){\nfloat T = vC.y; vec3 Z = vec3(0.); if (max(abs(P.x), abs(P.y)) < 199.) { vec2 zu = vec2(P.x, -P.y) / 400. + .5; Z = texelFetch(uZi, ivec2(zu * 1024.), 0).rgb; if (Z.r > 0.) Z.r = texture(uZi, zu).r; }\nfloat id = floor(Z.g * 255. + .5), bb = floor(Z.b * 255. + .5), si = mod(bb, 16.) / 15.; Z.b = floor(bb / 16.) / 15.; if (id > 19.) { float r = h1(vec2(id, 3.)), q = t / (90. + 150. * r) + r * 17., k = floor(q), a = step(.24, h1(vec2(id, k))), b = step(.24, h1(vec2(id, k + 1.))); La *= mix(1., mix(a, b, sm(.996, 1., fract(q))) * .94 + .06, si); if (r > .90) La *= mix(vec3(1.), mix(vec3(1.), vec3(.55, .80, 1.45), .55) * (.62 + .60 * vn(vec2(t * 2.6, id))), si); }\nif (Z.b > .02) { float po = .30 + .70 * vn((P - VE * 5. * t) / 19.); vec2 a = P / max(.22, mp * 1.3); Lu *= 1. + Z.b * po * 1.25 * sm(.16, .05, Lu.g) * (vn(a + vec2(t * 2.3, -t * 1.4)) * vn(a * .63 - vec2(t * 1.6, -t * 2.1)) * 2.2 - .55); }\nvec3 c = Lu * T + La;\nvec2 e = (P - vec2(-38., 92.)) / vec2(30., 19.); if (dot(e, e) < 1.) { float b = vn(P * 1.9 + vec2(t * .8, -t * .5)) * vn(P * 2.7 - vec2(t * .6, t * .9)); vec2 g = (P - vec2(-41., 90.)) / vec2(15., 7.); c += vec3(.72, .84, 1.) * pow(b, 5.) * 1.7 / (1. + mp * 3.) * exp(-dot(g, g)) * T * sm(1., .7, dot(e, e)) * step(dot(Lu, vec3(1.)), .12); }\nfor (int i = 0; i < uMk; i++) { vec4 ma = uMa[i]; vec2 d = ma.zw, n = vec2(-d.y, d.x), o = P - ma.xy + n * 1.45; if (dot(o, o) > 4900.) continue;\nfloat u = dot(o, d), w = dot(o, n), a = u - 2.1; vec3 al = clamp(Lu * 3.2 + La * .15, .016, .50); if (a > 0.) { float s = .42 + .13 * a, l1 = w - .62, l2 = w + .62; c += al * vec3(1., .95, .84) * (exp(-l1 * l1 / (2. * s * s)) + exp(-l2 * l2 / (2. * s * s))) * 1.5 / (1. + a * a / 110.) * sm(0., 2.5, a) * sm(62., 30., a); }\nc += al * vec3(1., .07, .03) * .55 * exp(-(w * w + (u + 3.6) * (u + 3.6)) / 4.) ; float ku = sm(.0, -.10 - mp, max(abs(u) - 2.15, abs(w) - .84)); vec3 cv = i == 1 ? vec3(.20) : i == 2 ? vec3(.07, .02, .02) : vec3(.03, .035, .045); c = mix(c, cv * T * .45 * (abs(u + .25) < 1.25 && abs(w) < .66 ? .8 : .45), ku);\nfloat R = max(.13, mp * .75); vec2 f1 = vec2(u - 2.12, abs(w) - .62), f2 = vec2(u + 2.12, abs(w) - .66); c += vec3(1., .96, .88) * 2.6 * exp(-dot(f1, f1) / (R * R)) + vec3(1., .06, .03) * .9 * exp(-dot(f2, f2) / (R * R)); }\nvec2 a = (P - VE * 2.6 * t) / max(1.5, mp * 2.); float D = Z.r < .004 ? 0. : Z.r * sm(.18, .72, vn(a) * .6 + vn(a * 2.2 + 7.) * .4) * 1.1; vec3 dc = vec3(.060, .078, .112) * T * (length(P) < 26. ? 1. : 1.7);\nif (length(P) < 26.) { c *= 1. - .30 * dymS(P + vec2(-.3, -.75), t); float s = dymS(P, t); D = max(D, s); }\nreturn mix(c, dc + c * .25, clamp(D, 0., 1.) * .80);\n}\n"+
"void para(vec2 p,vec4 L,float l,float k,inout vec4 A){vec4 c=textureLod(uW,vec3(p*abs(L.x)*.5+.5,L.y),l);if(L.x>0.)c*=vec4(.832,.832,.832,.667);A=mix(A,c,k);}\n"+
"vec3 lin(vec3 c){return c*(c*(c*.305306+.682171)+.012523);}\n"+
MAIN+"vec2 s=(dc-uSn.xy)*uSn.z,P=vec2(uQ.x*s.x+uQ.y*s.y,uQ.y*s.x-uQ.x*s.y),k=vec2(uQ.z*P.x+uQ.w*P.y,uQ.z*P.y-uQ.w*P.x);vec2 e=abs(k)-vec2(.31875,.526);float sd=length(max(e,0.))+min(max(e.x,e.y),0.),h=max(uMp*.7,uO.w),st=smoothstep(h,-h,sd),kr=(1.-st)*(1.-smoothstep(.45,1.,uO.z));vec3 c=vec3(0.);"+
"if(kr<1.){c=komn((dc-uSk.xy)*uSk.z,bl);float z=uO.y*vB.y;c=1.-pow(1.-min(c+z*vec3(.062,.047,.033),.996),1.+z*vec3(1.05,.82,.60));c=svet(c);}"+
"if(kr>0.){vec2 pv=vec2(P.x,-P.y),pk=vec2(k.x,-k.y),p0=uB0.x<0.?pk:pv,p1=uB1.x<0.?pk:pv,p2=uB2.x<0.?pk:pv;vec4 q=ves(p2,vec4(abs(uB2.x),uB2.yzw)),b;vec4 U=vec4(0.);if(q.z<1.){b=ves(p1,vec4(abs(uB1.x),uB1.yzw));if(b.z<1.){para(p0,uB0,uB0.z+bl,1.,U);vec2 a=abs(p0*uB0.x);float w=smoothstep(.99,.90,max(a.x,a.y));U*=w;}if(b.z>0.)para(p1,uB1,b.w+bl,b.z,U);}if(q.z>0.)para(p2,uB2,q.w+bl,q.z,U);"+
"vec3 A=plyonka(derevnya(lin(U.rgb)*uGa.x,U.a*(U.a*(U.a*.305306+.682171)+.012523)*uSn.w*vec3(1.,.485,.152),P,uMp,uT.x)*(1.-uO.z)*vB.z);float sh=smoothstep(.46,.64,1.-vB.z),L=dot(A,vec3(.25,.6,.15))-.106;if(L>0.)A*=(.106+L/(1.+uGa.y*sh*L))/(.106+L);c=mix(c,A,kr);}o=vec4(c+n1,1.);}";
var F_DOWN=HEAD+"uniform sampler2DArray uW;uniform vec4 uM;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/uM.y,d=vec2(.25)/uM.y;vec4 c=vec4(0.);for(int j=0;j<2;j++)for(int i=0;i<2;i++)c+=pow(textureLod(uW,vec3(u+d*vec2(float(i)*2.-1.,float(j)*2.-1.),uM.x),0.),vec4(2.2));o=pow(c*.25,vec4(1./2.2));}";
var F_ALF=HEAD+"uniform sampler2D uA;out vec4 o;void main(){vec3 c=texelFetch(uA,ivec2(gl_FragCoord.xy),0).rgb;o=vec4(max(c.r,max(c.g,c.b)));}";
var WORLDS=[{K:3.1623},{K:3.1623,pass:1},{K:3.1623,pass:1},{K:3.1623,pass:1},{K:16,pass:1},{K:16},{K:16},{K:16},{K:16}];
function start(S){
var STAT=W.__b5,g=S.geo(function(ng){g=ng;S.emit("geo");});
var c=S.holst=S.el("canvas","b5-cv"),gl=null,lost=false,i;
c.style.opacity="0";c.style.transition="opacity 1.2s cubic-bezier(.2,.8,.2,1)";
if(!STAT.noGL){try{gl=c.getContext("webgl2",{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false});}catch(e){gl=null;}}
var lampEl=D.querySelector(".hero-lamp");
function net(){lost=true;c.style.display="none";if(lampEl)lampEl.style.removeProperty("--nb-hole");S.net=true;}
var NW=WORLDS.length,ZP=[],ZL=0,NS=MU.length+MK.length;
for(i=0;i<NW;i++){ZP.push(ZL);ZL+=LN(WORLDS[i].K);}
var small=g.phone||Math.max(W.innerWidth,W.innerHeight)<900,N=STAT.n15||(small?1024:1536),MIPS=6,kar=null,par=null,Sk=null,vao,vaoS,fb,tW,tL=null,pAl,pDown,pKo=null,pTu=null,pSl=null,tT=null,fT=null,CP=[],tw=0,th=0,tN,pDv=null,pKm=null,nI=0;
function shader(t,src){var s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);return s;}
function program(fs,vs){var p=gl.createProgram(),a=shader(gl.VERTEX_SHADER,HEAD+vs),b=shader(gl.FRAGMENT_SHADER,fs);gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);return{p:p,fs:b,u:null,bad:false};}
function godny(P){
if(!P||P.bad)return false;if(P.u)return true;if(!STAT.manual&&par&& !gl.getProgramParameter(P.p,par.COMPLETION_STATUS_KHR))return false;
if(!gl.getProgramParameter(P.p,gl.LINK_STATUS)){P.bad=true;if(W.console&& !lost)console.warn("b5 15: шейдер не собрался —",gl.getShaderInfoLog(P.fs)||gl.getProgramInfoLog(P.p));return false;}
var u={},n=gl.getProgramParameter(P.p,gl.ACTIVE_UNIFORMS),k,nm;for(k=0;k<n;k++){nm=gl.getActiveUniform(P.p,k).name;u[nm]=gl.getUniformLocation(P.p,nm);}P.u=u;return true;
}
function par2(t,min,mag){gl.texParameteri(t,gl.TEXTURE_MIN_FILTER,min);gl.texParameteri(t,gl.TEXTURE_MAG_FILTER,mag);gl.texParameteri(t,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(t,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);}
if(gl)try{
kar=B5.karta(gl);if(!STAT.n15&&kar.slab&&N>1024)N=1024;N=Math.min(N,gl.getParameter(gl.MAX_TEXTURE_SIZE)||2048);par=gl.getExtension("KHR_parallel_shader_compile");
vao=gl.createVertexArray();fb=gl.createFramebuffer();gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
var nx=44,ny=28,v=[],q=[],j;for(j=0;j<=ny;j++)for(i=0;i<=nx;i++){v.push(i/nx,j/ny);if(i<nx&&j<ny){var o0=j*(nx+1)+i;q.push(o0,o0+nx+1,o0+1,o0+1,o0+nx+1,o0+nx+2);}}nI=q.length;
vaoS=gl.createVertexArray();gl.bindVertexArray(vaoS);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(q),gl.STATIC_DRAW);gl.bindVertexArray(vao);
var nb=new Uint8Array(65536),nq;for(nq=0;nq<65536;nq++)nb[nq]=hs(nq&255,7+(nq>>8))*256;tN=gl.createTexture();gl.activeTexture(gl.TEXTURE13);gl.bindTexture(gl.TEXTURE_2D,tN);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,nb);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
pDown=program(F_DOWN,V_KOS);pAl=program(F_ALF,V_KOS);tW=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tW);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,MIPS+1,gl.RGBA8,N,N,NS);
par2(gl.TEXTURE_2D_ARRAY,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAX_LEVEL,MIPS);
}catch(e2){if(W.console)console.warn("b5 15:",e2.message);gl=null;}
if(!gl){net();return;}
STAT.gl++;
var tiho=D.createElement("style");tiho.textContent=".wallpaper{animation:none!important}.hn-neb{display:none!important}";D.head.appendChild(tiho);S.onStop(function(){tiho.remove();});
if(lampEl&& !STAT.nohole15)lampEl.style.setProperty("--nb-hole","transparent");
S.onStop(function(){STAT.gl--;STAT.meter=null;STAT.v15=null;STAT.poseq15=null;if(lampEl)lampEl.style.removeProperty("--nb-hole");try{var e=gl&&gl.getExtension("WEBGL_lose_context");if(e)e.loseContext();}catch(er){}gl=null;});
S.bind("slom",function(){if(!lost)net();});
S.on(c,"webglcontextlost",function(e){e.preventDefault();if(lost)return;net();if((STAT.poter=(STAT.poter||0)+1)<3){STAT.slab15=1;S.timeout(B5.zanovo,1500);}});
var OCH=[],nado=true;
SLOI.k.forEach(function(b,n){OCH.push({b:b,u:4+n,rep:n>0,st:0,pr:0});});OCH.push({b:SLOI.z,u:7,near:true,st:0,pr:0});
SLOI.u.forEach(function(b,n){OCH.push({b:b,l:n>>1,al:n%2,u:n%2?0:1,st:0,pr:0});});SLOI.m.forEach(function(b,n){OCH.push({b:b,l:MU.length+n,st:0,pr:0});});var qDh={b:SLOI.d,u:8,near:true,st:0,pr:0};if(SLOI.d)OCH.push(qDh);else qDh.st=9;
var posl=OCH[4+MU.length*2-1];
function est(l){return OCH[4+l].st===3;}
function vse(a,b){for(var i=a;i<b;i++)if(OCH[i].st!==3&&OCH[i].st!==9)return false;return true;}
function mips(layer){
if(!godny(pDown))return false;gl.bindVertexArray(vao);gl.useProgram(pDown.p);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tW);gl.uniform1i(pDown.u.uW,1);gl.disable(gl.BLEND);
gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
for(var l=1,n=N>>1;l<=MIPS;l++,n>>=1){gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_BASE_LEVEL,l-1);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAX_LEVEL,l-1);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,tW,l,layer);gl.viewport(0,0,n,n);gl.uniform4f(pDown.u.uM,layer,n,0,0);gl.drawArrays(gl.TRIANGLES,0,3);}
gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_BASE_LEVEL,0);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAX_LEVEL,MIPS);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,null,0,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return true;
}
function alfa(layer,est){
gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,tW,0,layer);gl.viewport(0,0,N,N);gl.colorMask(false,false,false,true);
if(est){gl.bindVertexArray(vao);gl.useProgram(pAl.p);gl.uniform1i(pAl.u.uA,12);gl.drawArrays(gl.TRIANGLES,0,3);}else{gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);}
gl.colorMask(true,true,true,true);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,null,0,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
}
function zov(q){q.st=1;B5.kartinka(q.b,q.l==null||N===1536?0:N,true,function(b){if(!gl){B5.zakryt(b);return;}if(!b){q.st= ++q.pr<4?8:9;q.kogda=performance.now()+1500*q.pr;return;}q.im=b;q.y=0;q.st=2;});}
function vlozhit(q){
gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
if(q.al){
var A=OCH[OCH.indexOf(q)-1],h1=Math.min(N-q.y,STAT.zakryto||STAT.manual?N:512);if(A.st===9){B5.zakryt(q.im);q.im=null;q.st=9;return true;}if(A.st!==3|| !godny(pAl))return false;
gl.activeTexture(gl.TEXTURE12);if(!tL){tL=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tL);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,N,N);par2(gl.TEXTURE_2D,gl.NEAREST,gl.NEAREST);}gl.bindTexture(gl.TEXTURE_2D,tL);
if(q.y<N){gl.pixelStorei(gl.UNPACK_SKIP_ROWS,q.y);gl.texSubImage2D(gl.TEXTURE_2D,0,0,q.y,N,h1,gl.RGBA,gl.UNSIGNED_BYTE,q.im);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0);q.y+=h1;return false;}
if(!godny(pDown))return false;alfa(q.l,true);mips(q.l);if(q===posl){gl.deleteTexture(tL);tL=null;}
}else if(q.l==null){
q.t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+q.u);gl.bindTexture(gl.TEXTURE_2D,q.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,q.im);
if(q.near)par2(gl.TEXTURE_2D,gl.LINEAR,gl.LINEAR);else{par2(gl.TEXTURE_2D,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR);if(q.rep)gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.generateMipmap(gl.TEXTURE_2D);}
}else if(q.y<N){
var hh=Math.min(N-q.y,STAT.zakryto||STAT.manual?N:512);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tW);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,q.y);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,q.y,q.l,N,hh,1,gl.RGBA,gl.UNSIGNED_BYTE,q.im);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0);q.y+=hh;return false;
}else{if(!godny(pDown))return false;if(q.u)alfa(q.l,false);mips(q.l);}
B5.zakryt(q.im);q.im=null;q.b=null;q.st=3;nado=true;return true;
}
function gruzit(){
var t0=performance.now(),lim=B5.mozhno(S),i,k=0,q,ost=0,y;
for(i=0;i<OCH.length;i++){q=OCH[i];if(q.st===3||q.st===9)continue;ost++;if(q.st===8&&t0>q.kogda)q.st=0;if(q.st===0&&k<3)zov(q);if(q.st===1||q.st===2)k++;if(k>=3)break;}
for(i=0;i<OCH.length&&performance.now()-t0<lim;i++){q=OCH[i];while(q.st===2&&performance.now()-t0<lim){y=q.y;if(vlozhit(q)||q.y===y)break;}}
return!ost;
}
function sborka(){
if(!pKo)pKo=program(HEAD+F_KOS,V_KOS);else if(!pKo.u&& !pKo.bad)godny(pKo);else if(!pDv)pDv=program(HEAD+F_DVOR,"#define DVOR\n"+VUZ+VSG);else if(!pDv.u&& !pDv.bad)godny(pDv);else if(!pKm)pKm=program(HEAD+F_KOM,VUZ+VSG);else if(!pKm.u&& !pKm.bad)godny(pKm);else if(!pTu)pTu=program(HEAD+"#define TUCHI\n"+F_KOS,V_KOS);else if(!pTu.u&& !pTu.bad)godny(pTu);else if(!pSl)pSl=program(F_SL,V_KOS);else if(!pSl.u&& !pSl.bad)godny(pSl);
if(pKo.bad||pDv&&pDv.bad||pKm&&pKm.bad){net();return true;}return!!(pSl&&(pSl.u||pSl.bad));
}
var P=S.pointer(),T=0,dtK=0,cw=0,ch=0,kcv=1,plot={k:Math.min(1,W.devicePixelRatio||1)},drawn=false,sv=[0,0],sobrano=false,baking=true,zhdal=0,gotovo=false;
var st={mimo:null,z:poseZ(STAT.z15!=null?STAT.z15:4.5),v:0,dir:1,launch:0,ex:0,ey:0,evx:0,evy:0,push:0,lx:0,ly:0,moved:false,sp:0,on:0,wasDown:false};
var tilt={on:false,g0:0,b0:0,x:0,y:0};
function poseZ(x){var i=Math.floor(x),f=x-i,k=((i%NW)+NW)%NW;return Math.floor(i/NW)*ZL+ZP[k]+f*LN(WORLDS[k].K);}
function locate(z){
var n=Math.floor(z/ZL),zm=z-n*ZL,i=NW-1;while(i>0&&ZP[i]>zm)i--;
return{i:i,d0:zm-ZP[i],d1:(i+1<NW?ZP[i+1]:ZL)-zm};
}
function idx(z){var lo=locate(z);return Math.floor(z/ZL)*NW+lo.i+lo.d0/LN(WORLDS[lo.i].K);}
function mirGotov(i){var u=4+MU.length*2,k;if(i>3&&i<7)return godny(pKo)&&vse(0,3);if(i>6){k=MU.length;while(k-- &&MU[k]<24){}return godny(pDv)&&vse(3,i>7?u:4+2*(k+1));}return godny(pKm)&&vse(u,u+[3,5,7,7][i]);}
STAT.meter=function(n){var t0=performance.now();for(var i=0;i<(n||1);i++){draw();gl.finish();}var px4=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px4);return{ms:(performance.now()-t0)/(n||1),w:cw,h:ch};};
function size(){
if(!gl||lost)return;
var dpr=Math.min(2.5,W.devicePixelRatio||1),bud=(g.phone?1.5:3.5)*1e6,kmax=Math.min(dpr,Math.sqrt(bud/(g.vw*g.vh)));
var k=Math.min(kmax,STAT.qLock?1:plot.k);if(STAT.rs)k=STAT.rs;
var w=Math.max(2,Math.round(g.vw*k)),h=Math.max(2,Math.round(g.vh*k));
if(w!==cw||h!==ch){cw=w;ch=h;c.width=w;c.height=h;}kcv=k;
sv=kSlovam(g);
if(drawn&&STAT.manual)draw();
}
size();
S.bind("geo",function(){size();nado=true;if(drawn&&B5.stoit())draw();});S.bind("q",size);
var storozh=B5.storozh(S,plot,function(){return Math.abs(st.v)> .3;},size);
var pol=D.permissionsPolicy||D.featurePolicy,okTilt=true;
try{if(pol&&pol.allowsFeature&&(!pol.allowsFeature("accelerometer")|| !pol.allowsFeature("gyroscope")))okTilt=false;}catch(e3){okTilt=false;}
if(okTilt&&"ondeviceorientation"in W)S.on(W,"deviceorientation",function(e){
if(e.gamma==null||e.beta==null)return;
if(!tilt.on){tilt.on=true;tilt.g0=e.gamma;tilt.b0=e.beta;}
tilt.g0+=(e.gamma-tilt.g0)* .004;tilt.b0+=(e.beta-tilt.b0)* .004;
tilt.x=clamp((e.gamma-tilt.g0)/20,-1,1);tilt.y=clamp((e.beta-tilt.b0)/20,-1,1);
},{passive:true});
var V0= .05,V1= .6,VL=1.2;
B5.kasanie(S,function(){st.launch=stops(locate(st.z)).d1< .55?2:1;st.dir=1;st.mimo=null;});
function stops(lo){
var d0=lo.d0,d1=lo.d1,k=lo.i;
while(WORLDS[k].pass&&k!==4){k=(k+NW-1)%NW;d0+=LN(WORLDS[k].K);}
k=(lo.i+1)%NW;while(WORLDS[k].pass){if(k===4){d1+= .8;break;}d1+=LN(WORLDS[k].K);k=(k+1)%NW;}
return{d0:d0,d1:d1};
}
function field(lo){var s=stops(lo);return V0+(V1*(s.d0+s.d1)/LN(16)-V0)*smooth((s.d0- .12)/ .45)*smooth((s.d1- .1)/ .55);}
function solve(dt){
var on= !S.reduced&&P.has&&(P.touch?(P.down||S.t-P.at<1.6):true)?1:0,a=g.hole.s* .5,cx=g.hole.x+a,cy=g.hole.y+a;
var vx=0,vy=0;
if(P.touch&&P.down!==st.wasDown){st.wasDown=P.down;st.moved=false;}
if(on){if(dt>0&&st.moved){vx=(P.x-st.lx)/dt;vy=(P.y-st.ly)/dt;}st.moved=true;}else st.moved=false;
st.lx=P.x;st.ly=P.y;st.sp+=(Math.sqrt(vx*vx+vy*vy)-st.sp)* .4;
st.on+=(on-st.on)*(1-Math.exp(-dt*(on?6:1.2)));
var tx= .32*Math.sin(T* .21)+ .12*Math.sin(T* .13+1.3),ty= .2*Math.sin(T* .17+ .6),kk=smooth(st.on);
if(tilt.on){tx+=tilt.x;ty+=tilt.y;}
else if(on){tx=tx*(1-kk)+kk*clamp((P.x-cx)/(g.vw* .42),-1.2,1.2);ty=ty*(1-kk)+kk*clamp((P.y-cy)/(g.vh* .42),-1.2,1.2);}
var w=5.5,ax,ay,n2;
for(n2=0;n2<2;n2++){ax= -2*w*st.evx-w*w*(st.ex-tx);ay= -2*w*st.evy-w*w*(st.ey-ty);st.evx+=ax*dt* .5;st.evy+=ay*dt* .5;st.ex+=st.evx*dt* .5;st.ey+=st.evy*dt* .5;}
if(S.reduced){st.ex=st.ey=0;}
if(STAT.freeze15===2){st.v=0;return;}
var lo=locate(st.z),dist=Math.sqrt((P.x-cx)*(P.x-cx)+(P.y-cy)*(P.y-cy));
var vr=on&&dist>1?((P.x-cx)*vx+(P.y-cy)*vy)/dist:0;
st.push+=(clamp(-vr/a,-60,60)-st.push)*(1-Math.exp(-dt*14));if(!on)st.push*=Math.exp(-dt*8);
var vt=st.dir*field(lo);
if(st.launch){var sp0=stops(lo),dl=Math.sqrt((sp0.d0+sp0.d1)/LN(16));vt=Math.max(vt,VL*dl);if(st.launch===2){if(sp0.d0< .5&&sp0.d1> .55)st.launch=1;}else if(sp0.d0> .7*dl&&sp0.d1> .2)st.launch=0;}
var imp=Math.abs(st.push)>14? .06*(st.push-14*(st.push>0?1:-1)):0;
if(imp){vt+=imp;if(imp< -.5){var ot=stops(lo);if(st.mimo==null){if(ot.d0< .6)st.mimo=st.z-ot.d0;else if(ot.d1< .55)st.mimo=st.z+ot.d1;}st.dir= -1;st.launch=0;}else if(imp> .5){st.dir=1;st.mimo=null;}}
if(st.mimo!=null){var sp1=stops(lo),dm=Math.sqrt((sp1.d0+sp1.d1)/LN(16));vt=Math.min(vt,-VL*dm);if(st.z<st.mimo- .2&&sp1.d1> .7*dm)st.mimo=null;}
if(!gotovo&& !STAT.manual)vt=0;
if(vt>0&&((!mirGotov((lo.i+1)%NW)&&lo.d1<1.6)||(!mirGotov((lo.i+2)%NW)&&lo.d1< .5)))vt=Math.min(vt,.03);
if(vt<0&& !mirGotov((lo.i+NW-1)%NW)&&lo.d0< .6)vt=Math.max(vt,-.01);
st.v+=(vt-st.v)*(1-Math.exp(-dt*(st.launch||st.mimo!=null?5:2.2)));
if(S.reduced||STAT.freeze15)st.v=0;
st.z+=st.v*dt;
if(st.dir<0&&st.mimo==null&&Math.abs(imp)< .1){lo=locate(st.z);if(stops(lo).d0< .1&&st.v> -.25){st.dir=1;}}
}
function hs(i,k){var v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v);}
function vsp(per,dl,k){var u=T/per+hs(k,1),n=Math.floor(u),f=(u-n)*per,t0=(per-dl)*hs(n,k+2);return f<t0||f>t0+dl?0:Math.pow(Math.sin(Math.PI*(f-t0)/dl),2)*(.55+ .45*hs(n,k+5));}
var MA=new Float32Array(16),nMa=0,cher=false,pl=[0,0,0];
function mashiny(r){
function y(x){return-32+40*Math.sin(x/160)+14*Math.sin(x/61+1)- .00012*x*x;}
var i,m=0,na,q,k,x,d,n;for(i=0;i<4;i++){na=i<2?1:-1;q=T*(.0205+ .0019*i)+i* .37+ .1;k=Math.floor(q);if(hs(k,i+51)< .30)continue;x=((q-k)- .5)*560*na;if(Math.abs(x)>r+74)continue;d=(y(x+1)-y(x-1))* .5;n=na/Math.sqrt(1+d*d);MA[m*4]=x;MA[m*4+1]=y(x);MA[m*4+2]=n;MA[m*4+3]=d*n;m++;}
return m;
}
function vdoh(){var ph=T/1.9+ .30*Math.sin(T* .19)+ .17*Math.sin(T* .071+1),f=ph-Math.floor(ph),b=f< .40?smooth(f/ .40):1-smooth((f- .40)/ .52);return b*(.88+ .12*Math.sin(T* .083+1));}
function sh1(x){var n=Math.floor(x),f=x-n;return hs(n,61)+(hs(n+1,61)-hs(n,61))*smooth(f);}
function nebo(){var ph=T/10.6+ .34*Math.sin(T* .067+2)+ .15*Math.sin(T* .151);return.43- .43*Math.cos(6.28318*ph)*(.80+ .20*Math.sin(T* .097+4))+ .14*sh1(T* .45+20);}
var Pg=null,tGf=null;
if(GL)(function(){var b=atob(GL.d),n=GL.n,a=new Uint8Array(n*n*4),i;for(i=0;i<n*n;i++){a[i*4]=b.charCodeAt(i*3);a[i*4+1]=b.charCodeAt(i*3+1);a[i*4+2]=b.charCodeAt(i*3+2);a[i*4+3]=255;}tGf=gl.createTexture();gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,tGf);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,a);par2(gl.TEXTURE_2D,gl.LINEAR,gl.LINEAR);})();
function plavno(x){x=Math.max(0,Math.min(1,x));return x< .2?x*x/ .32:x> .8?1-(1-x)*(1-x)/ .32:(x- .1)/ .8;}
function pole(u,zz){
var w=S.pole&&tGf?plavno((zz-9.5)/3):0;if(w>0)Pg=S.pole();if(!Pg)w=0;var kc=plavno((zz-9.5)/1.3);gl.uniform4f(u.uGs,w?Pg.cs[0]*kc:0,w?Pg.cs[1]*kc:0,w?Pg.li*(1- .44*(S.prok||0)):1,w);if(!w)return;
gl.uniform4fv(u.uGv,Pg.v);gl.uniform4fv(u.uGz,Pg.z);gl.uniform4fv(u.uGr,Pg.r);gl.uniform4f(u.uGh,st.bs?-99:Pg.h[0],Pg.h[1],Pg.h[2],Pg.h[3]);gl.uniform4fv(u.uGp,Pg.p);gl.uniform4fv(u.uGn,Pg.n);gl.uniform4fv(u.uGl,Pg.l);gl.uniform4fv(u.uGk,Pg.k);gl.uniform3f(u.uGp2,Pg.c[0],Pg.c[1],Pg.ys);gl.uniform2f(u.uGe,Pg.ze,T*60%64*1.7);gl.uniform3f(u.uGc,GL.a,GL.b,.5/GL.h);gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,tGf);gl.uniform1i(u.uGf,9);
}
var sl=new Float32Array(12);
function sloi(M,l0,step,r,px,dop){
var i,a= -1,k,pr=0,l;for(i=0;i<M.length;i++)if(est(l0+i*step)&&(a<0||M[i]* .68>r))a=i;if(a<0)return false;
sl[2]=sl[6]=sl[10]= -99;sl[0]=sl[4]=sl[8]=1;
for(i=a,k=0;i<M.length&&k<3;i++)if(est(l0+i*step)){l=LN(N/(2*M[i]*px))/Math.LN2- .3;sl[k*4]=(step>1&&M[i]<24.7? -1:1)/M[i];sl[k*4+1]=step>1?i:MU.length+i;sl[k*4+2]=Math.max(l,dop,-9);sl[k*4+3]=k?LN(pr/M[i])/Math.LN2:0;pr=M[i];k++;}
return true;
}
function dat(u,b){gl.uniform4f(u[b+"0"],sl[0],sl[1],sl[2],sl[3]);gl.uniform4f(u[b+"1"],sl[4],sl[5],sl[6],sl[7]);gl.uniform4f(u[b+"2"],sl[8],sl[9],sl[10],sl[11]);}
var hodK=KOSMOS_HOD(),ugK={gu:0,zu:0},KZ=6.46;
function risK(P,w,h,cx,cy,p){
if(!godny(P))return;var u=P.u,qs=clamp(Math.min(g.vw,g.vh)* .5,60,Math.max(120,cy*1.24))*(1+ .3*smooth((g.vw-600)/400)*(1-smooth((p-5.25)/ .55))),i,n;gl.bindVertexArray(vao);gl.useProgram(P.p);
for(i=0;i<3;i++){gl.activeTexture(gl.TEXTURE4+i);gl.bindTexture(gl.TEXTURE_2D,OCH[i].t);n=["uGa","uZa","uZb"][i];if(u[n])gl.uniform1i(u[n],4+i);}
shum(u);gl.uniform2f(u.uKr,w,h);gl.uniform2f(u.uKc,cx,cy);gl.uniform4f(u.uKq,1/qs,p,T,g.vw/w);gl.uniform4f(u.uKs,sv[0],sv[1],STAT.svK!=null?STAT.svK:1.2,S.prok||0);if(u.uGu)gl.uniform1f(u.uGu,ugK.gu);if(u.uZu)gl.uniform1f(u.uZu,ugK.zu);if(u.uPx)gl.uniform1f(u.uPx,g.vw/w/qs*(p<5.8&&w< .6*cw? .72:1));
gl.drawArrays(gl.TRIANGLES,0,3);
}
function tuchi(zz,cx,cy){
if(!godny(pTu)|| !godny(pSl))return false;var w=Math.max(8,Math.round(g.vw/6)),h=Math.max(8,Math.round(g.vh/6));gl.activeTexture(gl.TEXTURE14);
if(w!==tw||h!==th){if(tT){gl.deleteTexture(tT);gl.deleteFramebuffer(fT);}tT=gl.createTexture();fT=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,tT);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);par2(gl.TEXTURE_2D,gl.LINEAR,gl.LINEAR);gl.bindFramebuffer(gl.FRAMEBUFFER,fT);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tT,0);tw=w;th=h;}
gl.bindFramebuffer(gl.FRAMEBUFFER,fT);gl.viewport(0,0,w,h);risK(pTu,w,h,cx,cy,zz);return true;
}
function polozhit(w,h,t){gl.bindVertexArray(vao);gl.useProgram(pSl.p);gl.activeTexture(gl.TEXTURE14);gl.bindTexture(gl.TEXTURE_2D,t||tT);gl.uniform1i(pSl.u.uTk,14);gl.uniform2f(pSl.u.uRz,w,h);if(!t)gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);}
function shum(u){if(u.uNo){gl.activeTexture(gl.TEXTURE13);gl.bindTexture(gl.TEXTURE_2D,tN);gl.uniform1i(u.uNo,13);}}
function draw(cel){
if(!gl||lost|| !cw)return;
var a=g.hole.s* .5,cx=g.hole.x+a,cy=g.hole.y+a,zs=idx(st.z),zz,st1=false,mt;zs-=Math.floor(zs/NW)*NW;zz=zs<4?zs+9:zs;
if(!cel&& !drawn&& !(zz<KZ?godny(pKo)&&vse(0,3):mirGotov(zz>=9?0:7))){nado=true;return;}
var spd=Math.min(Math.abs(st.v),3)* .0012/a*58,X=Math.max(cx,g.vw-cx),Y=Math.max(cy,g.vh-cy),ug=Math.sqrt(X*X+Y*Y),em= .34*a* .8;
var Mr=Math.pow(zz<9?16:3.1623,zz-9),Z=RD*a/R0*Mr;
var dimH=zz<9?smooth((Mr- .190)/ .145):1,okE=1+smooth((Mr- .06)/ .12)*(.7222/Math.max(.0417,1-Mr/ .36)-1),okB= .056*smooth((Mr- .14)/ .18),okP=zz<9?1-smooth((Mr- .42)/ .38):0,okG=zz<9?2.4*(1-smooth((Mr- .012)/ .041)):0;
var kos=zz<KZ,dv= !kos&&zz<9&&dimH< .999,tu=zz>6.24&&zz<6.82,pok=zz>6.43&&zz<6.49,w1=smooth((zz-7.06)/ .86)*TH0,lr=zz<9?0:(zz-9)*LN(3.1623),zk=1- .4*smooth((lr- .6)/1.6)*smooth((4.4-lr)/1.2),zE=zz<9?0:smooth((zz-9-(g.phone? .2:.25))/ .95),VG=g.phone?[8.5,1,1,2.1,.8]:[9.5,1.5,.85,1.35,.9];
if(kos||tu)ugK=hodK(zz,cel?0:dtK);if(tu){gl.disable(gl.BLEND);if(!tuchi(zz,cx,cy))tu=pok=false;}
function kadr(w,h){
if(pok){polozhit(w,h);return;}if(kos){risK(pKo,w,h,cx,cy,zz);if(tu)polozhit(w,h);return;}
var P=dv?pDv:pKm,u,px=w/g.vw;if(!godny(P))return;u=P.u;gl.useProgram(P.p);gl.bindVertexArray(vaoS);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tW);gl.uniform1i(u.uW,1);shum(u);
gl.uniform2f(u.uRz,w,h);gl.uniform2f(u.uV,g.vw,g.vh);gl.uniform2f(u.uC,cx,cy);gl.uniform2f(u.uT,T,T*60%64*1.7);if(u.uPr)gl.uniform1f(u.uPr,1-(1- .44*(S.prok||0))*(1- .17*(zz<9?0:smooth((zz-10.8)/1.2))));if(u.uKt)gl.uniform1f(u.uKt,g.vw<560||g.vw>900||g.vh<g.vw*1.25?0:(g.vw<720?1:.55)*(.56*smooth((zz-9.9)/ .7)*(1-smooth((zz-11.1)/1.1))+ .10*smooth((zz-11)/1)*(1-smooth((zz-12.3)/ .55))));
if(u.uKu)gl.uniform1f(u.uKu,1/Math.pow((g.phone?2.5:3.7)*a,2));
gl.uniform4f(u.uVg,zk/(a*VG[0]),VG[1],VG[2],VG[3]);gl.uniform4f(u.uE,spd*(zz<9?1:1-smooth((zz-9.6)/ .9)),STAT.svK!=null?STAT.svK:1.2,zE,VG[4]);gl.uniform4f(u.uSv,sv[0],sv[1],STAT.sv15!=null?STAT.sv15:.25,S.prok||0);
gl.uniform4f(u.uO,okP,okG,dimH,okB);var nb=nebo(),nw=zz<9?1:1-smooth((zz-9.3)/3.1);nw*=qDh.st===3?(nb- .5)*NEB*1.5:0;gl.uniform4f(u.uNb,(.016+ .036*nb)*(zz<9?1:1-smooth((zz-11)/1.4)),nw* .58,nw* .90,nw*1.67);gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,qDh.t||null);gl.uniform1i(u.uDh,8);gl.uniform4f(u.uDk,DH[0],DH[1],.5/DH[2],qDh.st===3?DH[3]*VDH*(vdoh()- .35):0);if(u.uGs)pole(u,zz);
var ps=em*(zz<9? .62+ .38*smooth((Mr- .30)/ .30):1-smooth((zz-11)/1.4));gl.uniform4f(u.uSk,st.ex*ps,st.ey*ps,1/Z,0);
sloi(MK,MU.length*2,1,dv&&dimH< .45? .60:(ug+em)/Z,Z*px,-9);dat(u,"uA");
if(dv){
var Zn=Z*okE;gl.uniform4f(u.uSn,st.ex*em,st.ey*em,1/Zn,2.44-1.66*smooth((zz-7.2)/ .7));gl.uniform4f(u.uQ,Math.cos(w1),Math.sin(w1),Math.cos(TH0),Math.sin(TH0));gl.uniform1f(u.uMp,1/(Zn*px));gl.uniform1i(u.uMk,nMa=mashiny((ug+em)/Zn));gl.uniform4fv(u["uMa[0]"],MA);gl.uniform2f(u.uGa,3.4- .7*smooth((zz-7.1)/ .8),38-28*smooth(1-Math.abs(zz-8)/ .22));gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,OCH[3].t||null);gl.uniform1i(u.uZi,7);
sloi(MU,0,2,(ug+em)/Zn,Zn*px,okB?LN(1+okB*N/3.2* .5)/Math.LN2:-9);dat(u,"uB");
}
gl.drawElements(gl.TRIANGLES,nI,gl.UNSIGNED_SHORT,0);if(tu)polozhit(w,h);
}
gl.disable(gl.BLEND);
if(!cel&&drawn&& !st.bs&&Sk.nado()){st1=true;mt=Sk.nachat();kadr(mt.w,mt.h);Sk.razmyt();}
var sla=kar.slab||kar.proc|| !STAT.mera||plot.k<STAT.mera.kmax- .01,dvi= !pok&&(Math.abs(st.v)> .12||STAT.polet),tj= !dvi&& !pok&&(kar.proc||plot.k< .63)&& !STAT.rs15&&(zz>5.94&&zz<6.44||zz>6.9&&zz<8.5);
var kp=tj?(kos||zz>7.7?6:7):!dvi|| !sla&& !(zz>6.03&&zz<6.43)?8:zz<5.04?8:zz<5.78?3:zz<6.03?6:zz<6.07?5:zz<6.1?4:zz<6.21?2:zz<6.355?1:kos?0:zz<6.6?4:zz<6.84?5:zz<6.93?7:zz<7.1?8:zz<7.78?6:zz<7.95?5:zz<8.05?6:zz<8.24?5:zz<8.3?4:zz<8.5?8:zz<8.66?5:8;
if(sla&&dvi&&Math.abs(st.v)> .9&&zz>5.93&&zz<8.96)kp=Math.min(kp,5);STAT.km15=0;
if(kp<8&&godny(pSl)&& !cel){
var km=[.2,.3,.38,.48,.5,.66,.75,.88][kp],pw=Math.round(cw*km),ph=Math.round(ch*km),q=CP[kp];STAT.km15=km;
if(!q||q.w!==pw||q.h!==ph){if(q){gl.deleteTexture(q.t);gl.deleteFramebuffer(q.f);}q=CP[kp]={t:gl.createTexture(),f:gl.createFramebuffer(),w:pw,h:ph};gl.activeTexture(gl.TEXTURE14);gl.bindTexture(gl.TEXTURE_2D,q.t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,pw,ph);par2(gl.TEXTURE_2D,gl.LINEAR,gl.LINEAR);gl.bindFramebuffer(gl.FRAMEBUFFER,q.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,q.t,0);}
gl.bindFramebuffer(gl.FRAMEBUFFER,q.f);gl.viewport(0,0,pw,ph);kadr(pw,ph);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cw,ch);polozhit(cw,ch,q.t);
}else{gl.bindFramebuffer(gl.FRAMEBUFFER,cel?cel.f:null);gl.viewport(0,0,cel?cel.w:cw,cel?cel.h:ch);kadr(cel?cel.w:cw,cel?cel.h:ch);if(cel)return;}
if(st1)Sk.polozhit(cw);
if(!drawn){drawn=true;S.viden=true;B5.srazu(c);c.style.opacity="1";S.emit("viden");}
}
Sk=B5.steklo(S,gl);
STAT.poseq15=function(z,ex,ey){st.z=poseZ(z);st.v=0;STAT.freeze15=2;st.ex=ex||0;st.ey=ey||0;st.evx=st.evy=0;if(STAT.T15!=null)T=STAT.T15;draw();};
STAT.nuzhno15=function(){return OCH.map(function(q){return q.st;}).join("")+(sobrano?"+":"-");};
STAT.v15=function(){var lo=locate(st.z),r="";for(var k=0;k<NW;k++)r+=mirGotov(k)?2:0;return{z:+st.z.toFixed(3),i:lo.i,d0:+lo.d0.toFixed(3),d1:+lo.d1.toFixed(3),v:+st.v.toFixed(3),dir:st.dir,ready:r,k:+kcv.toFixed(2),N:N,pr:sobrano?0:1,gotovo:gotovo&&drawn,k0:plot.k,sv:sv,zag:OCH.filter(function(q){return q.st===3;}).length,err:STAT.manual||STAT.osh15?gl.getError():0};};
S.put={z:function(){return idx(st.z);},v:function(){return st.v;},dir:function(){return st.dir;},vstat:function(i,v,dir){st.z=poseZ(i);st.v=v;st.dir=dir||1;st.launch=dir<0?0:1;st.mimo=null;st.push=0;st.moved=false;st.bs=0;},drawn:function(){return drawn;},kadr:function(i){st.z=poseZ(i);st.v=0;st.bs=1;draw();}};
function gotovitsya(){
baking= !gruzit();if(!sobrano){sobrano=sborka();if(lost)return;}if(!sobrano|| !drawn|| !Sk.gotov())return;
zhdal+=S.pod&& !S.skryt?0:S.dR||0;if(baking&& !(zhdal>4&&mirGotov(5)&&mirGotov(7)&&mirGotov(8))|| !vse(0,4))return;
if(!STAT.manual&& !STAT.rs&& !STAT.qLock&&(kar.slab|| !kar.proc)){
var z=st.z,k=9;[5.25,6.6,8].forEach(function(p){st.z=poseZ(p);k=Math.min(k,B5.plotnost(S,gl,kar,g,kar.proc?null:draw,1.1).k);});st.z=z;plot.k=k;size();draw();
}
gotovo=S.gotovo=true;
}
S.frame(function(t,dt){
T=STAT.T15!=null?STAT.T15:t;dtK=Math.min(dtK+dt,.1);
if(lost|| !gl)return;
if(!gotovo)gotovitsya();else if(baking)baking= !gruzit();if(lost)return;
storozh();if(dt> .25)dt=1/60;
solve(dt);
if(STAT.nodraw||S.skryt&&drawn||S.pod&&drawn&& !nado&& !Sk.dvizh())return;
var zi=idx(st.z),tih= !STAT.manual&& !nado&&(kar.slab||plot.k< .99*Math.min(1,W.devicePixelRatio||1))&&zi>5.92&&zi<8.5&&Math.abs(st.v)< .02&&Math.abs(st.ex-pl[0])+Math.abs(st.ey-pl[1])< .004&&(S.prok||0)===pl[2]&& !(zi>7.5&&nMa)&& !Sk.dvizh();
if(tih&&(cher= !cher))return;pl[0]=st.ex;pl[1]=st.ey;pl[2]=S.prok||0;
nado=false;draw();dtK=0;
});
}
function kSlovam(g){
var hx=g.hole.x+g.hole.s* .5,hy=g.hole.y+g.hole.s* .5,dl=0,dd=0;
g.zones.forEach(function(r){var right=r.x+r.w<hx,d;if(right){d=hx-r.x-r.w;if(r.y<hy+d*1.6&&(!dl||d<dl))dl=d;}if(r.y>hy){d=r.y-hy;if(r.x+r.w>hx-40&&(!dd||d<dd))dd=d;}});
return[1/Math.max(g.hole.s*1.6,dl||g.vw*2),1/Math.max(g.hole.s*1.1,dd||g.vh* .6)];
}
B5.reg({id:15,put:true,name:"Внутри",idea:"Каждая система живёт внутри другой: комната с колыбелью, глаз ребёнка, галактика в зрачке, планета, деревня, дом — и снова та же комната; знак — дверь между ними.",start:start});
})();
