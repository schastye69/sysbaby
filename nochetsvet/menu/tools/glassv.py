import sys,numpy as np,OpenEXR
from PIL import Image
def rd(f):
    p=OpenEXR.File(f).channels(); k=[c for c in p if c.startswith('RGB')]; return (p[k[0]].pixels if k else np.stack([p[c].pixels for c in 'RGB'],-1))[...,:3].astype(float)
def tm(x): x=x*.9; return np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1)**(1/2.2)
if __name__=='__main__':
    a,b=rd('../menu/r/%s-w.exr'%sys.argv[1]),rd('../menu/r/%s-r.exr'%sys.argv[1]); I=[tm(a*.9+b*.5),tm(a*.12+b*1.2),tm(b*1.2)]; Image.fromarray((np.concatenate(I,0)*255).astype('uint8')).save('../am/g.png')
