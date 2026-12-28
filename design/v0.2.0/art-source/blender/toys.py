import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy
from wear import *
from studio import *
from mathutils import Euler
import random, math
def lin(h): h=h.lstrip("#"); return tuple(((c/255)/12.92 if c/255<=0.04045 else ((c/255+0.055)/1.055)**2.4) for c in (int(h[i:i+2],16) for i in (0,2,4)))
def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True); return bpy.context.scene
_M={}
def vinyl(h,rough=0.42,coat=0.35,glowing=0.06,**k):
    key=(h,rough,coat,glowing,tuple(k.items()))
    if key not in _M: _M[key]=lift(principled("v"+h,lin(h),rough,Coat_Weight=coat,Coat_Roughness=0.12,**k),glowing)
    return _M[key]
def lamp(h,s=3.0):
    key=(h,s)
    if key not in _M: _M[key]=glow("g"+h,lin(h),s)
    return _M[key]
def gold(): 
    if "gold" not in _M: _M["gold"]=lift(metal("goldm",(1.0,0.74,0.12),0.22,0.05),0.22)
    return _M["gold"]
def mat4(loc=(0,0,0),rot=(0,0,0),scale=(1,1,1)):
    return Matrix.Translation(loc)@Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()@Matrix.Diagonal((*scale,1))
def rbox(size,loc,mat,r=0.06,rot=(0,0,0),seg=4,M=None):
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.scale=size; bpy.ops.object.transform_apply(scale=True); o.data.materials.append(mat)
    b=o.modifiers.new("b","BEVEL"); b.width=min(r,min(size)*0.49); b.segments=seg; b.harden_normals=False; smooth(o); o.matrix_world=(M or Matrix())@mat4(loc,rot); return o
def cyl(r,h,loc,mat,bev=0.03,rot=(0,0,0),n=64,r2=None,M=None):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h)
    else: bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r2,depth=h)
    o=bpy.context.object; o.data.materials.append(mat); b=o.modifiers.new("b","BEVEL"); b.width=bev; b.segments=4; b.limit_method="ANGLE"; b.angle_limit=math.radians(40); smooth(o); o.matrix_world=(M or Matrix())@mat4(loc,rot); return o
def ball(r,loc,mat,M=None,scale=(1,1,1),rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=40,radius=r); o=bpy.context.object; o.data.materials.append(mat); smooth(o); o.matrix_world=(M or Matrix())@mat4(loc,rot,scale); return o
def arc(R,r,mat,a0=0,a1=360,loc=(0,0,0),rot=(0,0,0),flat=1.0,n=160,M=None,sides=28,caps=True):   # a ring or part of one, standing in the xz plane
    V=[];F=[]; full=abs(a1-a0)>=359.9; m=n if full else n+1
    for i in range(m):
        a=math.radians(a0+(a1-a0)*i/n); d=Vector((math.sin(a),0,math.cos(a)))
        for j in range(sides): b=2*math.pi*j/sides; V.append(d*(R+r*math.cos(b))+Vector((0,r*flat*math.sin(b),0)))
    for i in range(n):
        for j in range(sides): i2=(i+1)%m; F.append((i*sides+j,i*sides+(j+1)%sides,i2*sides+(j+1)%sides,i2*sides+j))
    o=mesh("arc",V,F,mat); o.matrix_world=(M or Matrix())@mat4(loc,rot)
    if not full and caps:
        for a in (a0,a1): a=math.radians(a); ball(r,(0,0,0),mat,o.matrix_world@Matrix.Translation((math.sin(a)*R,0,math.cos(a)*R)),scale=(1,flat,1))
    return o
def shape(pts,depth,mat,loc=(0,0,0),rot=(0,0,0),bev=0.03,M=None,seg=5):   # a flat outline (x,z) made thick and round
    c=bpy.data.curves.new("shape","CURVE"); c.dimensions="2D"; c.fill_mode="BOTH"; c.extrude=depth/2-bev; c.bevel_depth=bev; c.bevel_resolution=seg; c.offset=-bev; s=c.splines.new("POLY"); s.points.add(len(pts)-1); s.use_cyclic_u=True
    for p,(x,z) in zip(s.points,pts): p.co=(x,z,0,1)
    o=bpy.data.objects.new("shape",c); bpy.context.scene.collection.objects.link(o); c.materials.append(mat); o.matrix_world=(M or Matrix())@mat4(loc,rot)@Matrix.Rotation(math.radians(90),4,"X"); return o
def rounded(pts,r,n=6):  # round the corners of an outline
    out=[]; m=len(pts)
    for i in range(m):
        p0,p,p1=Vector(pts[i-1]),Vector(pts[i]),Vector(pts[(i+1)%m]); a=(p0-p); b=(p1-p); ra=min(r,a.length*0.45,b.length*0.45); s=p+a.normalized()*ra; e=p+b.normalized()*ra
        for k in range(n+1): t=k/n; q=s*(1-t)**2+p*2*t*(1-t)+e*t*t; out.append((q.x,q.y))
    return out
def star(R,r,n=5): return [((R if i%2==0 else r)*math.sin(math.pi*i/n),(R if i%2==0 else r)*math.cos(math.pi*i/n)) for i in range(2*n)]
def crystal(R,h,mat,loc,rot=(0,0,0),M=None,n=4):
    V=[Vector((0,0,h)),Vector((0,0,-h*0.86))]+[Vector((R*math.cos(2*math.pi*i/n),R*math.sin(2*math.pi*i/n),0)) for i in range(n)]; F=[(0,2+i,2+(i+1)%n) for i in range(n)]+[(1,2+(i+1)%n,2+i) for i in range(n)]
    o=mesh("crystal",V,F,mat); o.data.polygons.foreach_set("use_smooth",[False]*len(F)); b=o.modifiers.new("b","BEVEL"); b.width=R*0.07; b.segments=3; o.matrix_world=(M or Matrix())@mat4(loc,rot); return o
def cloud(loc,s,seed=1,mat=None,flat=0.55,n=11):
    rnd=random.Random(seed); obs=[]
    for i in range(n):
        x=(rnd.random()*2-1); r=0.26+0.34*(1-abs(x))*(0.6+0.6*rnd.random()); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=r,location=(x*0.95,(rnd.random()-0.5)*0.4,r*0.45+rnd.random()*0.12)); obs.append(bpy.context.object)
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.join(); o=bpy.context.object; m=o.modifiers.new("r","REMESH"); m.mode="VOXEL"; m.voxel_size=0.035; m.use_smooth_shade=True; k=o.modifiers.new("s","SMOOTH"); k.iterations=14; k.factor=0.6; o.data.materials.clear(); o.data.materials.append(mat); smooth(o); o.matrix_world=mat4(loc,(0,0,0),(s,s*0.7,s*flat))@o.matrix_world; return o
def ballb(r,loc,M=None,rot=(20,10,0)):   # a basketball
    if "bb" not in _M: _M["bb"]=vinyl("#F47B20",0.6,0.1,0.08); _M["bl"]=vinyl("#1B1430",0.5,0.1,0.0)
    X=(M or Matrix())@mat4(loc,rot); o=ball(r,(0,0,0),_M["bb"],X)
    for ro in ((0,0,0),(90,0,0),(0,90,0)): arc(r*0.992,r*0.022,_M["bl"],rot=ro,M=X,sides=10,n=96)
    for s in (1,-1):
        P=[Vector((s*math.cos(0.62)*math.cos(t*0)+0,0,0)) for t in range(1)]
        ring=[Vector((s*(0.52+0.30*math.cos(a)**2),math.cos(a)*0.0,0)) for a in (0,)]
        Q=[]
        for i in range(96): a=2*math.pi*i/96; v=Vector((s*0.62,math.cos(a)*0.62,math.sin(a)*0.78)); Q.append((X@(v.normalized()*r*0.992)))
        rope("seam",Q,r*0.022,_M["bl"],closed=True,sides=10)
    return o
def backdrop(sc,top,bottom,strength=1.0,seen=True,mid=None):  # a soft two or three colour sky, by height
    w=bpy.data.worlds.new("sky"); w.use_nodes=True; sc.world=w; t=w.node_tree; t.nodes.clear(); o=t.nodes.new("ShaderNodeOutputWorld"); b=t.nodes.new("ShaderNodeBackground"); r=t.nodes.new("ShaderNodeValToRGB"); g=t.nodes.new("ShaderNodeTexCoord"); s=t.nodes.new("ShaderNodeSeparateXYZ"); m=t.nodes.new("ShaderNodeMapRange"); m.inputs["From Min"].default_value=-0.08; m.inputs["From Max"].default_value=0.55
    t.links.new(g.outputs["Generated"],s.inputs[0]); t.links.new(s.outputs[2],m.inputs["Value"]); t.links.new(m.outputs[0],r.inputs[0]); t.links.new(r.outputs[0],b.inputs[0]); t.links.new(b.outputs[0],o.inputs[0]); e=r.color_ramp.elements; e[0].color=(*lin(bottom),1); e[1].color=(*lin(top),1)
    if mid: q=e.new(0.35); q.color=(*lin(mid),1)
    b.inputs[1].default_value=strength
def sun(sc,rot,power,col=(1,0.95,0.88),angle=6):
    l=bpy.data.lights.new("sun","SUN"); l.energy=power; l.color=col; l.angle=math.radians(angle); o=bpy.data.objects.new("sun",l); o.rotation_euler=[math.radians(a) for a in rot]; sc.collection.objects.link(o); return o
def look(sc,name,q,w,h,loc,tgt,lens,transparent=False,shift=(0,0)):
    if sc.camera: bpy.data.objects.remove(sc.camera)
    gpu(sc,q,w,h,transparent); camera(sc,loc,tgt,lens); sc.camera.data.shift_x,sc.camera.data.shift_y=shift; sc.camera.data.clip_end=400; shot(sc,name)
