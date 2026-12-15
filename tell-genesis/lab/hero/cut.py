from PIL import Image,ImageDraw,ImageFont
import numpy as np,json
from scipy import ndimage
im=Image.open('sheet.png').convert('RGBA');A=np.array(im)
B=json.load(open('boxes.json'))
lab=np.load('lab.npz')['lab']
def split(i):
  x0,y0,x1,y1,_,l=B[i];a=A[y0:y1,x0:x1,3].astype(float)*(lab[y0:y1,x0:x1]==l)
  col=a.sum(0);w=x1-x0;c=int(np.argmin(col[w//3:2*w//3]))+w//3
  return [x0,y0,x0+c,y1,l],[x0+c,y0,x1,y1,l]
box={}
for i,b in enumerate(B):box[str(i)]=[b[0],b[1],b[2],b[3],b[5]]
for i in (9,43):
  a,b=split(i);box[f'{i}a']=a;box[f'{i}b']=b
# chosen frames: name: (src, facing)
SEL={'idleF':('0','F'),'idleS':('2','L'),'idleB':('4','B'),
 'wF0':('7','F'),'wF1':('8','F'),'wF2':('9a','F'),'wF3':('9b','F'),'wF4':('10','F'),
 'wB0':('39','B'),'wB1':('40','B'),
 'r0':('45','R'),'r1':('47','R'),'r2':('48','R'),'r3':('49','R'),'r4':('50','R'),'r5':('51','R'),
 'guard':('13','R'),'guard2':('12','R'),'s0':('17','R'),'s1':('16','R'),'s2':('21','R'),'s3':('14','L'),
 'block':('15','R'),'load':('22','R'),'hit':('23','R'),'fall':('25','R'),'down':('36','R'),'sit':('33','R'),'win':('19','F')}
json.dump({'box':box,'sel':SEL},open('sel.json','w'))
c=Image.new('RGB',(1900,330*2),(110,110,125));d=ImageDraw.Draw(c);f=ImageFont.load_default(size=16)
x=y=0
for n,(src,fc) in SEL.items():
  x0,y0,x1,y1,l=box[src];cr=A[y0:y1,x0:x1].copy();cr[...,3]=cr[...,3]*(lab[y0:y1,x0:x1]==l)
  t=Image.fromarray(cr);t.thumbnail((120,200))
  if x+130>1900:x=0;y+=330
  c.paste(t,(x,y+20),t);d.text((x,y),f'{n} {src}{fc}',fill=(255,255,0),font=f);x+=130
c.save('sel.png')
