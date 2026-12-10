HEAD='''<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><link rel="stylesheet" href="f.css"><style>
*{box-sizing:border-box;margin:0;padding:0}html,body{width:1366px;height:860px;overflow:hidden;background:#000;color:#ece7de;font-family:Inter,sans-serif}
.sc{position:absolute;inset:0;background:url(bg.jpg) center/cover}
svg.i{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
'''
ZN=['Голова','Грудь','Живот','Пояс','Ноги'];ST=[.46,.15,.1,.14,.15];GD=[.17,.21,.21,.21,.17]
LINES=['Бьёт в голову в 46% разменов.','После пропущенного удара бьёт туда же, куда бил.','Когда проигрывает, закрывает низ.']
I={'run':'<path d="M13 4.5a1.5 1.5 0 1 0 0-.01M9 20l3-6 3 2v5M6 12l3-3 4 1 3 3 3 1"/>',
'push':'<path d="M4 12h9M10 8l4 4-4 4M17 5v14"/>','nod':'<path d="M12 4a3 3 0 1 0 0 .01M8 21v-7l4-3 4 3v7"/>',
'chat':'<path d="M4 6h16v10H9l-5 4z"/>','map':'<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z M9 4v14M15 6v14"/>',
'bag':'<path d="M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0"/>','user':'<path d="M12 4a4 4 0 1 0 0 .01M4 21c1-4 4-6 8-6s7 2 8 6"/>',
'x':'<path d="M6 6l12 12M18 6 6 18"/>','dots':'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'}
def ic(k):return f'<svg class="i" viewBox="0 0 24 24">{I[k]}</svg>'
