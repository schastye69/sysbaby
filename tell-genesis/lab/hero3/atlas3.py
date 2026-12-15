# Атлас героя «Плащ с капюшоном» v2: лист hero3/sheet.png (циклы шага) + шаг к камере из hero/sheet.png.
# Кадры цикла кладутся в ячейки одного размера: корпус по центру, стопы по нижнему краю — между ними можно плавно смешивать.
# Порядок кадров цикла найден по сходству поз (order.py: кратчайший замкнутый обход, ноги весят больше).
from PIL import Image
import numpy as np,json,io,os
from scipy import ndimage
D=os.path.dirname(os.path.abspath(__file__))
def load(d):
  A=np.array(Image.open(f'{D}/../{d}/sheet.png').convert('RGBA'));lab=np.load(f'{D}/../{d}/lab.npz')['lab'];B=json.load(open(f'{D}/../{d}/boxes.json'))
  return A,lab,B
S={'h3':load('hero3'),'h1':load('hero')}
h1sel=json.load(open(f'{D}/../hero/sel.json'))['box']
def crop(src,i):
  A,lab,B=S[src]
  if src=='h1':x0,y0,x1,y1,l=h1sel[str(i)]
  else:x0,y0,x1,y1,_,l=B[i]
  cr=A[y0:y1,x0:x1].astype(np.float32).copy();m=ndimage.binary_dilation(lab[y0:y1,x0:x1]==l,iterations=2);cr[...,3]*=m
  ys,xs=np.where(cr[...,3]>8);cr=cr[ys.min():ys.max()+1,xs.min():xs.max()+1];a=cr[...,3]
  solid=a>200;idx=ndimage.distance_transform_edt(~solid,return_distances=False,return_indices=True)
  cr[...,:3]=np.where(solid[...,None],cr[...,:3],cr[...,:3][idx[0],idx[1]])
  return cr
def torso(cr):
  a=cr[...,3];h=a.shape[0];t=a[int(h*.25):int(h*.45)];return float((t.sum(0)*np.arange(t.shape[1])).sum()/t.sum())
def feet(cr):
  a=cr[...,3];h=a.shape[0];cols=a[int(h*.86):].sum(0);return float((cols*np.arange(len(cols))).sum()/max(cols.sum(),1))
# один кадр: имя -> (лист, номер, взгляд, высота роста в пикселях этого ряда, опора)
ONE={'idleF':('h3',0,'F',330,'feet'),'idleS':('h3',2,'R',330,'feet'),'idleB':('h3',3,'B',330,'feet'),
 'guard':('h3',5,'R',330,'feet'),'guard2':('h3',6,'R',330,'feet'),
 's0':('h3',59,'R',152,'feet'),'s1':('h3',7,'R',330,'feet'),'s2':('h3',60,'R',152,'feet'),'s3':('h3',61,'R',152,'feet'),
 'block':('h3',63,'R',152,'feet'),'load':('h3',66,'R',152,'feet'),'hit':('h3',62,'R',152,'feet'),
 'fall':('h3',67,'R',152,'mid'),'down':('h3',68,'R',152,'mid'),'sit':('h3',75,'R',152,'mid'),'win':('h3',64,'F',152,'mid')}
# циклы: имя набора -> (лист, кадры по порядку, взгляд, рост)
CYC={'r':('h3',[14,13,16,12,15,8,10,11,9,17],'R',152),
 'rr':('h3',[18,20,21,19,22],'R',152),
 'wB':('h3',[37,38,57,55,56,54,41,40,39,58,35,36],'B',131),
 'wF':('h1',['7','8','9a','9b','10'],'F',220)}
items=[]
for n,(src,i,fc,H,piv) in ONE.items():
  cr=crop(src,i);px=feet(cr) if piv=='feet' else cr.shape[1]/2;items.append((n,cr,px,H,fc))
for k,(src,ids,fc,H) in CYC.items():
  cs=[crop(src,i) for i in ids];ps=[torso(c) for c in cs]
  half=int(np.ceil(max(max(p,c.shape[1]-p) for c,p in zip(cs,ps))))+2;ch=max(c.shape[0] for c in cs)
  for j,(c,p) in enumerate(zip(cs,ps)):
    cell=np.zeros((ch,2*half,4),np.float32);cell[...,:3]=c[...,:3].mean((0,1))*0+20
    ox=int(round(half-p));oy=ch-c.shape[0];cell[oy:oy+c.shape[0],ox:ox+c.shape[1]]=c
    items.append((f'{k}{j}',cell,float(half),H,fc))
P=4;W=1024;items.sort(key=lambda t:-t[1].shape[0]);x=y=sh=0;place={}
for n,cr,px,H,fc in items:
  h,w=cr.shape[:2]
  if x+w+P>W:x=0;y+=sh+P;sh=0
  place[n]=(x,y,w,h);x+=w+P;sh=max(sh,h)
TH=y+sh;TH2=(TH+3)//4*4;   # WebGL2: текстура не обязана быть степенью двойки
at=np.zeros((TH2,W,4),np.uint8);at[...,:3]=20;meta={}
for n,cr,px,H,fc in items:
  x,y,w,h=place[n];at[y:y+h,x:x+w]=cr.astype(np.uint8);meta[n]=[x,y,w,h,round(px,1),H,fc]
# краевая заливка: цвет прозрачных пикселей = цвет ближайшего непрозрачного,
# чтобы ни билинейная выборка, ни смешивание двух кадров не тянули фон листа
from scipy import ndimage
solid=at[...,3]>=128;_,(iy,ix)=ndimage.distance_transform_edt(~solid,return_indices=True)
at[...,:3]=at[iy,ix,:3]
b=io.BytesIO();Image.fromarray(at).save(b,'WEBP',quality=90,method=6);open(f'{D}/atlas.webp','wb').write(b.getvalue())
json.dump({'W':W,'H':TH2,'f':meta,'cyc':{k:len(v[1]) for k,v in CYC.items()}},open(f'{D}/atlas.json','w'))
print('atlas',W,TH,TH2,len(b.getvalue()),len(meta))
bg=Image.new('RGB',(W,TH2),(150,150,160));a2=Image.open(io.BytesIO(b.getvalue()));bg.paste(a2,(0,0),a2);bg.resize((768,768*TH2//W)).save('/tmp/claude-0/s/666053664459/scratchpad/hero3/atlas_prev.png')
