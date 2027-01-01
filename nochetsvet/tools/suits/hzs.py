import sys,os; from PIL import Image
O='out/'; a=sys.argv[1]; ids=[int(x) for x in sys.argv[4:]]; W,H=380,600; T=sys.argv[2:4]; im=Image.new('RGB',(W*len(ids),H*len(T)))
for k,i in enumerate(ids):
    for j,t in enumerate(T):
        f=O+f'{t}{i}.png'
        if os.path.exists(f): im.paste(Image.open(f).convert('RGB').resize((W,H)),(k*W,j*H))
im.save(O+a)
