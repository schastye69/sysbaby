/* Кнопка первого экрана: живое небо в оправе из тёмной воронёной стали.
   Один холст на кнопку, один проход. Газ берётся из готовой картинки облаков и течёт сдвигом координат: тяжёлых циклов нет. */
(function(){
"use strict";
var OB=`#version 300 es
precision highp float;precision highp sampler2D;
uniform vec2 uS,uP;uniform float uD,uT,uPr,uTx,uTw;uniform sampler2D uX,uN,uA;out vec4 O;
const float BZ=5.2;
float n2(vec2 p){return texture(uN,(p+.5)/256.).z;}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(uN,(i+f+.5)/256.).z;}
float fs(vec2 p,vec2 S,float R,float k){vec2 q=clamp(1.-(S*.5-abs(p))/R,0.,2.);return pow(pow(q.x,k)+pow(q.y,k),1./k);}
float sl(vec2 p){return (texture(uX,vec2(p.x/uS.x+.5,.5-p.y/uS.y)).r-.5)*16.;}
vec3 tm(vec3 c){c=max(c,0.);return min(c*(1.+c*.12)/(1.+c*.55),1.);}
/* звёзды: точки с настоящим пятном рассеяния, много слабых и мало ярких, от оранжевых до бело-голубых; не мигают */
vec3 zv(vec2 p,float g,float k,float ha){vec2 q=p/g,id=floor(q);vec4 h=texture(uN,(id+.5)/256.),h2=texture(uN,(id+vec2(91.5,53.5))/256.);
 vec2 o=(h.xy-.5)*.62;float d=length(fract(q)-.5-o)*g,m=h.z,B=k*pow(m,ha>0.?9.:18.);float sg=max(.44,.70/uD)*(1.+.3*ha);
 float I=exp(-d*d/(2.*sg*sg))+ha*.055/(1.+pow(d/1.7,2.6));
 float tt=clamp(h2.x*.78+pow(m,6.)*.42,0.,1.);vec3 col=tt<.5?mix(vec3(1.,.58,.32),vec3(1.,.90,.76),tt*2.):mix(vec3(1.,.90,.76),vec3(.70,.82,1.),tt*2.-1.);
 return col*B*I;}
/* оправа: тёмная воронёная сталь, валик вокруг окна */
float zo(vec2 p){float s=min(fs(p,uS,uS.y*.5,4.2),1.),b=smoothstep(1.,1.-1.7/(uS.y*.5),s),si=fs(p,uS-2.*BZ,uS.y*.5-BZ,4.2),ch=smoothstep(1.,1.+1.6/(uS.y*.5-BZ),si);return 1.15*b*(2.-b)*ch*(2.-ch);}
vec3 env(vec3 r,vec2 p,vec2 lc){float x=(p.x/uS.x)*2.;float q=r.x*1.25+x*.80+p.y/uS.y*.16-lc.x*1.3,y=r.y+p.y/uS.y*.30;
 vec3 c=mix(vec3(.010,.010,.012),vec3(.050,.046,.046),smoothstep(-.6,.8,y));
 float k1=smoothstep(-.80,-.70,q)*smoothstep(-.30,-.52,q),k2=smoothstep(.34,.40,q)*smoothstep(.66,.44,q),k3=smoothstep(.90,.95,q)*smoothstep(1.16,1.0,q);
 c+=vec3(1.45,.84,.45)*k1*smoothstep(-.30,.45,y)*.62;c+=vec3(.36,.48,.70)*k2*smoothstep(-.35,.40,y)*.60;c+=vec3(1.3,.70,.34)*k3*smoothstep(-.35,.40,y)*.34;c+=vec3(1.7,1.25,.86)*smoothstep(.50,.80,y)*.30;return c*.62;}
vec3 opr(vec2 p){float e=.4;vec2 g=vec2(zo(p-vec2(e,0))-zo(p+vec2(e,0)),zo(p-vec2(0,e))-zo(p+vec2(0,e)))/(2.*e);
 float br=(n2(vec2(p.x*.035+3.,p.y*5.3))-.5)+(n2(vec2(p.x*.11+90.,p.y*9.1+40.))-.5)*.8+(n2(vec2(p.x*.31+20.,p.y*13.+11.))-.5)*.5;
 vec3 n=normalize(vec3(g.x,g.y+br*.03,1.));vec2 lc=vec2(sin(uT*.19)*.30+uP.x*.55,uP.y*.3);
 vec3 R=reflect(vec3(0,0,-1),n),c=vec3(0);for(int i=-2;i<=2;i++){vec3 q=R;q.x+=float(i)*.022;c+=env(q,p,lc)*(i==0?.32:abs(i)==1?.22:.12);}
 vec3 f0=vec3(.235,.215,.215);c*=f0*(1.+.07*br)*1.7;c+=f0*vec3(.030,.022,.018);c*=.95+.10*n2(p*3.1);c+=vec3(1.,.74,.48)*pow(1.-n.z,3.)*.06;return c*.88;}
vec3 scena(vec2 p);
void main(){vec2 p=gl_FragCoord.xy/uD-uS*.5;float s=fs(p,uS,uS.y*.5,4.2),aa=fwidth(s),al=1.-smoothstep(1.-aa*1.4,1.,s);if(al<=0.){O=vec4(0);return;}
 float Ri=uS.y*.5-BZ,si=fs(p,uS-2.*BZ,Ri,4.2),ok=1.-smoothstep(1.-fwidth(si)*1.3,1.,si);
 /* нажатие: камера чуть уходит в глубину к пальцу */
 vec2 cz=vec2(uP.x*uS.x*.5,0.);vec3 c=scena((p-cz)*(1.-.045*uPr)+cz);
 /* стекло утоплено: сверху на него падает тень оправы */
 float din=(1.-si)*Ri;c*=1.-exp(-din/2.4)*(.50+.30*smoothstep(-.4,.4,p.y/uS.y));c=tm(c);
 /* под буквами небо само не поднимается выше меры: самые яркие всплески там мягко приглушены, цвет и форма остаются */
 vec2 ez=vec2(max(abs(p.x)-uTw-3.,0.)/(uS.x*.5-uTw<60.?10.:40.),max(abs(p.y+.5)-11.,0.)/9.);float mz=1.-smoothstep(0.,1.,length(ez));
 float L=dot(c,vec3(.2126,.7152,.0722)),L2=.118*(1.-exp(-L/.118));c*=mix(1.,L2/max(L,1e-4),mz);
 float d=sl(p),t=smoothstep(-.30,.25,d)*uTx;
 c*=1.-.40*smoothstep(-2.8,-.1,d)*uTx;
 if(ok<1.)c=mix(tm(opr(p)),c,ok);
 /* буквы на стекле: свет */
 float gl=smoothstep(-.2,1.7,sl(p+vec2(.55,-.85))+.55);vec3 sv=tm(mix(vec3(1.,.78,.56),vec3(1.,.95,.87),gl)*(1.55+.75*gl)*(1.+.12*uPr));
 c=mix(c,sv,t);
 O=vec4(pow(c,vec3(1./2.2))+(n2(gl_FragCoord.xy)-.5)/170.,1.)*al;}
`,
/* 1. Сияние: северное сияние в ускоренной съёмке. Три завесы на разной глубине, лучи бегут вдоль кромки, кромка дышит */
/* 2. Полёт: камера идёт вдоль туманности. Дальний светящийся газ, средние клубы с освещённой кромкой и тёмная пыль у самого стекла: ближнее уходит быстрее дальнего */
/* 3. Рождение: облако газа по спирали падает к ядру, ядро загорается, свет волной идёт по облаку; круг 10 с, газ течёт всегда */
ROZ=OB+`
vec3 tok(vec2 d,vec2 v,float a,float T,float sc,float sd){float f1=fract(a),f2=fract(a+.5),i1=floor(a),i2=floor(a+.5),w=.5-.5*cos(6.2831853*f1);
 vec3 A=texture(uA,(d-v*(f1-.5)*T)/sc+vec2(fract(i1*.618+sd),fract(i1*.379+sd*2.)),1.2).rgb,B=texture(uA,(d-v*(f2-.5)*T)/sc+vec2(fract(i2*.618+.5+sd),fract(i2*.379+.3+sd)),1.2).rgb,m=vec3(.35,.09,.38);
 return m+((A-m)*w+(B-m)*(1.-w))/sqrt(w*w+(1.-w)*(1.-w));}
vec3 scena(vec2 p){vec2 par=uP*vec2(9.,3.5);float t=uT*.5,hw=uS.x*.5;
 vec2 d=p+par*.5-vec2(-(uTw+(hw-uTw<60.?.5*(hw-5.2-uTw):8.+.46*(hw-uTw-8.))),-1.);float r=length(d)+1.,sp=38.*sqrt(60./(r+25.));
 vec2 v=(vec2(-d.y,d.x)*.80-d*.60)/r*sp;
 vec3 F=tok(d,v,t/2.6,2.6,560.,0.),G=tok(d,v*1.5,t/2.6+.25,2.6,400.,.37);
 float E=textureLod(uA,(d+vec2(t*3.,0.))/1400.+vec2(.2,.6),2.).b;
 float ro=smoothstep(.22,.95,F.r*.95+E*.45),fil=max(F.g,0.)+.6*max(G.g,0.),py=smoothstep(.36,.78,G.b+.22*exp(-r/70.));
 float fz=fract((t+4.9)/10.),te=fz*10.-3.;
 float B=.07+smoothstep(.27,.36,fz)*(1.-smoothstep(.5,.97,fz)),e=te-r/150.;
 float lit=smoothstep(-.14,.10,e)*(exp(-max(e,0.)/1.9)+.9*exp(-max(e,0.)/.25))*(1.-smoothstep(.85,1.,fz))*1.15/(1.+r/170.);
 vec3 c=vec3(.003,.006,.016);c+=(zv(p+par+vec2(t*.5,0.),3.3,.5,0.)+zv(p+par+vec2(5.+t*.5,3.),7.3,2.,0.)+zv(p+par+vec2(31.+t*.5,7.),17.,4.5,0.))*(1.-ro*.9);
 c+=mix(vec3(.016,.036,.095),vec3(.020,.060,.090),clamp(G.r,0.,1.))*ro*(1.75+.8*fil)*(1.-.92*clamp(lit*3.,0.,1.))+mix(vec3(.90,.32,.07),vec3(1.,.62,.26),clamp(lit*.7,0.,1.))*(.10+.9*ro*ro)*(.8+.5*fil)*lit*smoothstep(0.,.35,lit)*.85*(1.+.3*uPr)+vec3(1.,.34,.10)*ro*B*.6/(1.+r*r/1200.);
 c*=1.-.86*py;c+=vec3(1.,.55,.22)*py*lit*.10;
 return c+vec3(1.,.90,.74)*B*exp(-r*r/9.)*8.+vec3(1.,.55,.24)*B*1.3/(1.+pow(r/10.,2.2));}`;
var V='#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}';
/* расстояние до края буквы, в точках экрана */
function edt(f,w,h){var I=1e9,n=Math.max(w,h),v=new Int32Array(n),z=new Float32Array(n+1),a=new Float32Array(n),b=new Float32Array(n);function p(m){var k=0,q;v[0]=0;z[0]=-I;z[1]=I;for(q=1;q<m;q++){var s;do{s=((a[q]+q*q)-(a[v[k]]+v[k]*v[k]))/(2*q-2*v[k])}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=I}k=0;for(q=0;q<m;q++){while(z[k+1]<q)k++;b[q]=(q-v[k])*(q-v[k])+a[v[k]]}}
 var x,y;for(x=0;x<w;x++){for(y=0;y<h;y++)a[y]=f[y*w+x];p(h);for(y=0;y<h;y++)f[y*w+x]=b[y]}for(y=0;y<h;y++){for(x=0;x<w;x++)a[x]=f[y*w+x];p(w);for(x=0;x<w;x++)f[y*w+x]=b[x]}}
function bukvy(W,H,o){var k=3,w=Math.round(W*k),h=Math.round(H*k),c=document.createElement('canvas');c.width=w;c.height=h;var x=c.getContext('2d',{willReadFrequently:true});x.setTransform(k,0,0,k,0,0);x.font=o.ves+' '+o.fs+'px '+o.font;if('letterSpacing' in x)x.letterSpacing=(o.ls||0)+'px';x.textAlign='center';x.textBaseline='alphabetic';var m=x.measureText('н');x.fillStyle='#fff';x.fillText(o.t,W/2+(o.ls||0)/2,H/2+(m.actualBoundingBoxAscent-0)/2+(o.dy||0));
 var tw=x.measureText(o.t).width/2,q=x.getImageData(0,0,w,h).data,I=1e9,n=w*h,A=new Float32Array(n),B=new Float32Array(n),i;for(i=0;i<n;i++){var a=q[i*4+3]/255;A[i]=a>=1?0:a<=0?I:Math.pow(Math.max(0,.5-a),2);B[i]=a>=1?I:a<=0?0:Math.pow(Math.max(0,a-.5),2)}edt(A,w,h);edt(B,w,h);var R=new Uint8Array(n);for(i=0;i<n;i++)R[i]=Math.max(0,Math.min(255,Math.round((.5+(Math.sqrt(B[i])-Math.sqrt(A[i]))/k/16)*255)));return {w:w,h:h,d:R,tw:tw}}
function sluch(s){return function(){s=(s*1103515245+12345)&0x7fffffff;return (s>>8)&255}}
function shum(){var n=256*256,r=new Uint8Array(n),d=new Uint8Array(n*4),R=sluch(1234567),i,x,y;for(i=0;i<n;i++)r[i]=R();for(y=0;y<256;y++)for(x=0;x<256;x++){i=y*256+x;d[i*4]=r[i];d[i*4+1]=r[((y-17)&255)*256+((x-37)&255)];d[i*4+2]=r[((y+91)&255)*256+((x+53)&255)];d[i*4+3]=255}return d}
window.SBKOS=function(cv,vid,gotovo){var g=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power'});if(!g)return null;
 function S(t,s){var q=g.createShader(t);g.shaderSource(q,s);g.compileShader(q);if(!g.getShaderParameter(q,g.COMPILE_STATUS))throw Error(vid+': '+g.getShaderInfoLog(q));return q}
 var P=g.createProgram();g.attachShader(P,S(g.VERTEX_SHADER,V));g.attachShader(P,S(g.FRAGMENT_SHADER,{rozhdenie:ROZ}[vid]));g.bindAttribLocation(P,0,'a');g.linkProgram(P);g.useProgram(P);var b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
 var U={};['uS','uP','uD','uT','uPr','uTx','uTw','uX','uN','uA'].forEach(function(n){U[n]=g.getUniformLocation(P,n)});var tx=g.createTexture(),W,H,bk;g.pixelStorei(g.UNPACK_ALIGNMENT,1);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);
 function tek(n,w,h,d,ps){var t=g.createTexture();g.activeTexture(g.TEXTURE0+n);g.bindTexture(g.TEXTURE_2D,t);if(d)g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w,h,0,g.RGBA,g.UNSIGNED_BYTE,d);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);if(ps)g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);return t}
 tek(1,256,256,shum());
 var api={razmer:function(w,h,d,q){W=w;H=h;cv.width=Math.round(w*d);cv.height=Math.round(h*d);bk=bukvy(w,h,q);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,tx);g.texImage2D(g.TEXTURE_2D,0,g.R8,bk.w,bk.h,0,g.RED,g.UNSIGNED_BYTE,bk.d);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)},
 kadr:function(t,px,py,pr,bt){g.viewport(0,0,cv.width,cv.height);g.uniform2f(U.uS,W,H);g.uniform2f(U.uP,px,py);g.uniform1f(U.uD,cv.width/W);g.uniform1f(U.uT,t);g.uniform1f(U.uPr,pr);g.uniform1f(U.uTx,bt===0?0:1);g.uniform1i(U.uX,0);g.uniform1i(U.uN,1);g.uniform1i(U.uA,2);g.uniform1f(U.uTw,bk.tw);g.drawArrays(g.TRIANGLES,0,3)},
 /* для проверки контраста: точки кадра и карта букв */
 tochki:function(){var d=new Uint8Array(cv.width*cv.height*4);g.readPixels(0,0,cv.width,cv.height,g.RGBA,g.UNSIGNED_BYTE,d);return {w:cv.width,h:cv.height,d:d,b:bk}}};
 var im=new Image();im.onload=function(){tek(2);g.texImage2D(g.TEXTURE_2D,0,g.RGB8,g.RGB,g.UNSIGNED_BYTE,im);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);gotovo(api)};im.onerror=function(){gotovo(null)};im.src=window.SBKOSOBL;return api};
})();

/* Кнопка: космос начинает жить, когда страница уже показана; до этого и без WebGL2 — та же оправа с тёмным небом и живыми буквами */
(function(){"use strict";var D=document,ME=D.currentScript,VID='rozhdenie',a,cv,m,t0=performance.now(),px=0,py=0,cx=0,cy=0,pr=0,cp=0,vid=true,W=0,H=0,D0=0,TT='',po=0,tk=0,sh=0,ns=0,cher=1,nk=0,tih=matchMedia('(prefers-reduced-motion:reduce)');
window.SBKOSOBL=ME.src.split('?')[0].replace(/shared\/klavisha\.js$/,'')+'art/knopka/obl.webp?'+(ME.src.split('?')[1]||'');
function nach(){a=D.getElementById('ctaRequest');if(!a||!a.querySelector('.btn-label')||D.readyState!=='complete')return setTimeout(nach,160);
 (D.fonts?D.fonts.load('600 19px Inter',a.textContent.trim()||'Create'):Promise.resolve()).catch(function(){/* шрифт не пришёл: буквы пишутся запасным */}).then(function(){(window.requestIdleCallback||setTimeout)(stav,{timeout:1500})});
 new ResizeObserver(mera).observe(a);new MutationObserver(function(){if(cv&&cv.parentNode!==a)a.insertBefore(cv,a.firstChild);mera()}).observe(a,{childList:true,subtree:true,characterData:true});
 new IntersectionObserver(function(e){vid=e[e.length-1].isIntersecting}).observe(a);
 addEventListener('pointermove',function(e){if(e.pointerType!=='mouse')return;var r=a.getBoundingClientRect();px=K1((e.clientX-r.left-r.width/2)/(r.width/2));py=K1(-(e.clientY-r.top-r.height/2)/(innerHeight/2))},{passive:true});
 addEventListener('deviceorientation',function(e){if(e.gamma==null)return;px=K1(e.gamma/28);py=K1(((e.beta||0)-45)/40)},{passive:true});
 a.addEventListener('pointerdown',function(e){var r=a.getBoundingClientRect();cx=px=K1((e.clientX-r.left-r.width/2)/(r.width/2));cy=py=K1(-(e.clientY-r.top-r.height/2)/(r.height/2));pr=1;kad()});
 ['pointerup','pointercancel','pointerleave'].forEach(function(x){a.addEventListener(x,function(){pr=0})})}
function K1(v){return Math.max(-1,Math.min(1,v))}
function stav(){var c=D.createElement('canvas');c.className='sm';c.setAttribute('aria-hidden','true');
 c.addEventListener('webglcontextlost',function(e){e.preventDefault();m=null;a.classList.remove('zh');c.remove();cv=null});
 try{SBKOS(c,VID,function(q){if(!q)return;cv=c;m=q;W=0;a.insertBefore(c,a.firstChild);mera();requestAnimationFrame(function(){a.classList.add('zh')});requestAnimationFrame(hod)})}catch(e){/* нет WebGL2: остаются та же оправа, тёмное небо и живые буквы */}}
function mera(){if(!m||!cv)return;var w=a.clientWidth,h=a.clientHeight,l=a.querySelector('.btn-label'),t=l?l.textContent.trim():'',d=Math.min(2,Math.max(1.5,devicePixelRatio||1));if(!w||!h||!t||(w===W&&h===H&&t===TT&&d===D0))return;W=w;H=h;TT=t;D0=d;
 var s=getComputedStyle(l),x=D.createElement('canvas').getContext('2d'),f=w<480?17:19;x.font='600 '+f+'px '+s.fontFamily;var u=x.measureText(t).width;if(u>w-64)f=f*(w-64)/u;m.razmer(w,h,d,{t:t,fs:f,ves:600,font:s.fontFamily,ls:.1});kad()}
function kad(t){if(!m||!W)return;t=t||performance.now();var d=Math.min(60,Math.max(0,t-(tk||t)));tk=t;function k(ms){return 1-Math.exp(-d/ms)}cx+=(px-cx)*k(600);cy+=(py-cy)*k(600);cp+=(pr-cp)*k(pr>cp?24:130);m.kadr(tih.matches?22.6:Math.max(0,t-t0)/1000*.5+2,cx,cy,cp,1)}
/* ровный шаг важнее частоты: если экран не успевает, кнопка рисует через кадр; если дело не в ней — снова каждый */
function shag(t){var d=t-(po||t);po=t;if(d>0&&d<120){sh+=(d-sh)*.05;if(++ns>150){ns=0;if(cher===2){if(sh>21)cher=1;ns=-1e9}else if(sh>21)cher=2}}}
function hod(t){if(!m)return;requestAnimationFrame(hod);shag(t);if(!vid||D.hidden||(nk=(nk+1)%cher)&&!(pr||cp>.02))return;if(D.documentElement.classList.contains('sbm')||D.querySelector('#sbK.on'))return;if(tih.matches&&!pr&&cp<.02&&Math.abs(px-cx)<.004)return;kad(t)}
nach()})();
