/* sys.baby · живой мир Born */
/* Форма руки получена из модели generic-hand, WebXR Input Profiles, MIT License, Copyright (c) 2019 Amazon. */
(function(){var s=document.createElement("style");s.id="b-ladoshka";s.textContent="html .win.has-lad{isolation:isolate;background:#140c08!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}.lad{position:absolute;inset:0;z-index:-1;overflow:hidden;border-radius:inherit;pointer-events:none;contain:strict;background:#1a0f0a}.lad-glub{position:absolute;right:0;top:0;width:100%;height:100%;object-fit:cover;object-position:100% 0}.lad-k{position:absolute;inset:0;width:100%;height:100%}.lad-r,.lad-sled{position:absolute;right:26px;top:34px;width:292px;aspect-ratio:4/5}.lad-r{transition:transform .62s cubic-bezier(.22,.8,.2,1),opacity .35s ease;will-change:transform;transform-origin:50% 90%}.lad.is-scr .lad-r,.lad.is-scr .lad-sled{opacity:.14}.lad-d{position:absolute;inset:0;animation:ladDyh 6.4s ease-in-out infinite alternate;transform-origin:50% 100%}.lad-s{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .52s ease .12s}.lad-s.on{opacity:1;transition:opacity .36s ease}.lad-sled{opacity:0;transition:opacity 5.5s ease .3s}.lad-sled.on{opacity:1;transition:opacity .4s}@keyframes ladDyh{from{transform:translate3d(0,2px,0) rotate(-.6deg)}to{transform:translate3d(0,-3px,0) rotate(.7deg)}}html .win.has-lad .near-card>.near-lead{margin-bottom:var(--lad-g,64px)}html .win.has-lad .near-info{padding-bottom:0}html .win.has-lad .chat-head .who,html .win.has-lad .chat-head .st,html .win.has-lad .near-card>.near-title,html .win.has-lad .near-card>.near-lead{color:#fff3e6;text-shadow:0 0 .9em rgba(30,14,6,.75),0 0 .3em rgba(30,14,6,.6)}html:is([data-reduced=\"on\"],[data-anim=\"paused\"]) .lad-d{animation:none}@media (prefers-reduced-motion:reduce){.lad-d{animation:none}.lad-r,.lad-s,.lad-sled{transition:none}}@media (max-width:620px){html .win.has-lad{--lad-g:40px}.lad-r,.lad-sled{right:-6px;top:30px;width:222px}html .win.has-lad .chat-id .st{max-width:172px}}";document.head.appendChild(s);})();
window.SB_LADOSHKA=sbBorn.adresa({"glub":"@r-1b0b049e9f.webp","kapli":"@r-78c093ae08.webp","sled":"@r-2698b17b87.webp","ruka":["@r-2a8fa999e3.webp","@r-6fa66acf23.webp","@r-82a20898a8.webp","@r-8e545ea76a.webp"]});
(function(){
"use strict";
var A=window.SB_LADOSHKA;if(!A)return;
var tiho=function(){var h=document.documentElement;return h.getAttribute("data-reduced")==="on"||h.getAttribute("data-anim")==="paused"||(window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches);};
function kar(src,c){var i=new Image();i.alt="";i.decoding="async";i.draggable=false;i.className=c;i.src=src;return i;}
window.sbLadoshka=function(node){
if(!node||node.__lad)return;node.__lad=1;
var g=document.createElement("div");g.className="lad";g.setAttribute("aria-hidden","true");
var gl=kar(A.glub,"lad-glub"),r=document.createElement("div"),d=document.createElement("div"),R=[],i;r.className="lad-r";d.className="lad-d";
var sl=kar(A.sled,"lad-sled");for(i=0;i<4;i++){R.push(kar(A.ruka[i],"lad-s"));d.appendChild(R[i]);}
var cv=document.createElement("canvas"),kp=kar(A.kapli,""),mk=document.createElement("canvas"),ctx,mc,W=0,H=0,k=1;cv.className="lad-k";
r.appendChild(d);g.appendChild(gl);g.appendChild(sl);g.appendChild(r);g.appendChild(cv);node.insertBefore(g,node.firstChild);node.classList.add("has-lad");
var s=-1,tm=0,wiped=false,raf=0,last=0,lx=null,ly=0;
function st(n){if(n===s)return;s=n;R.forEach(function(e,j){e.classList.toggle("on",j===n);});sl.classList.toggle("on",n===3);}
function ris(){if(!ctx)return;ctx.globalCompositeOperation="source-over";ctx.clearRect(0,0,W,H);var q=Math.max(W/kp.naturalWidth,H/kp.naturalHeight),w=kp.naturalWidth*q,h=kp.naturalHeight*q;ctx.drawImage(kp,W-w,0,w,h);
if(wiped){ctx.globalCompositeOperation="destination-out";ctx.drawImage(mk,0,0,W,H);}}
function mera(){var w=node.clientWidth,h=node.clientHeight;if(!w||!h||!kp.naturalWidth)return;k=Math.min(window.devicePixelRatio||1,1.5);var nw=Math.round(w*k),nh=Math.round(h*k);if(nw===W&&nh===H)return;W=cv.width=nw;H=cv.height=nh;mk.width=Math.ceil(w/3);mk.height=Math.ceil(h/3);ctx=cv.getContext("2d");mc=mk.getContext("2d");wiped=false;ris();}
function kadr(t){raf=0;if(!wiped||!node.isConnected)return;if(t-last>45){last=t;mc.globalCompositeOperation="destination-out";mc.fillStyle="rgba(0,0,0,.022)";mc.fillRect(0,0,mk.width,mk.height);if(--wiped.n<=0){wiped=false;mc.clearRect(0,0,mk.width,mk.height);}ris();}if(wiped)raf=requestAnimationFrame(kadr);}
function teret(x,y){if(!mc||tiho())return;var X=x/3,Y=y/3,a=lx===null?X:lx,b=ly;if(lx===null)b=Y;mc.globalCompositeOperation="source-over";var n=Math.min(12,Math.max(1,Math.ceil(Math.hypot(X-a,Y-b)/3))),j,p,q,z;
for(j=1;j<=n;j++){p=a+(X-a)*j/n;q=b+(Y-b)*j/n;z=mc.createRadialGradient(p,q,0,p,q,8.5);z.addColorStop(0,"rgba(0,0,0,.34)");z.addColorStop(.6,"rgba(0,0,0,.22)");z.addColorStop(1,"rgba(0,0,0,0)");mc.fillStyle=z;mc.fillRect(p-9,q-9,18,18);}
lx=X;ly=Y;wiped={n:190};if(!raf)raf=requestAnimationFrame(kadr);}
function tyan(x,y){var b=r.getBoundingClientRect(),w=node.getBoundingClientRect(),dx=x-(b.left-w.left+b.width*.5),dy=y-(b.top-w.top+b.height*.38),l=Math.hypot(dx,dy)||1,m=Math.min(l*.10,22);r.style.transform="translate3d("+(dx/l*m).toFixed(1)+"px,"+(dy/l*m*.6).toFixed(1)+"px,0) rotate("+(Math.max(-1,Math.min(1,dx/220))*5).toFixed(2)+"deg)";return l<b.width*.52;}
function pokoj(){r.style.transform="";st(tiho()?2:2);}
function hlopok(){clearTimeout(tm);if(tiho()){st(3);tm=setTimeout(pokoj,1400);return;}st(1);tm=setTimeout(function(){st(3);tm=setTimeout(pokoj,1700);},300);}
node.addEventListener("pointermove",function(e){var w=node.getBoundingClientRect(),x=e.clientX-w.left,y=e.clientY-w.top;if(e.pointerType==="mouse"||y<240)teret(x,y);if(tiho())return;var bl=tyan(x,y);if(e.pointerType==="mouse"&&!tm0)st(bl?3:2);},{passive:true});
var tm0=0;
node.addEventListener("pointerdown",function(e){var w=node.getBoundingClientRect();lx=null;if(tyan(e.clientX-w.left,e.clientY-w.top)&&!e.target.closest("button,a,input,textarea")){tm0=1;hlopok();setTimeout(function(){tm0=0;},900);}},{passive:true});
node.addEventListener("pointerleave",function(){lx=null;clearTimeout(tm);pokoj();});
node.addEventListener("scroll",function(e){if(e.target.classList&&e.target.classList.contains("chat-msgs"))g.classList.toggle("is-scr",e.target.scrollTop>34);},{passive:true,capture:true});
node.addEventListener("click",function(e){if(e.target.closest("#chatSend"))hlopok();});
node.addEventListener("keydown",function(e){if(e.key==="Enter"&&!e.shiftKey&&e.target.id==="chatText"&&e.target.value.trim())hlopok();},true);
kp.addEventListener("load",mera);if(kp.complete)mera();if(window.ResizeObserver)new ResizeObserver(mera).observe(node);else window.addEventListener("resize",mera);
if(tiho())st(2);else{st(0);setTimeout(function(){st(1);},420);setTimeout(function(){st(3);},980);setTimeout(function(){if(!tm0)st(2);},2700);}
};
})();
