from PIL import Image
import numpy as np,json,io,base64
from scipy import ndimage
im=Image.open('sheet.png').convert('RGBA');A=np.array(im)
lab=np.load('lab.npz')['lab'];J=json.load(open('sel.json'));box=J['box'];SEL=J['sel']
def rowH(i):
  i=int(i.rstrip('ab'))
  return 304 if i<=6 else 215 if i<=10 else 245 if i<=19 else 235 if i<=27 else 215 if i<=38 else 165
crops=[]
for n,(src,fc) in SEL.items():
  x0,y0,x1,y1,l=box[src];cr=A[y0:y1,x0:x1].copy().astype(np.float32)
  m=(lab[y0:y1,x0:x1]==l)
  # also keep soft edge pixels near the component
  m=ndimage.binary_dilation(m,iterations=2)
  cr[...,3]*=m
  # trim
  ys,xs=np.where(cr[...,3]>8);cr=cr[ys.min():ys.max()+1,xs.min():xs.max()+1]
  a=cr[...,3]
  # pivot x: feet centroid
  h=cr.shape[0];bot=a[int(h*.86):]
  if n in('fall','down','sit','win'):px=cr.shape[1]/2
  else:
    cols=bot.sum(0);px=float((cols*np.arange(len(cols))).sum()/max(cols.sum(),1))
  # bleed rgb into transparent region
  solid=a>200
  if solid.any():
    idx=ndimage.distance_transform_edt(~solid,return_distances=False,return_indices=True)
    rgb=cr[...,:3][idx[0],idx[1]]
    cr[...,:3]=np.where((a>200)[...,None],cr[...,:3],rgb)
  crops.append((n,fc,cr.astype(np.uint8),px,rowH(src)))
# shelf pack
P=4;W=1024
crops.sort(key=lambda c:-c[2].shape[0])
x=y=0;sh=0;place={}
for n,fc,cr,px,H in crops:
  h,w=cr.shape[:2]
  if x+w+P>W:x=0;y+=sh+P;sh=0
  place[n]=(x,y,w,h);x+=w+P;sh=max(sh,h)
TH=y+sh
TH2=1<<int(np.ceil(np.log2(TH)))
at=np.zeros((TH2,W,4),np.uint8)
# fill transparent background with dark color to avoid fringes
at[...,:3]=20
meta={}
for n,fc,cr,px,H in crops:
  x,y,w,h=place[n];at[y:y+h,x:x+w]=cr
  meta[n]=[x,y,w,h,round(px,1),H,fc]
Image.fromarray(at).save('atlas.png',optimize=True)
b=io.BytesIO();Image.fromarray(at).save(b,'WEBP',quality=88,method=6);open('atlas.webp','wb').write(b.getvalue())
json.dump({'W':W,'H':TH2,'f':meta},open('atlas.json','w'))
print(W,TH,TH2,len(b.getvalue()),__import__('os').path.getsize('atlas.png'))
