# patch10: the approved menu everywhere — plaza HUD, name tags, toasts, bubbles, every panel (intro, dossier, terms,
# duel result, recovery) in the «Тишина / Прожектор» language: no cards, thin type, hairlines, actions as spaced words.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if '/* approved menu everywhere */' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)
R('<div class="hud" id="loc"><b>Площадь Хроники</b><span><i></i>47 онлайн · 23:41 · после дождя</span></div>',
  '<div class="hud" id="loc"><b>ХРОНИКА</b><span><i></i>площадь · 23:41 · 47</span></div>')
R('placeholder="Сказать…"','placeholder="сказать"')
R('<div class="hud" id="bar">','<div id="pdim"></div><div class="hud" id="bar">')
CSS=r"""<style>/* approved menu everywhere */
:root{--ink:#f2ece2;--dim:rgba(242,236,226,.5);--hair:rgba(242,236,226,.16);--amb:#f1d39a}
/* plaza HUD: no cards */
.hud{background:none!important;border:0!important;border-radius:0!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important;text-shadow:0 1px 10px rgba(0,0,0,.75)}
#loc{left:calc(env(safe-area-inset-left) + 30px);top:calc(env(safe-area-inset-top) + 26px);padding:0}
#loc b{font:500 10px/1 Inter,sans-serif!important;letter-spacing:.5em;color:var(--ink)}
#loc span{display:block;margin-top:10px;font:300 10px Inter,sans-serif;letter-spacing:.2em;color:var(--dim)}
#loc i{width:4px;height:4px;margin:0 9px 1px 0;background:#8fd19c;box-shadow:0 0 6px #8fd19c}
#me{right:calc(env(safe-area-inset-right) + 30px);top:calc(env(safe-area-inset-top) + 22px);padding:0;text-align:right;color:var(--ink)}
#me b{font:200 20px/1 Inter,sans-serif!important;letter-spacing:.005em;margin-bottom:8px}
#me span{display:block!important;font:300 10px Inter,sans-serif;letter-spacing:.2em;color:var(--dim)}
#injc{right:calc(env(safe-area-inset-right) + 30px);top:calc(env(safe-area-inset-top) + 82px);padding:0;font:300 10.5px Inter,sans-serif;letter-spacing:.16em}
#bar{bottom:calc(env(safe-area-inset-bottom) + 22px);width:min(600px,calc(100% - 40px));padding:0;gap:0;flex-wrap:wrap;justify-content:center}
#bar .b{flex:0 1 22%;background:none;border:0;border-top:1px solid var(--hair);border-radius:0;padding:15px 0 0;min-height:0;font:500 10px Inter,sans-serif;letter-spacing:.38em;text-transform:uppercase;color:rgba(242,236,226,.58)}
#bar .b:hover{background:none;color:var(--ink)}#bar .b.on{color:var(--amb);border-top-color:var(--amb)}#bar .b:disabled{color:rgba(242,236,226,.22);border-top-color:rgba(242,236,226,.07)}
#bar form{flex:1 0 100%;order:-1;justify-content:center;margin-bottom:18px}
#bar input{flex:none;width:min(260px,64vw);background:none;border:0;border-bottom:1px solid rgba(242,236,226,.2);border-radius:0;text-align:center;font:300 13px Inter,sans-serif;letter-spacing:.14em;color:var(--ink);min-height:34px;padding:4px 0}
#bar input::placeholder{color:rgba(242,236,226,.36);letter-spacing:.3em}#bar input:focus{outline:0;border-bottom-color:var(--amb)}
.toast{background:none!important;border:0!important;font:300 12px/1.5 Inter,sans-serif;letter-spacing:.12em;color:rgba(242,236,226,.85);text-shadow:0 1px 10px rgba(0,0,0,.9)}
:is(body:has(.panel.on:not(#intro)),body:has(#spot.on)) :is(.toast,.bub){visibility:hidden}
.bub{background:rgba(5,6,9,.34);border:0;border-radius:1px;font:300 12.5px/1.45 Inter,sans-serif;color:var(--ink);padding:6px 11px}
#joy{border-color:var(--hair);background:none}#joy i{background:rgba(242,236,226,.18)}
#title b{font:100 clamp(42px,8vw,104px)/1 Inter,sans-serif!important;letter-spacing:.42em;margin-right:-.42em}
#title small{font:400 10px Inter,sans-serif;letter-spacing:.5em;color:var(--dim)}
/* panels become the same overlay as the spotlight */
.panel{background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;color:var(--ink);text-shadow:0 1px 12px rgba(0,0,0,.6)}
#pdim{position:fixed;inset:0;z-index:7;pointer-events:none;opacity:0;transition:opacity .35s ease;background:rgba(3,4,7,.58);backdrop-filter:blur(4px) saturate(.6);-webkit-backdrop-filter:blur(4px) saturate(.6)}
body:has(.panel.on:not(#intro)) #pdim{opacity:1}.lite #pdim{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(3,4,7,.7)}
#dos,#duel,#inj{left:auto;right:max(40px,7vw);top:50%;bottom:auto;transform:translateY(-50%);width:min(380px,calc(100% - 48px));max-height:calc(100% - 120px);overflow:auto;padding:0 4px 0 0;scrollbar-width:none}
#terms{width:min(420px,calc(100% - 48px));padding:0}
#dos h3,#duel h3,#terms h3,#inj h3{font:100 54px/1 Inter,sans-serif!important;letter-spacing:-.02em;margin:0 0 4px!important}
#duel h3{font-size:46px!important}#inj h3{font-size:40px!important;line-height:1.05!important;margin-bottom:12px!important}
.sub,.hs{font:400 10px Inter,sans-serif;letter-spacing:.28em;text-transform:uppercase;color:var(--dim)}
.hs i{width:5px;height:5px}
.lab{border-top:0!important;margin:28px 0 12px!important;padding:0!important;font:500 9.5px Inter,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:rgba(242,236,226,.42)}
.zr{grid-template-columns:62px 1fr 1fr;gap:14px;font:400 9.5px Inter,sans-serif;letter-spacing:.24em;text-transform:uppercase;color:var(--dim);margin:9px 0}
.zb{height:1px;background:rgba(242,236,226,.12);position:relative}.zb i{display:block;height:1px;box-shadow:0 0 6px currentColor}
.tl li{border-left:1px solid rgba(241,211,154,.55)!important;font:300 13.5px/1.6 Inter,sans-serif;padding:2px 0 2px 14px;margin:10px 0}
.tl li.n{border-left-color:rgba(242,236,226,.18)!important;color:rgba(242,236,226,.62)}
.note{font:300 12px/1.6 Inter,sans-serif;color:var(--dim);margin-top:14px}
.btns{gap:0!important;margin-top:30px!important;flex-wrap:nowrap!important}
.btns button,.go,.panel .b{flex:1;background:none!important;border:0!important;border-top:1px solid var(--hair)!important;border-radius:0!important;padding:16px 10px 4px!important;min-height:0!important;font:500 10px Inter,sans-serif!important;letter-spacing:.36em!important;text-transform:uppercase;color:rgba(242,236,226,.58)!important;cursor:pointer}
.btns button:hover,.panel .b:hover{color:var(--ink)!important}
.go,.btns .go{color:var(--amb)!important;border-top-color:var(--amb)!important}
.go:disabled{color:rgba(242,236,226,.3)!important;border-top-color:rgba(242,236,226,.1)!important;opacity:1!important}
.opt{background:none!important;border:0!important;border-top:1px solid rgba(242,236,226,.12)!important;border-radius:0!important;padding:15px 0!important;margin:0!important;font:300 15px Inter,sans-serif!important;color:rgba(242,236,226,.75)}
.opt.sel{color:var(--amb);border-top-color:var(--amb)!important}.opt small{font:300 12px/1.5 Inter,sans-serif;color:var(--dim);margin-top:4px}
.tmr{font:100 64px/1 Inter,sans-serif!important;margin:18px 0 12px!important;letter-spacing:-.02em}
.ib{height:1px!important;background:rgba(242,236,226,.14)!important}.ib i{background:var(--ink)!important;box-shadow:0 0 8px rgba(255,240,220,.5)}
.itm{border:0!important;border-top:1px solid rgba(242,236,226,.1)!important;border-radius:0!important;padding:14px 0!important;margin:0!important}
.itm h4{font:300 15px Inter,sans-serif!important}.itm p{font:300 12px/1.5 Inter,sans-serif!important;color:var(--dim)}
.itm .go{flex:none;padding:6px 0 0!important;border-top:0!important;text-align:right}
.itm svg{stroke:rgba(242,236,226,.7)!important;width:22px;height:22px}
.wal{border-top:0!important;font:300 11px Inter,sans-serif;letter-spacing:.12em;color:var(--dim)}.wal b{color:var(--amb);font-weight:400}
.wal .b{flex:none!important;border-top:0!important;padding:0!important;letter-spacing:.2em!important}
/* intro: first screen in the same language */
#intro.panel{padding:56px 48px!important;width:min(820px,calc(100% - 16px));background:radial-gradient(ellipse at center,rgba(3,4,7,.62),rgba(3,4,7,.35) 55%,transparent 72%)!important}
.lk canvas{background:none!important;-webkit-mask-image:radial-gradient(closest-side,#000 62%,transparent);mask-image:radial-gradient(closest-side,#000 62%,transparent)}
#intro h2{font:100 64px/1 Inter,sans-serif!important;letter-spacing:.42em;margin-right:-.42em}
#intro p{font:300 13px/1.6 Inter,sans-serif;color:var(--dim);margin:16px 0 26px!important;letter-spacing:.02em}
.lk{background:none!important;border:0!important;border-top:1px solid rgba(242,236,226,.12)!important;border-radius:0!important;padding:8px 0 12px!important;cursor:pointer}
.lk b{font:300 12px Inter,sans-serif!important;letter-spacing:.06em;color:rgba(242,236,226,.7)}
.lk.sel{border-top-color:var(--amb)!important}.lk.sel b{color:var(--amb)}
#intro .row{justify-content:center;gap:28px;margin-top:26px!important}
#intro input{background:none!important;border:0!important;border-bottom:1px solid rgba(242,236,226,.22)!important;border-radius:0!important;font:300 14px Inter,sans-serif!important;letter-spacing:.14em;width:220px!important}
#intro input::placeholder{color:rgba(242,236,226,.38);letter-spacing:.3em}#intro input:focus{outline:0;border-bottom-color:var(--amb)!important}
#intro .go{flex:none;padding:14px 26px 2px!important}
@media (max-width:760px){
 #dos,#duel,#inj{left:24px;right:24px;top:auto;bottom:calc(env(safe-area-inset-bottom) + 24px);transform:none;width:auto;max-height:72%}
 #dos h3,#duel h3,#terms h3,#inj h3{font-size:42px!important}
 #loc{left:20px}#loc span{display:none}#me{right:20px}#me b{font-size:16px}#me span{font-size:9px;letter-spacing:.14em}#bar .b{flex:1 1 22%;letter-spacing:.22em}.toast{max-width:calc(100% - 48px)!important}#intro h2{font-size:44px}}
</style>
</head>"""
R("</head>",CSS)
# name tags: no boxes — a small diamond in the house colour and thin type
R("ctx.setTransform(RS,0,0,RS,0,0);ctx.font='500 12px Inter,sans-serif';ctx.textAlign='center';","ctx.setTransform(RS,0,0,RS,0,0);ctx.font='300 11.5px Inter,sans-serif';ctx.textAlign='center';")
R("ctx.globalAlpha=.85;ctx.fillStyle='rgba(8,9,12,.55)';ctx.fillRect(X-w/2-14,Y-13,w+24,18);ctx.fillStyle=hc;ctx.fillRect(X-w/2-8.5,Y-6.5,5,5);\n  ctx.fillStyle=e.isMe?'#f0e6d2':'#e4e1da';ctx.fillText(e.name,X+5,Y);ctx.globalAlpha=1;",
  "ctx.globalAlpha=.9;ctx.shadowColor='rgba(0,0,0,.9)';ctx.shadowBlur=8;ctx.fillStyle=hc;ctx.save();ctx.translate(X-w/2-4,Y-4);ctx.rotate(Math.PI/4);ctx.fillRect(-2,-2,4,4);ctx.restore();\n  ctx.fillStyle=e.isMe?'#f2ece2':'rgba(242,236,226,.86)';ctx.fillText(e.name,X+5,Y);ctx.shadowBlur=0;ctx.globalAlpha=1;")
open(P,'w').write(s);print('patched',len(s))
