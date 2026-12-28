# art.py -- name : full body, portrait bust, 16 turn views. Camera and lights go round together, so the light always falls the same way.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from studio import *
n=sys.argv[sys.argv.index("--")+1]; sc=bpy.context.scene
CFG={"rayan":dict(c=(0.02,0,0.98),l=71,head=(0.0,0,1.62)),"nova":dict(c=(-0.06,0,0.97),l=71,head=(0,0,1.64)),"blaze":dict(c=(-0.05,0,1.10),l=64,head=(0,0,1.66)),"pixel":dict(c=(0.06,0,0.99),l=69,head=(0,0,1.64)),"nitro":dict(c=(0.05,0,0.98),l=70,head=(0,0,1.60)),"lux":dict(c=(0.0,0,0.86),l=74,head=(0,0,1.28))}[n]
def frame(name,ang,q,w,h,c,lens,dist,up,bust=False):
    studio(sc,q,w,h,True,c=(0,0,c[2])); a=math.radians(ang); R=Matrix.Rotation(a,4,"Z")
    camera(sc,(c[0]-0.10*dist,-dist,c[2]+up),c,lens); bpy.context.view_layer.update()
    for o in sc.objects:
        if o.type=="CAMERA" or (o.type=="LIGHT" and o.name!="lamp"): o.matrix_world=R@o.matrix_world
    if bust: sc.camera.data.lens=lens
    shot(sc,name)
TURN={"rayan":(0.98,89),"nova":(0.96,90),"blaze":(0.987,88),"pixel":(0.97,90),"nitro":(0.943,92),"lux":(0.993,82)}[n]
only=sys.argv[-1] if sys.argv[-1] in("body","head","turn") else ""
if only in("","body"): frame("c-"+n,0,170,1200,1500,CFG["c"],CFG["l"],5.6,0.22)
if only in("","head"): frame("h-"+n,0,140,760,760,CFG["head"],(118 if n!="lux" else 62) if n not in("nitro",) else 108,2.9,0.05,True)
if only in("","turn"):
    for i in range(16): frame("turn/%s-%02d"%(n,i),i*22.5,64,1000,1200,(CFG["c"][0],0,TURN[0]),TURN[1],5.6,0.22)
