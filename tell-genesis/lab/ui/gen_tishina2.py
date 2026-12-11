exec(open('common.py').read())
HEAD=HEAD.replace('url(bg.jpg)','url(bgn.jpg)')
VX,VT,VF=785,482,672   # Весна: x, head top, feet (css px) in bgn.jpg
C='#f2ece2'
BASE=f'''
.wm{{position:absolute;left:48px;top:40px;font:500 10px Inter;letter-spacing:.5em;color:{C}}}.wm span{{display:block;margin-top:9px;font:300 10px Inter;letter-spacing:.2em;color:rgba(242,236,226,.45)}}
.me{{position:absolute;left:48px;bottom:40px;font:300 11px Inter;letter-spacing:.14em;color:rgba(242,236,226,.55)}}.me b{{font:400 12px Inter;letter-spacing:.14em;color:{C};margin-right:12px}}
.nm{{font:200 40px/1 "Inter Display",Inter;letter-spacing:-.01em;color:{C}}}
.k{{font:400 10px Inter;letter-spacing:.3em;color:rgba(242,236,226,.5);text-transform:uppercase}}.k em{{font-style:normal;color:#c7b4ee}}
.ln{{font:300 13px/1.55 Inter;color:rgba(242,236,226,.82)}}
.act{{font:500 10px Inter;letter-spacing:.36em;color:#f1d39a}}.act span{{color:rgba(242,236,226,.4);margin-left:24px}}
'''
WM='<div class="wm">ХРОНИКА<span>площадь · 23:41 · 47</span></div>'
ME='<div class="me"><b>Оверсайз-худи</b>0–0 · 180</div>'
ZR=''.join(f'<div><b>{round(v*100)}</b>{z[:3].upper()}</div>' for z,v in zip(ZN,ST))
M={}
# A — Аннотация (утверждённая), на чистом кадре
M['a']=HEAD+BASE+f'''
.lead{{position:absolute;left:{VX}px;top:{VT-250}px;width:1px;height:236px;background:linear-gradient(0deg,transparent,rgba(242,236,226,.55) 30%,rgba(242,236,226,.55))}}
.pin{{position:absolute;left:{VX-2}px;top:{VT-16}px;width:5px;height:5px;border-radius:50%;background:{C};box-shadow:0 0 12px rgba(255,240,220,.8)}}
.lab{{position:absolute;left:{VX+18}px;top:{VT-326}px;width:300px}}.lab .k{{margin:10px 0 14px}}
.zr{{display:flex;gap:14px;margin-top:14px;font:300 10px Inter;letter-spacing:.12em;color:rgba(242,236,226,.5)}}.zr b{{display:block;font:200 20px "Inter Display";color:{C};letter-spacing:0}}
.lab .act{{margin-top:16px}}
</style></head><body><div class="sc"></div>{WM}<div class="lead"></div><div class="pin"></div>
<div class="lab"><div class="nm">Весна</div><div class="k"><em>Дом Мотыльков</em> · Круг III · 14–9</div>
<div class="ln">Бьёт в голову почти в половине разменов. После пропущенного — туда же.</div><div class="zr">{ZR}</div>
<div class="act">ВЫЗВАТЬ<span>ЗАКРЫТЬ</span></div></div>{ME}</body></html>'''

# B — Прожектор: город гасит всё, кроме неё
CY=(VT+VF)//2
M['b']=HEAD+BASE+f'''
.dim{{position:absolute;inset:0;backdrop-filter:blur(3.5px) brightness(.42) saturate(.55);-webkit-backdrop-filter:blur(3.5px) brightness(.42) saturate(.55);
 mask-image:radial-gradient(ellipse 105px 190px at {VX}px {CY}px,transparent 55%,#000 100%);-webkit-mask-image:radial-gradient(ellipse 105px 190px at {VX}px {CY}px,transparent 55%,#000 100%)}}
.lab{{position:absolute;left:{VX+120}px;top:{VT-6}px;width:330px}}
.lab .nm{{font-size:64px;font-weight:100;letter-spacing:-.02em}}.lab .k{{margin:14px 0 26px}}
.nums{{display:flex;gap:34px;margin-bottom:22px}}.nums div{{font:400 9.5px Inter;letter-spacing:.3em;color:rgba(242,236,226,.5)}}.nums b{{display:block;font:100 34px/1 "Inter Display";color:{C};letter-spacing:0;margin-bottom:8px;font-variant-numeric:tabular-nums}}
.bot{{position:absolute;left:0;right:0;bottom:44px;display:flex;justify-content:center;gap:0}}
.bot div{{width:200px;text-align:center;font:500 10px Inter;letter-spacing:.42em;color:rgba(242,236,226,.55);padding:14px 0;border-top:1px solid rgba(242,236,226,.16)}}
.bot div.on{{color:#f1d39a;border-top-color:#f1d39a}}
</style></head><body><div class="sc"></div><div class="dim"></div>
<div class="lab"><div class="nm">Весна</div><div class="k"><em>Дом Мотыльков</em> · Круг III</div>
<div class="nums"><div><b>14</b>ПОБЕДЫ</div><div><b>9</b>ПОРАЖЕНИЯ</div><div><b>46</b>% В ГОЛОВУ</div></div>
<div class="ln">После пропущенного удара<br>бьёт туда же, куда била.</div></div>
<div class="bot"><div class="on">ВЫЗВАТЬ</div><div>ДОСЬЕ</div><div>МИМО</div></div></body></html>'''

# C — Память: линия к подписи — это её последние бои; цифры зон стоят на высоте зон её тела
import random;random.seed(7)
fights=[1,1,0,1,1,1,0,1,0,1,1,0,1,1,0,1,0,1,1,1,0,0,1]
ticks=''.join(f'<i style="top:{i*10}px;width:{16 if w else 6}px;opacity:{(1 if w else .45)*(1-i*.025):.2f}"></i>' for i,w in enumerate(fights))
H=VF-VT
zl=''.join(f'<div style="top:{VT+H*(1-(lo+hi)/2)-8:.0f}px"><b>{round(v*100)}</b><span>{z.upper()}</span></div>' for z,v,lo,hi in zip(ZN,ST,[.83,.64,.53,.42,0],[1,.83,.64,.53,.42]))
M['c']=HEAD+BASE+f'''
.mem{{position:absolute;left:{VX}px;top:{VT-252}px;width:20px;height:240px}}
.mem i{{position:absolute;left:0;height:1px;background:{C};box-shadow:0 0 6px rgba(255,235,210,.5)}}
.mem:before{{content:"";position:absolute;left:0;top:0;bottom:0;width:1px;background:rgba(242,236,226,.35)}}
.lab{{position:absolute;left:{VX+34}px;top:{VT-258}px;width:300px}}.lab .k{{margin:10px 0 14px}}.lab .act{{margin-top:18px}}
.cap{{position:absolute;left:{VX+34}px;top:{VT-30}px;font:400 9px Inter;letter-spacing:.3em;color:rgba(242,236,226,.4)}}
.zl div{{position:absolute;right:{1366-VX+40}px;display:flex;gap:10px;align-items:baseline;font:300 9px Inter;letter-spacing:.28em;color:rgba(242,236,226,.45)}}
.zl b{{font:200 17px "Inter Display";color:{C};letter-spacing:0;font-variant-numeric:tabular-nums}}
.zl div:first-child b{{color:#ffb3a6}}
.zl:after{{content:"";position:absolute;left:{VX-34}px;top:{VT}px;height:{H}px;width:1px;background:linear-gradient(transparent,rgba(242,236,226,.22),transparent)}}
</style></head><body><div class="sc"></div>{WM}<div class="mem">{ticks}</div>
<div class="lab"><div class="nm">Весна</div><div class="k"><em>Дом Мотыльков</em> · Круг III · 14–9</div>
<div class="ln">Бьёт в голову почти в половине разменов.<br>После пропущенного — туда же.</div><div class="act">ВЫЗВАТЬ<span>ЗАКРЫТЬ</span></div></div>
<div class="cap">23 БОЯ · ДЛИННАЯ — ПОБЕДА</div>
{ME}</body></html>'''

# D — Субтитр: на человеке только метка, всё остальное — одна строка внизу, как в кино
M['d']=HEAD+BASE+f'''
.mk{{position:absolute;left:{VX}px;top:{VT-30}px;width:1px;height:18px;background:linear-gradient(transparent,{C})}}
.mk:after{{content:"";position:absolute;left:-3px;top:-8px;width:7px;height:7px;transform:rotate(45deg);border:1px solid {C}}}
.grad{{position:absolute;left:0;right:0;bottom:0;height:300px;background:linear-gradient(transparent,rgba(3,4,7,.86))}}
.sub{{position:absolute;left:0;right:0;bottom:96px;text-align:center}}
.sub .t{{font:400 15px Inter;letter-spacing:.06em;color:{C}}}.sub .t span{{color:rgba(242,236,226,.5);font-weight:300}}.sub .t em{{font-style:normal;color:#c7b4ee;font-weight:300}}
.sub .q{{font:300 22px/1.4 "Inter Display",Inter;color:{C};margin-top:12px;letter-spacing:-.005em}}
.acts{{position:absolute;left:0;right:0;bottom:40px;display:flex;justify-content:center;gap:120px;font:500 10px Inter;letter-spacing:.42em;color:rgba(242,236,226,.45)}}.acts .on{{color:#f1d39a}}
</style></head><body><div class="sc"></div><div class="grad"></div><div class="mk"></div>
<div class="sub"><div class="t">Весна <span>·</span> <em>Дом Мотыльков</em> <span>· 14 побед, 9 поражений</span></div>
<div class="q">Бьёт в голову почти в половине разменов. После пропущенного — туда же.</div></div>
<div class="acts"><span class="on">ВЫЗВАТЬ</span><span>ДОСЬЕ</span><span>МИМО</span></div></body></html>'''
for k,v in M.items():open(f'm2{k}.html','w').write(v)
print('ok')
