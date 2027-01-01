# «Вывеска»: холл больницы ночью. Буквы светят сами. Красный, зелёный и синий каналы снимка это три отдельных света: infecti., on, line. sign.py СЦЕНА W H spp
import sys,math,time,bpy,bl,numpy as np; from mathutils import Vector
OUT='../menu/r/'; ST,W,H,SPP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); ONLY=sys.argv[5] if len(sys.argv)>5 else 'lan'; bl.clear(); sc=bpy.context.scene; col=sc.collection
def box(x0,x1,y0,y1,z0,z1,m,bev=0):
    V=[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]; me=bpy.data.meshes.new('b'); me.from_pydata(V,[],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]); me.materials.append(m); o=bpy.data.objects.new('room',me); col.objects.link(o)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3
    return o
def cyl(a,b,r,m,n=20):
    a,b=Vector(a),Vector(b); bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=(b-a).length,vertices=n,location=(a+b)/2,rotation=(b-a).to_track_quat('Z','Y').to_euler()); o=bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
pm=lambda n,c,r,**k: bl.mat(n,color=c,rough=r,**k)
wall=pm('wall',(.62,.65,.66),.34); fl=pm('floor',(.34,.37,.38),.09,coat=.35); ce=pm('ceil',(.55,.57,.58),.9); rail=pm('rail',(.10,.22,.26),.35); door=pm('door',(.42,.48,.52),.35); bk=pm('bk',(.006,.006,.006),.6); seam=pm('seam',(.08,.09,.1),.7); st=pm('steel',(.5,.52,.55),.25,metal=1); dk=pm('dk',(.03,.032,.035),.4)
def bump(m,scale,s,rough=None):
    N=m.node_tree.nodes; L=m.node_tree.links; p=next(n for n in N if n.type=='BSDF_PRINCIPLED'); g=N.new('ShaderNodeNewGeometry'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=6; L.new(g.outputs['Position'],n.inputs['Vector']); b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=s; b.inputs['Distance'].default_value=.004; L.new(n.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal'])
    if rough: n2=N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=1.7; n2.inputs['Detail'].default_value=8; n2.inputs['Roughness'].default_value=.7; L.new(g.outputs['Position'],n2.inputs['Vector']); r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=.35; r.inputs[2].default_value=.7; r.inputs[3].default_value=rough[0]; r.inputs[4].default_value=rough[1]; L.new(n2.outputs[0],r.inputs[0]); L.new(r.outputs[0],p.inputs['Roughness'])
bump(wall,60,.05,(.28,.45)); bump(fl,14,.02,(.05,.20))
S,T=4.3,3.75; box(-S-.1,-S,-8,26,0,T,wall); box(S,S+.1,-8,26,0,T,wall); box(-S,S,-8,26,-.1,0,fl); box(-S,S,-8,26,T,T+.1,ce); box(-S,S,26,26.1,0,T,bk); box(-S,S,-8.1,-8,0,T,bk)
for s in(-1,1):
    f=lambda a,b,y0,y1,z0,z1,m,bv=0: box(min(s*(S-a),s*(S-b)),max(s*(S-a),s*(S-b)),y0,y1,z0,z1,m,bv)
    f(.0,.05,-8,26,.86,1.0,rail,.012); f(0,.014,-8,26,0,.13,rail)
    for y in np.arange(-7,26,1.4): f(0,.003,y,y+.007,.13,T,seam)
    for y in((3.4,9.4,15.) if s>0 else(5.2,11.5,17.)): f(-.02,.045,y-.07,y+1.9,0,2.3,st,.01); f(-.02,.05,y,y+.9,0,2.22,door,.006); f(-.02,.05,y+.92,y+1.82,0,2.22,door,.006)
    for y in(3.,9.,15.,21.): cyl((s*3.0,y,0),(s*3.0,y,T),.27,wall,48); cyl((s*3.0,y,0),(s*3.0,y,.14),.285,rail,48)
for y in np.arange(-7.6,26,1.2): box(-S,S,y,y+.01,T-.004,T,seam)
for x in np.arange(-3.6,4,1.2): box(x-.005,x+.005,-8,26,T-.004,T,seam)
for y in np.arange(-7,26,1.2): box(-S,S,y,y+.004,0,.0006,seam)
for x in np.arange(-3.6,4,1.2): box(x-.002,x+.002,-8,26,0,.0006,seam)
# вывеска
def em(n,c,s): m=bl.mat(n,color=(.0,.0,.0)); p=next(q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED'); p.inputs['Emission Color'].default_value=(*c,1); p.inputs['Emission Strength'].default_value=s; return m
font=bpy.data.fonts.load('//golos700.ttf' if 0 else __import__('os').path.abspath('golos700.ttf')); SY=1.5; LET=[]
def text(s,size,x,y,z,m,ext=.035,bev=.008,align='LEFT'):
    c=bpy.data.curves.new('t','FONT'); c.body=s; c.font=font; c.size=size; c.extrude=ext; c.bevel_depth=bev; c.bevel_resolution=2; c.align_x=align; c.space_character=1.04; o=bpy.data.objects.new('t',c); col.objects.link(o); o.rotation_euler=(math.pi/2,0,0); o.location=(x,y,z); c.materials.append(m); bpy.context.view_layer.update(); return o
LIT=[em('e0',(1,0,0),5.2),em('e1',(0,1,0),5.2),em('e2',(0,0,1),5.2)]; off=pm('off',(.5,.5,.5),.3)
parts=['infecti.','on','line']; size=1.16; tot=text(''.join(parts),size,0,SY,0,off); w_=tot.dimensions.x; bpy.data.objects.remove(tot); x=-w_/2
SZ=2.44
for i,p in enumerate(parts):
    pre=text(''.join(parts[:i])+'|',size,0,SY,0,off); bar=text('|',size,0,SY,0,off); adv=pre.dimensions.x-bar.dimensions.x if i else 0; [bpy.data.objects.remove(q) for q in(pre,bar)]
    LET.append(text(p,size,-w_/2+adv,SY,SZ,LIT[i]))
print('вывеска',w_)
box(-w_/2-.1,w_/2+.1,SY+.05,SY+.085,SZ-.075,SZ-.035,dk,.006); box(-w_/2-.1,w_/2+.1,SY+.05,SY+.085,SZ+.62,SZ+.655,dk,.006)
for x in(-w_/2+.3,-1.,1.,w_/2-.3): cyl((x,SY+.067,SZ-.05),(x,SY+.067,T),.008,st)
# указатель на стойке слева: строки меню
PX,PY=-2.43,-.35
if 1:
    box(PX-.9,PX+.9,PY,PY+.09,.98,1.86,dk,.012); cyl((PX-.8,PY+.05,0),(PX-.8,PY+.05,1),.022,st); cyl((PX+.8,PY+.05,0),(PX+.8,PY+.05,1),.022,st); box(PX-1.0,PX-.6,PY-.2,PY+.3,0,.02,st,.005); box(PX+.6,PX+1.0,PY-.2,PY+.3,0,.02,st,.005)
# люди и чудовище
def arms(O,k):   # руки вдоль тела: поворот в плече, плавно, вместе с рукавом
    r=np.random.default_rng(k); A=[math.radians(r.uniform(33,40)),math.radians(r.uniform(33,40))]; hd=r.uniform(-.25,.25); fw=[r.uniform(-.05,.16) for _ in A]
    for o in O:
        if not o or o.type!='MESH': continue
        M=np.array(o.matrix_basis); n=len(o.data.vertices); v=np.empty(n*3); o.data.vertices.foreach_get('co',v); v=v.reshape(-1,3)@M[:3,:3].T+M[:3,3]
        for s_,a,g in((1,A[0],fw[0]),(-1,A[1],fw[1])):
            px,pz=.175*s_,1.43; x,z=(v[:,0]-px)*s_,v[:,2]-pz; t=x*.72-z*.69; q=np.abs(x*.69+z*.72); w=np.clip((t+.01)/.15,0,1); w=w*w*(3-2*w)*np.clip((.27-q)/.08,0,1)*(x>-.03)*np.clip((v[:,2]-.62)/.05,0,1); an=w*a; ca,sa=np.cos(an),np.sin(an); nx=x*ca+z*sa; nz=-x*sa+z*ca; v[:,0]=px+nx*s_; v[:,2]=pz+nz; v[:,1]-=g*w*np.clip(t,0,1)
        h=np.clip((v[:,2]-1.50)/.06,0,1)*hd; c_,s__=np.cos(h),np.sin(h); vx,vy=v[:,0].copy(),v[:,1].copy(); v[:,0]=vx*c_-vy*s__; v[:,1]=vx*s__+vy*c_
        Mi=np.linalg.inv(M); v=v@Mi[:3,:3].T+Mi[:3,3]; o.data.vertices.foreach_set('co',v.ravel().astype('f4')); o.data.update()
def bring(f,x,y,a=0,z=0,lie=None,sc_=1):
    with bpy.data.libraries.load(f'out/{f}.blend') as(a_,b_): b_.objects=a_.objects
    E=bpy.data.objects.new('root',None); col.objects.link(E)
    if f[0]=='p': arms(b_.objects,hash(f+str(x))%97)
    for mt in {m for o in b_.objects if o and o.type=='MESH' for m in o.data.materials if m and m.use_nodes}:
        for nd in mt.node_tree.nodes:
            if nd.type=='BSDF_PRINCIPLED': nd.inputs['Emission Strength'].default_value=0
    for o in b_.objects:
        if o and o.type in('MESH','CURVE'): col.objects.link(o); o.parent=E if not o.parent else o.parent
    E.location=(x,y,z); E.rotation_euler=(lie or 0,0,math.radians(a)); E.scale=(sc_,)*3; return E
blood=pm('blood',(.055,.001,.001),.06,coat=.6)
def pool(x,y,r,k):
    g=np.random.default_rng(k); n=90; t=np.linspace(0,2*np.pi,n,endpoint=False); R=r*(1+sum(g.uniform(.04,.16)*np.sin(t*m+g.uniform(0,6.3)) for m in(2,3,5,7,11))); V=[(x,y,.0035)]+[(x+R[i]*math.cos(t[i])*1.25,y+R[i]*math.sin(t[i]),.0008) for i in range(n)]; me=bpy.data.meshes.new('pool'); me.from_pydata(V,[],[(0,i+1,(i+1)%n+1) for i in range(n)]); me.materials.append(blood); o=bpy.data.objects.new('room',me); col.objects.link(o); [setattr(p,'use_smooth',True) for p in me.polygons]
G={'a':[('p33',-.05,2.1,-3),('p32',-1.0,3.0,8),('p31',.95,2.9,-8),('p34',2.0,3.6,-16),('p35',.42,4.3,4),('p31',-.62,4.9,10),('p33',1.5,5.1,-6),('p32',2.35,6.2,-12),('p34',-1.75,5.6,12)],
 'b':[('p33',-.05,2.1,-3),('p34',2.0,3.6,-16),('p31',-.62,4.9,10),('p32',2.35,6.2,-12),('m23',.62,6.4,4)],
 'c':[('m23',.45,2.2,-2)],'d':[('m23',.72,-3.66,4)],'z':[]}[ST]
for q in G: bring(*q)
if ST in 'cd':
    for f,x,y,a in(('p31',-1.35,2.6,65),('p33',1.75,1.0,-70),('p34',1.9,4.9,20)): bring(f,x,y,a,.17,-math.pi/2); pool(x+.3*(1 if a<0 else -1),y-.25,.62,int(y*10))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[1].default_value=0
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SPP; sc.cycles.max_bounces=6; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.03; sc.cycles.use_denoising=True; sc.cycles.sample_clamp_indirect=3
c=bpy.data.cameras.new('c'); c.lens=24; o=bpy.data.objects.new('c',c); o.location=(0,-5.,1.45); o.rotation_euler=(Vector((0,8,1.62))-o.location).to_track_quat('-Z','Y').to_euler(); col.objects.link(o); sc.camera=o
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_depth='16'; sc.view_settings.view_transform='Standard'
from bpy_extras.object_utils import world_to_camera_view as wv
bpy.context.view_layer.update(); P=lambda x,y,z:[round(v,4) for v in wv(sc,o,Vector((x,y,z)))[:2]]; print('имя',P(-w_/2,SY,SZ),P(w_/2,SY,SZ+.85),'указатель',P(PX-.9,PY,.98),P(PX+.9,PY,1.86))
def shot(tag): sc.render.filepath=f'{OUT}sg-{ST}-{tag}.exr'; t=time.time(); bpy.ops.render.render(write_still=True); print(ST,tag,round(time.time()-t,1),flush=True)
if 'l' in ONLY: shot('l')
if 'a' in ONLY:
    for m in LIT: next(q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED').inputs['Emission Strength'].default_value=0; next(q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED').inputs['Base Color'].default_value=(.5,.5,.5,1)
    bg.inputs[0].default_value=(1,1,1,1); bg.inputs[1].default_value=1; sc.cycles.max_bounces=1; sc.cycles.samples=max(16,SPP//3)
    for q in list(sc.objects):   # свет неба должен попасть внутрь: стены и потолок пропускают его, но видны камере
        if q.name.startswith('room'): q.visible_diffuse=False; q.visible_shadow=False; q.visible_glossy=False
    shot('a')
if 'n' in ONLY:
    m=bpy.data.materials.new('N'); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; N.clear(); e=N.new('ShaderNodeEmission'); g=N.new('ShaderNodeNewGeometry'); cd=N.new('ShaderNodeCameraData'); ou=N.new('ShaderNodeOutputMaterial'); tr=N.new('ShaderNodeVectorTransform'); tr.vector_type='NORMAL'; tr.convert_from='WORLD'; tr.convert_to='CAMERA'; L.new(g.outputs['Normal'],tr.inputs[0]); sp=N.new('ShaderNodeSeparateXYZ'); L.new(tr.outputs[0],sp.inputs[0]); cb=N.new('ShaderNodeCombineXYZ')
    for i in(0,1): a=N.new('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; a.inputs[1].default_value=.5; a.inputs[2].default_value=.5; L.new(sp.outputs[i],a.inputs[0]); L.new(a.outputs[0],cb.inputs[i])
    dv=N.new('ShaderNodeMath'); dv.operation='DIVIDE'; dv.inputs[0].default_value=1; L.new(cd.outputs['View Z Depth'],dv.inputs[1]); L.new(dv.outputs[0],cb.inputs[2]); L.new(cb.outputs[0],e.inputs[0]); L.new(e.outputs[0],ou.inputs[0]); bpy.context.view_layer.material_override=m; sc.cycles.use_denoising=False; sc.cycles.samples=4; sc.cycles.use_adaptive_sampling=False; shot('n')
