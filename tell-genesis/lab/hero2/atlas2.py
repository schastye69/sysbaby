# атлас второго героя: те же правила, что lab/hero/atlas.py
from PIL import Image
import numpy as np,json,io
from scipy import ndimage
im=Image.open('sheet.png').convert('RGBA');A=np.array(im)
lab=np.load('lab2.npy');B=json.load(open('boxes2.json'))
box={str(i):[b[0],b[1],b[2],b[3],b[5]] for i,b in enumerate(B)}
SEL={'idleF':('0','F'),'idleS':('2','L'),'idleB':('4','B'),
 'wF0':('6','F'),'wF1':('7','F'),'wF2':('8','F'),'wF3':('9','F'),'wF4':('10','F'),
 'wB0':('41','B'),'wB1':('42','B'),
 'r0':('44','R'),'r1':('45','R'),'r2':('46','R'),
 'guard':('13','R'),'guard2':('12','F'),'s0':('26','R'),'s1':('29','R'),'s2':('18','R'),'s3':('22','R'),
 'block':('20','R'),'load':('25','R'),'hit':('34','R'),'fall':('38','R'),'down':('37','R'),'sit':('47','R'),'win':('27','F')}
def rowH(i):
  i=int(i);return 298 if i<=5 else 220 if i<=10 else 250 if i<=20 else 230 if i<=29 else 200 if i<=40 else 158
crops=[]
for n,(src,fc) in SEL.items():
  x0,y0,x1,y1,l=box[src];cr=A[y0:y1,x0:x1].copy().astype(np.float32)
  m=ndimage.binary_dilation(lab[y0:y1,x0:x1]==l,iterations=2);cr[...,3]*=m
  ys,xs=np.where(cr[...,3]>8);cr=cr[ys.min():ys.max()+1,xs.min():xs.max()+1];a=cr[...,3]
  h=cr.shape[0]
  if n in('fall','down','sit','win'):px=cr.shape[1]/2
  else:cols=a[int(h*.86):].sum(0);px=float((cols*np.arange(len(cols))).sum()/max(cols.sum(),1))
  solid=a>200
  idx=ndimage.distance_transform_edt(~solid,return_distances=False,return_indices=True)
  cr[...,:3]=np.where(solid[...,None],cr[...,:3],cr[...,:3][idx[0],idx[1]])
  crops.append((n,fc,cr.astype(np.uint8),px,rowH(src)))
P=4;W=1024;crops.sort(key=lambda c:-c[2].shape[0]);x=y=sh=0;place={}
for n,fc,cr,px,H in crops:
  h,w=cr.shape[:2]
  if x+w+P>W:x=0;y+=sh+P;sh=0
  place[n]=(x,y,w,h);x+=w+P;sh=max(sh,h)
TH=y+sh;TH2=1<<int(np.ceil(np.log2(TH)));at=np.zeros((TH2,W,4),np.uint8);at[...,:3]=20;meta={}
for n,fc,cr,px,H in crops:
  x,y,w,h=place[n];at[y:y+h,x:x+w]=cr;meta[n]=[x,y,w,h,round(px,1),H,fc]
b=io.BytesIO();Image.fromarray(at).save(b,'WEBP',quality=88,method=6);open('atlas.webp','wb').write(b.getvalue())
json.dump({'W':W,'H':TH2,'f':meta},open('atlas.json','w'));json.dump({'sel':SEL},open('sel.json','w'))
print(TH,TH2,len(b.getvalue()))
bg=Image.new('RGB',(W,TH2),(140,140,150));a2=Image.open(io.BytesIO(b.getvalue()));bg.paste(a2,(0,0),a2);bg.resize((768,768*TH2//W)).save('atlas_prev.png')
