# «Стекло»: больничный коридор за окном. Каждый свет снят отдельно: в игре их складывают, как складывается настоящий свет. glassr.py ID место W H spp
import sys,os,math,time,bpy,bl,numpy as np; from mathutils import Vector
OUT='../menu/r/'; ID,POS,W,H,SPP=int(sys.argv[1]),sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]); t0=time.time()
AT={'far':(.1,6.4,0,0),'mid':(.2,.1,0,5),'near':(.56,-3.24,-.02,-8),'none':(0,0,0,0)}
if POS=='none': bl.clear()
else: bpy.ops.wm.open_mainfile(filepath=f'out/m{ID}.blend')
sc=bpy.context.scene; col=sc.collection
if POS!='none':
    x,y,z,a=AT[POS]; E=bpy.data.objects.new('root',None); col.objects.link(E)
    for o in list(sc.objects):
        if o.type=='MESH': o.parent=E
    E.location=(x,y,z); E.rotation_euler=(0,0,math.radians(a))
def box(x0,x1,y0,y1,z0,z1,m,bev=0):
    V=[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]; me=bpy.data.meshes.new('b'); me.from_pydata(V,[],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]); me.materials.append(m); o=bpy.data.objects.new('room',me); col.objects.link(o)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3
    return o
def cyl(a,b,r,m):
    a,b=Vector(a),Vector(b); bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=(b-a).length,vertices=20,location=(a+b)/2,rotation=(b-a).to_track_quat('Z','Y').to_euler()); o=bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
def pm(n,c,r,**k): return bl.mat(n,color=c,rough=r,**k)
wall=pm('wall',(.62,.65,.66),.34); fl=pm('floor',(.36,.39,.40),.09,coat=.35); ce=pm('ceil',(.6,.62,.63),.9); rail=pm('rail',(.10,.22,.26),.35); door=pm('door',(.42,.48,.52),.35); bk=pm('bk',(.006,.006,.006),.6); seam=pm('seam',(.08,.09,.1),.7); st=pm('steel',(.55,.57,.6),.22,metal=1); mat_=pm('mattress',(.05,.13,.16),.4); sheet=pm('sheet',(.7,.72,.72),.85); rub=pm('rub',(.015,.015,.016),.6)
def bump(m,scale,st_,rough=None):
    N=m.node_tree.nodes; L=m.node_tree.links; p=next(n for n in N if n.type=='BSDF_PRINCIPLED'); g=N.new('ShaderNodeNewGeometry'); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=6; L.new(g.outputs['Position'],n.inputs['Vector']); b=N.new('ShaderNodeBump'); b.inputs['Strength'].default_value=st_; b.inputs['Distance'].default_value=.004; L.new(n.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal'])
    if rough: n2=N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=2.3; n2.inputs['Detail'].default_value=8; n2.inputs['Roughness'].default_value=.7; L.new(g.outputs['Position'],n2.inputs['Vector']); r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=.35; r.inputs[2].default_value=.7; r.inputs[3].default_value=rough[0]; r.inputs[4].default_value=rough[1]; L.new(n2.outputs[0],r.inputs[0]); L.new(r.outputs[0],p.inputs['Roughness'])
bump(wall,60,.05,(.28,.45)); bump(fl,14,.03,(.05,.2))
# след по полу: туда, откуда оно пришло
def smear(m):
    N=m.node_tree.nodes; L=m.node_tree.links; p=next(n for n in N if n.type=='BSDF_PRINCIPLED'); g=N.new('ShaderNodeNewGeometry'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(7,.55,1); L.new(g.outputs['Position'],mp.inputs['Vector']); n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1; n.inputs['Detail'].default_value=9; n.inputs['Roughness'].default_value=.62; L.new(mp.outputs[0],n.inputs['Vector'])
    s=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'],s.inputs[0]); w=N.new('ShaderNodeMath'); w.operation='MULTIPLY_ADD'; L.new(s.outputs[1],w.inputs[0]); w.inputs[1].default_value=.11; w.inputs[2].default_value=-.55; sn=N.new('ShaderNodeMath'); sn.operation='SINE'; L.new(s.outputs[1],sn.inputs[0]); d=N.new('ShaderNodeMath'); d.operation='MULTIPLY_ADD'; L.new(sn.outputs[0],d.inputs[0]); d.inputs[1].default_value=.12; d.inputs[2].default_value=.22; e=N.new('ShaderNodeMath'); e.operation='ADD'; L.new(s.outputs[0],e.inputs[0]); L.new(d.outputs[0],e.inputs[1]); ab=N.new('ShaderNodeMath'); ab.operation='ABSOLUTE'; L.new(e.outputs[0],ab.inputs[0]); r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=.05; r.inputs[2].default_value=.34; r.inputs[3].default_value=.24; r.inputs[4].default_value=-.3; L.new(ab.outputs[0],r.inputs[0]); q=N.new('ShaderNodeMath'); q.operation='ADD'; L.new(n.outputs[0],q.inputs[0]); L.new(r.outputs[0],q.inputs[1]); k=N.new('ShaderNodeMapRange'); k.inputs[1].default_value=.58; k.inputs[2].default_value=.68; L.new(q.outputs[0],k.inputs[0])
    x=N.new('ShaderNodeMix'); x.data_type='RGBA'; L.new(k.outputs[0],x.inputs[0]); x.inputs[6].default_value=p.inputs['Base Color'].default_value; x.inputs[7].default_value=(.16,.002,.002,1); L.new(x.outputs[2],p.inputs['Base Color'])
smear(fl); S=1.55
box(-S-.1,-S,-6,18,0,2.9,wall); box(S,S+.1,-6,18,0,2.9,wall); box(-S,S,-6,18,-.1,0,fl); box(-S,S,-6,18,2.9,3.0,ce); box(-S,S,18,18.1,0,2.9,bk); box(-S,S,-6.1,-6,0,2.9,bk)
for s in (-1,1):
    f=lambda a,b,y0,y1,z0,z1,m,bv=0: box(min(s*(S-a),s*(S-b)),max(s*(S-a),s*(S-b)),y0,y1,z0,z1,m,bv)
    f(.0,.05,-6,18,.86,1.0,rail,.012); f(0,.014,-6,18,0,.13,rail); f(0,.002,-6,18,1.9,1.906,seam)
    for y in np.arange(-5.2,18,1.2): f(0,.002,y,y+.006,.13,2.9,seam)
    for y in ((-1.6,4.2,9.6) if s>0 else (1.0,6.8,12.4)):
        f(-.02,.045,y-.07,y+1.27,0,2.2,st,.01); f(-.02,.05,y,y+1.2,0,2.12,door if y!=6.8 else bk,.006); f(.05,.056,y+.78,y+.98,1.15,1.75,bk); cyl((s*(S-.1),y+.14,1.02),(s*(S-.1),y+.3,1.02),.011,st)
for y in np.arange(-5.4,18,.6): box(-S,S,y,y+.008,2.896,2.9,seam)
for x in (-.9,.9): box(x-.004,x+.004,-6,18,2.896,2.9,seam)
# каталка у левой стены, капельница
g=(-1.05,4.9); [cyl((g[0]+a,g[1]+b,.1),(g[0]+a,g[1]+b,.62),.016,st) for a in(-.3,.3) for b in(-.8,.8)]; [cyl((g[0]+a,g[1]-.95,.62),(g[0]+a,g[1]+.95,.62),.018,st) for a in(-.33,.33)]; box(g[0]-.31,g[0]+.31,g[1]-.93,g[1]+.93,.63,.75,mat_,.04); box(g[0]-.33,g[0]+.33,g[1]-.5,g[1]+.9,.745,.765,sheet,.01); box(g[0]-.345,g[0]-.33,g[1]-.45,g[1]+.85,.28,.76,sheet,.003); box(g[0]+.33,g[0]+.345,g[1]-.35,g[1]+.8,.35,.76,sheet,.003)
for a in(-.3,.3):
    for b in(-.8,.8): cyl((g[0]+a-.015,g[1]+b,.07),(g[0]+a+.015,g[1]+b,.07),.065,rub)
cyl((1.2,1.9,.05),(1.2,1.9,1.95),.011,st); cyl((1.08,1.9,1.95),(1.32,1.9,1.95),.006,st); [cyl((1.2,1.9,.07),(1.2+.26*math.cos(k),1.9+.26*math.sin(k),.05),.011,st) for k in np.arange(0,6.2,1.2566)]; box(1.06,1.16,1.885,1.915,1.66,1.9,pm('bag',(.5,.55,.55),.15),.012); cyl((1.11,1.9,1.66),(1.16,1.9,.9),.003,pm('tube',(.5,.5,.5),.2))
WH,RD=[],[]
def em(n,c,s): m=bl.mat(n,color=(0,0,0)); p=next(q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED'); p.inputs['Emission Color'].default_value=(*c,1); p.inputs['Emission Strength'].default_value=s; return m
def area(x,y,z,e,c,w,l,G,r=None):
    d=bpy.data.lights.new('l','AREA'); d.shape='RECTANGLE'; d.size=w; d.size_y=l; d.energy=e; d.color=c; o=bpy.data.objects.new('l',d); o.location=(x,y,z); o.rotation_euler=r or (0,0,0); col.objects.link(o); G.append(o)
ew=em('ew',(.86,.95,1),9)
for y,e in ((-4.4,34),(-1.2,50),(2.4,60),(6.2,60),(10.,50),(14.,34)): area(0,y,2.87,e,(.84,.94,1),.2,1.5,WH); WH.append(box(-.1,.1,y-.75,y+.75,2.872,2.878,ew)); box(-.115,.115,y-.765,y+.765,2.878,2.9,st)
er=em('er',(1,.03,.015),30)
for (x,y,s) in ((-S+.06,8.9,1),(S-.06,3.4,-1),(-S+.06,-2.2,1)):
    d=bpy.data.lights.new('r','POINT'); d.energy=26 if y>0 else 15; d.color=(1,.035,.02); d.shadow_soft_size=.05; o=bpy.data.objects.new('r',d); o.location=(x+.07*s,y,2.45); col.objects.link(o); RD.append(o); RD.append(box(x-.03,x+.03,y-.09,y+.09,2.4,2.5,er,.01))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[1].default_value=0
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SPP; sc.cycles.max_bounces=8; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.02; sc.cycles.use_denoising=True; sc.cycles.sample_clamp_indirect=4
c=bpy.data.cameras.new('c'); c.lens=23; c.dof.use_dof=False; o=bpy.data.objects.new('c',c); o.location=(.12,-4.15,1.42); o.rotation_euler=(Vector((.0,8,1.18))-o.location).to_track_quat('-Z','Y').to_euler(); col.objects.link(o); sc.camera=o
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.resolution_percentage=100; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_depth='16'; sc.view_settings.view_transform='Standard'
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); dw,dh=400,int(400*H/W); M=o.matrix_world; f=c.lens/c.sensor_width; Z=np.zeros((dh,dw),np.float32); org=M.translation
for j in range(dh):
    for i in range(dw):
        d=M.to_3x3()@Vector(((i+.5)/dw-.5,-((j+.5)/dh-.5)*H/W,-f)).normalized(); hit=sc.ray_cast(dg,org,d); Z[j,i]=(hit[1]-org).length*abs(d.dot(M.to_3x3()@Vector((0,0,-1)))) if hit[0] else 30
np.save(f'{OUT}{POS}{ID if POS!="none" else ""}-z.npy',Z)
for tag,on,off in (('w',WH,RD),('r',RD,WH)):
    for q in on: q.hide_render=False
    for q in off: q.hide_render=True
    sc.render.filepath=f'{OUT}{POS}{ID if POS!="none" else ""}-{tag}.exr'; t=time.time(); bpy.ops.render.render(write_still=True); print(POS,tag,round(time.time()-t,1),flush=True)
