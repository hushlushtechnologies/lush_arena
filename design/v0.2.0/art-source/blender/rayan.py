import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from body import *; from mats import *; from parts import *; from rig import *; from wear import *
sc=bpy.context.scene; f=Fig(0.62,0.12); f.headscale(1.42); f.frame(); K=f.k
M=np.array([0.055,-0.185,1.469])   # corner of the mouth
f.scale((0,-0.20,1.44),0.13,(0.92,1,0.93),sym=False)                         # shorter, softer lower face
f.move((0,-0.19,1.392),0.07,(0,-0.004,0.012),sym=False)                    # chin up
f.move((0.095,-0.12,1.44),0.075,(-0.010,0.0,0.006))                         # narrower jaw
f.scale((0,-0.235,1.524),0.06,(0.80,0.90,0.84),sym=False); f.move((0,-0.255,1.517),0.045,(0,0.004,0.010),sym=False)   # small, slightly upturned nose
f.move(M,0.042,(0.010,0.008,0.016)); f.move(M*np.array([1.5,0.9,1])+np.array([0,0,0.035]),0.075,(0.007,-0.010,0.012))   # smile and cheeks
f.scale((0,-0.215,1.4735),0.075,(0.84,0.96,0.74),sym=False); f.move((0,-0.225,1.487),0.028,(0,0.006,-0.002),sym=False)   # finer mouth
f.scale((0,-0.03,1.52),0.26,(0.955,1,1),sym=False)
f.move((0.05,-0.12,1.75),0.13,(0.004,-0.008,0.0))                           # fuller forehead
f.move(M*np.array([1,1,1]),0.040,(0.003,0.002,0.008),sym=False)   # one-sided smile
f.scale((0.155,-0.02,1.575),0.09,(0.92,0.92,0.94))                             # ears a bit smaller
f.bigeyes(1.24); f.eye=f.eye+np.array([0.002,0.002,0])*K
E=f.REF+np.array([0.002,0.002,0]); f.move(E+np.array([0.0,-0.05,-0.058]),0.045,(0,0,0.007)); f.move(E+np.array([0.05,-0.02,0.03]),0.05,(0.002,0,0.006))
f.done()
me=f.o.data; v=f.v
def att(n,a): me.attributes.new(n,"FLOAT","POINT").data.foreach_set("value",np.clip(a,0,1).astype(np.float32))
bl=sum(f.fall(c,0.066) for c in f.both((0.092,-0.165,1.512)))*0.52+f.fall((0,-0.25,1.53),0.034)*0.38+sum(f.fall(c,0.07) for c in f.both((0.17,0.0,1.59)))*0.75+f.fall((0,-0.2,1.40),0.04)*0.25; att("blush",bl)
fr=sum(f.fall(c,0.085) for c in f.both((0.07,-0.19,1.53)))+f.fall((0,-0.25,1.545),0.05); att("freckle",fr)
dl=np.minimum(edge_dist(f,[(44,47)])/(0.0125*K),edge_dist(f,[(46,48)])/(0.0155*K)); att("lip",(1-smoothstep(0.72,1.12,dl))*(v[:,1]<f.F((0,-0.13,1.5))[1])*(1-smoothstep(0.042*K,0.060*K,np.abs(v[:,0])))*0.9)
sk=skin("skin",(0.47,0.215,0.105),(0.52,0.12,0.06),(0.40,0.105,0.075),1.0); me.materials.clear(); me.materials.append(sk); smooth(f.o); subd(f.o,2)
ey=eyes(f,iris("iris",(0.62,0.27,0.03),(0.17,0.085,0.018),R=f.er*0.985,ri=0.61,rp=0.29),cornea(),look=(0.0,0.0),ri=0.61,out=0.075)
bpy.context.view_layer.update(); B=tree(f.o)
hb=hair("hairmat",(0.030,0.013,0.008),(0.085,0.034,0.014),streak=(0.30,0.115,0.030)); bm=principled("browm",(0.030,0.013,0.008),0.55)
z=f.eye[2]; brows(f,B,bm,[[(0.026*K,0,z+0.072*K),(0.056*K,0,z+0.095*K),(0.096*K,0,z+0.101*K),(0.136*K,0,z+0.076*K)],[(0.026*K,0,z+0.060*K),(0.058*K,0,z+0.073*K),(0.098*K,0,z+0.079*K),(0.138*K,0,z+0.060*K)]],w=0.0019*K,L=0.029*K,thick=0.0086*K,n=170); lashes(f,principled("lash",(0.012,0.008,0.007),0.5))
def hairline(a,s):
    return float(f.F((0,0,np.interp(a,[0,30,55,75,95,120,180],[1.772,1.768,1.738,1.655,1.625,1.56,1.49])))[2])
def style(p,n,phi,h,rnd):
    a=abs(phi); top=float(np.clip((p.z-f.F((0,0,1.70))[2])/(0.12*K),0,1)); front=float(np.clip(1-a/75,0,1)); U=Vector((0,0,1)); side=Vector((1,0,0)); back=Vector((0,1,0))
    w=math.sin(phi*0.11+p.z*31)*0.35
    s=n*(0.55+0.25*top)+U*(0.75*top+0.75*front)+side*(0.45*front+w*top)-back*0.25*front
    e=side*(0.95*front+0.45*top+w)-back*(0.35*front)+back*(0.75*top*(1-front))-U*(0.30*front+0.10*top)-U*(1.0*(1-top)*(1-front))+back*(0.55*(1-top)*(1-front))+n*0.18
    l=0.085+0.085*top+0.055*front; return s.normalized(),e.normalized(),l*K,0.80+0.35*top+0.1*front
lockhair(f,B,hb,style,hairline,n=260,w=0.024*K,th=0.011*K,seed=4,minD=0.0195*K,streak=0.16); lockhair(f,B,hb,style,hairline,n=110,seed=9,minD=0.028*K,w=0.007*K,th=0.004*K,name="fly",lift0=0.016,jit=0.8,sides=8,groove=0.05,streak=0.3,sub=2)
headparts=[o for o in sc.objects if o.type=="MESH" and o!=f.o]
subs=[m for m in f.o.modifiers]
A=rig(f)
f.rest=f.v.copy()
def hero_pose():
    rot(A,"hips","Z",-10); rot(A,"spine","X",4); rot(A,"chest","Z",-6); rot(A,"chest","Y",-4); rot(A,"neck","Z",8); rot(A,"head","Z",10); rot(A,"head","Y",7); rot(A,"head","X",-2)
    rot(A,"clavL","Y",-10); reach(A,"L",(0.47,-0.27,1.55),(0.60,0.05,1.0)); point(A,"handL",(0.10,-0.35,0.55)); curl(A,"L",66)
    reach(A,"R",(-0.150,-0.225,1.235),(-0.62,0.10,0.92)); point(A,"handR",(0.72,-0.05,0.42),-20); curl(A,"R",58)
    rot(A,"legL","Y",-6); rot(A,"legL","Z",14); rot(A,"legR","Y",5); rot(A,"legR","X",-9); rot(A,"shinR","X",12)
if __name__=="__main__":
    hero_pose(); freeze(f,A)
    for o in headparts: o.matrix_world=f.headM@o.matrix_world
    bpy.context.view_layer.update(); f.bvh=tree(f.o); R=f.rest; Z=lambda c,a:c[2]>a
    linen=cloth("linen",(0.70,0.60,0.47),(0.54,0.43,0.32),weave=1400); plum=cloth("plum",(0.052,0.043,0.105),(0.028,0.024,0.062),weave=1100,rough=0.9)
    shirt=garment(f,"shirt",(259,260,263,262,6,258),lambda c:(c[2]>1.03 if abs(c[0])>0.33 else c[2]>0.970) and not (c[2]>1.455) ,off=lambda c:0.016 if abs(c[0])>0.2 else 0.013,mat=linen,smoothit=10)
    drape(f,shirt,frames=26,shrink=-0.13,stiff=6,bend=0.25); solid(shirt,0.0035,sub=1)
    pants=garment(f,"pants",(258,256,257),lambda c:c[2]>0.25,off=lambda c:0.010+0.020*float(np.clip((1.0-c[2])/0.3,0,1))*float(np.clip((c[2]-0.25)/0.16,0,1)),mat=plum,smoothit=14)
    drape(f,pants,frames=26,shrink=-0.16,stiff=6,bend=0.3,gravity=1.6); solid(pants,0.004,sub=1)
    fb=f.o.copy(); fb.data=f.o.data.copy(); fb.name="fullbody"; sc.collection.objects.link(fb); fb.hide_render=True; fb.modifiers.clear()
    bpy.context.view_layer.update()
    keepset=faces(f,(44,29,27,37,28,45,47,49,46,48,6,273,359,285,284,278,283,282,277,279,272,280,274,275,281,286,276,262)); me=f.o.data; import bmesh; bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[q for i,q in enumerate(bm.faces) if not keepset[i]],context="FACES"); bm.to_mesh(me); bm.free()
    subd(f.o,2)
    np.savez(os.path.join(HERE,"rayan"+TAG+".npz"),rest=f.rest,v=f.v,headM=np.array(f.headM),eye=f.eye,er=f.er,k=f.k,o0=f.o0,**{"S%d"%k:v for k,v in f.S.items()})
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,"rayan1"+TAG+".blend"),compress=True)
