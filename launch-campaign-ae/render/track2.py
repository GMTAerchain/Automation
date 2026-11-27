import numpy as np
from PIL import Image
def load(i): return np.asarray(Image.open('frames/f%03d.png'%(i+1)).convert('RGB')).astype(np.int16)
def lum(a): return a[...,0]*0.299+a[...,1]*0.587+a[...,2]*0.114
def bb(m,ox=0,oy=0):
    ys,xs=np.nonzero(m)
    if len(xs)<6: return None
    return (xs.min()+ox,ys.min()+oy,xs.max()+ox,ys.max()+oy)
WM=(slice(355,405),slice(610,730))
def first_black(i): pass
print("== S1 glow & pill (frames 10-40): centre lum, glow extent (B>60 along row 207), pill rim bbox")
for i in range(10,42):
    a=load(i); L=lum(a); a[WM]=0; L[WM]=0
    row=a[207,:,2]; ext=np.nonzero(row>60)[0]; col=a[:,368,2]; exty=np.nonzero(col>60)[0]
    sub=L[150:265,200:540]; sat=(a[150:265,200:540,2]-a[150:265,200:540,0])
    rim=(sub>150)&(sat<140)
    print(i, f"{i/30:.2f}", 'cL=%.0f'%L[200:214,360:376].mean(), 'glowX', (ext.min(),ext.max()) if len(ext) else None, 'glowY',(exty.min(),exty.max()) if len(exty) else None, 'pill', bb(rim,200,150))
print("== cursor (frames 12-90): saturated blue, small blob not in glow")
for i in range(12,92,2):
    a=load(i); a[WM]=0
    R,G,B=a[...,0],a[...,1],a[...,2]
    m=(B>235)&(R<90)&(G>60)&(G<170)
    print(i, f"{i/30:.2f}", bb(m), int(m.sum()))
