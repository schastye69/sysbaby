# patch13: the city keeps time (night, dawn, Friday) and the shared plumbing the six new mechanics use:
# duel modes, result hooks, NPC calls that walk up to you, NPC-vs-NPC bouts, extra lines over heads,
# in the spotlight and in dossiers. Mechanic 1 — Следы: who opened whose dossier tonight.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch13' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)

# ---------- tuning constants live at the very top of the game script ----------
R("{\nconst $=s=>document.querySelector(s);","""{
/* ---------- TUNE: стартовые значения механик, подбираются игрой ---------- */
var NIGHT_MS=20*60e3,WEEK_NIGHTS=7,NEWBIE_FIGHTS=5;
var TRAIL_MERGE_MS=2*60e3,TRAIL_TOAST_MS=30e3,TRAIL_NPC_MS=[60e3,180e3],TRAIL_BIZ_W=3,TRAIL_NPC_NPC=.3;
/*TUNE-END*/
const $=s=>document.querySelector(s);""")

# ---------- name tag: one function draws the name and every line under it ----------
R("""const w=e.nw||(e.nw=ctx.measureText(e.name).width);ctx.globalAlpha=.9;ctx.shadowColor='rgba(0,0,0,.9)';ctx.shadowBlur=8;ctx.fillStyle=hc;ctx.save();ctx.translate(X-w/2-4,Y-4);ctx.rotate(Math.PI/4);ctx.fillRect(-2,-2,4,4);ctx.restore();
  ctx.fillStyle=e.isMe?'#f2ece2':'rgba(242,236,226,.86)';ctx.fillText(e.name,X+5,Y);{const bb=BNT(e.isMe?(ST.ws||0):(e.ws||0));if(bb){ctx.font='500 8.5px Inter,sans-serif';ctx.fillStyle='rgba(241,211,154,.95)';try{ctx.letterSpacing='2.5px'}catch(_){}ctx.fillText('НАГРАДА '+bb,X+3,Y+14);try{ctx.letterSpacing='0px'}catch(_){}ctx.font='300 11.5px Inter,sans-serif'}}""",
  "drawTag(e,X,Y,hc);")
# result note can name why the fight happened
R("L.style.top=cl(Yt-8,70,innerHeight-430)+'px'","L.style.top=cl(Yt-8,70,innerHeight-Math.max(430,L.offsetHeight+130))+'px'")
R("d.forced==='hunt'?'Охота за головой. '","d.forced==='hunt'?((d.m&&d.m.why)||'Охота за головой.')+' '")

CSS=r"""<style>/* patch13 */
#loc span{display:block}
body:has(.panel.on:not(#intro)) #ann,body.spoton #ann{opacity:0!important}
#spot .sx{margin-top:12px;font:500 9.5px Inter,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:rgba(242,236,226,.62)}
#spot .sx+.sx{margin-top:7px}
.tl.rd li{border-left-color:rgba(242,236,226,.28)!important;color:rgba(242,236,226,.78)}
.tl.rd li b{font-weight:400;color:#f2ece2}
#dos .nb{font:300 12.5px/1.6 Inter,sans-serif;color:rgba(242,236,226,.5);margin:8px 0 0}
</style>
</head>"""
R('</head>',CSS)

JS=r"""
/* ---------- patch13: ночь и рассвет · общие механизмы · следы ---------- */
/* Состояние города — один объект, чтобы потом перенести на сервер. */
var CITY={night:1,t:0,abs:0,trails:[],seen:{},lostTo:{},st:{},nextRead:rnd(...TRAIL_NPC_MS)};
var DAWNH=[],RESH=[],TAGH=[],SPOTH=[],DOSH=[],NIGHTH=[],BIZH=[];
function SS(e){const k=e.isMe?'me':e.id;return CITY.st[k]||(CITY.st[k]={})}
function byId(id){return id==='me'?me:E.find(x=>x.id===id)}
function entOf(a){return E.find(x=>x.data&&x.data.ai===a)}
function fights(e){if(e.isMe)return(ST.w||0)+(ST.l||0)+(ST.d||0);const[a,b]=String(e.rec).split('–').map(Number);return(a||0)+(b||0)}
function newbie(e){return fights(e)<NEWBIE_FIGHTS}
function onPlaza(e){return e.isMe?(started&&!document.hidden):true}
function nightFrac(){return CITY.t/NIGHT_MS}
function isFriday(n){return(n??CITY.night)%WEEK_NIGHTS===0}
function clockStr(){const m=Math.floor(22*60+nightFrac()*8*60)%(24*60);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
function ago(t){const m=Math.floor((CITY.abs-t)/60e3);return m<1?'только что':m<60?m+' мин назад':Math.floor(m/60)+' ч назад'}
function plural(n,a,b,c){const k=n%100,j=n%10;return k>10&&k<20?c:j===1?a:j>=2&&j<=4?b:c}
function locTxt(){const el=$('#loc span');if(el)el.innerHTML=`<i></i>площадь · ${isFriday()?'пятница':'ночь '+CITY.night} · ${clockStr()}`}
function bizWith(e){return BIZH.some(f=>{try{return f(e)}catch(_){return false}})}
BIZH.push(e=>CITY.lostTo[e.id]===CITY.night);
let cityLast=Date.now();
setInterval(()=>{const n=Date.now(),dt=(n-cityLast)*DEMOX;cityLast=n;if(!started)return;CITY.t+=dt;CITY.abs+=dt;if(onPlaza(me))CITY.seen[CITY.night]=1;
 NIGHTH.forEach(f=>{try{f(dt)}catch(err){console.warn(err)}});let k=0;while(CITY.t>=NIGHT_MS&&k++<8)dawn();locTxt()},250);
function dawn(){CITY.t=Math.max(0,CITY.t-NIGHT_MS);CITY.night++;const subs=[];DAWNH.forEach(f=>{try{const r=f();if(r)subs.push(r)}catch(err){console.warn(err)}});
 announce('РАССВЕТ',subs.length?subs.join(' · '):(isFriday()?'пятница · сегодня все бои во тьме':'ночь '+CITY.night+' · следы стёрты'),1);locTxt()}

/* режим боя: имя, долг, Хроника, тьма — всё едет в duel.m */
var NEXTM=null;
function startDuelM(o,stake,m,forced){NEXTM=m||{};startDuel(o,stake,forced)}
{const _sd=startDuel;startDuel=function(o,stake,forced){if(BOUT)boutEnd(true);const m=NEXTM||{};NEXTM=null;_sd(o,stake,forced);if(duel&&duel.opp===o){duel.m=m;if(!forced){const s=SS(me);s.calls=(s.calls||0)+1;if(CITY.trails.some(t=>t.by==='me'&&t.of===o.id&&t.full))s.callsRead=(s.callsRead||0)+1}}}}
function fireRes(win,lose,m,draw,d){RESH.forEach(f=>{try{f(win,lose,m,draw,d)}catch(err){console.warn(err)}})}
{const _se=settle;settle=function(d,res){const P=_se(d,res),m=d.m||(d.m={});m.pay=m.pay||[];m.notes=m.notes||[];const o=d.opp;fireRes(res==='l'?o:me,res==='l'?me:o,m,res==='d',d);return P}}
{const _ph=payHTML;payHTML=function(d,res,P,o){let h=_ph(d,res,P,o);const m=d.m||{};
 (m.pay||[]).forEach(([t,v])=>h+=`<div class="lab bt"><span>${esc(t)}</span><span>${v>0?'+':v<0?'−':''}${Math.abs(v)}</span></div>`);(m.notes||[]).forEach(t=>h+=`<p class="note">${esc(t)}</p>`);return h}}
RESH.push((w,l,m,draw)=>{if(!draw&&w===me&&!l.isMe)CITY.lostTo[l.id]=CITY.night});

/* над головой: имя и строки под ним */
function tagName(e){return{t:e.name,dim:false}}
function tagLines(e){const L=[],bb=BNT(e.isMe?(ST.ws||0):(e.ws||0));if(bb)L.push(['НАГРАДА '+bb,'rgba(241,211,154,.95)']);
 TAGH.forEach(f=>{const r=f(e);if(r)(Array.isArray(r[0])?r:[r]).forEach(x=>L.push(x))});return L}
function drawTag(e,X,Y,hc){const N=tagName(e);ctx.font='300 11.5px Inter,sans-serif';const w=ctx.measureText(N.t).width;
 ctx.globalAlpha=.9;ctx.shadowColor='rgba(0,0,0,.9)';ctx.shadowBlur=8;ctx.fillStyle=hc;ctx.save();ctx.translate(X-w/2-4,Y-4);ctx.rotate(Math.PI/4);ctx.fillRect(-2,-2,4,4);ctx.restore();
 ctx.fillStyle=N.dim?'rgba(242,236,226,.4)':e.isMe?'#f2ece2':'rgba(242,236,226,.86)';ctx.fillText(N.t,X+5,Y);
 let y=Y+14;for(const[t,c,it,gl]of tagLines(e)){ctx.font=it?'italic 300 10.5px Inter,sans-serif':'500 8.5px Inter,sans-serif';try{ctx.letterSpacing=it?'0px':'2.5px'}catch(_){}ctx.fillStyle=c;ctx.fillText(t,X+3,y);if(gl==='chain'){const tw=ctx.measureText(t).width,x0=X+3-tw/2-24;ctx.save();ctx.strokeStyle=c;ctx.lineWidth=.8;for(let k=0;k<3;k++){ctx.beginPath();ctx.ellipse(x0+k*6,y-3,3.4,1.9,0,0,TAU);ctx.stroke()}ctx.restore()}y+=13}
 try{ctx.letterSpacing='0px'}catch(_){}ctx.font='300 11.5px Inter,sans-serif'}
/* Прожектор и досье принимают строки от механик */
{const _sh=spotHTML;spotHTML=function(e){let h=_sh(e);SPOTH.forEach(f=>{const r=f(e);if(r)(Array.isArray(r[0])?r:[r]).forEach(x=>h+=`<div class="sx"${x[1]?` style="color:${x[1]}"`:''}>${x[0]}</div>`)});return h}}
{const _od=openDos;openDos=function(e){_od(e);const d=$('#dos'),b=d.querySelector('.btns');if(b)DOSH.forEach(f=>{const r=f(e);if(!r)return;b.insertAdjacentHTML('beforebegin',r.h||r);if(r.bind)r.bind()})}}

/* NPC подходит сам и вызывает: охота, долг, имя, Хроника, заказ */
function approach(h,cb,dist){const[X1,D1]=i2w(me.x,me.y),[X2,D2]=i2w(h.x,h.y),dd=Math.hypot(X2-X1,D2-D1)||1,q=dist||1.4;let p=w2i(X1+(X2-X1)/dd*q,D1+(D2-D1)/dd*q),k=0;
 while(!ok(p[0],p[1])&&k++<20)p=[p[0]+(me.x-p[0])*.15,p[1]+(me.y-p[1])*.15];h.tx=p[0];h.ty=p[1];let done=0;const go=()=>{if(done)return;done=1;cb()};h.onArrive=go;setTimeout(go,9000)}
function freeNPC(e){return!!e&&!e.isMe&&!!e.data&&!e.data.noFight&&!e.inj&&!e.busy&&!(duel&&duel.opp===e)&&!(BOUT&&(BOUT.a===e||BOUT.b===e))}
function calmMe(){return started&&!duel&&!SPOT&&!HUNTING&&!BOUT&&!document.querySelector('.panel.on:not(#intro)')&&canFight()&&onPlaza(me)}
function npcCall(h,o){if(!calmMe()||!freeNPC(h))return false;readBeforeCall(h);HUNTING=h;h.busy=true;say(h,o.say1||pick(['Эй. Ты.','Стой.','Вот ты где.']),2200);
 approach(h,()=>{if(duel||!started||!canFight()){h.busy=false;HUNTING=null;o.fail&&o.fail();return}faceTo(h,me.x,me.y);say(h,o.say2||'Есть разговор.',3200);setTimeout(()=>callPanel(h,o),1300)});return true}
function callPanel(h,o){if(duel){h.busy=false;HUNTING=null;return}closeSpot();document.querySelectorAll('.panel.on:not(#intro)').forEach(x=>x.classList.remove('on'));
 const t=$('#terms'),cap=Math.max(0,Math.min(WALLET,purse(h))),opts=o.stakes?o.stakes.filter(v=>v<=cap):null;let st=Math.min(o.stake||0,cap);
 const r=()=>{t.innerHTML=`<h3>${esc(h.name)}</h3><p class="sub">${esc(o.sub||'вызывает тебя')}</p>${o.big?`<div class="stk"><b>${o.big}</b><small>${esc(o.bigSub||'')}</small></div>`:`<div class="stk"><b>${st}</b><small>${st?'ставка · жетонов':'без ставки'}</small></div>`}
 ${opts&&opts.length>1?`<div class="stkr">${opts.map(v=>`<button class="sv${v===st?' sel':''}" data-v="${v}">${v||'БЕЗ'}</button>`).join('')}</div>`:''}
 ${(o.lines||[]).map(([a,b,c])=>`<div class="lab${c?' '+c:''}"><span>${esc(a)}</span><span>${esc(b)}</span></div>`).join('')}
 <p class="note">${esc(o.note||'')}</p><div class="btns"><button class="go" id="tGo">${esc(o.acc||'Принять')}</button>${o.noRefuse?'':`<button class="b" id="tX">${esc(o.ref||'Уклониться')}</button>`}</div>`;
 t.querySelectorAll('.sv').forEach(x=>x.onclick=()=>{st=+x.dataset.v;try{tick()}catch(_){}r()});
 $('#tGo').onclick=()=>{t.classList.remove('on','lock');HUNTING=null;if(o.accept)o.accept(st);startDuelM(h,st,Object.assign({},o.m||{}),'hunt')};
 if($('#tX'))$('#tX').onclick=()=>{t.classList.remove('on','lock');h.busy=false;HUNTING=null;if(o.refuse)o.refuse()}};
 r();t.classList.toggle('lock',!!o.noRefuse);t.classList.add('on');sfx('boom');hap2([50,80,50])}
addEventListener('keydown',ev=>{if(ev.key==='Escape'&&$('#terms').classList.contains('lock')&&$('#terms').classList.contains('on'))ev.stopImmediatePropagation()},true);
/* бой двух NPC на площади */
var BOUT=null;
function bStr(e){const[w,l]=String(e.rec).split('–').map(Number);return .3+(w+1)/(w+l+2)+(e.ws||0)*.03}
function npcBout(a,b,m){if(BOUT||duel||!freeNPC(a)||!freeNPC(b))return false;readBeforeCall(a,b);a.busy=b.busy=true;
 const fix=p=>{let k=0;while(!ok(p[0],p[1])&&k++<30){p[0]+=(760-p[0])*.1;p[1]+=(780-p[1])*.1}return p},mx=cl((a.x+b.x)/2,460,1200),my=cl((a.y+b.y)/2,700,850),p1=fix([mx-60,my]),p2=fix([mx+60,my]);
 a.tx=p1[0];a.ty=p1[1];b.tx=p2[0];b.ty=p2[1];BOUT={a,b,m:m||{},t0:Date.now()};say(a,(m&&m.say)||'Ты и я. Сейчас.',2600);
 const wait=()=>{if(!BOUT||BOUT.a!==a)return;if((a.tx==null&&b.tx==null)||Date.now()-BOUT.t0>12000)boutRun();else setTimeout(wait,200)};setTimeout(wait,300);return true}
async function boutRun(){const B=BOUT;if(!B||B.run)return;B.run=1;const{a,b}=B;a.tx=b.tx=null;a.view=b.view='side';a.dir=a.x<b.x?1:-1;b.dir=-a.dir;faceTo(a,b.x,b.y);faceTo(b,a.x,a.y);a.anim={m:'guard'};b.anim={m:'guard'};
 E.forEach(w=>{if(w!==a&&w!==b&&!w.isMe&&!w.busy)faceTo(w,(a.x+b.x)/2,a.y)});setTimeout(()=>{const w=E.find(x=>!x.isMe&&x!==a&&x!==b&&!x.busy);if(w)say(w,'Бой! Смотрите.',2200)},900);
 const aw=Math.random()<bStr(a)/(bStr(a)+bStr(b));
 for(let i=0;i<5;i++){if(BOUT!==B)return;const at=i%2?b:a,df=at===a?b:a,z=Math.floor(Math.random()*5),hit=Math.random()<((at===a)===aw?.62:.4);
  at.anim={m:'strike',z,t:0,dur:.46};df.anim={m:'block',z:Math.min(z,3),t:0,dur:.6};await sleep(230);if(BOUT!==B)return;
  if(hit){df.anim={m:'hit',z,t:0,dur:.55};burst(df,z,'255,240,220',8);snd('hit')}else{burst(df,z,'190,235,230',5);snd('block')}
  await sleep(650);if(BOUT!==B)return;at.anim={m:'guard'};df.anim={m:'guard'};await sleep(320)}
 if(BOUT===B)boutEnd(false,aw)}
function boutEnd(instant,aw){const B=BOUT;if(!B)return;BOUT=null;const{a,b,m}=B;if(aw==null)aw=Math.random()<bStr(a)/(bStr(a)+bStr(b));const win=aw?a:b,lose=aw?b:a;
 recAdd(win,true);recAdd(lose,false);injure(lose,8+Math.floor(Math.random()*6),0,win,Math.floor(Math.random()*5),false);
 if(!instant){lose.anim={m:'down',t:0,dur:1.1};setTimeout(()=>{win.anim={m:'relax'};say(win,pick(['Ещё кто-нибудь?','Хроника видела.','Запишите.']),2600)},700);setTimeout(()=>[a,b].forEach(e=>{if(!(duel&&duel.opp===e)){e.anim=null;e.busy=false;e.wait=rnd(2,5)}}),3200)}
 else[a,b].forEach(e=>{e.anim=null;e.busy=false});fireRes(win,lose,m,false,null)}

/* ---------- механика 1: СЛЕДЫ ---------- */
var READH={vesna:1,kaito:1,mei:1,lucia:0,oskar:0,amara:0};   /* 1 — читает полностью перед вызовом, 0 — заглядывает мельком */
var TRT={};
function trail(by,of,full){if(!by||!of||by===of)return;const T=CITY.trails,t=CITY.abs,bi=by.isMe?'me':by.id,oi=of.isMe?'me':of.id;let L=null;
 for(let i=T.length-1;i>=0;i--)if(T[i].by===bi&&T[i].of===oi){L=T[i];break}
 if(L&&t-L.t<TRAIL_MERGE_MS){L.t=t;L.full=L.full||!!full}else T.push({by:bi,of:oi,t,full:!!full});
 if(of.isMe&&!by.isMe&&started&&!duel&&onPlaza(me)&&Date.now()-(TRT[bi]||0)>TRAIL_TOAST_MS){TRT[bi]=Date.now();toast(`${by.name} читает твоё досье`,3200);if(!by.busy)faceTo(by,me.x,me.y)}}
function readsOf(of){const oi=of.isMe?'me':of.id,M={};for(const t of CITY.trails)if(t.of===oi){const r=M[t.by]||(M[t.by]={by:t.by,n:0,last:0,full:false});r.n++;r.last=Math.max(r.last,t.t);r.full=r.full||t.full}
 return Object.values(M).sort((a,b)=>b.last-a.last)}
function readBeforeCall(h,target){const t=target||me;trail(h,t,!!READH[h.id]);const s=SS(h);s.calls=(s.calls||0)+1;if(READH[h.id])s.callsRead=(s.callsRead||0)+1}
{const _hu=hunt;hunt=function(h,b){readBeforeCall(h);return _hu(h,b)}}
{const _os=openSpot;openSpot=function(e){_os(e);if(SPOT===e)trail(me,e,false)}}
DOSH.push(e=>{if(!e.isMe)trail(me,e,true);return null});
DOSH.push(e=>{const L=readsOf(e);if(!e.isMe&&!L.length)return null;
 const li=L.map(r=>{const w=r.by==='me'?'Ты':byId(r.by).name;return`<li><b>${esc(w)}</b> · ${r.n} ${plural(r.n,'раз','раза','раз')} · ${ago(r.last)}${r.full?'':' · мельком'}</li>`}).join('');
 return`<div class="lab"><span>Сегодня читали</span><span>до рассвета</span></div>${L.length?`<ul class="tl rd">${li}</ul>`:'<p class="nb">Пока никто.</p>'}`});
SPOTH.push(e=>{const r=readsOf(me).find(x=>x.by===e.id);return r?[`Читал твоё досье: ${r.n} ${plural(r.n,'раз','раза','раз')} сегодня`,'rgba(242,236,226,.75)']:null});
NIGHTH.push(dt=>{CITY.nextRead-=dt;if(CITY.nextRead>0)return;CITY.nextRead=rnd(...TRAIL_NPC_MS);
 const npcs=E.filter(e=>!e.isMe&&e.data&&!(duel&&duel.opp===e));if(!npcs.length)return;
 if(Math.random()<TRAIL_NPC_NPC){const a=pick(npcs),b=pick(npcs.filter(x=>x!==a));if(b)trail(a,b,Math.random()<.5);return}
 const w=npcs.map(e=>bizWith(e)?TRAIL_BIZ_W:1);let r=Math.random()*w.reduce((x,y)=>x+y,0),i=0;for(;i<w.length-1;i++){r-=w[i];if(r<=0)break}trail(npcs[i],me,Math.random()<.6)});
DAWNH.push(()=>{CITY.trails=[];return''});
{const _ml=meLines;meLines=function(){const L=_ml(),s=SS(me);if((s.calls||0)>=3){const k=(s.callsRead||0)/s.calls;if(k>=.99)L.push('Читает досье соперника перед каждым вызовом.');else if(k<.34)L.push('Вызывает, не читая.')}return L}}
{const _nl=npcLines;npcLines=function(a){const L=_nl(a),e=entOf(a);if(e)L.push(READH[e.id]?'Читает досье соперника перед каждым вызовом.':'Вызывает, не читая.');return L}}
locTxt();
"""
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
open(P,'w').write(s);print('patched',len(s))
