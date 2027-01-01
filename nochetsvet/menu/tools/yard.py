# Двор больницы для «Толпы»: сосны, мачта, скорая, ограда. Тот же свет и тот же угол, что у людей. yard.py пикс_на_метр spp
import bpy,bl,math,sys,time,random,json,numpy as np; from mathutils import Vector,Matrix
PM,SPP=float(sys.argv[1]),int(sys.argv[2]); OUT='../menu/r/'; bl.clear(); sc=bpy.context.scene; col=sc.collection; TH=math.radians(42)
def pr(n,c,ro=.6,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=ro
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
needle=pr('needle',(.012,.026,.016),.75); needle2=pr('needle2',(.020,.036,.020),.75); bark=pr('bark',(.045,.030,.022),.9); snow=pr('snow',(.80,.83,.88),.8); white=pr('white',(.70,.72,.74),.25,Coat_Weight=.6); red=pr('red',(.42,.012,.012),.25); glass=pr('glass',(.008,.011,.015),.05); rub=pr('rub',(.012,.012,.013),.8); steel=pr('steel',(.33,.34,.36),.4,Metallic=.9); blue=pr('blue',(.02,.10,.75),.1); lamp=pr('lamp',(1,1,1),.3,Emission_Color=(1,1,1,1),Emission_Strength=6.); dark=pr('dark',(.05,.055,.06),.5)
def mesh(name,V,F,M,mats,smooth=False):
    me=bpy.data.meshes.new(name); me.from_pydata(V,[],F); [me.materials.append(m) for m in mats]; me.polygons.foreach_set('material_index',M); me.polygons.foreach_set('use_smooth',[smooth]*len(F)); me.update(); o=bpy.data.objects.new(name,me); col.objects.link(o); return o
def pine(at,h,seed):
    r=random.Random(seed); V,F,M=[],[],[]
    def quad(a,b,w,n,m):  # узкий лист вдоль ab
        d=(b-a); s=d.cross(n).normalized()*w; i=len(V); V.extend([tuple(a-s),tuple(a+s),tuple(b+s*.15),tuple(b-s*.15)]); F.append((i,i+1,i+2,i+3)); M.append(m)
    lean=Vector((r.uniform(-.03,.03),r.uniform(-.03,.03),1)); 
    for k in range(7):
        a,b=k/7*h,(k+1)/7*h; ra,rb=.16*(1-k/7)*h/10+.02,.16*(1-(k+1)/7)*h/10+.015
        for j in range(8):
            t0,t1=j/8*6.283,(j+1)/8*6.283; i=len(V); V.extend([tuple(lean*a+Vector((ra*math.cos(t0),ra*math.sin(t0),0))),tuple(lean*a+Vector((ra*math.cos(t1),ra*math.sin(t1),0))),tuple(lean*b+Vector((rb*math.cos(t1),rb*math.sin(t1),0))),tuple(lean*b+Vector((rb*math.cos(t0),rb*math.sin(t0),0)))]); F.append((i,i+1,i+2,i+3)); M.append(2)
    z=h*.10
    while z<h*.985:
        f=1-(z-h*.10)/(h*.9); L=(.27*h)*(f**.85)*r.uniform(.82,1.1)+.12; n=max(5,int(5+8*f)); ph=r.uniform(0,6.28)
        for j in range(n):
            a=ph+j/n*6.283+r.uniform(-.22,.22); l=L*r.uniform(.70,1.12); dr=Vector((math.cos(a),math.sin(a),0)); base=lean*z; P=[]; S=max(4,int(l*5))
            for q in range(S+1): u=q/S; P.append(base+dr*(l*u)+Vector((0,0,l*(.10*u-.42*u*u+.10*u**4))))
            for q in range(S):
                p0,p1=P[q],P[q+1]; u=(q+.5)/S; side=Vector((-dr.y,dr.x,0)); wl=(.30*l*(1-u*.72)+.10)*(.55+.45*math.sin(min(1,u*3)*1.57))
                for sd in(-1,1):
                    for e in range(5):
                        c=p0.lerp(p1,(e+r.random())/5); tip=c+(side*sd*.9+dr*r.uniform(.45,.9)).normalized()*wl*r.uniform(.65,1.15)+Vector((0,0,-wl*r.uniform(.12,.42))); quad(c,tip,.030+.035*wl,Vector((r.uniform(-.3,.3),r.uniform(-.3,.3),1)).normalized(),0 if r.random()<.7 else 1)
                        if r.random()<.55*(.4+.6*u): up=Vector((0,0,.035)); quad(c.lerp(tip,.12)+up,c.lerp(tip,r.uniform(.6,.92))+up,.045+.06*wl,Vector((0,0,1)),3)
                if r.random()<.75: up=Vector((0,0,.055)); quad(p0+up,p1+up*.8,.07+.05*l*(1-u),Vector((0,0,1)),3)
        z+=h*.028*(.55+.75*f)*r.uniform(.85,1.15)
    o=mesh('pine',V,F,M,[needle,needle2,bark,snow]); o.location=at; return o
def box(at,s,m,bev=.03,rot=0,rx=0,pv=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,0)); o=bpy.context.object; o.data.transform(Matrix.Diagonal((*s,1))); o.data.materials.append(m)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3; o.data.polygons.foreach_set('use_smooth',[True]*6)
    o.rotation_euler=(rx,0,rot); o.location=at; return o
def cyl(a,b,r,m,n=16):
    a,b=Vector(a),Vector(b); bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=(b-a).length,location=(a+b)/2); o=bpy.context.object; o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler(); o.data.materials.append(m); return o
def group(fn,at,rz):
    B=set(sc.objects); fn(); e=bpy.data.objects.new('g',None); col.objects.link(e)
    for o in set(sc.objects)-B:
        if o!=e and o.parent is None: o.parent=e
    e.location=at; e.rotation_euler=(0,0,rz)
def van():  # скорая: длина 6.2, кузов, кабина, стёкла, полоса, мигалки, снег на крыше
    box((-.55,0,1.62),(4.1,2.1,2.15),white,.14); box((1.95,0,1.12),(1.75,2.0,1.15),white,.16); box((1.72,0,1.95),(1.15,1.86,.95),white,.26); box((2.28,0,1.98),(.16,1.62,.66),glass,.05,rx=0); 
    for s in(-1,1): box((1.72,s*.945,2.0),(.80,.03,.52),glass,.02); box((-.4,s*1.055,1.35),(5.0 if 0 else 3.9,.02,.30),red,.0); box((-.1,s*1.056,2.15),(.50,.02,.16),red,0); box((-.1,s*1.057,2.15),(.16,.02,.50),red,0); [(cyl((x,s*.86,.40),(x,s*1.08,.40),.40,rub,28),cyl((x,s*1.07,.40),(x,s*1.10,.40),.21,steel,20)) for x in(-1.65,1.85)]; box((2.84,s*.72,1.12),(.06,.34,.20),lamp,.03)
    box((-.55,0,2.72),(3.9,1.92,.13),snow,.06); box((2.45,.05,1.72),(.66,1.6,.08),snow,.04); box((1.42,0,2.56),(.34,1.5,.18),blue,.06); box((0,0,.34),(5.4,1.8,.16),dark,.02)
def mast():
    cyl((0,0,0),(0,0,13),.13,steel); box((0,0,.3),(.9,.9,.6),dark,.05); box((0,0,13),(3.0,.18,.18),steel,.02)
    for i in range(5): box((-1.2+.6*i,-.16,13.25),(.50,.20,.46),dark,.03,rx=-.5); box((-1.2+.6*i,-.27,13.17),(.42,.05,.38),lamp,.01,rx=-.5)
def fence():
    for i in range(5): cyl((-6+3*i,0,0),(-6+3*i,0,2.5),.05,steel,10); cyl((-6+3*i,0,2.5),(-6+3*i,-.35,2.95),.035,steel,8)
    for z in(.08,1.3,2.45): cyl((-6,0,z),(6,0,z),.03,steel,8)
    for i in range(121): cyl((-6+.1*i,0,.05),(-6+.1*i,0,2.45),.010,steel,5)
    for k,z in enumerate((2.62,2.78,2.93)): cyl((-6,-.10-.11*k,z),(6,-.10-.11*k,z),.018,steel,6)
    for i in range(24): box((-5.8+.5*i,0,.06),(.55,.5+.3*math.sin(i*2.1),.18),snow,.08)
# клетки: имя, ширина, высота клетки в метрах кадра, точка опоры от левого верхнего угла
IT=[('p1',9,13,4.5,10.6),('p2',9,13,4.5,10.6),('p3',7,10,3.5,8.2),('van',9,7,4.5,4.6),('van2',7,8,3.5,5.2),('mast',5,12.5,2.5,11.2)]
SH=len(sys.argv)>3
if SH: IT=[(i[0],23,14,4,3.2) for i in IT]
AW=sum(i[1] for i in IT)+.5*len(IT); AH=14 if SH else 13; x=-AW/2+.25; A={}
for n,w,h,ax,ay in IT:
    px,py=x+ax,AH/2-ay; at=Vector((px,py/math.cos(TH),0)); A[n]=[round((x+AW/2)/AW,5),0,round(w/AW,5),round(h/AH,5),w,h,ax,ay]
    if n[0]=='p': pine(at,{'p1':11.5,'p2':9.8,'p3':7.2}[n],{'p1':3,'p2':8,'p3':15}[n])
    elif n=='van': group(van,at,math.radians(14))
    elif n=='van2': group(van,at,math.radians(118))
    else: group(mast,at,math.radians(18))
    x+=w+.5
json.dump({'aw':AW,'ah':AH,'it':A},open(OUT+('yards.json' if SH else 'yard.json'),'w'))
sun=bpy.data.lights.new('s','SUN'); sun.energy=4.2; sun.angle=math.radians(1.6); so=bpy.data.objects.new('s',sun); col.objects.link(so); so.rotation_euler=Vector((.80,-.62,-.62)).to_track_quat('-Z','Y').to_euler()
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.8,.9,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.20
g=bpy.data.meshes.new('g'); g.from_pydata([(-150,-150,0),(150,-150,0),(150,150,0),(-150,150,0)],[],[(0,1,2,3)]); g.materials.append(pr('ground',(.8,.8,.8),.9)); go=bpy.data.objects.new('g',g); col.objects.link(go)
c=bpy.data.cameras.new('c'); c.type='ORTHO'; co=bpy.data.objects.new('c',c); col.objects.link(co); co.rotation_euler=(TH,0,0); co.location=Vector((0,-math.sin(TH),math.cos(TH)))*200; c.clip_end=600; sc.camera=co; W,H=round(AW*PM),round(AH*PM); c.ortho_scale=AW
sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=SPP; sc.cycles.use_denoising=True; sc.cycles.max_bounces=4; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_mode='RGBA'; sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'
go.visible_camera=SH
if SH:
    for o in sc.objects:
        if o!=go: o.visible_camera=False
sc.render.filepath=OUT+('yd-sh.exr' if SH else 'yd-man.exr'); q=time.time(); bpy.ops.render.render(write_still=True); print('тела',round(time.time()-q,1),W,H,flush=True)
