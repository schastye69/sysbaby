# patch32: герои из листов поз (patch30/31) убраны из сборки; все 3D-модели людей темнее.
# CHAR_K — общий множитель света на фигурах: общий свет сцены, луна, свет фонарей и контур.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch32' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)
R("/*TUNE-END*/","""/* patch32 */var CHAR_K=.3;
/*TUNE-END*/""")
R("const hemi=new THREE.HemisphereLight(0x56607a,0x2a2018,.3);","const hemi=new THREE.HemisphereLight(0x56607a,0x2a2018,.3*(O.charK??1));")
R("const moon=new THREE.DirectionalLight(0xaebdf0,1.1);","const moon=new THREE.DirectionalLight(0xaebdf0,1.1*(O.charK??1));")
R("bg,v:{anat:1,skinK:.22,headK:.4},ambK:.06,","bg,v:{anat:1,skinK:.22,headK:.4},charK:CHAR_K,gain:CHAR_K,ambK:.06,")
open(P,'w').write(s);print('patched',len(s))
