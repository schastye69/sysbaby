
(function(){
'use strict';
var D=document,W=window,H=D.documentElement,B=D.body,me=D.currentScript&&D.currentScript.src||'',BASE=W.NOCH_IMG?null:me.replace(/assets\/noch\.js.*$/,'')+'img/noch/';
var RM=W.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,PI=Math.PI;
var hero=D.querySelector('.hero');H.classList.add('noch');
function vysota(){return typeof KVH==='function'?KVH():innerHeight;}
function kar(n,e){return BASE===null?W.NOCH_IMG[n]:BASE+n+'.'+(e||'jpg')+'?v=56';}
var cv=D.createElement('canvas');cv.className='mir';cv.setAttribute('aria-hidden','true');
if(hero){hero.insertBefore(cv,hero.firstChild);H.classList.add('noch-dom');}else B.insertBefore(cv,B.firstChild);
menu();
var g=null;try{g=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});}catch(e){}
if(!g){H.classList.add('noch-net','noch-tut');(hero||B).style.backgroundImage='linear-gradient(rgb(9 11 26 / .35),rgb(9 11 26 / .5)),url("'+kar(hero?'doroga':'sverhu')+'")';return;}
function ss(a,b,v){v=Math.min(1,Math.max(0,(v-a)/(b-a)));return v*v*(3-2*v);}function mx(a,b,t){return a+(b-a)*t;}
function poza(q,ch){return{p:[-.9*Math.sin(PI*q)*q,-150*q,ch+(160-ch)*Math.pow(q,2.6)],n:PI/6*Math.pow(q,1.35),y:-1.6*PI/180*Math.sin(PI*q)*q};}
function osi(a){var cp=Math.cos(a.n),sp=Math.sin(a.n),cy=Math.cos(a.y),sy=Math.sin(a.y),f=[-sy*cp,cy*cp,-sp],r=[cy,sy,0];return{p:a.p,r:r,f:f,u:[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]]};}
var KD=[osi(poza(0,4.6)),osi(poza(.4,4.6)),osi(poza(1,4.6))];
var FS='#version 300 es\nprecision highp float;out vec4 o;uniform sampler2D T0,T1,T2,T3,T4,S10,S20,S11,S21;uniform float uK;uniform vec3 uG[3];uniform vec2 R,uC;uniform float uT,uD,uF,uQ,uA;uniform vec3 uP,uX,uU,uZ,kP[3],kX[3],kU[3],kZ[3],uW;uniform vec4 uL,uM[6];'+
'const vec2 NV=vec2(-.32557,.94552),L0=vec2(6.450,214.32);'+
'float h(vec2 p){uvec2 q=uvec2(ivec2(floor(p)))*uvec2(1597334677u,3812015801u);return float(((q.x^q.y)*1597334677u)>>8)/16777216.;}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.58+n(p*2.13+7.)*.28+n(p*4.31+3.)*.14;}'+
'vec3 tx(int k,vec2 u,float l){return k==0?textureLod(T0,u,l).rgb:k==1?textureLod(T1,u,l).rgb:textureLod(T2,u,l).rgb;}'+
'float gust(vec2 r,float t){float s=r.x*.976+r.y*.216,c=-r.x*.216+r.y*.976;float a=n(vec2((s-5.2*t)/19.,c/34.+t*.021)),b=n(vec2((s-7.4*t)/7.5+3.1,c/15.-t*.043)),w=n(vec2((s-2.6*t)/5.5+11.,c/9.+t*.07));return smoothstep(.42,.70,a*.70+b*.30)+.17*w;}'+
'float dsp(vec3 s){vec2 r=vec2(s.g*128.-64.,-90.*log(max(1e-3,1.-s.b))-10.);float g=gust(r,uT),k2=n(r*.45+5.),sx=r.x*.976+r.y*.216,cx=-r.x*.216+r.y*.976;float fl=(n(vec2((sx-3.3*uT)/1.5+7.,cx/2.2+uT*.35))-.5)*2.;return s.r*14.*2.3*min(1.3,g*(.72+.26*k2)+fl*(.30+.20*g));}'+
'vec3 s1(int k,vec2 u,float l){return k==0?textureLod(S10,u,l).rgb:textureLod(S11,u,l).rgb;}vec3 s2(int k,vec2 u,float l){return k==0?textureLod(S20,u,l).rgb:textureLod(S21,u,l).rgb;}'+
'vec3 zh(int k,vec2 u,float l,vec3 v,float z){vec3 s=s1(k,u,max(0.,l-1.)),m=s2(k,u,l);vec2 u2=u;float gw=0.,n3=.5,am=uK*(1.-uW[2]);'+
'if(m.r>.5){float kq=(kP[k].z+1.02)/kP[k].z;vec2 Pw=kP[k].xy+v.xy*kq;gw=gust(Pw,uT);float n1=n(Pw*vec2(2.1,.9)+vec2(uT*.9,uT*.35)),n2=n(Pw*vec2(5.3,2.2)-vec2(uT*1.3,uT*.2));n3=n(Pw*vec2(13.,6.)+vec2(uT*2.2,uT*.4));float a=1536./max(z*kq,1.)*.012*(1.+1.8*gw)*am;vec2 u3=u+vec2((n2-.5)*.4,(n1-.5)+(n2-.5)*.6+(n3-.5)*.5*gw)*a/vec2(1920.,1382.);if(s2(k,u3,l).r>.5)u2=u3;}'+
'vec3 c=tx(k,u2,l);c*=1.+(n3-.5)*.07*gw*am;'+
'if(s.r>.006){vec2 q=vec2(u.x-dsp(s)*am/1920.,u.y);float a=smoothstep(0.,.3,max(m.g,s2(k,q,l).g));if(a>0.)c=mix(c,tx(k,q,l),a);}'+
'float wt=s.g*step(s.r,.0005);if(wt>.02){vec2 Pa=kP[k].xy+v.xy;c*=1.+wt*(n(Pa*2.7+uP.xy*.31+uP.z*.9)-.5)*.17/(1.+z*z*.0009);}return c;}'+
'vec4 na(int k,vec3 v){float z=dot(v,kZ[k]);if(z<.4)return vec4(.5,.5,-1.,0.);vec2 u=vec2((1267.2+1536.*dot(v,kX[k])/z)/1920.,(552.96-1536.*dot(v,kU[k])/z)/1382.);vec2 e=min(u,1.-u);return vec4(u,z,smoothstep(0.,1.,min(1.,e.x/.10))*smoothstep(0.,1.,min(1.,min(u.y/.17,(1.-u.y)/.42))));}'+
'vec3 mir(vec3 P,vec3 d,float t,bool nb,float b,bool b2){vec3 c=vec3(0.),f=vec3(0.);float S=0.,s=0.,za=(nb||b2)?0.:smoothstep(-6.,14.,dot(P.xy-L0,NV))*step(.42,uQ);vec4 A[3];float Wk[3];for(int k=0;k<3;k++){vec4 a=na(k,nb?d:P-kP[k]);A[k]=a;Wk[k]=a.z<0.?0.:uW[k]*a.w*(k<2?mix(1.,.03,za):1.);S+=Wk[k];}bool pol=S>.9995;S=0.;for(int k=0;k<3;k++){vec4 a=A[k];if(a.z<0.||(pol&&Wk[k]<=0.))continue;vec3 v=nb?d:P-kP[k];float sc=nb?1.:(1536./max(a.z,.1))/(uF*uD/t),z=k<2?mix(1.,.03,za):1.,W=Wk[k],w=(a.w+.0004)*(.03+clamp(sc,0.,1.))*z;float l=nb?0.:log2(max(1.,sc))+za*2.5;vec2 ua=clamp(a.xy,.002,.998);vec3 e=(k<2&&b==0.&&uK>0.&&W>.02)?zh(k,ua,l,v,a.z):tx(k,ua,l+b);if(uA>.002&&!nb)e+=uA*textureLod(T4,vec2(clamp(a.x,.01,.99),(clamp(a.y,.01,.99)+float(k))/3.),max(0.,l+b-2.)).rgb;if(!b2){e*=uG[k];}c+=e*W;S+=W;f+=e*w;s+=w;}f/=max(s,1e-6);if(!b2&&uQ>.40){float hz=nb?1.:za;if(hz>.003){vec3 n=vec3(normalize(d.xy),max(d.z/length(d.xy),.10));vec4 a=na(1,n);vec3 z=tx(1,clamp(a.xy,.02,.98),3.5)*uG[1]*mix(.86,1.,smoothstep(-.12,.10,d.z/length(d.xy)));hz*=smoothstep(.40,.50,uQ);f=mix(f,z,hz);if(nb){c=mix(c,z,hz);S=mix(S,1.,hz);}}}return c+max(0.,1.-S)*f;}'+
'void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/uD;vec3 d=uZ+uX*(p.x-uC.x)/uF-uU*(p.y-uC.y)/uF;'+
'bool nb=d.z>-1e-4;float t=nb?1e4:min(1e4,-uP.z/d.z);vec3 P=uP+d*t;if(t>3500.)nb=true;vec3 c=mir(P,d,t,nb,0.,false);'+
'float tb=dot(L0-uP.xy,NV)/dot(d.xy,NV),hb=uP.z+tb*d.z,wb=step(0.,hb)*(1.-smoothstep(12.,34.,hb))*step(0.,tb);if(wb>.003){vec3 Pb=uP+d*tb;c=mix(c,mir(Pb,d,tb,false,0.,true),wb);}'+
'float dal=nb?1.:smoothstep(20.,260.,t);'+
'vec2 q=nb?vec2(atan(d.x,d.y)*9.,d.z*26.):(uP.xy+d.xy*min(t,240.))*vec2(.017,.010);float f=fb(q+vec2(-uT*.030,uT*.008))*.62+fb(q*2.3+vec2(uT*.043,0.))*.38;f=smoothstep(.36,.80,f)*mix(.16,.52,dal)*(nb?smoothstep(.22,.0,d.z):1.);'+
'if(f>.01){vec3 Pf=wb>.5?uP+d*tb:P;c=mix(c,mir(Pf,d,wb>.5?tb:t,nb&&wb<=.5,5.2,wb>.5)*1.12+vec3(.005,.006,.009),f);}'+
'if(uP.y<-11.6&&uQ<.64){float tc=(-10.9-uP.y)/d.y;vec3 C=uP+d*tc;float kq=1.-smoothstep(.52,.64,uQ);if(tc>0.&&abs(C.x-3.)<7.&&C.z>-3.&&C.z<7.){vec2 e=vec2((C.x-3.)*.4227+.5045,.9206-C.z*.5471);float l=log2(max(1.,186./(uF*uD/tc)));'+
'if(min(min(e.x,1.-e.x),min(e.y,1.-e.y))>0.){float a=textureLod(T3,vec2(e.x,min(e.y,.985)*.5+.5),l).r*kq;vec3 s=textureLod(T3,vec2(e.x,clamp(e.y,.01,.985)*.5),l).rgb;float lm=smoothstep(.40,.50,abs(C.x-3.))*smoothstep(.74,.80,C.z)*smoothstep(1.02,.95,C.z);s=mix(mix(s*vec3(.66,.66,.68),s*vec3(.34,.10,.08),lm),s,uA);c=mix(c,s*.92,a);}'+
'vec2 f1=vec2(C.x-2.2,C.z-.88),f2=vec2(C.x-3.8,C.z-.88);float gl=(.05/(.05+dot(f1,f1))+.05/(.05+dot(f2,f2)))*exp(-.45*length(vec2(C.x-3.,C.z-.88)));c+=vec3(1.,.52,.14)*gl*uA*kq*.62;}}'+
'for(int i=0;i<6;i++){vec4 m=uM[i];if(m.z<=0.)continue;float sg=sign(m.w),s=max(m.z,.9/uD);vec2 v=p-m.xy;if(abs(v.x)>m.z*26.+30.||abs(v.y)>m.z*26.+30.)continue;vec2 a=(v-vec2(sg*m.z*2.0,0.))/s,b=(v+vec2(sg*m.z*2.0,0.))/s;float w=1./(1.+dot(a,a)*5.),r=1./(1.+dot(b,b)*8.);float am=abs(m.w);c+=am*vec3(1.,.93,.80)*(w*w*1.3+.085/(1.+dot(a,a)*.10));c+=am*vec3(1.,.10,.05)*(r*r*.9+.05/(1.+dot(b,b)*.22));a.y=max(0.,a.y);a*=vec2(1.3,.16);c+=am*vec3(1.,.9,.74)*step(0.,v.y)*.17/(1.+dot(a,a)*4.);}'+
'float x=p.x/R.x*uD,w=smoothstep(uL.z,uL.w,x);c*=mix(uL.x,1.,w);float m=max(c.r,max(c.g,c.b)),cp=mix(uL.y,1.3,w);if(m>cp)c*=(cp+(m-cp)*.28)/m;if(uL.z>1.&&uL.w>1.4){float gn=smoothstep(.50,.66,p.y*uD/R.y)*(uL.w-1.4);c*=1.-.34*gn;m=max(c.r,max(c.g,c.b));cp=mix(1.3,.20,gn);if(m>cp)c*=(cp+(m-cp)*.22)/m;}'+
'vec2 vv=p*uD/R-.5;c*=1.-dot(vv,vv)*.42;c+=(h(gl_FragCoord.xy+vec2(17.,41.)*floor(mod(uT,60.)*24.))-.5)*.006;o=vec4(c,1.);}';
function sh(t,s){var x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));return x;}
var P=g.createProgram();g.attachShader(P,sh(g.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID%2*4-1,gl_VertexID/2*4-1);gl_Position=vec4(p,0,1);}'));g.attachShader(P,sh(g.FRAGMENT_SHADER,FS));g.linkProgram(P);g.useProgram(P);
var U={};['R','uC','uT','uD','uF','uQ','uA','uP','uX','uU','uZ','kP','kX','kU','kZ','uW','uL','uM','uG','uK'].forEach(function(k){U[k]=g.getUniformLocation(P,k);});
function pl(k){return KD.reduce(function(a,c){return a.concat(c[k]);},[]);}g.uniform3fv(U.kP,pl('p'));g.uniform3fv(U.kX,pl('r'));g.uniform3fv(U.kU,pl('u'));g.uniform3fv(U.kZ,pl('f'));
var ok=[0,0,0,0,0],TN=['doroga','spusk','sverhu','mashina','avar'];
TN.forEach(function(nm,i){var t=g.createTexture();g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGB,1,1,0,g.RGB,g.UNSIGNED_BYTE,new Uint8Array([24,28,52]));g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.uniform1i(g.getUniformLocation(P,'T'+i),i);
 var im=new Image();im.onload=function(){g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,im);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);ok[i]=1;zov();};im.src=kar(nm);});
['doroga_s1','doroga_s2','spusk_s1','spusk_s2'].forEach(function(nm,j){var i=5+j,t=g.createTexture();g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGB,1,1,0,g.RGB,g.UNSIGNED_BYTE,new Uint8Array([0,0,0]));g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.uniform1i(g.getUniformLocation(P,['S10','S20','S11','S21'][j]),i);
 var im=new Image();im.onload=function(){g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,im);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.BROWSER_DEFAULT_WEBGL);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);zov();};im.src=kar(nm,'png');});
g.uniform1f(U.uK,RM?0:1);var vst=null;
function gotov(){return ok[0]&&ok[1]&&ok[2]&&ok[3]&&ok[4];}
var LQ=matchMedia('(orientation:landscape) and (min-width:640px)'),L=null,cw=0,chh=0,vh=0,dp=1,q0=W.__nochQ||(matchMedia('(pointer: coarse)').matches?.86:1),box=hero&&hero.querySelector('.hgates--onroad .hgates__list'),bo=[0,0],sled=null;
function bez(f){if(!ST)return f();var c=ST.textContent,t=TX.map(function(e){return e.style.transform;});ST.textContent='';TX.forEach(function(e){e.style.transform='';});NS=null;var r=f();ST.textContent=NS===null?c:NS;TX.forEach(function(e,i){e.style.transform=t[i];});return r;}
W.__bez=hero?function(f){var t=box?box.style.transform:'';if(box)box.style.transform='translateZ(0)';var r=bez(f);if(box)box.style.transform=t;return r;}:null;
if(W.__kahHz){var KH=W.__kahHz;W.__kahHz=function(a,b){return bez(function(){return KH(a,b);});};}
function razm(){return bez(razm1);}
function razm1(){vh=vysota();cw=H.clientWidth||innerWidth;
 if(hero){chh=hero.offsetHeight;hero.style.top=Math.min(0,vh-chh)+'px';}else chh=Math.max(cv.clientHeight,vh);
 dp=Math.min(devicePixelRatio||1,1.5,1700/Math.max(cw,chh*.9))*q0;if(dp<.45)dp=.45;var a=Math.round(cw*dp),b=Math.round(chh*dp);if(a!==cv.width||b!==cv.height){cv.width=a;cv.height=b;}
 L={off:Math.max(0,chh-vh),nar:cw<1000&&!(LQ.matches&&vh>=560)};L.Fa=Math.max(.8*cw,vh*1.22);
 if(hero){var hb=hero.getBoundingClientRect(),w=cw,hh=chh,bx=hero.querySelector('.hgates--onroad.is-road--tall'),RC=W.RW_CFG||{},hf,yb,tr=box?box.style.transform:'';if(box)box.style.transform='translateZ(0)';
  if(bx&&bx.clientHeight>100){var st=bx.getBoundingClientRect().top-hb.top,Sg=bx.clientHeight;L.hy=st+(+bx.dataset.hy||-(RC.tallVp||1.1)*Sg);yb=st+Sg;L.vx=w/2;hf=innerWidth>vh*1.2?.5:(RC.tallHalf||.61);L.ch=Math.max(1.2,Math.min(60,3.5*(yb-L.hy)/(hf*w)));}
  else{L.hy=W.__kahHz?W.__kahHz(hero,hh):Math.max(150,hh*.3);yb=hh;L.vx=w*.66;hf=.3;L.ch=Math.max(1.2,Math.min(6,3.5*(yb-L.hy)/(hf*w)));}
  L.F=Math.max(.8*w,(hh-L.hy)/.535);
  if(box){var r=box.getBoundingClientRect();bo=[r.left-hb.left,r.top-hb.top];box.style.transform=tr;}
  sled=hero.nextElementSibling;L.gap=Math.round(vh*(L.nar?.34:.46));sled.style.marginTop=L.gap+'px';slova();}
}
var ST=null,NS=null,TL=!RM&&!!(W.CSS&&CSS.supports&&CSS.supports('animation-timeline: scroll()')),TX=hero?[].slice.call(hero.querySelectorAll('.hero__eyebrow,.hero__t,.hero__sub,.hero__cta,.hero__tow,.gates__h')):[],DR=box?[].slice.call(box.querySelectorAll('.rw')).map(function(e){return{e:e,o:-1};}):[],tn=0;
TX.forEach(function(e){e.classList.add('n-tx');});
function slova(){var hb=hero.getBoundingClientRect(),tr=box?box.style.transform:'',R=chh+200;if(box)box.style.transform='translateZ(0)';if(!ST){ST=D.createElement('style');D.head.appendChild(ST);}
 var su=hero.querySelector('.hero__sub');tn=su?su.getBoundingClientRect().top-hb.top:chh;
 DR.forEach(function(x){var r=x.e.getBoundingClientRect();x.y=r.bottom-hb.top;x.z=glub(x.y);});if(box)box.style.transform=tr;
 if(TL)ST.textContent=NS='@keyframes nochtx{to{transform:translate3d(0,-'+R+'px,0)}}.noch-dom .n-tx{animation:nochtx linear both!important;animation-timeline:scroll(root block)!important;animation-range:'+L.off+'px '+(L.off+R)+'px!important}';}
function glub(y){return L.F*L.ch/Math.max(1,y-L.hy);}
function kam(q){var a=poza(q,hero?L.ch:4.6),k=ss(0,.42,q),Fa=L.Fa,F,cx,cy,ax=L.nar?.5*cw:.66*cw,ay=L.off+vh*(L.nar?.27:.25)+.105*Fa;if(hero){F=mx(L.F,Fa,k);cx=mx(L.vx,ax,k);cy=mx(L.hy,ay,ss(0,.6,q));}else{F=Fa;cx=ax;cy=ay+(1-ss(.3,1,q))*vh*.02;}var o=osi(a);o.F=F;o.cx=cx;o.cy=cy;return o;}
function proj(o,X,Y,Z){var v=[X-o.p[0],Y-o.p[1],Z-o.p[2]],z=v[0]*o.f[0]+v[1]*o.f[1]+v[2]*o.f[2];if(z<1)return null;return[o.cx+o.F*(v[0]*o.r[0]+v[1]*o.r[1]+v[2]*o.r[2])/z,o.cy-o.F*(v[0]*o.u[0]+v[1]*o.u[1]+v[2]*o.u[2])/z,o.F/z];}
function zem(o){var px=-(o.r[0]*o.p[0]+o.r[1]*o.p[1]+o.r[2]*o.p[2]),pu=-(o.u[0]*o.p[0]+o.u[1]*o.p[1]+o.u[2]*o.p[2]),pf=-(o.f[0]*o.p[0]+o.f[1]*o.p[1]+o.f[2]*o.p[2]),a=[o.r[0],o.r[1],px],b=[o.u[0],o.u[1],pu],c=[o.f[0],o.f[1],pf];return[0,1,2].map(function(i){return o.F*a[i]+o.cx*c[i];}).concat([0,1,2].map(function(i){return-o.F*b[i]+o.cy*c[i];}),c);}
function inv(m){var a=m[0],b=m[1],c=m[2],d=m[3],e=m[4],f=m[5],i=m[6],j=m[7],k=m[8],A=e*k-f*j,Bb=f*i-d*k,C=d*j-e*i,D0=a*A+b*Bb+c*C;return[A,c*j-b*k,b*f-c*e,Bb,a*k-c*i,c*d-a*f,C,b*i-a*j,a*e-b*d].map(function(v){return v/D0;});}
function umn(a,b){var r=[];for(var i=0;i<3;i++)for(var j=0;j<3;j++)r.push(a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j]);return r;}
var dv=null;
function dveri(q,o){if(!box)return;if(q<.0004){if(dv!==0){box.style.transform='translateZ(0)';dv=0;}return;}var m=umn(zem(o),inv(zem(kam(0)))),x=bo[0],y=bo[1];m=umn([1,0,-x,0,1,-y,0,0,1],umn(m,[1,0,x,0,1,y,0,0,1]));box.style.transformOrigin='0 0';box.style.transform='matrix3d('+[m[0],m[3],0,m[6],m[1],m[4],0,m[7],0,0,1,0,m[2],m[5],0,m[8]].map(function(v){return Math.abs(v)<1e-9?0:+v.toFixed(9);}).join(',')+')';dv=1;}
var T0=0,DL=5000,vs=RM||!hero||W.__nochBylo?1:0,tut=0;
function konec(){if(vs)return;vs=1;W.__nochBylo=1;pok();}
function pok(){if(tut)return;tut=1;H.classList.remove('noch-zhd');H.classList.add('noch-tut');}
if(vs)pok();else{H.classList.add('noch-zhd');setTimeout(function(){if(!T0)konec();},6000);['pointerdown','wheel','keydown','touchmove'].forEach(function(e){addEventListener(e,function(){if(!vs&&T0){sk=1;}else konec();},{passive:true,once:true});});}
var sk=0,hold=null,FT=0,kd=0;
function polet(t){var e=Math.min(1,t/DL),k=e*e*(3-2*e);k=mx(k,1-Math.pow(1-e,2.4),.36);return Math.pow(1-k,1.32);}
var CR=[];for(var c=0;c<6;c++)CR.push({s:Math.random()*620-310,v:(c%2?-1:1)*(13+Math.random()*7),w:0});
function edut(o,dt){var a=[];CR.forEach(function(q){if(q.w>0)q.w-=dt;else{q.s+=q.v*dt;if(Math.abs(q.s)>330){q.s=q.v>0?-325:325;q.v=(q.v>0?1:-1)*(13+Math.random()*8);q.w=Math.random()*9;}}var w=(q.v>0?-2:2)+(q.s>0?2.5e-4:-1.8e-4)*q.s*q.s,r=q.w>0?null:proj(o,7.94+q.s*.94552-w*.32557,210+q.s*.32557+w*.94552,.7),kr=Math.min(1,(330-Math.abs(q.s))/60);if(r)a.push(r[0],r[1],r[2]*.5,(q.v>0?1:-1)*kr*.8);else a.push(0,0,0,0);});return a;}
var G4=[1,1,1],G1=[1,1,1];
var rf=0,tm=0,vr=0,lsc=0,sr=0,kn=0,Q=null,lastY=-1;
var QP={kontakt:.52,teenused:.8,galerii:.62,kahjukasitlus:.42,kereremont:.70,asendus:.36,ettevottest:.58,kasulik:.46}[B.getAttribute('data-page')]||.55;
function cel(){var y=Math.max(0,W.scrollY||0),mxs=Math.max(1,H.scrollHeight-vh);if(!hero)return mx(QP,Math.min(1,QP+.42),y/mxs);var ts=L.nar&&cw<=vh*1.2,s=ts?y:Math.max(0,y-L.off);var s1=ts?L.off+vh*.34:L.gap+vh*.38,a=Math.min(1,s/s1),b=Math.min(1,Math.max(0,(s-s1*.6)/Math.max(vh,mxs-(ts?0:L.off)-s1*.6)));return Math.min(1,.30*(ss(0,1,a)*.62+a*.38)+.70*Math.pow(b,1.05));}
function risuy(t){rf=0;if(!cv.isConnected){var x=g.getExtension('WEBGL_lose_context');if(x)x.loseContext();return;}if(D.hidden)return;
 var pok0=vs&&t-lsc>700&&Q!==null&&Math.abs(cel()-Q)<.0006;
 if(pok0&&tm&&t-tm<26){zov();return;}
 if(tm&&t-tm<200&&!W.__nochQ&&gotov()){sr+=pok0?Math.max(0,t-tm-17):t-tm;if(++kn>=24){if(sr/kn>22&&q0>.5){q0*=.82;razm();}sr=0;kn=0;}}
 var dt=Math.min(.06,(t-(tm||t))/1000);tm=t;vr+=dt;if(!gotov()){zov();return;}
 var q;if(!vs){if(!T0)T0=t||1;if(t-T0>13000)sk=1;if(++kd>3)FT+=Math.min(dt*1000,55)*(sk?10:1);q=polet(FT);if(FT>DL*.80)pok();if(FT>=DL){konec();q=0;}Q=q;}
 else{var z=cel();if(Q===null)Q=hero?z:Math.min(1,z+.05);Q=RM?(hero?0:QP):Math.abs(z-Q)<.0002?z:Q+(z-Q)*(1-Math.exp(-dt*7.5));q=Q;}if(hold!==null)q=Q=hold;
 var o=kam(q),s=hero?Math.max(0,(W.scrollY||0)-L.off):vh,tp=hero&&vs?ss(0,vh*.55,s):hero?0:1;
 g.viewport(0,0,cv.width,cv.height);g.uniform2f(U.R,cv.width,cv.height);g.uniform1f(U.uD,dp);g.uniform1f(U.uT,vst===null?vr%4000:vst);g.uniform1f(U.uF,o.F);g.uniform2f(U.uC,o.cx,o.cy);g.uniform1f(U.uQ,q);
 g.uniform3fv(U.uP,o.p);g.uniform3fv(U.uX,o.r);g.uniform3fv(U.uU,o.u);g.uniform3fv(U.uZ,o.f);
 var w4=1-ss(.02,.33,q),w1=ss(.44,.96,q);g.uniform3f(U.uW,w4,Math.max(0,1-w4-w1),w1);var b1=w1,rf3=[0,1,2].map(function(i){return Math.pow(G4[i],1-ss(.04,.36,q))*Math.pow(1/G1[i],b1);});g.uniform3fv(U.uG,[0,1,2].map(function(i){return rf3[i]/G4[i];}).concat(rf3,[0,1,2].map(function(i){return rf3[i]*G1[i];})));
 var ph=((vst===null?vr:vst)*1.42)%1,bl=Math.min(1,Math.max(0,ph<.5?ph/.06:1-(ph-.5)/.16));g.uniform1f(U.uA,RM?.8:bl);
 var pr=L.nar,vk=hero&&!vs?ss(DL*.72,DL,FT):1;if(pr)g.uniform4f(U.uL,mx(mx(1,.92,vk),.60,tp),mx(mx(1.2,.74,vk),.27,tp),1.2,1.4+(hero&&vs?ss(20,130,W.scrollY||0):0));else g.uniform4f(U.uL,mx(mx(1,.62,vk),.50,tp),mx(mx(1.2,.40,vk),.24,tp),mx(.36,.60,tp),mx(.56,1.3,tp));
 g.uniform4fv(U.uM,edut(o,vst===null?dt:0));g.drawArrays(g.TRIANGLES,0,3);cv.classList.add('est');
 if(hero){if(RM&&box)box.style.transform='translate3d(0,'+(-s)+'px,0)';else dveri(q,o);if(!TL&&vs)TX.forEach(function(e){e.style.transform=s?'translate3d(0,'+(-s)+'px,0)':'';});
  var by=0;DR.forEach(function(x){var m=proj(o,0,x.z,0);if(m)by=Math.max(by,m[1]);});var sv=vs&&L.nar?Math.min(1,Math.max(0,(tn-s-by)/46)):1;
  var dz=DR.length?DR[0].z:9,al=Math.min(1-ss(20,64,dz+150*q),sv);al=al>.995?1:al<.012?0:+al.toFixed(3);if(al!==DR.o){DR.o=al;box.style.opacity=al===1?'':al;box.style.visibility=al?'visible':'hidden';}}
 zov();}
function zov(){if(!rf)rf=requestAnimationFrame(risuy);}
razm();zov();
function menu(){var mh=D.querySelector('.masthead'),nv=mh&&mh.querySelector('.nav');if(!nv)return;function mer(){if(!nv.offsetWidth)return;var ch=[].slice.call(nv.children).filter(function(e){return e.offsetWidth;}),br=mh.querySelector('.brand img'),kn=mh.querySelector('.mhcall');if(!ch.length||!br)return;
  H.style.setProperty('--nf',1);mh.classList.remove('mh-bur');var pr=kn&&kn.offsetWidth?kn:mh.querySelector('.lang'),mesto=pr.getBoundingClientRect().left-br.getBoundingClientRect().right-30,sh=function(){return ch[ch.length-1].getBoundingClientRect().right-ch[0].getBoundingClientRect().left;},w=sh();
  if(w>mesto){H.style.setProperty('--nf',Math.max(.84,mesto/w*.985).toFixed(3));if(sh()>mesto+1)mh.classList.add('mh-bur');}var s=mh.className+getComputedStyle(H).getPropertyValue('--nf');if(s!==mer.s){mer.s=s;dispatchEvent(new Event('resize'));}}
 mer();if(D.fonts&&D.fonts.ready)D.fonts.ready.then(mer);addEventListener('load',mer);addEventListener('resize',function(){clearTimeout(mer.t);mer.t=setTimeout(mer,140);});}
var lw=innerWidth,rz=0,tih=0;function pere(){if(tih)return;clearTimeout(rz);rz=setTimeout(function(){if(hero&&W.__kahFlushPlace){tih=1;W.__kahFlushPlace();tih=0;}razm();zov();},60);}
addEventListener('resize',function(){if(innerWidth!==lw||!matchMedia('(pointer: coarse)').matches){lw=innerWidth;pere();}},{passive:true});
if(hero)hero.addEventListener('rw:layout',pere);addEventListener('scroll',function(){lsc=performance.now();zov();},{passive:true});D.addEventListener('visibilitychange',function(){tm=0;zov();});addEventListener('load',pere);if(D.fonts&&D.fonts.ready)D.fonts.ready.then(pere);
if(hero){D.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href="#kaardid"]');if(a){e.preventDefault();e.stopPropagation();scrollTo({top:0,behavior:RM?'auto':'smooth'});}},true);hero.addEventListener('focusin',function(e){if((W.scrollY||0)>L.off+vh*.3)scrollTo({top:0});});}
cv.addEventListener('webglcontextlost',function(e){e.preventDefault();});
W.__noch={bo:function(){return bo;},kam:kam,L:function(){return L;},q:function(){return Q;},dv:function(){return[DR.map(function(x){return[x.y|0,+x.z.toFixed(1)];}),box.style.opacity,box.style.visibility,Q,box.style.transform];},ft:function(){return[FT|0,kd,vs,+Q];},stoj:function(q){vs=1;pok();hold=q;},vremya:function(t){vst=t;},mash:function(){return CR.map(function(q){return[+q.s.toFixed(1),+q.v.toFixed(1),+q.w.toFixed(1)];});},zhiv:function(k){g.uniform1f(U.uK,k);}};
})();
