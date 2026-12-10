exec(open('common.py').read())

import math
def _radar():
    out=''
    for r in (20,40,60):
        pts=' '.join(f"{r*math.cos(-math.pi/2+i*2*math.pi/5):.1f},{r*math.sin(-math.pi/2+i*2*math.pi/5):.1f}" for i in range(5))
        out+=f'<polygon points="{pts}" fill="none" stroke="rgba(255,255,255,.1)"/>'
    for i in range(5):
        a=-math.pi/2+i*2*math.pi/5;out+=f'<line x1="0" y1="0" x2="{60*math.cos(a):.1f}" y2="{60*math.sin(a):.1f}" stroke="rgba(255,255,255,.08)"/>'
        out+=f'<text x="{72*math.cos(a):.1f}" y="{72*math.sin(a)+3:.1f}" fill="rgba(236,231,222,.6)" font-size="8.5" font-family="Inter" text-anchor="middle">{ZN[i]}</text>'
    for vals,col,fo in ((GD,'#86d4c8','.10'),(ST,'#f1d39a','.22')):
        pts=' '.join(f"{(14+v*95)*math.cos(-math.pi/2+i*2*math.pi/5):.1f},{(14+v*95)*math.sin(-math.pi/2+i*2*math.pi/5):.1f}" for i,v in enumerate(vals))
        out+=f'<polygon points="{pts}" fill="{col}" fill-opacity="{fo}" stroke="{col}" stroke-width="1.2"/>'
    return out
RADAR=_radar()
def _rad():
    cx,cy=0,0;o='<div class="rad2">'
    o+='<div class="c">'+ic('dots')+'</div>'
    items=[('run','Бег'),('push','Толкнуть'),('nod','Кивнуть'),('bag','Вещи')]
    for i,(k,t) in enumerate(items):
        a=math.radians(180-i*30);x=138*math.cos(a);y=-138*math.sin(a)
        o+=f'<div class="o{" h" if i==1 else ""}" style="left:{x-29+38:.0f}px;top:{y-29+38:.0f}px">{ic(k)}<b>{t}</b></div>'
    return o+'</div>'
RAD=_rad()
V={}
# 1 ТИШИНА — only type and hairlines
V[1]=HEAD+'''
.tl{position:absolute;left:44px;top:38px}.tl b{display:block;font:500 11px Inter;letter-spacing:.34em;text-transform:uppercase;color:#efe8dc}
.tl span{display:block;margin-top:8px;font:400 11px Inter;letter-spacing:.12em;color:rgba(236,231,222,.55)}
.tl i{display:block;width:28px;height:1px;background:rgba(236,231,222,.5);margin-top:10px}
.tr{position:absolute;right:44px;top:38px;text-align:right}.tr b{font:500 26px 'Cormorant Garamond';letter-spacing:.02em}.tr span{display:block;font:400 11px Inter;letter-spacing:.12em;color:rgba(236,231,222,.55);margin-top:2px}
.act{position:absolute;left:50%;bottom:40px;transform:translateX(-50%);display:flex;align-items:center;gap:0;font:500 11px Inter;letter-spacing:.26em;text-transform:uppercase}
.act a{padding:0 22px;color:rgba(236,231,222,.72)}.act a+a{border-left:1px solid rgba(255,255,255,.18)}.act a.on{color:#f1d39a}
.act .say{margin-left:22px;width:260px;border-bottom:1px solid rgba(255,255,255,.28);padding:6px 0;color:rgba(236,231,222,.4);letter-spacing:.12em;text-transform:none;font-size:13px}
.dos{position:absolute;right:0;top:0;bottom:0;width:420px;padding:110px 44px 0 70px;background:linear-gradient(90deg,rgba(5,6,9,0),rgba(5,6,9,.78) 38%,rgba(5,6,9,.9))}
.dos h2{font:500 54px/1 'Cormorant Garamond'}.dos .m{font:400 11px Inter;letter-spacing:.18em;text-transform:uppercase;color:rgba(236,231,222,.55);margin:12px 0 30px}
.dos .m em{font-style:normal;color:#b9a3e0}
.z{display:grid;grid-template-columns:70px 1fr;align-items:center;gap:10px;margin:9px 0;font:400 11px Inter;letter-spacing:.14em;text-transform:uppercase;color:rgba(236,231,222,.6)}
.z div{position:relative;height:1px;background:rgba(255,255,255,.12)}.z div i{position:absolute;left:0;top:-1px;height:3px;background:#efe3cc}.z div u{position:absolute;left:0;top:3px;height:1px;background:#7fc9be}
.dos p{font:400 14px/1.6 Inter;color:rgba(236,231,222,.82);margin-top:26px;max-width:290px}.dos p+p{margin-top:10px}
.dos .cta{margin-top:34px;display:flex;gap:26px;font:500 11px Inter;letter-spacing:.3em;text-transform:uppercase}.dos .cta a:first-child{color:#f1d39a;border-bottom:1px solid #f1d39a;padding-bottom:6px}.dos .cta a{color:rgba(236,231,222,.5)}
</style></head><body><div class="sc"></div>
<div class="tl"><b>Площадь Хроники</b><i></i><span>47 онлайн · 23:41 · после дождя</span></div>
<div class="tr" style="right:470px"><b>Оверсайз-худи</b><span>без Дома · 0–0 · 180 жетонов</span></div>
<div class="act"><a class="on">Бег</a><a>Толкнуть</a><a>Кивнуть</a><span class="say">Сказать…</span></div>
<div class="dos"><h2>Весна</h2><div class="m"><em>◆ Дом Мотыльков</em> · Круг III · 14–9</div>
'''+''.join(f'<div class="z"><span>{z}</span><div><i style="width:{s*190:.0f}%"></i><u style="width:{g*190:.0f}%"></u></div></div>' for z,s,g in zip(ZN,ST,GD))+''.join(f'<p>{l}</p>' for l in LINES)+'''
<div class="cta"><a>Вызвать</a><a>Закрыть</a></div></div></body></html>'''
# 2 СТЕКЛО — floating glass capsules, icon dock
V[2]=HEAD+'''
.g{background:rgba(22,24,32,.38);backdrop-filter:blur(22px) saturate(140%);border:1px solid rgba(255,255,255,.14);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 20px 50px rgba(0,0,0,.35)}
.loc{position:absolute;left:28px;top:26px;border-radius:999px;padding:9px 18px 9px 14px;display:flex;align-items:center;gap:10px;font:500 13px Manrope}
.loc i{width:7px;height:7px;border-radius:50%;background:#7fdc9a;box-shadow:0 0 10px #7fdc9a}.loc span{color:rgba(236,231,222,.55);font-weight:400}
.me{position:absolute;right:28px;top:26px;border-radius:999px;padding:6px 16px 6px 6px;display:flex;align-items:center;gap:10px;font:600 13px Manrope}
.me .av{width:34px;height:34px;border-radius:50%;background:radial-gradient(circle at 50% 35%,#3a3c44,#121318);display:grid;place-items:center;color:#9a958c}
.me small{display:block;font:400 11px Manrope;color:rgba(236,231,222,.55)}.me .tk{margin-left:8px;padding:4px 10px;border-radius:999px;background:rgba(241,211,154,.14);color:#f1d39a;font-size:12px}
.dock{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);border-radius:28px;padding:8px;display:flex;gap:6px;align-items:center}
.dock .b{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;color:#e7e1d6;background:rgba(255,255,255,.04)}.dock .b.on{background:rgba(241,211,154,.2);color:#f1d39a}
.dock .say{width:300px;height:48px;border-radius:24px;background:rgba(0,0,0,.25);display:flex;align-items:center;gap:10px;padding:0 18px;color:rgba(236,231,222,.45);font:400 14px Manrope}
.dock .sep{width:1px;height:26px;background:rgba(255,255,255,.12);margin:0 4px}
.card{position:absolute;right:28px;top:92px;width:350px;border-radius:26px;padding:22px}
.card .hd{display:flex;align-items:center;gap:14px}.card .av{width:54px;height:54px;border-radius:50%;background:radial-gradient(circle at 50% 30%,#4a4258,#15131a);box-shadow:0 0 0 2px rgba(185,163,224,.6)}
.card h2{font:600 22px Manrope}.card .m{font:400 12px Manrope;color:rgba(236,231,222,.6)}
.chips{display:flex;gap:6px;margin:16px 0}.chips span{padding:5px 11px;border-radius:999px;background:rgba(255,255,255,.07);font:500 12px Manrope}.chips span.h{background:rgba(185,163,224,.18);color:#d4c4f2}
.zr{display:grid;grid-template-columns:62px 1fr 1fr;gap:8px;align-items:center;font:500 12px Manrope;color:rgba(236,231,222,.65);margin:7px 0}
.zr div{height:6px;border-radius:3px;background:rgba(255,255,255,.07);overflow:hidden}.zr div i{display:block;height:100%;border-radius:3px}
.card ul{list-style:none;margin-top:14px}.card li{font:400 13px/1.45 Manrope;padding:9px 12px;border-radius:14px;background:rgba(255,255,255,.04);margin-top:6px}
.card .btn{display:flex;gap:8px;margin-top:16px}.card .btn a{flex:1;text-align:center;padding:12px;border-radius:16px;font:600 14px Manrope;background:rgba(255,255,255,.08)}.card .btn a.p{background:#f1d39a;color:#1a1408}
</style></head><body><div class="sc"></div>
<div class="g loc"><i></i>Площадь Хроники <span>47 · 23:41</span></div>
<div class="g me"><div class="av">'''+ic('user')+'''</div><div>Оверсайз-худи<small>без Дома · 0–0</small></div><span class="tk">180 ◈</span></div>
<div class="g dock"><div class="b on">'''+ic('run')+'''</div><div class="b">'''+ic('push')+'''</div><div class="b">'''+ic('nod')+'''</div><div class="sep"></div><div class="say">'''+ic('chat')+''' Сказать…</div><div class="sep"></div><div class="b">'''+ic('bag')+'''</div><div class="b">'''+ic('map')+'''</div></div>
<div class="g card"><div class="hd"><div class="av"></div><div><h2>Весна</h2><div class="m">Круг III · 14 побед · 9 поражений</div></div></div>
<div class="chips"><span class="h">Дом Мотыльков</span><span>бьёт в голову</span></div>
<div class="zr" style="font-size:11px;color:rgba(236,231,222,.4)"><span></span><span>удары</span><span>блоки</span></div>
'''+''.join(f'<div class="zr"><span>{z}</span><div><i style="width:{s*190:.0f}%;background:#f1d39a"></i></div><div><i style="width:{g*190:.0f}%;background:#86d4c8"></i></div></div>' for z,s,g in zip(ZN,ST,GD))+'<ul>'+''.join(f'<li>{l}</li>' for l in LINES[1:])+'''</ul>
<div class="btn"><a class="p">Вызвать</a><a>Закрыть</a></div></div></body></html>'''
# 3 КИНО — letterbox carries the UI, dossier as a lower third
V[3]=HEAD+'''
.lb{position:absolute;left:0;right:0;height:66px;background:#000;display:flex;align-items:center;padding:0 48px;justify-content:space-between}
.lb.t{top:0}.lb.b{bottom:0}
.lb .ti{font:500 20px 'Cormorant Garamond';letter-spacing:.3em;text-transform:uppercase;color:#e9e2d4}.lb .ti small{font:400 11px Inter;letter-spacing:.24em;color:rgba(233,226,212,.45);margin-left:18px}
.lb .me{font:400 11px Inter;letter-spacing:.24em;text-transform:uppercase;color:rgba(233,226,212,.6)}.lb .me b{font:500 18px 'Cormorant Garamond';letter-spacing:.08em;text-transform:none;color:#e9e2d4;margin-right:14px}
.lb .ac{display:flex;gap:34px;font:500 11px Inter;letter-spacing:.3em;text-transform:uppercase;color:rgba(233,226,212,.55)}.lb .ac .on{color:#e9c88c}
.lb .say{font:italic 400 17px 'Cormorant Garamond';color:rgba(233,226,212,.45);letter-spacing:.04em}
.l3{position:absolute;left:48px;bottom:104px;width:760px}
.l3 .k{font:400 11px Inter;letter-spacing:.32em;text-transform:uppercase;color:#c9b2ef}
.l3 h2{font:500 76px/0.95 'Cormorant Garamond';margin:8px 0 10px;text-shadow:0 6px 40px rgba(0,0,0,.8)}
.l3 .ln{width:120px;height:1px;background:linear-gradient(90deg,#e9c88c,transparent);margin-bottom:16px}
.l3 .row{display:flex;gap:46px;align-items:flex-end}
.l3 .st b{display:block;font:500 34px/1 'Cormorant Garamond'}.l3 .st span{font:400 10px Inter;letter-spacing:.26em;text-transform:uppercase;color:rgba(233,226,212,.5)}
.l3 p{font:italic 400 19px/1.45 'Cormorant Garamond';color:rgba(233,226,212,.85);max-width:520px;margin-top:18px;text-shadow:0 2px 12px #000}
.l3 .cta{margin-top:20px;font:500 11px Inter;letter-spacing:.34em;text-transform:uppercase;display:flex;gap:30px}.l3 .cta a:first-child{color:#e9c88c}.l3 .cta a{color:rgba(233,226,212,.45)}
.sh{position:absolute;left:0;right:0;bottom:66px;height:420px;background:linear-gradient(0deg,rgba(0,0,0,.75),transparent)}
.zz{display:flex;gap:6px;align-items:flex-end;height:38px}.zz i{width:10px;background:#e9e2d4;opacity:.8}.zz i.g{background:#86d4c8}
</style></head><body><div class="sc"></div><div class="sh"></div>
<div class="lb t"><div class="ti">Площадь Хроники<small>23:41 · 47 онлайн</small></div><div class="me"><b>Оверсайз-худи</b>без Дома · 180 жетонов</div></div>
<div class="l3"><div class="k">Дом Мотыльков · Круг III</div><h2>Весна</h2><div class="ln"></div>
<div class="row"><div class="st"><b>14–9</b><span>победы</span></div><div class="st"><b>46%</b><span>удары в голову</span></div><div class="st"><div class="zz">'''+''.join(f'<i style="height:{s*80:.0f}px"></i>' for s in ST)+'''</div><span>куда бьёт</span></div></div>
<p>«После пропущенного удара бьёт туда же, куда бил. Когда проигрывает — закрывает низ.»</p>
<div class="cta"><a>Вызвать</a><a>Закрыть</a></div></div>
<div class="lb b"><div class="ac"><span class="on">Бег</span><span>Толкнуть</span><span>Кивнуть</span></div><div class="say">Сказать…</div><div class="ac"><span>Досье</span><span>Город</span></div></div>
</body></html>'''
# 4 АРХИВ — the dossier as a physical index card
V[4]=HEAD+'''
.tag{position:absolute;font:500 11px 'IBM Plex Mono';letter-spacing:.14em;text-transform:uppercase;color:#151310;background:#e8e2d4;padding:6px 10px;box-shadow:0 6px 18px rgba(0,0,0,.5)}
.tag.dk{background:rgba(10,10,12,.82);color:#e8e2d4;border:1px solid rgba(232,226,212,.25)}
.card{position:absolute;right:48px;top:70px;width:380px;padding:26px 26px 24px;background:#ebe5d6;color:#1b1914;transform:rotate(1.2deg);box-shadow:0 30px 70px rgba(0,0,0,.7);font-family:'IBM Plex Mono'}
.card:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,transparent 0 27px,rgba(80,110,160,.18) 27px 28px);pointer-events:none}
.card .no{display:flex;justify-content:space-between;font-size:10.5px;letter-spacing:.16em;color:#6b6457;border-bottom:1.5px solid #b44b3a;padding-bottom:8px}
.card h2{font:600 34px 'Cormorant Garamond';margin:14px 0 2px;color:#141210}.card .m{font-size:11.5px;color:#4a453c}
.stamp{position:absolute;right:22px;top:46px;transform:rotate(-14deg);border:2px solid #b44b3a;color:#b44b3a;font:600 13px 'IBM Plex Mono';letter-spacing:.2em;padding:4px 10px;opacity:.85}
.card table{width:100%;margin-top:16px;border-collapse:collapse;font-size:11.5px}.card td{padding:4px 0}.card td:first-child{width:70px;color:#4a453c}
.card td i{display:inline-block;height:9px;background:#1b1914;vertical-align:middle}.card td u{display:inline-block;height:9px;background:repeating-linear-gradient(90deg,#1b1914 0 2px,transparent 2px 4px);vertical-align:middle;margin-left:4px}
.card ol{margin:14px 0 0 18px;font-size:12px;line-height:1.55}.card .hand{font:italic 500 20px 'Cormorant Garamond';color:#2b4f8f;margin-top:12px;transform:rotate(-1deg)}
.card .cta{display:flex;gap:10px;margin-top:16px}.card .cta a{font-size:12px;letter-spacing:.16em;text-transform:uppercase;padding:9px 14px;border:1.5px solid #1b1914}.card .cta a:first-child{background:#1b1914;color:#ebe5d6}
.bar{position:absolute;left:50%;bottom:30px;transform:translateX(-50%);display:flex;gap:8px;align-items:center}
.bar .tag{position:static}.bar .say{position:static;width:300px;color:rgba(232,226,212,.45);text-transform:none;letter-spacing:.06em}
</style></head><body><div class="sc"></div>
<div class="tag" style="left:40px;top:34px">Площадь Хроники · 23:41</div><div class="tag dk" style="left:40px;top:66px">47 онлайн</div>
<div class="tag dk" style="left:40px;top:780px">Оверсайз-худи · дело №0418 · 180 жет.</div>
<div class="bar"><span class="tag">Бег</span><span class="tag dk">Толкнуть</span><span class="tag dk">Кивнуть</span><span class="tag dk say">&gt; сказать_</span></div>
<div class="card"><div class="no"><span>ДОСЬЕ №0112</span><span>ХРОНИКА</span></div><div class="stamp">КРУГ III</div>
<h2>Весна</h2><div class="m">Дом Мотыльков · 14 побед / 9 поражений</div>
<table>'''+''.join(f'<tr><td>{z}</td><td><i style="width:{s*260:.0f}px"></i><u style="width:{g*200:.0f}px"></u></td></tr>' for z,s,g in zip(ZN,ST,GD))+'''</table>
<ol>'''+''.join(f'<li>{l}</li>' for l in LINES)+'''</ol><div class="hand">— читает тебя быстрее, чем ты её.</div>
<div class="cta"><a>Вызвать</a><a>В архив</a></div></div></body></html>'''
# 5 КОМПАС — radial actions, edge type, ring portrait
V[5]=HEAD+'''
.vt{position:absolute;left:30px;top:50%;transform:translateY(-50%) rotate(180deg);writing-mode:vertical-rl;font:500 11px Inter;letter-spacing:.5em;text-transform:uppercase;color:rgba(236,231,222,.7)}
.vt b{color:#efe8dc}.vt span{color:rgba(236,231,222,.4)}
.ring{position:absolute;right:34px;top:30px;width:64px;height:64px}.ring svg{width:64px;height:64px}
.ring .n{position:absolute;right:78px;top:12px;text-align:right;font:500 15px Inter;white-space:nowrap}.ring .n small{display:block;font:400 11px Inter;color:rgba(236,231,222,.5);margin-top:3px;letter-spacing:.06em}
.rad2{position:absolute;right:360px;bottom:120px;width:76px;height:76px}.rad2 .c{position:absolute;left:0;top:0;width:76px;height:76px;border-radius:50%;background:rgba(10,11,15,.7);border:1px solid rgba(241,211,154,.6);display:grid;place-items:center;color:#f1d39a;box-shadow:0 0 30px rgba(241,211,154,.18)}.rad2 .o{position:absolute;width:58px;height:58px;border-radius:50%;background:rgba(10,11,15,.62);border:1px solid rgba(255,255,255,.16);display:grid;place-items:center;color:#e7e1d6}.rad2 .o b{display:none;position:absolute;right:66px;top:19px;padding:4px 10px;border-radius:999px;background:rgba(10,11,15,.8);}.rad2 .o.h{border-color:#f1d39a;color:#f1d39a}.rad2 .o.h b{display:block;}.rad2 .o b{font:500 10px Inter;letter-spacing:.2em;text-transform:uppercase;color:rgba(236,231,222,.7);white-space:nowrap}.rad2:before{content:'';position:absolute;left:-100px;top:-100px;width:276px;height:276px;border-radius:50%;border:1px solid rgba(255,255,255,.07)}
.rad .c{position:absolute;right:0;bottom:0;width:76px;height:76px;border-radius:50%;background:rgba(10,11,15,.7);border:1px solid rgba(241,211,154,.6);display:grid;place-items:center;color:#f1d39a;box-shadow:0 0 30px rgba(241,211,154,.18)}
.rad .o{position:absolute;width:58px;height:58px;border-radius:50%;background:rgba(10,11,15,.62);border:1px solid rgba(255,255,255,.16);display:grid;place-items:center;color:#e7e1d6}
.rad .o b{position:absolute;top:64px;font:500 10px Inter;letter-spacing:.2em;text-transform:uppercase;color:rgba(236,231,222,.7);white-space:nowrap}
.rad .arc{position:absolute;right:-92px;bottom:-92px;width:300px;height:300px;border-radius:50%;border:1px solid rgba(255,255,255,.08)}
.strip{position:absolute;right:0;top:0;bottom:0;width:300px;padding:120px 30px 0;background:linear-gradient(90deg,rgba(6,7,10,0),rgba(6,7,10,.86) 30%)}
.strip h2{font:300 46px/1 Inter;letter-spacing:-.02em}.strip .m{font:400 11px Inter;letter-spacing:.2em;text-transform:uppercase;color:#b9a3e0;margin-top:10px}
.strip .big{display:flex;gap:20px;margin:24px 0}.strip .big b{display:block;font:200 40px/1 Inter}.strip .big span{font:400 10px Inter;letter-spacing:.2em;text-transform:uppercase;color:rgba(236,231,222,.5)}
.strip svg.rc{width:220px;height:214px;margin-left:-14px;display:block;margin:4px 0 10px}
.strip p{font:400 13px/1.55 Inter;color:rgba(236,231,222,.8);max-width:230px}
.strip .cta{margin-top:20px;display:inline-block;padding:11px 22px;border-radius:999px;border:1px solid #f1d39a;color:#f1d39a;font:500 12px Inter;letter-spacing:.2em;text-transform:uppercase}
.say{position:absolute;left:50%;bottom:44px;transform:translateX(-50%);width:340px;padding:12px 20px;border-radius:999px;background:rgba(10,11,15,.5);border:1px solid rgba(255,255,255,.1);color:rgba(236,231,222,.4);font:400 14px Inter;display:flex;gap:10px;align-items:center}
</style></head><body><div class="sc"></div>
<div class="vt"><b>Площадь Хроники</b> <span>· 23:41 · 47</span></div>
<div class="ring" style="right:340px"><div class="n">Оверсайз-худи<small>без Дома · 180 жет.</small></div><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="rgba(10,11,15,.6)" stroke="rgba(255,255,255,.14)" stroke-width="2"/><circle cx="32" cy="32" r="29" fill="none" stroke="#f1d39a" stroke-width="2" stroke-dasharray="182" stroke-dashoffset="40" transform="rotate(-90 32 32)"/><path d="M32 18a7 7 0 1 0 0 .01M20 46c2-6 7-9 12-9s10 3 12 9" stroke="#bdb6aa" fill="none" stroke-width="1.6"/></svg></div>
<div class="say">'''+ic('chat')+''' Сказать…</div>
<div class="strip"><h2>Весна</h2><div class="m">◆ Дом Мотыльков · Круг III</div>
<div class="big"><div><b>14</b><span>победы</span></div><div><b>9</b><span>поражения</span></div><div><b>46%</b><span>в голову</span></div></div>
<svg class="rc" viewBox="-80 -78 160 156">'''+RADAR+'''</svg>
<p>После пропущенного удара бьёт туда же. Когда проигрывает — закрывает низ.</p><div class="cta">Вызвать</div></div>
'''+RAD+'''
</body></html>'''
for k,v in V.items():open(f'ui{k}.html','w').write(v)
print('ok')
