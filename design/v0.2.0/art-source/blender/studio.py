import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
def studio(sc,q=48,w=1000,h=1250,transparent=False,c=(0,0,1.3),warm=(1,0.95,0.9)):
    for o in list(sc.objects):
        if o.type=="CAMERA" or (o.type=="LIGHT" and o.name!="lamp"): bpy.data.objects.remove(o)
    gpu(sc,q,w,h,transparent); world(sc,(0.80,0.84,1),0.50); cx,cy,cz=c
    light(sc,"key",(cx+1.7,cy-2.5,cz+1.5),(cx,cy,cz),1.3,92,warm); light(sc,"fill",(cx-2.4,cy-2.0,cz+0.2),(cx,cy,cz),2.0,26,(0.72,0.72,1)); light(sc,"rim",(cx-1.5,cy+1.7,cz+1.2),(cx,cy,cz),0.9,150,(0.58,0.42,1)); light(sc,"rim2",(cx+1.8,cy+1.5,cz+0.9),(cx,cy,cz),0.9,85,(0.75,0.82,1)); light(sc,"front",(cx,cy-3.4,cz+0.9),(cx,cy,cz+0.2),0.7,14)
if __name__=="__main__":
    sc=bpy.context.scene; studio(sc); camera(sc,(0.42,-2.55,1.02),(0.05,0,1.31),44); shot(sc,"h1"); studio(sc,40,900,1125,c=(0,0,1.3)); camera(sc,(-1.9,-2.2,1.35),(0.02,0,1.36),70); shot(sc,"h2")
