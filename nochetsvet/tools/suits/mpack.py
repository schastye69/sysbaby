# чудовища -> файлы игры. mpack.py <папка own> <имя=id,...>
import sys,numpy as np,base64,json,os; from PIL import Image
GO=os.path.dirname(os.path.abspath(__file__))+'/game/'; OUT=sys.argv[1]
for a in sys.argv[2:]:
    name,i=a.split('='); z=np.load(GO+f'{i}-m.npz'); I=z['i'].reshape(-1,3); f=I.ravel()
    _,first=np.unique(f,return_index=True); order=f[np.sort(first)]; rank=np.full(len(z['p']),-1); rank[order]=np.arange(len(order)); I=rank[I]; g=lambda k:z[k][order]   # соседние точки лежат рядом, лишних нет
    p=g('p'); lo=p.min(0); s=p.max(0)-lo; b8=lambda a: np.round(np.clip(a,-1,1)*127).astype(np.int8); n=g('n'); n=n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9); uv=g('uv').copy(); uv[:,1]=uv[:,1]
    d=b''.join([np.round((p-lo)/s*65535).astype('<u2').tobytes(),np.round(np.clip(uv,0,1)*65535).astype('<u2').tobytes(),b8(n).tobytes(),b8(g('t')).tobytes(),g('si').astype(np.uint8).tobytes(),g('sw').astype(np.uint8).tobytes(),np.round(np.clip(g('x'),0,1)*255).astype(np.uint8).tobytes(),I.astype('<u2').tobytes()])
    o=dict(n=len(p),t=len(I),lo=[round(float(x),5) for x in lo],s=[round(float(x),5) for x in s],x=1,head=int(z['head']),gape=round(float(z['gape']),4),piv=[float(x) for x in z['piv']],d=base64.b64encode(d).decode())
    open(OUT+f'/{name}.js','w').write('// Сетка чудовища в покое: вершины, нормали, касательные, развёртка, кости, челюсть (tools/suits)\nexport default '+json.dumps(o,separators=(',',':'))+';\n')
    Image.open(GO+f'{i}-c.png').convert('RGB').save(OUT+f'/{name}-c.webp',quality=86,method=6); Image.open(GO+f'{i}-d.png').convert('L').convert('RGB').save(OUT+f'/{name}-d.webp',quality=84,method=6)
    print(name,[round(os.path.getsize(OUT+f'/{name}{e}')/1024) for e in('.js','-c.webp','-d.webp')],o['n'],o['t'],o['head'])
