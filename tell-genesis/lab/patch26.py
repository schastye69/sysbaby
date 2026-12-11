# patch26: ТЗ-2 · 7 — Тень Хроники. Каждую ночь один человек тайно становится Тенью; площадь пытается её вычислить.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch26' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)

R("/*TUNE-END*/","""var SHADOW_P_ME=.25,SHADOW_MIN_FIGHTS=3,SHADOW_WINS=3,SHADOW_CATCH=100,SHADOW_FALSE=30,SHADOW_WIN=200,SHADOW_START_MS=25e3,
 SHADOW_HEAVY_P=.6,SHADOW_READ_MS=[30e3,70e3],SHADOW_ACT_MS=[70e3,140e3],SHADOW_CALL_P=.35,SHADOW_NPC_ACC=[1,2],SHADOW_ACC_AT=[.3,.9],SHADOW_SELF_ACC_P=.2;
/*TUNE-END*/""")
# второй ряд действий в Прожекторе: ОБВИНИТЬ (и СОЮЗ в patch27)
R('<div class="sb"><button class="go" id="sCall">','<div class="s2" id="s2"></div><div class="sb"><button class="go" id="sCall">')
R('<button data-k="s">КОНЕЦ СЕЗОНА · SHIFT+S</button>','<button data-k="s">КОНЕЦ СЕЗОНА · SHIFT+S</button><button data-k="t">ТЕНЬ — Я · SHIFT+T</button>')

CSS=r"""<style>/* patch26 */
#spot .s2{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom) + 92px);transform:translateX(-50%);display:flex;gap:34px;pointer-events:auto}
#spot .s2 button{background:none;border:0;padding:8px 2px;font:500 9px Inter,sans-serif;letter-spacing:.34em;color:rgba(242,236,226,.42);cursor:pointer;transition:color .2s}
#spot .s2 button:hover{color:var(--ink)}
#spot .s2 button:disabled{color:rgba(242,236,226,.2);cursor:default}
#spot .s2 button.sh{color:rgba(190,200,214,.62)}
#loc .shd{color:rgba(190,200,214,.85)}
</style>
</head>"""
R('</head>',CSS)

JS=r"""
/* ---------- patch26: ТЕНЬ ХРОНИКИ ---------- */
/* Состояние Тени — один объект на ночь: кто, сколько побед, кто кого уже обвинял. */
CITY.shadow=null;
var S2H=[];   /* второй ряд кнопок Прожектора: {k,lab(e)→[текст,класс,disabled]|null,on(e)} */
function s2Render(e){const b=$('#s2');if(!b)return;b.innerHTML='';if(!e||e.isMe)return;S2H.forEach(h=>{const r=h.lab(e);if(!r)return;const x=document.createElement('button');x.textContent=r[0];if(r[1])x.className=r[1];x.disabled=!!r[2];x.onclick=ev=>{ev.stopPropagation();h.on(e)};b.appendChild(x)})}
{const _os=openSpot;openSpot=function(e){_os(e);if(SPOT===e)s2Render(e)}}
function SH(){const S=CITY.shadow;return S&&S.night===CITY.night&&S.id?S:null}
function isShadow(e){const S=SH();return!!S&&S.id===key(e)}
function readsBy(e){const k=key(e);return CITY.trails.filter(t=>t.by===k&&t.of!==k).length}
function shadowOK(e){return onPlaza(e)&&!e.away&&!newbie(e)&&RATE(e).n>=SHADOW_MIN_FIGHTS&&(e.isMe||(!!e.data&&!e.data.noFight))}
function shadowStart(force){const S={night:CITY.night,id:null,wins:0,caught:null,acc:{},heavy:Math.random()<SHADOW_HEAVY_P,readT:rnd(...SHADOW_READ_MS),actT:rnd(...SHADOW_ACT_MS),accAt:[]};CITY.shadow=S;
 let who=null;if(force)who=force;else{const npc=E.filter(e=>!e.isMe&&shadowOK(e));who=shadowOK(me)&&Math.random()<SHADOW_P_ME?me:(npc.length?pick(npc):null)}
 if(!who)return;S.id=key(who);const n=Math.round(rnd(...SHADOW_NPC_ACC));for(let i=0;i<n;i++)S.accAt.push(rnd(Math.max(nightFrac()+.05,SHADOW_ACC_AT[0]),SHADOW_ACC_AT[1]));S.accAt.sort((a,b)=>a-b);
 announce('ТЕНЬ НА ПЛОЩАДИ','кто — неизвестно',2);
 if(who.isMe)setTimeout(()=>{if(isShadow(me))toast('Ты — Тень. Победи троих до рассвета. Никто не должен понять.',7000)},force?400:6500);if(SPOT)openSpot(SPOT)}
/* раскрытие */
function shadowCaught(by){const S=SH(),sh=byId(S.id);S.caught=key(by);const a=SS(by);a.shFound=(a.shFound||0)+1;SS(sh).shCaught=(SS(sh).shCaught||0)+1;
 if(by.isMe){WALLET+=SHADOW_CATCH;meCard()}else by.purse=purse(by)+SHADOW_CATCH;
 announce('ТЕНЬ РАСКРЫТА',`${nm(sh)} · ${gw(by,'раскрыл','раскрыла')} ${nm(by)}`,3);sfx('rise');
 if(sh.isMe)setTimeout(()=>toast('Тебя вычислили. Ночь Тени окончена.',4200),400);else say(sh,pick(['Ну что ж.','Угадал. Бывает.','Хроника всё видит.']),3200);if(SPOT)openSpot(SPOT)}
function accuse(by,t){const S=SH();if(!S||S.caught||by===t)return null;const A=S.acc[key(by)]||(S.acc[key(by)]={});if(A[key(t)])return null;A[key(t)]=1;
 if(S.id===key(t)){shadowCaught(by);return true}
 const s=SS(by);s.falseAcc=(s.falseAcc||0)+1;if(by.isMe){const v=Math.min(SHADOW_FALSE,WALLET);WALLET-=v;meCard()}else by.purse=Math.max(0,purse(by)-SHADOW_FALSE);return false}
/* ОБВИНИТЬ — в Прожекторе любого человека */
S2H.push({k:'acc',lab:e=>{const S=SH();if(!S||S.caught)return null;const done=(S.acc.me||{})[key(e)];return[done?'ОБВИНЕНИЕ БЫЛО':'ОБВИНИТЬ','sh',!!done]},on:e=>openAccuse(e)});
function openAccuse(e){const S=SH();if(!S||S.caught)return;closeSpot();const t=$('#terms');
 t.innerHTML=`<h3>Обвинить ${esc(e.name)}?</h3><p class="sub">тень хроники · одна попытка на человека за ночь</p><div class="stk"><b>+${SHADOW_CATCH}</b><small>если это Тень</small></div>
 <div class="lab"><span>Ошибёшься</span><span>−${SHADOW_FALSE} жетонов · «ложно обвинил» в досье</span></div><p class="note">Раскрытая Тень проигрывает ночь. Обвинение увидит вся площадь.</p>
 <div class="btns"><button class="go" id="tGo">Обвинить</button><button class="b" id="tX">Не сейчас</button></div>`;
 $('#tGo').onclick=()=>{t.classList.remove('on');faceTo(me,e.x,e.y);say(me,'Это ты.',2400);const r=accuse(me,e);
  if(r===false){setTimeout(()=>{say(e,pick(['Я? Нет.','Мимо.','Ищи дальше.','Смешно.']),2600);toast(`${e.name} — не Тень. −${SHADOW_FALSE} жетонов.`,4200);sfx('low')},900)}};
 $('#tX').onclick=()=>{t.classList.remove('on');openSpot(e)};t.classList.add('on');try{tick()}catch(_){}}
/* три победы до рассвета */
RESH.push((w,l,m,draw)=>{const S=SH();if(!S||S.caught||draw||S.id!==key(w))return;S.wins++;
 if(w.isMe&&m.notes)m.notes.push(S.wins>=SHADOW_WINS?`Тень: ${S.wins} из ${SHADOW_WINS}. Дотяни до рассвета нераскрытым — и ${SHADOW_WIN} жетонов твои.`:`Тень: ${S.wins} из ${SHADOW_WINS} до рассвета.`)});
/* рассвет: Тень не поймана — или просто раскрывается без награды */
DAWNH.push(()=>{const S=CITY.shadow;CITY.shadow=null;if(!S||!S.id||S.caught||S.night!==CITY.night-1)return'';const sh=byId(S.id);if(!sh)return'';
 if(S.wins>=SHADOW_WINS){const s=SS(sh);s.shWon=(s.shWon||0)+1;if(sh.isMe){WALLET+=SHADOW_WIN;meCard()}else sh.purse=purse(sh)+SHADOW_WIN;setTimeout(()=>announce('ТЕНЬ НЕ ПОЙМАНА',`это ${gw(sh,'был','была')} ${nm(sh)}${sh.isMe?' · +'+SHADOW_WIN:''}`,3),0);return''}
 return`Тенью ${gw(sh,'был','была')} ${nm(sh)}`});
/* новая Тень — в начале ночи, когда площадь проснулась */
NIGHTH.push(dt=>{if(SKIP)return;const S=CITY.shadow;if(!S||S.night!==CITY.night){if(CITY.t>=SHADOW_START_MS)shadowStart();return}
 if(!S.id||S.caught)return;const sh=byId(S.id);
 /* NPC-Тень: в 60% ночей читает досье заметно чаще, вызывает и дерётся чаще */
 if(!sh.isMe){if(S.heavy){S.readT-=dt;if(S.readT<=0){S.readT=rnd(...SHADOW_READ_MS);const o=E.filter(e=>e!==sh&&!e.isMe&&!e.away);trail(sh,Math.random()<.45||!o.length?me:pick(o),Math.random()<.7)}}
  S.actT-=dt;if(S.actT<=0&&S.wins<SHADOW_WINS){S.actT=rnd(...SHADOW_ACT_MS);if(freeNPC(sh)){let ok5=false;if(Math.random()<SHADOW_CALL_P&&!newbie(me)){const st=Math.min(25,WALLET,purse(sh));ok5=npcCall(sh,{sub:'вызывает тебя',stake:st,stakes:[0,10,25,50],m:{}})}
   if(!ok5){const c=E.filter(e=>e!==sh&&freeNPC(e)&&!newbie(e));if(c.length)npcBout(sh,pick(c),{say:pick(['Ты. Сейчас.','Выходи.','Давай без разговоров.'])})}}}}
 /* NPC обвиняют: 1–2 раза за ночь, иногда мимо */
 if(S.accAt.length&&nightFrac()>=S.accAt[0]){S.accAt.shift();npcAccuse()}});
function npcAccuse(){const S=SH();if(!S||S.caught)return;const ppl=E.filter(e=>(e.isMe?onPlaza(me):!e.away&&!!e.data&&!e.data.noFight));
 let A=ppl.filter(e=>!e.isMe&&!isShadow(e));const sh=byId(S.id);if(sh&&!sh.isMe&&Math.random()<SHADOW_SELF_ACC_P)A=[sh];if(!A.length)return;const a=pick(A),done=S.acc[key(a)]||{};
 const T=ppl.filter(e=>e!==a&&!done[key(e)]);if(!T.length)return;
 const w=T.map(e=>{let v=.6+Math.pow(readsBy(e),1.4)+fightsTonight(e)*.35;if(masked(e))v*=.5;if(e.isMe&&!isShadow(me))v*=.6;return v});
 let r=Math.random()*w.reduce((x,y)=>x+y,0),i=0;for(;i<w.length-1;i++){r-=w[i];if(r<=0)break}const t=T[i];
 if(!a.busy)faceTo(a,t.x,t.y);say(a,`Это ты. Я ${gw(a,'видел','видела')}, как ты ${gw(t,'читал','читала')} всех подряд.`,5200);
 if(started&&onPlaza(me)&&!duel)toast(`${a.name} обвиняет ${t.isMe?'тебя':t.name}`,3400);
 setTimeout(()=>{const res=accuse(a,t);if(res===false&&started&&onPlaza(me)&&!duel){toast(`${t.isMe?'Ты':t.name} — не Тень. ${a.name} теряет ${SHADOW_FALSE}.`,4200);if(!t.isMe)say(t,pick(['Мимо.','Я? Серьёзно?','Ищи лучше.']),2600)}},2600)}
/* улика, которую видно всем: честный счётчик боёв за ночь */
SPOTH.push(e=>{const n=fightsTonight(e);return[`Боёв сегодня: ${n}`,'rgba(242,236,226,.55)']});
/* только себе: ты — Тень, сколько побед */
{const _lt=locTxt;locTxt=function(){_lt();const el=$('#loc span'),S=SH();if(el&&S&&S.id==='me'&&!S.caught)el.innerHTML+=` · <b class="shd">тень ${Math.min(S.wins,SHADOW_WINS)}/${SHADOW_WINS}</b>`}}
/* досье — навсегда */
function shadowLines(e,L){const s=SS(e);if(s.falseAcc)L.push(`${gw(e,'Ложно обвинил','Ложно обвинила')}: ${s.falseAcc}.`);if(s.shFound)L.push(`${gw(e,'Раскрыл','Раскрыла')} Тень: ${s.shFound}.`);
 if(s.shWon)L.push(`${gw(e,'Был','Была')} Тенью и не ${gw(e,'пойман','поймана')}${s.shWon>1?': '+s.shWon+' '+plural(s.shWon,'раз','раза','раз'):''}.`)}
{const _ml=meLines;meLines=function(){const L=_ml();shadowLines(me,L);return L}}
{const _nl=npcLines;npcLines=function(a){const L=_nl(a),e=entOf(a);if(e)shadowLines(e,L);return L}}
/* отладка: эта ночь — ты Тень */
{const _d=dbgDo;dbgDo=function(k){if(k!=='t')return _d(k);if(!started)return;shadowStart(me);$('#dbg').classList.remove('on')}}
$('#dbg [data-k="t"]').onclick=()=>dbgDo('t');
addEventListener('keydown',ev=>{if(ev.shiftKey&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&ev.code==='KeyT'&&!/INPUT|TEXTAREA/.test((ev.target||{}).tagName||'')){ev.preventDefault();dbgDo('t')}});
"""
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
open(P,'w').write(s);print('patched',len(s))
