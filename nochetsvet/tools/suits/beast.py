# чудовища: маленькое тело, большая голова, носят его живые щупальца из спины
import sys,time,bl,mh,bpy,numpy as np,math; from kit import *; from pose import *; from mathutils import Vector
OUT='./out/'; U='expression/units/caucasian/'
PAR={b['name']:b.get('parent') for b in mh.BM['bones']}
def under(b,top):
    while b: 
        if b==top: return True
        b=PAR.get(b)
    return False
JW=mh.WB[:,[i for i,b in enumerate(mh.BN) if under(b,'jaw')]].sum(1); HW=mh.WG[:,mh.NAMES.index('head')]
def body(gape=40,head=1.28,more={},curl=34,thin=.03,long_=1.25,split=0,seed=1):
    w=mh.macro('male',.35,.28,thin); w.update({U+'mouth-open':.5,'chin/chin-jaw-drop-incr':.6,'cheek/l-cheek-volume-decr':.9,'cheek/r-cheek-volume-decr':.9,'cheek/l-cheek-bones-incr':.8,'cheek/r-cheek-bones-incr':.8,'head/head-fat-decr':1,'eyes/l-eye-scale-incr':.7,'eyes/r-eye-scale-incr':.4,'forehead/forehead-scale-vert-incr':.6,'armslegs/l-hand-fingers-length-incr':long_,'armslegs/r-hand-fingers-length-incr':long_,'neck/neck-scale-horiz-decr':.8,'neck/neck-scale-depth-decr':.6,'stomach/stomach-tone-decr':.0,**more}); w={k:x for k,x in w.items() if k in mh.TG}
    d=mh.body(w); h=mh.joint(d,'jaw____head'); mouth=mh.joint(d,'oris05____head'); R=mh.rot([1,0,0],math.radians(gape)); q=(d-h)@R.T+h; d=d+JW[:,None]*(q-d)
    if split:   # нижняя челюсть разошлась надвое
        s=np.tanh(d[:,0]/.12); A=math.radians(split); qx=d.copy(); qx[:,0]+=s*(.35+.8*np.clip((d[:,2]-h[2])/1.,0,1))*math.sin(A); d=d+(JW**1.2)[:,None]*(qx-d)
    v=mh.fit(mh.curl(d,curl)); n=np.array(mh.RIG['head'][1]); v=v+(HW*(head-1))[:,None]*(v-n); return v
def arch(v,lower,seed=0,n=26,wide=1.0):   # дуга, из которой растут зубы
    _,p,_,_=mh.proxy('teeth_teeth_base',v); r=mh.pack('proxies/teeth_teeth_base.pack')[1]['refs'].reshape(-1,3)[:,0]; low=JW[r]>.5; q=p[low==lower]; c=q.mean(0); c[2]=q[:,2].min()+.3*(q[:,2].max()-q[:,2].min()); a=np.arctan2(q[:,0],q[:,2]-c[2]); A=np.linspace(-1.9,1.9,n); O=[]
    for x in A:
        k=np.abs(a-x)<.22
        if k.sum()<2: continue
        m=q[k]; e=m[np.argsort(m[:,1])]; O.append((e[:max(2,len(e)//3)] if not lower else e[-max(2,len(e)//3):]).mean(0))
    O=np.array(O); O[:,0]*=wide; return O,(O-c)/np.linalg.norm(O-c,axis=1,keepdims=True)
def spike(at,d,L,r,bend,n=8,k=7):
    d=d/np.linalg.norm(d); a=np.cross(d,[.3,.1,1]); a/=np.linalg.norm(a); b=np.cross(d,a); V=[]
    for j in range(k): t=j/(k-1); c=at+d*L*t+bend*L*t*t; rr=r*(1-t)**.75+.0002; V+=[c+(a*math.cos(x)+b*math.sin(x))*rr for x in np.linspace(0,2*pi,n,endpoint=False)]
    return np.array(V),grid(n,k,True)[:,::-1]
def merge(name,parts,mat):
    V=[];F=[];n=0
    for v,f in parts: V.append(v); F.append(f+n); n+=len(v)
    return obj(name,np.concatenate(V),np.concatenate(F),mat)
def teeth(v,mat,seed=1,L=(.014,.034),rows=2,hr=0,lower=True):
    r=np.random.default_rng(seed); P=[]
    for low in ((False,True) if lower else (False,)):
        O,D3=arch(v,low); R=mh.rot([1,0,0],math.radians(hr if low else 0)); up=np.array([0,1,0.]) if low else np.array([0,-1,0.]); 
        if low: j=mh.rot([1,0,0],math.radians(hr)); up=j@up
        for q in range(rows):
            for p,d in zip(O,D3):
                if r.random()<.1: continue
                l=r.uniform(*L)*(1-.28*q)*(1.25 if abs(p[0])<.02 and r.random()<.4 else 1); dd=up+d*r.uniform(-.25,.3)+r.normal(0,.12,3); P.append(spike(p-d*.009*q-up*.007+r.normal(0,.0016,3),dd,l,r.uniform(.0021,.0038),-d*r.uniform(.1,.45)))
    o=merge('teeth',P,mat); o['rig']='head'; return o
def flesh(name='flesh',tint=(.62,.6,.6),sat=.28,vein=.7,rough=.33,tex='skin_young_caucasian_male.jpg',dark=(.05,.02,.03),coat=.25,sss=.12,ns=1.,val=1.):
    m=bl.mat(name,tex,rough=rough,coat=coat); N=m.node_tree.nodes; L=m.node_tree.links; p=next(n for n in N if n.type=='BSDF_PRINCIPLED'); bc=p.inputs['Base Color']; src=bc.links[0].from_socket
    hs=N.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=sat; hs.inputs['Value'].default_value=val; L.new(src,hs.inputs['Color']); x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; L.new(hs.outputs[0],x.inputs[6]); x.inputs[7].default_value=(*tint,1)
    at=N.new('ShaderNodeAttribute'); at.attribute_name='rest'; nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=9; nz.inputs['Detail'].default_value=5; L.new(at.outputs['Vector'],nz.inputs['Vector']); ad=N.new('ShaderNodeVectorMath'); ad.operation='MULTIPLY_ADD'; L.new(nz.outputs[1],ad.inputs[0]); ad.inputs[1].default_value=(.13,.13,.13); L.new(at.outputs['Vector'],ad.inputs[2])
    vo=N.new('ShaderNodeTexVoronoi'); vo.feature='DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value=17; L.new(ad.outputs[0],vo.inputs['Vector']); mr=N.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.0; mr.inputs[2].default_value=.055; mr.inputs[3].default_value=vein; mr.inputs[4].default_value=0; L.new(vo.outputs[0],mr.inputs[0]); n2=N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=5; L.new(at.outputs['Vector'],n2.inputs['Vector']); r2=N.new('ShaderNodeMapRange'); r2.inputs[1].default_value=.42; r2.inputs[2].default_value=.66; L.new(n2.outputs[0],r2.inputs[0]); mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; L.new(mr.outputs[0],mu.inputs[0]); L.new(r2.outputs[0],mu.inputs[1])
    y=N.new('ShaderNodeMix'); y.data_type='RGBA'; L.new(mu.outputs[0],y.inputs[0]); L.new(x.outputs[2],y.inputs[6]); y.inputs[7].default_value=(.09,.07,.13,1)
    mk=N.new('ShaderNodeAttribute'); mk.attribute_name='mask'; z=N.new('ShaderNodeMix'); z.data_type='RGBA'; L.new(mk.outputs['Fac'],z.inputs[0]); L.new(y.outputs[2],z.inputs[6]); z.inputs[7].default_value=(*dark,1); L.new(z.outputs[2],bc)
    n3=N.new('ShaderNodeTexNoise'); n3.inputs['Scale'].default_value=120; n3.inputs['Detail'].default_value=7; n3.inputs['Roughness'].default_value=.65; L.new(at.outputs['Vector'],n3.inputs['Vector']); a2=N.new('ShaderNodeMath'); a2.operation='MULTIPLY_ADD'; L.new(mu.outputs[0],a2.inputs[0]); a2.inputs[1].default_value=.5; L.new(n3.outputs[0],a2.inputs[2]); bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.5*ns; bu.inputs['Distance'].default_value=.0022; L.new(a2.outputs[0],bu.inputs['Height']); L.new(bu.outputs[0],p.inputs['Normal'])
    p.inputs['Subsurface Weight'].default_value=sss; p.inputs['Subsurface Radius'].default_value=(.8,.25,.15); p.inputs['Subsurface Scale'].default_value=.012; return m
def limbm(name,top,under_,rough=.22,coat=.8,scale=26):   # кожа щупалец: пятна, влажная слизь, светлый низ
    m=plain(name,top,rough,coat=coat); N=m.node_tree.nodes; L=m.node_tree.links; p=next(n for n in N if n.type=='BSDF_PRINCIPLED'); at=N.new('ShaderNodeAttribute'); at.attribute_name='rest'; un=N.new('ShaderNodeAttribute'); un.attribute_name='mask'; n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=7; n.inputs['Roughness'].default_value=.62; L.new(at.outputs['Vector'],n.inputs['Vector']); r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.36; r.color_ramp.elements[0].color=(*[x*.3 for x in top],1); r.color_ramp.elements[1].position=.68; r.color_ramp.elements[1].color=(*[x*1.9 for x in top],1); L.new(n.outputs[0],r.inputs[0]); x=N.new('ShaderNodeMix'); x.data_type='RGBA'; L.new(un.outputs['Fac'],x.inputs[0]); L.new(r.outputs[0],x.inputs[6]); x.inputs[7].default_value=(*under_,1); L.new(x.outputs[2],p.inputs['Base Color']); b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.6; b.inputs['Distance'].default_value=.004; L.new(n.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal']); p.inputs['Subsurface Weight'].default_value=.1; p.inputs['Subsurface Scale'].default_value=.01; return m
def attr(o,name,val): a=o.data.attributes.get(name) or o.data.attributes.new(name,'FLOAT','POINT'); a.data.foreach_set('value',np.asarray(val,np.float32))
def curve(P,n):
    P=np.array(P,float); P=np.concatenate([[2*P[0]-P[1]],P,[2*P[-1]-P[-2]]]); k=len(P)-3; out=[]
    for t in np.linspace(0,k-1e-6,n): i=int(t); u=t-i; a,b,c,d=P[i:i+4]; out.append(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3))
    return np.array(out)
def frames(P,up):
    T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); a=np.array(up,float); A=[]
    for t in T: a=a-t*(a@t); a/=np.linalg.norm(a); A.append(a.copy())
    A=np.array(A); return T,A,np.cross(T,A)
def tentacle(pts,r0,r1,mat,smat,kind='octo',seed=0,inner=(0,0,1),n=None):
    r=np.random.default_rng(seed); ln=np.linalg.norm(np.diff(curve(pts,60),axis=0),axis=1).sum(); n=n or int(ln/.011); P=curve(pts,n); s=np.linspace(0,1,n); wob=np.array([np.convolve(r.normal(0,1,n+40),np.hanning(41)/20,'valid')[:n] for _ in range(3)]).T; P=P+wob*.02*np.sin(pi*s)[:,None]; T,A,B=frames(P,inner); nu=26; th=np.linspace(0,2*pi,nu,endpoint=False); R=r0*(1-s)**.8+r1; V=[]; M=[]; O=[]
    for j in range(n):
        for x in th:
            c,q=math.cos(x),math.sin(x); k=1
            if kind=='octo': k=1-.22*max(0,c)**2+.05*math.sin(j*.9+2*q)*(1-max(0,c))
            if kind=='gut': k=1+.17*math.sin(j*.34+.6*math.sin(x+j*.05))+.05*math.sin(3*x+j*.2)
            if kind=='root': k=1+.2*math.sin(3*x+j*.06)*math.sin(j*.11)+.13*math.sin(7*x+j*.03)
            if kind=='bone': k=.72+.5*(abs(math.sin(j*.26))**6)+.12*max(0,-c)
            if kind=='hose': k=.86+.14*(1 if (j%3)<1 else .2)
            V.append(P[j]+(A[j]*c+B[j]*q)*R[j]*k); M.append(max(0,c)**1.5 if kind=='octo' else max(0,math.sin(j*.34))**2*.5 if kind=='gut' else (abs(math.sin(j*.26))**6 if kind=='bone' else 0))
    V=np.array(V+[P[-1]]); F=grid(nu,n,True); o=obj('limb',V,F[:,::-1],mat); attr(o,'mask',M+[0]); O.append(o); Q=[]
    if kind=='octo':
        j=6.; 
        while j<n-5:
            i=int(j); rr=R[i]*.36
            for sd in (-1,1):
                c=P[i]+A[i]*R[i]*.76+B[i]*sd*R[i]*.42; d=A[i]+B[i]*sd*.35; d/=np.linalg.norm(d); a=T[i]; b=np.cross(d,a); prof=[(1,-.3),(1.08,.15),(.92,.42),(.66,.36),(.5,.05),(.0,-.02)]; vv=np.array([c+d*h*rr+(a*math.cos(x)+b*math.sin(x))*q*rr for q,h in prof for x in np.linspace(0,2*pi,14,endpoint=False)]); Q.append((vv,grid(14,6,True)))
            j+=max(1.6,R[i]*.86/.011)
        O.append(merge('suck',Q,smat))
    if kind=='bone':
        for i in range(8,n-4,12): 
            for sd in (-1,0,1): d=-A[i]+B[i]*sd*.9+T[i]*.35; Q.append(spike(P[i]-A[i]*R[i]*.5,d,R[i]*2.1+.012,R[i]*.34+.001,T[i]*.3))
        O.append(merge('thorn',Q,smat))
    return O
def carry(anchor,mat,smat,kind='octo',seed=3,n=6,r0=.05,up=.55,reach=.95,front=2,fl=.0):   # щупальца: опорные и хватательные
    r=np.random.default_rng(seed); O=[]; a=np.array(anchor)
    for i in range(n):
        x=(-1)**i*(38+34*(i//2)+r.uniform(-8,8)) if n>1 else 0; g=math.radians(x+ (180 if i>=4 else 0)*0); d=np.array([math.sin(g),0,math.cos(g)*.9-.15]); d[2]-= .35 if i<2 else -.0 if i<4 else .0; d/=np.linalg.norm(d); 
        if i>=4: d=np.array([(-1)**i*.55,0,-.85])
        L=reach*r.uniform(.8,1.1); h=up*r.uniform(.75,1.2); b=a+np.array([(-1)**i*.045,-.05*(i//2)+.03,0]); tip=b*[1,0,1]+d*L; O+=tentacle([b,b+np.array([(-1)**i*.1,.09,-.16]),b+d*L*.42+[0,h*.42,-.1],b+d*L*.8+[0,h*.12-.1,0],tip+[0,.27,0]+d*.0,tip+[0,.085,0]+d*.045,tip+[0,r0*.5,0]+d*.17,tip+d*.36+np.array([r.uniform(-.12,.12),r0*.34,r.uniform(-.1,.1)]),tip+d*.52+np.array([r.uniform(-.24,.24),.016,r.uniform(-.2,.2)])],r0*r.uniform(.85,1.1),.006,mat,smat,kind,seed*10+i,inner=-d+np.array([0,-.5,0]))
    for i in range(front):
        s=(-1)**i; b=a+np.array([s*.06,.07,0]); O+=tentacle([b,b+[s*.12,.16,-.12],b+[s*.36,.34+.1*i,.0],b+[s*.44,.2+.16*i,.26],b+[s*.36,.02+.24*i,.44],b+[s*.22,.05+.27*i,.52],b+[s*.2,.14+.24*i,.44],b+[s*.27,.15+.22*i,.4]],r0*.72,.005,mat,smat,kind,seed*10+50+i,inner=(-s,-.6,.6))
    return O
HANG={'move':(0,.0,0),'spine':[(X,10)],'chest':[(X,10)],'head':[(X,-16),(Z_,13)],'armL':[(Z_,-8),(X,-62)],'armR':[(Z_,20),(X,-38)],'foreL':[(X,-34),(Y_,-12)],'foreR':[(X,-62),(Y_,18)],'handL':[(X,18)],'handR':[(X,22)],'legL':[(X,-22),(Z_,5)],'shinL':[(X,44)],'footL':[(X,32)],'legR':[(X,4),(Z_,-5)],'shinR':[(X,30)],'footR':[(X,34)]}
TIED={**HANG,'armL':[(Z_,-22),(X,-32)],'armR':[(Z_,22),(X,-32)],'foreL':[(X,-60),(Y_,-62)],'foreR':[(X,-50),(Y_,62)]}
def rest(o):
    if o.data.attributes.get('rest'): return
    a=o.data.attributes.new('rest','FLOAT_VECTOR','POINT'); n=len(o.data.vertices); c=np.empty(n*3,np.float32); o.data.vertices.foreach_get('co',c); a.data.foreach_set('vector',c)
def masks(o,v,eyes_=1,mouth=1,extra=None):   # темнота вокруг глаз и рта, синюшные пальцы
    p=co(o); m=np.zeros(len(p)); _,e,_,_=mh.proxy('eyes_low-poly',v)
    for s in (-1,1): c=e[e[:,0]*s>0].mean(0); m=np.maximum(m,eyes_*np.clip(1.15-np.linalg.norm((p-c)*[1,1.1,.8],axis=1)/.036,0,1)**.8)
    O1,_=arch(v,False); O2,_=arch(v,True); q=np.concatenate([O1,O2]); d=np.min(np.linalg.norm(p[:,None]-q[None],axis=2),axis=1) if len(p)<80000 else np.min(np.stack([np.linalg.norm(p-x,axis=1) for x in q]),axis=0); m=np.maximum(m,mouth*np.clip(1.25-d/.03,0,1)); hd=np.clip((np.abs(p[:,0])-.50)/.1,0,1)*(p[:,1]<1.3); m=np.maximum(m,hd*.75)
    if extra is not None: m=np.maximum(m,extra(p))
    attr(o,'mask',np.clip(m,0,1)); return o
def finish(O,v,P,K=.66,lift=.36,lean=0):
    for o in O: rest(o)
    pose(O,v,P)
    for o in O: q=co(o)*K+[0,lift,0]; setco(o,q)
    M=mats(P); R0,t=M['chest']; return lambda p:(R0@np.array(p)+t)*K+[0,lift,0]
