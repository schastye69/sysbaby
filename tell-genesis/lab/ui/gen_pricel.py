import json,math
g=json.load(open('geo.json'));op=g['op'];me=g['me'];hx,hy=g['hand']
cx,cy,zh,w,H=op[0]
mt=me[1][1]-me[1][2]/2;mb=me[2][1]+me[2][2]/2;mx=me[1][0];
HEAD='''<!DOCTYPE html><html><head><meta charset="utf-8"><link rel="stylesheet" href="f.css"><style>*{margin:0;padding:0;box-sizing:border-box}html,body{width:1366px;height:860px;overflow:hidden;background:#000}
.sc{position:absolute;inset:0;background:url(fload.png) 0 0/1366px 860px}svg{position:absolute;inset:0;width:1366px;height:860px;overflow:visible}
text{font-family:Inter}.cap{font:500 10.5px Inter;letter-spacing:.24em}.sm{font:400 10px Inter;letter-spacing:.1em}.mono{font:500 10.5px "IBM Plex Mono";letter-spacing:.08em}
.top{position:absolute;top:calc(6.5vh + 16px);left:50%;transform:translateX(-50%);width:760px;display:grid;grid-template-columns:1fr auto 1fr;gap:20px;align-items:end;color:#ece7de}
.top b{font:500 22px "Cormorant Garamond";display:block;margin-bottom:8px}.top .r{text-align:right}.hp{height:2px;background:rgba(255,255,255,.15)}.hp i{display:block;height:100%;background:#efe3cc}.top .r .hp i{margin-left:auto}
.top .c{font:500 11px Inter;letter-spacing:.3em;color:rgba(236,231,222,.6);text-align:center;padding-bottom:2px}
.hint{position:absolute;bottom:calc(6.5vh + 22px);left:50%;transform:translateX(-50%);font:500 11px Inter;letter-spacing:.26em;color:rgba(236,231,222,.75);text-transform:uppercase;white-space:nowrap}
</style></head><body><div class="sc"></div>
<div class="top"><div><b>Оверсайз-худи</b><div class="hp"><i style="width:100%"></i></div></div><div class="c">РАЗМЕН 1 / 7</div><div class="r"><b>Весна</b><div class="hp"><i style="width:100%"></i></div></div></div>
'''
def guard(col='rgba(159,230,218,.85)'):
    x=mx-w*1.7
    return f'''<path d="M{x+6} {mt} H{x} V{mb} H{x+6}" fill="none" stroke="{col}" stroke-width="1"/>
<text x="{x-10}" y="{mt+4}" text-anchor="end" class="cap" fill="{col}">ЗАЩИТА</text>
<text x="{x-10}" y="{mt+18}" text-anchor="end" class="sm" fill="rgba(159,230,218,.55)">грудь + живот · скрыта</text>'''
R={}
# R1 — Дыхание: bezel ring that fills while you hold
r=44;ticks=''.join(f'<line x1="{cx+(r+6)*math.cos(a):.1f}" y1="{cy+(r+6)*math.sin(a):.1f}" x2="{cx+(r+(11 if i%5==0 else 8))*math.cos(a):.1f}" y2="{cy+(r+(11 if i%5==0 else 8))*math.sin(a):.1f}" stroke="rgba(255,240,225,{.75 if i%5==0 else .3})" stroke-width="1"/>' for i in range(60) for a in [-math.pi/2+i*math.pi/30])
L=2*math.pi*(r+16)
R[1]=HEAD+f'''<svg><defs><linearGradient id="ch" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd7a8"/><stop offset="1" stop-color="#ff6a52"/></linearGradient>
<filter id="gl"><feGaussianBlur stdDeviation="3"/></filter></defs>
<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="rgba(255,240,225,.55)" stroke-width="1"/>{ticks}
<circle cx="{cx}" cy="{cy}" r="{r+16}" fill="none" stroke="url(#ch)" stroke-width="2" stroke-dasharray="{L*.68:.1f} {L}" transform="rotate(-90 {cx} {cy})" stroke-linecap="round" filter="url(#gl)" opacity=".7"/>
<circle cx="{cx}" cy="{cy}" r="{r+16}" fill="none" stroke="url(#ch)" stroke-width="1.5" stroke-dasharray="{L*.68:.1f} {L}" transform="rotate(-90 {cx} {cy})" stroke-linecap="round"/>
<circle cx="{cx}" cy="{cy}" r="2" fill="#fff"/>
<line x1="{cx+r+26}" y1="{cy}" x2="{cx+r+70}" y2="{cy}" stroke="rgba(255,240,225,.5)"/>
<text x="{cx+r+78}" y="{cy-2}" class="cap" fill="#fff3e6">ГОЛОВА</text>
<text x="{cx+r+78}" y="{cy+13}" class="sm" fill="rgba(236,231,222,.6)">закрывает 22% · −5</text>
{guard()}</svg><div class="hint">Отпусти — удар · веди — финт</div></body></html>'''
# R2 — Фокус: camera autofocus, the rest of the frame softens
fb=58
R[2]=HEAD.replace('.sc{','.sc2{position:absolute;inset:0;background:url(fload.png) 0 0/1366px 860px;filter:blur(2.2px) brightness(.62);}.sc{-webkit-mask:radial-gradient(circle at '+f'{cx}px {cy}px'+',#000 0,#000 120px,transparent 300px);mask:radial-gradient(circle at '+f'{cx}px {cy}px'+',#000 0,#000 120px,transparent 300px);').replace('<div class="sc"></div>','<div class="sc2"></div><div class="sc"></div>')+f'''<svg>
<line x1="0" y1="{cy}" x2="1366" y2="{cy}" stroke="rgba(255,255,255,.07)"/><line x1="{cx}" y1="0" x2="{cx}" y2="860" stroke="rgba(255,255,255,.07)"/>
<g fill="none" stroke="#f6e3c4" stroke-width="1.3">'''+''.join(f'<path d="M{cx+sx*fb/2} {cy+sy*(fb/2-12)} V{cy+sy*fb/2} H{cx+sx*(fb/2-12)}"/>' for sx in (-1,1) for sy in (-1,1))+f'''</g>
<line x1="{cx-5}" y1="{cy}" x2="{cx+5}" y2="{cy}" stroke="#f6e3c4"/><line x1="{cx}" y1="{cy-5}" x2="{cx}" y2="{cy+5}" stroke="#f6e3c4"/>
<text x="{cx-fb/2}" y="{cy+fb/2+18}" class="mono" fill="#f6e3c4">ГОЛОВА  ·  22%  ·  −5</text>
<text x="{cx-fb/2}" y="{cy-fb/2-9}" class="mono" fill="rgba(246,227,196,.5)">AF · ЗАМАХ</text>
{guard('rgba(159,230,218,.7)')}</svg><div class="hint">Отпусти — удар · веди — финт</div></body></html>'''
# R3 — Траектория: the arc of the blow + what the opponent believes
c2=op[1];tx,ty=cx,cy
mxp,myp=(hx+tx)/2,min(hy,ty)-70
R[3]=HEAD+f'''<svg><defs><marker id="ar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 1 L9 5 L0 9" fill="none" stroke="#ff8a70" stroke-width="1.4"/></marker></defs>
<path d="M{hx} {hy} Q{mxp} {myp} {tx-14} {ty}" fill="none" stroke="#ff8a70" stroke-width="1.4" stroke-dasharray="1 6" stroke-linecap="round" marker-end="url(#ar)"/>
<circle cx="{hx}" cy="{hy}" r="3" fill="none" stroke="#ff8a70"/>
<g fill="none" stroke="#ff8a70" stroke-width="1.6">'''+''.join(f'<path d="M{tx+sx*58} {ty+sy*(44-14)} V{ty+sy*44} H{tx+sx*(58-14)}"/>' for sx in (-1,1) for sy in (-1,1))+f'''</g>
<circle cx="{tx}" cy="{ty}" r="3" fill="#ff8a70"/><circle cx="{tx}" cy="{ty}" r="10" fill="none" stroke="rgba(255,138,112,.4)"/>
<text x="{tx+70}" y="{ty-2}" class="cap" fill="#ffd0c4">ГОЛОВА</text><text x="{tx+70}" y="{ty+13}" class="sm" fill="rgba(236,231,222,.6)">настоящий удар</text>
<rect x="{c2[0]-1.15*c2[3]}" y="{c2[1]-c2[2]*.5}" width="{2.3*c2[3]}" height="{c2[2]*1.0}" fill="none" stroke="rgba(255,255,255,.55)" stroke-dasharray="3 4"/>
<text x="{c2[0]+1.15*c2[3]+12}" y="{c2[1]+4}" class="cap" fill="rgba(255,255,255,.7)">ВИДИТ СОПЕРНИК</text>
<text x="{c2[0]+1.15*c2[3]+12}" y="{c2[1]+18}" class="sm" fill="rgba(236,231,222,.5)">замах в грудь · финт</text>
{guard()}</svg><div class="hint">Отпусти — удар · веди — финт</div></body></html>'''
for k,v in R.items():open(f'ret{k}.html','w').write(v)
print('ok',cx,cy,hx,hy)
