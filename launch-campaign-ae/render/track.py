import numpy as np, json
from PIL import Image
F='frames/f%03d.png'
def load(i): return np.asarray(Image.open(F%(i+1)).convert('RGB')).astype(np.int16)
def lum(a): return (a[...,0]*0.299+a[...,1]*0.587+a[...,2]*0.114)
def bbox(m):
    ys,xs=np.nonzero(m)
    if len(xs)<8: return None
    return [int(xs.min()),int(ys.min()),int(xs.max()),int(ys.max()),int(len(xs))]
out={}
for i in range(304):
    a=load(i); L=lum(a); R,G,B=a[...,0],a[...,1],a[...,2]
    r={}
    # glow: mean blue in a ring around the centre (avoid the pill)
    r['glowB']=round(float(B[60:120,200:536].mean()),1)
    # pill rim / bright UI in centre box
    r['pill']=bbox(L[110:300,230:510]>175)
    # saturated bright-blue cursor
    r['cursor']=bbox((B>210)&(R<110)&(G<170)&(B-R>120))
    # near-white pixels (avatars / pill on light scenes), lower 3/4
    r['white']=bbox(L[100:,:]>246)
    # bright text on dark (S4 headline)
    r['bright']=bbox(L>200)
    # dark pixels (S4 card on light bg)
    r['dark']=bbox(L<60)
    r['meanL']=round(float(L.mean()),1)
    out[i]=r
json.dump(out,open('track.json','w'))
for i in range(0,304,3):
    r=out[i]; print(f"{i:3d} {i/30:5.2f} L={r['meanL']:6.1f} gB={r['glowB']:6.1f} pill={r['pill']} cur={r['cursor']} white={r['white']} bright={r['bright']} dark={r['dark']}")
