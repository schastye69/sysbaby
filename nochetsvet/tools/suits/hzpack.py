# сетки и карты пяти костюмов -> файлы игры. hzpack.py <папка own> <номер=id,...>
import sys,numpy as np,base64,json,os; from PIL import Image
GO=os.path.dirname(os.path.abspath(__file__))+'/game/'; OUT=sys.argv[1]
def pack(z,col):
    p=z['p']; lo=p.min(0); s=(p.max(0)-lo); q=np.round((p-lo)/s*65535).astype('<u2'); uv=np.round(np.clip(z['uv'],0,1)*65535).astype('<u2'); n=z['n']/np.linalg.norm(z['n'],axis=1,keepdims=True); b8=lambda a: np.round(np.clip(a,-1,1)*127).astype(np.int8)
    # вершины в том порядке, в каком их зовут грани: соседние лежат рядом
    parts=[q.tobytes(),uv.tobytes(),b8(n).tobytes(),b8(z['t']).tobytes(),z['si'].tobytes(),z['sw'].tobytes()]
    if col: parts.append(np.round(np.clip(z['c'],0,1)*255).astype(np.uint8).tobytes())
    i=z['i'].astype('<u2'); parts.append(i.tobytes()); return dict(n=len(p),t=len(i)//3,lo=[round(float(x),5) for x in lo],s=[round(float(x),5) for x in s],c=int(col)),b''.join(parts)
tot=0
for a in sys.argv[2:]:
    name,i=a.split('='); R=[]; D=[]
    for k,c in(('near',False),('far',True)): h,d=pack(np.load(GO+f'{i}-{k}.npz'),c); R.append(h); D.append(base64.b64encode(d).decode())
    f=OUT+f'/{name}.js'; open(f,'w').write('// Сетки костюма: вершины, нормали, касательные, развёртка, кости. Собраны из выкройки расчётом ткани (tools/suits)\nexport default '+json.dumps([dict(h,d=d) for h,d in zip(R,D)],separators=(',',':'))+';\n')
    Image.open(GO+f'{i}-c.png').convert('RGB').save(OUT+f'/{name}-c.webp',quality=86,method=6); Image.open(GO+f'{i}-d.png').convert('L').convert('RGB').save(OUT+f'/{name}-d.webp',quality=84,method=6)
    z=[os.path.getsize(OUT+f'/{name}{e}') for e in('.js','-c.webp','-d.webp')]; tot+=sum(z); print(name,[round(x/1024) for x in z],R[0]['n'],R[0]['t'],R[1]['n'],R[1]['t'])
print('всего КБ',tot//1024)
