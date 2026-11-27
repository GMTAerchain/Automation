import numpy as np
from PIL import Image
def load(i): return np.asarray(Image.open('frames/f%03d.png'%(i+1)).convert('RGB')).astype(np.int16)
def lum(a): return a[...,0]*0.299+a[...,1]*0.587+a[...,2]*0.114
def bb(m,ox=0,oy=0):
    ys,xs=np.nonzero(m)
    if len(xs)<6: return None
    return (int(xs.min()+ox),int(ys.min()+oy),int(xs.max()+ox),int(ys.max()+oy))
def kill_wm(a): a[355:405,610:730]=a[350,600]; return a
print("== S2 centre hero avatar: pure-white disc around x 300-440, y 100-320")
for i in range(94,150,2):
    a=kill_wm(load(i)); L=lum(a)
    m=(L[60:330,290:450]>250)
    print(i,f"{i/30:.2f}",bb(m,290,60),int(m.sum()))
print("== S3 white pill (L>251) below y=120")
for i in range(144,232,3):
    a=kill_wm(load(i)); L=lum(a)
    m=L[120:,:]>251
    print(i,f"{i/30:.2f}",bb(m,0,120),int(m.sum()))
print("== S4 headline: bright (L>170) in dark phase, and chart dot/line")
for i in range(226,260,2):
    a=kill_wm(load(i)); L=lum(a)
    m=L>170
    print(i,f"{i/30:.2f}",bb(m),int(m.sum()))
print("== S4 card: dark navy (L<55 & B<110) in light phase")
for i in range(255,304,3):
    a=kill_wm(load(i)); L=lum(a)
    m=(L<55)&(a[...,2]<110)
    print(i,f"{i/30:.2f}",bb(m),int(m.sum()))
