# patch27: ТЗ-2 · 8 — Делить или забрать. Союз двух на неделю, общий банк, в пятницу на рассвете — тайный выбор.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch27' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)

R("/*TUNE-END*/","""var ALLY_WIN=20,ALLY_PICK_S=60,ALLY_NEAR_M=6,ALLY_OFFER_AT=[.2,.6],ALLY_COL='rgba(176,214,196,.85)';
/* склонность забрать банк по характеру; в расчёт идёт и история досье (кто предавал — предаёт), и то, предавал ли ты */
var ALLY_BETRAY={vesna:.2,kaito:.5,oskar:.7,mei:.3,lucia:.4,amara:.15};
var ALLY_SEED={vesna:[4,4,0],kaito:[5,3,2],oskar:[3,1,2],mei:[2,2,0],lucia:[3,2,1],amara:[1,1,0]};   /* союзов · делил · предал — до начала демо */
var ALLY_INS={vesna:'Весной'},ACC_N={vesna:'Весну'};   /* творительный падеж: «союз с Весной»; латинские имена не склоняются */
/*TUNE-END*/""")

CSS=r"""<style>/* patch27 */
#terms .ach{display:flex;gap:0;margin:26px 0 0}
#terms .ach button{flex:1;background:none;border:0;border-top:1px solid rgba(242,236,226,.2);padding:22px 0 18px;font:100 34px/1 Inter,sans-serif;color:rgba(242,236,226,.8);cursor:pointer;transition:color .2s,border-color .2s}
#terms .ach button small{display:block;margin-top:10px;font:500 8.5px Inter,sans-serif;letter-spacing:.3em;color:rgba(242,236,226,.4);text-transform:uppercase}
#terms .ach button.sh:hover,#terms .ach button.sh.sel{color:#b0d6c4;border-top-color:#b0d6c4}
#terms .ach button.tk:hover,#terms .ach button.tk.sel{color:#ff8f7a;border-top-color:#ff8f7a}
#terms .ach button+button{margin-left:24px}
#terms .bank{font:100 64px/1 Inter,sans-serif;color:#f2ece2;margin:20px 0 4px;font-variant-numeric:tabular-nums}
</style>
</head>"""
R('</head>',CSS)

JS=r"""
/* ---------- patch27: ДЕЛИТЬ ИЛИ ЗАБРАТЬ ---------- */
/* Союз — один объект; один союз на человека одновременно. */
CITY.ally=null;CITY.allyOffer={};
function allyOf(e){const A=CITY.ally;if(!A)return null;const k=key(e);return A.a===k?byId(A.b):A.b===k?byId(A.a):null}
function allied(x,y){return!!x&&!!y&&allyOf(x)===y}
function accN(e){return e.isMe?e.name:(ACC_N[e.id]||e.name)}
function insName(e){return e.isMe?'тобой':(ALLY_INS[e.id]||e.name)}
function allyUntil(n){let f=n+1;while(!isFriday(f))f++;return f}   /* до рассвета после ближайшей пятницы (если союз заключён в пятницу — до следующей) */
function aHist(e){const s=SS(e),b=e.isMe?[0,0,0]:(ALLY_SEED[e.id]||[0,0,0]);return[b[0]+(s.alN||0),b[1]+(s.alS||0),b[2]+(s.alB||0)]}
function aHistTxt(e){const[n,sh,b]=aHist(e);return n?`Союзов: ${n} · ${gw(e,'Делил','Делила')}: ${sh} · ${gw(e,'Предал','Предала')}: ${b}`:'Союзов не было'}
function betrayP(e){const[n,,b]=aHist(e),base=ALLY_BETRAY[e.id]??.35,hist=n?b/n:base,[mn,,mb]=aHist(me);return cl((base+hist)/2+(mb?.25*mb/mn:0),0,.95)}
function acceptP(e){const[mn,,mb]=aHist(me);return cl(.8-(mn?mb/mn*.6:0)-(newbie(me)?.25:0),.08,.9)}
function allyStart(x,y){CITY.ally={a:key(x),b:key(y),since:CITY.night,until:allyUntil(CITY.night),bank:0};[x,y].forEach(e=>{const s=SS(e);s.alN=(s.alN||0)+1});if(SPOT)openSpot(SPOT)}
/* СОЮЗ — в Прожекторе */
S2H.push({k:'ally',lab:e=>{if(!e.data||e.data.noFight)return null;const p=allyOf(me);if(p===e)return['СОЮЗ ДО ПЯТНИЦЫ','',true];if(p)return null;
 if(allyOf(e))return['УЖЕ В СОЮЗЕ','',true];if((CITY.allyAsk||{})[e.id]===CITY.night)return['ОТКАЗАЛ'+(gw(e,'','А')),'',true];return['СОЮЗ','']},on:e=>allyPanel(e,false)});
function allyPanel(e,fromNpc){closeSpot();document.querySelectorAll('.panel.on:not(#intro)').forEach(x=>x.classList.remove('on'));const t=$('#terms');
 t.innerHTML=`<h3>${fromNpc?esc(e.name)+' предлагает союз':'Союз с '+esc(insName(e))+'?'}</h3><p class="sub">до пятничного рассвета · общий банк</p>
 <div class="lab"><span>${esc(e.name)}</span><span>${esc(aHistTxt(e))}</span></div><div class="lab"><span>Ты</span><span>${esc(aHistTxt(me))}</span></div>
 <p class="note">Каждая победа любого из вас — +${ALLY_WIN} в общий банк от города. Драться друг с другом нельзя. В пятницу на рассвете каждый тайно выбирает: делить или забрать.</p>
 <div class="btns"><button class="go" id="tGo">${fromNpc?'Принять':'Предложить'}</button><button class="b" id="tX">${fromNpc?'Отказать':'Не сейчас'}</button></div>`;
 const end=()=>{t.classList.remove('on','lock');if(fromNpc){e.busy=false;HUNTING=null}};
 $('#tGo').onclick=()=>{end();if(fromNpc){allyStart(e,me);say(e,'Договорились.',2600);toast(`Союз с ${insName(e)} — до пятничного рассвета.`,4200);return}
  faceTo(me,e.x,e.y);say(me,'Союз до пятницы?',2400);setTimeout(()=>{if(allyOf(me)||allyOf(e))return;if(Math.random()<acceptP(e)){allyStart(me,e);say(e,pick(['Идёт.','Договорились.','До пятницы.']),2600);toast(`${e.name} ${gw(e,'согласен','согласна')}. Союз до пятничного рассвета.`,4200)}
   else{(CITY.allyAsk=CITY.allyAsk||{})[e.id]=CITY.night;const[mn,,mb]=aHist(me);say(e,mb?pick(['Ты уже забирал банк.','Читала твоё досье. Нет.','Нет. Я видел, как ты делишь.']):pick(['Не сегодня.','Сам по себе.','Нет.']),3000);toast(`${e.name} отказывает.`,3000)}},1400)};
 $('#tX').onclick=()=>{end();if(fromNpc){say(e,'Как знаешь.',2400)}else openSpot(e)};t.classList.toggle('lock',!!fromNpc);t.classList.add('on');try{tick()}catch(_){}}
/* банк: каждая победа союзника — +ALLY_WIN от города */
RESH.push((w,l,m,draw)=>{const A=CITY.ally;if(!A||draw)return;const p=allyOf(w);if(!p)return;A.bank+=ALLY_WIN;if(m.notes&&(w.isMe||l.isMe||p.isMe)&&(w.isMe||p.isMe))m.notes.push(`Банк союза · ${A.bank} (+${ALLY_WIN})`)});
/* союзники не дерутся друг с другом */
{const _ot=openTerms;openTerms=function(e,ctx){if(allied(me,e)){toast(`Союзники не дерутся. ${e.name} — твой союзник до пятницы.`,3400);return}return _ot(e,ctx)}}
{const _nc=npcCall;npcCall=function(h,o){if(allied(h,me))return false;return _nc(h,o)}}
{const _hu=hunt;hunt=function(h,b){if(allied(h,me))return;return _hu(h,b)}}
{const _nb=npcBout;npcBout=function(a,b,m){if(allied(a,b))return false;return _nb(a,b,m)}}
chronPick=function(){const C=chronCands();let best=null,bs=-1e9;for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){const a=C[i],b=C[j];if(allied(a,b))continue;const sc=(pairBiz(a,b)?CHRON_BIZ:0)-Math.abs(wsOf(a)-wsOf(b))*CHRON_WS_K+rnd(0,6);if(sc>bs){bs=sc;best=[a,b]}}return best};
{const _os=openSpot;openSpot=function(e){_os(e);if(SPOT===e&&allied(me,e)){const c=$('#sCall');c.disabled=true;c.textContent='СОЮЗНИК';c.classList.remove('go')}}}
/* где видно: подпись над обоими, когда рядом; банк — в Прожекторе союзника */
TAGH.push(e=>{const p=allyOf(e);if(!p||e.away||p.away||wdist(e,p)>ALLY_NEAR_M)return null;return[`союз с ${p.isMe?'тобой':insName(p)}${e.isMe||p.isMe?' · банк '+CITY.ally.bank:''}`,ALLY_COL,1]});
SPOTH.push(e=>{const p=allyOf(e);if(!p)return null;return[`Союз с ${insName(p)} · банк ${CITY.ally.bank} · до пятницы`,ALLY_COL]});
/* тонкая линия-связь по земле, когда союзники рядом */
function allyFX(ts){const A=CITY.ally;if(!A||!started)return;const a=byId(A.a),b=byId(A.b);if(!a||!b||a.away||b.away||wdist(a,b)>ALLY_NEAR_M)return;
 ctx.save();ctx.strokeStyle='rgba(176,214,196,1)';ctx.globalAlpha=.32+.08*Math.sin(ts*1.6);ctx.lineWidth=1;ctx.setLineDash([2,5]);ctx.lineDashOffset=-ts*8;ctx.beginPath();ctx.moveTo(a.x,a.y);
 ctx.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2+10,b.x,b.y);ctx.stroke();ctx.restore()}
/* пятничный рассвет: оба решают тайно; не ответил — «делить» */
function allyResolve(A,mine){const a=byId(A.a),b=byId(A.b),bank=A.bank;const ch=e=>e.isMe?mine:(Math.random()<betrayP(e)?'take':'share');const ca=ch(a),cb=ch(b);
 [[a,ca],[b,cb]].forEach(([e,c])=>{const s=SS(e);if(c==='take')s.alB=(s.alB||0)+1;else s.alS=(s.alS||0)+1});
 const pay=(e,v)=>{if(!v)return;if(e.isMe){WALLET+=v;meCard()}else e.purse=purse(e)+v};
 if(ca==='share'&&cb==='share'){pay(a,Math.floor(bank/2));pay(b,Math.ceil(bank/2));announce('СОЮЗ',`${nm(a)} и ${nm(b)} · разделили ${bank}`,2)}
 else if(ca==='take'&&cb==='take')announce('СОЮЗ СГОРЕЛ',`${nm(a)} и ${nm(b)} · оба взяли · ${bank} сгорели`,2);
 else{const t=ca==='take'?a:b;pay(t,bank);announce('ПРЕДАТЕЛЬСТВО',`${nm(t)} ${gw(t,'забирает','забирает')} ${bank}`,3)}
 const o=a.isMe?b:b.isMe?a:null;if(o){const oc=a.isMe?cb:ca;setTimeout(()=>say(o,oc==='take'?pick(['Ничего личного.','Банк — мой.','Так было надо.']):pick(['Я делил честно.','Как договаривались.']),3400),600)}}
function allyChoice(A){const p=byId(A.a==='me'?A.b:A.a);let left=ALLY_PICK_S,done=0;const t=$('#terms');closeSpot();document.querySelectorAll('.panel.on:not(#intro)').forEach(x=>x.classList.remove('on'));
 t.innerHTML=`<h3>Делить или забрать</h3><p class="sub">союз с ${esc(insName(p))} окончен · ответы скрыты до конца</p><div class="bank">${A.bank}</div><p class="sub">банк союза · жетонов</p>
 <div class="lab"><span>${esc(p.name)}</span><span>${esc(aHistTxt(p))}</span></div>
 <div class="ach"><button class="sh" data-c="share">Делить<small>оба делят — по половине</small></button><button class="tk" data-c="take">Забрать<small>один — всё · оба — сгорело</small></button></div>
 <div class="ltm"><i id="atmI"></i></div><p class="note">Не ответишь за минуту — считается «делить».</p>`;
 const go=c=>{if(done)return;done=1;clearInterval(iv);t.querySelectorAll('.ach button').forEach(b=>b.classList.toggle('sel',b.dataset.c===c));setTimeout(()=>{t.classList.remove('on','lock');allyResolve(A,c)},700)};
 t.querySelectorAll('.ach button').forEach(b=>b.onclick=()=>go(b.dataset.c));
 const iv=setInterval(()=>{left-=.25;const i=$('#atmI');if(i)i.style.width=Math.max(0,left/ALLY_PICK_S*100)+'%';if(left<=0)go('share')},250);t.classList.add('on','lock');sfx('boom');hap2([60,90,60])}
DAWNH.push(()=>{const A=CITY.ally;if(!A||CITY.night-1<A.until)return'';CITY.ally=null;if(SPOT)openSpot(SPOT);
 if((A.a==='me'||A.b==='me')&&!SKIP){whenFree(()=>allyChoice(A));return'союз окончен · банк '+A.bank}
 allyResolve(A,'share');return''});
/* NPC сами предлагают союз игроку раз в неделю */
NIGHTH.push(dt=>{if(SKIP||allyOf(me))return;const wk=Math.floor((CITY.night-1)/WEEK_NIGHTS),O=CITY.allyOffer;let o=O[wk];
 if(!o){let n;do{n=wk*WEEK_NIGHTS+1+Math.floor(Math.random()*WEEK_NIGHTS)}while(isFriday(n)&&Math.random()<.85);o=O[wk]={n:Math.max(n,CITY.night),f:rnd(...ALLY_OFFER_AT),done:0}}
 if(o.done||CITY.night<o.n||(CITY.night===o.n&&nightFrac()<o.f))return;if(!calmMe())return;const c=E.filter(e=>freeNPC(e)&&!newbie(e)&&!allyOf(e)&&!e.away&&(CITY.allyAsk||{})[e.id]!==CITY.night);if(!c.length)return;
 o.done=1;const h=pick(c);HUNTING=h;h.busy=true;say(h,'Есть предложение.',2400);approach(h,()=>{if(duel||!started||allyOf(me)){h.busy=false;HUNTING=null;return}faceTo(h,me.x,me.y);say(h,'Союз до пятницы. Банк пополам.',3200);setTimeout(()=>allyPanel(h,true),1300)})});
/* досье — навсегда */
function allyLines(e,L){const[n]=aHist(e);if(n)L.push(aHistTxt(e)+'.')}
{const _ml=meLines;meLines=function(){const L=_ml();allyLines(me,L);return L}}
{const _nl=npcLines;npcLines=function(a){const L=_nl(a),e=entOf(a);if(e)allyLines(e,L);return L}}
"""
R("lawFX(ts);","lawFX(ts);allyFX(ts);")
# мелкие правки из прошлых патчей: род и падеж в строках про NPC
R("L.push(`Удваивала банк ${D.n} раз, без перевеса — ${D.b}.`)","L.push(`${gw(e,'Удваивал','Удваивала')} банк ${D.n} ${plural(D.n,'раз','раза','раз')}, без перевеса — ${D.b}.`)")
R("announce('ЗАКАЗ',`За ${e.name} дают","announce('ЗАКАЗ',`За ${accN(e)} дают")
R("toast(`Заказ принят. За ${e.name} дают","toast(`Заказ принят. За ${accN(e)} дают")
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
open(P,'w').write(s);print('patched',len(s))
