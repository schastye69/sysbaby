# головные уборы, маски, снаряжение и готовые выкройки
import numpy as np, math, bpy, mh, bl; from wear import *; from wear import glass
pi=math.pi; D=math.radians
BLACK=(.012,.013,.015)
def eyes(v): m,p,a,_=mh.proxy('eyes_low-poly',v); return bl.mesh('eyes',p,a['faceSizes'],a['faceVerts'],a['uvs'].reshape(-1,2),a['faceUVs'],bl.mat('eye','eyes_brown.png',rough=.08))
def shellhat(name,hc,el0,pad,mat,nu=72,nv=30,thick=.004,sx=1,sy=1,sz=1,roll=0,tilt=0,el1=89):   # всё, что сидит на голове сверху
    th=np.linspace(0,2*pi,nu,endpoint=False); D3=np.array([(math.sin(a)*math.cos(e),math.sin(e),math.cos(a)*math.cos(e)) for s in np.linspace(0,1,nv) for a in th for e in [D((el0+tilt*math.cos(a))*(1-s)+(el1)*s)]]); v=hc[0]+D3*(radial(hc,D3)+pad)[:,None]*np.array([sx,sy,sz]); f=grid(nu,nv,True)
    o=obj(name,np.concatenate([v,[v[-nu:].mean(0)]]),f[:,::-1],mat); me=o.data; import bmesh; b=bmesh.new(); b.from_mesh(me); b.verts.ensure_lookup_table(); c=b.verts[len(v)]; [b.faces.new((b.verts[(nv-1)*nu+i],b.verts[(nv-1)*nu+(i+1)%nu],c)) for i in range(nu)]; bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(me); b.free(); me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool)); 
    uv=me.uv_layers.get('uv') or me.uv_layers.new(name='uv'); 
    for l in me.loops: p=me.vertices[l.vertex_index].co; uv.data[l.index].uv=(math.atan2(p.x,-p.y)*.11,p.z)
    return solid(o,thick)
def cap(hc,mat): o=shellhat('cap',hc,4,.011,mat,thick=.002,tilt=16); v=co(o); c=hc[0]; a=np.arctan2(v[:,0],v[:,2]); t=np.clip((v[:,1]-c[1])/.1,0,1); v+= (v-c)*(.018*np.sin(a*19)*(1-t)*(1-t)+.02*np.sin(a*7+v[:,1]*30)*t*(1-t))[:,None]; setco(o,v); return o
def beanie(hc,mat): o=shellhat('beanie',hc,2,.007,mat,thick=.005,tilt=14); o2=shellhat('cuff',hc,0,.013,mat,nv=8,thick=.006,el1=24,tilt=14); v=co(o); v[:,1]+=np.clip(v[:,1]-hc[0][1]-.08,0,1)*.35; setco(o,v); return [o,o2]
def facepatch(hc,head,a=58,e0=-52,e1=2,pad=.006,nu=34,nv=24,sm=14,off=.005,push=None,name='mask',mat=None):
    v,f,_=dome(hc,-D(a),D(a),D(e0),D(e1),nu,nv,pad); u=np.array([[i/(nu-1),j/(nv-1)] for j in range(nv) for i in range(nu)])
    D3=v-hc[0]; D3/=np.linalg.norm(D3,axis=1,keepdims=True); p=tent(caster(head),hc,D3,(nv,nu),off,sm*2); o=obj(name,p,f,mat,u*np.array([.18,.12]))
    if push is not None: p=p+push(u,p)
    setco(o,p)
    return o,u
def surgical(hc,head,mat,loops=plain): 
    def push(u,p): n=p-hc[0]; n/=np.linalg.norm(n,axis=1,keepdims=True); e=np.sin(pi*u[:,0])**.6; return n*((.0035*np.abs(np.sin(u[:,1]*pi*3.5))+.004)*e)[:,None]
    o,u=facepatch(hc,head,60,-78,-8,.004,44,44,16,.004,push,'mask',mat); p=co(o); O=[solid(o,.0015)]; nu=40; L=plain('elastic',(.8,.82,.83),.8)
    for s,i in ((-1,0),(1,nu-1)):
        nu=44; a,b=p[41*nu+(0 if s<0 else 43)],p[9*nu+(0 if s<0 else 43)]; ear=np.array([s*.083,1.665,hc[0][2]-.012]); O.append(tube('loop',[a,(a+ear)/2+[s*.006,.004,0],ear+[0,.018,0],ear+[s*.004,-.012,-.012],(b+ear)/2+[s*.006,-.004,0],b],.0016,6,L))
    return O
def canister(at,d,r,mat,inner): return [lathe('can',[(0,0),(r*.5,0),(r*.55,.012),(r*.95,.014),(r,.018),(r,.034),(r*.96,.038),(r*.85,.038),(r*.84,.034),(0,.033)],at,d,30,mat),lathe('grid',[(r*.8,.0345),(r*.8,.0365),(0,.0375)],at,d,24,inner)]+[lathe('rib',[(r*1.0,.021+k*.005),(r*1.03,.0225+k*.005),(r*1.0,.024+k*.005)],at,d,30,mat) for k in range(2)]
def halfmask(hc,head,rub,can,grill):   # полумаска с двумя фильтрами
    n0=lambda u,p: np.stack([0*p[:,0],0*p[:,0],.022*np.exp(-((u[:,0]-.5)/.2)**2-((u[:,1]-.5)/.32)**2)],1)
    o,u=facepatch(hc,head,42,-76,-7,.006,36,26,12,.006,n0,'half',rub); p=co(o).reshape(26,36,3); O=[solid(o,.006)]
    for s in (-1,1): q=p[13,18+s*11]; O+=canister(q+np.array([s*.002,0,-.004]),(s*.75,-.28,.62),.037,can,grill)
    q=p[12,18]; O+=[lathe('valve',[(0,0),(.02,0),(.021,.01),(.017,.014),(0,.015)],q-np.array([0,0,.003]),(0,-.35,1),24,can)]
    st=plain('strap',(.03,.03,.033),.75)
    for e in (-6,20): a=np.linspace(D(48),D(312),40); hp=np.array([((lambda d:(hc[0]+d*(radial(hc,d)[0]+.006)))(np.array([math.sin(t)*math.cos(D(e-abs(0)+14*math.sin((t-D(48))/(D(264))*pi))),math.sin(D(e+14*math.sin((t-D(48))/D(264)*pi))),math.cos(t)*math.cos(D(e))]))) for t in a]); O.append(tube('strap',hp,.007,6,st,flat=.2))
    return O
def goggles(hc,head,frame,glass,strapc=(.05,.05,.055)):
    def push(u,p): return np.stack([0*p[:,0],0*p[:,0],0*p[:,0]+.012],1)
    o,u=facepatch(hc,head,56,-14,19,.012,44,16,16,.017,None,'gog',glass); p=co(o); nu,nv=44,16; b=[p[i] for i in range(2,nu-2)]+[p[j*nu+nu-3] for j in range(1,nv-1)]+[p[(nv-1)*nu+i] for i in range(nu-3,1,-1)]+[p[j*nu+2] for j in range(nv-2,0,-1)]
    b=np.array(b); 
    for _ in range(6): b=(np.roll(b,1,0)+b*2+np.roll(b,-1,0))/4
    O=[o,tube('rim',b,.0085,10,frame,close=True)]; a=np.linspace(D(44),D(316),40); ds=[np.array([math.sin(t)*math.cos(D(9)),math.sin(D(9)),math.cos(t)*math.cos(D(9))]) for t in a]; O.append(tube('strap',[hc[0]+d*(radial(hc,d)[0]+.008) for d in ds],.011,6,plain('strapg',strapc,.8),flat=.16)); return O
def gasmask(hc,head,rub,glass,can,grill,hose=False):
    def push(u,p): return np.stack([0*p[:,0],0*p[:,0],.03*np.exp(-((u[:,0]-.5)/.16)**2-((u[:,1]-.36)/.15)**2)],1)
    o,u=facepatch(hc,head,80,-74,42,.006,60,52,16,.007,push,'gas',rub); p=co(o).reshape(52,60,3); O=[solid(o,.005)]
    for s in (-1,1):   # круглые стёкла в обоймах
        q=p[35,30+s*10]; d=np.array([s*.34,-.02,1]); O+=[lathe('ring',[(.028,-.008),(.036,-.006),(.038,.004),(.036,.011),(.031,.012),(.029,.007)],q,d,34,can),lathe('lens',[(0,.0105),(.016,.0095),(.03,.006)],q,d,30,glass)]
    q=p[18,30]; O+=[lathe('snout',[(.030,-.012),(.031,.006),(.027,.014),(.022,.016),(0,.017)],q,(0,-.3,1),28,can)]
    if hose: pts=[q+np.array([0,-.01,.01]),q+np.array([.01,-.06,.03]),q+np.array([.03,-.14,.03]),np.array([.07,1.38,.17]),np.array([.1,1.25,.19])]; t=np.linspace(0,1,50); P=np.array([np.interp(t,np.linspace(0,1,5),np.array(pts)[:,k]) for k in range(3)]).T; 
    if hose:
        for _ in range(8): P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
        O+=[tube('hose',P,.017,14,rub)]; h=O[-1]; 
        for k in range(0,50,2): O.append(tube('ribs',[P[k]+(P[min(k+1,49)]-P[max(k-1,0)])*-.1,P[k]+(P[min(k+1,49)]-P[max(k-1,0)])*.1],.0195,14,rub))
    else: O+=canister(q+np.array([0,-.004,.01]),(0,-.3,1),.046,can,grill)
    st=plain('straps',(.03,.03,.033),.7); c,P=hc
    for el,a0 in ((38,60),(8,76),(-26,74)):
        a=np.linspace(D(a0),D(360-a0),36); O.append(tube('strap',[c+d*(radial(hc,d)[0]+.006) for d in [np.array([math.sin(t)*math.cos(D(el*(1-.35*math.sin((t-D(a0))/(D(360-2*a0))*pi)))),math.sin(D(el*(1-.35*math.sin((t-D(a0))/(D(360-2*a0))*pi)))),math.cos(t)*math.cos(D(el))]) for t in a]],.009,6,st,flat=.16))
    return O
def motohelmet(hc,shellm,visor,trim):
    c,P=hc; c=c+np.array([0,.0,.008]); V=[]; nu,nv=96,56; 
    th=np.linspace(0,2*pi,nu,endpoint=False); ph=np.linspace(D(-58),D(89.5),nv); R=np.array([.122,.142,.152])
    def pt(a,e,k=1): 
        d=np.array([math.sin(a)*math.cos(e),math.sin(e),math.cos(a)*math.cos(e)]); r=1/np.linalg.norm(d/R); p=d*r*k; 
        if e<D(-5): p[2]+= (.022 if math.cos(a)>0 else -.0)*max(0,math.cos(a))**2*min(1,(D(-5)-e)/D(25)); p[0]*=1-.05*min(1,(D(-5)-e)/D(50))
        return c+p
    win=lambda a,e: abs((a+pi)%(2*pi)-pi)<D(74) and D(-13)<e<D(27); inn=lambda a,e: abs((a+pi)%(2*pi)-pi)<D(70) and D(-10)<e<D(24)
    v=np.array([pt(a,e) for e in ph for a in th]); F=grid(nu,nv,True); ca=lambda q: (th[q%nu],ph[q//nu]); keep=np.array([not all(win(*ca(i)) for i in q) for q in F]); o=obj('helmet',v,F[keep][:,::-1],shellm); solid(o,.012,-1); mod(o,'BEVEL',width=.002,segments=2,limit_method='ANGLE'); bake(o)
    a=np.linspace(-D(77),D(77),50); e=np.linspace(D(-15),D(29),18); vz=obj('visor',[pt(x,y,1.022) for y in e for x in a],grid(50,18)[:,::-1],visor); O=[o,vz]
    edge=[pt(x,D(-15),1.02) for x in a]+[pt(D(77),y,1.02) for y in e[1:-1]]+[pt(x,D(29),1.02) for x in a[::-1]]+[pt(-D(77),y,1.02) for y in e[::-1][1:-1]]; O.append(tube('vrim',edge,.003,6,trim,close=True))
    O.append(tube('bottom',[pt(x,D(-58)) for x in th],.011,8,trim,close=True)); 
    for s in (-1,1): O.append(lathe('hinge',[(0,.012),(.014,.012),(.018,.008),(.019,0)],pt(s*D(80),D(6),1.01),(s,0,.1),24,trim))
    for x in (-.03,.03): O.append(tube('vent',[pt(x/.15,D(58),1.005),pt(x/.15,D(70),1.005)],.006,8,trim))
    O.append(tube('chin',[pt(t,D(-34),1.0) for t in np.linspace(-.28,.28,9)],.006,8,trim)); return O
def firehelmet(hc,mat,trim,glass):
    o=shellhat('fire',hc,2,.03,mat,thick=.005); v=co(o); c=hc[0]; a=np.arctan2(v[:,0],v[:,2]); t=np.clip(1-(v[:,1]-c[1])/.075,0,1); back=np.clip(-np.cos(a),0,1); v[:,[0,2]]+=(v[:,[0,2]]-c[[0,2]])*(t**2*(.1+.34*back**1.5))[:,None]; v[:,1]-=t**2*(.02+.05*back); ridge=np.exp(-(v[:,0]/.014)**2)*np.clip((v[:,1]-c[1]-.05)/.06,0,1); v[:,1]+=ridge*.008; setco(o,v); O=[o]
    for el in (22,): O.append(shellhat('band',hc,el,.0335,trim,nv=4,thick=.002,el1=el+7))
    vz,f,_=dome(hc,-D(66),D(66),D(4),D(34),40,12,.046); O.append(obj('shield',vz,f,glass)); return O
def weldmask(hc,mat,glass,trim):
    c=hc[0]; nu,nv=40,46; U=np.linspace(-1,1,nu); T=np.linspace(-.165,.155,nv); V=[]
    for y in T:
        k=(y+.165)/.32; w=.108*(1-.16*(1-k)**2.2)*(1-.35*max(0,k-.8)**1.2); dz=.155-.05*max(0,k-.72)**1.3*6*.3-.02*(1-k)**2
        for u in U: a=u*pi*.5; s=abs(math.sin(a))**.8*(1 if u>=0 else -1); V.append(c+np.array([w*s,y,-.01+(dz)*abs(math.cos(a))**.62]))
    V=np.array(V); F=grid(nu,nv); cen=V[F].mean(1)-c; hole=(np.abs(cen[:,0])<.052)&(np.abs(cen[:,1]-.03)<.026)&(cen[:,2]>.1); o=obj('weld',V,F[~hole],mat); solid(o,.004); mod(o,'BEVEL',width=.002,segments=2,limit_method='ANGLE'); bake(o); O=[o]; zf=(V[F[hole]].reshape(-1,3)[:,2].max())
    q=np.array([[x,c[1]+.03+y,zf+z] for z in(-.012,.006) for y,x in((-.029,-.056),(-.029,.056),(.029,.056),(.029,-.056))]); O.append(obj('glass',[[x,c[1]+.03+y,zf-.004] for y,x in((-.027,-.054),(-.027,.054),(.027,.054),(.027,-.054))],[[0,1,2,3]],glass)); rim=[[s*.056,c[1]+.03+y,zf+.002] for s,y in((-1,-.029),(1,-.029),(1,.029),(-1,.029))]; R=np.concatenate([np.linspace(rim[i],rim[(i+1)%4],8,endpoint=False) for i in range(4)]); O.append(tube('wrim',R,.0055,8,trim,close=True))
    for s in (-1,1): O.append(lathe('knob',[(0,.016),(.015,.016),(.017,.012),(.017,0)],c+np.array([s*.1,.035,0]),(s,0,0),12,trim))
    a=np.linspace(0,2*pi,40,endpoint=False); O.append(tube('hoop',[c+d*(radial(hc,d)[0]+.008) for d in [np.array([math.sin(t)*math.cos(D(24)),math.sin(D(24)),math.cos(t)*math.cos(D(24))]) for t in a]],.01,6,trim,close=True,flat=.2)); return O
def shield(hc,glass,foam,band): 
    c=hc[0]; nu,nv=46,20; V=[]; 
    for y in np.linspace(.075,-.16,nv):
        for a in np.linspace(-D(82),D(82),nu): V.append(c+np.array([math.sin(a)*.118,y,math.cos(a)*.142+.0+(.075-y)*.05]))
    o=obj('shield',V,grid(nu,nv),glass); O=[o]; a=np.linspace(-D(80),D(80),30); O.append(tube('foam',[c+np.array([math.sin(x)*.106,.062,math.cos(x)*.128]) for x in a],.012,8,foam)); a=np.linspace(0,2*pi,40,endpoint=False); O.append(tube('band',[c+d*(radial(hc,d)[0]+.007) for d in [np.array([math.sin(t)*math.cos(D(22)),math.sin(D(22)),math.cos(t)*math.cos(D(22))]) for t in a]],.013,6,band,close=True,flat=.14)); return O
def balaclava(hc,head,mat,slit=True,off=.005):
    v,f,_=dome(hc,0,2*pi,D(-74),D(88),96,60,.005,wrap=True); th=np.linspace(0,2*pi,96,endpoint=False); ph=np.linspace(-74,88,60); c=lambda q:(((math.degrees(th[q%96])+180)%360)-180,ph[q//96]); keep=np.array([not(slit and all((abs(c(i)[0])/44)**2+((c(i)[1]-7)/10.5)**2<1 for i in q)) for q in f]); D3=v-hc[0]; D3/=np.linalg.norm(D3,axis=1,keepdims=True); v=tent(caster(head),hc,D3,(60,96),off,14,wrapu=True); o=obj('bala',v,f[keep][:,::-1],mat,np.array([[a*.11,e*.0026] for e in ph for a in th])); 
    import bmesh; b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.holes_fill(b,edges=[e for e in b.edges if e.is_boundary and e.verts[0].co.z>1.78 and e.verts[1].co.z>1.78],sides=200); b.to_mesh(o.data); b.free(); return solid(o,.0035,1)
def bandages(hc,head,mat,turns=13,seed=3,gap=True):   # виток за витком, каждый ложится поверх прежнего
    r=np.random.default_rng(seed); c,P=hc; O=[]; lay=.002; bv=caster(head); n=110; m=9
    def strip(D3,uvk,wr):
        nonlocal lay; lay+=.00045; v=tent(bv,hc,D3,(m,n),lay,10,wrapu=wr); S=np.repeat(np.linspace(-1,1,m),n); a=np.tile(np.linspace(0,2*pi,n,endpoint=not wr),m); ph=r.uniform(0,6); v+=D3*(.0009*np.sin(a*31+ph+S*4)*np.abs(S)+.0011*np.maximum(0,np.sin(a*3+ph))*S**4)[:,None]; o=obj('ban',v,grid(n,m,wr)[:,::-1],mat,np.array([[t*.11,s*.02+uvk*.13] for s in np.linspace(-1,1,m) for t in np.linspace(0,2*pi,n)])); return o
    def done(o): sub(o); O.append(solid(o,.0011,1))
    for k in range(turns):
        el=-66+k*(148/turns)+r.uniform(-3,3); t1,t2=r.uniform(-9,9,2); 
        if gap and -6<el+t2<20: el=-9-t2 if el+t2<7 else 22-t2
        w=D(r.uniform(6.5,8.5)); D3=[]
        for s in np.linspace(-1,1,m):
            for t in np.linspace(0,2*pi,n,endpoint=False): e=D(el+t1*math.sin(t)+t2*math.cos(t))+s*w; D3.append((math.sin(t)*math.cos(e),math.sin(e),math.cos(t)*math.cos(e)))
        done(strip(np.array(D3),k,True))
    cr=shellhat('ban',hc,52,.004,mat,thick=.0012); O.append(cr)
    for k in range(3):   # через темя и под подбородок, мимо глаз
        ax=r.uniform(-.2,.2); D3=[]
        for s in np.linspace(-1,1,m):
            for t in np.linspace(0,2*pi,n,endpoint=False): d=np.array([math.cos(t),math.sin(t),ax*.6-.22+s*.14]); D3.append(d/np.linalg.norm(d))
        done(strip(np.array(D3),k+.4,True))
    return O
def gloves(v,mat,long=False,off=.0025):
    R=mh.B['regions']; fv=mh.B['faceVerts'].reshape(-1,4); keep=(R[fv]==6).all(1)|((R[fv]==5).any(1)&(np.abs(v[fv].mean(1)[:,0])>(.40 if not long else .36))); f=fv[keep]; ids=np.unique(f); m=np.full(len(v),-1); m[ids]=np.arange(len(ids)); o=obj('glove',v[ids],m[f],mat); mod(o,'DISPLACE',strength=off,mid_level=0); bake(o); sub(o); q=co(o); t=np.clip((.47-np.abs(q[:,0]))/.06,0,1); n=np.sin(q[:,1]*260+np.abs(q[:,0])*120)*.0012*t; q[:,1]+=n; setco(o,q); return solid(o,.0012,1)
def coat(v,d,mat,kind='coat',hem=.52,loose=.03,flare=1.28,top=1.52,sleeve=.47,frames=34,thick=.003,neck=True,rows=14,subd=True,q=5,pressure=0,shrink=-.05,waist=.93,tens=1):
    R=lambda rg,c:(np.isin(rg,[1,2,3,4,5,6,7]).all(1))&(c[:,1]>waist)&(c[:,1]<top)&(np.abs(c[:,0])<sleeve); o,_=pattern(v,R,loose,hem=hem,flare=flare,rows=rows,mat=mat); outside(o,d,.014); 
    if subd: sub(o)
    keep(o); rest=co(o); pins=[(i,.9) for i in np.where((rest[:,1]>min(1.47,top-.03))&(np.abs(rest[:,0])<.11))[0]]+[(i,.55) for i in np.where(np.abs(rest[:,0])>sleeve-.03)[0]]; drape(o,[d],kind,frames,self_=False,q=q,pin=pins,pressure=pressure,shrink=shrink,tens=tens); unwrap(o,rest); return solid(o,thick)
def suit(v,d,mat,kind='plastic',loose=.028,top=1.53,sleeve=.475,low=.1,frames=30,thick=.002,q=5,pressure=0,shrink=-.05,waist=None):   # комбинезон: корпус, рукава и штанины одним куском
    R=lambda rg,c:(np.isin(rg,[1,2,3,4,5,6,7,8]).all(1))&(c[:,1]>(waist or low))&(c[:,1]<top)&(np.abs(c[:,0])<sleeve); o,_=pattern(v,R,loose,mat=mat); outside(o,d,.01); sub(o); keep(o); rest=co(o); pins=[(i,.55) for i in np.where(np.abs(rest[:,0])>sleeve-.03)[0]]+[(i,.9) for i in np.where((rest[:,1]>min(1.47,top-.035))&(np.abs(rest[:,0])<(.11 if top>1.3 else .3)))[0]]+[(i,.6) for i in np.where((rest[:,1]<low+.03))[0]]; drape(o,[d],kind,frames,self_=False,q=q,pin=pins,pressure=pressure,shrink=shrink); unwrap(o,rest); return solid(o,thick)
def hood(hc,d,mat,kind='coat',pad=.022,open_=(50,-42,40),cape=.16,frames=26,thick=.003,deep=.03,q=5):   # капюшон с пелериной, край валиком
    c,P=hc; nu,nv=88,44; th=np.linspace(D(18),D(342),nu); V=[]; ys=[]
    el=np.linspace(-58,89.6,nv-10)[::-1]
    for e in el:
        for t in th:
            q_=(e-(open_[1]+open_[2])/2)/((open_[2]-open_[1])/2); a0=D(open_[0])*math.sqrt(1-abs(q_)**2.6) if abs(q_)<1 else 0; a0=max(a0,D(.5)); tt=a0+(t-D(18))/(D(324))*(2*pi-2*a0); d3=np.array([math.sin(tt)*math.cos(D(e)),math.sin(D(e)),math.cos(tt)*math.cos(D(e))]); r=radial(hc,d3)[0]+pad; p=c+d3*r; fr=max(0,math.cos(tt)); p[2]+=deep*fr**2; V.append(p)
    V=np.array(V); last=V[-nu:]; cc=np.array([0,1.5,0]); 
    for k in range(1,11): t=k/10; w=last+ (last-c)*np.array([.9*t,0,.55*t])*1.0; w[:,1]=last[:,1]-cape*t*(.55+.45*t); V=np.concatenate([V,w])
    o=obj('hood',V,grid(nu,nv)[:,::-1],mat,np.array([[t*.12,-j*.011] for j in range(nv) for t in th])); pin=[(i,.35) for i in range(nu*2)]+[((nv-11)*nu+i,.5) for i in range(nu)]+[(j*nu+i,.5) for j in range(2,nv-11) for i in range(nu)]; outside(o,d,.012) if False else None; drape(o,[d],kind,frames,self_=False,q=q,pin=pin); v=co(o).reshape(nv,nu,3)
    for _ in range(10): z=v.copy(); z[1:-1,1:-1]=(v[:-2,1:-1]+v[2:,1:-1]+v[1:-1,:-2]+v[1:-1,2:])/4; w=np.clip((np.arange(nv)-(nv-16))/6,0,1)[:,None,None]; v=v*(1-w*.8)+z*w*.8
    setco(o,v.reshape(-1,3)); edge=np.concatenate([v[:nv-10,0][::-1],v[:nv-10,-1]]); O=[solid(o,thick),tube('edge',edge,.0055,8,mat)]; return O
def over(d,mat,W,L,front,kind='wool',hands=None,frames=70,nu=100,nv=None,hold=.62,back=0,thick=.004,width_hand=.03,crown=True,q=6,uvs=1,sef=True,hy=1.27,hz=.19,top=1.83,side=.0):   # полотно, наброшенное на голову; края держат у груди
    nv=nv or int(nu*L/W); U=np.linspace(-W/2,W/2,nu); T=np.linspace(front,front-L,nv); P=np.array([[x,top+.02-.16*min(1,abs(x)/.5)**1.5-.1*max(0,(.0-z)/1.2),z] for z in T for x in U]); o=obj('cloth',P,grid(nu,nv)[:,::-1],mat,np.array([[x,z] for z in T for x in U])*uvs); goal={}
    if crown:
        for j,z in enumerate(T):
            for i,x in enumerate(U):
                if x*x+(z-.0)**2<.045**2: goal[j*nu+i]=(x,top-.004-(x*x+z*z)*3,z)
    if hands: 
        for s in (-1,1):
            i0=int(np.argmin(np.abs(U-s*hold))); 
            for di in range(-3,4):
                for j in range(0,4):
                    goal[j*nu+min(nu-1,max(0,i0+di))]=(s*(width_hand+.004*j)+side,hy-di*s*.013,hz+.012*(3-j)*.5)
    drape(o,[d],kind,frames,self_=sef,q=q,goal=goal,move=34); return solid(o,thick)
def vest(v,d,mat,strapm,off=.02):
    R=lambda rg,c:(rg==2).all(1)&(c[:,1]>1.02)&(c[:,1]<1.44)&(np.abs(c[:,0])<.155); o,_=pattern(v,R,off,mat=mat,iters=10); outside(o,d,.008); sub(o); smooth(o,20,.6); q=co(o); unwrap(o); O=[solid(o,.014,1)]; z=q[(np.abs(q[:,0])<.03)&(np.abs(q[:,1]-1.25)<.03)][:,2].max()+.014
    for x,y,w,h in ((-.075,1.13,.05,.07),(0,1.13,.05,.07),(.075,1.13,.05,.07),(.07,1.31,.045,.05)): O.append(box([x,y,z-abs(x)*.25],[w,h*1.3,.026],mat,.006))
    return O
def box(c,s,mat,bev=.004,rot=None,name='box'):
    s=np.array(s)/2; V=np.array([[x,y,z] for x in(-1,1) for y in(-1,1) for z in(-1,1)])*s; V=V if rot is None else V@rot.T; o=obj(name,V+np.array(c),[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]],mat); mod(o,'BEVEL',width=bev,segments=3); return bake(o)
def sheetfront(v,d,mat,kind='rubber',w=.3,y0=1.38,y1=.45,frames=30,thick=.004,neckw=.12,tie=True,nu=46,nv=70,q=5,strapc=(.05,.05,.05)):   # фартук: держится на шее и на поясе
    V=[]; 
    for j in range(nv):
        t=j/(nv-1); y=y0+(y1-y0)*t; ww=neckw+(w-neckw)*min(1,max(0,(y0-y)/.2))**.8
        for i in range(nu): a=(i/(nu-1)*2-1)*ww/.19; a=max(-2.2,min(2.2,a)); r=.235; V.append([math.sin(a)*r,y,math.cos(a)*(r-.02)])
    o=obj('apron',V,grid(nu,nv),mat,np.array([[i/(nu-1)*w*2,-j/(nv-1)*(y0-y1)] for j in range(nv) for i in range(nu)])); outside(o,d,.008); p=co(o); pin=[(i,1) for i in range(nu)]; jw=int((y0-1.05)/(y0-y1)*nv); pin+=[(jw*nu,1),(jw*nu+nu-1,1),((jw+1)*nu,1),((jw+1)*nu+nu-1,1)]; drape(o,[d],kind,frames,self_=False,q=q,pin=pin); p=co(o); a,b=p[0],p[nu-1]; l,r=p[jw*nu],p[jw*nu+nu-1]; S=plain('tie',strapc,.7); O=[solid(o,thick)]; O.append(tube('neck',[a,a*[1.05,1,0]+[0,.1,.03],[a[0]*.6,1.5,-.085],[0,1.515,-.1],[b[0]*.6,1.5,-.085],b*[1.05,1,0]+[0,.1,.03],b],.012,6,S,flat=.16)); t=np.linspace(0,1,16); O.append(tube('belt',[[math.sin(x)*.2,l[1],math.cos(x)*.17-.01] for x in np.linspace(math.atan2(l[0],l[2]),-pi,8)]+[[math.sin(x)*.2,r[1],math.cos(x)*.17-.01] for x in np.linspace(pi,math.atan2(r[0],r[2]),8)],.011,6,S,flat=.16)); return O
def stripe(o,y,h,mat,sel=None,off=.0022):   # светоотражающая лента: полоса поверх готовой складчатой ткани
    me=o.data; v=co(o); F=[list(p.vertices) for p in me.polygons]; c=np.array([v[f].mean(0) for f in F]); n=np.array([bl.Y(np.array([p.normal]))[0] for p in me.polygons]); k=(np.abs(c[:,1]-y(c) if callable(y) else c[:,1]-y)<h/2); k=k if sel is None else k&sel(c); F=[f for f,q in zip(F,k) if q]; 
    if not F: return []
    ids=sorted({i for f in F for i in f}); m={i:j for j,i in enumerate(ids)}; s=bpy.data.meshes.new('stripe'); s.from_pydata(bl.Z(v[ids]).tolist(),[],[[m[i] for i in f] for f in F]); q=bpy.data.objects.new('stripe',s); bpy.context.scene.collection.objects.link(q); s.materials.append(mat); s.polygons.foreach_set('use_smooth',np.ones(len(s.polygons),bool)); mod(q,'DISPLACE',strength=off,mid_level=0); return [bake(q)]

def collar(body_,mat,y0=1.45,y1=1.58,off=.006,turns=3,puff=.006,seed=1,z0=-.005,name='collar'):   # горло: гейтер, шарф, ворот - складки кольцами
    r=np.random.default_rng(seed); bv=caster(body_); nu,nv=72,26; th=np.linspace(0,2*pi,nu,endpoint=False); R=np.zeros((nv,nu)); ys=np.linspace(y0,y1,nv)
    for j,y in enumerate(ys):
        c=np.array([0,y,z0+.0]); q=cast(bv,c,np.array([(math.sin(a),0,math.cos(a)) for a in th]),.3); q=np.where(np.isnan(q),.07,q); R[j]=np.minimum(q,.1+.02*(1-j/nv))
    for _ in range(12): p=np.pad(R,((1,1),(0,0)),'edge'); p=np.concatenate([p[:,-1:],p,p[:,:1]],1); R=np.maximum(R,(p[:-2,1:-1]+p[2:,1:-1]+p[1:-1,:-2]+p[1:-1,2:])/4)
    ph=r.uniform(0,6,4); V=[(math.sin(a)*q,y+.006*math.sin(a*2+ph[1]),z0+math.cos(a)*q) for j,y in enumerate(ys) for i,a in enumerate(th) for q in [R[j,i]+off+puff*(1+math.sin((j/nv)*turns*2*pi+ph[0]+.9*math.sin(a+ph[2])+.5*math.sin(3*a+ph[3])))]]; o=obj(name,V,grid(nu,nv,True),mat,np.array([[a*.09,y] for y in ys for a in th])); sub(o); return solid(o,.003)
def pants(v,d,mat,kind='canvas',loose=.03,**k): return suit(v,d,mat,kind,loose,top=1.04,sleeve=.3,**k)
def boots(v,mat,h=.33,off=.012,sole=None):   # сапоги: голенище по ноге, подошва отдельно
    R=mh.B['regions']; fv=mh.B['faceVerts'].reshape(-1,4); O=[]
    for s in (-1,1):
        q=v[(R==9)&(v[:,0]*s>0)]; zs=np.linspace(q[:,2].min()-.004,q[:,2].max()+.012,26); leg=v[(R==8)&(v[:,0]*s>0)]; nu=40; th=np.linspace(0,2*pi,nu,endpoint=False); cx=q[:,0].mean(); L=q[:,2].max()-q[:,2].min(); V=[]; ring=[]
        ank=np.array([s*.11,.09,-.02]); ys=np.concatenate([np.linspace(.012,.1,10),np.linspace(.115,h,16)])
        for y in ys:
            t=np.clip((y-.012)/.1,0,1); t=t*t*(3-2*t); fz,bz=q[:,2].max()+.014,q[:,2].min()-.01; near=leg[np.abs(leg[:,1]-y)<.03] if y>.13 else None; rr=(.056 if near is None else max(.05,(near[:,0].max()-near[:,0].min())/2))+off; c=near.mean(0)[[0,2]] if near is not None else np.array([s*.112,-.03]); 
            for a in th:
                f=math.cos(a); x=math.sin(a); z1=(fz*max(0,f)**.9+bz*max(0,-f)**.9); z1=z1 if abs(f)>.02 else 0; foot=np.array([cx+x*.05*(1-.25*max(0,-f)),z1+.03*(1-abs(f))]); up=np.array([c[0]+x*rr,c[1]+f*rr*1.06]); w=t**(1.7 if f>0 else .8); p=foot*(1-w)+up*w; V.append((p[0],y,p[1]))
        V=np.array(V); wr=np.clip((V[:,1]-.1)/.06,0,1)*np.clip((h-V[:,1])/.05,0,1); V[:,1]+=.004*np.sin(V[:,1]*190+V[:,0]*40)*wr; o=obj('boot',V,grid(nu,len(ys),True),mat,np.array([[a*.06,y] for y in ys for a in th])); sub(o); O.append(solid(o,.004)); b=V[:nu]; so=np.concatenate([b*[1,0,1]+(b-b.mean(0))*[.06,0,.03]+[0,y,0] for y in (.0,.022)]); O.append(obj('sole',np.concatenate([so,[so[:nu].mean(0)]]),[[i,(i+1)%nu,nu+(i+1)%nu,nu+i] for i in range(nu)],sole or mat))
    return O
def head_(*a):   # всё это движется вместе с головой
    O=[]; 
    for x in a: O+=x if isinstance(x,list) else [x]
    for o in O: o['rig']='head'
    return O
