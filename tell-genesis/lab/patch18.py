# patch18: mechanic 6 — Бой во тьме. Lamps around the fighters die, the opponent's swing is seen only in lightning.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch18' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)

R("/*TUNE-END*/","""var DARK_FLASH_P=.6,DARK_FLASH_MS=250,DARK_FLASH_WIN=[800,5000],DARK_FADE_S=1,DARK_R=560,DARK_ALPHA=.93,DARK_MIN_FIGHTS=5;
var DARK_P={vesna:.7,kaito:.9,mei:.6,lucia:.4,oskar:.8,amara:.3};       /* готовность NPC драться во тьме */
var FEINT_DARK={vesna:.25,kaito:.4,mei:.2,lucia:.3,oskar:.1,amara:.15};  /* как часто NPC замахивается ложно */
/*TUNE-END*/""")
# NPC strike zone can be planned at the start of the round (the pose you may glimpse in lightning)
R("let os;\n if(a.repeatOnHit&&d.lastOppHit","let os;\n if(d.pOs!=null){os=d.pOs;d.pOs=null}else if(a.repeatOnHit&&d.lastOppHit")
# in the dark the NPC reads your swing only if lightning lit it, otherwise guards by habit
R("const fkr=ST.n>=4&&(ST.fe||0)/ST.n>.4;","if(d.m&&d.m.dark&&!d.flashSeen){const g=guardOf(a);og=wpick([0,1,2,3].map(p=>g[p]+g[p+1]));d.read=null}const fkr=ST.n>=4&&(ST.fe||0)/ST.n>.4;")
# Прицел shows nothing about what the opponent reads
R("${Math.round(gp[tz]*200)}%","${DARKF()?'?':Math.round(gp[tz]*200)+'%'}")
R("if(FP&&!FP.off&&FP.hist){","if(FP&&!FP.off&&FP.hist&&!DARKF()){")
# no random lightning in a dark fight: the flashes are the fight's own
R("if(!RM&&ts>nextL){","if(!RM&&ts>nextL&&!DARKF()){")
# lamps near the fight fade out; darkness falls over the arena
R("const r=170*s;LA[i]=a;","a*=1-DKv*lampNear(x,y);const r=170*s;LA[i]=a;")
R("atmosphere(dt,ts);\n","atmosphere(dt,ts);darkFX(dt,ts);\n")

CSS=r"""<style>/* patch18 */
#fight .frd:after{content:"";display:block}
#fight.dark .frd:after{content:"во тьме";margin-top:8px;font:500 8.5px Inter,sans-serif;letter-spacing:.42em;text-transform:uppercase;color:rgba(159,182,255,.8)}
</style>
</head>"""
R('</head>',CSS)

JS=r"""
/* ---------- patch18: БОЙ ВО ТЬМЕ ---------- */
var DKv=0,DREV=0,DKC=[662,760];
function DARKF(){return!!(duel&&duel.m&&duel.m.dark&&$('#fight').classList.contains('on'))}
function darkCenter(){if(DARKF())return[662,760];if(BOUT&&BOUT.run&&BOUT.m&&BOUT.m.dark)return[(BOUT.a.x+BOUT.b.x)/2,BOUT.a.y-40];return null}
function lampNear(x,y){if(DKv<.01||y<440)return 0;return cl(1-(Math.abs(x-DKC[0])-220)/160,0,1)}
function darkFX(dt,ts){const c=darkCenter();if(c)DKC=c;DKv+=((c?1:0)-DKv)*Math.min(1,dt*3/DARK_FADE_S);if(DKv<.01)return;DREV=Math.max(0,DREV-dt*1000/DARK_FLASH_MS);
 const lift=Math.max(DREV,Math.min(1,FL*1.3)),al=DARK_ALPHA*DKv*(1-.88*lift),[cx,cy]=DKC;ctx.save();ctx.translate(cx,cy);ctx.scale(1,.62);
 const g=ctx.createRadialGradient(0,0,40,0,0,DARK_R);g.addColorStop(0,`rgba(2,3,7,${al})`);g.addColorStop(.5,`rgba(2,3,7,${al*.92})`);g.addColorStop(1,'rgba(2,3,7,0)');ctx.fillStyle=g;ctx.fillRect(-DARK_R,-DARK_R,DARK_R*2,DARK_R*2);ctx.restore();
 if(DREV>.02){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=DREV*.22;ctx.fillStyle='#9fb6ff';ctx.fillRect(cx-DARK_R,cy-DARK_R*.7,DARK_R*2,DARK_R*1.4);ctx.restore()}}
function planOs(d,a){if(a.repeatOnHit&&d.lastOppHit&&d.lastOs!=null&&Math.random()<.8)return d.lastOs;if(a.switchOnHit&&d.lastOppHit&&d.lastOs!=null){const w=a.sw.slice();w[d.lastOs]=0;return wpick(w)}
 if(a.doubleUp&&d.lastOs!=null&&!d.dbl&&Math.random()<.7){d.dbl=true;return d.lastOs}d.dbl=false;return wpick(a.sw)}
TTOG.push({k:'dark',label:'ВО ТЬМЕ',hint:'фонари гаснут · замах виден только в молнии',avail:e=>true,forced:e=>isFriday()?'пятница · все бои во тьме':null,m:e=>({dark:true}),
 consent:(e,m)=>isFriday()?null:Math.random()<(DARK_P[e.id]??.5)?null:'Во тьме не дерусь.'});
{const _sd=startDuel;startDuel=function(o,st,f){_sd(o,st,f);if(duel&&duel.opp===o&&isFriday()&&duel.m)duel.m.dark=true}}
{const _nb=npcBout;npcBout=function(a,b,m){m=m||{};if(isFriday())m.dark=true;return _nb(a,b,m)}}
DAWNH.push(()=>isFriday()?'пятница · сегодня все бои во тьме':'');
/* соперник во тьме: замах выбран в начале размена; ложный замах держится, пока не сменится на настоящий */
setInterval(()=>{const d=duel;$('#fight').classList.toggle('dark',DARKF());if(!DARKF()||d.busy||d.pend)return;const o=d.opp,now=Date.now();
 if(d.planR!==d.round){d.planR=d.round;d.pOs=planOs(d,o.data.ai);d.flashSeen=false;const fk=Math.random()<(FEINT_DARK[o.id]??.25);
  d.pose=fk?pick([0,1,2,3,4].filter(z=>z!==d.pOs)):d.pOs;d.poseSw=fk?now+rnd(1500,6000):0;o.anim={m:'load',z:d.pose,t:0,dur:.5};d.flashAt=Math.random()<DARK_FLASH_P?now+rnd(...DARK_FLASH_WIN):0}
 if(d.poseSw&&now>=d.poseSw){d.poseSw=0;d.pose=d.pOs;o.anim={m:'load',z:d.pose,t:0,dur:.35}}
 if(d.flashAt&&now>=d.flashAt){d.flashAt=0;d.flashSeen=true;d.flashPose=d.pose;DREV=1;try{lightning(performance.now()/1000)}catch(_){}}},100);
/* звук: только дождь и дыхание, удары громче */
{const _s=snd;snd=function(k,h){if(DARKF()){if(k==='crowd')return;if(k==='hit'||k==='block'){_s(k,h);_s(k,h);return}}return _s(k,h)}}
setInterval(()=>{if(!DARKF())return;const a=AC;if(a&&a.state==='running'){const t=a.currentTime;nz(a,t,.8,'bandpass',420,.9,.05,260);nz(a,t+1,.7,'bandpass',360,.9,.035,240)}},2100);
RESH.push((w,l,m,draw)=>{if(!m.dark||draw)return;[w,l].forEach(x=>{const s=SS(x);s.dkN=(s.dkN||0)+1;if(x===w)s.dkW=(s.dkW||0)+1})});
var DARK_REC={kaito:[7,1],mei:[6,1],vesna:[3,4]};
function darkLines(e,L){const s=SS(e),[sw,sl]=DARK_REC[e.id]||[0,0],n=(s.dkN||0)+sw+sl,dw=(s.dkW||0)+sw;if(n<DARK_MIN_FIGHTS)return;
 const all=e.isMe?[ST.w||0,(ST.l||0)]:String(e.rec).split('–').map(Number),ln=all[0]+all[1]-n,lw=all[0]-dw,lr=ln>0?lw/ln:.5;if(dw/n>lr)L.push('Во тьме выигрывает чаще, чем при свете.')}
{const _ml=meLines;meLines=function(){const L=_ml();darkLines(me,L);return L}}
{const _nl=npcLines;npcLines=function(a){const L=_nl(a),e=entOf(a);if(e)darkLines(e,L);return L}}
"""
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
open(P,'w').write(s);print('patched',len(s))
