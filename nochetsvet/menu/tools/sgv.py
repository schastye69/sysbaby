import sys,numpy as np; from glassv import rd; from PIL import Image
R='../menu/r/sg-'; L=[]
for s in sys.argv[1]:
    l,a=rd(R+s+'-l.exr'),rd(R+s+'-a.exr'); g=np.maximum(a[...,:3],.02); red,wh=np.array([1,.05,.03]),np.array([.86,.95,1])
    def comp(i,o,ln,oc): return l[...,0:1]*red*i*np.array([1,1,1])+l[...,1:2]/g[...,1:2]*g*oc*o+l[...,2:3]/g[...,2:3]*g*wh*ln
    for st in ((1,1,.9,red),(.05,1,1,wh)): x=comp(*st)*1.5; x=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14); L.append((np.clip(x,0,1)**(1/2.2)*255).astype('uint8'))
    L.append((np.clip(a,0,1)**(1/2.2)*255).astype('uint8'))
Image.fromarray(np.vstack(L)).save('../am/g.png')
