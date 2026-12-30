# XTEST pointer and keys: x.py click X Y | type TEXT | key KEYSYM | mod MOD KEY
import ctypes,sys,time
X=ctypes.CDLL('libX11.so.6');T=ctypes.CDLL('libXtst.so.6');X.XOpenDisplay.restype=ctypes.c_void_p;d=ctypes.c_void_p(X.XOpenDisplay(None));X.XStringToKeysym.restype=ctypes.c_ulong
def code(k):return X.XKeysymToKeycode(d,ctypes.c_ulong(X.XStringToKeysym(k.encode())))
def flush():X.XSync(d,0);time.sleep(.03)
def k(c,dn):T.XTestFakeKeyEvent(d,c,dn,ctypes.c_ulong(0));flush()
def tap(s):k(code(s),1);k(code(s),0)
a=sys.argv
if a[1]=='click':
    T.XTestFakeMotionEvent(d,-1,int(a[2]),int(a[3]),ctypes.c_ulong(0));flush();time.sleep(.2)
    T.XTestFakeButtonEvent(d,1,1,ctypes.c_ulong(0));flush();T.XTestFakeButtonEvent(d,1,0,ctypes.c_ulong(0));flush()
if a[1]=='type':
    for ch in a[2]:
        n={'/':'slash',':':'colon','.':'period',' ':'space','-':'minus'}.get(ch,ch)
        if ch==':':k(code('Shift_L'),1);tap(n);k(code('Shift_L'),0)
        else:tap(n)
if a[1]=='key':tap(a[2])
if a[1]=='mod':k(code(a[2]),1);tap(a[3]);k(code(a[2]),0)
