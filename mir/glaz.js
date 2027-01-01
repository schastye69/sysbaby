/* sys.baby · живой мир Born */
(function(){
"use strict";
var D=document,H=D.documentElement,W=window;
var hero=D.getElementById("hero");
if(!hero)return;
var stage=D.getElementById("b5Stage"),fore=D.getElementById("b5Fore"),ui=(function(){var u=D.createElement("div");u.innerHTML='<div class="b5-bar"></div><p class="b5-note"><b class="b5-name"></b><span class="b5-idea"></span></p>';return u;})();
var STAT=W.__b5={raf:0,frames:0,timers:0,listeners:0,gl:0,cur:0,qLock:0,nodes:0};
var mqRM=W.matchMedia?W.matchMedia("(prefers-reduced-motion: reduce)"):{matches:false};
var VARS=[];
var B5=W.B5={
reg:function(v){VARS[v.id]=v;},
clamp:function(x,a,b){return x<a?a:x>b?b:x;},
lerp:function(a,b,t){return a+(b-a)*t;},
seg:function(t,a,b){return t<=a?0:t>=b?1:(t-a)/(b-a);},
eo:function(x){return 1-Math.pow(1-x,3);},
eio:function(x){return x< .5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;},
smooth:function(x){x=x<0?0:x>1?1:x;return x*x*(3-2*x);},
rng:function(seed){var a=seed>>>0;return function(){a=(a+0x6D2B79F5)>>>0;var t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};},
fnv:function(s){var h=2166136261;for(var k=0;k<s.length;k++){h^=s.charCodeAt(k);h=Math.imul(h,16777619)>>>0;}return h>>>0;},
plural:function(n,one,few,many){var a=n%100,b=n%10;return a>10&&a<20?many:b===1?one:b>1&&b<5?few:many;},
pad2:function(n){return(n<10?"0":"")+n;}
};
var clamp=B5.clamp;
function sdvig(e){
var y=0;for(e=e&&e.closest&&e.closest(".reveal");e;e=e.parentElement&&e.parentElement.closest(".reveal")){var t=getComputedStyle(e).transform,m=t&&t!=="none"&& /matrix\(([^)]+)\)/.exec(t);if(m)y+=parseFloat(m[1].split(",")[5])||0;}return y;
}
function rectOf(e){
if(typeof e==="string")e=D.querySelector(e);
if(!e)return null;
var r=e.getBoundingClientRect();
if(r.width<2||r.height<2)return null;
return{x:r.left,y:r.top-sdvig(e),w:r.width,h:r.height};
}
function inkLines(e){
if(typeof e==="string")e=D.querySelector(e);
if(!e)return[];
var out=[],rg=D.createRange(),sd=sdvig(e);
try{rg.selectNodeContents(e);}catch(er){return out;}
var rs=rg.getClientRects();
for(var i=0;i<rs.length;i++){
var r=rs[i];if(r.width<2||r.height<4)continue;
var hit=null;
for(var j=0;j<out.length;j++){var o=out[j];if(Math.abs((o.y+o.h/2)-(r.top+r.height/2))<Math.max(o.h,r.height)* .45){hit=o;break;}}
if(hit){var x2=Math.max(hit.x+hit.w,r.right),y2=Math.max(hit.y+hit.h,r.bottom);hit.x=Math.min(hit.x,r.left);hit.y=Math.min(hit.y,r.top);hit.w=x2-hit.x;hit.h=y2-hit.y;}
else out.push({x:r.left,y:r.top,w:r.width,h:r.height});
}
if(sd)out.forEach(function(o){o.y-=sd;});
return out;
}
function union(list){
if(!list.length)return null;
var x1=1e9,y1=1e9,x2= -1e9,y2= -1e9;
list.forEach(function(r){x1=Math.min(x1,r.x);y1=Math.min(y1,r.y);x2=Math.max(x2,r.x+r.w);y2=Math.max(y2,r.y+r.h);});
return{x:x1,y:y1,w:x2-x1,h:y2-y1};
}
function geo(){
var vw=W.innerWidth||H.clientWidth,vh=W.innerHeight||H.clientHeight;
var lm=rectOf(".hero-object .hero-lamp")||{x:vw* .62,y:vh* .2,w:160,h:160};
var g={vw:vw,vh:vh,phone:vw<700,lamp:{x:lm.x,y:lm.y,s:lm.w,cx:lm.x+lm.w/2,cy:lm.y+lm.h/2}};
g.hole={x:lm.x+lm.w* .25,y:lm.y+lm.h* .25,s:lm.w* .5075,r:lm.w* .087};
g.name=union(inkLines("#heroName"));g.titleLines=inkLines("#heroTitle");g.title=union(g.titleLines);
g.textLines=inkLines("#heroText");g.text=union(g.textLines);
g.cta=rectOf(".cta-row");g.cta1=rectOf("#ctaRequest");g.cta2=rectOf("#ctaExplore");
g.spec=rectOf("#heroSpec");g.cols=[];
var sp=D.getElementById("heroSpec");
if(sp)for(var i=0;i<sp.children.length;i++){var u=union(inkLines(sp.children[i]));if(u)g.cols.push(u);}
g.dock=rectOf("#dock");g.topbar=rectOf("#topbar");
var z=[];
[g.name,g.title,g.text,g.cta].forEach(function(r){if(r)z.push(r);});
g.cols.forEach(function(r){z.push(r);});
var cp=rectOf(".b5-cap");if(cp)z.push(cp);
if(vw>=700){var nt=rectOf("#b5Ui .b5-note");if(nt)z.push(nt);}
g.zones=z;
g.block=union([g.name,g.title,g.text,g.cta].filter(Boolean))||{x:vw* .1,y:vh* .3,w:vw* .5,h:vh* .25};
return g;
}
var P_HS="M26.04 10.06H70.57V30.03H36.96A6.93 6.93 0 0 0 30.03 36.96V70.57H10.06V26.04A15.98 15.98 0 0 1 26.04 10.06Z";
var P_HB="M73.96 89.94H30.03V70.57H63.64A6.93 6.93 0 0 0 70.57 63.64V30.03H89.94V73.96A15.98 15.98 0 0 1 73.96 89.94Z";
function inkMap(k,o,g){
o=o||{};g=g||geo();var vw=g.vw,vh=g.vh,c=D.createElement("canvas"),x=c.getContext("2d",{willReadFrequently:true});
c.width=Math.max(2,Math.round(vw*k));c.height=Math.max(2,Math.round(vh*k));x.setTransform(k,0,0,k,0,0);
function rr(r,rad,fill,stroke){x.beginPath();if(x.roundRect)x.roundRect(r.x,r.y,r.w,r.h,rad);else x.rect(r.x,r.y,r.w,r.h);if(fill){x.fillStyle=fill;x.fill();}if(stroke){x.strokeStyle=stroke;x.lineWidth=1;x.stroke();}}
if(o.boxes!==false){
if(g.cta1)rr(g.cta1,12,o.color||"rgba(206,104,54,.5)");if(g.cta2)rr(g.cta2,12,null,o.color||"rgba(255,236,220,.34)");
var di=D.querySelectorAll("#dock .dock-item");for(var q=0;q<di.length;q++){var ic=di[q].firstElementChild,ir=ic&&rectOf(ic);if(ir&&ir.w>8)rr(ir,ir.w* .28,o.color||"rgba(255,238,224,.2)");}
if(g.spec){x.fillStyle=o.color||"rgba(240,150,100,.45)";x.fillRect(g.spec.x,g.spec.y,g.spec.w,1);}
}
if(o.mark!==false&&window.Path2D){
var sc=g.lamp.s/79.88;x.save();x.translate(g.lamp.x-10.06*sc,g.lamp.y-10.06*sc);x.scale(sc,sc);
x.fillStyle=o.color||"#f5ede4";x.fill(new Path2D(P_HS));x.fillStyle=o.color||"#ee8552";x.fill(new Path2D(P_HB));x.restore();
}
var memo=[];
function seen(el){
for(var j=0;j<memo.length;j++)if(memo[j][0]===el)return memo[j][1];
var ok=true;
if(el.checkVisibility){try{ok=el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true});}catch(e){ok=true;}}
if(ok)for(var a=el;a&&a!==D.body;a=a.parentElement){var st=getComputedStyle(a);if(+st.opacity< .08||st.visibility==="hidden"||st.display==="none"){ok=false;break;}}
memo.push([el,ok]);return ok;
}
var cmemo=[];
function clipOf(el){
for(var j=0;j<cmemo.length;j++)if(cmemo[j][0]===el)return cmemo[j][1];
var c=[0,0,vw,vh];
for(var a=el;a&&a!==D.body;a=a.parentElement){var st=getComputedStyle(a);if(st.overflowX!=="visible"||st.overflowY!=="visible"){var r=a.getBoundingClientRect();c=[Math.max(c[0],r.left),Math.max(c[1],r.top),Math.min(c[2],r.right),Math.min(c[3],r.bottom)];}}
cmemo.push([el,c]);return c;
}
var rg=D.createRange();
(o.roots||["#hero","#dock","#topbar"]).forEach(function(sel){
var root=D.querySelector(sel);if(!root|| !D.createTreeWalker)return;
var tw=D.createTreeWalker(root,4,null),n;
while((n=tw.nextNode())){
var p=n.parentElement,s=n.nodeValue;if(!p|| !/\S/.test(s)||(p.closest&&p.closest("svg,script,style,[hidden]")))continue;
if(seen(p)===false)continue;
var cs=getComputedStyle(p);if(cs.visibility==="hidden"||cs.display==="none")continue;
var fs=parseFloat(cs.fontSize)||14,tt=cs.textTransform;if(o.minFont&&fs<o.minFont)continue;
var col=cs.webkitTextFillColor||cs.color,m= /rgba?\(([^)]+)\)/.exec(col),al=1;
if(m){var pr=m[1].split(",");if(pr.length>3)al=parseFloat(pr[3]);}
if(al< .2)col="#f3b890";
x.font=cs.fontStyle+" "+cs.fontWeight+" "+fs+"px "+cs.fontFamily;x.fillStyle=o.color||col;x.textBaseline="alphabetic";x.textAlign="left";
var cl=clipOf(p),mt=x.measureText("Hg"),asc=mt.fontBoundingBoxAscent||fs* .93,desc=mt.fontBoundingBoxDescent||fs* .24;
for(var i=0;i<s.length;i++){
var ch=s.charAt(i);if(!/\S/.test(ch))continue;
rg.setStart(n,i);rg.setEnd(n,i+1);var r=rg.getBoundingClientRect(),mxx=(r.left+r.right)/2,myy=(r.top+r.bottom)/2;if(r.width< .3||mxx<cl[0]||mxx>cl[2]||myy<cl[1]||myy>cl[3])continue;
x.fillText(tt==="uppercase"?ch.toUpperCase():tt==="lowercase"?ch.toLowerCase():ch,r.left,r.top+r.height*asc/(asc+desc));
}
}
});
return c;
}
B5.inkMap=inkMap;B5.P_HS=P_HS;B5.P_HB=P_HB;
B5.geo=geo;B5.rectOf=rectOf;B5.inkLines=inkLines;B5.union=union;
B5.inZone=function(g,x,y,pad){
var m=0,z=g.zones;
for(var i=0;i<z.length;i++){
var r=z[i],dx=Math.max(r.x-x,0,x-(r.x+r.w)),dy=Math.max(r.y-y,0,y-(r.y+r.h));
var d=Math.sqrt(dx*dx+dy*dy);
if(d<pad){var k=1-d/pad;if(k>m)m=k;}
}
return m;
};
var CUR=null,raf=0,last=0,ema= .016;
function activeNow(){
return!D.hidden&&H.getAttribute("data-anim")!=="paused"&& !H.classList.contains("has-max")&& !(pzHoch&&pzK<=0);
}
var pzHoch=false,pzK=1,pzSam=false,pzOkno=false;
function pzS(){var b=pzSam||pzOkno;if(b!==pzHoch){pzHoch=b;wake();}return b;}
W.sbFonPauza=function(v){pzSam= !!v;return pzS();};
(function okna(){
var L=D.getElementById("windowLayer"),z=0;if(!L){if(D.readyState==="loading")D.addEventListener("DOMContentLoaded",okna);return;}if(!W.MutationObserver)return;
function sm(){z=0;pzOkno=[].some.call(L.children,function(n){return n.classList.contains("win")&&n.style.display!=="none";});pzS();}
new MutationObserver(function(){if(!z)z=setTimeout(sm,80);}).observe(L,{childList:true,subtree:true,attributes:true,attributeFilter:["style"]});
})();
B5.viden=function(){return!!(CUR&&CUR.viden);};
B5.srazu=function(c){if(B5.podVhodom()||D.getElementById("b5Kont"))c.style.transition="none";};
B5.stoit=function(){return pzHoch&&pzK<=0;};
B5.podVhodom=function(){return H.classList.contains("ovt-on");};
function tick(now){
raf=0;STAT.raf=0;
if(STAT.manual)return;
var S=CUR;if(!S|| !S.fr.length)return;
if(!activeNow()){last=0;return;}
var dR=last?Math.min(1,(now-last)/1000):.016,dtN=Math.min(.2,dR),dt=last?Math.min(.05,Math.max(.001,(now-last)/1000)):.016;last=now;S.dR=STAT.manual?0:dR;
S.pod=B5.podVhodom()|| !!STAT.zakryto;if(S.pod)dt=0;
else if(pzHoch?S.viden:pzK<1){pzK=clamp(pzK+(pzHoch? -dtN/ .35:dtN/ .6),0,1);dt*=pzK*pzK*(3-2*pzK);}
S.t+=dt;S.n++;STAT.frames++;
for(var i=0;i<S.fr.length;i++){try{S.fr[i](S.t,dt);}catch(e){S.osh=(S.osh||0)+1;if(W.console&&S.osh<4)console.error(e);if(S.osh>30){S.fr.splice(i--,1);S.emit("slom");}}}
if(CUR===S&&S.fr.length){raf=requestAnimationFrame(tick);STAT.raf=1;}
}
function wake(){if(STAT.manual)return;if(!raf&&CUR&&CUR.fr.length&&activeNow()){last=0;raf=requestAnimationFrame(tick);STAT.raf=1;}}
function Scope(){this.fr=[];this.offs=[];this.ev={};this.q=STAT.qLock||1;this.t=0;this.n=0;this.qT=0;this.dead=false;this.pod=B5.podVhodom();this.viden=false;this.reduced= !!mqRM.matches;}
B5.Oblast=Scope;B5.VARS=VARS;
Scope.prototype={
frame:function(fn){this.fr.push(fn);wake();return fn;},
unframe:function(fn){var i=this.fr.indexOf(fn);if(i>=0)this.fr.splice(i,1);},
on:function(tg,type,fn,opt){tg.addEventListener(type,fn,opt);STAT.listeners++;this.offs.push(function(){tg.removeEventListener(type,fn,opt);STAT.listeners--;});},
timeout:function(fn,ms){var S=this,done=false,id=setTimeout(function(){done=true;STAT.timers--;if(!S.dead)fn();},ms);STAT.timers++;this.offs.push(function(){if(!done){clearTimeout(id);STAT.timers--;done=true;}});return id;},
interval:function(fn,ms){var S=this,id=setInterval(function(){if(!S.dead)fn();},ms);STAT.timers++;this.offs.push(function(){clearInterval(id);STAT.timers--;});return id;},
el:function(tag,cls,host){var e=D.createElement(tag);if(cls)e.className=cls;(host||stage).appendChild(e);STAT.nodes++;this.offs.push(function(){if(e.parentNode)e.parentNode.removeChild(e);STAT.nodes--;});return e;},
onStop:function(fn){this.offs.push(fn);},
bind:function(name,fn){(this.ev[name]||(this.ev[name]=[])).push(fn);},
emit:function(name,a){(this.ev[name]||[]).forEach(function(f){try{f(a);}catch(e){if(W.console)console.error(e);}});},
canvas:function(budget,host,cls){
var S=this,c=S.el("canvas","b5-cv"+(cls?" "+cls:""),host);
var o={el:c,ctx:null,w:0,h:0,k:1};
o.size=function(){
var vw=W.innerWidth,vh=W.innerHeight,dpr=Math.min(2,W.devicePixelRatio||1);
var k=Math.min(dpr,Math.sqrt((budget||2.6)*1e6*S.q/(vw*vh)));
k=Math.max(.5,k);
o.w=vw;o.h=vh;o.k=k;c.width=Math.round(vw*k);c.height=Math.round(vh*k);
};
o.size();
return o;
},
stop:function(){
this.dead=true;this.fr.length=0;
for(var i=this.offs.length-1;i>=0;i--){try{this.offs[i]();}catch(e){if(W.console)console.error(e);}}
this.offs.length=0;
}
};
Scope.prototype.pointer=function(){
var S=this,P={x:-1e4,y:-1e4,has:false,down:false,at:-1e9,vx:0,vy:0,touch:false,px:0,py:0,pt:0};
function mv(e){
var now=performance.now(),dt=Math.max(8,now-P.pt);
if(P.has){P.vx=(e.clientX-P.px)/dt*1000;P.vy=(e.clientY-P.py)/dt*1000;}
P.px=e.clientX;P.py=e.clientY;P.pt=now;
P.x=e.clientX;P.y=e.clientY;P.has=true;P.at=S.t;P.touch=e.pointerType==="touch";
S.emit("pointer",P);
}
S.on(W,"pointermove",mv,{passive:true});
S.on(W,"pointerdown",function(e){P.down=true;mv(e);S.emit("tap",P);},{passive:true});
S.on(W,"pointerup",function(){P.down=false;},{passive:true});
S.on(W,"pointercancel",function(){P.down=false;},{passive:true});
S.on(H,"pointerleave",function(){if(!P.touch){P.has=false;S.emit("pointer",P);}},{passive:true});
return P;
};
Scope.prototype.geo=function(cb){
var S=this,g=geo(),pend=0;
function re(){if(pend||S.dead)return;pend=1;requestAnimationFrame(function(){pend=0;if(S.dead)return;g=geo();S.g=g;cb&&cb(g);wake();});}
S.g=g;
S.on(W,"resize",re,{passive:true});
S.on(hero,"scroll",re,{passive:true});
if(D.fonts&&D.fonts.ready)D.fonts.ready.then(function(){if(!S.dead)re();});
S.timeout(re,900);S.timeout(re,2600);
return g;
};
Scope.prototype.caption=function(html){
var c=this.el("p","b5-cap",fore);c.innerHTML=html;
var S=this,pt=0;S.podp=c;
function est(e){var b=e&&e.getBoundingClientRect();return!!b&&b.width>1;}
function zanyato(){
var z=[],gp=16;function n(r,d){if(r)z.push([r.x-d,r.y-d,r.x+r.w+d,r.y+r.h+d]);}
["#heroName","#heroTitle","#heroText"].forEach(function(q){inkLines(q).forEach(function(r){n(r,gp);});});
var sp=D.getElementById("heroSpec");if(sp)[].forEach.call(sp.children,function(e){inkLines(e).forEach(function(r){n(r,gp);});});
[".cta-row","#dock","#topbar",".hero-object .hero-lamp","#mg"].forEach(function(q){var e=D.querySelector(q);if(est(e))n(rectOf(e),q==="#mg"?6:gp);});return z;
}
function vstat(){
pt=0;if(S.dead|| !c.isConnected)return;if(B5.podVhodom()){c.style.visibility="hidden";pt=setTimeout(vstat,200);return;}
var vw=W.innerWidth,vh=W.innerHeight,tel=vw<700,z=zanyato(),k,i,x,y,w,h,hit;
c.style.cssText="display:block;right:auto;bottom:auto;left:0;top:0;width:max-content;visibility:hidden";
var sh=tel?[108,98,88]:[330,250,200,165],ml=tel?14:26,mt=[];
for(k=0;k<sh.length;k++){
c.style.maxWidth=Math.min(sh[k],vw-2*ml)+"px";w=Math.ceil(c.getBoundingClientRect().width);h=Math.ceil(c.getBoundingClientRect().height);mt.length=0;
if(tel)for(y=52;y<vh* .3;y+=6){mt.push([ml,y,0]);mt.push([vw-ml-w,y,1]);}
else{for(y=vh-30-h;y>vh* .55;y-=6)mt.push([vw-ml-w,y,1]);for(y=vh-30-h;y>vh* .7;y-=6)mt.push([ml,y,0]);}
for(i=0;i<mt.length;i++){x=mt[i][0];y=mt[i][1];hit=x<4||y<4||z.some(function(r){return x<r[2]&&x+w>r[0]&&y<r[3]&&y+h>r[1];});if(!hit){c.style.cssText="right:auto;bottom:auto;left:"+Math.round(x)+"px;top:"+Math.round(y)+"px;width:max-content;max-width:"+c.style.maxWidth+";text-align:"+(mt[i][2]?"right":"left");return;}}
}
c.style.cssText="display:none";
}
function pozzhe(){if(!pt)pt=setTimeout(vstat,60);}
vstat();requestAnimationFrame(function(){c.classList.add("is-on");});S.on(W,"resize",pozzhe,{passive:true});S.timeout(vstat,1200);S.timeout(vstat,2800);if(D.fonts&&D.fonts.ready)D.fonts.ready.then(vstat);
return c;
};
B5.stage=stage;B5.fore=fore;
B5.pacer=function(S,o){
var last=0,gaps=[],sum0=0,base=0,cap=9,adj=0,calm=0,bad=0,low=false,me={k:o.k0};
me.step=function(){
var now=performance.now(),w=last?now-last:0;last=now;if(w<3||w>900||STAT.manual||STAT.rs||STAT.qLock)return;
gaps.push(w);sum0+=w;if(gaps.length<24&&(sum0<700||gaps.length<4))return;
var a=gaps.slice().sort(function(p,q){return p-q;}),lo=a[Math.min(2,a.length>>2)],s=0,i,m=a.length-Math.max(1,a.length>>3);for(i=0;i<m;i++)s+=a[i];s/=m;gaps.length=0;sum0=0;
base=base?Math.min(base*1.01,lo):lo;var goal=Math.min(19.6,Math.max(base,7.5)*1.18),top=o.top(),k=Math.min(me.k,top);
STAT.fps=Math.round(1000/s);STAT.k= +k.toFixed(2);
if(s>goal&&now-adj>500){
calm=0;bad++;if(bad<2&&s<goal*1.25)return;bad=0;cap=Math.min(cap,k* .97);
var nk=Math.max(o.min,k*clamp(Math.sqrt(goal/s),.7,.92));
if(nk<k- .01){me.k=nk;adj=now;o.set(nk);}else if(!low&&o.low){low=true;adj=now;o.low();}
}else if(s<=goal){bad=0;if(++calm>=5&&k<top- .02&&k*1.12<cap){calm=0;me.k=Math.min(top,k*1.12);adj=now;o.set(me.k);}}
};
return me;
};
B5.glkit=function(S,c,opt){
var gl=null;if(!STAT.noGL)try{gl=c.getContext("webgl2",Object.assign({alpha:false,antialias:false,depth:false,stencil:false,powerPreference:"high-performance"},opt||{}));}catch(e){gl=null;}
if(!gl)return null;
var K={gl:gl,lost:false,ps:[]},kx=gl.getExtension("KHR_parallel_shader_compile"),vao=gl.createVertexArray(),fb=gl.createFramebuffer();
K.half= !!(gl.getExtension("EXT_color_buffer_float")||gl.getExtension("EXT_color_buffer_half_float"));
STAT.gl++;S.onStop(function(){STAT.gl--;var e=gl.getExtension("WEBGL_lose_context");K.lost=true;if(e)e.loseContext();});
S.on(c,"webglcontextlost",function(e){e.preventDefault();K.lost=true;c.style.opacity="0";});
var VS="#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}";
K.HEAD="#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n";
K.prog=function(fs,vs){
var p=gl.createProgram(),a=gl.createShader(gl.VERTEX_SHADER),b=gl.createShader(gl.FRAGMENT_SHADER),q={p:p,u:null};
gl.shaderSource(a,vs||VS);gl.shaderSource(b,fs);gl.compileShader(a);gl.compileShader(b);gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);q.a=a;q.b=b;K.ps.push(q);return q;
};
K.ready=function(ok,bad){
function fin(){
try{K.ps.forEach(function(q){
if(!gl.getProgramParameter(q.p,gl.LINK_STATUS))throw new Error(gl.getShaderInfoLog(q.a)||gl.getShaderInfoLog(q.b)||gl.getProgramInfoLog(q.p)||"link");
var n=gl.getProgramParameter(q.p,gl.ACTIVE_UNIFORMS),i;q.u={};for(i=0;i<n;i++){var nm=gl.getActiveUniform(q.p,i).name.replace(/\[0\]$/,"");q.u[nm]=gl.getUniformLocation(q.p,nm);}
});}catch(e){if(W.console)console.warn("b5:",e.message);K.lost=true;bad&&bad();return;}
ok();
}
if(STAT.manual||S.reduced|| !kx)return fin();
(function wait(){if(S.dead)return;for(var i=0;i<K.ps.length;i++)if(!gl.getProgramParameter(K.ps[i].p,kx.COMPLETION_STATUS_KHR)){S.timeout(wait,24);return;}fin();})();
};
K.tex=function(w,h,inf,fmt,type,o){
o=o||{};var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,inf,w,h,0,fmt,type,o.data||null);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.near?gl.NEAREST:o.mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,o.near?gl.NEAREST:gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,o.rep?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,o.rep?gl.REPEAT:gl.CLAMP_TO_EDGE);if(o.mip&&o.data)gl.generateMipmap(gl.TEXTURE_2D);return t;
};
K.rgba8=function(w,h,o){return K.tex(w,h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,o);};
K.fromCanvas=function(t,cv,mip){
if(!t)t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
if(mip)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;
};
K.bind=function(n,t,loc){gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(loc,n);};
K.to=function(t,w,h){if(t){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);}else gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);};
K.pass=function(q,t,w,h,set){gl.useProgram(q.p);gl.bindVertexArray(vao);K.to(t,w,h);set(q.u);gl.drawArrays(gl.TRIANGLES,0,3);};
K.zones=function(){
var q=K.prog(K.HEAD+["out vec4 o;uniform vec2 uS,uV;uniform vec4 uZ[16];uniform float uZw[16];uniform int uN;uniform float uF;",
"float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}",
"float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}",
"float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return s;}",
"void main(){vec2 p=vec2(gl_FragCoord.x,uS.y-gl_FragCoord.y)/uS*uV;float m=1.;vec2 n=p/(uF*1.5),w=p+(vec2(fbm(n+3.1),fbm(n+17.7))-.5)*uF*2.;",
" for(int i=0;i<16;i++){if(i>=uN)break;vec4 z=uZ[i];vec2 h=z.zw*.5,c=z.xy+h;float d=length(max(abs(w-c)-h,0.))/uF;m*=1.-uZw[i]*exp(-d*d*2.2);}",
" o=vec4(1.-m,0.,0.,1.);}"].join("\n")),t=null;
return{tex:function(){return t;},make:function(g,list){
if(!t)t=K.rgba8(256,160);var za=new Float32Array(64),zw=new Float32Array(16),n=0;list.forEach(function(e){if(!e[0]||n>15)return;za.set([e[0].x,e[0].y,e[0].w,e[0].h],n*4);zw[n++]=e[1];});
K.pass(q,t,256,160,function(u){gl.uniform2f(u.uS,256,160);gl.uniform2f(u.uV,g.vw,g.vh);gl.uniform4fv(u.uZ,za);gl.uniform1fv(u.uZw,zw);gl.uniform1i(u.uN,n);gl.uniform1f(u.uF,g.phone?60:110);});
}};
};
return K;
};
B5.karta=function(gl){
var n="";try{n=String(gl.getParameter(gl.RENDERER)||"");var e= /webkit webgl/i.test(n)&&gl.getExtension("WEBGL_debug_renderer_info");if(e)n=String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)||"");}catch(er){}
var pr= /swiftshader|llvmpipe|softpipe|software|basic render/i.test(n);
return{imya:n,proc:pr,slab:STAT.slab15!=null? !!STAT.slab15:!pr&&(/Mali-(T\d|4\d\d|G3\d|G5\d|G6[0-2]|G7[126]\b)|Adreno[^\d]*([2-5]\d\d|6[01]\d)|PowerVR|VideoCore|Tegra|Vivante/i.test(n)||(W.navigator.deviceMemory||8)<=3)};
};
B5.steklo=function(S,gl){
var SP=[["#topbar",24,1.6],["#dock",24,1.6],["#ctaExplore",10,1.3]],wl=D.getElementById("windowLayer"),M=[],bad=false,act=false,vid=true,kad=0,zhiv=0,sw=0,sh=0,aw=0,ah=0,tA=null,tC=null,fA=null,fC=null,pB=null,pQ=null,vao=null,me={w:0,h:0},i;
for(i=0;i<3;i++)M.push({s:SP[i][0],sg:SP[i][1],st:SP[i][2],e:null,x:0,y:0,w:0,h:0,r:[0,0,0,0],ax:0,ay:0,aw:0,ah:0,on:false});
var VQ="#version 300 es\nprecision highp float;uniform vec4 uRc;uniform vec2 uV;out vec2 q;void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1);q=k*uRc.zw;vec2 p=uRc.xy+q;gl_Position=vec4(p.x/uV.x*2.-1.,1.-p.y/uV.y*2.,0.,1.);}";
var VP="#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}";
var FB="#version 300 es\nprecision highp float;uniform sampler2D uA;uniform vec4 uRc,uAt;uniform vec2 uV;uniform float uSg;out vec4 o;vec2 mi(vec2 p,vec2 s){p=mod(abs(p),2.*s);return s-abs(s-p);}"+
"void main(){vec2 p=(gl_FragCoord.xy-uAt.xy)/uAt.zw*uRc.zw;vec3 c=vec3(0.);float w=0.;for(int j=-3;j<=3;j++)for(int i=-3;i<=3;i++){vec2 d=vec2(float(i),float(j))*.75;float g=exp(-.5*dot(d,d));vec2 q=uRc.xy+mi(p+d*uSg,uRc.zw);c+=g*textureLod(uA,vec2(q.x/uV.x,1.-q.y/uV.y),0.).rgb;w+=g;}o=vec4(c/w,1.);}";
var FQ="#version 300 es\nprecision highp float;in vec2 q;uniform sampler2D uC;uniform vec4 uRc,uAt,uRd;uniform vec3 uTs;uniform float uSt;out vec4 o;"+
"vec3 t(float x,float y){return textureLod(uC,vec2(x,y)*uTs.xy,0.).rgb;}"+
"void main(){vec2 h=uRc.zw*.5,k=q-h;float r=k.x<0.?(k.y<0.?uRd.x:uRd.w):(k.y<0.?uRd.y:uRd.z);vec2 e=abs(k)-h+r;float d=length(max(e,0.))+min(max(e.x,e.y),0.)-r,a=r>0.?clamp(.5-d*uTs.z,0.,1.):1.;"+
"vec2 p=uAt.xy+q/uRc.zw*uAt.zw,i=floor(p-.5)+.5,f=p-i,w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3,g0=w0+w1,g1=w2+w3,lo=uAt.xy+.5,hi=uAt.xy+uAt.zw-.5,h0=clamp(i-1.+w1/g0,lo,hi),h1=clamp(i+1.+w3/g1,lo,hi);"+
"vec3 c=(t(h0.x,h0.y)*g0.x+t(h1.x,h0.y)*g1.x)*g0.y+(t(h0.x,h1.y)*g0.x+t(h1.x,h1.y)*g1.x)*g1.y;c=clamp(mix(vec3(dot(c,vec3(.213,.715,.072))),c,uSt),0.,1.);"+
"c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;o=vec4(c,1.)*a;}";
function prog(v,f,n){var p=gl.createProgram(),a=gl.createShader(gl.VERTEX_SHADER),b=gl.createShader(gl.FRAGMENT_SHADER);gl.shaderSource(a,v);gl.shaderSource(b,f);gl.compileShader(a);gl.compileShader(b);gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);return{p:p,n:n,u:null,b:b};}
function god(q){if(q.u)return true;if(!gl.getProgramParameter(q.p,gl.LINK_STATUS)){bad=true;if(W.console)console.warn("b5 стекло:",gl.getShaderInfoLog(q.b)||gl.getProgramInfoLog(q.p));return false;}q.u={};q.n.forEach(function(n){q.u[n]=gl.getUniformLocation(q.p,n);});return true;}
function cel(w,h){var t=gl.createTexture(),f=gl.createFramebuffer();gl.activeTexture(gl.TEXTURE11);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return[t,f];}
function radi(){M.forEach(function(m){if(!m.e|| !m.e.isConnected)m.e=D.querySelector(m.s);if(!m.e)return;var c=getComputedStyle(m.e);m.r=[parseFloat(c.borderTopLeftRadius)||0,parseFloat(c.borderTopRightRadius)||0,parseFloat(c.borderBottomRightRadius)||0,parseFloat(c.borderBottomLeftRadius)||0];m.ow=m.e.offsetWidth||1;m.vis=c.visibility!=="hidden"&&c.display!=="none";});}
function merka(){
kad++;if(kad>zhiv&&kad%10)return;if(kad===1||kad%60===0)radi();
var z=S.g&&S.g.zones,j,k,n,sm=false,m,b;vid=true;
for(j=0;j<3;j++){m=M[j];if(!m.e){m.on=false;continue;}b=m.e.getBoundingClientRect();if(Math.abs(b.left-m.x)+Math.abs(b.top-m.y)+Math.abs(b.width-m.w)+Math.abs(b.height-m.h)> .02)sm=true;m.x=b.left;m.y=b.top;m.w=b.width;m.h=b.height;m.kr=m.w/m.ow;m.on=m.s!=="#dock"&&m.vis&&m.w>8&&m.h>8&&m.y<W.innerHeight&&m.y+m.h>0;
if(j<2&&m.on&&z)for(k=0;k<z.length;k++){n=z[k];if(n.x<m.x+m.w&&n.x+n.w>m.x&&n.y<m.y+m.h-1&&n.y+n.h>m.y+1){vid=false;break;}}}
if(sm)zhiv=kad+40;
}
function okno(){for(var c=wl&&wl.firstElementChild;c;c=c.nextElementSibling)if(c.style.display!=="none")return true;return false;}
function klass(v){if(act===v&&H.classList.contains("b5-st")===v)return;act=v;H.classList.toggle("b5-st",v);}
var par=gl.getExtension("KHR_parallel_shader_compile"),gt=false;function sobran(q){return!!q.u|| !par||gl.getProgramParameter(q.p,par.COMPLETION_STATUS_KHR);}
me.gotov=function(){if(gt||bad||S.reduced||STAT.bezst)return true;if(!pB){pB=prog(VP,FB,["uA","uRc","uAt","uV","uSg"]);pQ=prog(VQ,FQ,["uRc","uV","uC","uAt","uRd","uTs","uSt"]);vao=gl.createVertexArray();return false;}if(!sobran(pB)|| !sobran(pQ))return false;gt=god(pB)&&god(pQ);return true;};
me.nado=function(){if(bad||S.reduced||STAT.bezst|| !me.gotov()){klass(false);return false;}merka();if(!vid||okno()){klass(false);return false;}return true;};
me.nachat=function(){
var w=Math.max(8,Math.round(W.innerWidth/8)),h=Math.max(8,Math.round(W.innerHeight/8));if(w!==sw||h!==sh){if(tA){gl.deleteTexture(tA);gl.deleteFramebuffer(fA);}var q=cel(w,h);tA=q[0];fA=q[1];sw=w;sh=h;}
gl.bindFramebuffer(gl.FRAMEBUFFER,fA);gl.viewport(0,0,sw,sh);me.w=sw;me.h=sh;return me;
};
me.razmyt=function(){
if(!god(pB)|| !god(pQ))return;var y=1,x=1,j,m,vw=W.innerWidth,vh=W.innerHeight;for(j=0;j<3;j++){m=M[j];if(!m.on)continue;m.aw=Math.max(3,Math.round(m.w/8));m.ah=Math.max(3,Math.round(m.h/8));m.ax=1;m.ay=y;y+=m.ah+2;x=Math.max(x,m.aw+2);}
if(x>aw||y>ah){if(tC){gl.deleteTexture(tC);gl.deleteFramebuffer(fC);}aw=Math.max(x,aw);ah=Math.max(y,ah);var q=cel(aw,ah);tC=q[0];fC=q[1];}
gl.disable(gl.BLEND);gl.bindVertexArray(vao);gl.bindFramebuffer(gl.FRAMEBUFFER,fC);gl.useProgram(pB.p);gl.activeTexture(gl.TEXTURE11);gl.bindTexture(gl.TEXTURE_2D,tA);gl.uniform1i(pB.u.uA,11);gl.uniform2f(pB.u.uV,vw,vh);
for(j=0;j<3;j++){m=M[j];if(!m.on)continue;gl.viewport(m.ax,m.ay,m.aw,m.ah);gl.uniform4f(pB.u.uRc,m.x,m.y,m.w,m.h);gl.uniform4f(pB.u.uAt,m.ax,m.ay,m.aw,m.ah);gl.uniform1f(pB.u.uSg,m.sg);gl.drawArrays(gl.TRIANGLES,0,3);}
};
me.polozhit=function(cw){
if(bad|| !pQ.u)return;var j,m,vw=W.innerWidth,u=pQ.u,kp=cw/vw;gl.bindVertexArray(vao);gl.useProgram(pQ.p);gl.activeTexture(gl.TEXTURE11);gl.bindTexture(gl.TEXTURE_2D,tC);gl.uniform1i(u.uC,11);gl.uniform2f(u.uV,vw,W.innerHeight);gl.uniform3f(u.uTs,1/aw,1/ah,kp);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
for(j=0;j<3;j++){m=M[j];if(!m.on)continue;gl.uniform4f(u.uRc,m.x,m.y,m.w,m.h);gl.uniform4f(u.uAt,m.ax,m.ay,m.aw,m.ah);gl.uniform4f(u.uRd,m.r[0]*m.kr,m.r[1]*m.kr,m.r[2]*m.kr,m.r[3]*m.kr);gl.uniform1f(u.uSt,m.st);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
gl.disable(gl.BLEND);klass(true);
};
me.dvizh=function(){return!!act&&kad<zhiv;};
S.bind("geo",function(){radi();zhiv=kad+40;});S.onStop(function(){klass(false);});
return me;
};
/* pr — картина без прозрачности и без своего цветового профиля: браузер отдаёт её как есть, не переписывая на главном потоке */
B5.kartinka=function(b64,n,plosk,cb,adr,pr){
if(!adr&&b64.charAt(0)==="@")return W.sbBorn.bajty(b64).then(function(ab){B5.kartinka(new Uint8Array(ab),n,plosk,cb,b64,pr);},function(){cb(null);});
var gotovo=0,im;function dal(b){if(!gotovo){gotovo=1;cb(b);}}
function zapas(put){
im=new Image();im.onerror=function(){if(put|| !W.URL|| !W.Blob)return dal(null);try{zapas(URL.createObjectURL(new Blob([bajty()],{type:"image/webp"})));}catch(e){dal(null);}};
im.onload=function(){if(put)URL.revokeObjectURL(put);var w=im.naturalWidth;if(!w)return dal(null);if(!n||w===n|| !plosk)return dal(im);try{var c=D.createElement("canvas"),x;c.width=n;c.height=Math.round(n*im.naturalHeight/w);x=c.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(im,0,0,c.width,c.height);dal(c);}catch(e){dal(im);}};
im.src=put||W.sbBorn.u(adr||b64);
}
function bajty(){if(adr)return b64;var s=atob(b64),a=new Uint8Array(s.length),j;for(j=0;j<a.length;j++)a[j]=s.charCodeAt(j);return a;}
if(STAT.bezbit|| !W.createImageBitmap|| !W.Blob)return zapas();
var o=pr?{}:{premultiplyAlpha:"none",colorSpaceConversion:"none"};if(n){o.resizeWidth=n;o.resizeHeight=n;o.resizeQuality="high";}
try{W.createImageBitmap(new Blob([bajty()],{type:"image/webp"}),o).then(function(b){if(b&&b.width)dal(b);else zapas();},function(){zapas();});}catch(e){zapas();}
};
B5.zakryt=function(b){if(b&&b.close)b.close();};
B5.mozhno=function(S){var m=S.skryt?(S.pod&&B5.podVhodom()?5:3):S.reduced?12:STAT.zakryto?24:S.pod?5:S.viden?2.5:10;return S.dR> .05?Math.max(m,Math.min(110,S.dR*350)):m;};
/* та же мера плотности, но по шагу за кадр: перед входом в зрачок длинный кадр виден как остановка */
B5.plotnostShag=function(gl,g,ris){
var w=512,h=Math.max(64,Math.round(512*g.vh/g.vw)),px=new Uint8Array(4),t=gl.createTexture(),f=gl.createFramebuffer(),c={w:w,h:h,f:f},n=0,a=0,me={ms:0,s:w*h};
gl.activeTexture(gl.TEXTURE12);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
function mer(k){var t0=performance.now(),i;for(i=0;i<k;i++)ris(c);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return performance.now()-t0;}
me.shag=function(){if(n===0)mer(1);else if(n===1)a=mer(1);else me.ms=Math.max(me.ms,.01,(mer(3)-a)/2);if(++n<3)return false;n=0;return true;};
me.vse=function(){gl.deleteFramebuffer(f);gl.deleteTexture(t);};return me;
};
B5.plotnost=function(S,gl,kar,g,ris,tyaz){
var dpr=Math.min(2.5,W.devicePixelRatio||1),S0=g.vw*g.vh,kmax=Math.min(dpr,Math.sqrt((g.phone?1.5:3.5)*1e6/S0)),k=kmax,me={k:kmax,ms:0};
if(kar.slab)k=Math.min(k,Math.sqrt(.83e6/S0));
if(ris&& !kar.proc)try{
var w=512,h=Math.max(64,Math.round(512*g.vh/g.vw)),t=gl.createTexture(),f=gl.createFramebuffer(),px=new Uint8Array(4),i,t0,a,b;gl.activeTexture(gl.TEXTURE12);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);
gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);var c={w:w,h:h,f:f},mer=function(n){t0=performance.now();for(i=0;i<n;i++)ris(c);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return performance.now()-t0;};
mer(1);a=mer(1);b=mer(5);me.ms=Math.max(.01,(b-a)/4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f);gl.deleteTexture(t);
k=Math.min(k,Math.sqrt(8.5/(me.ms*(tyaz||1.5)/(w*h))/S0));
}catch(e){}
me.k=Math.max(Math.min(.62,kmax),k);STAT.mera={k:+me.k.toFixed(3),kmax:+kmax.toFixed(3),ms:+me.ms.toFixed(2),karta:kar.imya,slab:kar.slab};return me;
};
B5.storozh=function(S,pl,mig,primenit){
var last=0,sum=0,n=0,plo=0,base=1e3,snizh=0,zhd=false;
return function(){
var now=performance.now(),w=last?now-last:0;last=now;if(w<3||w>400||STAT.manual||STAT.rs||STAT.qLock||S.pod|| !S.viden)return;
sum+=w;if(++n<45){if(zhd&&mig()){zhd=false;pl.k=Math.max(.5,pl.k* .82);snizh++;primenit();}return;}
w=sum/n;n=sum=0;base=Math.min(base,w);STAT.fps=Math.round(1000/w);if(w>Math.max(20.5,Math.min(base,17)*1.28))plo++;else plo=0;if(plo>=3&&snizh<3){plo=0;zhd=true;}
};
};
B5.kasanie=function(S,cb){
var NE="a,button,input,textarea,select,label,summary,[role=button],[role=dialog],[contenteditable],#b5Ui,#dock,#topbar,#windowLayer>*",d=null;
function zan(t){return!!(t&&t.closest&&t.closest(NE));}
function net(){d=null;}
function mozhno(){return!S.dead&& !S.reduced&& !S.pod&& !B5.stoit();}
S.on(W,"pointerdown",function(e){d=e.isPrimary===false||e.button>0||zan(e.target)|| !mozhno()?null:{x:e.clientX,y:e.clientY};},{passive:true});
S.on(W,"pointermove",function(e){if(d&&e.isPrimary!==false&&Math.abs(e.clientX-d.x)+Math.abs(e.clientY-d.y)>14)d=null;},{passive:true});
S.on(W,"pointerup",function(){var b=d;d=null;if(b&&mozhno())cb();},{passive:true});
S.on(W,"pointercancel",net,{passive:true});S.on(W,"blur",net);S.on(W,"scroll",net,{passive:true,capture:true});
S.on(W,"keydown",function(e){
if(e.key!=="Enter"&&e.key!==" "||e.repeat||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||zan(e.target)|| !mozhno())return;
e.preventDefault();cb();
});
};
B5.slova=function(S){var T={"ru":["Коснитесь:<br>падение внутрь.","Коснитесь — падение внутрь. <br>Взмах от знака — назад."],"en":["Tap to<br>fall inside.","Tap to fall inside. <br>Swipe away from the mark to go back."],"et":["Puudutage:<br>langete sisse.","Puudutage — langete sisse. <br>Viibe märgist eemale — tagasi."],"fi":["Kosketus:<br>putous sisään.","Kosketus — putous sisään. <br>Pyyhkäisy pois merkistä — takaisin."],"ka":["შეეხეთ:<br>ვარდნა შიგნით.","შეეხეთ — ვარდნა შიგნით. <br>გადაუსვით ნიშნიდან — უკან."]},l=document.documentElement.lang;return(T[l==="ee"?"et":l]||T.en)[S.g.phone?0:1];};
var bar=ui.querySelector(".b5-bar"),nameEl=ui.querySelector(".b5-name"),ideaEl=ui.querySelector(".b5-idea"),note=ui.querySelector(".b5-note");
var noteT=0;
function paintUi(n){
var bs=bar.querySelectorAll("button[data-v]");
for(var i=0;i<bs.length;i++){var on= +bs[i].getAttribute("data-v")===n;bs[i].classList.toggle("is-on",on);bs[i].setAttribute("aria-pressed",on?"true":"false");}
var v=VARS[n];
nameEl.textContent=v?v.name:"Сейчас";
ideaEl.textContent=v?v.idea:"Страница как есть — ничего не добавлено.";
note.classList.add("is-on");clearTimeout(noteT);
noteT=setTimeout(function(){note.classList.remove("is-on");},6500);
}
B5.zanovo=function(){
var c=stage.querySelector("canvas:not([style*='display: none'])"),m=null;
if(c){m=D.createElement("canvas");m.className="b5-cv";m.width=c.width;m.height=c.height;try{m.getContext("2d").drawImage(c,0,0);}catch(e){m=null;}}
go(STAT.cur);if(!m)return;stage.insertBefore(m,stage.firstChild);if(CUR){CUR.bind("viden",function(){setTimeout(function(){m.remove();},1400);});CUR.onStop(function(){m.remove();});}
};
function stopCur(){
if(CUR){CUR.stop();CUR=null;}
if(raf){cancelAnimationFrame(raf);raf=0;}STAT.raf=0;
stage.textContent="";fore.textContent="";
H.removeAttribute("data-b5");
}
function go(n){
n= +n||0;
stopCur();STAT.live=0;
STAT.cur=n;paintUi(n);
var v=VARS[n];if(!v)return;
H.setAttribute("data-b5",String(n));
var S=CUR=new Scope();ema= .016;
whenLit(S,function(){if(S.dead)return;try{v.start(S);}catch(e){if(W.console)console.error(e);}STAT.live=n;wake();});
}
function whenLit(S,cb){
function lit(){return hero.classList.contains("is-lamp")||hero.classList.contains("is-lamp-done");}
if(lit()||B5.podVhodom()){cb();return;}
var done=false,mo=null;
function fire(){if(done)return;done=true;if(mo)mo.disconnect();cb();}
function check(){
if(H.classList.contains("ovt-on"))return;
if(lit())fire();else if(hero.classList.contains("is-revealed"))S.timeout(fire,1500);
}
if(W.MutationObserver){mo=new MutationObserver(check);mo.observe(hero,{attributes:true,attributeFilter:["class"]});mo.observe(H,{attributes:true,attributeFilter:["class"]});S.onStop(function(){mo.disconnect();});}
S.timeout(fire,14000);
check();
}
var many=bar.querySelectorAll("button[data-v]").length>6,mqS=W.matchMedia?W.matchMedia("(max-width: 699px)"):{matches:false},next=null;
function mini(on){if(!many)return;bar.classList.toggle("is-mini",on);var a=bar.querySelector("button.is-on");if(a){if(mqS.matches)a.setAttribute("aria-expanded",on?"false":"true");else a.removeAttribute("aria-expanded");}}
if(many){
next=D.createElement("button");next.type="button";next.className="b5-next";next.setAttribute("aria-label","Следующий вариант");
next.innerHTML='<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3.5 6l4.5 4.5L12.5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
bar.appendChild(next);bar.classList.add("is-mini");
D.addEventListener("pointerdown",function(e){if(!bar.contains(e.target))mini(true);},true);
D.addEventListener("keydown",function(e){if(e.key==="Escape")mini(true);});
}
bar.addEventListener("click",function(e){
var b=e.target.closest?e.target.closest("button"):null;if(!b)return;
if(b===next){var l=[].slice.call(bar.querySelectorAll("button[data-v]")),k=l.findIndex(function(q){return q.classList.contains("is-on");});go(l[(k+1)%l.length].getAttribute("data-v"));mini(true);return;}
if(many&&mqS.matches&&b.classList.contains("is-on")){mini(!bar.classList.contains("is-mini"));return;}
bar.querySelectorAll("[aria-expanded]").forEach(function(q){q.removeAttribute("aria-expanded");});
go(b.getAttribute("data-v"));mini(true);
});
D.addEventListener("visibilitychange",wake);
if(W.MutationObserver)new MutationObserver(wake).observe(H,{attributes:true,attributeFilter:["class","data-anim"]});
if(mqRM.addEventListener)mqRM.addEventListener("change",function(){go(STAT.cur);});
STAT.tick=function(dt,n){var S=CUR;if(!S)return 0;for(var j=0;j<(n||1);j++){S.t+=dt;S.n++;STAT.frames++;for(var i=0;i<S.fr.length;i++){try{S.fr[i](S.t,dt);}catch(e){S.osh=(S.osh||0)+1;if(W.console&&S.osh<4)console.error(e);if(S.osh>30){S.fr.splice(i--,1);S.emit("slom");}}}}return S.t;};
STAT.go=go;STAT.vars=VARS;STAT.time=function(){return CUR?CUR.t:0;};STAT.q=function(){return CUR?CUR.q:0;};
STAT.lockQ=function(q){STAT.qLock=q;if(CUR){CUR.q=q;CUR.emit("q");}};
B5.boot=function(){go(1);};
})();
(function(){
"use strict";
var W=window,D=document,B5=W.B5,clamp=B5.clamp;
var VS="attribute vec2 aP;void main(){gl_Position=vec4(aP,0.,1.);}";
var HEAD=[
"uniform vec2 uR;",
"uniform vec2 uV;",
"uniform float uT;",
"uniform vec4 uL;",
"uniform vec4 uP;",
"uniform sampler2D uM;",
"float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
"vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*37.+17.17));}",
"float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}",
"float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return s;}",
"vec2 px(){return vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y)*(uV.x/uR.x);}",
"vec4 fin(vec3 c,vec2 p){float m=texture2D(uM,p/uV).r;float k=smoothstep(.12,.95,m);c=mix(c,min(c,CAP),k);c*=1.-.12*k;c+=(h21(gl_FragCoord.xy+fract(uT*.37)*61.)-.5)/200.;return vec4(clamp(c,0.,1.),1.);}"
].join("\n")+"\n";
B5.shaderBg=function(S,o){
var STAT=W.__b5,g=S.geo(function(ng){g=ng;layout();}),P=S.pointer();
var c=S.el("canvas","b5-cv b5-bg"),gl=null,lost=false,pr=null,u={},mtex=null,rs=1,acc=1,drawn=false;
var mk=D.createElement("canvas"),mx=mk.getContext("2d"),st={px:g.lamp.cx,py:g.lamp.cy,ps:0,pd:0,t:0};
c.style.opacity="0";c.style.transition=S.reduced?"none":"opacity 1.6s cubic-bezier(.2,.8,.2,1)";
function mask(){
var w=Math.max(8,Math.round(g.vw/4)),h=Math.max(8,Math.round(g.vh/4)),kx=w/g.vw,ky=h/g.vh;
mk.width=w;mk.height=h;mx.setTransform(1,0,0,1,0,0);mx.fillStyle="#000";mx.fillRect(0,0,w,h);
var zs=g.zones.concat((o.zones?o.zones(g):[g.dock]).filter(Boolean));
mx.globalCompositeOperation="lighter";
for(var layer=0;layer<7;layer++){
var pad=4+layer*7;mx.fillStyle="rgba(255,255,255,"+(1/7+ .004)+")";
zs.forEach(function(r){var x=(r.x-pad)*kx,y=(r.y-pad)*ky,ww=(r.w+pad*2)*kx,hh=(r.h+pad*2)*ky;mx.beginPath();if(mx.roundRect)mx.roundRect(x,y,ww,hh,Math.min(ww,hh,(14+pad)*kx*2)* .5);else mx.rect(x,y,ww,hh);mx.fill();});
}
mx.globalCompositeOperation="source-over";
}
function still(){
c.style.display="none";
var cv=S.canvas(.7),x=cv.el.getContext("2d");
function paint(){cv.size();x.setTransform(cv.k,0,0,cv.k,0,0);x.clearRect(0,0,g.vw,g.vh);try{o.still(x,g);}catch(e){if(W.console)console.warn("b5 still:",e.message);}}
layout=paint;paint();
cv.el.style.opacity="0";cv.el.style.transition="opacity 1.2s";requestAnimationFrame(function(){cv.el.style.opacity="1";});
}
var layout=function(){};
if(!(STAT.noGL)){
var opts={alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false};
try{gl=c.getContext("webgl2",opts)||c.getContext("webgl",opts)||c.getContext("experimental-webgl",opts);}catch(e){gl=null;}
}
if(gl)try{
var hp=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT),prec=hp&&hp.precision>0?"highp":"mediump";
if(prec!=="highp"&&o.needHigh)throw new Error("нет highp во фрагментном шейдере");
var sh=function(t,src){var s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s)||"shader");return s;};
pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));
gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,"precision "+prec+" float;\n#define CAP "+(o.cap||"vec3(.15,.105,.07)")+"\n"+HEAD+o.frag));
gl.bindAttribLocation(pr,0,"aP");gl.linkProgram(pr);
if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr)||"link");
["uR","uV","uT","uL","uP","uM"].concat(o.uniforms||[]).forEach(function(n){u[n]=gl.getUniformLocation(pr,n);});
var buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
mtex=gl.createTexture();gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
}catch(e2){if(W.console)console.warn("b5 bg:",e2.message);try{var le=gl.getExtension("WEBGL_lose_context");if(le)le.loseContext();}catch(er){}gl=null;}
if(!gl){still();return{gl:false};}
STAT.gl++;
S.onStop(function(){STAT.gl--;STAT.meter=null;try{var e=gl&&gl.getExtension("WEBGL_lose_context");if(e)e.loseContext();}catch(er){}gl=null;});
S.on(c,"webglcontextlost",function(e){e.preventDefault();lost=true;c.style.opacity="0";});
layout=function(){
if(!gl||lost)return;
var bud=(g.phone?(o.budgetPhone||o.budget* .5):o.budget)*1e6,dpr=Math.min(2,W.devicePixelRatio||1);
var k=Math.min(dpr,Math.sqrt(bud*S.q*rs/(g.vw*g.vh)));
if(STAT.rs)k=STAT.rs;
k=Math.max(STAT.rs? .1:.25,k);
c.width=Math.max(2,Math.round(g.vw*k));c.height=Math.max(2,Math.round(g.vh*k));
mask();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,mtex);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mk);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
if(S.reduced||drawn)draw(st.t);
};
function draw(t){
if(!gl||lost)return;
st.t=t;
gl.viewport(0,0,c.width,c.height);gl.useProgram(pr);
gl.uniform2f(u.uR,c.width,c.height);gl.uniform2f(u.uV,g.vw,g.vh);gl.uniform1f(u.uT,t);
gl.uniform4f(u.uL,g.lamp.cx,g.lamp.cy,g.lamp.s,g.phone?1:0);gl.uniform4f(u.uP,st.px,st.py,st.ps,st.pd);gl.uniform1i(u.uM,0);
if(o.set)o.set(gl,u,t,g,st);
gl.drawArrays(gl.TRIANGLES,0,3);
if(!drawn){drawn=true;c.style.opacity="1";}
}
STAT.meter=function(n){var t0=performance.now();for(var i=0;i<(n||1);i++){draw(st.t+ .033);gl.finish();}var px4=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px4);return{ms:(performance.now()-t0)/(n||1),w:c.width,h:c.height};};
S.bind("q",function(){layout();});
layout();
if(S.reduced){draw(o.stillT||24);return{gl:true};}
var T0=o.t0||0;
var wLast=0,wEma=0,wN=0,wAdj=0,wLong=0;
S.frame(function(t,dt){
var now=performance.now(),w=wLast?now-wLast:0;wLast=now;
if(w>4&& !STAT.manual&& !STAT.rs&& !STAT.qLock){
if(w>=900&& !wLong)wLong=1;
else{
wLong=w>=900?wLong+1:0;
wEma=wN?wEma* .7+w* .3:w;wN++;
if(wN>=(wEma>250?2:4)&&wEma>45&&now-wAdj>700&&rs> .05){rs=Math.max(.05,rs*clamp(33/wEma,.3,.85));wAdj=now;wN=0;layout();}
else if(wN>=60&&wEma<19&&now-wAdj>6000&&rs<1){rs=Math.min(1,rs*1.2);wAdj=now;wN=0;layout();}
}
}
var on=P.has&&(P.touch?(P.down||t-P.at<1.4):true)?1:0,f=1-Math.exp(-dt*5);
if(on){st.px+=(P.x-st.px)*f;st.py+=(P.y-st.py)*f;}
st.ps+=(on-st.ps)*(1-Math.exp(-dt*(on?3:1.2)));st.pd+=((P.down?1:0)-st.pd)*f;
acc+=dt;if(acc<1/(o.fps||30)- .006&& !STAT.manual)return;acc=0;
if(STAT.nodraw){st.t=T0+t;if(o.step)o.step(dt,g,st);return;}
if(o.step)o.step(dt,g,st);
draw(T0+t);
});
return{gl:true,canvas:c};
};
})();
(function(){
"use strict";
var B5=window.B5,W=window,D=document,clamp=B5.clamp;
var SLOI={"meta":{"rp0":2.02,"rdef":5.7,"far":17.6,"mid":12.4,"otr":7,"vek":17.6,"wh":1,"wo":1.2,"wl":1,"e0":-5,"ev":1.5,"lid":1,"mb0":5.9,"mb1":6.12,"svet":[0.38,0.5,0.11],"e0u":1,"e0n":4.035,"hx":1.644,"hy":0.732,"still":{"ppm":90.667,"cx":807.61,"cy":356.78}},"vu":"@g-7af6932a55.webp","vn":"@g-51b7652f37.webp","far":"@g-1fef2d4494.webp","otr":"UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoIAAgAAUAmJaQAA3AA/v02aAA=","vt":"UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoIAAgAAUAmJaQAA3AA/v02aAA=","ma":"@g-1f39c58d59.webp","mb":"@g-23fd554463.webp","still":""};
var M=SLOI.meta;
var RPR=2.1;
var VERT="#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}";
function f3(x){return(+x).toFixed(3);}
var NX=48,NY=30,VERTE=[
"#version 300 es","precision highp float;",
"uniform vec2 uR,uV,uC,uCs;uniform vec4 uK,uH,uB,uA,uP,uLv,uLr,uLt,uSz,uS,uTn,uM2,uCn,uCl;uniform vec2 uKm;out vec4 vE,vL;out float vZ;",
"void main(){int q=gl_VertexID/6,k=gl_VertexID%6;vec2 c=vec2(float(q%"+NX+"+((k==1||k==2||k==4)?1:0))/"+NX+".,float(q/"+NX+"+((k==2||k==4||k==5)?1:0))/"+NY+".);",
" gl_Position=vec4(c*2.-1.,0.,1.);vec2 sp=vec2(c.x,1.-c.y)*uV,m=(sp-uC)/uK.x;m.y=uKm.x-m.y;",
" vec2 dh=m-uH.xy;float hr=uH.z*exp(-dot(dh,dh)*uA.x);",
" vec2 ds=m-uS.xy,dw=ds-vec2(-.8,.8)*uS.z,dq=ds-vec2(.8,-.8)*uS.z;float kz=1./(uS.z*uS.z*11.);",
" vE=vec4(uK.z*(1.+uS.w*(exp(-dot(dw,dw)*kz)*vec3(1.,.93,.82)+exp(-dot(dq,dq)*kz)*vec3(1.25,.5,.12))),hr);",
" vec2 db=m-uB.zw;float bg=uH.w*exp(-dot(db,db)*.17);",
" vec2 dk=(sp-uLv.xy)*uLv.z,dz=(sp-uSz.xy)*uSz.z;float kw=dot(dk,vec2(-uLr.y,uLr.x)),ku=dot(dk,uLr.xy)+uLr.z*kw*kw,kt=smoothstep(-.22,1.,ku),pv=1.-kt,fv=mix(1.,uLv.w,kt)*(1.-uLt.w*smoothstep(.7,2.5,ku));fv*=fv*fv*(1.-uSz.w*exp(-dot(dz,dz)));",
" vec3 lg=uB.x*"+f3(M.wl)+"*(1.+bg*dot(db,vec2(.26,.16)))*(1.+hr*mix(uP.y,1.,pv*pv)*uA.w*vec3(1.2,1.05,.86))*exp(log(fv)*vec3(uTn.x,1.,uTn.y))*mix(vec3(1.),vec3(1.11,.947,.975),uTn.w);",
" vec2 dv=(sp-mix(uV*.5,uC,.35))/max(uV.x,uV.y);float vd=dot(dv,dv);vec2 cn=(sp-uCn.xy)*vec2(abs(uCn.z),uCn.w),cl=(sp-uCl.xy)*vec2(abs(uCl.z),uCl.w);lg*=(1.-uCs.x*.54*exp(-.11*dot(cn,cn)))*(1.-uCs.y*.40*exp(-.11*dot(cl,cl)));vL=vec4(lg,1./(1.+vd*vd*uP.z+vd*uP.w)*(1.-(uCn.z>0.?.70*(1.-uCs.x):0.)*exp(-dot(cn,cn)))*(1.-(uCl.z>0.?.34*(1.-uCs.y):0.)*exp(-dot(cl,cl))));vZ=1.-uM2.z*exp(-dot(dz,dz)*2.6);}"
].join("\n");
var FRAG=[
"#version 300 es","precision highp float;",
"uniform sampler2D uMa,uMb,uFar,uOtr,uVu,uVn,uSn,uVu0,uVn0,uFar0,uMb0,uMa0,uMbs,uMas,uVt;uniform vec4 uVe;uniform float uZe;uniform vec4 uSk,uKn;uniform vec3 uTe;uniform vec4 uHc;in vec4 vE,vL;in float vZ;",
"uniform vec2 uKm;uniform float uL2;uniform vec4 uM2,uLr,uLt,uTn;uniform vec2 uR,uV,uC;uniform vec4 uK,uG,uL,uH,uB,uA,uP,uLc,uLg,uLv,uLs,uS,uSz,uF,uM,uPb;",
"out vec4 o;",
"const float RP0="+f3(M.rp0)+",RDEF="+f3(M.rdef)+",FW="+f3(M.far)+",MW="+f3(M.mid)+",OW="+f3(M.otr)+",VW="+f3(M.vek)+",WH="+f3(M.wh)+",WO="+f3(M.wo)+",WL="+f3(M.wl)+",HX="+f3(M.hx)+",HY="+f3(M.hy)+",E0U="+f3(M.e0u)+",E0N="+f3(M.e0n)+",MB0="+f3(M.mb0)+",MB1="+f3(M.mb1)+";",
"float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}",
"float blk(float x,float c,float w){x=(x-c)/w;return exp(-x*x*(1.+.6*x*x));}",
"vec4 T(sampler2D s,sampler2D s0,sampler2D sm,vec2 u,float l){if(l<=0.)return textureLod(s0,u,0.);if(l<.6)return textureLod(s,u,l);if(l>=2.)return textureLod(sm,u,l-2.);vec2 d=vec2(.5*exp2(l)/float(textureSize(s,0).x),0.),e=vec2(d.x,-d.x);return .25*(textureLod(s,u+d.xx,l)+textureLod(s,u-d.xx,l)+textureLod(s,u+e,l)+textureLod(s,u-e,l));}",
"vec4 T2(sampler2D s,sampler2D s0,vec2 u,float l){if(uKn.w>.5)l=l<2.?l*.5:l-1.;float n=floor(l+.5);return abs(l-n)<.004?textureLod(s0,u,n):textureLod(s,u,l);}",
"float nz1(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(i.x+i.y*57.,i.x+1.+i.y*57.,i.x+(i.y+1.)*57.,i.x+1.+(i.y+1.)*57.)*.7391)*4375.85453);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}",
"float obl(vec2 p){float a=0.,k=.5;for(int i=0;i<4;i++){a+=k*nz1(p);p=mat2(1.62,1.22,-1.22,1.62)*p+vec2(17.3,9.1);k*=.5;}return a;}",
"const vec3 O0=vec3(1.1066,0.4692,2.5289),OU=vec3(0.9180,-0.0352,-0.3951),OV=vec3(0.0485,0.9985,0.0237),ON=vec3(0.3937,-0.0409,0.9183);const vec2 OC=vec2(1.58,.67);",
"vec3 okno(vec2 q){",
" vec2 w=q+.012*(vec2(nz1(q*1.7+3.),nz1(q*1.6+41.))-.5);",
" vec3 n=vec3(w/7.8,sqrt(max(1.-dot(w,w)/60.84,.01))),r=2.*n.z*n-vec3(0.,0.,1.);float rn=1./max(dot(r,ON),.05);",
" vec3 h=r*(dot(O0,ON)*rn)-O0,g=h+r*(.20*rn);vec2 a=vec2(dot(h,OU),dot(h,OV)),b=vec2(dot(g,OU),dot(g,OV));",
" float e=uVe.y;vec2 d=abs(a)-vec2(.39,.587);float ot=smoothstep(e+.008,-e-.008,max(d.x,d.y)),dp=length(max(d,0.));",
" d=abs(b)-vec2(.366,.562);float mr=max(d.x,d.y),ra=smoothstep(e,-e,mr);d=abs(b+vec2(0.,.010))-vec2(.318,.502);float ms=max(d.x,d.y);d+=.02;float st=smoothstep(e,-e,length(max(d,0.))+min(max(d.x,d.y),0.)-.02);",
" vec3 nb=vec3(0.);if(st>0.){vec2 k=b/3.,u=k*7.5+vec2(31.4,8.2)-uVe.x*vec2(.036,.010);float f=obl(u)*.8+obl(u*2.3+vec2(9.+uVe.x*.01,4.))*.2,c=smoothstep(.30,.62,f);k-=vec2(.040,.070);float r2=dot(k,k),l=exp(-r2/.015),l2=exp(-r2/.0016);",
" nb=(mix(vec3(.0085,.0135,.0270)*(1.+1.0*l),vec3(.016,.022,.037)+vec3(.118,.137,.170)*l,c)+vec3(.21,.222,.24)*l2*(.25+.50*c))*uVe.z;}",
" float ug=.5+.5*clamp(-2.05*b.x-1.02*b.y,-1.,1.);vec3 c0=mix(vec3(.0060,.0060,.0068)*(.5+.9*ug)*(1.+1.2*smoothstep(.006,0.,abs(ms-.024))),nb,st);",
" c0=mix(vec3(.036,.043,.057)*(.45+.95*ug)*(.42+.58*exp(-14.*max(mr,0.))),c0,ra);c0=mix(vec3(.0085,.0105,.0145)*exp(-3.2*dp)+vec3(.0034,.0022,.0014),c0,ot);return c0*uA.z;}",
"float resn(vec2 q){float y=q.y-.95,x=(q.x-1.1-.10*y-.10*y*abs(y))/.17+1.06*y*(q.x-1.1),T=1.;for(int j=-1;j<2;j++){float i=floor(x)+float(j);vec3 h=fract(sin(vec3(i*12.9898+1.7,i*78.233+.6,i*37.719+2.1))*vec3(437.585,246.346,935.82));float t=q.y-.74-.50*h.x,z=abs(x-i-.5-(h.y-.5)*.6-(h.z-.5)*.9*t)*.17,s=.034*sqrt(clamp(t/.6,0.,1.));T*=1.-(1.-smoothstep(s*.2,s+.026,z))*smoothstep(0.,.18,t)*(.5+.5*h.z);}return 1.-.85*(1.-T);}",
"void main(){",
" vec2 sp=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y)*(uV/uR);",
" vec2 m=(sp-uC)/uK.x;m.y=uKm.x-m.y;",
" float yu=uL.x-uL.z*m.x*m.x,yl=uL.y+uL.w*m.x*m.x,du=m.y-yu,dn=yl-m.y;",
" vec2 dl=sp-uLc.xy;dl*=vec2(dl.x<0.?uLg.x:uLg.y,dl.y<0.?uLg.z:uLg.w);float tl=dot(dl,dl),pl=1./(1.+tl*tl),fl=uLc.z+(1.-uLc.z)*pl;",
" vec2 pd=(sp-uPb.xy)*uPb.zw;float pq=dot(pd,pd),pb=0.;if(pq<8.&&uM.z>0.)pb=exp(-pq)*uM.z;",
" float ld=uF.x+uLs.w*smoothstep(uLs.z-.085*uV.y,uLs.z,sp.y);vec4 vu=vec4(0.),vn=vec4(0.);float ax=abs(m.x),mk=m.x;ld+=uKm.y*smoothstep(7.4,9.6,ax);dn=min(dn,17.6-dn);if(ax>7.2)mk=sign(m.x)*(7.2+1.5*(1.-exp(-(ax-7.2)/1.5)));",
" if(du*uF.y>-uKn.z){vu=T2(uVu,uVu0,vec2(mk/VW+.5,.5-(du<0.?du*uF.y:min(du,4.5)+max(du-4.5,0.)*.7)/VW-E0U/VW),ld);if(du<0.)vu.a*=uF.z*vZ;}",
" float ln=ld+uKn.x,l0=uKn.x+uF.x+.4,bm=uKn.y*(ln<l0?exp2(ln-l0):1.);",
" if(dn>-.52-1.6*bm&&vu.a<.997){vec2 un=vec2(mk/VW+.5,.5-(E0N-dn)/VW);vn=T2(uVn,uVn0,un,max(ln,0.));if(ln>l0&&vn.a<.9995)vn.a=T2(uVn,uVn0,un,max(l0,0.)).a;}",
" vec3 lin=vec3(0.);",
" if(vu.a<.997&&vn.a<.997){",
" vec2 e=m-uG.xy;float r=length(e),rp=uG.z;",
" float rs=r<rp?r*(RP0/rp):(r<RDEF?RP0+(r-rp)*((RDEF-RP0)/(RDEF-rp)):r);",
" if(rs>RP0-.05){vec2 es=e*(rs/max(r,1e-4));es.y=-es.y;vec3 cm=vec3(0.);",
" if(rs<MB1){cm=T(uMb,uMb0,uMbs,es/MW+.5,uF.w).rgb;cm*=cm;if(uK.w>.004){vec3 ca=T(uMa,uMa0,uMas,es/MW+.5,uF.w).rgb;cm=mix(cm,ca*ca,uK.w);}}",
" if(rs>MB0){vec3 cf=textureLod(uFar0,es/FW+.5,0.).rgb;cm=mix(cf*cf,cm,1.-smoothstep(MB0,MB1,rs));}",
" float sh=1.;if(du>-2.8||dn>-1.5)sh=mix(.2,1.,.45*smoothstep(-.1,.9,-du)+.55*smoothstep(-.1,2.8,-du))*mix(.5,1.,smoothstep(-.2,1.5,-dn));",
" lin=cm*vE.rgb*(WH*sh*smoothstep(RP0-.05,RP0+.03,rs)*(1.+uA.y*vE.w*mix(uLc.w,1.,pl)));",
" float Lm=max(lin.r,max(lin.g,lin.b)),pe=min(1.,pl+pb),lx=.04*log(max(fl,pb));lin*=mix(uLs.x/(1.+uLs.y*Lm),1.,pe)*vec3(1.+lx+.5*lx*lx,1.,1.-lx+.5*lx*lx);}",
" vec2 q=m-uG.xy*.48-vec2(uM.w,0.);vec3 ot=vec3(0.);if(max(abs(q.x),abs(q.y))<OW*.5&&uA.z>.001){vec2 uo=vec2(q.x,-q.y)/OW+.5;ot=textureLod(uOtr,uo,uL2).rgb;ot=ot*ot*WO*uA.z;float dw=length(q-OC);if(dw<1.95)ot=mix(okno(q)*resn(q),ot,smoothstep(1.25,1.95,dw));vec2 q4=-(q+OC*.52)*1.42;if(r<rp&&max(abs(q4.x),abs(q4.y))<1.)ot+=okno(q4+OC)*vec3(.040,.035,.028)*smoothstep(1.,.75,max(abs(q4.x),abs(q4.y)))*smoothstep(rp,rp-.25,r);}",
" vec2 qh=abs(q-OC)-vec2(.50,.78);if(max(qh.x,qh.y)<1.9){float dh2=length(max(qh,0.));ot+=vec3(.42,.58,1.)*uA.z*(.0035*exp(-dh2*9.)+.0020*exp(-dh2*2.6));}",
" vec2 qr=m-uG.xy*.48-uH.xy*.17;float d=dot(qr,qr);if(uH.z>.001&&d<1.6)ot+=uH.z*(5.*exp(-d*130.)+.16*exp(-d*6.))*(1.-smoothstep(4.9,5.9,r))*vec3(1.,.90,.76)*uA.z*uK.z*mix(.05,1.,pl);",
" lin+=ot;",
" if(dn>-1.&&vn.a<.995&&vu.a<.997){lin*=1.-.55*smoothstep(-.72,-.44,dn);if(abs(dn+.452)<.06+uF.x*.02){float bl=blk(m.x,-.36,.17)+.42*blk(m.x,.21,.07)+.78*blk(m.x,.93,.13)+.5*blk(m.x,1.66,.21)+.55*blk(m.x,-1.62,.10)+.8*blk(m.x,-2.55,.24)+.35*blk(m.x,-3.62,.12)+.4*blk(m.x,2.72,.12),sg=.0036+.0062*bl+uF.x*.006,w=(dn+.452+.010*sin(m.x*2.3+.5)-.004*bl)/sg;lin+=vec3(.93,.97,1.)*uM2.x*(.86*bl+.075*(.6+.4*sin(m.x*3.1)))*exp(-w*w)*max(pl,pb*.7)*exp(-(m.x-1.5)*(m.x-1.5)*.035);}}",
" }",
" if(vu.a+vn.a>.0004){vec3 cu=vu.rgb*vu.rgb,cl=vn.rgb*vn.rgb;if(dn<.72)cl*=mix(vec3(1.),vec3(1.+uTn.z,1.,1.-.6*uTn.z),smoothstep(.72,.10,dn));vec3 pk=1.+uB.y*vec3(.5,-.3,-.4);cu*=pk;cl*=pk;",
" if(uM.x>.004){cu+=vec3(.85,.22,.08)*uM.x*smoothstep(1.5,.1,du)*smoothstep(-.14,.10,du);cl+=vec3(.85,.22,.08)*uM.x*.7*smoothstep(1.6,.2,dn)*smoothstep(-.14,.10,dn);}",
" lin=mix(mix(lin,cl*vL.rgb,vn.a),cu*vL.rgb,vu.a);}",
" lin*=uTe*mix(vL.w,1.,uLr.w*max(vu.a,vn.a));",
" if(sp.y<uLt.x){float yh=dot(lin,vec3(.2126,.7152,.0722)),ch=mix(uLt.y,uLt.z,smoothstep(uHc.z,uHc.w,sp.x));lin*=mix(1.,ch*(1.-exp(-yh/ch))/max(yh,1e-5),smoothstep(uLt.x-1.,uLt.x-4.,sp.y));}",
" vec3 x=max(lin,0.),y=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);float mx=max(x.r,max(x.g,x.b)),ym=(2.51*mx+.03)/(mx*(2.43*mx+.59)+.14);",
" y=min(.5*y+(.5*ym)*x,1.);",
" vec3 y1=sqrt(y),y2=sqrt(y1),y3=sqrt(y2),col=mix(y*12.92,.662002687*y1+.684122060*y2-.323583601*y3-.0225411470*y,step(.0031308,y));",
" if(uSk.x>0.){vec3 cs=textureLod(uSn,uSk.zw+(gl_FragCoord.xy/uR-uSk.zw)*uSk.y,2.).rgb;if(sp.y<uLt.x){float q=dot(cs,vec3(.3,.59,.11)),cq=mix(uHc.x,uHc.y,smoothstep(uHc.z,uHc.w,sp.x));q=cq*(1.-exp(-q/cq))/max(q,1e-4);cs*=mix(vec3(1.),q*mix(vec3(1.18,.9,.62),vec3(1.),q),smoothstep(uLt.x,uLt.x-4.,sp.y));}col=mix(col,cs,uSk.x);}",
" float L=min(dot(col,vec3(.25,.6,.15)),1.),n=h21(floor(gl_FragCoord.xy/uP.x)+uK.y);col+=(n-.5)*(.007+.09*L*(1.-L))*uZe;",
" o=vec4(col,1.);}"
].join("\n");
var MIR0=SLOI.miry||[],MIR=MIR0;
var FRAGW=[
"#version 300 es","precision highp float;",
"uniform sampler2D uA,uB,uZ;uniform vec2 uR,uV,uC,uSg;uniform float uPr;uniform vec2 uHb;uniform vec4 uHc;uniform vec4 uQa,uQb,uX,uTa,uTb,uW,uH,uK,uP,uLc,uLg,uLs,uE;",
"float sbx(vec2 p,float h,float r){vec2 q=abs(p)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}",
"out vec4 o;",
"float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}",
"vec3 Tr(sampler2D s,vec2 u,float l){if(uPr<.5)return textureLod(s,u,l).rgb;l=max(l-.5,0.);vec2 d=vec2(.5*exp2(l)/float(textureSize(s,0).x),0.),e=vec2(d.x,-d.x);return .25*(textureLod(s,u+d.xx,l)+textureLod(s,u-d.xx,l)+textureLod(s,u+e,l)+textureLod(s,u-e,l)).rgb;}",
"vec3 mir(sampler2D s,vec4 T,vec4 Q,float kd,vec2 sp,out float rr){",
" vec2 p=(sp-uC)/T.x-uH.xy*T.w;rr=length(p);",
" if(kd<1.5){float a=.09*sin(uK.y*.018)*T.z;p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;}",
" vec2 uv=p+vec2("+f3(MIR.length?MIR[0].ax:.6)+","+f3(MIR.length?MIR[0].ay:.35)+");",
" vec3 c;if(Q.w<0.)c=texture(s,uv).rgb;else c=Tr(s,uv,Q.w);c*=c;",
" if(Q.x>0.){vec2 q=p/Q.x;float m=mix(max(abs(q.x),abs(q.y)),length(q),Q.y);c+=vec3(1.,.52,.22)*(.0657*Q.z*smoothstep(1.5+1.5*Q.y,1.12-1.1*Q.y,m)*(.66+.34*exp(-dot(q,q)/1.6))*(1.+.1*clamp(q.x,-1.5,1.5))*.95);}",
" vec2 e=smoothstep(vec2(0.),vec2(.015),uv)*smoothstep(vec2(0.),vec2(.015),1.-uv);",
" return c*e.x*e.y*(1.+uP.y*exp(-rr*rr*260.));}",
"float ogni(float x,float k){float n=floor(x),h=h21(vec2(n,k)),d=(x-n-.5-.5*(fract(h*7.13)-.5))*2.9;return step(.60,h)*smoothstep(1.,.25,abs(d))*(.55+.45*fract(h*31.7));}",
"vec3 zv(vec3 c,vec4 T,float kd,vec2 sp){",
" vec2 p=(sp-uC)/T.x;",
" if(kd>2.5&&kd<3.5){",
"  vec2 uv=p-uH.xy*T.w+vec2(.6,.35);vec4 z=texture(uZ,uv);float s=z.r>.5?uv.x:uv.y,ph=z.g*9.,t=uK.y;",
"  float k=floor(z.g*255.+.5),a=ogni(s*190.+ph*7.-t*.36,k),b=ogni(s*190.+ph*13.+t*.31,k+.5);",
"  c+=z.a*z.a*(vec3(1.,.92,.78)*a+vec3(1.,.16,.06)*b)*uE.w;",
"  vec2 uh=(p-uH.xy*uE.y)*.85+vec2(.6,.35);float hz=texture(uZ,uh).b;hz*=hz*smoothstep(.07,.17,length(p))*uX.y;",
"  return c*(1.-.6*hz)+vec3(.06,.043,.028)*hz;}",
" vec2 uf=p-uH.xy*uE.y+vec2(.6,.35),ub=(p-uH.xy*uE.z)*.78+vec2(.31,.57);",
" vec3 f=texture(uZ,uf).rgb;float b=texture(uZ,ub).a;",
" float tw=sin(uK.y*(1.5+3.*h21(floor(uf*150.)+3.))+6.283*h21(floor(uf*150.)));",
" return c+(f*f*(1.+.25*tw)+vec3(.8,.87,1.)*b*b*.55)*uE.w;}",
"void main(){",
" vec2 sp=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y)*(uV/uR);float ra,rb;",
" vec3 lin=vec3(0.);float rk=length(sp-uC)/max(uV.x,uV.y),mk=uTb.y>0.?smoothstep(0.,1.,uX.x*1.3-.3*rk):0.;",
" if(mk<.9995){lin=mir(uA,uTa,uQa,uW.x,sp,ra)*uW.z;if(uE.x>.5&&uE.x<1.5)lin=zv(lin,uTa,uW.x,sp);lin*=uTa.y;}",
" if(mk>.0005){vec3 nb=mir(uB,uTb,uQb,uW.y,sp,rb)*uW.w;if(uE.x>1.5)nb=zv(nb,uTb,uW.y,sp);lin=mix(lin,nb,mk);}",
" vec2 dl=sp-uLc.xy;dl*=vec2(dl.x<0.?uLg.x:uLg.y,dl.y<0.?uLg.z:uLg.w);float tl=dot(dl,dl),pl=1./(1.+tl*tl);pl=mix(pl,exp(-1.3*(sqrt(tl+.09)-.3)),uX.w);float fl=uLc.z+(1.-uLc.z)*pl;",
" vec2 dh=(sp-uH.zw)/uK.z;vec2 qh=(sp-uC)/uSg.x;float hl=uK.w*exp(-dot(dh,dh))*mix(uLc.w,1.,pl)*(1.-.75*exp(-dot(qh,qh)*.35));",
" lin*=1.+uP.x*hl;float Lm=max(lin.r,max(lin.g,lin.b));lin*=mix(uLs.x/(1.+uLs.y*Lm),1.,pl)*exp(log(fl)*vec3(-.03,.03,.1));",
" vec2 qz=(sp-uC)/uSg.x;float sdz=min(sbx(qz-vec2(-.246,-.246),.747,.17),sbx(qz-vec2(.23,.23),.747,.17)),Lz=max(lin.r,max(lin.g,lin.b));lin*=mix(1.,1./(1.+Lz*uSg.y),mix(step(-.05*uPr,sdz),1.,uX.z)*exp(-sdz*max(sdz,0.)));",
" vec2 dv=(sp-mix(uV*.5,uC,.35))/max(uV.x,uV.y);float vd=dot(dv,dv);lin*=1./(1.+vd*vd*uP.z+vd*uP.w);",
" vec3 x=max(lin,0.);vec3 y=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);float mx=max(x.r,max(x.g,x.b)),ym=mx*(2.51*mx+.03)/(mx*(2.43*mx+.59)+.14);",
" y=clamp(.5*y+.5*x/max(mx,1e-5)*ym,0.,1.);",
" vec3 col=mix(y*12.92,1.055*pow(y,vec3(1./2.4))-.055,step(.0031308,y));",
" if(sp.y<uHb.x&&uHb.y>0.){float q=dot(col,vec3(.3,.59,.11)),cq=mix(uHc.x,uHc.y,smoothstep(uHc.z,uHc.w,sp.x));q=cq*(1.-exp(-q/cq))/max(q,1e-4);col*=mix(vec3(1.),q*mix(vec3(1.18,.9,.62),vec3(1.),q),uHb.y*smoothstep(uHb.x,uHb.x-4.,sp.y));}",
" float L=min(dot(col,vec3(.25,.6,.15)),1.),n=h21(gl_FragCoord.xy+uK.x);if(uPr<.5)col+=(n-.5)*(.008+.06*L*(1.-L));",
" o=vec4(col,1.);}"
].join("\n");
var FRAGM=["#version 300 es","precision highp float;uniform sampler2D uT;uniform vec2 uS;out vec4 o;","void main(){vec2 u=gl_FragCoord.xy*uS.x;float d=uS.y*5./3.;vec3 c=vec3(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)c+=texture(uT,u+vec2(float(x),float(y))*d).rgb*((x==0?.625:.1875)*(y==0?.625:.1875));o=vec4(c,1.);}"].join("\n");
var FRAGV=["#version 300 es","precision highp float;uniform sampler2D uT;uniform vec4 uS;out vec4 o;","void main(){vec2 u=gl_FragCoord.xy*uS.x;if(uS.z<.5){o=textureLod(uT,u,uS.y);return;}vec2 d=uS.yw,e=vec2(d.x,-d.y);if(uS.z>1.5)o=.25*(texture(uT,u+d)+texture(uT,u-d)+texture(uT,u+e)+texture(uT,u-e));else o=.5*(texture(uT,u+d)+texture(uT,u-d));}"].join("\n");
var FRAGP=["#version 300 es","precision highp float;uniform sampler2D uT;uniform vec2 uR;uniform vec4 uK;out vec4 o;","float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}",
"void main(){vec3 col=textureLod(uT,gl_FragCoord.xy/uR,0.).rgb;float L=min(dot(col,vec3(.25,.6,.15)),1.);o=vec4(col+(h21(floor(gl_FragCoord.xy/uK.w)+uK.x)-.5)*(uK.y+uK.z*L*(1.-L)),1.);}"].join("\n");
function sstep(a,b,x){x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);}
function mix(a,b,k){return a+(b-a)*k;}
var KEYS=[[0,0],[.55,.085],[.95,.04],[1.55,.4],[1.9,.31],[3.0,1]];
function opening(u){
if(u<=0)return 0;var i;
for(i=1;i<KEYS.length;i++)if(u<KEYS[i][0])return mix(KEYS[i-1][1],KEYS[i][1],sstep(KEYS[i-1][0],KEYS[i][0],u));
return 1;
}
function blinkAt(u){if(u<0||u> .35)return 0;if(u< .09){var a=u/ .09;return a*a*(3-2*a);}if(u< .13)return 1;var b=(u- .13)/ .22;return 1-b*b*(3-2*b);}
function ceny(re){
var st=D.getElementById("b5Stage"),o=null,he=D.getElementById("hero"),y0=(st?st.getBoundingClientRect().top:0)-(he?he.scrollTop:0);[].forEach.call(D.querySelectorAll("#heroSpec .spec-cell *"),function(e){if(e.children.length|| !re.test(e.textContent))return;var r=e.getBoundingClientRect();if(r.width<2)return;if(!o)o=[r.left,r.top,r.right,r.bottom];else o=[Math.min(o[0],r.left),Math.min(o[1],r.top),Math.max(o[2],r.right),Math.max(o[3],r.bottom)];});
return o&&[(o[0]+o[2])/2,(o[1]+o[3])/2-y0,1/(o[2]-o[0]+130),1/(o[3]-o[1]+72)];
}
function geom(g){
var cn=g.vw>=700?ceny(/€/):null,cl=ceny(/700/);
var a=g.hole.s* .5,hcx=g.hole.x+a,hcy=g.hole.y+a,thin=g.vw<g.vh* .8;
var ppm=thin?g.vh/14:Math.min(Math.max(g.vw/12,g.vh/14.5),g.vh/6.2);
var tb=g.topbar,top=tb?tb.y+tb.h:44;
var ecx=hcx,ecy=thin?Math.max(hcy,top+RPR*ppm+12):hcy;
var LK=M.svet,lcx=hcx+(thin?0:.03*g.vw),lcy=hcy- .02*g.vh;
var bl=g.block||{x:g.vw* .1,y:g.vh* .3,w:g.vw* .5,h:g.vh* .25};
var dL=thin? .62*g.vw:Math.max(.12*g.vw,lcx-(bl.x+bl.w)),dD=Math.max(.1*g.vh,(thin?bl.y:(g.spec?g.spec.y:.7*g.vh))-lcy);
var bb=bl.y+bl.h,st0=g.spec?g.spec.y:.7*g.vh,gapB=Math.max(60,st0-bb),pyc=bb+gapB* .46,pdy=(pyc-ecy)/ppm,pxc=ecx-Math.sqrt(Math.max(4,16.8-pdy*pdy))*ppm;
var rx0=g.spec?g.spec.x+g.spec.w+6:.84*g.vw;
var vx= .97*g.vw,vy= .06*g.vh,a1=vx-bl.x-bl.w,b1=bl.y-vy,a2=vx-rx0,b2=(thin?bl.y:st0+ .085*g.vh)-vy,th=thin?1.13:clamp(Math.atan2(a1-a2,Math.max(1,b2-b1)),.45,1.1),lc=Math.cos(th),ls=Math.sin(th),lu=Math.max(.2*Math.min(g.vw,g.vh),thin?a1*lc+b1*ls:Math.min(a1*lc+b1*ls,a2*lc+b2*ls));
return{cn:cn||[0,0,-1,1],cl:cl||[0,0,-1,1],tx:thin?bl.y+bl.h* .42:st0+ .085*g.vh,kz:clamp((bl.y+25-ecy)/ppm,1.1,2.2),thin:thin,ppm:ppm,hcx:hcx,hcy:hcy,ecx:ecx,ecy:ecy,hs:a*2/ppm,sx:(hcx-ecx)/ppm,sy:-(hcy-ecy)/ppm,topmm:ecy/ppm,botmm:(g.vh-ecy)/ppm,
rx:rx0,lt:bl.y-8,lb:thin? .80*g.vh:g.spec?g.spec.y+g.spec.h+4:.88*g.vh,px:pxc,py:pyc,pw:.19*g.vw* .62,ph:Math.max(30,gapB* .30),pk:thin?0:1,vx:vx,vy:vy,lc:lc,ls:ls,lu:lu,hb:tb?top:0,lcx:lcx,lcy:lcy,il:1/(thin? .8*g.vw:dL*LK[0]),ir:1/(thin? .8*g.vw:1.3*g.vw),iu:1/(.9*g.vh),id:1/(dD*LK[1]*(thin? .85:1)),lo:LK[2]};
}
function start(S){
var STAT=W.__b5,g=S.geo(function(ng){g=ng;S.emit("geo");});
var c=S.holst=S.el("canvas","b5-cv"),gl=null,lost=false,GL=S.glaz;
c.style.opacity="0";c.style.transition=S.reduced?"none":"opacity .9s cubic-bezier(.2,.8,.2,1)";
if(!STAT.noGL){try{gl=c.getContext("webgl2",{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:"high-performance"});}catch(e){gl=null;}}
if(!gl){c.style.display="none";still2d(S,g);return;}
var small=(STAT.poter||0)>0||g.phone||Math.max(W.innerWidth,W.innerHeight)<900;
var MIR=MIR0.map(function(m){if(!(g.vw<g.vh* .8)|| !m.t)return m;var o={},k;for(k in m)if(k!=="t"&&k!=="zc"&&k!=="zv"&&k!=="br"&&k!=="lamp")o[k]=m[k];for(k in m.t)o[k]=m.t[k];return o;});
var prog,U={},tex={},tw={},progW=null,UW={},progP=null,UP={},progM=null,UM=null,progV=null,UV=null,pol=null,wtex=[],wim=[],wwait=[],wsz=[],wkr=[],wW=0,ztex=[],zim=[],wbad=[],wtx=[];
function sh(type,src){var s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);return s;}
var par=gl.getExtension("KHR_parallel_shader_compile"),PR={},OZH=["g","v","w","p","m"],sobrano=false,nado=true,gotovo=false,kar=B5.karta(gl);
function pr0(v,fs){var p=gl.createProgram(),f=sh(gl.FRAGMENT_SHADER,fs);gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);return{p:p,f:f};}
function build(){
var v=sh(gl.VERTEX_SHADER,VERT);PR.g=pr0(sh(gl.VERTEX_SHADER,VERTE),FRAG);PR.v=pr0(v,FRAGV);if(MIR.length){PR.w=pr0(v,FRAGW);PR.p=pr0(v,FRAGP);if(STAT.krug)PR.m=pr0(v,FRAGM);}
gl.bindVertexArray(gl.createVertexArray());return true;
}
function god(q){if(gl.getProgramParameter(q.p,gl.LINK_STATUS)){gl.useProgram(q.p);return q.p;}if(W.console)console.warn("b5 15б:",gl.getShaderInfoLog(q.f)||gl.getProgramInfoLog(q.p));return null;}
function sobrat(){
if(!OZH.length)return 1;var n=OZH[0],q=PR[n];if(q&&par&& !gl.getProgramParameter(q.p,par.COMPLETION_STATUS_KHR))return 0;OZH.shift();if(!q)return 0;
var p=god(q);function gde(U,l){l.forEach(function(n){U[n]=gl.getUniformLocation(p,n);});}
if(n==="g"){if(!p)return-1;prog=p;
gde(U,["uMa","uMb","uFar","uOtr","uVu","uVn","uR","uV","uC","uK","uG","uL","uH","uB","uA","uP","uLc","uLg","uLv","uLs","uS","uSz","uF","uM","uPb","uL2","uM2","uLr","uLt","uTn","uSn","uSk","uZe","uKn","uTe","uHc","uVt","uVe","uCn","uCl","uKm","uCs"]);bloki();}
if(!p)return 0;
if(n==="v"){progV=p;UV=gl.getUniformLocation(p,"uS");gl.uniform1i(gl.getUniformLocation(p,"uT"),7);}
if(n==="w"){progW=p;gde(UW,["uA","uB","uR","uV","uC","uTa","uTb","uW","uH","uK","uP","uLc","uLg","uLs","uE","uZ","uSg","uQa","uQb","uX","uPr","uHb","uHc"]);gl.uniform1i(UW.uA,6);gl.uniform1i(UW.uB,7);gl.uniform1i(UW.uZ,8);}
if(n==="p"){progP=p;gde(UP,["uT","uR","uK"]);gl.uniform1i(UP.uT,10);}
if(n==="m"){progM=p;UM=gl.getUniformLocation(p,"uS");gl.uniform1i(gl.getUniformLocation(p,"uT"),7);}
if(prog)gl.useProgram(prog);return OZH.length?0:1;
}
var LAY=[["vu",3,1024,1],["vn",4,1024,1],["mb",1,1024,0],["otr",2,1024,0],["far",5,512,0],["ma",0,1024,0],["vt",24,256,0]],NEED=5;
function blank(unit,rgba){
var t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(rgba));
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
return t;
}
build();
LAY.forEach(function(l){tex[l[0]]=blank(l[1],[0,0,0,0]);});
var snB=blank(9,[0,0,0,255]),snT=null;
var smp0=gl.createSampler();gl.samplerParameteri(smp0,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_NEAREST);gl.samplerParameteri(smp0,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.samplerParameteri(smp0,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.samplerParameteri(smp0,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
tex.mbs=blank(22,[0,0,0,255]);tex.mas=blank(23,[0,0,0,255]);
var VTOR=[["uVu0",16,"vu"],["uVn0",17,"vn"],["uFar0",18,"far"],["uMb0",20,"mb"],["uMa0",21,"ma"],["uMbs",22,"mbs"],["uMas",23,"mas"]];
function vtor(){VTOR.forEach(function(q){gl.activeTexture(gl.TEXTURE0+q[1]);gl.bindTexture(gl.TEXTURE_2D,tex[q[2]]);if(q[1]<22)gl.bindSampler(q[1],smp0);});}
vtor();
function bloki(){gl.uniform1i(U.uMa,0);gl.uniform1i(U.uMb,1);gl.uniform1i(U.uOtr,2);gl.uniform1i(U.uVu,3);gl.uniform1i(U.uVn,4);gl.uniform1i(U.uFar,5);gl.uniform1i(U.uVt,24);gl.uniform1i(U.uSn,9);gl.uniform4f(U.uSk,0,1,0,0);VTOR.forEach(function(q){gl.uniform1i(gl.getUniformLocation(prog,q[0]),q[1]);});}
STAT.gl++;
var tiho=D.createElement("style");tiho.textContent=".wallpaper{animation:none!important}.hn-neb{display:none!important}#heroName,#heroText,#heroSpec,#heroSpec *{text-shadow:0 0 2px rgba(9,5,2,.8),0 1px 5px rgba(9,5,2,.5)}";D.head.appendChild(tiho);
var lampEl=D.querySelector(".hero-lamp");
if(lampEl&& !STAT.nohole15)lampEl.style.setProperty("--nb-hole","transparent");
S.onStop(function(){
STAT.gl--;STAT.meter152=null;STAT.v152=null;STAT.snap152=null;tiho.remove();if(lampEl)lampEl.style.removeProperty("--nb-hole");
try{if(pol){gl.deleteTexture(pol.t);gl.deleteFramebuffer(pol.f);}if(progP)gl.deleteProgram(progP);if(progM)gl.deleteProgram(progM);if(progV)gl.deleteProgram(progV);if(gob)gob.t.forEach(function(t){gl.deleteTexture(t);});gl.deleteTexture(snB);if(snT)gl.deleteTexture(snT);Object.keys(tex).forEach(function(n){gl.deleteTexture(tex[n]);});wtex.concat(ztex).forEach(function(t){if(t)gl.deleteTexture(t);});wim.concat(zim).forEach(function(b){if(b&&b.close)b.close();});if(progW)gl.deleteProgram(progW);gl.deleteProgram(prog);gl.deleteSampler(smp0);var e=gl.getExtension("WEBGL_lose_context");if(e)e.loseContext();}catch(er){}
load.im.forEach(function(b){if(b&&b.close)b.close();});gl=null;
});
S.bind("slom",function(){if(lost)return;lost=true;bezSlov();c.style.display="none";if(lampEl)lampEl.style.removeProperty("--nb-hole");still2d(S,g);});
S.on(c,"webglcontextlost",function(e){e.preventDefault();if(lost)return;lost=true;bezSlov();c.style.display="none";if(lampEl)lampEl.style.removeProperty("--nb-hole");still2d(S,g);if((STAT.poter=(STAT.poter||0)+1)<3){STAT.slab15=1;S.timeout(B5.zanovo,1500);}});
var load={im:[],zv:[],wait:false,n:0,bad:false};
function wneed(k){
if(!progW||k<1||k>MIR.length||!!wtex[k]||wwait[k]||wbad[k]>2)return;
wwait[k]=true;
function dec(b64,put){B5.kartinka(b64,small||STAT.poter||kar.slab?1024:0,false,function(bm){if(!bm){wwait[k]=false;wbad[k]=(wbad[k]||0)+1;return;}if(!gl){B5.zakryt(bm);return;}put(bm);});}
dec(MIR[k-1].c,function(bm){wim[k]=bm;});if(MIR[k-1].zc)dec(MIR[k-1].zc,function(bm){zim[k]=bm;});
}
function polosa(z){
var b=z.b,h=Math.min(b.height-z.y,STAT.zakryto?b.height:256);gl.activeTexture(gl.TEXTURE0+z.u);gl.bindTexture(gl.TEXTURE_2D,z.t);
gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,z.y);
gl.texSubImage2D(gl.TEXTURE_2D,0,0,z.y,b.width,h,gl.RGBA,gl.UNSIGNED_BYTE,b);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0);z.y+=h;if(z.y<b.height)return false;B5.zakryt(b);z.b=null;return true;
}
function wput(b,wrap){
var t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+7);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,Math.floor(Math.log2(Math.max(b.width,b.height)))+1,gl.RGBA8,b.width,b.height);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);return{b:b,t:t,y:0,u:7,w:b.width};
}
function krug8(t,n0){
if(!progM)return;var l,f=gl.createFramebuffer(),P=gl.TEXTURE_2D;gl.useProgram(progM);gl.activeTexture(gl.TEXTURE0+7);gl.bindTexture(P,t);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.texParameteri(P,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_NEAREST);
for(l=2;(n0>>l)>=4;l++){gl.texParameteri(P,gl.TEXTURE_BASE_LEVEL,l-1);gl.texParameteri(P,gl.TEXTURE_MAX_LEVEL,l-1);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,P,t,l);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)break;gl.viewport(0,0,n0>>l,n0>>l);gl.uniform2f(UM,1/(n0>>l),1/(n0>>(l-1)));gl.drawArrays(gl.TRIANGLES,0,3);}
gl.texParameteri(P,gl.TEXTURE_BASE_LEVEL,0);gl.texParameteri(P,gl.TEXTURE_MAX_LEVEL,1000);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f);gl.useProgram(prog);
}
var wz=null;
function wstep(){
if(wz){if(wz.b)polosa(wz);else{gl.activeTexture(gl.TEXTURE0+7);gl.bindTexture(gl.TEXTURE_2D,wz.t);gl.generateMipmap(gl.TEXTURE_2D);if(wz.z)ztex[wz.k]=wz.t;else{wsz[wz.k]=wz.w;wkr[wz.k]=true;wtx[wz.k]=wz.t;}if(wz.z|| !MIR[wz.k-1].zc)wwait[wz.k]=false;wz=null;}return true;}
for(var k=1;k<=MIR.length;k++){
if(wkr[k]){wkr[k]=false;krug8(wtx[k],wsz[k]);wtex[k]=wtx[k];wtx[k]=null;return true;}
if(wim[k]){wz=wput(wim[k],gl.CLAMP_TO_EDGE);wz.k=k;wz.z=false;wim[k]=null;return true;}
if(zim[k]){wz=wput(zim[k],gl.MIRRORED_REPEAT);wz.k=k;wz.z=true;zim[k]=null;return true;}
}
return false;
}
function wok(k){return!!wtex[k]&&(!MIR[k-1].zc|| !!ztex[k]);}
function wfree(keep1,keep2,keep3){for(var k=1;k<=MIR.length;k++)if(k!==keep1&&k!==keep2&&k!==keep3){if(wtex[k]){gl.deleteTexture(wtex[k]);wtex[k]=null;}if(ztex[k]){gl.deleteTexture(ztex[k]);ztex[k]=null;}}}
var mgk=[],gw={},gob=null,P2=gl.TEXTURE_2D,mys={};
function vTeks(t){gl.activeTexture(gl.TEXTURE0+7);gl.bindTexture(P2,t);}
function vCel(f,t,l){gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,P2,t,l);return gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;}
function vKonec(f){gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f);gl.useProgram(prog);}
function novaya(N,L){var t=gl.createTexture();vTeks(t);gl.texStorage2D(P2,L,gl.RGBA8,N,N);gl.texParameteri(P2,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(P2,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(P2,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(P2,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;}
function myagko(n){
var vek=n==="vu"||n==="vn",t=tex[n],n0=tw[n],k,L=Math.floor(Math.log2(n0)),c=t,f,w,h;if(!progV)return;
if(!vek){c=novaya(n0>>1,L-1);gl.deleteTexture(tex[n+"s"]);tex[n+"s"]=c;vtor();}
f=gl.createFramebuffer();gl.useProgram(progV);vTeks(t);
for(k=1;k<L;k++){gl.texParameteri(P2,gl.TEXTURE_BASE_LEVEL,k+1);gl.texParameteri(P2,gl.TEXTURE_MAX_LEVEL,k+1);if(!vCel(f,c,vek?k:k-1))break;w=n0>>k;h= .5*Math.pow(2,k+1)/n0;gl.viewport(0,0,w,w);gl.uniform4f(UV,1/w,h,vek?1:2,vek?h* .55:h);gl.drawArrays(gl.TRIANGLES,0,3);}
gl.texParameteri(P2,gl.TEXTURE_BASE_LEVEL,0);gl.texParameteri(P2,gl.TEXTURE_MAX_LEVEL,1000);vKonec(f);if(vek)mys[n]=1;
}
function dolya(n,mm){var kb=plot.k,l=Math.log2(tw[n]/mm/(G.ppm*kb));return l> .02?Math.min(.5,l):0;}
var PARY=[["vu","vn",M.vek],["mb","ma",M.mid]];
function gotov(){
if(!progV||S.reduced)return false;var f,N,Q,q,w,h;
if(!gob){Q=PARY.shift();if(!Q)return false;w=dolya(Q[0],Q[2]);if(!w||tw[Q[0]]!==tw[Q[1]])return true;gob={q:Q,w:w,i:0,n:0,t:[]};}
Q=gob.q;q=Q[gob.i];N=tw[q];f=gl.createFramebuffer();gl.useProgram(progV);
if(!gob.t[gob.i])gob.t[gob.i]=novaya(N,Math.floor(Math.log2(N))+1);
vTeks(tex[q]);var l=Math.max(1,gob.n-7),ok=true;
if(gob.n<8){ok=vCel(f,gob.t[gob.i],0);gl.viewport(0,0,N,N);gl.enable(gl.SCISSOR_TEST);h=Math.ceil(N/8);gl.scissor(0,gob.n*h,N,h);gl.uniform4f(UV,1/N,.76*gob.w,0,0);
gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.SCISSOR_TEST);gob.n++;}
else{for(;(N>>l)>=1;l++){ok=vCel(f,gob.t[gob.i],l)&&ok;gl.viewport(0,0,N>>l,N>>l);gl.uniform4f(UV,1/(N>>l),l,0,0);gl.drawArrays(gl.TRIANGLES,0,3);if(gob.n===8)break;}gob.n++;if(gob.n===10){gob.n=0;gob.i++;}}
vKonec(f);
if(!ok){gob.t.forEach(function(t){gl.deleteTexture(t);});gob=null;PARY=[];return true;}
if(gob.i===2){Q.slice(0,2).forEach(function(n,i){gl.deleteTexture(tex[n]);tex[n]=gob.t[i];gw[n]=gob.w;LAY.forEach(function(l){if(l[0]===n){gl.activeTexture(gl.TEXTURE0+l[1]);gl.bindTexture(P2,tex[n]);}});});vtor();gob=null;}
return true;
}
var lz=null;
function loadStep(){
if(mgk.length&&(progV|| !PR.v||OZH.indexOf("v")<0)){myagko(mgk.shift());nado=true;return true;}
if(load.n>=LAY.length){if(OZH.length|| !prob)return false;if(gotov()){nado=true;return true;}return wstep();}
if(load.bad)return false;
var l=LAY[load.n],b=load.im[load.n];
if(lz){if(lz.b){polosa(lz);return true;}gl.activeTexture(gl.TEXTURE0+l[1]);gl.bindTexture(gl.TEXTURE_2D,lz.t);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);lz=null;load.n++;nado=true;if(l[0]!=="far"&&l[0]!=="otr"&&l[0]!=="vt")mgk.push(l[0]);return true;}
if(b){
gl.activeTexture(gl.TEXTURE0+l[1]);gl.bindTexture(gl.TEXTURE_2D,tex[l[0]]);gl.texStorage2D(gl.TEXTURE_2D,Math.floor(Math.log2(b.width))+1,gl.RGBA8,b.width,b.height);
tw[l[0]]=b.width;load.im[load.n]=null;lz={b:b,t:tex[l[0]],y:0,u:l[1]};return true;
}
for(var kk=load.n;kk<Math.min(LAY.length,load.n+4);kk++)if(!load.zv[kk]){load.zv[kk]=1;raskryt(kk,LAY[kk]);}
return false;
}
function raskryt(k,l){B5.kartinka(SLOI[l[0]],small?l[2]:0,false,function(bm){if(!bm){load.bad=true;return;}if(!gl){B5.zakryt(bm);return;}load.im[k]=bm;});}
var prob=false,grT=0;
function gruzit(dt){
var t0=performance.now(),lim=B5.mozhno(S),n=0,q=0,d;
do{q=OZH.length?sobrat():1;if(q<0){load.bad=true;return;}if(prog&&load.n>=2&& !prob){prob=true;if(!STAT.manual&& !STAT.rs&& !STAT.qLock){plot.k=B5.plotnost(S,gl,kar,g,function(c){var dr=drawn;cel=c;kadr();cel=null;drawn=dr;},1.25).k;gl.useProgram(prog);size();}}d=loadStep();}while(d&& ++n<80&&performance.now()-t0<lim);
if(gotovo||S.reduced)return;if(progW&&load.n>=LAY.length)wneed(1);grT+=S.pod|| !drawn?0:Math.max(dt,S.dR||0);
if(!d&& !OZH.length&&load.n>=LAY.length&& !mgk.length&& !gob&& !PARY.length&&(!progW||wok(1)||wbad[1]>2)&&Sk.gotov()&& !wz){if(progW&&wok(1))proba();gotovo=S.gotovo=true;nado=true;}else if(grT>9)gotovo=S.gotovo=true;
}
function proba(){
var t=gl.createTexture(),f=gl.createFramebuffer(),i0=fall.i,p0=fall.p,dr=drawn;gl.activeTexture(gl.TEXTURE0+10);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,8,8);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
fall.i=1;fall.p=0;cel={w:8,h:8,f:f};drawW();cel=null;fall.i=i0;fall.p=p0;drawn=dr;
if(progP){var t2=gl.createTexture();gl.activeTexture(gl.TEXTURE0+10);gl.bindTexture(gl.TEXTURE_2D,t2);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,4,4);gl.useProgram(progP);gl.uniform2f(UP.uR,8,8);gl.uniform4f(UP.uK,0,0,0,1);gl.drawArrays(gl.TRIANGLES,0,3);gl.deleteTexture(t2);gl.useProgram(prog);}
gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f);gl.deleteTexture(t);
}
var plot={k:Math.min(1,W.devicePixelRatio||1)},storozh=B5.storozh(S,plot,function(){return fall.p> .2||blinkAt(T-st.bl)> .9;},function(){size();});
function bezSlov(){GL.bezSlov();}
var P=S.pointer(),cw=0,ch=0,G=geom(g),drawn=false;
function size(){
if(!gl||lost)return;
G=geom(g);
var dpr=Math.min(2.5,W.devicePixelRatio||1),bud=(g.phone?1.5:3.5)*1e6,kmax=Math.min(dpr,Math.sqrt(bud/(g.vw*g.vh)));
var k=Math.min(kmax,STAT.qLock?99:plot.k);if(STAT.rs)k=STAT.rs;
var w=Math.max(2,Math.round(g.vw*k)),h=Math.max(2,Math.round(g.vh*k));
if(w!==cw||h!==ch){cw=w;ch=h;c.width=w;c.height=h;}
if(drawn&&(S.reduced||STAT.manual))draw();
}
S.bind("geo",function(){size();nado=true;if(drawn&&B5.stoit())draw();});S.bind("q",size);
var rnd=B5.rng(1502),T=0;
var st={
born:-1,wake:-1,slow:1,op:0,sraz:0,son:0,otk:0,spat:1.2,perv:false,
hon:0,hx:0,hy:0,hseen:false,
gx:0,gy:.9,fx:0,fy:.9,
sac:false,s0x:0,s0y:0,s1x:0,s1y:0,st0:0,sd:.04,next:0,micro:0,ix:0,iy:.85,idleAt:0,
rp:2.4,lq:[0,0],lf:0,bl:-9,nextBl:0,rem:3,ab:0,fk:0,shov:0
};
var fall={i:0,p:0,v:0,dir:0,zhd:-9,dal:false,push:0,mv:false,lx:0,ly:0,dn:false,hx:0,hy:0,fade:1,nz:[0,0,0,0,0,0,0,0]};
B5.kasanie(S,function(){if(fall.dir>0&&fall.p> .9)fall.dal=true;else fall.zhd=T;});
function hod(p,kon){return Math.min(.26+ .7*p,kon? .40:.36,kon?9:.07+1.06*(1-p));}
var kam=null,progr=false,prgF=null;
var KON= .74;
var bezSh=0;
function snimok(){
var i0=fall.i,p0=fall.p;fall.i=MIR.length;fall.p=KON;bezSh=1;
if(snT)gl.deleteTexture(snT);snT=gl.createTexture();var w=Math.max(2,Math.round(cw/4)),h=Math.max(2,Math.round(ch/4)),f=gl.createFramebuffer();gl.activeTexture(gl.TEXTURE0+9);gl.bindTexture(gl.TEXTURE_2D,snT);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,snT,0);var m0=cel;cel={w:w,h:h};drawW();cel=m0;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f);bezSh=0;fall.i=i0;fall.p=p0;
}
S.naruzhu=function(v){fall.p=vyhod();fall.dir= -1;fall.v= -Math.max(.2,v||0);fall.zhd= -9;st.op=1;st.wake=T;st.otk=99;st.fk=1;st.nextBl=T+3;};
S.veko=function(q){
kam=q;q.t=0;fall.p=0;fall.i=0;fall.dir=0;fall.v=0;fall.zhd= -9;fall.krug=0;fall.fade=1;st.fk=0;st.wake= -1;st.sraz=0;st.perv=false;st.op=0;st.son=0;st.otk=0;st.spat=q.spat;st.born=T;st.hseen=false;st.sac=false;st.fx=0;st.fy= .9;st.gx=0;st.gy= .9;st.ix=0;st.iy= .85;st.rp=2.4;st.lf=0;st.lq=[0,0];st.nextBl=0;st.shov=0;st.bl= -9;
};
S.kamera=function(){return kam;};S.gm=function(){return{ppm:G.ppm,x:G.ecx,y:G.ecy,hy:G.hcy,ys:G.thin?1.1-G.kz:0,thin:G.thin};};
S.pole=function(){
var a=Math.max(.12*g.vw,136);return{cs:[G.cn[2]>0?1:0,G.cl[2]>0?1:0],li:1.02,v:[G.vx,G.vy,1/(G.lu*(G.thin?1.07:1.15)),G.thin? .655:.632],z:[G.hcx,G.hcy,1/(g.hole.s*2.6),.07],r:[-G.lc,G.ls,.10,.6],h:[G.hb,.0125,.085,G.thin? .24:.13],p:[.985,1.035,5,.8],n:G.cn,l:G.cl,k:[.083,.3,a,Math.max(.75*g.vw,a+150)],c:[G.ecx,G.ecy],ys:G.thin?1.1-G.kz:0,ze:Math.max(1,1.5*cw/g.vw/Math.min(2,W.devicePixelRatio||1))};
};
function snimokV(){gl.deleteTexture(snT);snT=null;gl.activeTexture(gl.TEXTURE0+9);gl.bindTexture(gl.TEXTURE_2D,snB);}
function nextOf(i){return i>=MIR.length?0:i+1;}
function falling(t,dt){
var pz=STAT.poza15;
if(pz){fall.i=pz.mir||0;fall.p=pz.p||0;wneed(fall.i);wneed(nextOf(fall.i));fall.fade=pz.fade!=null?pz.fade:1;if(pz.snimok&& !snT&&wok(MIR.length))snimok();if(!pz.snimok&&snT)snimokV();return;}
if(S.reduced||load.n<LAY.length|| !gotovo&& !STAT.manual)return;if(GL.net()){fall.zhd= -9;return;}
var nx=1,ready=GL.gotov(),pv=vyhod();
var kon=false,k,on=P.has&&(P.touch?P.down||S.t-P.at<1.6:true),rx=P.x-G.hcx,ry=P.y-G.hcy,rd=Math.sqrt(rx*rx+ry*ry),vr=0;
if(P.touch&&P.down!==fall.dn){fall.dn=P.down;fall.mv=false;}
if(on&&fall.mv&&dt>0&&rd>1)vr=(rx*(P.x-fall.lx)+ry*(P.y-fall.ly))/dt/rd;fall.mv=on;fall.lx=P.x;fall.ly=P.y;
fall.push+=(clamp(-vr/(g.hole.s* .5),-60,60)-fall.push)*(1-Math.exp(-dt*14));if(!on)fall.push*=Math.exp(-dt*8);
if(t-fall.zhd<7&&(fall.i>0||st.op>=1)){fall.zhd= -9;if(!fall.dir){fall.v=0;fall.nz[nx]=0;fall.ton=0;}fall.dir=1;}
if(fall.push< -22.3&&fall.dir>=0){
if(fall.p>0){fall.dir= -1;fall.dal=false;}
else if(fall.i>0&&(fall.i===1||wok(fall.i-1))){fall.i--;fall.p=1;fall.dir= -1;fall.v=0;fall.nz[fall.i]=0;nx=nextOf(fall.i);ready=true;kon=false;}
}
if(fall.dir){
/* мир ещё собирается: падение не останавливается, оно тонет в зрачке всё медленнее; готов — мягко набирает ход */
var ton=fall.dir>0&& !ready,vc=fall.dir>0?hod(fall.p,kon):-Math.max(.03,hod(1-fall.p,false)- .05);if(ton){fall.ton=1;vc=Math.min(vc,Math.max(.002,(pv- .012-fall.p)/1.15));}
fall.v+=(vc-fall.v)*(1-Math.exp(-dt*(fall.ton&& !ton?2.6:7)));fall.p+=fall.v*dt;if(ton&&fall.p>pv- .004)fall.p=pv- .004;
if(fall.p<=0&&fall.dir<0){fall.p=0;fall.dir=0;fall.v=0;}else if(fall.p<0)fall.p=0;
if(fall.i===0)st.nextBl=Math.max(st.nextBl,t+2.5);
}
for(k=1;k<=MIR.length;k++)if(k===fall.i||k===nx)fall.nz[k]+=(.08-fall.nz[k])*(1-Math.exp(-dt/16))*(k===fall.i?1:0);
if(fall.dir>0&&fall.p>=pv){fall.p=pv;fall.dir=0;GL.vnutr(fall.v);fall.v=0;return;}
if(fall.i===0){fall.fade=Math.min(1,fall.fade+dt/1.6);if(snT&&fall.fade>=1)snimokV();}
st.shov=fall.i===0&&fall.krug?1-sstep(0,.4/1.6,fall.fade- .02):0;
var px=(P.x-G.hcx)/Math.max(g.vw,g.vh),py=(P.y-G.hcy)/Math.max(g.vw,g.vh),kk=1-Math.exp(-dt/ .35);
fall.hx+=(st.hon*px-fall.hx)*kk;fall.hy+=(st.hon*py-fall.hy)*kk;
}
function saccade(tx,ty,t){
var dx=tx-st.fx,dy=ty-st.fy,amp=Math.sqrt(dx*dx+dy*dy);if(amp<1e-4)return;
var k=amp> .5?1.05:1;
st.sac=true;st.s0x=st.fx;st.s0y=st.fy;st.s1x=st.fx+dx*k;st.s1y=st.fy+dy*k;st.st0=t;
st.sd=amp< .15? .034:.045+ .025*Math.min(1,amp/1.7);
if(amp>1.0&&rnd()< .3&&t-st.bl>2.5&&st.op>=1&& !(fall.p>0))st.bl=t+ .02;
}
function live(t,dt){
var all=load.n>=NEED,pz=STAT.poza15;
if(all&&st.born<0){st.born=t;if(S.reduced){st.wake=t-9;}}
var chas=performance.now(),dR=STAT.manual?dt:S.pod|| !drawn?0:Math.min(1,(chas-(st.chas||chas))/1000);st.chas=chas;if(st.wake<0)st.son+=dR;else st.otk+=dR;if(kam){kam.t+=dR;if(kam.t>4)kam=null;}
var on= !S.reduced&&P.has&&(P.touch?(P.down||S.t-P.at<1.6):true);
var hx=(P.x-G.ecx)/G.ppm,hy= -(P.y-G.ecy)/G.ppm;
if(on){if(!st.hseen||st.hon< .02){st.hx=hx;st.hy=hy;st.hseen=true;}else{var kh=1-Math.exp(-dt/ .05);st.hx+=(hx-st.hx)*kh;st.hy+=(hy-st.hy)*kh;}}
st.hon+=((on?1:0)-st.hon)*(1-Math.exp(-dt/(on? .28:.7)));
falling(t,dt);
/* глаз открыт и отдыхает, пути внутрь ещё не просили, моргания нет — собираем программы пути по одной */
if(!progr&&gotovo&&st.op>=1&&st.otk>5.6&&fall.dir===0&&fall.i===0&&fall.p===0&& !kar.proc&& !S.reduced&& !STAT.manual&& !B5.VARS[15]&&t-st.bl> .5&&st.nextBl-t> .15){if(!prgF)prgF=B5.progrev(gl);progr=prgF(dR);STAT.progrev=progr?1:0;}
if(st.wake<0&&all&&STAT.morg&&fall.i===0){st.wake=t;st.sraz=1;if(S.pod){st.fk=1;st.fx=st.fy=0;}st.ix=0;st.iy=0;st.idleAt=t+1.2;}
if(st.wake<0&&all&&fall.i===0&&fall.fade> .85){if(kam&&kam.t<st.spat){}else if(st.hon> .45&& !S.pod){st.wake=t;st.otk=0;st.slow=1.5;}else if(st.son>st.spat&& !S.pod){st.wake=t;st.otk=0;st.slow=1.5;}if(st.wake>=0){st.ix=0;st.iy=0;st.idleAt=t+3.5;}}
if(W.__sbGlazOtkryt&&st.wake<0&& !kam){st.wake=t;st.sraz=1;st.fk=1;st.otk=99;st.fx=st.fy=0;st.ix=st.iy=0;st.rp=RPR;st.idleAt=t+1.2;}
st.op=st.wake<0?0:st.sraz?1:st.perv?sstep(.18,.9,st.otk):opening(st.otk/st.slow);
if(pz)st.shov=pz.shov||0;
var fkc=st.op> .25||st.perv&&st.wake>=0?1:0;st.fk+=(fkc>st.fk?1:-1)*Math.min(Math.abs(fkc-st.fk),Math.max(dt,dR)/ .5);
var awake=st.op> .3;
var tx,ty,hl2=st.hx*st.hx+st.hy*st.hy;
if(st.wake<0){
if(t>st.rem){st.rem=t+1.6+3.8*rnd();st.ix=(rnd()- .5)*1.6;st.iy= .75+(rnd()- .5)* .5;}
tx=st.ix;ty=st.iy;
}else if(st.hon> .3){var kk=10.4/Math.sqrt(hl2+3600);tx=st.hx*kk;ty=st.hy*kk;st.idleAt=t+ .7+ .6*rnd();}
else{
if(t>st.idleAt){st.idleAt=t+1.5+3.2*rnd();if(rnd()< .58){st.ix=0;st.iy=0;}else{st.ix=(rnd()- .5)*1.5;st.iy=(rnd()- .5)* .8;}}
tx=st.ix;ty=st.iy;
}
var tl=Math.sqrt(tx*tx+ty*ty);if(tl>1.7){tx*=1.7/tl;ty*=1.7/tl;}
if(S.reduced){st.fx=st.fy=0;}
else if(st.sac){
var u=(t-st.st0)/st.sd;
if(u>=1){st.fx=st.s1x;st.fy=st.s1y;st.sac=false;st.next=t+(awake? .15+ .17*rnd():.4);st.micro=t+ .35+rnd();}
else{var k5=u*u*u*(u*(6*u-15)+10);st.fx=mix(st.s0x,st.s1x,k5);st.fy=mix(st.s0y,st.s1y,k5);}
}else{
var ex=tx-st.fx,ey=ty-st.fy,er=Math.sqrt(ex*ex+ey*ey);
if(st.wake>=0&&st.op< .3){var kg=1-Math.exp(-dt/ .5);st.fx+=ex*kg;st.fy+=ey*kg;}
else if(er>(awake? .11:.3)&&t>=st.next)saccade(tx,ty,t);
else if(awake&&st.hon> .3&&er> .004){var stp=Math.min(er,4.5*dt,er*(1-Math.exp(-dt/ .16)));st.fx+=ex/er*stp;st.fy+=ey/er*stp;}
else if(awake&&t>st.micro){st.micro=t+ .5+ .5*rnd();var am=rnd()*6.283;st.fx+=Math.cos(am)* .04;st.fy+=Math.sin(am)* .032;}
}
st.gx=st.fx;st.gy=st.fy;
var pdx=st.hx-st.gx,pdy=st.hy-st.gy,light= .45*st.op+st.hon*st.op*Math.exp(-(pdx*pdx+pdy*pdy)/60);
st.lf+=(light-st.lf)*(1-Math.exp(-dt/ .06));
st.lq.push(t,st.lf);while(st.lq.length>2&&st.lq[2]<=t- .22)st.lq.splice(0,2);
var rpT=2.4-1.0*sstep(0,1.25,st.lq[1])+(S.reduced?0:(.05*Math.sin(t*1.9+1.3*Math.sin(t* .43))+ .035*Math.sin(t* .77))*st.op);
if(S.reduced)st.rp=RPR;else st.rp+=(rpT-st.rp)*(1-Math.exp(-dt/(rpT<st.rp? .35:1.4/2.2)));
var abT=load.n>=LAY.length?st.hon*(1-sstep(-3.2,1.2,pdx)):0;st.ab+=(abT-st.ab)*(1-Math.exp(-dt/ .3));
if(st.op>=1&& !S.reduced){if(!st.nextBl)st.nextBl=t+5+5*rnd();if(t>st.nextBl){st.bl=t;st.nextBl=t+9+7*rnd();}}
if(pz){if(pz.op!=null)st.op=pz.op;if(pz.gx!=null){st.gx=pz.gx;st.gy=pz.gy||0;}if(pz.rp!=null)st.rp=pz.rp;if(pz.hand){st.hx=pz.hand[0];st.hy=pz.hand[1];st.hon=pz.hand[2];}else st.hon=0;if(pz.ab!=null)st.ab=pz.ab;}
}
var ease=function(u){u=clamp(u,0,1);return u*u*(3-2*u);};
function side(k){var m=MIR[k-1];return 1.05*Math.max(G.hcx/m.ax,(g.vw-G.hcx)/(1-m.ax),G.hcy/m.ay,(g.vh-G.hcy)/(1-m.ay));}
function polov(){
var w=Math.ceil(cw/2),h=Math.ceil(ch/2);if(pol&&pol.w===w&&pol.h===h)return pol;if(!pol)pol={t:gl.createTexture(),f:gl.createFramebuffer()};pol.w=w;pol.h=h;
gl.activeTexture(gl.TEXTURE0+10);gl.bindTexture(gl.TEXTURE_2D,pol.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
gl.bindFramebuffer(gl.FRAMEBUFFER,pol.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,pol.t,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)progP=null;gl.bindFramebuffer(gl.FRAMEBUFFER,null);return pol;
}
function naPolnyj(P,z0,z1,cell){
gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cw,ch);gl.useProgram(progP);gl.activeTexture(gl.TEXTURE0+10);gl.bindTexture(gl.TEXTURE_2D,P.t);
gl.uniform2f(UP.uR,cw,ch);gl.uniform4f(UP.uK,S.reduced?0:(T*60%64)*1.7,z0,z1,cell);gl.drawArrays(gl.TRIANGLES,0,3);
}
function shapka(u,C){var a=Math.max(.12*g.vw,136);gl.uniform4f(u,C.h1!=null?C.h1:.083,C.h2!=null?C.h2:.3,a,Math.max(.75*g.vw,a+150));}
function drawW(){
var C=STAT.c15||{},i=fall.i,p=fall.p,nx=nextOf(i),a=i||1,b=0,FM=C.fm!=null?C.fm:.05;
var A0={s:1,f:0,n:1,d:1},B0={s:1,f:0,n:1,d:1},ga=1,w=0,tr=0,u;
if(i===0){var pr=vyhod();u=clamp((p-pr)/(1-pr),0,1);ga=1-Math.pow(1-clamp(u/ .4,0,1),2);A0={s:1- .22*(1-u)*(1-u),f:FM*Math.pow(1-ease(u/ .8),1.3),n:ease((u- .45)/ .5),d:ease((u- .55)/ .4)};tr=1-ease((u- .4)/ .5);}
else if(nx===0){u=clamp(p/KON,0,1);A0={s:Math.exp(1.1*u+ .6*u*u),f:1.5*FM*Math.pow(ease(u/ .95),1.3),n:1-ease(u/ .35),d:1-ease(u/ .25)};tr=ease(u/ .25);}
else if(p>0){
u=p;A0={s:Math.exp(1.6*u+1.0*u*u),f:FM*Math.pow(ease(u/ .48),1.3),n:1-ease(u/ .3),d:1-ease(u/ .22)};tr=ease(u/ .22)*(1-ease((u- .55)/ .4));
if(wok(nx)){b=nx;w=clamp((u- .30)/ .34,0,1);B0={s:1- .13*Math.pow(1-u,2),f:FM*Math.pow(1-ease((u- .46)/ .46),1.4),n:ease((u- .6)/ .35),d:ease((u- .7)/ .28)};}
}
if(!wok(a)){gl.viewport(0,0,cel?cel.w:cw,cel?cel.h:ch);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);return;}
var A=MIR[a-1],Bm=b?MIR[b-1]:A,br=1+fall.nz[a];
gl.useProgram(progW);
var fv=Math.min(w<1?A0.f:1,b&&w>0?B0.f:1)*Math.min(g.vw,g.vh)*cw/g.vw,PL= !cel&&progP&&fv>(C.pol!=null?C.pol:2.2)?polov():null;if(!progP)PL=null;var W2=cel?cel.w:PL?PL.w:cw,H2=cel?cel.h:PL?PL.h:ch;
if(PL)gl.bindFramebuffer(gl.FRAMEBUFFER,PL.f);gl.viewport(0,0,W2,H2);gl.uniform1f(UW.uPr,PL||cel?1:0);gl.uniform2f(UW.uHb,G.hb,bezSh?0:1);shapka(UW.uHc,C);
gl.activeTexture(gl.TEXTURE0+6);gl.bindTexture(gl.TEXTURE_2D,wtex[a]);gl.activeTexture(gl.TEXTURE0+7);gl.bindTexture(gl.TEXTURE_2D,wtex[b||a]);
gl.uniform2f(UW.uR,W2,H2);gl.uniform2f(UW.uV,g.vw,g.vh);gl.uniform2f(UW.uC,G.hcx,G.hcy);
var lod=function(k,o){var n=/* ОТКАТ: сторона картины мира ещё не измерена — берётся полная, 2048 */wsz[k]||2048,sd=side(k)*o.s;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.f>0||cel?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR_MIPMAP_NEAREST);var l9=Math.log2(n/(side(k)*W2/g.vw));if(!(o.f>0||cel))return Math.round(Math.max(0,l9))!==Math.round(Math.max(0,l9- .12))?Math.max(0,Math.round(l9- .12)):-1;var l0=Math.max(1,n/(sd*W2/g.vw)),l1=o.f*Math.min(g.vw,g.vh)/sd*n;return.5*Math.log2(l0*l0+l1*l1);};
gl.activeTexture(gl.TEXTURE0+6);var la=lod(a,A0),lb= -1;if(b){gl.activeTexture(gl.TEXTURE0+7);lb=lod(b,B0);}
var mg=function(o){return Math.min(1,o.f/(.35*FM+1e-6));};
gl.uniform4f(UW.uQa,(A.pt||0)/A0.s,mg(A0),i>0?1-ease(p/ .3):1,la);gl.uniform4f(UW.uQb,(Bm.pt||0)/B0.s,mg(B0),ease((p- .64)/ .34),lb);
gl.uniform4f(UW.uTa,side(a)*A0.s*br,ga,A0.n,A.par|| .02);gl.uniform4f(UW.uTb,b?side(b)*B0.s*(1+fall.nz[b]):1,b?1:0,B0.n,Bm.par|| .02);
gl.uniform4f(UW.uW,A.kind,Bm.kind,A.w,Bm.w);
var ze=b&&p> .47?(ztex[b]?b:0):(ztex[a]?a:0),zm=ze?MIR[ze-1].zv:null,zd=(ze===b?B0:A0).d;
gl.uniform4f(UW.uX,w,zd,tr,(C.tsh!=null?C.tsh:1)*tr);
if(ze){gl.activeTexture(gl.TEXTURE0+8);gl.bindTexture(gl.TEXTURE_2D,ztex[ze]);}
gl.uniform4f(UW.uE,ze?(ze===b?2:1):0,zm?zm.pf:0,zm?zm.pb:0,zm?zm.w*zd:0);
gl.uniform4f(UW.uH,fall.hx,fall.hy,G.ecx+st.hx*G.ppm,G.ecy-st.hy*G.ppm);
gl.uniform4f(UW.uK,S.reduced?0:(T*60%64)*1.7,T,.22*Math.max(g.vw,g.vh),st.hon);
gl.uniform4f(UW.uP,C.wh!=null?C.wh:1.5,(C.wc!=null?C.wc:.9)*st.hon,C.v2!=null?C.v2:5,C.v1!=null?C.v1:.8);
var tsx=G.thin?0:(C.tsx!=null?C.tsx:.2)*tr*g.vw,ilt=G.il/(C.kl||1);if(tsx)ilt=1/(1/ilt+M.svet[0]*tsx);
gl.uniform4f(UW.uLc,G.lcx+tsx,G.lcy,C.bezSveta?1:(C.wlo!=null?C.wlo:.055)*(G.thin? .6:1),.05);
gl.uniform4f(UW.uLg,ilt,G.ir,G.iu,G.id/(C.kd||1)*(G.thin?1.5:1));
var wlo=(C.wlo!=null?C.wlo:.055)*(G.thin? .6:1)*mix(A.lk||1,Bm.lk||1,w),wsb=C.wsb!=null?C.wsb:8;gl.uniform4f(UW.uLs,C.bezSveta?1:wlo*(1+wsb*(C.wsp|| .8)),C.bezSveta?0:wsb,0,0);
gl.uniform2f(UW.uSg,g.hole.s,C.zt!=null?C.zt:7);
gl.drawArrays(gl.TRIANGLES,0,3);
if(PL)naPolnyj(PL,.008,.06,1);
gl.useProgram(prog);drawn=true;
}
function zfv(p){return Math.exp(4.2*(.3*Math.min(1,p/ .36)+ .7*ease(p/ .36)));}
function vyhod(){
var q,k,dx,dy,zf,rr;for(q= .04;q< .34;q+= .01){zf=zfv(q);var cx=G.hcx+(G.ecx-G.hcx)*zf+st.gx*G.ppm*zf,cy=G.hcy+(G.ecy-G.hcy)*zf-st.gy*G.ppm*zf;rr=0;
for(k=0;k<4;k++){dx=(k&1?g.vw:0)-cx;dy=(k&2?g.vh:0)-cy;rr=Math.max(rr,dx*dx+dy*dy);}if(Math.sqrt(rr)<(st.rp- .12)*G.ppm*zf)return q;}
return.34;
}
var Sk=B5.steklo(S,gl),cel=null,vaoG=gl.getParameter(gl.VERTEX_ARRAY_BINDING);
function draw(){
if(!gl||lost|| !prog||load.n<2)return;var a=drawn&&Sk.nado();
if(a){cel=Sk.nachat();kadr();cel=null;Sk.razmyt();gl.bindVertexArray(vaoG);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(prog);}
if(!drawn){S.viden=true;B5.srazu(c);c.style.opacity="1";S.emit("viden");}kadr();if(a){Sk.polozhit(cw);gl.bindVertexArray(vaoG);gl.useProgram(prog);}
}
function kadr(){
if(progW&&(fall.i>0||(fall.p> .04&&fall.p>=vyhod()))){drawW();return;}
var t=T,pz=STAT.poza15,op=st.op,b=pz&&pz.blink!=null?pz.blink:(S.reduced?0:blinkAt(t-st.bl)),C=STAT.c15||{};
var zf=fall.i===0&&fall.p>0?zfv(fall.p):1,fo=fall.i===0?1-ease(fall.p/ .2):1;
var ppm=G.ppm,yUo=Math.min(4.0,G.topmm+ .3),yLo= -Math.max(Math.min(5.5,G.botmm+ .8),G.thin?(.76*g.vh-G.ecy)/ppm:0),yc=G.thin? -G.kz:-1.1;
var opL=Math.pow(op,.7);
var ZK= .66,yU=mix(yc- .07,yUo,op),yL=mix(yc+ZK- .07,yLo,opL);
yU=mix(yU,yL-ZK,b)+ .5*st.gy*op*(1-b);yL+= .22*b+ .28*st.gy*op;
var cU=mix(mix(-.012,.033,op),-.02,b),cL=mix(.012,.024,opL);
var fk=pz?(pz.fk!=null?pz.fk:sstep(.18,.7,op)):st.fk,px1=1/(ppm*(cel?cel.w:cw)/g.vw);
var lod=function(n,w,mm){var l=Math.max(0,Math.log2((/* ОТКАТ: слой ещё не пришёл — ширина 1, чтобы не делить на ноль */tw[n]||1)/w*Math.max(mm,px1))),q=gw[n];if(q&&l<1)l=Math.max(0,(l-q)/(1-q));return l< .01?0:l;};
var kr=mix(1,C.kr||6,Math.pow(op,1.5)*Math.pow(1-b,2.4)),warm=sstep(.02,.14,op)*(1-sstep(.3,.75,op))*(1-b);
var fd=fall.fade,sk=snT?1-ease(fd/ .6):0,lit=(snT?mix(.6,1,ease(fd/ .8)):fd)*(1-(kam?mix(.76,.44,B5.kamVid(kam).f):.76)*(S.prok||0)),xb=snT?4.4*(1-ease(fd/ .8)):0;
gl.uniform4f(U.uSk,sk,Math.exp(-3.4*fd*(1- .75*Math.min(fd,.6))),G.hcx/g.vw,1-G.hcy/g.vh);if(snT&& !(fall.p>0))zf=1- .05*(1-fd)*(1-fd);
if(sk>0){gl.activeTexture(gl.TEXTURE0+9);gl.bindTexture(gl.TEXTURE_2D,snT);}
var PL= !cel&&xb>1.1&&progP?polov():null;if(!progP)PL=null;if(PL)gl.bindFramebuffer(gl.FRAMEBUFFER,PL.f);gl.uniform1f(U.uZe,PL||cel?0:1);
var W2=cel?cel.w:PL?PL.w:cw,H2=cel?cel.h:PL?PL.h:ch;gl.viewport(0,0,W2,H2);
gl.uniform2f(U.uR,W2,H2);gl.uniform2f(U.uV,g.vw,g.vh);gl.uniform2f(U.uC,G.hcx+(G.ecx-G.hcx)*zf,G.hcy+(G.ecy-G.hcy)*zf);
gl.uniform4f(U.uK,ppm*zf,S.reduced?0:(t*60%64)*1.7,(C.ev||M.ev)*lit,st.ab);
var km=kam?kam.v=B5.kamVid(kam):null;if(km)zf=km.s;gl.uniform2f(U.uKm,km?km.dy:0,6*(1-sstep(0,.35,op))*(1-b));
gl.uniform4f(U.uK,ppm*zf,S.reduced?0:(t*60%64)*1.7,(C.ev||M.ev)*lit,st.ab);
gl.uniform4f(U.uG,st.gx,st.gy,clamp(st.rp,1.35,2.5),0);
gl.uniform4f(U.uL,yU,yL,cU,cL);
var bv=C.bv!=null?C.bv:.22,fk0=fk*Math.pow(1-b,2.6),lF=lod("vu",M.vek,bv),lC=Math.round(lF),lvu=lod("vu",M.vek,bv*fk0)+(Math.abs(lC-lF)< .12?(lC-lF)*Math.pow(fk0,4):0)+xb;
gl.uniform4f(U.uF,lvu,kr,mix(1,C.pr!=null?C.pr:.3,op*Math.pow(1-b,2)),lod("mb",M.mid,.3*(1-fk)));
var kv=Math.log2((tw.vn||1)/(tw.vu||1)),ldm=C.ld!=null?C.ld:3;
gl.uniform4f(U.uKn,kv,M.vek*Math.pow(2,kv+lvu+ .4)/(tw.vn||1),2.2+3*M.vek*Math.pow(2,lvu+ldm)/(tw.vu||1),mys.vu&&mys.vn?1:0);
var tp= .35*st.shov;gl.uniform3f(U.uTe,1+ .5*tp,1- .28*tp,1- .64*tp);
gl.uniform4f(U.uM,(C.kay!=null?C.kay:.02)*warm,.35*st.shov,C.pb!=null?C.pb:.5*G.pk,C.ox!=null?C.ox:(G.thin? .37:0));
gl.uniform4f(U.uPb,G.px,G.py,1/G.pw,1/G.ph);gl.uniform1f(U.uL2,lod("otr",M.otr,.10*(1-fk)));var tv=S.reduced?1.2:t;gl.uniform4f(U.uVe,S.reduced?40:t+40,Math.max(.62/(ppm*zf),.014)+ .05*(1-fk),1.4,1);shapka(U.uHc,C);gl.uniform4f(U.uLt,C.bezSveta?0:G.hb,C.ha!=null?C.ha:.0125,C.hb!=null?C.hb:.085,C.hv2!=null?C.hv2:G.thin? .24:.13);gl.uniform4f(U.uLr,-G.lc,G.ls,C.lk2!=null?C.lk2:.10,C.vg!=null?C.vg:.6);gl.uniform4f(U.uTn,C.tr!=null?C.tr:.985,C.tb!=null?C.tb:1.035,C.pl!=null?C.pl:.10,C.tt!=null?C.tt:1);gl.uniform4f(U.uM2,C.men!=null?C.men:1.2,C.hol!=null?C.hol:.55,(C.zr!=null?C.zr:.85)*sstep(.03,.12,op)*(1-sstep(.6,.85,op)),0);
gl.uniform4f(U.uH,st.hx,st.hy,st.hon,1-sstep(0,.5,op));
gl.uniform4f(U.uB,(C.lid||1.02)*(1-(G.thin? .47:.26)*b*op)*lit,0,st.gx*1.5,st.gy* .8+ .2);
gl.uniform4f(U.uA,1/24,C.he!=null?C.he:1.1,(C.otr||1)*fo*(1- .8*(S.prok||0)),C.hl!=null?C.hl:1.0);
gl.uniform4f(U.uLv,G.vx,G.vy,1/(G.lu*(C.lv||(G.thin?1.07:1.15))),C.bezSveta?1:(C.lvo!=null?C.lvo:G.thin? .655:.632));
gl.uniform4f(U.uP,Math.max(1,1.5*cw/g.vw/Math.min(2,W.devicePixelRatio||1)),C.hv!=null?C.hv:G.thin? .02:.05,C.v2!=null?C.v2:5,C.v1!=null?C.v1:.8);
var lo=C.lo!=null?C.lo:G.lo,kl=C.kl||1,kd=C.kd||1;
gl.uniform4f(U.uLc,G.lcx,G.lcy,C.bezSveta?1:lo,C.hc!=null?C.hc:.05);
gl.uniform4f(U.uLg,G.il/kl,G.ir,G.iu,G.id/kd);
var sb=C.sb!=null?C.sb:6,sA=C.bezSveta?1:lo*(1+sb*(C.sp|| .6));gl.uniform4f(U.uLs,sA,C.bezSveta?0:sb,G.tx,km?ldm*(1-km.f):ldm);
var zak=1-op;gl.uniform2f(U.uCs,G.cn[2]>0?zak:0,G.cl[2]>0?zak:0);gl.uniform4f(U.uCn,G.cn[0],G.cn[1],G.cn[2],G.cn[3]);gl.uniform4f(U.uCl,G.cl[0],G.cl[1],G.cl[2],G.cl[3]);gl.uniform4f(U.uS,G.sx,G.sy,G.hs,C.zn!=null?C.zn:1.1);gl.uniform4f(U.uSz,G.hcx,G.hcy,1/(g.hole.s*(C.zw||2.6)),C.bezSveta?0:(C.zt!=null?C.zt:.07));
gl.drawArrays(gl.TRIANGLES,0,NX*NY*6);if(PL){naPolnyj(PL,.007,.09,Math.max(1,1.5*cw/g.vw/Math.min(2,W.devicePixelRatio||1)));gl.useProgram(prog);}drawn=true;
}
STAT.v152=function(){return{ready:load.n>=NEED?5:load.n,all:load.n,bad:load.bad,op:+st.op.toFixed(3),gx:+st.gx.toFixed(3),gy:+st.gy.toFixed(3),rp:+st.rp.toFixed(3),hon:+st.hon.toFixed(2),gotov:gob||PARY.length||load.n<LAY.length?0:1,gw:[gw.vu||0,gw.mb||0],mir:fall.i,p:+fall.p.toFixed(3),wt:wtex.map(function(t){return t?1:0;}).join(""),ab:+st.ab.toFixed(2),blink:+blinkAt(T-st.bl).toFixed(2),sac:st.sac,t:+T.toFixed(2),cw:cw,ch:ch,ppm:+G.ppm.toFixed(2),q:S.q,gotovo:gotovo&&drawn,k0:plot.k};};
STAT.geomVek=function(){return gl&&!lost?G:null;};
STAT.mig=function(d){st.bl=T+d;st.nextBl=T+d+9;};
STAT.meter152=function(n){var t0=performance.now();for(var i=0;i<(n||1);i++){draw();gl.finish();}var px4=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px4);return{ms:(performance.now()-t0)/(n||1),w:cw,h:ch};};
STAT.snap152=function(){draw();var u=c.toDataURL("image/webp",.9);return{url:u,ppm:G.ppm*cw/g.vw,cx:G.ecx*cw/g.vw,cy:G.ecy*ch/g.vh,w:cw,h:ch};};
size();
var stillDone=false;
var loop=S.frame(function(t,dt){
T=STAT.poza15&&STAT.poza15.t!=null?STAT.poza15.t:t;if(lost|| !gl)return;
gruzit(dt);storozh();
if(load.bad){lost=true;bezSlov();c.style.display="none";if(lampEl)lampEl.style.removeProperty("--nb-hole");still2d(S,g);S.unframe(loop);return;}
live(t,dt);
if(STAT.nodraw|| !prog||load.n<(drawn?2:LAY.length))return;
if(S.pod&&drawn&& !nado&& !Sk.dvizh())return;
nado=false;
if(S.reduced){if(!stillDone&&load.n>=LAY.length){st.op=1;st.fk=1;draw();stillDone=true;S.unframe(loop);}else if(load.n>=2)draw();return;}
draw();
});
}
function still2d(S){W.sbBorn.snimok();S.viden=S.gotovo=true;S.emit("viden");}
B5.reg({id:1520,name:"Он тебя видит",idea:"Тёплая темнота закрытых век. Рука приносит свет — веки размыкаются, и глаз ребёнка смотрит на гостя: взгляд идёт за рукой, зрачок отвечает на свет.",start:start});
})();
(function(){
"use strict";
var B5=window.B5,W=window,D=document,clamp=B5.clamp,smooth=B5.smooth;
var ZV=3.90;
var KM= .687;
function sm5(x){x=clamp(x,0,1);return x*x*x*(x*(6*x-15)+10);}
B5.kamVid=function(k){
return{s:Math.exp(Math.log(k.s)*Math.exp(-k.t*k.v0/Math.max(.05,-Math.log(k.s)))),dy:k.dy*(1-sm5(k.t/1.9)),f:1-smooth(k.t/1.5)};
};
function start(S){
var STAT=W.__b5,g=S.geo(function(ng){g=ng;}),A=new B5.Oblast(),B=null,kto="A",tn= -1,k0=null,zhdB=0,slom=false;
S.onStop(function(){A.stop();if(B)B.stop();});
A.glaz={
bezSlov:bezSlov,
net:function(){return!!(slom||B&&B.net);},
gotov:function(){return!!(B&&B.gotovo&&B.put&&B.put.drawn());},
vnutr:function(v){vPut(Math.max(1.4,3.4*v));}
};
var hero=D.getElementById("hero"),prT=0,prok=0,prP= -1;function list(){prT=clamp(hero.scrollTop/110,0,1);}
if(hero){hero.addEventListener("scroll",list,{passive:true});S.onStop(function(){hero.removeEventListener("scroll",list);});list();}
function lister(dR){
prok=Math.abs(prT-prok)< .004?prT:prok+(prT-prok)*(1-Math.exp(-9*dR));A.prok=prok;if(B)B.prok=prok;
if(prok!==prP||prok>0){prP=prok;if(podp)podp.style.opacity=Math.max(0,1-2.5*prok).toFixed(2);}
}
A.bind("viden",function(){S.viden=true;S.emit("viden");});
S.bind("slom",function(){slom=true;bezSlov();if(kto==="B"){B.holst.style.visibility="hidden";kto="A";}A.emit("slom");});
var podp=S.reduced?null:S.caption(B5.slova(S));
if(podp){var yaz=new MutationObserver(function(){if(podp)podp.innerHTML=B5.slova(S);});yaz.observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});S.onStop(function(){yaz.disconnect();});}
function bezSlov(){if(podp)podp.remove();podp=null;}
function zA(){var a=g.hole.s* .5,cx=g.hole.x+a,cy=g.hole.y+a,x=Math.max(cx,g.vw-cx),y=Math.max(cy,g.vh-cy);return clamp(4+Math.log(1.08*Math.sqrt(x*x+y*y)/(3.07*a))/Math.log(16)- .17,4.38,4.8);}
function shag(X,dt,pod){
X.pod=pod;X.dR=S.dR;if(!pod)X.t+=dt;X.n++;
for(var i=0;i<X.fr.length;i++)X.fr[i](X.t,pod?0:dt);
}
function vidB(o){var c=B.holst.style;c.transition="none";c.visibility=o> .003?"visible":"hidden";c.opacity=o> .997?"1":o.toFixed(3);}
function vPut(v){kto="B";B.skryt=false;B.put.vstat(zA(),v,1);tn= -1;}
function nazad(){kto="A";B.skryt=true;vidB(0);A.naruzhu(.34);}
function kVeku(){
var a=g.hole.s* .5,q=A.gm(),m=Math.min(.98,KM*Math.exp(1.1513*(ZV-4))*(a/62)*(129/q.ppm));
k0={t:0,s:m,z0:B.put.z(),zr:B.put.z(),n:0,sh:(function(){var e=D.getElementById("topbar");return e?e.getBoundingClientRect().bottom:0;})(),dy:q.ys-(q.y-q.hy)/(q.ppm*m),v0:Math.max(.5,B.put.v()),spat:1.9,ppm:q.ppm};
kto="A";tn=0;A.veko(k0);
}
function dyry(q,y,rr){
var X=function(x){return(q.x+(x-q.x)/rr).toFixed(1);},Y=function(v){return(q.hy+(v-q.hy-y)/rr).toFixed(1);},w=innerWidth,h=innerHeight,p="M"+X(0)+" "+Y(k0.sh)+"H"+X(w)+"V"+Y(h)+"H"+X(0)+"Z";
["#ctaExplore"].forEach(function(s){var e=D.querySelector(s),b=e&&e.getBoundingClientRect(),c,r,o;if(!b||b.width<8)return;c=getComputedStyle(e);o=function(n){r=Math.min(parseFloat(c["border"+n+"Radius"])||0,b.width/2,b.height/2);return r/rr;};
var a1=o("TopLeft"),R1=r,a2=o("TopRight"),R2=r,a3=o("BottomRight"),R3=r,a4=o("BottomLeft"),R4=r,u=function(a,x,v){return a?"A"+a.toFixed(1)+" "+a.toFixed(1)+" 0 0 1 "+X(x)+" "+Y(v):"";};
p+="M"+X(b.left+R1)+" "+Y(b.top)+"H"+X(b.right-R2)+u(a2,b.right,b.top+R2)+"V"+Y(b.bottom-R3)+u(a3,b.right-R3,b.bottom)+"H"+X(b.left+R4)+u(a4,b.left,b.bottom-R4)+"V"+Y(b.top+R1)+u(a1,b.left+R1,b.top)+"Z";});
return'path(evenodd,"'+p+'")';
}
function taet(dR){
tn+=dR;var k=A.kamera(),c=B.holst.style,o=1-sm5((tn- .3)/1.6);
if(o<= .003|| !k){tn= -1;vidB(0);c.transform="none";c.clipPath="none";B.skryt=true;B.put.vstat(zA(),0,1);return;}
var v=B5.kamVid(k),q=A.gm(),y=q.y-k0.ppm*v.s*(q.ys-v.dy)-q.hy;
var zi=Math.min(9+3.99,k0.z0+Math.log(v.s/k0.s)/1.1513);if(k0.n++===0||k0.n%2&&zi>k0.zr){B.put.kadr(zi);k0.zr=zi;}
var rr=v.s/k0.s*Math.exp(1.1513*(k0.z0-k0.zr));
vidB(Math.min(o,.996));c.transformOrigin=q.x.toFixed(1)+"px "+q.hy.toFixed(1)+"px";c.transform="translate(0,"+y.toFixed(2)+"px) scale("+rr.toFixed(5)+")";
c.clipPath=dyry(q,y,rr);
}
B5.VARS[1520].start(A);S.gotovo=false;
S.frame(function(t,dt){
var z,i,dR=STAT.manual?dt:Math.min(.25,S.dR||dt);
if(!S.gotovo&&A.gotovo)S.gotovo=true;lister(dR);
if(kto==="A"){
var rano=S.pod&& !!W.__sbTaet&& !STAT.zakryto;shag(A,rano?Math.min(S.dR||0,.05):dt,S.pod&& !rano);if(tn>=0)taet(dR);
if(!S.reduced&& !slom&& !A.net&&A.gotovo&&kto==="A"){
if(!B&& !B5.VARS[15]){if(W.sbBorn.tronul)W.sbBorn.put();return;}
if(!B){if(!S.pod&& !STAT.manual&&(zhdB+=dR)< .1)return;B=new B5.Oblast();B.skryt=true;B.pole=A.pole;B5.VARS[15].start(B);if(B.put)B.put.vstat(zA(),0,1);if(B.holst)B.holst.style.visibility="hidden";}
else if(B.net)bezSlov();else if(!B.gotovo)shag(B,0,true);
if(B.holst&&tn<0)B.holst.style.visibility="hidden";
}
if(kto==="A")return;
}
if(kto!=="B")return;
shag(B,dt,S.pod);z=B.put.z();var za=zA();
if(z>=9+ZV){kVeku();return;}
if(B.put.dir()<0&&z<=za){nazad();return;}
i=smooth((z-za+ .02)/ .22);vidB(i);
});
STAT.m20=function(){var v=STAT.v152&&STAT.v152();return{kto:kto,z:B&&B.put? +B.put.z().toFixed(3):-1,B:!!(B&&B.gotovo),Br:B&&STAT.v15?STAT.v15().ready:"",p:v?v.p:0,op:v?v.op:0,tn:+tn.toFixed(2),net:A.glaz.net(),za:+zA().toFixed(3)};};
STAT.zv20=ZV;STAT.o20=function(i){if(kto==="A")vPut(0);B.put.vstat(i,0,1);vidB(1);};
STAT.ab20={A:A,get B(){return B;},kVeku:kVeku};
}
B5.reg({id:152,name:"Взгляд внутрь",idea:"Крупный глаз ребёнка. Касание — падение в зрачок: галактика, Земля, огни дома, колыбель, спящее веко — и тот же глаз открывается снова.",start:start});
})();
;
/* тексты программ пути внутрь: mir/put.js берёт их отсюда */
(function(){
"use strict";
var B5=window.B5;
var HEAD="#version 300 es\nprecision highp float;precision highp sampler2D;precision mediump sampler2DArray;\n";
var F_KOS="uniform vec2 uKr,uKc;uniform vec4 uKq,uKs;out vec4 o;\nuniform sampler2D uGa, uZa, uZb; uniform float uGu /* угол картины галактики, рад */, uZu /* поворот Земли, рад */, uPx /* 1 точка экрана в единицах q */;\nconst float FO = 1.7;\nfloat h1(vec2 v){ vec3 a = fract(vec3(v.xyx) * .1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }\nvec3 h3(vec3 v){ v = fract(v * vec3(.1031, .1030, .0973)); v += dot(v, v.yxz + 33.33); return fract((v.xxy + v.yxx) * v.zyx); }\nfloat sm(float a, float b, float x){ x = clamp((x - a) / (b - a), 0., 1.); return x * x * (3. - 2. * x); }\nuniform sampler2D uNo;\nfloat vn(vec2 v){ vec2 i = floor(v), f = v - i; return textureLod(uNo, (i + f * f * (3. - 2. * f) + .5) / 256., 0.).r; }\nvec3 zvezdy(vec3 C, vec3 r, float h, float c, float k){\nfloat s = (h - C.z) / r.z; if (s <= 0.) return vec3(0.);\nvec2 P = (C.xy + r.xy * s) / c, i = floor(P); vec3 a = h3(vec3(i, k)); vec2 e = P - i - .5 - (a.xy - .5) * .62;\nvec3 e3 = vec3(e, 0.); e3 -= r * dot(e3, r); float d = length(e3) * c * FO / (s * uPx); if (d > 16.) return vec3(0.); float L = .010 / (1.004 - a.z * a.z), R = .75 + 1.1 * min(L, 1.4);          \nfloat g = exp(-d * d / (R * R)) + .035 * L / (1. + d * d * .10) * sm(16., 6., d), u = fract(a.z * 57.3); vec2 kr = abs(P - i - .5); g *= sm(.5, .36, max(kr.x, kr.y)); return (u < .22 ? vec3(1., .72, .46) : u < .55 ? vec3(1., .92, .80) : vec3(.68, .82, 1.)) * g * L;\n}\nfloat dGal(float p){ return p < 5. ? 1.80 + (5. - p) * 1.6 : 1.80 * exp(-3.1 * (p - 5.) * (1. + 2.6 * (p - 5.)) * sm(-.08, .22, p - 5.)); }\nvec3 galaktika(vec2 q, float p, float t){\nfloat d = dGal(p); vec3 F = vec3(.866 * cos(1.93), .866 * sin(1.93), -.50), Ri = normalize(cross(F, vec3(0., 0., 1.))), Up = cross(Ri, F); const float cr = .913, sr = -.408; vec2 k = vec2(cr * q.x + sr * q.y, -sr * q.x + cr * q.y);\nvec3 r = normalize(F * FO + Ri * k.x + Up * k.y), C = vec3(-.36, -.30, 0.) - F * d, col = vec3(0.); float cg = cos(uGu), sg = sin(uGu); mat2 M = mat2(cg, sg, -sg, cg);          \nif (r.z < 0.) {\nvec2 P = C.xy - r.xy * C.z / r.z; float bl = sm(.95, .14, d), rr = length(P); if (rr < 1.35) {\nvec2 P2 = C.xy + r.xy * (.022 - C.z) / r.z; vec3 A = texture(uGa, M * P / 2.3 + .5).rgb, B = vec3(0.), ex = vec3(.35); A *= A; float bu = 0.; if (bl < .999) { B = texture(uGa, M * P2 / 2.3 + .5).rgb; B *= B;          \nex = exp(-(A.b * .55 + B.b * .45) * 5. * vec3(.72, 1.05, 1.52)); float cr_ = dot(C, r), b2 = dot(C, C) - cr_ * cr_; bu = 1.9 * pow(1. + b2 / .0022, -1.5) + .55 * exp(-sqrt(b2) / .085); }          \ncol = (vec3(1., .80, .57) * A.r * 1.10 + vec3(.40, .63, 1.) * A.g * 1.45) * (.20 + .80 * ex) + vec3(1., .80, .55) * bu * (.42 + .58 * ex); col *= (1. - .93 * bl) * mix(1., sm(1.12, .45, rr), sm(.34, .10, -r.z));\nvec3 z = vec3(0.), Cm = vec3(M * C.xy, C.z), rm = vec3(M * r.xy, r.z); float ld = log2(d / 1.80), f0 = fract(ld);          \nfor (int j = 0; j < 3; j++) { float o = floor(ld) + float(j) - 1., c = exp2(o) * .115, y = float(j) + 1. - f0; z += zvezdy(Cm, rm, c * (mod(o, 2.) < .5 ? .8 : -.5) * sm(2.2, .5, d), c, o + 40.) * sm(0., 1., y) * sm(3., 2., y); }\ncol += z * mix(clamp(A.g * 1.6 + A.r * .5, 0., 1.) * .55, 1.15, sm(.9, .15, d)) * sm(1.3, .55, rr) * sm(.03, .16, -r.z) + bl * vec3(.012, .012, .014) * (A.r + A.g);\n} }\nfloat bd = sm(1.0, .14, d), pl = r.z + .02; if (bd > 0. && abs(pl) < .72) { float az = atan(r.x, r.y); vec3 K = texture(uGa, vec2(.30 + az * .085, .36 + pl * .16)).rgb, K2 = texture(uGa, vec2(.62 - az * .21, .55 + pl * .42)).rgb; float ob = K.g * .9 + K2.g * .7 + .12, py = clamp((K.b + K2.b) * 1.5 - .22, 0., 1.); col += bd * mix(vec3(1., .84, .66), vec3(.80, .88, 1.), K.g) * .105 * exp(-abs(pl) / .13) * ob * (1. - .88 * py * exp(-pl * pl / .008)); }          \nreturn col;\n}\nvec3 dal(vec2 q, float n){ vec2 P = q * n, i = floor(P); vec3 a = h3(vec3(i, 7.)); float d = length(P - i - .5 - (a.xy - .5) * .7) / (uPx * n); if (d > 2.9) return vec3(0.); float L = .012 / (1.02 - a.z * a.z); return mix(vec3(1., .82, .62), vec3(.72, .85, 1.), fract(a.z * 31.)) * L * exp(-d * d / .9) * .8; }\nvec3 solnce(vec2 q, float p, float t, out float eks){\nfloat u = 235. * (5.772 - p); eks = 0.; if (p < 5.36 || u < .6) return vec3(0.); vec2 c = FO * vec2(5.2, 3.4) / u, e = q - c; float R = FO / u, r = length(e), a = sm(5.36, 5.56, p); eks = a * sm(.02, .10, R) * sm(4.5, 1.2, length(c));\nfloat Rm = max(R * a, uPx * 1.25), m = sm(Rm + uPx * 1.2, Rm - uPx * 1.2, r), mu = sqrt(max(1. - r * r / (Rm * Rm), 0.)); vec3 di = vec3(1., .955, .88) * (.42 + .58 * mu) * 3.2;\nif (R > .05 && m > 0.) { vec2 g = e / R * 26.; di *= .93 + .14 * (vn(g + vec2(t * .06, 0.)) * .6 + vn(g * 2.3 - vec2(0., t * .09)) * .4) * sm(.05, .14, R); }\nreturn (di * m + vec3(1., .90, .74) * (.55 * Rm * Rm / (r * r + Rm * Rm * .7) + .10 * Rm / (r + Rm)) * (1. - m) * a) * sm(5.36, 5.42, p);\n}\nfloat roZ(float p){ return p < 6. ? .74 * exp(-5.0 * pow((6. - p) / .22, 1.55)) : .74 * exp(5.4 * (p - 6.) * sm(-.10, .16, p - 6.)); }          \nvec3 zemlya(vec2 q, float p, float t, inout vec3 nebo){\nif (p < 5.70) return vec3(0.); float ro = roZ(p); if (ro < uPx * 2.5) { float R = max(ro, uPx * 1.35), dd = length(q) / R, A = min(1., ro / (uPx * 1.35)); return vec3(.40, .64, 1.) * (exp(-dd * dd) * 3. + .05 * exp(-dd * .55)) * sm(5.752, 5.775, p) * max(A * A, .45); }\nfloat D = sqrt(1. + FO * FO / (ro * ro)); vec3 r = normalize(vec3(q, -FO)), O = vec3(0., 0., D), L = normalize(vec3(.86, .40, -.10)), col = vec3(0.); float b = dot(O, r), di = b * b - D * D + 1., bm = sqrt(max(D * D - b * b, 0.)), w = uPx * D / FO, m = sm(1. + w * .8, 1. - w * .8, bm);          \nnebo *= mix(1., .10, sm(.05, .5, ro));          \nif (m > 0.) {\nvec3 n = normalize(O + r * (-b - sqrt(max(di, 0.)))); const float cl = .66897, sl = .74329, ck = .987, sk = -.159;          \nvec3 v = vec3(ck * n.x + sk * n.y, -sk * n.x + ck * n.y, n.z), g = vec3(v.x, v.y * cl + v.z * sl, -v.y * sl + v.z * cl); float lo = atan(g.x, g.z), fi = asin(clamp(g.y, -1., 1.)), cf = max(cos(fi), .12); vec2 uv = vec2((lo - uZu) / 6.2831853 + .5, .5 - fi / 3.14159265);\nfloat nz = max(n.z, .12); vec2 dy = vec2(0., w * .9 / (3.14159265 * nz)), dx = vec2(min(w * .9 / (6.2831853 * cf * nz), dy.y * 1.1), 0.), uo = uv + vec2(t * .0011, 0.); float ld = log2(max(max(dx.x * 3072., dy.y * 1536.), 1e-4));          \nvec3 al = textureLod(uZa, uv, ld).rgb, ma = textureLod(uZb, uv, ld).rgb; al *= al * (.35 + .65 * al); float cd = textureLod(uZb, uo - r.xy * .0016, ld).r, nl = dot(n, L), nv = max(-dot(n, r), 0.); if (ro > .5 && cd > .02) { vec2 y = vec2(uo.x * 2., uo.y) * 900.; float n = vn(y) * .44 + vn(y * 2.3 + 3.1) * .30 + vn(y * 5.1) * .17 + vn(y * 11.7) * .09, k = sm(.5, 1.6, ro); cd = mix(cd, clamp((cd - (1. - n) * .42 * sm(1., .55, cd)) * 1.30, 0., 1.), k * sm(0., .10, cd)); }          \nvec3 T = L - n * nl; T = vec3(ck * T.x + sk * T.y, -sk * T.x + ck * T.y, T.z); T = vec3(T.x, T.y * cl + T.z * sl, -T.y * sl + T.z * cl); vec2 to = vec2((T.x * cos(lo) - T.z * sin(lo)) / (6.2831853 * cf), -T.y / (cf * 3.14159265)); float te = nl < -.12 ? 0. : textureLod(uZb, uo + to * .0085 / max(nl + .14, .14), ld).r;          \nvec3 su = mix(vec3(1., .40, .16), vec3(1., .97, .92), sm(-.02, .30, nl)), H = normalize(L - r); float dn = sm(-.10, .22, nl) * max(nl + .05, 0.), nh = max(dot(n, H), 0.), fr = .02 + .98 * pow(1. - max(dot(H, -r), 0.), 5.);\nvec3 gd = al * su * dn * 2.6 * (1. - .72 * te * sm(-.02, .2, nl)) + ma.b * su * sm(0., .14, nl) * (pow(nh, 260.) * 5. + pow(nh, 42.) * .50) * (1. + 14. * fr) * (1. - te) * .55; float yl = cd * (.80 + .20 * cd) - .16 * te * cd * sm(.55, .05, nl);\ncol = mix(gd, su * sm(-.12, .16, nl) * max(nl * .86 + .14, 0.) * 2.05 * max(yl, 0.), sm(.02, .92, cd) * .96); float og = ma.g * ma.g; if (ro > 1.1 && og > .0006 && nl < .03) { vec2 y = vec2(uv.x * 2. * cos((floor(fi * 40.) + .5) / 40.), uv.y) * 5200., i = floor(y); vec3 h = h3(vec3(i, 2.)); vec2 e = y - i - .5 - (h.xy - .5) * .6; vec2 y2 = y * 2.7 + 11., i2 = floor(y2); vec3 h2 = h3(vec3(i2, 5.)); vec2 e2 = y2 - i2 - .5 - (h2.xy - .5) * .6; float q = pow(h.z, 7.) * exp(-dot(e, e) * 15.) * 9. + pow(h2.z, 6.) * exp(-dot(e2, e2) * 15.) * 6.; og = mix(og, (og * .30 + sqrt(og) * .045) * (q + .12), sm(1.1, 2.6, ro)); }          \nfloat noch = sm(.03, -.16, nl), vo = 1. - nv;\ncol += noch * (sm(.22, .75, ro) * (vec3(1., .68, .34) * og * 1.9 + vec3(1., .88, .68) * og * og * 3.) * (1. - .82 * sm(.1, .8, cd)) + vec3(.0022, .0034, .0062) * (.5 + 8. * cd * cd + 2. * al.g));          \nif (noch > 0. && cd > .35) for (int j = 0; j < 2; j++) { float X = t * .55 + float(j) * .47, i = floor(X), f = X - i; vec3 a = h3(vec3(i, float(j) * 9. + 3., 5.)); vec2 e = n.xy - vec2(-.62 + .75 * a.x, -.75 + a.y); col += noch * sm(.35, .9, cd) * vec3(.62, .72, 1.) * exp(-dot(e, e) / .00026) * (exp(-f * 26.) + .8 * step(.13, f) * exp(-(f - .13) * 34.)) * .42 * step(.45, a.z); }          \ncol = col * (1. - vec3(.10, .22, .45) * vo * vo * sm(-.1, .3, nl)) + vec3(.16, .36, .92) * sm(-.14, .35, nl) * (.030 + .62 * vo * vo * vo);\nfloat pf = degrees(fi) - 67. - 2.5 * sin(lo * 2. + 1.); if (abs(pf) < 6.) { pf -= 2.6 * (vn(vec2(lo * 7., t * .05)) - .5) + 1.1 * (vn(vec2(lo * 19. + 3., t * .09)) - .5); float rv = sm(.27, .66, .65 * vn(vec2(lo * 3.1 + 9., t * .03)) + .35 * vn(vec2(lo * 11., t * .06))); col += noch * (pf < 0. ? exp(-pf * pf / .22) : exp(-pf / 1.4)) * rv * (.35 + .65 * vn(vec2(lo * 44. + t * .14, t * .21))) * vec3(.12, .55, .30) * .038 * (1. + 2. * vo); }          \n}\nfloat hh = max(bm - 1., 0.), nn = dot(normalize(O - r * b), L); vec3 at = (vec3(.22, .48, 1.) * exp(-hh / .0065) * .75 + vec3(.10, .26, .80) * exp(-hh / .018) * .20) * sm(-.16, .30, nn) + vec3(1., .42, .16) * exp(-hh / .006) * .30 * sm(-.20, -.02, nn) * sm(.16, 0., nn);          \ncol = col * m + at * (1. - m) * sm(uPx * 2., uPx * 30., ro); nebo *= 1. - m; col *= mix(2.6, 1., sm(.008, .16, ro));\nvec2 le = q - vec2(19., 11.5) * ro; float lr = max(ro * .273, uPx * .9), ll = dot(le, le) / (lr * lr); if (ll < 4.) nebo += vec3(.80, .77, .72) * sm(1.5, .7, ll) * (max(dot(vec3(le / lr, sqrt(max(1. - ll, 0.))), L), 0.) * 1.3 + .10) * sm(5.77, 5.80, p);          \nreturn col;\n}\nvec3 kosmos(vec2 q, float p, float t){\nvec3 g = vec3(0.); float ek; vec3 so = solnce(q, p, t, ek); if (p < 5.80) g = galaktika(q, p, t) * sm(5.80, 5.55, p); vec3 n = (dal(q, 11.) * sm(4.8, 5., p) * .8 + (p > 5.3 ? dal(q + 3.7, 23.) * sm(5.3, 5.6, p) * sm(6., 5.8, p) * .9 : vec3(0.)) + g) * (1. - .93 * ek), e = zemlya(q, p, t, n); return n + so + e;\n}\nfloat klub(vec2 P){ float a = .5, r = 0.; for (int i = 0; i < 4; i++) { float v = vn(P); r += a * mix(v, 1. - abs(2. * v - 1.), .38); P = vec2(P.x * 1.66 - P.y * 1.24, P.x * 1.24 + P.y * 1.66) + 3.7; a *= .52; } return r; }\nvec4 oblaka(vec2 q, float p, float t){\nfloat sil = sm(6.24, 6.42, p) * sm(6.82, 6.52, p); if (sil <= 0.) return vec4(0.); float X = (p - 6.2) * 7.5 + t * .010, f = fract(X), a = 0.; vec3 c = vec3(0.); vec2 dr = vec2(t * .010, t * .003);\nfor (int j = 0; j < 3; j++) { float y = float(j) + 1. - f, m = exp2(y * 1.25) * .42, id = floor(X) + float(j); vec2 P = q * m + dr * m + h3(vec3(id, 4., 9.)).xy * 37.; float w = vn(P * .8) * .62 + vn(P * 1.9 + 8.) * .38, n = klub(P * 1.7), d = w * .62 + n * .46;          \nfloat po = .66 - .40 * sil, pl = sm(po - .03, po + .24 + .20 * sm(1., 0., y), d) * sm(0., .55, y) * sm(3., 2.3, y), n2 = klub((P + vec2(-.085, .040)) * 1.7), sv = sm(-.15, 1.15, .42 + (n - n2) * 1.05 + (d - po) * .85); c += (1. - a) * pl * mix(vec3(.0075, .0100, .0155), vec3(.050, .064, .090), sv); a += (1. - a) * pl; }\nfloat pk = sm(6.36, 6.42, p) * sm(6.58, 6.50, p); c += (1. - a) * vec3(.006, .009, .014) * pk; a = mix(a, 1., pk); return vec4(c, a);\n}\nvec3 plyonka(vec3 x){ x *= 1.15; float mx = max(x.r, max(x.g, x.b)), m2 = mx * (2.51 * mx + .03) / (mx * (2.43 * mx + .59) + .14); vec3 a = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); a = clamp(.5 * a + .5 * x / max(mx, 1e-5) * m2, 0., 1.); return mix(a * 12.92, 1.055 * pow(a, vec3(1. / 2.4)) - .055, step(.0031308, a)); }\nvoid main(){vec2 c=vec2(gl_FragCoord.x,uKr.y-gl_FragCoord.y)*uKq.w-uKc,q=vec2(c.x,-c.y)*uKq.x;float p=uKq.y,t=uKq.z;vec2 s=log(1.+exp(min(vec2(-c.x,c.y)*uKs.xy,9.)*1.7))*.588;float f=exp(-uKs.z*(1.-exp(-1.15*dot(s,s))))*(1.-.85*uKs.w),n=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;\n#ifdef TUCHI\nvec4 b=oblaka(q,p,t);o=vec4(plyonka(b.rgb/max(b.a,1e-3)*f)*b.a,b.a);\n#else\no=vec4(plyonka(kosmos(q,p,t)*sm(4.56,4.94,p)*f)+n,1.);\n#endif\n}",V_KOS="void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.);}";
var F_SL=HEAD+"uniform sampler2D uTk;uniform vec2 uRz;out vec4 o;void main(){vec4 c=textureLod(uTk,gl_FragCoord.xy/uRz,0.);o=vec4(c.rgb+c.a*(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,c.a);}";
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
var SH=B5.SH={HEAD:HEAD,F_KOS:F_KOS,F_SL:F_SL,VUZ:VUZ,F_KOM:F_KOM,F_DVOR:F_DVOR,F_DOWN:F_DOWN,F_ALF:F_ALF,V_KOS:V_KOS,VSG:VSG};
/* зерно для сглаживания переходов: то же, что считал путь, но заранее */
var zr=null;SH.zerno=function(){if(!zr){zr=new Uint8Array(65536);for(var i=0,v;i<65536;i++){v=Math.sin((i&255)*127.1+(7+(i>>8))*311.7)*43758.5453;zr[i]=(v-Math.floor(v))*256;}}return zr;};
B5.progrev=function(gl){
var par=gl.getExtension("KHR_parallel_shader_compile"),n=0,q=null,zh=0,S=[[F_DOWN,V_KOS],[HEAD+F_KOS,V_KOS],[HEAD+F_DVOR,"#define DVOR\n"+VUZ+VSG],[HEAD+F_KOM,VUZ+VSG],[HEAD+"#define TUCHI\n"+F_KOS,V_KOS],[F_SL,V_KOS],[F_ALF,V_KOS]];
/* один шаг за кадр; возвращает true, когда всё собрано */
return function(dt){
if(n>=S.length)return true;zh+=dt;if(!zr){SH.zerno();return false;}if(!q){if(zh< .22)return false;var i,s;q={p:gl.createProgram(),s:[]};for(i=0;i<2;i++){s=gl.createShader(i?gl.FRAGMENT_SHADER:gl.VERTEX_SHADER);gl.shaderSource(s,i?S[n][0]:HEAD+S[n][1]);gl.compileShader(s);gl.attachShader(q.p,s);q.s.push(s);}gl.linkProgram(q.p);zh=0;return false;}
if(zh<3&&(par?!gl.getProgramParameter(q.p,par.COMPLETION_STATUS_KHR):zh< .5))return false;
gl.getProgramParameter(q.p,gl.LINK_STATUS);q.s.forEach(function(s){gl.deleteShader(s);});gl.deleteProgram(q.p);q=null;zh=0;return++n>=S.length;
};
};
})();
;
window.__b5.go(152);
