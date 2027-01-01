# собирает живой показ меню в один файл demo.html: python3 build.py crowd sign glass sheet
import re,sys,base64,os,time
R=os.path.dirname(os.path.abspath(__file__))+'/'; K=sys.argv[1:] or ['crowd','sign','flow','glass','sheet']; rd=lambda p:open(R+p,encoding='utf8').read(); b64=lambda p,m:f'data:{m};base64,'+base64.b64encode(open(R+p,'rb').read()).decode()
NAME={'glass':('Glass','Стекло'),'agar':('Agar','Посев'),'sheet':('Sheet','Простыня'),'film':('Film','Снимок'),'sign':('Sign','Вывеска'),'crowd':('Crowd','Толпа'),'flow':('Flow','Кровоток')}
h=rd('src/page.html'); main=rd('src/main.js')
for k in NAME:
    if k not in K: h=re.sub(r'<button data-k="%s"[^>]*>[^<]*</button>'%k,'',h); h=re.sub(r'<main id="%s".*?</main>\n?'%k,'',h,flags=re.S); main=re.sub(r"import \{ %s \}[^\n]*\n"%NAME[k][0],'',main); main=re.sub(r",? ?%s: \{ make: \w+, art: \[[^\]]*\] \}"%k,'',main)
if len(K)==1: h=re.sub(r'<nav id="pick".*?</nav>','<nav id="pick" hidden></nav>',h); main=main.replace("localStorage.getItem('menu') || first","first")
mods=''
def wrap(src,name): # каждый файл в своей области, наружу только export
    ex=['$','cl','mix','ss','rnd','GL','NOISE','FILM','load','Finger'] if name=='gl' else re.findall(r'^export class (\w+)',src,flags=re.M); imp=re.findall(r"^import \{([^}]*)\} from '\./([\w.]+)'",src,flags=re.M); body=re.sub(r'^import [^\n]*\n','',src,flags=re.M); body=re.sub(r'^export ','',body,flags=re.M); head=''.join(f'const {{{a}}}=M_{b.replace(".js","")};' for a,b in imp); return f'const M_{name}=(()=>{{{head}\n{body}\nreturn{{{",".join(ex)}}};}})();\n'
mods=wrap(rd('src/gl.js'),'gl')+''.join(wrap(rd(f'src/{k}.js'),k) for k in NAME if k in K)+wrap(main,'main')
art=sorted(set(re.findall(r"'([\w-]+)'",' '.join(re.findall(r'art: \[([^\]]*)\]',main))))); A='window.__ART={'+','.join(f'"{a}":"{b64("art/"+a+".webp","image/webp")}"' for a in art)+'};'
h=re.sub(r'url\(\.\./art/([\w-]+\.woff2)\)',lambda m:'url('+b64('art/'+m[1],'font/woff2')+')',h)
if 'film' not in K: h=re.sub(r'@font-face\{font-family:"Sofia[^}]*\}\n?','',h)
h=h.replace('<script type="module" src="main.js"></script>',lambda m:'' ) if 0 else h.replace('<script type="module" src="main.js"></script>','<script>'+A+'</script>\n<script type="module">\n'+mods+'</script>')
open(R+'demo.html','w',encoding='utf8').write(h); print('demo.html',round(os.path.getsize(R+'demo.html')/1e6,2),'МБ',K)
