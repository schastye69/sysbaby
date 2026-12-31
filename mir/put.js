/* sys.baby · живой мир Born */
(function(){
"use strict";
var B5=window.B5,W=window,D=document,clamp=B5.clamp,smooth=B5.smooth;
var RD=22,LN=Math.log,R0=1.54,TH0= .3579;
var VDH=1.1,NEB= .19,DH=[-0.01538,0.14576,0.235,0.24],GL={"d":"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","n":32,"h":42.0,"a":-0.73801,"b":2.00689};
var SLOI={k:["@p-306b348597.webp","@p-e8813b15ff.webp","@p-abf841bc46.webp"],z:"@p-2e3a3c3cda.webp",u:["@p-ec4fdce3a5.webp","@p-dfe0db770f.webp","@p-fddfcb2288.webp","@p-0c5c426ed7.webp","@p-011ae826f2.webp","@p-3e676ed312.webp","@p-61e0d67ceb.webp","@p-8c4d566626.webp","@p-67c3eaef4f.webp","@p-fa85a801be.webp","@p-8688a5881d.webp","@p-af2bc3a34a.webp"],m:["@p-e99f76b6f4.webp","@p-ce6d2aed9b.webp","@p-6122e9f369.webp","@p-305315eadd.webp","@p-33b6b12687.webp","@p-d6a9ce3949.webp","@p-7fbdb55460.webp"],d:"@p-6f601bbcb1.webp"};
var MU=[1240.0,394.24,157.696,24.64,9.856,1.6],MK=[3.896,1.54,.616,.1948,.0616,.01948,.00974];
var SH=B5.SH,HEAD=SH.HEAD,F_KOS=SH.F_KOS,F_SL=SH.F_SL,VUZ=SH.VUZ,F_KOM=SH.F_KOM,F_DVOR=SH.F_DVOR,F_DOWN=SH.F_DOWN,F_ALF=SH.F_ALF,V_KOS=SH.V_KOS,VSG=SH.VSG;
function KOSMOS_HOD(){var gu=0,zu= -.30,D=[-122,-100,-80,2,17,30,50,75,105,125];return function(p,dt){gu+= .042*dt;if(p<=6.02||p>6.9)zu+= .026*dt;else{var m=9,T=Math.PI*2;for(var i=0;i<D.length;i++){var e= -D[i]*Math.PI/180-zu;e-=T*Math.round(e/T);if(Math.abs(e)<Math.abs(m))m=e;}zu+=m*(1-Math.exp(-dt*2.6));}return{gu:gu%(Math.PI*2),zu:zu%(Math.PI*2)};};}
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
var nb=B5.SH.zerno();tN=gl.createTexture();gl.activeTexture(gl.TEXTURE13);gl.bindTexture(gl.TEXTURE_2D,tN);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,nb);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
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
var meru=null,meraN=0,meraK=9;
function est(l){return!!meru||OCH[4+l].st===3;}
function vse(a,b){for(var i=a;i<b;i++)if(OCH[i].st!==3&&OCH[i].st!==9)return false;return true;}
var tS=[null,null],nS=0,tek=null;
var tB=null,wB=0;
/* картина крупнее слоя (1536 против 1024): доли идут на большой холст, уменьшает видеоядро. Уменьшение браузером занимало главный поток на 0,15 с за картину */
function bolsh(w,h){gl.activeTexture(gl.TEXTURE1);if(!tB||wB!==w){if(tB)gl.deleteTexture(tB);wB=w;tB=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,tB);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,w,h,1);par2(gl.TEXTURE_2D_ARRAY,gl.LINEAR,gl.LINEAR);}gl.bindTexture(gl.TEXTURE_2D_ARRAY,tB);}
function umen(){gl.bindTexture(gl.TEXTURE_2D_ARRAY,tB);gl.bindVertexArray(vao);gl.useProgram(pDown.p);gl.uniform1i(pDown.u.uW,1);gl.disable(gl.BLEND);gl.viewport(0,0,N,N);gl.uniform4f(pDown.u.uM,0,N,0,0);gl.drawArrays(gl.TRIANGLES,0,3);}
function holst(q){if(tek&&tek!==q)return false;if(!tek){tek=q;nS=1-nS;if(!tS[nS]){gl.activeTexture(gl.TEXTURE1);tS[nS]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,tS[nS]);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,MIPS+1,gl.RGBA8,N,N,1);par2(gl.TEXTURE_2D_ARRAY,gl.LINEAR,gl.LINEAR);}}gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tS[nS]);return true;}
function mishen(t,ur,sl){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,t,ur,sl);}
function snyat(){mishen(null,0,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tW);}
/* уменьшенные копии — на холсте */
function mips(){
var A=gl.TEXTURE_2D_ARRAY,l,n;gl.bindVertexArray(vao);gl.useProgram(pDown.p);gl.uniform1i(pDown.u.uW,1);gl.disable(gl.BLEND);
for(l=1,n=N>>1;l<=MIPS;l++,n>>=1){gl.texParameteri(A,gl.TEXTURE_BASE_LEVEL,l-1);gl.texParameteri(A,gl.TEXTURE_MAX_LEVEL,l-1);mishen(tS[nS],l,0);gl.viewport(0,0,n,n);gl.uniform4f(pDown.u.uM,0,n,0,0);gl.drawArrays(gl.TRIANGLES,0,3);}
gl.texParameteri(A,gl.TEXTURE_BASE_LEVEL,0);gl.texParameteri(A,gl.TEXTURE_MAX_LEVEL,MIPS);
}
function alfa(est){
gl.disable(gl.BLEND);mishen(tS[nS],0,0);gl.viewport(0,0,N,N);gl.colorMask(false,false,false,true);
if(est){gl.bindVertexArray(vao);gl.useProgram(pAl.p);gl.activeTexture(gl.TEXTURE12);gl.bindTexture(gl.TEXTURE_2D,tL);gl.uniform1i(pAl.u.uA,12);gl.drawArrays(gl.TRIANGLES,0,3);gl.activeTexture(gl.TEXTURE1);}else{gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);}
gl.colorMask(true,true,true,true);
}
/* холст → слой общего массива, все размеры */
function vMassiv(sl){for(var l=0,n=N;l<=MIPS;l++,n>>=1){mishen(tS[nS],l,0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tW);gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY,l,0,0,sl,0,0,n,n);}}
function zov(q){q.st=1;B5.kartinka(q.b,0,true,function(b){if(!gl){B5.zakryt(b);return;}if(!b){q.st= ++q.pr<4?8:9;q.kogda=performance.now()+1500*q.pr;return;}q.im=b;q.y=0;q.st=2;},"",true);}
function vlozhit(q){
gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
if(q.al){
var A=OCH[OCH.indexOf(q)-1],Ha=q.im.naturalHeight||q.im.height,h1;if(A.st===9){B5.zakryt(q.im);q.im=null;q.st=9;return true;}if(A.st!==3|| !godny(pAl)|| !godny(pDown)|| !holst(q))return false;
if(!tL){tL=gl.createTexture();gl.activeTexture(gl.TEXTURE12);gl.bindTexture(gl.TEXTURE_2D,tL);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,N,N);par2(gl.TEXTURE_2D,gl.NEAREST,gl.NEAREST);}
if(q.y<Ha){h1=Math.min(Ha-q.y,ryadov(Ha));gl.pixelStorei(gl.UNPACK_SKIP_ROWS,q.y);if(Ha===N){gl.activeTexture(gl.TEXTURE12);gl.bindTexture(gl.TEXTURE_2D,tL);gl.texSubImage2D(gl.TEXTURE_2D,0,0,q.y,N,h1,gl.RGBA,gl.UNSIGNED_BYTE,q.im);}else{bolsh(Ha,Ha);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,q.y,0,Ha,h1,1,gl.RGBA,gl.UNSIGNED_BYTE,q.im);}gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tW);q.y+=h1;return false;}
if(q.y===Ha){if(Ha!==N){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tL,0);umen();gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,null,0);holst(q);}mishen(tW,0,q.l);gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,0,0,0,N,N);alfa(true);snyat();q.y++;return false;}
if(q.y===Ha+1){mips();snyat();q.y++;return false;}vMassiv(q.l);snyat();tek=null;if(q===posl){gl.deleteTexture(tL);tL=null;}
}else if(q.l==null){
var qw=q.im.naturalWidth||q.im.width,qh=q.im.naturalHeight||q.im.height,qk;gl.activeTexture(gl.TEXTURE0+q.u);if(!q.t){q.t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,q.t);gl.texStorage2D(gl.TEXTURE_2D,q.near?1:Math.floor(Math.log(Math.max(qw,qh))/Math.LN2)+1,gl.RGBA8,qw,qh);par2(gl.TEXTURE_2D,gl.LINEAR,gl.LINEAR);}gl.bindTexture(gl.TEXTURE_2D,q.t);
if(q.y<qh){qk=Math.min(qh-q.y,ryadov(qw));gl.pixelStorei(gl.UNPACK_SKIP_ROWS,q.y);gl.texSubImage2D(gl.TEXTURE_2D,0,0,q.y,qw,qk,gl.RGBA,gl.UNSIGNED_BYTE,q.im);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0);q.y+=qk;return false;}
if(q.near)par2(gl.TEXTURE_2D,gl.LINEAR,gl.LINEAR);else{par2(gl.TEXTURE_2D,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR);if(q.rep)gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.generateMipmap(gl.TEXTURE_2D);}
}else{
var H=q.im.naturalHeight||q.im.height,hh;if(!godny(pDown)|| !holst(q))return false;
if(q.y<H){hh=Math.min(H-q.y,ryadov(H));if(H!==N)bolsh(H,H);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,q.y);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,q.y,0,H,hh,1,gl.RGBA,gl.UNSIGNED_BYTE,q.im);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tW);q.y+=hh;return false;}
if(q.y===H){if(H!==N){mishen(tS[nS],0,0);umen();holst(q);}if(q.u)alfa(false);mips();snyat();q.y++;return false;}vMassiv(q.l);snyat();tek=null;}
B5.zakryt(q.im);q.im=null;q.b=null;q.st=3;nado=true;return true;
}
/* сколько строк картины отдать видеоядру за раз: мира ещё не видно или кадр свободен — до 1,5 МБ, кадру тесно — втрое меньше */
var DOLYA=1;
function ryadov(w){return STAT.zakryto||STAT.manual?1e5:Math.max(64,Math.round(DOLYA*262144/w));}
function gruzit(){
DOLYA=(S.dR||0)> .03?Math.max(.5,DOLYA* .7):Math.min(1.5,DOLYA*1.03);
var t0=performance.now(),lim=STAT.zakryto||STAT.manual||S.reduced?B5.mozhno(S):S.skryt?3:2.5,i,k=0,q,ost=0,y;
for(i=0;i<OCH.length;i++){q=OCH[i];if(q.st===3||q.st===9)continue;ost++;if(q.st===8&&t0>q.kogda)q.st=0;if(q.st===0&&k<3)zov(q);if(q.st===1||q.st===2)k++;if(k>=3)break;}
for(i=0;i<OCH.length&&performance.now()-t0<lim;i++){q=OCH[i];while(q.st===2&&performance.now()-t0<lim){y=q.y;if(vlozhit(q)||q.y===y)break;if(!STAT.zakryto&& !STAT.manual)return false;}}
if(!ost){tS.forEach(function(t,n){if(t){gl.deleteTexture(t);tS[n]=null;}});if(tB){gl.deleteTexture(tB);tB=null;}}return!ost;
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
if(!vse(0,4)||STAT.manual&&baking)return;
if(!STAT.manual&& !STAT.rs&& !STAT.qLock&&(kar.slab|| !kar.proc)){
var z=st.z;if(!kar.proc&&meraN<3){try{if(!meru)meru=B5.plotnostShag(gl,g,draw);st.z=poseZ([5.25,6.6,8][meraN]);if(meru.shag())meraN++;}catch(e){meraN=3;}st.z=z;return;}
var o=B5.plotnost(S,gl,kar,g,null,1.1),kv=o.k;if(meru){if(meru.ms)kv=Math.max(Math.min(.62,STAT.mera.kmax),Math.min(kv,Math.sqrt(8.5/(meru.ms*1.1/meru.s)/(g.vw*g.vh))));STAT.mera.k= +kv.toFixed(3);STAT.mera.ms= +meru.ms.toFixed(2);meru.vse();meru=null;}
plot.k=kv;size();draw();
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
