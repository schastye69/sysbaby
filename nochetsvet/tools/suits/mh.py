# чтение свободных данных MakeHuman (CC0): тело, изменения формы, одежда, волосы
import gzip, json, struct, numpy as np, os
A='../mh/ara/package/assets/'
T={'Float32Array':np.float32,'Uint32Array':np.uint32,'Uint16Array':np.uint16,'Int16Array':np.int16,'Uint8Array':np.uint8}
def pack(f):
    b=gzip.decompress(open(A+f,'rb').read()); n=struct.unpack('<I',b[4:8])[0]; h=json.loads(b[8:8+n]); o=8+n
    return h['meta'],{a['name']:np.frombuffer(b,T[a['type']],a['length'],o+a['offset']) for a in h['arrays']}
BM,B=pack('base.pack'); TM,TA=pack('targets.pack'); TG=TM['targets']
def target(k):
    o,n,s=TG[k]; d=np.stack([np.cumsum(TA[c+'lo'][o:o+n].astype(np.int64)|(TA[c+'hi'][o:o+n].astype(np.int64)<<8)).astype(np.uint16).astype(np.int16) for c in 'xyz'],1)*s
    return np.cumsum(TA['idx'][o:o+n].astype(np.int64)),d
def body(w):
    v=B['positions'].reshape(-1,3).astype(np.float64).copy()
    for k,x in w.items():
        if abs(x)<1e-6: continue
        i,d=target(k); np.add.at(v,i,d*x)
    return v

# ---- тело под скелет игры: те же суставы, что у людей в игре, поэтому все движения подходят сразу
RIG={'hips':(None,(0,.95,0)),'spine':('hips',(0,1.08,0)),'chest':('spine',(0,1.27,0)),'head':('chest',(0,1.5,.01)),
 'armL':('chest',(.175,1.42,0)),'foreL':('armL',(.345,1.2,-.01)),'handL':('foreL',(.485,.99,.03)),'armR':('chest',(-.175,1.42,0)),'foreR':('armR',(-.345,1.2,-.01)),'handR':('foreR',(-.485,.99,.03)),
 'legL':('hips',(.095,.92,0)),'shinL':('legL',(.105,.5,.012)),'footL':('shinL',(.11,.09,-.015)),'legR':('hips',(-.095,.92,0)),'shinR':('legR',(-.105,.5,.012)),'footR':('shinR',(-.11,.09,-.015))}
NAMES=list(RIG)
def owner(b):   # кость MakeHuman -> кость игры
    s='L' if b.endswith('.L') else 'R' if b.endswith('.R') else ''; n=b[:-2] if s else b
    if n.startswith(('finger','metacarpal','wrist')): return 'hand'+s
    if n.startswith('lowerarm'): return 'fore'+s
    if n.startswith('upperarm'): return 'arm'+s
    if n.startswith(('clavicle','shoulder','breast')): return 'chest'
    if n.startswith('upperleg'): return 'leg'+s
    if n.startswith('lowerleg'): return 'shin'+s
    if n.startswith(('foot','toe')): return 'foot'+s
    if n.startswith(('root','pelvis','spine05')): return 'hips'
    if n.startswith(('spine04','spine03')): return 'spine'
    if n.startswith(('spine02','spine01')): return 'chest'
    return 'head'
BN=[b['name'] for b in BM['bones']]
def dense(off,bone,val,n,m,mp=None):
    W=np.zeros((n,m)); 
    for i in range(n):
        for k in range(off[i],off[i+1]): W[i,mp[bone[k]] if mp is not None else bone[k]]+=val[k]
    s=W.sum(1,keepdims=True); s[s==0]=1; return W/s
WB=dense(B['wOff'],B['wBone'],B['wVal'],19158,len(BN))   # веса по всем костям MakeHuman
MP=np.array([NAMES.index(owner(b)) for b in BN]); WG=np.zeros((19158,16)); 
for i,g in enumerate(MP): WG[:,g]+=WB[:,i]
WG[WG.sum(1)==0,0]=1
def joint(v,name): return v[BM['joints'][name]].mean(0)
def rot(axis,a):
    x,y,z=np.array(axis)/np.linalg.norm(axis); c,s=np.cos(a),np.sin(a); C=1-c
    return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
def between(a,b):
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); ax=np.cross(a,b); s=np.linalg.norm(ax); return np.eye(3) if s<1e-8 else rot(ax,np.arctan2(s,a@b))
def curl(v,deg=18,spread=0):   # расслабленные пальцы
    out=v.copy(); M={b['name']:b for b in BM['bones']}; X={}
    for sd in 'LR':
        pn=np.cross(joint(v,f'finger2-1.{sd}____head')-joint(v,f'wrist.{sd}____head'),joint(v,f'finger5-1.{sd}____head')-joint(v,f'wrist.{sd}____head'))*(1 if sd=='L' else -1)
        for f in range(1,6):
            R=np.eye(3); t=np.zeros(3)
            for k in range(1,4):
                n=f'finger{f}-{k}.{sd}'; h=joint(v,n+'____head'); d=joint(v,n+'____tail')-h; ax=np.cross(pn,d); a=np.radians(deg*(.55 if f==1 else 1)*(0.8+.12*f if f>1 else 1))
                r=rot(ax,a*(1 if f>1 else .6)); h2=R@h+t; R=R@r if k>1 else r; t=h2-R@h; X[BN.index(n)]=(R.copy(),t.copy())
    ids=list(X); w=WB[:,ids]; s=w.sum(1); hit=s>1e-4; acc=np.zeros((hit.sum(),3)); p=v[hit]
    for j,i in enumerate(ids): R,t=X[i]; acc+=w[hit][:,j:j+1]*(p@R.T+t)
    out[hit]=acc+p*(1-s[hit])[:,None]; return out
def fit(v,girth=1.0):   # v в дм -> метры, суставы ровно там, где у скелета игры
    v=v*0.1; J={}; P={'hips':'pelvis.L','spine':'spine04','chest':'spine02','head':'head','armL':'upperarm01.L','foreL':'lowerarm01.L','handL':'wrist.L','armR':'upperarm01.R','foreR':'lowerarm01.R','handR':'wrist.R','legL':'upperleg01.L','shinL':'lowerleg01.L','footL':'foot.L','legR':'upperleg01.R','shinR':'lowerleg01.R','footR':'foot.R'}
    P['head']='neck01'
    for g,b in P.items(): J[g]=joint(v,b+'____head')
    hc=(J['legL']+J['legR'])/2; J['hips']=hc+np.array([0,.03,0]); J['hips'][0]=0
    ground=v[B['regions']==9][:,1].min(); top=v[B['regions']==0][:,1].max()
    child={'armL':'foreL','foreL':'handL','armR':'foreR','foreR':'handR','legL':'shinL','shinL':'footL','legR':'shinR','shinR':'footR'}
    S0=(1.5-.95)/(J['head'][1]-J['hips'][1]); acc=np.zeros_like(v); s=S0*girth; tr=B['regions']==2; zc=v[tr][:,2].mean(); body=lambda q: (q-np.array([0,J['hips'][1],zc]))*np.array([s,S0,s])+np.array([0,.95,-.005])
    for i,g in enumerate(NAMES):
        a=J[g]; A=np.array(RIG[g][1])
        if g in child:
            c=child[g]; d=J[c]-a; D=np.array(RIG[c][1])-A; R=between(d,D); k=np.linalg.norm(D)/np.linalg.norm(d); u=D/np.linalg.norm(D); L=s*np.eye(3)+(k-s)*np.outer(u,u); q=(v-a)@(L@R).T+A
        elif g in('hips','spine','chest'): q=body(v)
        elif g=='head': h=(1.775-1.5)/(top-a[1]); q=(v-a)*h+body(a[None])[0]; 
        elif g[:4]=='hand': q=(v-a)@(s*between(J[g]-J['fore'+g[4]],A-np.array(RIG['fore'+g[4]][1]))).T+A
        else: q=(v-a)@np.diag([s,A[1]/(a[1]-ground),s]).T+A
        acc+=WG[:,i:i+1]*q
    if os.environ.get('DBG'): print('s',round(S0,3),{g:(J[g]).round(3).tolist() for g in J},'рост головы',round((1.79-1.5)/(top-J['head'][1]),3))
    return acc
def proxy(name,v,scale_v=None):   # одежда и волосы садятся на любое тело
    m,a=pack('proxies/'+name+'.pack'); r=a['refs'].reshape(-1,3); w=a['weights'].reshape(-1,3); o=a['offsets'].reshape(-1,3); q3=m.get('scale') or [None]*3; sc=np.array([0.1 if e is None else abs(v[e[0],i]-v[e[1],i])/e[2] for i,e in enumerate(q3)])
    return m,(v[r]*w[:,:,None]).sum(1)+o*sc,a,[(r,w)]
def pweights(a): r=a['refs'].reshape(-1,3); w=a['weights'].reshape(-1,3); W=(WG[r]*np.abs(w)[:,:,None]).sum(1); return W/W.sum(1,keepdims=True)
# человек: пол, возраст, сила, вес, рост
def macro(g='male',age=.5,muscle=.5,weight=.5,race='caucasian',height=None,more={}):
    w={}; ages={'young':max(0,1-abs(age-.35)/.65) if age>.35 else 1,'old':max(0,(age-.35)/.65)}
    def tri(x,lo,mid,hi): return {lo:max(0,1-2*x),mid:1-abs(2*x-1),hi:max(0,2*x-1)}
    for a,x in ages.items():
        if x<=0: continue
        w[f'macrodetails/{race}-{g}-{a}']=w.get(f'macrodetails/{race}-{g}-{a}',0)+x
        for m,y in tri(muscle,'minmuscle','averagemuscle','maxmuscle').items():
            for q,z in tri(weight,'minweight','averageweight','maxweight').items():
                if x*y*z>0: w[f'macrodetails/universal-{g}-{a}-{m}-{q}']=x*y*z
                if height and x*y*z>0: k=f"macrodetails/height/{g}-{a}-{m}-{q}-{'max' if height>0 else 'min'}height"; w[k]=abs(height)*x*y*z
    w.update(more); return {k:x for k,x in w.items() if k in TG}
