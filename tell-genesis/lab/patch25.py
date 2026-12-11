# patch25: ТЗ-2 · 6 — Закон площади. The Friday champion («Ключ площади») picks the rule the whole plaza plays by for a week.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch25' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)

R("/*TUNE-END*/","""var LAW_CHOICES=3,LAW_PICK_S=60,KEY_START='kaito',LAW_START='injhalf',TITLE_NPC_MS=[100e3,200e3],TITLE_BOUT_MS=[150e3,300e3],SEEGUARD_P=.6;
var LAWS=[['nohead','Удар в голову запрещён'],['dark','Все бои — во тьме'],['nameonly','Ставка только именем'],['feint2','Финт стоит 2 урона'],['bounty2','Награда за голову двойная'],
 ['injhalf','Травмы вдвое короче'],['nodbl','Без удвоения'],['noitems','Единственные вещи без силы'],['firsthit','Каждый бой — до первого попадания'],['seeguard','Свидетели видят защиту бойцов']];
var LAW_TASTE={kaito:['nodbl','firsthit','nohead','dark'],vesna:['feint2','seeguard','nohead'],mei:['dark','injhalf','seeguard'],lucia:['bounty2','seeguard','dark'],oskar:['noitems','bounty2','nameonly'],amara:['injhalf','seeguard']};
/*TUNE-END*/""")
# 1. удар в голову запрещён
R("if(d.g==null){fHint('Сначала защита — нажми на себя',true);","if(LAW('nohead')&&h.z===0){fHint('Закон недели: удар в голову запрещён',true);snd('block');return}if(d.g==null){fHint('Сначала защита — нажми на себя',true);")
R("if(cancel||f.off||d.busy){","if(cancel||f.off||d.busy||(LAW('nohead')&&f.z===0)){")
R("if(z.dataset.k==='s'){d.s=i;snd('whoosh')}","if(z.dataset.k==='s'){if(LAW('nohead')&&i===0)return fHint('Закон недели: удар в голову запрещён',true);d.s=i;snd('whoosh')}")
R("if(d.s==null)d.s=Math.floor(Math.random()*5);","if(d.s==null)d.s=LAW('nohead')?1+Math.floor(Math.random()*4):Math.floor(Math.random()*5);")
R(" if(!fromP)os=impOs(d,o,os);let og;"," if(!fromP)os=impOs(d,o,os);os=lawOs(d,a,os);let og;")
# 3. ставка только именем
R("openTerms=function(e,ctx){ctx=ctx||{};const t=$('#terms'),cap=Math.max(0,Math.min(WALLET,purse(e)))","openTerms=function(e,ctx){ctx=ctx||{};const t=$('#terms'),cap=LAW('nameonly')?0:Math.max(0,Math.min(WALLET,purse(e)))")
R("cap=Math.max(0,Math.min(WALLET,purse(h))),opts=o.stakes","cap=LAW('nameonly')?0:Math.max(0,Math.min(WALLET,purse(h))),opts=o.stakes")
R("st=Math.max(0,Math.min(50,WALLET,purse(h)));","st=LAW('nameonly')?0:Math.max(0,Math.min(50,WALLET,purse(h)));")
# 4. финт стоит 2 урона
R("const d1=myHit?(d.fk?4:5)","const d1=myHit?(d.fk?(LAW('feint2')?3:4):5)")
R("dm=(fk?4:5)","dm=(fk?(LAW('feint2')?3:4):5)")
# 9. до первого попадания
R("if(d.hp[0]<=0||d.hp[1]<=0||d.round>=7)return endDuel();","if(d.hp[0]<=0||d.hp[1]<=0||d.round>=7||(LAW('firsthit')&&(myHit||oppHit)))return endDuel();")
# 10. свидетели видят защиту: заранее выбранная защита соперника
R("d.read=null;\n og=impOg(d,o,og);","d.read=null;\n og=impOg(d,o,og);if(d.pOg!=null){og=d.pOg;d.pOg=null}")
# закон виден в окне вызова
R("${TTOG.map(g=>{if(!g.avail(e))return''","${lawLab()}${TTOG.map(g=>{if(!g.avail(e))return''")
R("<p class=\"note\">${esc(o.note||'')}</p><div class=\"btns\"><button class=\"go\" id=\"tGo\">${esc(o.acc||'Принять')}","${lawLab()}<p class=\"note\">${esc(o.note||'')}</p><div class=\"btns\"><button class=\"go\" id=\"tGo\">${esc(o.acc||'Принять')}")
R("itemFX(dt,ts);","itemFX(dt,ts);lawFX(ts);")

CSS=r"""<style>/* patch25 */
#terms .lab.law span{color:rgba(241,211,154,.75)!important}
#flaw{position:absolute;left:50%;top:calc(env(safe-area-inset-top) + 176px);transform:translateX(-50%);font:500 8.5px Inter,sans-serif;letter-spacing:.34em;color:rgba(241,211,154,.62);white-space:nowrap;pointer-events:none;text-transform:uppercase}
#terms .lw{display:block;width:100%;text-align:left;background:none;border:0;border-top:1px solid rgba(242,236,226,.14);padding:16px 0 4px;font:200 22px/1.25 Inter,sans-serif;color:rgba(242,236,226,.75);cursor:pointer}
#terms .lw:hover,#terms .lw.sel{color:#f1d39a;border-top-color:#f1d39a}
#terms .lw small{display:block;margin-top:6px;font:500 9px Inter,sans-serif;letter-spacing:.3em;color:rgba(242,236,226,.4);text-transform:uppercase}
#terms .ltm{height:1px;background:rgba(242,236,226,.12);margin:22px 0 0}#terms .ltm i{display:block;height:1px;background:#f1d39a;width:100%;transition:width .25s linear}
</style>
</head>"""
R('</head>',CSS)

JS=r"""
/* ---------- patch25: ЗАКОН ПЛОЩАДИ ---------- */
CITY.key=KEY_START;CITY.law={k:LAW_START,by:KEY_START,from:1,until:WEEK_NIGHTS};
var LAWD={vesna:{keyW:0,laws:[]},kaito:{keyW:3,laws:['Без удвоения','Каждый бой — до первого попадания','Травмы вдвое короче']}};
function LAW(k){const L=CITY.law;return!!(L&&L.k===k&&CITY.night>=L.from&&CITY.night<=L.until)}
function lawName(k){return(LAWS.find(x=>x[0]===k)||[,''])[1]}
function lawNow(){const L=CITY.law;return L&&CITY.night>=L.from&&CITY.night<=L.until?L:null}
function lawLab(){const L=lawNow();return L?`<div class="lab law"><span>Закон недели</span><span>${esc(lawName(L.k))}</span></div>`:''}
function isKey(e){return CITY.key===key(e)}
/* флаги законов в логике боя */
function lawOs(d,a,os){if(LAW('nohead')&&os===0)os=1+wpick(a.sw.slice(1));if(LAW('seeguard')&&d.g!=null&&PAIRS[d.g].includes(os)&&Math.random()<SEEGUARD_P){const w=a.sw.map((v,i)=>PAIRS[d.g].includes(i)||(LAW('nohead')&&i===0)?0:v);os=wpick(w)}return os}
{const _po=planOs;planOs=function(d,a){let os=_po(d,a);if(LAW('nohead')&&os===0)os=1+wpick(a.sw.slice(1));return os}}
{const _bn=bntOf;bntOf=function(e){return _bn(e)*(LAW('bounty2')?2:1)}}
{const _im=injMin;injMin=function(D,W,st){return _im(D,W,st)*(LAW('injhalf')?.5:1)}}
{const _cd=canDbl;canDbl=function(){return LAW('nodbl')?false:_cd()}}
itemsPowered=function(){return!LAW('noitems')};
{const g=TTOG.find(x=>x.k==='dark');if(g){const _f=g.forced;g.forced=e=>_f(e)||(LAW('dark')?'закон недели · все бои во тьме':null)}}
{const _sd=startDuel;startDuel=function(o,st,f){if(LAW('nameonly'))st=0;_sd(o,st,f);if(duel&&duel.opp===o&&duel.m&&LAW('dark'))duel.m.dark=true}}
{const _nb=npcBout;npcBout=function(a,b,m){m=m||{};if(LAW('dark'))m.dark=true;return _nb(a,b,m)}}
/* свидетели видят защиту: перед разменом кто-то из толпы выкрикивает, что закрыл соперник; NPC тоже слышит про твою */
setInterval(()=>{const d=duel;if(!d||!LAW('seeguard')||d.busy||d.pend||!$('#fight').classList.contains('on'))return;if(d.sgR===d.round)return;d.sgR=d.round;const o=d.opp,g=guardOf(o.data.ai);d.pOg=wpick([0,1,2,3].map(p=>g[p]+g[p+1]));
 const w=E.filter(e=>!e.isMe&&e!==o&&!e.away);if(w.length)say(pick(w),`${o.name} закрывает ${ZPAIR[d.pOg]}!`,4200)},400);
/* закон в бою — мелко */
$('#fight').insertAdjacentHTML('beforeend','<div id="flaw"></div>');
{const _rf=renderFight;renderFight=function(){_rf();const L=lawNow();$('#flaw').textContent=L?'закон · '+lawName(L.k):''}}
/* на площади — тонкая строка у ленты Хроники */
function lawFX(ts){const L=lawNow();if(!L||!started)return;ctx.save();ctx.textAlign='center';ctx.font='500 9.5px Inter,sans-serif';try{ctx.letterSpacing='3px'}catch(_){}ctx.globalAlpha=.55+.1*Math.sin(ts*1.1);ctx.fillStyle='#f1d39a';ctx.shadowColor='rgba(0,0,0,.9)';ctx.shadowBlur=6;
 ctx.fillText(('ЗАКОН · '+lawName(L.k)).toUpperCase(),1205,300);ctx.globalAlpha=.35;ctx.fillRect(1205-18,308,36,1);try{ctx.letterSpacing='0px'}catch(_){}ctx.restore()}
/* пятница: держатель обязан принимать бой на титул */
TOPT.push({k:'title',avail:e=>isFriday()&&isKey(e),label:e=>'НА ТИТУЛ',big:e=>'КЛЮЧ',small:e=>'титул «Ключ площади»',sub:e=>'Пятница: Ключ обязан принять бой на титул',
 note:e=>'Отказать нельзя. Кто держит титул на рассвете пятницы — Ключ на неделю и выбирает закон площади. Удвоения нет.',go:e=>'На титул',m:e=>({title:true,nodbl:true,why:'Бой на титул.',tag:'КЛЮЧ',tagSub:'титул площади',callSay:'Пятница. Титул.'}),consent:()=>null});
RESH.push((w,l,m,draw)=>{if(!m.title||draw||!isKey(l))return;CITY.key=key(w);setTimeout(()=>announce('КЛЮЧ ПЛОЩАДИ',`${nm(w)} ${gw(w,'забирает','забирает')} титул у ${nm(l)}`,3),w.isMe||l.isMe?0:1500);
 if(m.notes&&(w.isMe||l.isMe))m.notes.push(w.isMe?'Титул твой. Удержи его до рассвета пятницы — и выберешь закон на неделю.':`Титул у ${w.name}.`)});
CITY.titleCall=rnd(...TITLE_NPC_MS);CITY.titleBout=rnd(...TITLE_BOUT_MS);
NIGHTH.push(dt=>{if(!isFriday())return;if(isKey(me)){CITY.titleCall-=dt;if(CITY.titleCall<=0){CITY.titleCall=rnd(...TITLE_NPC_MS);const c=E.filter(e=>freeNPC(e)&&!newbie(e));if(c.length){const h=c.sort((a,b)=>bStr(b)-bStr(a))[Math.random()<.6?0:Math.floor(Math.random()*c.length)];
  if(!npcCall(h,{sub:'пятница · бой на титул',big:'КЛЮЧ',bigSub:'титул площади',noRefuse:true,say2:'Пятница. Титул мой.',note:'Ключ обязан принять бой на титул. Удвоения нет.',m:{title:true,nodbl:true,why:'Бой на титул.',tag:'КЛЮЧ',tagSub:'титул площади'}}))CITY.titleCall=20e3}}return}
 CITY.titleBout-=dt;if(CITY.titleBout>0)return;CITY.titleBout=rnd(...TITLE_BOUT_MS);const k=byId(CITY.key);if(!k||k.isMe||!freeNPC(k))return;const c=E.filter(e=>e!==k&&freeNPC(e)&&!newbie(e));if(c.length)npcBout(pick(c),k,{title:true,say:'Пятница. Титул.'})});
/* модальные окна рассвета ждут друг друга */
function whenFree(fn){const t=()=>{if(started&&!duel&&!HUNTING&&!document.querySelector('.panel.on:not(#intro)')&&!$('#ann').classList.contains('on'))fn();else setTimeout(t,600)};setTimeout(t,900)}
/* рассвет пятницы: Ключ на неделю выбирает закон из трёх */
function lawOffer(){const L=LAWS.map(x=>x[0]).filter(k=>!(CITY.law&&CITY.law.k===k));const out=[];while(out.length<LAW_CHOICES&&L.length)out.push(L.splice(Math.floor(Math.random()*L.length),1)[0]);return out}
function setLaw(k,e){CITY.law={k,by:key(e),from:CITY.night,until:CITY.night+WEEK_NIGHTS-1};const s=SS(e);(s.laws=s.laws||[]).push(lawName(k));announce('ЗАКОН НЕДЕЛИ',`${lawName(k)} · Ключ: ${nm(e)}`,2);if(SPOT)openSpot(SPOT)}
function lawPanel(opts){const t=$('#terms');let left=LAW_PICK_S,done=0;closeSpot();
 t.innerHTML=`<h3>Закон недели</h3><p class="sub">ты — Ключ площади · выбери правило на ${WEEK_NIGHTS} ночей</p>${opts.map((k,i)=>`<button class="lw" data-k="${k}">${esc(lawName(k))}<small>${i===0?'не выберешь за минуту — встанет этот':'вся площадь, включая тебя'}</small></button>`).join('')}<div class="ltm"><i id="ltmI"></i></div>`;
 const pickL=k=>{if(done)return;done=1;clearInterval(iv);t.classList.remove('on','lock');setLaw(k,me)};t.querySelectorAll('.lw').forEach(b=>b.onclick=()=>pickL(b.dataset.k));
 const iv=setInterval(()=>{left-=.25;const i=$('#ltmI');if(i)i.style.width=Math.max(0,left/LAW_PICK_S*100)+'%';if(left<=0)pickL(opts[0])},250);t.classList.add('on','lock');sfx('boom')}
DAWNH.push(()=>{if(!isFriday(CITY.night-1))return'';const k=byId(CITY.key)||me,s=SS(k);s.keyW=(s.keyW||0)+1;const O=lawOffer();
 if(k.isMe&&!SKIP){whenFree(()=>lawPanel(O));return'Ты — Ключ площади на неделю'}
 const T=k.isMe?[]:(LAW_TASTE[k.id]||[]),ch=T.find(x=>O.includes(x))||pick(O);setLaw(ch,k);return`${nm(k)} — Ключ площади на неделю`});
/* где видно */
TAGH.push(e=>isKey(e)?['КЛЮЧ ПЛОЩАДИ','rgba(241,211,154,.8)']:null);
SPOTH.push(e=>{if(!isKey(e))return null;const L=lawNow();return[`Ключ площади${L&&L.by===key(e)?' · закон: '+esc(lawName(L.k)):''}${isFriday()?' · обязан принять бой на титул':''}`,'rgba(241,211,154,.9)']});
function keyLines(e,L){const b=LAWD[e.id]||{keyW:0,laws:[]},s=SS(e),w=(s.keyW||0)+b.keyW,laws=[...b.laws,...(s.laws||[])];if(w)L.push(`Был Ключом: ${w} ${plural(w,'неделю','недели','недель')}${laws.length?' · законы: '+[...new Set(laws)].join(', ').toLowerCase():''}.`)}
{const _ml=meLines;meLines=function(){const L=_ml();keyLines(me,L);return L}}
{const _nl=npcLines;npcLines=function(a){const L=_nl(a),e=entOf(a);if(e)keyLines(e,L);return L}}
SEASONT.push(e=>isKey(e)?['Ключ площади']:[]);
"""
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
open(P,'w').write(s);print('patched',len(s))
