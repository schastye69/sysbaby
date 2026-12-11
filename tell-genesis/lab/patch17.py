# patch17: mechanic 5 — Хроника выбирает. Once a night the sculpture names two people on the plaza who must fight.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch17' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)

R("/*TUNE-END*/","""var CHRON_AT=[.2,.6],CHRON_NPC_MS=[60e3,120e3],CHRON_RETRY_MS=10e3,CHRON_BIZ=100,CHRON_WS_K=3,CHRON_CROWD_MS=2200;
/*TUNE-END*/""")
# the sculpture's ribbon glows while the assigned fight is pending, and carries the two names
R("const cp=.07+.035*Math.sin(t*.8)+CHG;ctx.globalAlpha=Math.min(.6,cp);ctx.drawImage(CHR,1205-230,400-260,460,520);",
  "const cp=.07+.035*Math.sin(t*.8)+CHG+(chronOn()?.17+.07*Math.sin(t*2.1):0);ctx.globalAlpha=Math.min(.6,cp);ctx.drawImage(CHR,1205-230,400-260,460,520);if(chronOn())chronRibbon(t);")

CSS=r"""<style>/* patch17 */
#ann.lc b{color:#9fe6da}#ann.lc i{background:#9fe6da}#ann.lc em{color:#9fe6da}
#terms .lab.ch,#terms .lab.ch span{color:#9fe6da!important}
</style>
</head>"""
R('</head>',CSS)

JS=r"""
/* ---------- patch17: ХРОНИКА ВЫБИРАЕТ ---------- */
CITY.chron=null;
function chronInit(){CITY.chron={night:CITY.night,at:CITY.abs-CITY.t+NIGHT_MS*rnd(...CHRON_AT),pair:null,done:false,tries:0,due:0}}
function chronOn(){const c=CITY.chron;return!!(c&&c.night===CITY.night&&c.pair&&!c.done)}
function inPair(e){return chronOn()&&CITY.chron.pair.includes(key(e))}
function partnerOf(e){if(!inPair(e))return null;const k=CITY.chron.pair.find(x=>x!==key(e));return byId(k)}
function wsOf(e){return e.isMe?(ST.ws||0):(e.ws||0)}
function chronCands(){return E.filter(e=>e.isMe?(started&&onPlaza(me)&&!newbie(me)&&!me.inj):(!!e.data&&!e.data.noFight&&!e.inj&&!newbie(e)))}
function pairBiz(a,b){return!!(owes(a,b)||owes(b,a)||CITY.names[key(a)]===key(b)||CITY.names[key(b)]===key(a)||(a.isMe&&CITY.lostTo[b.id]===CITY.night)||(b.isMe&&CITY.lostTo[a.id]===CITY.night))}
function chronPick(){const C=chronCands();let best=null,bs=-1e9;for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){const a=C[i],b=C[j],sc=(pairBiz(a,b)?CHRON_BIZ:0)-Math.abs(wsOf(a)-wsOf(b))*CHRON_WS_K+rnd(0,6);if(sc>bs){bs=sc;best=[a,b]}}return best}
function chronFire(){const c=CITY.chron,P=chronPick();if(!P){c.at=CITY.abs+CHRON_RETRY_MS;return}c.pair=P.map(key);P.forEach(e=>{const s=SS(e);s.chron=(s.chron||0)+1});
 try{lightning(performance.now()/1000)}catch(_){}CHG=Math.max(CHG,.55);announce('ХРОНИКА ВЫБРАЛА',`${P[0].name} и ${P[1].name} · до рассвета`,'c');c.due=CITY.abs+rnd(...CHRON_NPC_MS);
 if(P.some(e=>e.isMe))setTimeout(()=>toast(`Хроника назначила тебе бой: ${P.find(e=>!e.isMe).name}. Отказаться нельзя.`,5000),5200)}
NIGHTH.push(dt=>{let c=CITY.chron;if(!c||c.night!==CITY.night){chronInit();c=CITY.chron}
 if(!c.pair){if(CITY.abs>=c.at)chronFire();return}if(c.done||CITY.abs<c.due)return;const[a,b]=c.pair.map(byId);
 if(a.isMe||b.isMe){const n=a.isMe?b:a;if(!onPlaza(me)){c.tries++;c.due=CITY.abs+rnd(...CHRON_NPC_MS);return}if(!freeNPC(n)){c.due=CITY.abs+20e3;return}
  const ok4=npcCall(n,{sub:'Хроника назначила бой',noRefuse:true,say1:'Хроника выбрала нас.',say2:'Ты слышал. До рассвета — значит, сейчас.',stake:0,stakes:[0,10,25,50],
   lines:[['Назначено Хроникой','отказа нет','ch']],note:'Отказаться нельзя. Ставка — по согласию, можно без неё.',m:{chron:1,why:'Назначено Хроникой.'},fail:()=>{c.due=CITY.abs+60e3}});
  if(ok4){c.tries++;c.due=Infinity}else c.due=CITY.abs+15e3}
 else{if(npcBout(a,b,{chron:1,say:'Хроника назначила. Выходи.'}))c.due=Infinity;else c.due=CITY.abs+20e3}});
RESH.push((w,l,m,draw)=>{if(!chronOn())return;const c=CITY.chron;if(!(c.pair.includes(key(w))&&c.pair.includes(key(l))))return;c.done=1;
 if(!draw){const s=SS(w);s.chronWin=(s.chronWin||0)+1}
 const t=draw?`${w.name} и ${l.name} · ничья`:`${w.name} ${gw(w,'выиграл','выиграла')} назначенный бой`;setTimeout(()=>announce('ХРОНИКА',t,'c'),w.isMe||l.isMe?0:1800)});
DAWNH.push(()=>{const c=CITY.chron;if(!c||!c.pair||c.done)return'';const P=c.pair.map(byId);
 if(P.some(e=>e.isMe)&&c.tries>0){const n=P.find(e=>!e.isMe),s=SS(me),sn=SS(n);s.chronDodge=(s.chronDodge||0)+1;sn.chronWin=(sn.chronWin||0)+1;return`${me.name} уклонился от Хроники`}return''});
CALLX.push(e=>{if(!inPair(e)||!inPair(me))return null;return{title:`Хроника: ${e.name}`,sub:'Назначено Хроникой · до рассвета',stake:0,free:true,
 note:'Хроника выбрала вас двоих. Ставка — по согласию, можно без неё.',m:{chron:1,why:'Назначено Хроникой.'}}});
BIZH.push(e=>inPair(e)&&inPair(me));
TAGH.push(e=>inPair(e)?['НАЗНАЧЕНО ХРОНИКОЙ','#9fe6da']:null);
SPOTH.push(e=>{const p=partnerOf(e);return p?[`Назначено Хроникой · бой с ${p.isMe?'тобой':esc(p.name)} до рассвета`,'#9fe6da']:null});
DOSH.push(e=>{const p=partnerOf(e);return p?`<ul class="tl rd"><li style="border-left-color:#9fe6da!important">Назначено Хроникой: бой с ${esc(p.isMe?'тобой':p.name)} до рассвета.</li></ul>`:null});
function chronRibbon(t){const c=CITY.chron,P=c.pair.map(byId),a=.78+.22*Math.sin(t*2.1);ctx.save();ctx.globalCompositeOperation='lighter';ctx.textAlign='center';
 try{ctx.letterSpacing='5px'}catch(_){}ctx.font='300 17px Inter,sans-serif';ctx.shadowColor='rgba(110,230,215,.95)';ctx.shadowBlur=18;
 P.forEach((e,i)=>{ctx.globalAlpha=a*(.85+.15*Math.sin(t*1.3+i*2));ctx.fillStyle='#bff5ec';ctx.fillText(e.name.toUpperCase(),1205,348+i*44)});
 ctx.globalAlpha=a*.6;ctx.fillStyle='#9fe6da';ctx.fillRect(1205-14,366,28,1);try{ctx.letterSpacing='0px'}catch(_){}ctx.restore()}
function chronLines(e,L){const s=SS(e);if(s.chron)L.push(`Выбран Хроникой: ${s.chron}, ${gw(e,'победил','победила')} ${s.chronWin||0}.`);if(s.chronDodge)L.push(s.chronDodge>1?`Уклонился от Хроники: ${s.chronDodge}.`:'Уклонился от Хроники.')}
{const _ml=meLines;meLines=function(){const L=_ml();chronLines(me,L);return L}}
{const _nl=npcLines;npcLines=function(a){const L=_nl(a),e=entOf(a);if(e)chronLines(e,L);return L}}
/* на назначенный бой площадь смотрит вдвое громче */
setInterval(()=>{const d=duel;if(!d||!d.m||!d.m.chron||d.m.dark||!$('#fight').classList.contains('on'))return;const w=E.filter(e=>!e.isMe&&e!==d.opp);if(w.length)say(pick(w),pick(['Хроника смотрит.','Назначенный бой!','Давай!','Это записано.',...REACT]),1700)},CHRON_CROWD_MS);
"""
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
open(P,'w').write(s);print('patched',len(s))
