# patch21: настройка по просьбе — восстановление быстрее; на время проверки вещи покупаются и применяются без лимита, пока есть жетоны.
import sys
P='/home/user/sysbaby/tell-genesis/index.html'
s=open(P).read()
if 'patch21' in s:sys.exit('already patched')
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90])
    s=s.replace(a,b)

R("/*TUNE-END*/","""var INJ_K=1/3;         /* время восстановления после поражения: доля от формулы травмы (1 — как было) */
var SHOP_FREE=true;    /* временно, на проверку: лёд, пластырь, бинт можно брать снова и снова, пока есть жетоны; лёд — без окна 5 минут */
/*TUNE-END*/""")

JS=r"""
/* ---------- patch21: восстановление быстрее · покупки без лимита на время проверки ---------- */
{const _im=injMin;injMin=function(D,W,st){return _im(D,W,st)*INJ_K}}
function freeIt(k){return SHOP_FREE&&!!me.inj&&k!=='fix'&&k!=='pk'}
function freeCall(k,f){const j=me.inj,u=j.used[k],a=j.age;j.used[k]=false;if(k==='ice')j.age=0;try{return f()}finally{if(k==='ice')j.age=a;if(f.keep!==1&&j===me.inj&&!j.used[k])j.used[k]=u}}
{const _is=itemState;itemState=function(it){return freeIt(it.k)?freeCall(it.k,()=>_is(it)):_is(it)}}
{const _ui=useItem;useItem=function(k){if(!freeIt(k))return _ui(k);const j=me.inj,a=j.age;j.used[k]=false;if(k==='ice')j.age=0;_ui(k);if(me.inj===j&&k==='ice')j.age=a}}
"""
i=s.rfind('</script>');j=s.rfind('\n}',0,i)
assert i-j<8,repr(s[j:i])
s=s[:j]+JS+s[j:]
open(P,'w').write(s);print('patched',len(s))
