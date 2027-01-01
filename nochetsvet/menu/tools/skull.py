# череп того, что живёт внутри: толщина кости вдоль луча. R череп, G нижняя челюсть. Вытянут, глазницы велики, зубы длинные
import numpy as np; from scipy.ndimage import gaussian_filter as gf; from scipy.spatial import cKDTree; from PIL import Image
S=.0003; W,H=620,920; xx=((np.arange(W)+.5)*S-W*S/2)[None].repeat(H,0); yy=(.118-(np.arange(H)+.5)*S)[:,None].repeat(W,1); PX=np.stack([xx,yy],-1); rng=np.random.default_rng(5); ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def chord(a,b,ax,ay,az,cy): q=1-(xx/a)**2-((yy-cy)/b)**2; return 2*az*np.sqrt(np.clip(q,0,1))
def sp(C,n=300):
    C=np.asarray(C,float); Q=np.vstack([2*C[0]-C[1],C,2*C[-1]-C[-2]]); o=[]
    for i in range(1,len(Q)-2): t=np.linspace(0,1,n//(len(C)-1),endpoint=False)[:,None]; a,b,c,d=Q[i-1:i+3]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.vstack(o+[C[-1:]])
def tube(C,R,z=1,cort=.0012,core=.35,n=300):
    P=sp(C,n); R=np.interp(np.linspace(0,1,len(P)),np.linspace(0,1,len(R)),R); d,k=cKDTree(P).query(PX); r=R[k]; f=2*z*np.sqrt(np.clip(r*r-d*d,0,None)); ri=np.maximum(r-cort,1e-5); return f-(1-core)*2*z*np.sqrt(np.clip(ri*ri-d*d,0,None))
# свод: скорлупа, у краёв луч идёт по кости дольше, поэтому край светлее
wob=1+.012*np.sin(np.arctan2(yy-.04,xx)*3+.6); q=lambda a,b,z,c:2*z*np.sqrt(np.clip(1-(xx/(a*wob))**2-((yy-c)/(b*wob))**2,0,1)); V=q(.0600,.0760,.086,.040)-q(.0553,.0712,.0815,.040)*.965; V*=.30+.70*ss(-.040,.012,yy); V*=.95
for C in([(-.0,.1135),(.0016,.096),(-.0012,.080),(.0010,.064),(0,.050)],[(-.046,.083),(-.026,.074),(-.008,.0795),(.010,.0755),(.030,.0805),(.046,.082)]): P=sp(C,500); P=P+rng.normal(0,.0007,P.shape); d,_=cKDTree(P).query(PX); V-=.0035*np.exp(-(d/.0006)**2)
# лицо
F=np.zeros((H,W))
mx=np.interp(yy,[-.072,-.060,-.040,-.020,.0],[.024,.029,.031,.030,.026]); F+=ss(0,.0035,mx-np.abs(xx))*ss(-.074,-.066,yy)*(1-ss(.0,.012,yy))*.017; F+=.005*np.exp(-((mx-np.abs(xx)-.001)/.0012)**2)*(yy>-.07)*(yy<0)
for s in(-1,1):
    F+=tube([(s*.050,.004),(s*.049,-.014),(s*.041,-.030),(s*.028,-.040)],[.0036,.0052,.0062,.0045],1.3); F+=tube([(s*.046,-.022),(s*.058,-.026),(s*.0665,-.018),(s*.0640,-.006)],[.0042,.0030,.0026,.0030],1.2); F+=tube([(s*.005,.010),(s*.020,.0225),(s*.040,.0215),(s*.051,.006)],[.0036,.0042,.0044,.0034],1.5)
    F+=tube([(s*.012,-.016),(s*.030,-.010),(s*.050,-.0035)],[.0030,.0042,.0055],1.1)*.55  # пирамида видна сквозь глазницу
T=V+F
for s in(-1,1):
    c,t=np.cos(.22*s),np.sin(.22*s); u=(xx-s*.0300)*c+(yy+.0005)*t; v=-(xx-s*.0300)*t+(yy+.0005)*c; e=(np.abs(u/.0205)**2.4+np.abs(v/.0188)**2.4)**(1/2.4); T*=1-.80*ss(1.03,.93,e); T+=.0105*np.exp(-((e-1.035)*.0195/.0011)**2)+.0045*np.exp(-np.clip((e-1.03)*.0195/.004,0,9))*(e>1.03)*.6
    T+=tube([(s*.030,-.0105),(s*.046,-.0055)],[.0028,.0036],1)*.30*(e<1)
n_=.0045+.0105*ss(-.006,-.034,yy); na=ss(.0,.0016,n_-np.abs(xx))*ss(-.046,-.0415,yy)*(1-ss(-.012,-.006,yy)); T*=1-.78*na; rm=np.exp(-((n_-np.abs(xx))/.0009)**2)*(yy>-.044)*(yy<-.010); T+=.006*rm; d,_=cKDTree(sp([(.0006,-.008),(-.0012,-.024),(.0010,-.044)],200)).query(PX); T+=.006*np.exp(-(d/.0009)**2)
# зубы: корень виден в кости, коронка длинная и острая
def teeth(y0,up,Ln,n,w):
    O=np.zeros((H,W))
    for i in range(n):
        a=(i/(n-1)-.5)*2; x0=w*np.sin(a*1.25)/np.sin(1.25); l=Ln*(.62+.6*rng.random())*(1.35 if i in(3,n-4) else 1)*(1-.25*abs(a)); j=rng.normal(0,.0011); y1=y0+.0035*up*abs(a)**2*-1; O=np.maximum(O,tube([(x0*.96,y1-up*.013),(x0,y1-up*.004),(x0+j*.4,y1+up*l*.45),(x0*.97+j,y1+up*l)],[.0008,.0021,.0019,.00025],2.3,.0006,.95,90))
    return O
T=np.maximum(T,T*.55+teeth(-.0665,-1,.024,13,.0265))
J=np.zeros((H,W)); J+=tube([(-.0610,-.016),(-.0600,-.044),(-.0535,-.076),(-.036,-.108),(-.012,-.1235),(.012,-.1235),(.036,-.108),(.0535,-.076),(.0600,-.044),(.0610,-.016)],[.0044,.0058,.0078,.0088,.0100,.0100,.0088,.0078,.0058,.0044],1.25,.0019,.34,1400)
for s in(-1,1): J+=tube([(s*.056,-.054),(s*.0505,-.034),(s*.0490,-.026)],[.0050,.0030,.0012],.8)
al=tube([(-.045,-.082),(-.026,-.0985),(0,-.1040),(.026,-.0985),(.045,-.082)],[.004,.0062,.0066,.0062,.004],1,.0012,.4,700); J=np.maximum(J,al*.9+J*.5); J=np.maximum(J,J*.6+teeth(-.0985,1,.021,12,.0235))
n=rng.normal(size=(H,W)); g=gf(n,1.6)-gf(n,4); g/=g.std(); big=gf(n,26); big/=big.std(); A=[np.maximum(gf(a,1.0),0)*(1+.055*np.clip(g,-2.5,2.5)+.05*np.clip(big,-2,2)) for a in(T,J)]; print([float(a.max()) for a in A])
Image.fromarray((np.stack([np.clip(a/.060,0,1)**.5 for a in A]+[A[0]*0],-1)*255).round().astype('uint8')).save('/home/user/sysbaby/nochetsvet/menu/art/x-skull.webp',quality=92,method=6); Image.fromarray(((1-np.exp(-sum(A)*36))*255).astype('uint8')).save('../am/g.png')
