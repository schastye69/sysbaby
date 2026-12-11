# patch14: the call window becomes extensible (special stakes + toggles, NPC consent), mechanic 2 — Ставка именем.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch14' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)

R("/*TUNE-END*/","""var NAME_P={vesna:.6,kaito:.85,mei:.35,lucia:.5,oskar:.9,amara:0};   /* готовность NPC поставить имя */
var NAME_TAUNT_MS=[3*60e3,5*60e3],NAME_DEMAND_MS=[90e3,240e3];
/*TUNE-END*/""")
# the pot indicator can show a non-token stake (ИМЯ, ДОЛГ)
R("setInterval(()=>{const d=duel,p=$('#fpot');if(!p)return;if(!d||!d.pot){p.classList.add('no');return}p.classList.remove('no');",
  "setInterval(()=>{const d=duel,p=$('#fpot');if(!p)return;const sm=p.querySelector('small');if(d&&d.m&&d.m.tag){p.classList.remove('no');$('#fpotN').textContent=d.m.tag;$('#fpotC').textContent=d.m.tagSub||'';$('#fdbl').classList.remove('on');sm.textContent='СТАВКА';return}sm.textContent='БАНК';if(!d||!d.pot){p.classList.add('no');return}p.classList.remove('no');")

CSS=r"""<style>/* patch14 */
#terms .sv.sp{letter-spacing:.3em;font-size:11px}
#terms .stk b.w{font-size:64px;letter-spacing:.18em}
#terms .tg{display:flex;align-items:center;gap:12px;width:100%;margin-top:18px;background:none;border:0;border-top:1px solid rgba(242,236,226,.12);padding:14px 0 0;font:500 10px Inter,sans-serif;letter-spacing:.34em;color:rgba(242,236,226,.7);cursor:pointer;text-align:left}
#terms .tg i{flex:none;width:9px;height:9px;border:1px solid rgba(242,236,226,.5);transform:rotate(45deg)}
#terms .tg.on{color:#f1d39a}#terms .tg.on i{background:#f1d39a;border-color:#f1d39a;box-shadow:0 0 8px #f1d39a}
#terms .tg.fx{cursor:default}
#terms .tg small{margin-left:auto;font:300 11px Inter,sans-serif;letter-spacing:.04em;text-transform:none;color:rgba(242,236,226,.45)}
#terms .err{color:#ff8a77;min-height:0}
#spot .nm.dim,#dos h3.dim{color:rgba(242,236,226,.45)}
</style>
</head>"""
R('</head>',CSS)

JS=r"""
/* ---------- patch14: окно вызова · СТАВКА ИМЕНЕМ ---------- */
var TOPT=[],TTOG=[];   /* особые ставки (ИМЯ, В ДОЛГ) и переключатели (ВО ТЬМЕ) */
function key(e){return e.isMe?'me':e.id}
function gw(e,m,f){return e.look&&e.look.fem&&!e.isMe?f:m}
openTerms=function(e,ctx){ctx=ctx||{};const t=$('#terms'),cap=Math.max(0,Math.min(WALLET,purse(e))),opts=[10,25,50,100].filter(v=>v<=cap);if(cap>0&&!opts.includes(cap))opts.push(cap);
 let st=ctx.stake!=null?Math.min(ctx.stake,cap):opts.includes(25)?25:(opts[opts.length-1]||0),sp=null;const tog={},bt=BNT(e.ws||0);TTOG.forEach(g=>tog[g.k]=!!(g.forced&&g.forced(e)));
 const avail=()=>TOPT.filter(o=>o.avail(e));
 const r=()=>{const S=sp?TOPT.find(o=>o.k===sp):null,sps=avail(),sv=opts.map(v=>`<button class="sv${!S&&v===st?' sel':''}" data-v="${v}">${[10,25,50,100].includes(v)?v:'ВСЁ'}</button>`).join('')+(ctx.free?`<button class="sv${!S&&!st?' sel':''}" data-v="0">БЕЗ</button>`:'')+sps.map(o=>`<button class="sv sp${sp===o.k?' sel':''}" data-s="${o.k}">${o.label(e)}</button>`).join('');
  t.innerHTML=`<h3>${esc(ctx.title||'Вызов: '+e.name)}</h3><p class="sub">${esc(S?S.sub(e):ctx.sub||'Победитель забирает банк')}</p>
 <div class="stk"><b${S?' class="w"':''}>${S?S.big(e):st}</b><small>${S?S.small(e):st?'твоя ставка · жетонов':opts.length?'без ставки':'жетонов нет · бой без ставки'}</small></div>
 ${sv?`<div class="stkr">${sv}</div>`:''}${S?'':`<div class="lab"><span>Банк</span><span>${st*2}</span></div>`}${bt?`<div class="lab bt"><span>Награда за голову</span><span>+${bt}</span></div>`:''}
 ${TTOG.map(g=>{if(!g.avail(e))return'';const f=g.forced&&g.forced(e);return`<button class="tg${tog[g.k]?' on':''}${f?' fx':''}" data-g="${g.k}"><i></i>${g.label}<small>${f||g.hint}</small></button>`}).join('')}
 <p class="note">${S?S.note(e):ctx.note||'В бою любой из вас может удвоить банк. Не принял удвоение — проиграл.'}</p>
 <div class="btns"><button class="go" id="tGo">${S?S.go(e):(ctx.go||'Вызвать')+(st?' · '+st:'')}</button>${ctx.noRefuse?'':'<button class="b" id="tX">Отмена</button>'}</div><p class="note err" id="tErr"></p>`;
  t.querySelectorAll('.sv').forEach(x=>x.onclick=()=>{if(x.dataset.s){sp=x.dataset.s}else{sp=null;st=+x.dataset.v}try{tick()}catch(_){}r()});
  t.querySelectorAll('.tg').forEach(x=>x.onclick=()=>{const g=TTOG.find(q=>q.k===x.dataset.g);if(g.forced&&g.forced(e))return;tog[g.k]=!tog[g.k];try{tick()}catch(_){}r()});
  if($('#tX'))$('#tX').onclick=()=>{t.classList.remove('on','lock');ctx.cancel&&ctx.cancel()};
  $('#tGo').onclick=()=>{if(!canFight()||e.inj)return toast('Сейчас бой невозможен: травма.');const m=Object.assign({},ctx.m||{});if(S)Object.assign(m,S.m(e));
   TTOG.forEach(g=>{if(tog[g.k])Object.assign(m,g.m(e))});
   const no=[S&&S.consent?S.consent(e,m):null,...TTOG.filter(g=>tog[g.k]&&g.consent).map(g=>g.consent(e,m))].find(x=>x);
   if(no){say(e,no,3200);$('#tErr').textContent=`${e.name}: «${no}»`;snd('block');return}
   t.classList.remove('on','lock');startDuelM(e,S?0:st,m);if(m.callSay)setTimeout(()=>say(me,m.callSay,3000),20)}};
 r();t.classList.toggle('lock',!!ctx.noRefuse);t.classList.add('on')};

/* ---------- механика 2: СТАВКА ИМЕНЕМ ---------- */
CITY.names={};CITY.nameTaunt=rnd(...NAME_TAUNT_MS);CITY.demand={};
function nameless(e){return!!CITY.names[key(e)]}
function namesHeld(e){return Object.keys(CITY.names).filter(k=>CITY.names[k]===key(e)).map(byId)}
TOPT.push({k:'name',
 avail:e=>{if(CITY.names.me===e.id)return true;if(nameless(me)||nameless(e)||newbie(e))return false;return true},
 label:e=>CITY.names.me===e.id?'ВЕРНУТЬ ИМЯ':'ИМЯ',big:e=>'ИМЯ',
 small:e=>CITY.names.me===e.id?'реванш · вернуть своё':'ставят оба · жетоны не ставятся',
 sub:e=>CITY.names.me===e.id?`Твоё имя у ${e.name}. Победишь — вернёшь.`:'Проигравший до рассвета ходит Безымянным',
 note:e=>CITY.names.me===e.id?'Реванш на имя нельзя отклонить один раз за ночь. Удвоения нет.':'Удвоения нет. Проигравший до рассвета — «Безымянный», победитель носит его имя. Вернуть имя можно только боем на имя.',
 go:e=>CITY.names.me===e.id?'Вернуть имя':'Поставить имя',
 m:e=>({name:true,rematch:CITY.names.me===e.id,why:'Бой на имя.',tag:'ИМЯ',callSay:CITY.names.me===e.id?'Верни моё имя.':'Ставлю имя.'}),
 consent:(e,m)=>{const s=SS(e);if(m.rematch){if(s.remN!==CITY.night){s.remN=CITY.night;return null}return Math.random()<(NAME_P[e.id]??.5)?null:'Не сегодня. Носи без имени до утра.'}
  if(Math.random()<(NAME_P[e.id]??.5))return null;s.nameRef=(s.nameRef||0)+1;return'Имя не ставлю.'}});
{const _cd=canDbl;canDbl=function(){if(duel&&duel.m&&(duel.m.name||duel.m.nodbl))return false;return _cd()}}
RESH.push((w,l,m,draw)=>{if(!m.name||draw)return;const W=key(w),L=key(l);
 if(CITY.names[W]===L){delete CITY.names[W];const s=SS(w);s.nameBack=(s.nameBack||0)+1;announce('ИМЯ ВОЗВРАЩЕНО',`${w.name} ${gw(w,'отыграл','отыграла')} своё имя`,2);
  if(w.isMe)m.notes&&m.notes.push(`Ты вернул своё имя. ${l.name} больше его не носит.`);else{m.notes&&m.notes.push(`${w.name} забирает своё имя обратно.`);delete CITY.demand[w.id]}return}
 if(CITY.names[L]){if(w.isMe&&CITY.names[L]==='me')CITY.demand[l.id]=CITY.abs+rnd(...NAME_DEMAND_MS);return}CITY.names[L]=W;const s=SS(l);s.nameLost=(s.nameLost||0)+1;announce('ИМЯ ПОТЕРЯНО',`${l.name} ${gw(l,'проиграл','проиграла')} имя ${w.name}`,2);
 if(l.isMe){m.notes&&m.notes.push(`До рассвета ты — Безымянный. Твоё имя носит ${w.name}. Вернуть — только боем на имя.`);CITY.nameTaunt=rnd(...NAME_TAUNT_MS)}
 else{m.notes&&m.notes.push(`${l.name} до рассвета без имени. Ты носишь его.`);if(w.isMe)CITY.demand[l.id]=CITY.abs+rnd(...NAME_DEMAND_MS)}});
DAWNH.push(()=>{const ks=Object.keys(CITY.names);if(!ks.length)return'';ks.forEach(k=>{const h=byId(CITY.names[k]);if(h){const s=SS(h);s.heldDawn=(s.heldDawn||0)+1}});CITY.names={};CITY.demand={};return'Рассвет. Имена вернулись к хозяевам'});
BIZH.push(e=>CITY.names.me===e.id||CITY.names[e.id]==='me');
{const _tn=tagName;tagName=function(e){return nameless(e)?{t:'Безымянный',dim:true}:_tn(e)}}
TAGH.push(e=>{const H=namesHeld(e);if(!H.length)return null;return['носит имя '+H[H.length-1].name+(H.length>1?' +'+(H.length-1):''),'rgba(242,236,226,.66)',1]});
{const _sh=spotHTML;spotHTML=function(e){let h=_sh(e);if(nameless(e))h=h.replace(`<div class="nm">${esc(e.name)}</div>`,'<div class="nm dim">Безымянный</div>');return h}}
SPOTH.push(e=>{const L=[];if(nameless(e)){const h=byId(CITY.names[e.id]);L.push([`Безымянный · имя у ${h.isMe?'тебя':esc(h.name)}`,'rgba(242,236,226,.55)'])}
 const H=namesHeld(e);if(H.length)L.push([`Носит имя ${H.map(x=>esc(x.name)).join(', ')}`,'rgba(242,236,226,.75)']);return L.length?L:null});
DOSH.push(e=>{const hd=$('#dos h3');if(nameless(e)&&hd){hd.textContent='Безымянный';hd.classList.add('dim')}
 const L=[];if(nameless(e)){const h=byId(CITY.names[key(e)]);L.push(`Имя у ${h.isMe?'тебя':h.name} до рассвета.`)}const H=namesHeld(e);if(H.length)L.push(`Носит ${H.length>1?'имена':'имя'}: ${H.map(x=>x.name).join(', ')}.`);
 return L.length?`<ul class="tl rd">${L.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:null});
{const _mc=meCard;meCard=function(){_mc();if(nameless(me))$('#meN').textContent='Безымянный'}}
function nameLines(e,L){const s=SS(e);if(s.nameLost)L.push(`Проигрывал имя: ${s.nameLost} ${plural(s.nameLost,'раз','раза','раз')}, отыграл ${s.nameBack||0}.`);else if(s.nameBack)L.push(`Отыгрывал своё имя: ${s.nameBack}.`);
 if(s.heldDawn)L.push(`Держал чужое имя до рассвета: ${s.heldDawn} ${plural(s.heldDawn,'раз','раза','раз')}.`)}
{const _ml=meLines;meLines=function(){const L=_ml();nameLines(me,L);return L}}
{const _nl=npcLines;npcLines=function(a){const L=_nl(a),e=entOf(a);if(e){L.push((NAME_P[e.id]??0)>=.3?'Ставит имя.':'Никогда не ставит имя.');nameLines(e,L)}return L}}
/* NPC: носит твоё имя — подходит и дразнит; потерял своё — приходит за реваншем */
NIGHTH.push(dt=>{const hk=CITY.names.me;if(hk){CITY.nameTaunt-=dt;const h=byId(hk);if(CITY.nameTaunt<=0&&h&&freeNPC(h)&&started&&!duel&&!HUNTING&&!BOUT){CITY.nameTaunt=rnd(...NAME_TAUNT_MS);h.busy=true;
  approach(h,()=>{faceTo(h,me.x,me.y);say(h,pick(['Хорошее имя. Мне идёт.','Твоё имя? Теперь моё.','Как тебя звать? А, точно.']),3400);setTimeout(()=>{h.busy=false;h.wait=rnd(2,4)},3600)},1.9)}}
 for(const id in CITY.demand){if(CITY.abs<CITY.demand[id])continue;const h=byId(id);if(CITY.names[id]!=='me'){delete CITY.demand[id];continue}
  const first=SS(me).remN!==CITY.night;
  const ok2=npcCall(h,{sub:'требует реванш · бой на имя',big:'ИМЯ',bigSub:'вернуть своё',noRefuse:first,ref:'Отказать',say1:'Эй. Верни.',say2:'Моё имя. Сейчас.',
   note:first?'Отказаться от реванша на имя нельзя — один раз за ночь.':'Сегодня ты уже дрался за это имя. Можешь отказать.',
   lines:[['Удвоения нет','']],m:{name:true,rematch:true,why:'Реванш на имя.',tag:'ИМЯ'},
   accept:()=>{SS(me).remN=CITY.night},refuse:()=>{say(h,'Утром оно и так вернётся. Но я запомню.',3200);CITY.demand[id]=CITY.abs+rnd(...NAME_DEMAND_MS)},
   fail:()=>{CITY.demand[id]=CITY.abs+30e3}});
  if(ok2)CITY.demand[id]=Infinity;else CITY.demand[id]=CITY.abs+15e3;break}});
"""
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
open(P,'w').write(s);print('patched',len(s))
