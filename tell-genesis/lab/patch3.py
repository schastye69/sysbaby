# patch3: injuries after a lost duel + 3 recovery items. Runs on top of patch2 output (in place).
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'injury & recovery' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:80])
    s=s.replace(a,b)

CSS=r"""
#injc{right:16px;top:74px;padding:7px 12px;font-size:12.5px;display:none;text-align:right;border-color:rgba(208,86,76,.45)}
#injc b{color:#ff8a77;font-weight:600}#injc u{text-decoration:none;color:#f1d39a}
#inj{right:16px;top:84px;width:370px;max-height:calc(100% - 170px);overflow:auto;padding:18px}
#inj h3{font:600 30px/1.05 'Cormorant Garamond',Georgia,serif;margin:0}
.tmr{font:600 46px/1 'Cormorant Garamond',serif;margin:10px 0 6px;font-variant-numeric:tabular-nums}
.ib{height:4px;background:rgba(255,255,255,.08)}.ib i{display:block;height:100%;background:linear-gradient(90deg,#8b1d16,#c9a774);transition:width .3s}
.itm{border:1px solid var(--ln);border-radius:4px;padding:10px 12px;margin:8px 0;display:grid;grid-template-columns:1fr auto;gap:6px 10px;align-items:center}
.itm h4{margin:0;font-size:14px;font-weight:600}.itm p{margin:0;font-size:12.5px;line-height:1.4;color:var(--mut);grid-column:1/-1}
.itm .go{padding:6px 12px;min-height:38px;font-size:13px}.itm.used{opacity:.5}
.itm svg{width:26px;height:26px;flex:none;stroke:#d9c7a4;fill:none;stroke-width:1.3}
.itm .ih{display:flex;gap:10px;align-items:center}
.wal{display:flex;justify-content:space-between;gap:8px;align-items:center;font-size:12.5px;color:var(--mut);margin-top:12px;border-top:1px solid var(--ln);padding-top:10px}
.wal b{color:#f1d39a;font-weight:600}
@media(max-width:820px){#inj{left:8px;right:8px;top:auto;bottom:8px;width:auto;max-height:64%}}
"""
R('</style>',CSS+'</style>')
R('<span id="meS">без Дома · досье пусто</span></button>','<span id="meS">без Дома · досье пусто</span></button>\n <button class="hud" id="injc" aria-label="Травма: открыть восстановление"></button>')
R(' <div class="panel" id="duel"></div>',' <div class="panel" id="duel"></div>\n <div class="panel" id="inj" role="dialog" aria-label="Восстановление"></div>')

JS=r"""/* ---------- injury & recovery ---------- */
/* Время без боёв после поражения:
   T = 0,06·D² мин + 1 мин за каждую вскрытую рану (удар по уже раненой зоне), не меньше 2 и не больше 30 мин.
   D — весь урон, который ты пропустил за бой (с перебором при нокауте).
   Поражение в течение 30 мин после прошлого: ×1,25 за каждое подряд (до ×2), итог не больше 45 мин.
   Близкое поражение по очкам (D=10) ≈ 6 мин, тяжёлое (D=17) ≈ 19 мин, нокаут (D=20+) ≈ 26–30 мин. */
let WALLET=180,DEMOX=1,DOSE=null,FIX=false,BAND=null;
function injMin(D,W,streak){return Math.min(45,cl(.06*D*D+W,2,30)*Math.min(2,Math.pow(1.25,streak)))}
const fmt=t=>{t=Math.max(0,Math.ceil(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
const LEGZ=[3,4],ICEW=300;
const canFight=()=>!me.inj||!!me.inj.used.pk,LIMP=()=>!!me.inj&&!me.inj.used.pk&&!FIX;
function injure(e,D,W,fromE,zone,ko){const now=Date.now(),streak=e.lastLoss&&now-e.lastLoss<30*60e3?(e.streak||0)+1:0;e.streak=streak;e.lastLoss=now;
 const pk2=!!(e===me&&e.inj&&e.inj.used.pk),fx=e===me&&FIX&&LEGZ.includes(zone);
 const T=Math.min(45*60,injMin(D,W,streak)*60*(pk2?2:1))*(fx?.8:1);
 e.inj={T,left:T,age:0,D,W,streak,from:fromE.name,zone,fx,pk2,used:{},lv:ko?'Нокаут':D<=8?'Ушиб':D<=14?'Травма':'Тяжёлая травма'};if(e===me){syncB();injHud()}}
function healed(e){e.inj=null;if(e!==me)return;syncB();injHud();meCard();toast('Восстановился. Можно снова вызывать.',4500);if($('#inj').classList.contains('on'))renderInj()}
let injLast=Date.now();
setInterval(()=>{const now=Date.now(),dt=(now-injLast)/1000*DEMOX;injLast=now;
 E.forEach(e=>{const j=e.inj;if(!j||(duel&&(e===duel.opp||e===me)&&$('#fight').classList.contains('on')))return;j.left-=dt;j.age+=dt;if(j.left<=0)healed(e)});
 injHud();if($('#inj').classList.contains('on'))injLive();
 const dc=$('#dCallT');if(dc&&dc.dataset.who){const w=dc.dataset.who==='me'?me:E.find(e=>e.id===dc.dataset.who);if(w&&w.inj&&!(w===me&&canFight()))dc.textContent=fmt(w.inj.left);else if(DOSE&&$('#dos').classList.contains('on'))openDos(DOSE)}},250);
function injHud(){const c=$('#injc'),j=me.inj;if(!j||!started){c.style.display='none';return}c.style.display='block';
 c.innerHTML=`<b>${j.lv}</b> · ${fmt(j.left)}${j.used.pk?' · <u>обезболено</u>':''}`}
$('#injc').onclick=()=>openInj();
const ITEMS=[
 {k:'ice',n:'Пакет льда',p:10,ic:'<path d="M6 8h14l-1.5 12a2 2 0 0 1-2 1.8h-7a2 2 0 0 1-2-1.8z"/><path d="M6 8l2-3h10l2 3"/><rect x="9" y="11" width="3.5" height="3.5"/><rect x="13.5" y="14.5" width="3.5" height="3.5"/>',
  d:'Холод сразу после удара снимает отёк. −20% времени. Помогает только в первые 5 минут после боя.'},
 {k:'plast',n:'Пластырь',p:5,ic:'<rect x="3" y="9" width="20" height="8" rx="4" transform="rotate(-30 13 13)"/><rect x="9.5" y="10" width="7" height="6" rx="1" transform="rotate(-30 13 13)"/>',
  d:'Заклеить ссадины и рассечения. −10% времени.'},
 {k:'band',n:'Эластичный бинт',p:20,ic:'<circle cx="11" cy="13" r="7"/><circle cx="11" cy="13" r="2.5"/><path d="M11 6h10v4"/>',
  d:'Перевязать больное место. −25% времени. В следующем бою удар в забинтованную зону не вскроет рану.'},
 {k:'pk',n:'Обезболивающее',p:15,ic:'<rect x="4" y="9" width="18" height="8" rx="4" transform="rotate(-35 13 13)"/><path d="M13 7.5l-3 4.5 3 2" transform="rotate(-35 13 13)"/><path d="M10.4 8.7l4.6 6.6"/>',
  d:'Не лечит, а глушит боль. Можно драться сразу, но со здоровьем 14 из 20, пока травма не заживёт. Проиграешь — новая травма вдвое дольше.'},
 {k:'fix',n:'Фиксатор',p:70,ic:'<path d="M8 3v20M18 3v20"/><path d="M6 8h14M6 18h14"/><rect x="8" y="10.5" width="10" height="5" rx="1"/>',
  d:'Покупается один раз и остаётся. Больше не хромаешь, а травмы ног и пояса заживают на 20% быстрее.'}];
function itemState(it){const j=me.inj;if(it.k==='fix'&&FIX)return['уже есть',true,1];if(!j)return['нет травмы',true];
 if(j.used[it.k])return[it.k==='pk'?'принято':'использовано',true,1];if(it.k==='ice'&&j.age>ICEW)return['поздно',true,1];
 if(WALLET<it.p)return['мало жетонов',true];return[`${it.p} жетонов`,false]}
function openInj(){$('#dos').classList.remove('on');renderInj();$('#inj').classList.add('on')}
function renderInj(){const el=$('#inj'),j=me.inj;
 if(!j){el.innerHTML=`<h3>Ты в форме</h3><p class="note">Травмы нет. Можно вызывать на бой.</p><div class="wal"><span>Жетоны: <b>${WALLET}</b>${FIX?' · фиксатор есть':''}</span></div><div class="btns"><button class="b" id="iC">Закрыть</button></div>`;$('#iC').onclick=()=>el.classList.remove('on');return}
 el.innerHTML=`<h3>${j.lv}</h3><p class="sub" style="margin:4px 0 0">От ${esc(j.from)} · пропущено ${j.D} урона${j.W?` · вскрыто ран: ${j.W}`:''}${j.streak?` · поражение подряд ×${Math.min(2,Math.pow(1.25,j.streak)).toFixed(2).replace('.',',')}`:''}${j.pk2?' · дрался на обезболивающем ×2':''}${j.fx?' · фиксатор −20%':''}</p>
 <div class="tmr" id="iT">${fmt(j.left)}</div><div class="ib"><i id="iB" style="width:${100-j.left/j.T*100}%"></i></div>
 <p class="note" id="iS">${injTxt()}</p>
 <div class="lab"><span>Чем ускорить</span><span>за жетоны</span></div>
 ${ITEMS.map(it=>{const[t,dis,used]=itemState(it);return`<div class="itm${used?' used':''}"><div class="ih"><svg viewBox="0 0 26 26" aria-hidden="true">${it.ic}</svg><h4>${it.n}</h4></div><button class="go" data-it="${it.k}"${dis?' disabled':''}>${t}</button><p>${it.d}</p></div>`}).join('')}
 <div class="wal"><span>Жетоны: <b>${WALLET}</b> · в игре — за победы в мини-играх</span><button class="b" id="iX" style="min-height:32px;padding:4px 10px;font-size:12px">${DEMOX>1?'Обычное время':'Время ×30 (демо)'}</button></div>
 <div class="btns"><button class="b" id="iC">Закрыть</button></div>`;
 el.querySelectorAll('[data-it]').forEach(b=>b.onclick=()=>useItem(b.dataset.it));
 $('#iX').onclick=()=>{DEMOX=DEMOX>1?1:30;renderInj()};$('#iC').onclick=()=>el.classList.remove('on')}
function injTxt(){const j=me.inj;let t=j.used.pk?'Обезболивающее действует: можно драться, но здоровье 14 из 20.':FIX?'Вызывать на бой нельзя. С фиксатором ходишь без хромоты.':'Вызывать на бой нельзя, бегать тоже. Ходить можно.';
 if(!j.used.ice&&j.age<ICEW)t+=` Лёд ещё поможет: ${fmt(ICEW-j.age)}.`;return t}
let iceWas=true;function injLive(){const j=me.inj;if(!j||!$('#iT'))return;$('#iT').textContent=fmt(j.left);$('#iB').style.width=(100-j.left/j.T*100)+'%';$('#iS').textContent=injTxt();
 const late=j.age>ICEW;if(late!==iceWas){iceWas=late;if(late)renderInj()}}
function useItem(k){const j=me.inj,it=ITEMS.find(i=>i.k===k);if(itemState(it)[1])return;WALLET-=it.p;meCard();ac();const before=j.left;j.used[k]=true;
 if(k==='ice')j.left*=.8;else if(k==='plast')j.left*=.9;else if(k==='band'){j.left*=.75;BAND=j.zone}
 else if(k==='fix'){FIX=true;if(LEGZ.includes(j.zone)&&!j.fx){j.fx=true;j.left*=.8}}
 snd('block');syncB();
 toast(k==='pk'?'Боль ушла. Можно драться, но со здоровьем 14 из 20.':k==='fix'?`Фиксатор надет. Хромоты нет${j.left<before?`, −${fmt(before-j.left)}`:''}.`:k==='band'?`Перевязал ${ZA[j.zone]}: −${fmt(before-j.left)}. В следующем бою рана там не вскроется.`:`${it.n}: −${fmt(before-j.left)}.`,4500);
 renderInj();injHud()}
function callBtn(e){if(!canFight())return`<button class="go" disabled>Травма · <span id="dCallT" data-who="me">${fmt(me.inj.left)}</span></button>`;
 if(e.inj)return`<button class="go" disabled>Восстанавливается · <span id="dCallT" data-who="${e.id}">${fmt(e.inj.left)}</span></button>`;return'<button class="go" id="dCall">Вызвать</button>'}

/* ---------- duel ---------- */"""
R('/* ---------- duel ---------- */',JS)

# wallet in card, scars in dossier
R("$('#meS').textContent=ST.n?`без Дома · ${ST.w}–${ST.l} · досье открыто`:'без Дома · досье пусто'}","$('#meS').textContent=(ST.n?`без Дома · ${ST.w}–${ST.l}`:'без Дома · досье пусто')+` · ${WALLET} жет.`}")
R("function openDos(e){","function openDos(e){DOSE=e;")
R("""${!isMe&&!e.data.noFight?'<button class="go" id="dCall">Вызвать</button>':''}""","""${!isMe&&!e.data.noFight?callBtn(e):''}${isMe&&me.inj?'<button class="go" id="dInj">Восстановление</button>':''}""")
R("""<p class="note">${isMe?'Это видят все на площади.'""","""<p class="note">${e.inj&&!isMe?`${esc(e.name)} восстанавливается после боя. `:''}${isMe?'Это видят все на площади.'""")
R("if($('#dCall'))$('#dCall').onclick=()=>{d.classList.remove('on');openTerms(e)}}","if($('#dCall'))$('#dCall').onclick=()=>{if(!canFight()||e.inj)return openDos(e);d.classList.remove('on');openTerms(e)};if($('#dInj'))$('#dInj').onclick=openInj}")
R("$('#me').addEventListener('click',()=>{if(started&&!duel)openDos(me)});","$('#me').addEventListener('click',()=>{if(started&&!duel){$('#inj').classList.remove('on');openDos(me)}});")
R("startDuel(e,s)}};r();t.classList.add('on')}","if(!canFight()||e.inj)return toast('Сейчас бой невозможен: травма.');startDuel(e,s)}};r();t.classList.add('on')}")
R("if(k==='escape'){$('#dos').classList.remove('on');$('#terms').classList.remove('on')}","if(k==='escape'){$('#dos').classList.remove('on');$('#terms').classList.remove('on');$('#inj').classList.remove('on')}")

# limp: no running while injured; injured NPCs walk slower
R("sp=fast?3.8:1.55}","sp=LIMP()?1.05:fast?3.8:1.55}")
R("if(!sp)sp=e.isMe?(run?3.8:1.55):rnd(1.15,1.3);","if(!sp)sp=e.isMe?(LIMP()?1.05:run?3.8:1.55):rnd(1.15,1.3)*(e.inj?.72:1);")
R("$('#bRun').classList.toggle('on',run);","$('#bRun').classList.toggle('on',run&&!LIMP());$('#bRun').disabled=LIMP();$('#bRun').style.opacity=LIMP()?.4:1;")

# duel bookkeeping
R("duel={opp:o,stake,hp:[20,20],","duel={opp:o,stake,taken:[0,0],opened:[0,0],hitZ:[[0,0,0,0,0],[0,0,0,0,0]],hp:[me.inj?14:20,20],")
R("d2=oppHit?5+(d.wound[0][os]?2:0):0","d2=oppHit?5+(d.wound[0][os]&&BAND!==os?2:0):0")
R("function startDuel(o,stake){ac();","function startDuel(o,stake){if(!canFight()||o.inj){toast('Сейчас бой невозможен: травма.');return}ac();")
R("if(myHit){d.wound[1][ms]=1;d.hp[1]=Math.max(0,d.hp[1]-d1)}","if(myHit){d.wound[1][ms]=1;d.hp[1]=Math.max(0,d.hp[1]-d1);d.taken[1]+=d1;if(d1>5)d.opened[1]++;d.hitZ[1][ms]++}")
R("if(oppHit){d.wound[0][os]=1;d.hp[0]=Math.max(0,d.hp[0]-d2)}","if(oppHit){d.wound[0][os]=1;d.hp[0]=Math.max(0,d.hp[0]-d2);d.taken[0]+=d2;if(d2>5)d.opened[0]++;d.hitZ[0][os]++}")
R("if(res==='w')ST.w++;else if(res==='l')ST.l++;else ST.d++;meCard();",
  "if(res==='w')ST.w++;else if(res==='l')ST.l++;else ST.d++;meCard();const zmax=a=>a.indexOf(Math.max(...a));\n BAND=null;if(res==='l')injure(me,d.taken[0],d.opened[0],o,zmax(d.hitZ[0]),d.hp[0]<=0);if(res==='w')injure(o,d.taken[1],d.opened[1],me,zmax(d.hitZ[1]),d.hp[1]<=0);")
R("""<p class="note">${esc(o.name)} уже читает это.</p><div class="btns"><button class="go" id="rA">Реванш</button><button class="b" id="rB">На площадь</button></div>`;""",
  """${res==='l'?`<div class="lab"><span style="color:#ff8a77">${me.inj.lv}</span><span>без боёв ${fmt(me.inj.T)}</span></div><p class="note" style="margin-top:0">Пропущено ${me.inj.D} урона${me.inj.W?`, вскрыто ран: ${me.inj.W}`:''}. Ходить можно, бегать и драться — нет, пока не заживёт.</p>`:res==='w'?`<p class="note">${esc(o.name)} восстанавливается ${fmt(o.inj.T)}. Реванш — после.</p>`:`<p class="note">${esc(o.name)} уже читает это.</p>`}
 <div class="btns">${res==='l'?'<button class="go" id="rH">Восстановиться</button>':res==='d'?'<button class="go" id="rA">Реванш</button>':''}<button class="b" id="rB">На площадь</button></div>`;""")
R("$('#rB').onclick=close;$('#rA').onclick=()=>{close();setTimeout(()=>startDuel(o,d.stake),200)}}",
  "$('#rB').onclick=close;if($('#rA'))$('#rA').onclick=()=>{close();setTimeout(()=>startDuel(o,d.stake),200)};if($('#rH'))$('#rH').onclick=()=>{close();openInj()};\n if(res==='l')setTimeout(()=>{const n=E.find(e=>!e.isMe&&e!==o&&!e.inj);if(n)say(n,'Приложи лёд, пока свежее.',3500)},3200)}")
open(P,'w').write(s);print('patched',len(s))
