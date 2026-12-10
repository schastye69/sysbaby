exec(open('common.py').read())
VX,VY=790,470  # Весна on screen (head top)
M={}
# 1A — АННОТАЦИЯ: the interface lives in the world, like a museum label
M['a']=HEAD+f'''
.wm{{position:absolute;left:48px;top:40px;font:500 10px Inter;letter-spacing:.5em;color:#f2ece2}}.wm span{{display:block;margin-top:9px;font:300 10px Inter;letter-spacing:.2em;color:rgba(242,236,226,.45)}}
.me{{position:absolute;left:48px;bottom:40px;font:300 11px Inter;letter-spacing:.14em;color:rgba(242,236,226,.55)}}.me b{{font:400 12px Inter;letter-spacing:.14em;color:#f2ece2;margin-right:12px}}
.say{{position:absolute;left:50%;bottom:40px;transform:translateX(-50%);width:220px;text-align:center;font:300 12px Inter;letter-spacing:.2em;color:rgba(242,236,226,.38);padding-bottom:8px;border-bottom:1px solid rgba(242,236,226,.18)}}
.dots{{position:absolute;right:48px;bottom:36px;display:flex;gap:6px}}.dots i{{width:4px;height:4px;border-radius:50%;background:rgba(242,236,226,.7)}}
.lead{{position:absolute;left:{VX}px;top:{VY-250}px;width:1px;height:236px;background:linear-gradient(0deg,rgba(242,236,226,.0),rgba(242,236,226,.55) 30%,rgba(242,236,226,.55))}}
.pin{{position:absolute;left:{VX-2}px;top:{VY-16}px;width:5px;height:5px;border-radius:50%;background:#f2ece2;box-shadow:0 0 12px rgba(255,240,220,.8)}}
.lab{{position:absolute;left:{VX+18}px;top:{VY-326}px;width:300px;color:#f2ece2}}
.lab h2{{font:200 38px/1 "Inter Display",Inter;letter-spacing:-.01em}}.lab .k{{font:400 10px Inter;letter-spacing:.3em;color:rgba(242,236,226,.5);margin:10px 0 14px;text-transform:uppercase}}
.lab .k em{{font-style:normal;color:#c7b4ee}}
.lab .ln{{font:300 13px/1.55 Inter;color:rgba(242,236,226,.82)}}
.lab .zr{{display:flex;gap:14px;margin-top:14px;font:300 10px Inter;letter-spacing:.12em;color:rgba(242,236,226,.5)}}.lab .zr b{{display:block;font:200 20px "Inter Display";color:#f2ece2;letter-spacing:0}}
.lab .act{{margin-top:16px;font:500 10px Inter;letter-spacing:.36em;color:#f1d39a}}.lab .act span{{color:rgba(242,236,226,.4);margin-left:22px}}
</style></head><body><div class="sc"></div>
<div class="wm">ХРОНИКА<span>площадь · 23:41 · 47</span></div>
<div class="lead"></div><div class="pin"></div>
<div class="lab"><h2>Весна</h2><div class="k"><em>Дом Мотыльков</em> · Круг III · 14–9</div>
<div class="ln">Бьёт в голову почти в половине разменов. После пропущенного — туда же.</div>
<div class="zr">'''+''.join(f'<div><b>{round(v*100)}</b>{z[:3].upper()}</div>' for z,v in zip(ZN,ST))+'''</div>
<div class="act">ВЫЗВАТЬ<span>ЗАКРЫТЬ</span></div></div>
<div class="me"><b>Оверсайз-худи</b>0–0 · 180</div><div class="say">сказать</div><div class="dots"><i></i><i></i><i></i></div>
</body></html>'''
# 1B — ГЛАВА: editorial — the night as a printed chapter
M['b']=HEAD+'''
.ch{position:absolute;left:52px;top:40px;color:#efe8dc}.ch b{font:italic 500 44px/1 "Cormorant Garamond"}.ch span{display:block;font:italic 400 19px "Cormorant Garamond";color:rgba(239,232,220,.7);margin-top:2px}
.fol{position:absolute;right:46px;top:44px;font:400 10px Inter;letter-spacing:.3em;color:rgba(239,232,220,.5);text-align:right}.fol b{display:block;font:300 28px "Inter Display";letter-spacing:0;color:#efe8dc;font-variant-numeric:tabular-nums}
.rule{position:absolute;left:52px;right:46px;bottom:86px;height:1px;background:rgba(239,232,220,.16)}
.foot{position:absolute;left:52px;right:46px;bottom:48px;display:flex;justify-content:space-between;align-items:baseline;font:400 10px Inter;letter-spacing:.32em;color:rgba(239,232,220,.55)}
.foot .a span{margin-right:34px}.foot .a span.on{color:#f1d39a}.foot .s{font:italic 400 17px "Cormorant Garamond";letter-spacing:.02em;color:rgba(239,232,220,.4)}
.ed{position:absolute;right:46px;top:150px;width:360px;color:#efe8dc;padding:30px 0 0;border-top:1px solid rgba(239,232,220,.35)}
.ed .no{display:flex;justify-content:space-between;font:400 10px Inter;letter-spacing:.32em;color:rgba(239,232,220,.5)}
.ed h2{font:italic 500 72px/0.9 "Cormorant Garamond";margin:18px 0 8px;letter-spacing:-.01em}
.ed .m{font:400 10px Inter;letter-spacing:.3em;color:#c7b4ee}
.ed .two{display:grid;grid-template-columns:1fr 1fr;gap:22px;margin-top:22px}.ed .two div{font:300 12.5px/1.6 Inter;color:rgba(239,232,220,.78)}
.ed .two div b{display:block;font:300 34px/1 "Inter Display";color:#efe8dc;margin-bottom:6px;font-variant-numeric:tabular-nums}
.ed q{display:block;font:italic 400 21px/1.35 "Cormorant Garamond";color:#efe8dc;margin-top:22px;padding-left:16px;border-left:1px solid #f1d39a;quotes:none}
.ed .sp{margin-top:20px;font:400 11px "IBM Plex Mono";letter-spacing:.06em;color:rgba(239,232,220,.6)}.ed .sp b{color:#efe8dc;font-weight:500}
.ed .act{margin-top:22px;font:500 10px Inter;letter-spacing:.36em;color:#f1d39a}.ed .act span{color:rgba(239,232,220,.4);margin-left:26px}
.shade{position:absolute;right:0;top:0;bottom:0;width:520px;background:linear-gradient(90deg,transparent,rgba(5,6,9,.82) 45%)}
</style></head><body><div class="sc"></div><div class="shade"></div>
<div class="ch"><b>I.</b><span>Площадь Хроники</span></div>
<div class="fol" style="right:470px"><b>23:41</b>47 НА ПЛОЩАДИ</div>
<div class="ed"><div class="no"><span>ДОСЬЕ · 0112</span><span>КРУГ III</span></div><h2>Весна</h2><div class="m">ДОМ МОТЫЛЬКОВ</div>
<div class="two"><div><b>14–9</b>побед и поражений за месяц</div><div><b>46%</b>ударов приходится в голову</div></div>
<q>После пропущенного удара бьёт туда же, куда била.</q>
<div class="sp">'''+'  '.join(f'{z[:2].upper()} <b>{round(v*100)}</b>' for z,v in zip(ZN,ST))+'''</div>
<div class="act">ВЫЗВАТЬ<span>ЗАКРЫТЬ</span></div></div>
<div class="rule"></div><div class="foot"><div class="a"><span class="on">БЕГ</span><span>ТОЛКНУТЬ</span><span>КИВНУТЬ</span></div><div class="s">Сказать что-нибудь…</div><div>ОВЕРСАЙЗ-ХУДИ · 0–0 · 180</div></div>
</body></html>'''
# 1C — СВЕТ: the interface is made of the same light as the night
M['c']=HEAD+'''
.gl{color:#ffe9cc;text-shadow:0 0 14px rgba(255,190,120,.55),0 0 2px rgba(255,220,180,.6)}
.loc{position:absolute;left:50px;top:42px;font:300 11px Inter;letter-spacing:.42em}.loc span{opacity:.5;margin-left:14px;letter-spacing:.2em}
.hz{position:absolute;left:0;right:0;bottom:58px;height:1px;background:linear-gradient(90deg,transparent,rgba(255,200,140,.55) 25%,rgba(255,220,170,.8) 50%,rgba(255,200,140,.55) 75%,transparent);box-shadow:0 0 18px rgba(255,180,110,.6)}
.acts{position:absolute;left:0;right:0;bottom:72px;display:flex;justify-content:center;gap:64px;font:400 10px Inter;letter-spacing:.42em}
.acts span{opacity:.55}.acts span.on{opacity:1}
.say{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);font:300 11px Inter;letter-spacing:.3em;opacity:.35}
.me{position:absolute;right:50px;top:40px;text-align:right;font:300 11px Inter;letter-spacing:.2em}.me b{display:block;font:200 22px "Inter Display";letter-spacing:.02em;margin-bottom:4px}.me span{opacity:.55}
.col{position:absolute;right:50px;top:150px;width:300px;text-align:right}
.col h2{font:200 58px/1 "Inter Display";letter-spacing:-.02em}
.col .k{font:400 10px Inter;letter-spacing:.34em;opacity:.6;margin:12px 0 26px}
.col .n{display:flex;justify-content:flex-end;gap:28px;margin-bottom:24px}.col .n b{display:block;font:100 44px/1 "Inter Display";font-variant-numeric:tabular-nums}.col .n span{font:400 9.5px Inter;letter-spacing:.3em;opacity:.55}
.col .bars{display:flex;flex-direction:column;gap:9px;align-items:flex-end}
.col .bars div{display:flex;gap:12px;align-items:center;font:300 9.5px Inter;letter-spacing:.3em}.col .bars i{display:block;height:1px;background:#ffd9a8;box-shadow:0 0 8px rgba(255,190,120,.9)}
.col p{font:300 13px/1.6 Inter;margin-top:26px;opacity:.85}
.col .act{margin-top:24px;font:500 10px Inter;letter-spacing:.42em}
.vg{position:absolute;inset:0;background:radial-gradient(ellipse at 30% 60%,transparent 40%,rgba(0,0,0,.55)),linear-gradient(90deg,transparent 55%,rgba(4,5,8,.7))}
</style></head><body><div class="sc"></div><div class="vg"></div>
<div class="loc gl">ПЛОЩАДЬ ХРОНИКИ<span>23:41</span></div>
<div class="me gl" style="right:auto;left:50px;top:auto;bottom:96px;text-align:left"><b>Оверсайз-худи</b><span>0–0 · 180</span></div>
<div class="col gl"><h2>Весна</h2><div class="k">ДОМ МОТЫЛЬКОВ · КРУГ III</div>
<div class="n"><div><b>14</b><span>ПОБЕДЫ</span></div><div><b>9</b><span>ПОРАЖ.</span></div></div>
<div class="bars">'''+''.join(f'<div>{z.upper()}<i style="width:{v*300:.0f}px"></i></div>' for z,v in zip(ZN,ST))+'''</div>
<p>Бьёт в голову почти в половине разменов.<br>После пропущенного — туда же.</p><div class="act">ВЫЗВАТЬ</div></div>
<div class="hz"></div><div class="acts gl"><span class="on">БЕГ</span><span>ТОЛКНУТЬ</span><span>КИВНУТЬ</span><span>ДОСЬЕ</span></div><div class="say gl">сказать</div>
</body></html>'''
for k,v in M.items():open(f'm1{k}.html','w').write(v)
print('ok')
