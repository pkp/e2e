# Prints what differs between two runs of i0101.js once ids, scratch tags and counts of the install are masked.
# python3 diff.py <dir of the facts files> <run a> <run b> [part]
import json,re,sys,glob,os
d,a,b=sys.argv[1:4]; only=sys.argv[4] if len(sys.argv)>4 else ''
def norm(s):
    s=re.sub(r'i21[a-z]+\d*cci0101[a-z0-9]{6,8}','<t>',s)
    s=re.sub(r'iN[A-Za-z0-9]*','<t>',s)
    return re.sub(r'\d{2,}','#',s)
def flat(x,p='',o=None):
    o={} if o is None else o
    if isinstance(x,dict):
        for k,v in x.items(): flat(v,p+'.'+k,o)
    elif isinstance(x,list):
        for i,v in enumerate(x): flat(v,p+'.%d'%i,o)
    else: o[p]=norm(json.dumps(x,ensure_ascii=False))
    return o
for f in sorted(glob.glob(f'{d}/facts-{only}*-{a}-*.json')):
    g=f.replace(f'-{a}-',f'-{b}-')
    if not os.path.exists(g): print('only',a,os.path.basename(f)); continue
    x,y=flat(json.load(open(f))),flat(json.load(open(g)))
    bad=[k for k in sorted(set(x)|set(y)) if x.get(k)!=y.get(k) and not re.search(r'\.(id|pub)$',k)]
    print('==',os.path.basename(f),len(bad))
    for k in bad[:40]: print('  ',k,'\n      ',str(x.get(k))[:230],'\n      ',str(y.get(k))[:230])
