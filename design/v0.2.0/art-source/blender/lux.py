import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../public-website/models/lux.glb"))
from wear import *
O=bpy.data.objects; sc=bpy.context.scene; S=0.62
def show(names):
    for o in O:
        for g in ("eyes_","handL_","handR_"):
            if o.name.startswith(g) and o.type=="EMPTY":
                on=o.name in names
                for c in o.children_recursive: c.hide_render=not on
print([o.name for o in O if o.type=="EMPTY"])
show(("eyes_happy","handL_open","handR_point","handR_open"))
n=N("shell"); shell=n.set(Base_Color=(0.80,0.80,0.87),Roughness=0.26,Coat_Weight=1.0,Coat_Roughness=0.05,Subsurface_Weight=0.10,Subsurface_Radius=(1,0.8,1),Subsurface_Scale=0.03,Normal=n.bump(n.noise(3,3,0.5,n.obj()),0.03,0.01))
rub=principled("rubber",(0.030,0.026,0.055),0.42,Coat_Weight=0.25,Coat_Roughness=0.3); gold=principled("yellow",(1.0,0.56,0.03),0.28,Coat_Weight=1.0,Coat_Roughness=0.05); lift(gold,0.12); champ=principled("violet",(0.30,0.075,0.88),0.24,Coat_Weight=1.0,Coat_Roughness=0.04); lift(champ,0.16); vis=principled("visor",(0.010,0.006,0.026),0.06,Coat_Weight=1.0,Coat_Roughness=0.02); gl=glow("glowm",(1.0,0.72,0.22),3.2)
mp={"black":vis,"shell":shell,"rubber":rub,"gold":gold,"champagne":champ,"visor":vis,"glow":gl}
for o in O:
    if o.type=="MESH":
        for i,m in enumerate(o.data.materials): o.data.materials[i]=mp.get(m.name.split(".")[0],shell)
        me=o.data; import bmesh; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bm.to_mesh(me); bm.free(); smooth(o); m=o.modifiers.new("e","EDGE_SPLIT"); m.split_angle=math.radians(42)
def r(n,ax,d):
    o=O[n]; bpy.context.view_layer.update(); M=o.matrix_world.copy(); h=M.translation.copy(); o.matrix_world=Matrix.Translation(h)@Matrix.Rotation(math.radians(d),4,ax)@Matrix.Translation(-h)@M; bpy.context.view_layer.update()
r("head","Z",-6); r("head","Y",-7) 
r("shoulderR","Y",-52); r("shoulderR","X",-20); r("elbowR","Y",-78); r("elbowR","X",-12)
r("shoulderL","Y",14); r("elbowL","X",-34)
root=O["LUX"]; root.scale=root.scale*S; bpy.context.view_layer.update()
lo=min((o.matrix_world@Vector(c)).z for o in O if o.type=="MESH" and not o.hide_render for c in o.bound_box); root.location.z-=lo
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,"lux2.blend"),compress=True)
