# patch29: Турниры. Запись открыта всем, до 10 бойцов, круговая система (каждый с каждым).
# Командный турнир: команды по двое, в бою соперник меняется после каждого размена, напарники дерутся рядом.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch29' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)

R("/*TUNE-END*/","""var TOURN_MAX=10,TOURN_MIN=3,TEAM_MIN=4,TOURN_SIGN_S=60,TOURN_AT=[.06,.35],TOURN_GAP_S=6,TOURN_PTS=[3,1,0],TOURN_PRIZE=[300,150,75],TEAM_PRIZE=200,TEAM_ROUNDS=8,TEAM_HIT=.5,TOURN_DRAW_P=.08;
var TOURN_JOIN={vesna:.9,kaito:.95,mei:.8,lucia:.85,oskar:.7,amara:.75};   /* кто охотно вступает */
/*TUNE-END*/""")
# интерфейс: строка турнира под часами, кнопка «Турнир» на площади, строка команд в бою
R('<button class="hud" id="me" style="display:none">','<button class="hud" id="tourT"></button><button class="hud" id="me" style="display:none">')
R('<button class="b" id="bBag">Сумка</button>','<button class="b" id="bBag">Сумка</button><button class="b" id="bTour">Турнир</button>')
R('<div id="fhp"></div><div id="fread"></div>','<div id="fhp"></div><div id="fteam"></div><div id="fread"></div>')
# командный бой: после каждого размена — смена соперника и размены напарников
R("if(d.hp[0]<=0||d.hp[1]<=0||d.round>=7||(LAW('firsthit')&&(myHit||oppHit)))return endDuel();","if(d.T){if(await teamStep(d))return endDuel()}else if(d.hp[0]<=0||d.hp[1]<=0||d.round>=7||(LAW('firsthit')&&(myHit||oppHit)))return endDuel();")
R("${Math.min(d.round+1,7)}<small>из 7</small>","${Math.min(d.round+1,d.T?TEAM_ROUNDS:7)}<small>из ${d.T?TEAM_ROUNDS:7}</small>")
# турнирный бой без травм: итог боя не ссылается на травму, которой нет; реванша вне сетки нет
R("${res==='l'?`<div class=\"lab\"><span style=\"color:#ff8a77\">${me.inj.lv}","${res==='l'&&me.inj?`<div class=\"lab\"><span style=\"color:#ff8a77\">${me.inj.lv}")
R(":res==='w'?`<p class=\"note\">${esc(o.name)} восстанавливается",":res==='w'&&o.inj?`<p class=\"note\">${esc(o.name)} восстанавливается")
R("${res==='l'?'<button class=\"go\" id=\"rH\">Восстановиться</button>':res==='d'?'<button class=\"go\" id=\"rA\">Реванш</button>':''}","${res==='l'&&me.inj?'<button class=\"go\" id=\"rH\">Восстановиться</button>':res==='d'&&!(d.m&&d.m.tourn)?'<button class=\"go\" id=\"rA\">Реванш</button>':''}")
R("if(res==='l')setTimeout(()=>{const n=E.find(e=>!e.isMe&&e!==o&&!e.inj);if(n)say(n,'Приложи лёд, пока свежее.',3500)},3200)}","if(res==='l'&&me.inj)setTimeout(()=>{const n=E.find(e=>!e.isMe&&e!==o&&!e.inj);if(n)say(n,'Приложи лёд, пока свежее.',3500)},3200)}")
# участник турнира не уходит с площади с наградой посреди сетки
R("!(BOUT&&(BOUT.a===e||BOUT.b===e)));\n  if(c.length){const e=pick(c);e.away=true","!(BOUT&&(BOUT.a===e||BOUT.b===e))&&!tourBusy(e));\n  if(c.length){const e=pick(c);e.away=true")
# мелочь: «3 раз» → «3 раза»
R("L.push(`Бил в одну зону дважды подряд: ${ST.rep} раз.`)","ST.rep&&L.push(`Бил в одну зону дважды подряд: ${ST.rep} ${plural(ST.rep,'раз','раза','раз')}.`)")
R("L.push(`После пропущенного удара бил туда же ${ST.afterHit[0]} из ${ST.afterHit[1]} раз.`)","L.push(`После пропущенного удара бил туда же: ${ST.afterHit[0]} из ${ST.afterHit[1]}.`)")

CSS=r"""<style>/* patch29 */
#tourT{left:calc(env(safe-area-inset-left) + 30px);top:calc(env(safe-area-inset-top) + 62px);background:none!important;border:0!important;padding:4px 0!important;font:500 9px Inter,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:rgba(241,211,154,.82);cursor:pointer;text-align:left;display:none;max-width:calc(100% - 60px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#tourT.on{display:block}#tourT i{display:inline-block;width:5px;height:5px;border-radius:50%;background:#f1d39a;margin:0 8px 1px 0;animation:tpul 1.6s ease-in-out infinite}
@keyframes tpul{50%{opacity:.25}}
@media (max-width:700px){#tourT{left:20px}}
#bar .b#bTour{color:rgba(241,211,154,.72)}
#terms .trw{display:grid;grid-template-columns:22px 1fr auto 34px;gap:10px;align-items:baseline;padding:9px 0;border-top:1px solid rgba(242,236,226,.1);font:300 14px Inter,sans-serif;color:rgba(242,236,226,.8)}
#terms .trw i{font:500 9px Inter,sans-serif;letter-spacing:.2em;color:rgba(242,236,226,.4);font-style:normal}
#terms .trw span{font:500 9px Inter,sans-serif;letter-spacing:.18em;color:rgba(242,236,226,.45)}
#terms .trw em{font:200 20px Inter,sans-serif;font-style:normal;text-align:right;color:#f2ece2;font-variant-numeric:tabular-nums}
#terms .trw.me{color:#f1d39a}#terms .trw.me em{color:#f1d39a}
#terms .trw.c1 b{color:#f1d39a}
#terms .tch{display:flex;flex-wrap:wrap;gap:6px 14px;margin:14px 0 4px;font:300 14px Inter,sans-serif;color:rgba(242,236,226,.8)}
#terms .tch span{border-bottom:1px solid rgba(242,236,226,.2);padding-bottom:3px}#terms .tch span.me{color:#f1d39a;border-color:#f1d39a}
#terms .tcnt{font:100 64px/1 Inter,sans-serif;color:#f1d39a;margin:18px 0 2px;font-variant-numeric:tabular-nums}
#terms .tlog{margin:12px 0 0;font:300 12.5px/1.6 Inter,sans-serif;color:rgba(242,236,226,.6)}
#terms .tsc{max-height:min(46vh,420px);overflow:auto;margin-top:14px;-webkit-overflow-scrolling:touch}
#terms .trw.th{border:0;padding-bottom:2px;opacity:.45}#terms .trw.th b,#terms .trw.th em{font:500 8px Inter,sans-serif;letter-spacing:.2em;text-transform:uppercase}
#fteam{position:absolute;top:calc(6.5vh + 92px);left:50%;transform:translateX(-50%);width:min(820px,calc(100% - 40px));display:none;grid-template-columns:1fr auto 1fr;gap:20px;font:500 9px Inter,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:rgba(242,236,226,.62);pointer-events:none}
#fteam.on{display:grid}#fteam .r{text-align:right}#fteam b{color:#f2ece2;font-weight:500}#fteam .ko{color:rgba(242,236,226,.28);text-decoration:line-through}
#fteam .mid{color:rgba(241,211,154,.75)}#fteam .lg{grid-column:1/4;text-align:center;font:300 12px Inter,sans-serif;letter-spacing:.02em;text-transform:none;color:rgba(242,236,226,.66);min-height:16px}
#flaw.tm{top:calc(6.5vh + 146px)}@media (max-width:700px){#flaw.tm{top:calc(6.5vh + 160px)}#fteam{top:calc(6.5vh + 104px);gap:10px;font-size:8px;letter-spacing:.12em}}
</style>
</head>"""
R('</head>',CSS)

JS=r"""
/* ---------- patch29: ТУРНИРЫ ---------- */
/* Турнир — один объект CITY.tour; таймеры живут отдельно. */
CITY.tour=null;CITY.tourN={};CITY.champ=null;CITY.tourK=0;
var TOUR_IN=0,INJ_OFF=0,TOURI=null;
function tActive(){const t=CITY.tour;return!!t&&(t.st==='sign'||t.st==='run')}
function tourBusy(e){const t=CITY.tour;return!!t&&t.st==='run'&&t.ppl.includes(key(e))&&!t.out.includes(key(e))}
function tName(k){const e=byId(k);return e?nm(e):'—'}
function uName(t,i){return t.units[i].map(tName).join(' и ')}
function uOf(t,k){return t.units?t.units.findIndex(u=>u.includes(k)):-1}
function tN(e){const k=key(e);return CITY.tourN[k]||(CITY.tourN[k]={solo:0,team:0,played:0})}
function tourCands(){return E.filter(e=>e.isMe?started:(!!e.data&&!e.data.noFight&&!e.away))}
/* круговая система: каждый с каждым, n−1 туров (n нечётное — у одного выходной) */
function tourRR(n){const a=[...Array(n).keys()];if(n%2)a.push(-1);const m=a.length,R=[];for(let r=0;r<m-1;r++){const P=[];for(let i=0;i<m/2;i++){const x=a[i],y=a[m-1-i];if(x>=0&&y>=0)P.push(r%2?[y,x]:[x,y])}R.push(P);a.splice(1,0,a.pop())}return R}
/* запись */
function tourOpen(kind,by){if(tActive())return false;const t=CITY.tour={id:Date.now(),kind,st:'sign',ppl:[],out:[],end:Date.now()+TOURN_SIGN_S*1000,by:by?key(by):null,r:0,units:null,tab:null,sched:null,log:[],cur:null};
 announce(kind==='team'?'КОМАНДНЫЙ ТУРНИР':'ТУРНИР',`запись открыта · до ${TOURN_MAX} бойцов${by&&!by.isMe?' · '+gw(by,'объявил','объявила')+' '+by.name:''}`,2);
 tourCands().filter(e=>!e.isMe).forEach(e=>{if(!e.inj&&Math.random()<(TOURN_JOIN[e.id]??.7))setTimeout(()=>tourJoin(e),(e===by?.5:rnd(3,TOURN_SIGN_S*.75))*1000)});
 if(by&&by.isMe)tourJoin(me);else if(started)whenFree(()=>{if(CITY.tour===t&&t.st==='sign'&&!t.ppl.includes('me'))tourPanel()});
 clearInterval(TOURI);TOURI=setInterval(()=>tourTick(t),500);tourHud();return true}
function tourJoin(e){const t=CITY.tour;if(!t||t.st!=='sign')return;const k=key(e);if(t.ppl.includes(k))return;if(t.ppl.length>=TOURN_MAX){if(e.isMe)toast('Мест нет: в турнире уже 10 бойцов.');return}
 if(e.isMe&&!canFight()){toast('С травмой в турнир не берут. Сначала восстановись.',3600);return}if(!e.isMe&&(e.inj||e.away))return;
 t.ppl.push(k);if(e.isMe){toast(`Ты в турнире · ${t.ppl.length} из ${TOURN_MAX}. Старт — когда закроется запись.`,3600);sfx('coin')}
 else{if(!e.busy)say(e,pick(['Я в деле.','Записывай.','Турнир? Иду.','Без меня не начинайте.']),2600);if(started&&onPlaza(me)&&!duel&&!SPOT)toast(`${e.name} ${gw(e,'вступил','вступила')} в турнир · ${t.ppl.length} из ${TOURN_MAX}`,2400)}
 tourHud();tourPanelRefresh()}
function tourTick(t){if(CITY.tour!==t){clearInterval(TOURI);return}if(t.st==='sign'&&Date.now()>=t.end)tourStart(t);tourHud();const c=$('#tCnt');if(c&&t.st==='sign')c.textContent=Math.max(0,Math.ceil((t.end-Date.now())/1000))}
function tourStart(t){const n=t.ppl.length,min=t.kind==='team'?TEAM_MIN:TOURN_MIN;tourPanelRefresh(true);
 if(n<min){t.st='done';t.cancel=1;announce('ТУРНИР ОТМЕНЁН',`записалось ${n} — нужно хотя бы ${min}`,1);tourHud();return}
 t.st='run';const S=t.ppl.slice().sort((a,b)=>RATE(byId(b)).r-RATE(byId(a)).r);
 if(t.kind==='team'){const T=Math.floor(n/2),U=[...Array(T)].map(()=>[]);S.forEach((k,i)=>{const row=Math.floor(i/T),j=i%T,ti=row%2?T-1-j:j;U[Math.min(ti,T-1)].push(k)});t.units=U}
 else t.units=t.ppl.map(k=>[k]);
 t.sched=tourRR(t.units.length);t.tab=t.units.map(()=>({p:0,w:0,d:0,l:0,f:0,g:0}));t.ppl.forEach(k=>{const e=byId(k);if(e)tN(e).played++});
 announce(t.kind==='team'?'КОМАНДНЫЙ ТУРНИР НАЧАЛСЯ':'ТУРНИР НАЧАЛСЯ',`${t.kind==='team'?t.units.length+' '+plural(t.units.length,'команда','команды','команд'):n+' '+plural(n,'боец','бойца','бойцов')} · ${t.sched.length} ${plural(t.sched.length,'тур','тура','туров')} · каждый с каждым`,2);
 if(t.ppl.includes('me'))setTimeout(()=>toast(t.kind==='team'?`Твоя команда: ${uName(t,uOf(t,'me'))}.`:'Сетка готова. Твой соперник подойдёт сам.',4200),3500);
 tourHud();setTimeout(()=>tourRound(t),4500)}
/* очки и таблица */
function tRec(t,i,j,res,mg){const A=t.tab[i],B=t.tab[j];A.g++;B.g++;if(res==='d'){A.d++;B.d++;A.p+=TOURN_PTS[1];B.p+=TOURN_PTS[1]}else{A.w++;B.l++;A.p+=TOURN_PTS[0];B.p+=TOURN_PTS[2];A.f+=mg||0;B.f-=mg||0}}
function tOrder(t){return t.units.map((u,i)=>i).sort((a,b)=>t.tab[b].p-t.tab[a].p||t.tab[b].f-t.tab[a].f||t.tab[b].w-t.tab[a].w)}
function tPlace(t,i){return tOrder(t).indexOf(i)+1}
/* бой двух NPC — по силе, без травм */
function simSolo(a,b){if(allied(a,b))return{res:'d',mg:0,why:'союзники — ничья'};if(Math.random()<TOURN_DRAW_P)return{res:'d',mg:0};const aw=Math.random()<bStr(a)/(bStr(a)+bStr(b));return{res:aw?'a':'b',mg:5*(1+Math.floor(Math.random()*4))}}
function teamEx(T,a,b,log){const ka=key(a),kb=key(b),p=cl(TEAM_HIT+(bStr(a)-bStr(b))*.25,.22,.8),hit=Math.random()<p,z=Math.floor(Math.random()*5);
 if(!a.isMe&&T.vis){a.anim={m:'strike',z,t:0,dur:.46};b.anim=hit?{m:'hit',z,t:0,dur:.55}:{m:'block',z:Math.min(z,3),t:0,dur:.6};setTimeout(()=>{[a,b].forEach(e=>{if(T.hp[key(e)]>0&&!(duel&&duel.opp===e))e.anim={m:'guard'}})},760)}
 if(hit){T.hp[kb]=Math.max(0,T.hp[kb]-5);log&&log.push(`${nm(a)} → ${nm(b)} · −5`);if(T.hp[kb]<=0){log&&log.push(`${nm(b)} ${gw(b,'выбыл','выбыла')}`);if(T.vis&&!b.isMe)setTimeout(()=>b.anim={m:'down',t:0,dur:1.1},700)}}else log&&log.push(`${nm(a)} → ${nm(b)} · блок`)}
function teamRound(T,skip){const al=x=>T.hp[key(x)]>0,A=T.A.filter(al),B=T.B.filter(al);if(!A.length||!B.length)return;const log=[];
 A.forEach((m,i)=>{if(skip&&skip.includes(m))return;const pool=B.filter(f=>!(skip&&skip.includes(f))&&al(f));const f=pool.length?pool[(i+T.k)%pool.length]:null;if(!f||!al(m))return;teamEx(T,m,f,log);if(al(f))teamEx(T,f,m,log)});
 T.k++;T.log=log.slice(-3)}
function tSum(T,S){return S.reduce((x,e)=>x+T.hp[key(e)],0)}
function simTeam(A,B){const T={A,B,hp:{},k:0};[...A,...B].forEach(e=>T.hp[key(e)]=20);for(let r=0;r<TEAM_ROUNDS&&tSum(T,A)>0&&tSum(T,B)>0;r++)teamRound(T);const a=tSum(T,A),b=tSum(T,B);return{res:a>b?'a':a<b?'b':'d',mg:Math.abs(a-b)}}
/* тур */
function tourRound(t){if(CITY.tour!==t||t.st!=='run')return;if(t.r>=t.sched.length)return tourEnd(t);
 const P=t.sched[t.r],mu=uOf(t,'me'),meIn=mu>=0&&!t.out.includes('me');const mine=meIn?P.find(p=>p.includes(mu)):null;t.cur={pend:new Set(),done:{}};
 if(started&&onPlaza(me))toast(`Тур ${t.r+1} из ${t.sched.length}${mine?'':' · ты смотришь'}`,2600);tourHud();
 if(mine){t.cur.pend.add('me');tourCallMe(t,mine)}
 else if(t.kind==='solo'){const f=P.map(p=>p.map(i=>byId(t.units[i][0]))).filter(([a,b])=>a&&b&&!a.isMe&&!b.isMe&&!allied(a,b)).sort((x,y)=>bStr(y[0])+bStr(y[1])-bStr(x[0])-bStr(x[1]))[0];
  if(f){t.cur.pend.add('f');t.cur.feat=f.map(key);setTimeout(()=>tourFeat(t,f),1800)}}
 if(!t.cur.pend.size)setTimeout(()=>tourRoundEnd(t),TOURN_GAP_S*1000)}
/* главный бой тура — на площади, все смотрят */
function tourFeat(t,[a,b]){if(CITY.tour!==t||!t.cur||!t.cur.pend.has('f'))return;const fin=()=>{t.cur.pend.delete('f');tourMaybeEnd(t)};
 if(BOUT||duel||a.away||b.away){fin();return}[a,b].forEach(e=>{if(!e.inj)e.busy=false});TOUR_IN=1;let ok5=false;try{ok5=npcBout(a,b,{tourn:true,tm:t.id,tr:t.r,say:pick(['Турнир. Начали.','По сетке. Ты и я.','Тур '+(t.r+1)+'. Выходи.'])})}finally{TOUR_IN=0}
 if(!ok5)fin();else{const w=()=>{if(BOUT&&(BOUT.a===a||BOUT.a===b))setTimeout(w,500)};setTimeout(w,500)}}
/* игрок: соперник по сетке подходит сам */
function tourCallMe(t,pair){const mu=uOf(t,'me'),ou=pair[0]===mu?pair[1]:pair[0],team=t.kind==='team';
 const myU=t.units[mu].map(byId),opU=t.units[ou].map(byId),h=opU[0];
 if(!team&&allied(me,h)){t.cur.done[[...pair].sort().join('|')]=1;tRec(t,mu,ou,'d',0);t.log.push(`Тур ${t.r+1}: ${nm(me)} — ${h.name} · ничья (союзники не дерутся)`);toast(`${h.name} — твой союзник: ничья без боя.`,3600);t.cur.pend.delete('me');return tourMaybeEnd(t)}
 let tries=0;const go=()=>{if(CITY.tour!==t||t.st!=='run'||!t.cur||!t.cur.pend.has('me'))return;if(t.out.includes('me'))return;
  if(duel||!started||document.hidden){setTimeout(go,1500);return}
  if(!canFight()){tourForfeit(t,mu,ou,'травма');return}
  const hh=opU.find(e=>!e.inj&&!e.away)||h;if(hh.busy&&!(BOUT&&(BOUT.a===hh||BOUT.b===hh)))hh.busy=false;
  const tb=t.tab[mu],ob=t.tab[ou];
  const o=team?{sub:`командный турнир · тур ${t.r+1} из ${t.sched.length}`,big:`${t.r+1}/${t.sched.length}`,bigSub:'тур · командный',say1:'Команда, на выход.',say2:'Наш бой по сетке.',
    lines:[['Твоя команда',myU.map(nm).join(' · ')],['Соперники',opU.map(e=>e.name).join(' · ')],['Таблица',`${team?'вы':'ты'} ${tPlace(t,mu)}-${team?'е':'й'} · ${tb.p} очк. · ${team?'они':h.name} ${tPlace(t,ou)}-${team?'е':'й'}`]],
    note:'Соперник меняется после каждого размена. Напарники дерутся рядом. Побеждает команда, у которой больше здоровья. Без ставок и травм.',acc:'В бой',ref:'Сняться с турнира',refuse:()=>tourWithdraw(t),
    m:{tourn:true,team:true,tm:t.id,tr:t.r,A:myU.map(key),B:opU.map(key),nodbl:true,why:`Командный турнир · тур ${t.r+1}.`}}
   :{sub:`турнир · тур ${t.r+1} из ${t.sched.length}`,big:`${t.r+1}/${t.sched.length}`,bigSub:'тур · каждый с каждым',say1:'Турнир. Твой тур.',say2:'По сетке — ты и я.',
    lines:[['Соперник',`${hh.name} · ${ob.p} очк. · ${tPlace(t,ou)}-е место`],['Ты',`${tb.p} очк. · ${tPlace(t,mu)}-е место`]],
    note:`Без ставок и без травм. Победа — ${TOURN_PTS[0]} очка, ничья — ${TOURN_PTS[1]}.`,acc:'В бой',ref:'Сняться с турнира',refuse:()=>tourWithdraw(t),
    m:{tourn:true,tm:t.id,tr:t.r,nodbl:true,why:`Турнир · тур ${t.r+1}.`}};
  o.fail=()=>setTimeout(go,1500);if(TPV&&$('#terms').classList.contains('on')){$('#terms').classList.remove('on');TPV=0}
  if(tries>=TOUR_WAIT_TRIES){tourForfeit(t,mu,ou,'не вышел к бою');return}
  TOUR_IN=1;let ok5=false;try{ok5=npcCall(hh,o)}finally{TOUR_IN=0}if(!ok5){if(++tries%8===0&&started&&onPlaza(me)&&!duel)toast(`Турнир ждёт тебя: ${hh.name} — тур ${t.r+1}. Закрой окна.`,3000);setTimeout(go,1500)}};
 setTimeout(go,1200)}
var TOUR_WAIT_TRIES=60;
function tourForfeit(t,mu,ou,why){tRec(t,ou,mu,'w',10);if(t.cur)t.cur.done[[mu,ou].sort().join('|')]=1;t.log.push(`Тур ${t.r+1}: ${uName(t,ou)} — победа без боя (${why})`);if(t.cur){t.cur.pend.delete('me')}toast(`Техническое поражение: ${why}.`,3600);tourMaybeEnd(t)}
function tourWithdraw(t){if(!t.out.includes('me'))t.out.push('me');const mu=uOf(t,'me');announce('СНЯЛСЯ С ТУРНИРА',`${me.name}${t.kind==='team'?' · команда доиграет без тебя':' · оставшиеся бои — поражения'}`,1);
 if(t.cur&&t.cur.pend.has('me')){t.cur.pend.delete('me');const P=t.sched[t.r].find(p=>p.includes(mu));if(P){const ou=P[0]===mu?P[1]:P[0];if(t.kind==='team'){t.cur.forceSim=1}else{tRec(t,ou,mu,'w',10);t.cur.done[[...P].sort().join('|')]=1}}}tourHud();tourMaybeEnd(t)}
/* результат боя с игроком или главного боя */
RESH.push((w,l,m,draw,d)=>{if(!m||!m.tm)return;const t=CITY.tour;if(!t||t.id!==m.tm||t.st!=='run'||!t.cur||m.tr!==t.r)return;
 const iw=uOf(t,key(w)),il=uOf(t,key(l));if(iw<0||il<0)return;const mg=d?Math.abs(d.hp[0]-d.hp[1]):5*(1+Math.floor(Math.random()*3));
 tRec(t,iw,il,draw?'d':'w',mg);t.cur.done[[iw,il].sort().join('|')]=1;t.log.push(`Тур ${t.r+1}: ${draw?`${uName(t,iw)} — ${uName(t,il)} · ничья`:`${uName(t,iw)} ${t.units[iw].length>1?'побеждают':gw(w,'побеждает','побеждает')} ${uName(t,il)}`}`);
 const mine=w.isMe||l.isMe||(t.kind==='team'&&(t.units[iw].includes('me')||t.units[il].includes('me')));
 if(m.notes&&mine){const mu=uOf(t,'me');m.notes.push(`Турнир · тур ${t.r+1} из ${t.sched.length}: ${draw?'ничья, +'+TOURN_PTS[1]:(t.units[iw].includes('me')?'победа, +'+TOURN_PTS[0]:'поражение')} · ты ${tPlace(t,mu)}-${t.kind==='team'?'е':'й'} · ${t.tab[mu].p} очк.`)}
 setTimeout(()=>{if(!t.cur)return;if(mine)t.cur.pend.delete('me');else t.cur.pend.delete('f');tourMaybeEnd(t)},mine?0:2400)});
/* командный бой игрока не трогает рейтинг, следы и прочие механики один на один */
{const _fr=fireRes;fireRes=function(w,l,m,draw,d){if(m&&m.team&&m.tourn){tourTeamRes(w,l,m,draw,d);return}return _fr(w,l,m,draw,d)}}
function tourTeamRes(w,l,m,draw,d){const t=CITY.tour;if(!t||t.id!==m.tm||!t.cur||m.tr!==t.r)return;const mu=uOf(t,'me'),P=t.sched[t.r].find(p=>p.includes(mu));if(!P)return;const ou=P[0]===mu?P[1]:P[0],T=d&&d.T;
 const a=d?d.hp[0]:0,b=d?d.hp[1]:0,res=a===b?'d':a>b?'w':'l';if(res==='d')tRec(t,mu,ou,'d',0);else if(res==='w')tRec(t,mu,ou,'w',a-b);else tRec(t,ou,mu,'w',b-a);t.cur.done[[...P].sort().join('|')]=1;
 t.log.push(`Тур ${t.r+1}: ${uName(t,mu)} — ${uName(t,ou)} · ${a} : ${b}`);if(m.notes){m.notes.push(`Командный турнир · тур ${t.r+1}: ${res==='w'?'победа, +'+TOURN_PTS[0]:res==='d'?'ничья, +'+TOURN_PTS[1]:'поражение'} · здоровье команд ${a} : ${b} · вы ${tPlace(t,mu)}-е`)}
 t.cur.pend.delete('me');tourMaybeEnd(t)}
function tourMaybeEnd(t){if(!t.cur||t.cur.pend.size||t.cur.ending)return;t.cur.ending=1;setTimeout(()=>tourRoundEnd(t),1500)}
function tourRoundEnd(t){if(CITY.tour!==t||t.st!=='run'||!t.cur)return;const P=t.sched[t.r],out=[];
 P.forEach(([i,j])=>{const k=[i,j].sort().join('|');if(t.cur.done[k])return;const A=t.units[i].map(byId),B=t.units[j].map(byId);let r;
  if(t.kind==='team'){const mu=uOf(t,'me');const A2=A.filter(e=>!(e.isMe&&t.out.includes('me'))),B2=B.filter(e=>!(e.isMe&&t.out.includes('me')));r=A2.length&&B2.length?simTeam(A2,B2):{res:A2.length?'a':'b',mg:10}}
  else{const ao=t.out.includes(t.units[i][0]),bo=t.out.includes(t.units[j][0]);r=ao&&bo?{res:'d',mg:0}:ao?{res:'b',mg:10}:bo?{res:'a',mg:10}:simSolo(A[0],B[0]);
   if(!ao&&!bo&&r.res!=='d'&&!r.why){const w=r.res==='a'?A[0]:B[0],l=r.res==='a'?B[0]:A[0];if(!w.isMe&&!l.isMe){recAdd(w,true);recAdd(l,false);fireRes(w,l,{tourn:true,sim:1},false,null)}}}
  if(r.res==='d')tRec(t,i,j,'d',0);else if(r.res==='a')tRec(t,i,j,'w',r.mg);else tRec(t,j,i,'w',r.mg);
  const s=r.res==='d'?`${uName(t,i)} — ${uName(t,j)} · ничья${r.why?' ('+r.why+')':''}`:`${uName(t,r.res==='a'?i:j)} ${t.kind==='team'?'побеждают':'побеждает'} ${uName(t,r.res==='a'?j:i)}`;t.log.push(`Тур ${t.r+1}: ${s}`);out.push(s)});
 const lead=tOrder(t)[0];if(started&&onPlaza(me)&&!duel)toast(`Тур ${t.r+1} сыгран${out.length?' · '+out[0]:''} · лидер — ${uName(t,lead)}`,4200);
 t.cur=null;t.r++;tourHud();tourPanelRefresh();setTimeout(()=>tourRound(t),TOURN_GAP_S*1000)}
/* финал турнира */
function tourEnd(t){t.st='done';const O=tOrder(t),cu=t.units[O[0]],pay=(k,v)=>{const e=byId(k);if(!e||!v)return;if(e.isMe){WALLET+=v;meCard()}else e.purse=purse(e)+v};
 if(t.kind==='team'){cu.forEach(k=>{pay(k,TEAM_PRIZE);const e=byId(k);if(e)tN(e).team++});announce('КОМАНДНЫЙ ТУРНИР',`${gw(byId(cu[0]),'победили','победили')} ${uName(t,O[0])} · по ${TEAM_PRIZE} каждому`,3)}
 else{O.slice(0,3).forEach((i,p)=>pay(t.units[i][0],TOURN_PRIZE[p]));const c=byId(cu[0]);if(c)tN(c).solo++;
  announce('ЧЕМПИОН ТУРНИРА',`${nm(c)} · ${t.tab[O[0]].p} очк. · +${TOURN_PRIZE[0]}${O[1]!=null?' · 2-е — '+uName(t,O[1]):''}${O[2]!=null?' · 3-е — '+uName(t,O[2]):''}`,3)}
 CITY.champ={keys:cu.slice(),kind:t.kind,night:CITY.night};sfx('rise');
 if(t.ppl.includes('me')){const mu=uOf(t,'me'),p=tPlace(t,mu);setTimeout(()=>toast(p===1?'Турнир твой.':`Турнир окончен: ты ${p}-${t.kind==='team'?'е':'й'} из ${t.units.length}.`,4200),2500)}
 tourHud();tourPanelRefresh();setTimeout(()=>{if(CITY.tour===t){clearInterval(TOURI);tourHud()}},180e3)}
/* командный бой игрока: состав, смена соперника, напарники рядом */
function benchPos(side,i){const p=side?[805+i*52,792+(i%2)*18]:[520-i*52,792+(i%2)*18];let k=0;while(!ok(p[0],p[1])&&k++<30){p[0]+=(662-p[0])*.1;p[1]+=(780-p[1])*.1}return p}
function teamInit(d){const A=d.m.A.map(byId).filter(Boolean),B=d.m.B.map(byId).filter(Boolean);const T=d.T={A,B,hp:{},w:{},log:[],k:0,vis:1};[...A,...B].forEach(e=>{T.hp[key(e)]=20;e.busy=true});
 A.filter(e=>!e.isMe).forEach((e,i)=>{const p=benchPos(0,i);e.tx=p[0];e.ty=p[1];e.onArrive=()=>{e.view='side';e.dir=1;faceTo(e,662,778);e.anim={m:'guard'}}});
 B.filter(e=>e!==d.opp).forEach((e,i)=>{const p=benchPos(1,i);e.tx=p[0];e.ty=p[1];e.onArrive=()=>{e.view='side';e.dir=-1;faceTo(e,662,778);e.anim={m:'guard'}}})}
async function swapOpp(d,nx){const o=d.opp,T=d.T,dead=T.hp[key(o)]<=0,bi=T.B.indexOf(o),p=benchPos(1,Math.max(0,bi));
 big(nx.name,'cool','выходит');o.mir=false;o.anim=null;o.tx=p[0];o.ty=p[1];nx.anim=null;nx.tx=737;nx.ty=778;
 for(let k=0;k<26&&(o.tx!=null||nx.tx!=null);k++)await sleep(100);if(nx.tx!=null){nx.x=737;nx.y=778;nx.tx=null}if(o.tx!=null){o.x=p[0];o.y=p[1];o.tx=null}
 nx.view='side';nx.dir=-1;nx.yaw=-Math.PI/2;nx.mir=true;nx.anim={m:'guard'};o.view='side';o.dir=-1;faceTo(o,662,778);o.anim=dead?{m:'down',t:0,dur:1.1}:{m:'guard'};
 d.opp=nx;d.hp[1]=T.hp[key(nx)];d.wound[1]=(T.w[key(nx)]||[0,0,0,0,0]).slice();d.lastOs=null;d.lastOppHit=false;d.dbl=false;d.read=null;d.pOs=null;d.pOg=null;renderFight()}
async function teamStep(d){const T=d.T,o=d.opp;T.hp.me=d.hp[0];T.hp[key(o)]=d.hp[1];T.w[key(o)]=d.wound[1].slice();const al=x=>T.hp[key(x)]>0;
 teamRound(T,[me,o]);T.hp.me=d.hp[0];renderTeam();
 const sA=()=>tSum(T,T.A),sB=()=>tSum(T,T.B);
 if(sA()<=0||sB()<=0||d.round>=TEAM_ROUNDS){d.hp=[sA(),sB()];return true}
 if(T.hp.me<=0){big('Ты выбыл','red','напарники доигрывают');await sleep(1500);while(sA()>0&&sB()>0&&d.round<TEAM_ROUNDS){teamRound(T);d.round++;renderTeam();await sleep(900)}d.hp=[sA(),sB()];return true}
 const i0=T.B.indexOf(o);let nx=null;for(let j=1;j<=T.B.length;j++){const c=T.B[(i0+j)%T.B.length];if(al(c)){nx=c;break}}
 if(nx&&nx!==o)await swapOpp(d,nx);return false}
function renderTeam(){const el=$('#fteam'),d=duel;if(!el)return;if(!d||!d.T){el.classList.remove('on');return}const T=d.T;if(d.opp)T.hp[key(d.opp)]=Math.min(T.hp[key(d.opp)],d.hp[1]);T.hp.me=Math.min(T.hp.me??20,d.hp[0]);
 const row=S=>S.map(e=>`<span class="${T.hp[key(e)]>0?'':'ko'}">${esc(nm(e))} <b>${T.hp[key(e)]}</b></span>`).join(' · ');
 el.innerHTML=`<div>${row(T.A)}</div><div class="mid">команды · ${tSum(T,T.A)} : ${tSum(T,T.B)}</div><div class="r">${row(T.B)}</div><div class="lg">${esc((T.log||[]).join(' · '))}</div>`;el.classList.add('on')}
{const _rf=renderFight;renderFight=function(){_rf();renderTeam();const f=$('#flaw');if(!f)return;const L=lawNow(),tn=duel&&duel.m&&duel.m.tourn;if(tn&&L&&TOUR_LAW_OFF.includes(L.k))f.textContent='';f.classList.toggle('tm',!!(duel&&duel.T))}}
var TOUR_LAW_OFF=['injhalf','nameonly','nodbl','bounty2'];
{const _l=lawLab;lawLab=function(){const L=lawNow();if((TOUR_IN||tourBusy(me))&&L&&TOUR_LAW_OFF.includes(L.k))return'';return _l()}}
{const _sd=startDuel;startDuel=function(o,st,f){_sd(o,st,f);const d=duel;if(!d||d.opp!==o||!d.m||!d.m.tourn)return;d.bnt=0;d.myBnt=0;if(d.m.team&&!d.T)teamInit(d)}}
/* турнирные бои без травм */
{const _ij=injure;injure=function(...a){if(INJ_OFF)return;return _ij(...a)}}
{const _ed=endDuel;endDuel=function(){const d=duel,tt=d&&d.m&&d.m.tourn;if(tt)INJ_OFF=1;try{return _ed()}finally{INJ_OFF=0}}}
{const _be=boutEnd;boutEnd=function(i,aw){const B=BOUT,tt=B&&B.m&&B.m.tourn;if(tt)INJ_OFF=1;try{return _be(i,aw)}finally{INJ_OFF=0}}}
/* участников турнира не дёргают другие механики, пока идёт сетка */
{const _fn=freeNPC;freeNPC=function(e){if(!TOUR_IN&&e&&tourBusy(e))return false;return _fn(e)}}
{const _nc=npcCall;npcCall=function(h,o){if(!TOUR_IN&&tourBusy(me))return false;return _nc(h,o)}}
{const _hu=hunt;hunt=function(h,b){if(tourBusy(me))return;return _hu(h,b)}}
{const _cc=chronCands;chronCands=function(){return _cc().filter(e=>!tourBusy(e))}}
{const _ot=openTerms;openTerms=function(e,ctx){if(e&&tourBusy(e)&&!tourBusy(me)){toast(`${e.name} в турнире. Вызов — после сетки.`,3000);return}return _ot(e,ctx)}}
/* итог боя: строка турнира */
{const _ph=payHTML;payHTML=function(d,res,P,o){let h=_ph(d,res,P,o);if(d.m&&d.m.tourn&&d.T){h+=`<div class="lab"><span>Здоровье команд</span><span>${tSum(d.T,d.T.A)} : ${tSum(d.T,d.T.B)}</span></div>`}return h}}
/* строка под часами */
function tourHud(){const el=$('#tourT');if(!el)return;const t=CITY.tour;if(!t||(t.st==='done'&&Date.now()-(t.doneAt=t.doneAt||Date.now())>180e3)){el.classList.remove('on');return}
 const T=t.kind==='team'?'командный турнир':'турнир';let x='';
 if(t.st==='sign'){const sec=Math.max(0,Math.ceil((t.end-Date.now())/1000));x=`${T} · запись ${sec} с · ${t.ppl.length} из ${TOURN_MAX}${t.ppl.includes('me')?' · ты в деле':' · вступить'}`}
 else if(t.st==='run'){const mu=uOf(t,'me');x=`${T} · тур ${Math.min(t.r+1,t.sched.length)} из ${t.sched.length}`+(mu>=0&&!t.out.includes('me')?` · ты ${tPlace(t,mu)}-${t.kind==='team'?'е':'й'} · ${t.tab[mu].p} очк.`:` · лидер ${uName(t,tOrder(t)[0])}`)}
 else x=t.cancel?`${T} отменён`:`${T} · ${t.kind==='team'?'победили':'чемпион'} ${uName(t,tOrder(t)[0])}`;
 el.innerHTML=`<i></i>${esc(x)}`;el.classList.add('on')}
$('#tourT').onclick=()=>{if(started&&!duel)tourPanel()};$('#bTour').onclick=()=>{if(started&&!duel)tourPanel()};
addEventListener('keydown',ev=>{if(ev.code==='KeyT'&&!ev.shiftKey&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&!/INPUT|TEXTAREA/.test((ev.target||{}).tagName||'')&&started&&!duel){ev.preventDefault();tourPanel()}});
/* окно турнира: запись, таблица, итог */
var TPV=0;
function tourPanel(){if(duel)return;closeSpot();document.querySelectorAll('.panel.on:not(#intro)').forEach(x=>x.classList.remove('on'));const t=CITY.tour,el=$('#terms');TPV=1;
 const rules=k=>k==='team'?`Команды по двое (сильный со слабым). В бою соперник меняется после каждого размена, напарники дерутся рядом. Побеждает команда, у которой больше здоровья. Каждая команда с каждой. Победившей команде — по ${TEAM_PRIZE} каждому.`
  :`Каждый с каждым по одному бою. Победа — ${TOURN_PTS[0]} очка, ничья — ${TOURN_PTS[1]}. Без ставок и без травм. Призы от города: ${TOURN_PRIZE.join(' · ')}.`;
 let h='';
 if(!t||t.st==='done'&&!t.units){h=`<h3>Турнир</h3><p class="sub">${t&&t.cancel?'прошлый отменён · ':''}объяви — вступить смогут все на площади</p>
  <div class="lw0"><button class="lw" data-k="solo">Турнир<small>каждый с каждым · до ${TOURN_MAX} бойцов</small></button><button class="lw" data-k="team">Командный турнир<small>соперник меняется на каждом размене</small></button></div>
  <div class="btns"><button class="b" id="tX">Закрыть</button></div>`}
 else if(t.st==='sign'){const joined=t.ppl.includes('me'),min=t.kind==='team'?TEAM_MIN:TOURN_MIN;
  h=`<h3>${t.kind==='team'?'Командный турнир':'Турнир'}</h3><p class="sub">запись открыта · ${t.ppl.length} из ${TOURN_MAX}</p><div class="tcnt" id="tCnt">${Math.max(0,Math.ceil((t.end-Date.now())/1000))}</div><p class="sub">секунд до старта</p>
  <div class="tch">${t.ppl.length?t.ppl.map(k=>`<span class="${k==='me'?'me':''}">${esc(tName(k))}</span>`).join(''):'<span>пока никого</span>'}</div><p class="note">${rules(t.kind)}</p>
  <div class="btns">${joined?(t.ppl.length>=min?'<button class="go" id="tNow">Начать сейчас</button>':''):'<button class="go" id="tJ">Вступить</button>'}<button class="b" id="tX">${joined?'Закрыть':'Не сейчас'}</button></div>`}
 else{const O=tOrder(t),mu=uOf(t,'me');let nx='';if(t.st==='run'&&mu>=0&&!t.out.includes('me')){for(let r=t.r;r<t.sched.length;r++){const p=t.sched[r].find(p=>p.includes(mu));if(p){nx=`Твой ${r===t.r?'бой в этом туре':'следующий бой — тур '+(r+1)}: ${uName(t,p[0]===mu?p[1]:p[0])}`;break}}}
  h=`<h3>${t.kind==='team'?'Командный турнир':'Турнир'}</h3><p class="sub">${t.st==='run'?`тур ${Math.min(t.r+1,t.sched.length)} из ${t.sched.length} · каждый с каждым`:'завершён'}</p>
  <div class="tsc"><div class="trw th"><i></i><b>${t.kind==='team'?'команда':'боец'}</b><span>в–н–п · разница</span><em>очк.</em></div>${O.map((i,p)=>{const b=t.tab[i];return`<div class="trw${t.units[i].includes('me')?' me':''}${p===0&&t.st==='done'?' c1':''}"><i>${p+1}</i><b>${esc(uName(t,i))}</b><span>${b.w}–${b.d}–${b.l}${b.f?` · ${b.f>0?'+':'−'}${Math.abs(b.f)}`:''}</span><em>${b.p}</em></div>`}).join('')}
  ${nx?`<p class="note">${esc(nx)}</p>`:''}${t.log.length?`<div class="tlog">${t.log.slice(-6).reverse().map(esc).join('<br>')}</div>`:''}</div>
  <div class="btns">${t.st==='done'&&!tActive()?'<button class="go" id="tNew">Объявить новый</button>':''}<button class="b" id="tX">Закрыть</button></div>`}
 el.innerHTML=h;el.classList.remove('lock');el.classList.add('on');try{tick()}catch(_){}
 const off=()=>{el.classList.remove('on');TPV=0};
 if($('#tX'))$('#tX').onclick=off;if($('#tJ'))$('#tJ').onclick=()=>{tourJoin(me);tourPanel()};if($('#tNow'))$('#tNow').onclick=()=>{off();const c=CITY.tour;if(c&&c.st==='sign')tourStart(c)};
 if($('#tNew'))$('#tNew').onclick=()=>{CITY.tour=null;tourPanel()};
 el.querySelectorAll('.lw[data-k]').forEach(b=>b.onclick=()=>{off();tourOpen(b.dataset.k,me)})}
function tourPanelRefresh(force){if(!TPV||!$('#terms').classList.contains('on'))return;if($('#terms h3')&&/Турнир|турнир/.test($('#terms h3').textContent))tourPanel()}
/* NPC объявляют турнир сами — раз за ночь, обычный и командный по очереди */
NIGHTH.push(()=>{if(SKIP||!started||tActive())return;const T=CITY.tourAt||(CITY.tourAt={});if(T.n!==CITY.night){T.n=CITY.night;T.f=rnd(...TOURN_AT);T.done=0}
 if(T.done||nightFrac()<T.f||duel||BOUT)return;T.done=1;const by=pick(E.filter(e=>!e.isMe&&e.data&&!e.data.noFight&&!e.away&&!e.inj))||null;CITY.tourK^=1;
 if(by)say(by,'Турнир! Кто со мной?',3200);tourOpen(CITY.tourK?'solo':'team',by)});
/* чемпион виден над головой, пока не сыграют новый турнир */
TAGH.push(e=>{const c=CITY.champ;if(!c||!c.keys.includes(key(e))||(CITY.tour&&CITY.tour.st==='run'))return null;return[c.kind==='team'?'ПОБЕДИТЕЛЬ КОМАНДНОГО':'ЧЕМПИОН ТУРНИРА','rgba(241,211,154,.92)']});
SPOTH.push(e=>{const t=CITY.tour;if(!t||!t.units||t.st!=='run'||!t.ppl.includes(key(e)))return null;const i=uOf(t,key(e));return[`В турнире · ${tPlace(t,i)}-е место · ${t.tab[i].p} очк.`,'rgba(241,211,154,.85)']});
function tourLines(e,L){const s=CITY.tourN[key(e)];if(!s||!s.played)return;if(s.solo)L.push(`Чемпион турнира: ${s.solo}.`);if(s.team)L.push(`${gw(e,'Выиграл','Выиграла')} командный турнир: ${s.team}.`);L.push(`Турниров: ${s.played}.`)}
{const _ml=meLines;meLines=function(){const L=_ml();tourLines(me,L);return L}}
{const _nl=npcLines;npcLines=function(a){const L=_nl(a),e=entOf(a);if(e)tourLines(e,L);return L}}
SEASONT.push(e=>{const s=CITY.tourN[key(e)];return s&&s.solo?['Чемпион турнира']:[]});
"""
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
open(P,'w').write(s);print('patched',len(s))
