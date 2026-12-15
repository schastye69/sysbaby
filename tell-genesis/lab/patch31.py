# patch31: второй герой «Лохматый плащ» из второго листа поз (lab/hero2/sheet.png, атлас — lab/hero2/atlas2.py).
import sys,json,base64
P='/home/user/sysbaby/tell-genesis/index.html'
H='/home/user/sysbaby/tell-genesis/lab/hero2/'
s=open(P).read()
if 'patch31' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)
J=json.load(open(H+'atlas.json'))
B64=base64.b64encode(open(H+'atlas.webp','rb').read()).decode()
R("/*TUNE-END*/","""/* patch31: второй герой */
heroAdd('shaggy',{W:%d,H:%d,f:%s,src:'data:image/webp;base64,%s'});
/*TUNE-END*/""" % (J['W'],J['H'],json.dumps(J['f'],ensure_ascii=False,separators=(',',':')),B64))
R(" hood:{t:'Оверсайз-худи',"," shaggy:{t:'Лохматый плащ',spr:'shaggy',street:1,skin:'#d8b294',hair:'slick',hc:'#120f0d',hth:.1,top:'hoodie',topc:'#141416',coat:'#141416',under:'#1a1a1c',pants:'#121215',matteSole:1,shoe:'#2a2826',sole:'#1c1b1a',acc:'#3a3836',umb:null,cl:-2},\n hood:{t:'Оверсайз-худи',")
R(".looks{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}",".looks{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px}")
open(P,'w').write(s);print('patched',len(s))
