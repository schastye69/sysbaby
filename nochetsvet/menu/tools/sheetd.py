# рельеф того, что под тканью: расстояние до лица спереди, метры. Второй снимок тот же, но без рта внутри (для спокойного лица)
import bpy,numpy as np,sys; from mathutils import Vector; from mathutils.bvhtree import BVHTree
bpy.ops.wm.open_mainfile(filepath='out/m24.blend'); dg=bpy.context.evaluated_depsgraph_get(); V=[];F=[]
for n in('body','teeth','teeth.001','eyes','tongue'):
    o=bpy.data.objects[n].evaluated_get(dg); m=o.to_mesh(); k=len(V); V+=[o.matrix_world@v.co for v in m.vertices]; F+=[[i+k for i in p.vertices] for p in m.polygons]
E=np.array([bpy.data.objects['eyes'].evaluated_get(dg).matrix_world@v.co for v in bpy.data.objects['eyes'].data.vertices]); print('глаза',E.mean(0))
# два глаза: линия между ними даёт наклон головы
L=E[E[:,0]<np.median(E[:,0])].mean(0); R=E[E[:,0]>=np.median(E[:,0])].mean(0); print(L,R); c=Vector((L+R)/2); sx=Vector(R-L).normalized()
T=np.array([v.co for v in bpy.data.objects['teeth.001'].data.vertices]).mean(0); dn=(Vector(T)-c); dn-=sx*dn.dot(sx); up=(-dn).normalized(); fw=sx.cross(up).normalized()   # вперёд из лица
if fw.y>0: fw=-fw
# чуть поднять взгляд: лицо смотрит прямо в ткань
B=BVHTree.FromPolygons(V,F); N=int(sys.argv[1]); H=.40; W=.32; w=int(N*W/H); D=np.full((N,w),-1.,'f4'); cy=-.045
for j in range(N):
    for i in range(w):
        p=c+sx*((i+.5)/w-.5)*W+up*(-((j+.5)/N-.5)*H+cy)+fw*.35; h=B.ray_cast(p,-fw,.62)
        if h[0]: D[j,i]=.35-h[3]
np.save('../menu/r/face.npy',D); m=D>-1; print(D[m].min(),D[m].max())
from PIL import Image; Image.fromarray((np.clip((D+.12)/.20,0,1)*255).astype('uint8')).save('../am/g.png')
