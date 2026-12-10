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
let WALLET=180,DEMOX=1,SONG=null,DOSE=null;
const INS='Разбор плёнки: в половине разменов закрывает ту зону, куда ты бьёшь чаще всего. Меняй цель.';
function injMin(D,W,streak){return Math.min(45,cl(.06*D*D+W,2,30)*Math.min(2,Math.pow(1.25,streak)))}
const fmt=t=>{t=Math.max(0,Math.ceil(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
function injure(e,D,W,fromE,zone,ko){const now=Date.now(),streak=e.lastLoss&&now-e.lastLoss<30*60e3?(e.streak||0)+1:0;e.streak=streak;e.lastLoss=now;
 const T=injMin(D,W,streak)*60;e.inj={T,left:T,D,W,streak,fromE,from:fromE.name,zone,tape:false,
  lv:ko?'Нокаут':D<=8?'Ушиб':D<=14?'Травма':'Тяжёлая травма'};if(e===me){syncB();injHud()}}
function healed(e,how){e.inj=null;if(e!==me)return;syncB();injHud();meCard();
 if(how!=='scar')toast('Восстановился. Можно снова вызывать.',4500);if($('#inj').classList.contains('on'))renderInj()}
const nearSong=e=>{if(!SONG||!SONG.e)return false;const[a,b]=i2w(e.x,e.y),[c,d]=i2w(SONG.e.x,SONG.e.y);return Math.hypot(a-c,b-d)<4.2};
const injRate=e=>nearSong(e)?4:1;
const TUNE=[4,5,6,5,4,2,3,4,2,1,2,3,4,3,2,0];
function pnote(f,v){const a=AC;if(!a||a.state!=='running')return;const t=a.currentTime;[1,2,3].forEach((h,k)=>{const o=a.createOscillator();o.type=k?'sine':'triangle';o.frequency.value=f*h;const g=a.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime([.05,.014,.005][k]*v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+2.2-k*.5);o.connect(g);if(RV)g.connect(RV);g.connect(MG||a.destination);o.start(t);o.stop(t+2.3)})}
let injLast=Date.now(),songBeat=0;
setInterval(()=>{const now=Date.now(),rdt=(now-injLast)/1000,dt=rdt*DEMOX;injLast=now;
 E.forEach(e=>{const j=e.inj;if(!j)return;j.left-=dt*injRate(e);if(j.left<=0)healed(e)});
 if(SONG){SONG.left-=dt;songBeat+=rdt;
  if(songBeat>.46){songBeat=0;SONG.i=(SONG.i||0)+1;pnote(SCL[TUNE[SONG.i%TUNE.length]],SONG.i%4===0?1.2:.85);if(SONG.i%8===0&&SONG.e)say(SONG.e,pick(['♪','♫ ♪','♪ ♫ ♪']),2600,'em')}
  if(SONG.left<=0){const m=SONG.e;SONG=null;if(m){m.busy=false;m.wait=rnd(1,3);say(m,'Всё. Береги себя.',2500)}if($('#inj').classList.contains('on'))renderInj()}}
 injHud();if($('#inj').classList.contains('on'))injLive();
 const dc=$('#dCallT');if(dc&&dc.dataset.who){const w=dc.dataset.who==='me'?me:E.find(e=>e.id===dc.dataset.who);if(w&&w.inj)dc.textContent=fmt(w.inj.left);else if(DOSE&&$('#dos').classList.contains('on'))openDos(DOSE)}},250);
function injHud(){const c=$('#injc'),j=me.inj;if(!j||!started){c.style.display='none';return}c.style.display='block';
 c.innerHTML=`<b>${j.lv}</b> · ${fmt(j.left)}${nearSong(me)?' · <u>♪ ×4</u>':''}`}
$('#injc').onclick=()=>openInj();
const ITEMS=[
 {k:'tape',n:'Плёнка с записью боя',p:35,ic:'<rect x="3" y="6" width="20" height="14" rx="2"/><circle cx="9" cy="13" r="2.6"/><circle cx="17" cy="13" r="2.6"/><path d="M9 15.6h8"/>',
  d:'Пересматриваешь своё поражение кадр за кадром. Оставшееся время −40%. В досье соперника открывается его скрытая привычка.'},
 {k:'song',n:'Песня уличного музыканта',p:50,ic:'<path d="M10 18V6l10-2v12"/><circle cx="7.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  d:'Музыкант 3 минуты играет для тебя. Пока ты рядом с ним, заживает в 4 раза быстрее. Лечит всех раненых, кто слушает, даже твоего соперника.'},
 {k:'scar',n:'Шрам у тату-мастера',p:90,ic:'<path d="M5 19L19 5"/><path d="M7 12l3 3M10 9l3 3M13 6l3 3"/>',
  d:'Рана закрывается сразу. Но шрам навсегда остаётся в твоём досье: все видят, куда тебя ранили, и бьют туда чаще.'}];
function itemState(it){const j=me.inj;if(!j)return['нет травмы',true];if(it.k==='tape'&&j.tape)return['уже разобрал',true];
 if(it.k==='song'&&SONG)return['уже играет',true];if(WALLET<it.p)return['мало жетонов',true];return[`${it.p} жетонов`,false]}
function openInj(){$('#dos').classList.remove('on');renderInj();$('#inj').classList.add('on')}
function renderInj(){const el=$('#inj'),j=me.inj;
 if(!j){el.innerHTML=`<h3>Ты в форме</h3><p class="note">Травмы нет. Можно вызывать на бой.</p><div class="wal"><span>Жетоны: <b>${WALLET}</b></span></div><div class="btns"><button class="b" id="iC">Закрыть</button></div>`;$('#iC').onclick=()=>el.classList.remove('on');return}
 el.innerHTML=`<h3>${j.lv}</h3><p class="sub" style="margin:4px 0 0">От ${esc(j.from)} · пропущено ${j.D} урона${j.W?` · вскрыто ран: ${j.W}`:''}${j.streak?` · поражение подряд ×${Math.min(2,Math.pow(1.25,j.streak)).toFixed(2).replace('.',',')}`:''}</p>
 <div class="tmr" id="iT">${fmt(j.left)}</div><div class="ib"><i id="iB" style="width:${100-j.left/j.T*100}%"></i></div>
 <p class="note" id="iS">${injSongTxt()}</p>
 <div class="lab"><span>Чем ускорить</span><span>за жетоны</span></div>
 ${ITEMS.map(it=>{const[t,dis]=itemState(it);return`<div class="itm${dis&&(it.k==='tape'&&j.tape||it.k==='song'&&SONG)?' used':''}"><div class="ih"><svg viewBox="0 0 26 26" aria-hidden="true">${it.ic}</svg><h4>${it.n}</h4></div><button class="go" data-it="${it.k}"${dis?' disabled':''}>${t}</button><p>${it.d}</p></div>`}).join('')}
 <div class="wal"><span>Жетоны: <b>${WALLET}</b> · в игре — за победы в мини-играх</span><button class="b" id="iX" style="min-height:32px;padding:4px 10px;font-size:12px">${DEMOX>1?'Обычное время':'Время ×30 (демо)'}</button></div>
 <div class="btns"><button class="b" id="iC">Закрыть</button></div>`;
 el.querySelectorAll('[data-it]').forEach(b=>b.onclick=()=>useItem(b.dataset.it));
 $('#iX').onclick=()=>{DEMOX=DEMOX>1?1:30;renderInj()};$('#iC').onclick=()=>el.classList.remove('on')}
function injSongTxt(){const j=me.inj;if(SONG)return nearSong(me)?`♪ Музыкант играет ещё ${fmt(SONG.left)}. Ты рядом: заживает в 4 раза быстрее.`:`♪ Музыкант играет ещё ${fmt(SONG.left)}, но ты отошёл. Вернись к нему.`;
 return 'Вызывать на бой нельзя, бегать тоже. Ходить можно.'}
function injLive(){const j=me.inj;if(!j||!$('#iT'))return;$('#iT').textContent=fmt(j.left);$('#iB').style.width=(100-j.left/j.T*100)+'%';$('#iS').textContent=injSongTxt()}
function useItem(k){const j=me.inj,it=ITEMS.find(i=>i.k===k);if(!j||itemState(it)[1])return;WALLET-=it.p;meCard();ac();
 if(k==='tape'){j.tape=true;const before=j.left;j.left*=.6;if(j.fromE)j.fromE.insight=true;snd('whoosh');toast(`Разобрал бой: −${fmt(before-j.left)}. Привычка ${j.from} теперь в его досье.`,5000)}
 else if(k==='song'){const m=E.filter(e=>!e.isMe&&!e.busy&&!e.inj).sort((a,b)=>Math.hypot(a.x-me.x,a.y-me.y)-Math.hypot(b.x-me.x,b.y-me.y))[0];
  SONG={left:180,e:m||null,i:0};if(m){m.busy=true;let tx=me.x+(me.x<760?80:-80),ty=me.y+6,n=0;while(!ok(tx,ty)&&n++<30){tx+=(me.x-tx)*.15;ty+=(me.y-ty)*.15}m.tx=tx;m.ty=ty;m.onArrive=()=>faceTo(m,me.x,me.y);setTimeout(()=>say(m,'Эту — для тебя.',3000),600)}
  toast('Музыкант играет 3 минуты. Стой рядом.',4500)}
 else if(k==='scar'){ST.scars.push({z:j.zone,from:j.from});flash('white');snd('block');healed(me,'scar');toast(`Шрам: ${ZN[j.zone]}, от ${j.from}. Теперь это видят все.`,5000)}
 renderInj();injHud()}
const scarW=sw=>{const w=sw.slice();ST.scars.forEach(s=>w[s.z]+=.15);return w};
function callBtn(e){if(me.inj)return`<button class="go" disabled>Травма · <span id="dCallT" data-who="me">${fmt(me.inj.left)}</span></button>`;
 if(e.inj)return`<button class="go" disabled>Восстанавливается · <span id="dCallT" data-who="${e.id}">${fmt(e.inj.left)}</span></button>`;return'<button class="go" id="dCall">Вызвать</button>'}

/* ---------- duel ---------- */"""
R('/* ---------- duel ---------- */',JS)

# wallet in card, scars in dossier
R("const ST={str:[0,0,0,0,0],grd:[0,0,0,0,0],n:0,afterHit:[0,0],rep:0,w:0,l:0,d:0};","const ST={str:[0,0,0,0,0],grd:[0,0,0,0,0],n:0,afterHit:[0,0],rep:0,w:0,l:0,d:0,scars:[]};")
R("$('#meS').textContent=ST.n?`без Дома · ${ST.w}–${ST.l} · досье открыто`:'без Дома · досье пусто'}","$('#meS').textContent=(ST.n?`без Дома · ${ST.w}–${ST.l}`:'без Дома · досье пусто')+` · ${WALLET} жет.`}")
R("L.push(`Бил в одну зону дважды подряд: ${ST.rep} раз.`);return L}","L.push(`Бил в одну зону дважды подряд: ${ST.rep} раз.`);ST.scars.forEach(s=>L.push(`Шрам: ${s.from}, удар в ${ZA[s.z]}.`));return L}")
R("if(!ST.n)return['Ни одного боя. Первая же дуэль начнёт запись — и её увидят все.'];","if(!ST.n)return['Ни одного боя. Первая же дуэль начнёт запись — и её увидят все.'];if(!ST.scars)ST.scars=[];")
R("function openDos(e){","function openDos(e){DOSE=e;")
R("lines=npcLines(e.data.ai);rec=e.rec;","lines=npcLines(e.data.ai);if(e.insight)lines.push(INS);rec=e.rec;")
R("""${!isMe&&!e.data.noFight?'<button class="go" id="dCall">Вызвать</button>':''}""","""${!isMe&&!e.data.noFight?callBtn(e):''}${isMe&&me.inj?'<button class="go" id="dInj">Восстановление</button>':''}""")
R("""<p class="note">${isMe?'Это видят все на площади.'""","""<p class="note">${e.inj&&!isMe?`${esc(e.name)} восстанавливается после боя. `:''}${isMe?'Это видят все на площади.'""")
R("if($('#dCall'))$('#dCall').onclick=()=>{d.classList.remove('on');openTerms(e)}}","if($('#dCall'))$('#dCall').onclick=()=>{if(me.inj||e.inj)return openDos(e);d.classList.remove('on');openTerms(e)};if($('#dInj'))$('#dInj').onclick=openInj}")
R("$('#me').addEventListener('click',()=>{if(started&&!duel)openDos(me)});","$('#me').addEventListener('click',()=>{if(started&&!duel){$('#inj').classList.remove('on');openDos(me)}});")
R("startDuel(e,s)}};r();t.classList.add('on')}","if(me.inj||e.inj)return toast('Сейчас бой невозможен: травма.');startDuel(e,s)}};r();t.classList.add('on')}")
R("if(k==='escape'){$('#dos').classList.remove('on');$('#terms').classList.remove('on')}","if(k==='escape'){$('#dos').classList.remove('on');$('#terms').classList.remove('on');$('#inj').classList.remove('on')}")

# limp: no running while injured; injured NPCs walk slower
R("sp=fast?3.8:1.55}","sp=me.inj?1.05:fast?3.8:1.55}")
R("if(!sp)sp=e.isMe?(run?3.8:1.55):rnd(1.15,1.3);","if(!sp)sp=e.isMe?(me.inj?1.05:run?3.8:1.55):rnd(1.15,1.3)*(e.inj?.72:1);")
R("$('#bRun').classList.toggle('on',run);","$('#bRun').classList.toggle('on',run&&!me.inj);$('#bRun').disabled=!!me.inj;$('#bRun').style.opacity=me.inj?.4:1;")

# duel bookkeeping
R("duel={opp:o,stake,hp:[20,20],","duel={opp:o,stake,taken:[0,0],opened:[0,0],hitZ:[[0,0,0,0,0],[0,0,0,0,0]],hp:[20,20],")
R("function startDuel(o,stake){ac();","function startDuel(o,stake){if(me.inj||o.inj){toast('Сейчас бой невозможен: травма.');return}ac();")
R("os=wpick(a.sw)","os=wpick(scarW(a.sw))")
R("$('#fread').innerHTML=`<b>Досье ${esc(o.name)}:</b> ${npcLines(a).map(esc).join(' ')}`;","$('#fread').innerHTML=`<b>Досье ${esc(o.name)}:</b> ${[...npcLines(a),...(o.insight?[INS]:[])].map(esc).join(' ')}`;")
R("const w=a.sw.slice();w[d.lastOs]=0;os=wpick(w)","const w=scarW(a.sw);w[d.lastOs]=0;os=wpick(w)")
R("if(myHit){d.wound[1][ms]=1;d.hp[1]=Math.max(0,d.hp[1]-d1)}","if(myHit){d.wound[1][ms]=1;d.hp[1]=Math.max(0,d.hp[1]-d1);d.taken[1]+=d1;if(d1>5)d.opened[1]++;d.hitZ[1][ms]++}")
R("if(oppHit){d.wound[0][os]=1;d.hp[0]=Math.max(0,d.hp[0]-d2)}","if(oppHit){d.wound[0][os]=1;d.hp[0]=Math.max(0,d.hp[0]-d2);d.taken[0]+=d2;if(d2>5)d.opened[0]++;d.hitZ[0][os]++}")
R("if(res==='w')ST.w++;else if(res==='l')ST.l++;else ST.d++;meCard();",
  "if(res==='w')ST.w++;else if(res==='l')ST.l++;else ST.d++;meCard();const zmax=a=>a.indexOf(Math.max(...a));\n if(res==='l')injure(me,d.taken[0],d.opened[0],o,zmax(d.hitZ[0]),d.hp[0]<=0);if(res==='w')injure(o,d.taken[1],d.opened[1],me,zmax(d.hitZ[1]),d.hp[1]<=0);")
R("""<p class="note">${esc(o.name)} уже читает это.</p><div class="btns"><button class="go" id="rA">Реванш</button><button class="b" id="rB">На площадь</button></div>`;""",
  """${res==='l'?`<div class="lab"><span style="color:#ff8a77">${me.inj.lv}</span><span>без боёв ${fmt(me.inj.T)}</span></div><p class="note" style="margin-top:0">Пропущено ${me.inj.D} урона${me.inj.W?`, вскрыто ран: ${me.inj.W}`:''}. Ходить можно, бегать и драться — нет, пока не заживёт.</p>`:res==='w'?`<p class="note">${esc(o.name)} восстанавливается ${fmt(o.inj.T)}. Реванш — после.</p>`:`<p class="note">${esc(o.name)} уже читает это.</p>`}
 <div class="btns">${res==='l'?'<button class="go" id="rH">Восстановиться</button>':res==='d'?'<button class="go" id="rA">Реванш</button>':''}<button class="b" id="rB">На площадь</button></div>`;""")
R("$('#rB').onclick=close;$('#rA').onclick=()=>{close();setTimeout(()=>startDuel(o,d.stake),200)}}",
  "$('#rB').onclick=close;if($('#rA'))$('#rA').onclick=()=>{close();setTimeout(()=>startDuel(o,d.stake),200)};if($('#rH'))$('#rH').onclick=()=>{close();openInj()};\n if(res==='l')setTimeout(()=>{const n=E.find(e=>!e.isMe&&e!==o&&!e.inj);if(n)say(n,'Сходи к музыканту. Помогает.',3500)},3200)}")
open(P,'w').write(s);print('patched',len(s))
