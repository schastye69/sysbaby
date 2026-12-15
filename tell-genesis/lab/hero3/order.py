from PIL import Image
import numpy as np,json,itertools,sys
from scipy import ndimage
A=np.array(Image.open('sheet.png').convert('RGBA'));lab=np.load('lab.npz')['lab'];B=json.load(open('boxes.json'))
def norm(i,H=128,W=96):
  x0,y0,x1,y1,ar,l=B[i];a=((lab[y0:y1,x0:x1]==l)*A[y0:y1,x0:x1,3]/255.).astype(np.float32)
  h=a.shape[0];t=a[int(h*.25):int(h*.45)];tc=(t.sum(0)*np.arange(t.shape[1])).sum()/t.sum()
  s=H/h;im=Image.fromarray((a*255).astype(np.uint8)).resize((max(1,int(a.shape[1]*s)),H),Image.BILINEAR)
  b=np.array(im)/255.;out=np.zeros((H,W),np.float32);ox=int(W/2-tc*s)
  for x in range(b.shape[1]):
    X=x+ox
    if 0<=X<W:out[:,X]=b[:,x]
  return out
def tour(ids,wleg=.75):
  M={i:norm(i) for i in ids};n=len(ids)
  D=np.zeros((n,n))
  for a in range(n):
    for b in range(n):
      ma,mb=M[ids[a]],M[ids[b]];H=ma.shape[0];k=int(H*.5)
      D[a,b]=wleg*np.abs(ma[k:]-mb[k:]).mean()+(1-wleg)*np.abs(ma[:k]-mb[:k]).mean()
  # best tour: nearest neighbour from each start + 2-opt
  best=None
  for s0 in range(n):
    t=[s0];left=set(range(n))-{s0}
    while left:
      c=min(left,key=lambda j:D[t[-1],j]);t.append(c);left.remove(c)
    imp=True
    while imp:
      imp=False
      for i in range(1,n-1):
        for j in range(i+1,n):
          a,b,c,d=t[i-1],t[i],t[j],t[(j+1)%n]
          if D[a,c]+D[b,d]<D[a,b]+D[c,d]-1e-9:t[i:j+1]=t[i:j+1][::-1];imp=True
    L=sum(D[t[i],t[(i+1)%n]] for i in range(n))
    if best is None or L<best[0]:best=(L,t)
  L,t=best;seq=[ids[i] for i in t]
  steps=[round(D[t[i],t[(i+1)%n]],4) for i in range(n)]
  return seq,steps,M
if __name__=='__main__':
  ids=[int(x) for x in sys.argv[1].split(',')]
  seq,steps,M=tour(ids);print(seq);print(steps)
  o=Image.new('L',(96*len(seq),128))
  for k,i in enumerate(seq):o.paste(Image.fromarray((M[i]*255).astype(np.uint8)),(k*96,0))
  o.save(sys.argv[2])
