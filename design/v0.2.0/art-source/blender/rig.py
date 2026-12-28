# Skeleton with automatic weights, poses, and clothes that are cut out of the posed body
from parts import *
FING={"thumb":(359,285,284),"index":(278,283,282),"middle":(277,279,272),"ring":(280,274,275),"pinky":(281,286,276)}
def cen(f,k,sx=1): v=f.v[f.S[k]]; v=v[v[:,0]*sx>0.004]; return v.mean(0)
def joint(f,a,b,sx=1): i=np.intersect1d(f.S[a],f.S[b]); v=f.v[i]; v=v[v[:,0]*sx>0.004]; return v.mean(0)
def rig(f):
    v=f.v; J={}; sh=cen(f,260); top=joint(f,259,260); J["shoulder"]=sh+np.array([-0.035,0.0,0.035]); J["elbow"]=joint(f,263,262); J["wrist"]=joint(f,262,273); J["knee"]=joint(f,256,257); J["ankle"]=joint(f,257,288); J["ball"]=joint(f,316,317); J["hip"]=np.array([J["knee"][0]*0.92,cen(f,258)[1],f.v[f.S[258]][:,2].min()+0.075]); pel=v[f.S[258]].mean(0); nk=v[f.S[NECK]]
    nb=np.array([0,nk[:,1].mean()+0.01,np.percentile(nk[:,2],25)]); hd=np.array([0,nk[:,1].mean()-0.005,np.percentile(nk[:,2],92)])
    a=bpy.data.armatures.new("rig"); o=bpy.data.objects.new("rig",a); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o; bpy.ops.object.mode_set(mode="EDIT"); E=a.edit_bones
    def B(n,h,t,p=None,c=False): b=E.new(n); b.head=h; b.tail=t; b.parent=E[p] if p else None; b.use_connect=c; return b
    B("hips",(0,pel[1],pel[2]-0.02),(0,pel[1],pel[2]+0.09)); z0=pel[2]+0.09; B("spine",(0,pel[1],z0),(0,pel[1]+0.005,(z0+nb[2])/2),"hips"); B("chest",(0,pel[1]+0.005,(z0+nb[2])/2),nb,"spine"); B("neck",nb,hd,"chest"); B("head",hd,hd+np.array([0,0,0.25]),"neck")
    for s,sx in (("L",1),("R",-1)):
        m=np.array([sx,1,1]); B("clav"+s,(sx*0.02,nb[1],nb[2]-0.02),J["shoulder"]*m,"chest"); B("arm"+s,J["shoulder"]*m,J["elbow"]*m,"clav"+s); B("fore"+s,J["elbow"]*m,J["wrist"]*m,"arm"+s); hc=cen(f,273); B("hand"+s,J["wrist"]*m,(hc+(hc-J["wrist"])*0.6)*m,"fore"+s)
        for n,(k1,k2,k3) in FING.items():
            a0=joint(f,273,k1); a1=joint(f,k1,k2); a2=joint(f,k2,k3); tip=cen(f,k3); tip=a2+(tip-a2)*2; B(n+"1"+s,a0*m,a1*m,"hand"+s); B(n+"2"+s,a1*m,a2*m,n+"1"+s,True); B(n+"3"+s,a2*m,tip*m,n+"2"+s,True)
        B("leg"+s,J["hip"]*m,J["knee"]*m,"hips"); B("shin"+s,J["knee"]*m,J["ankle"]*m,"leg"+s); B("foot"+s,J["ankle"]*m,J["ball"]*m*np.array([1,1,1]),"shin"+s)
    bpy.ops.object.mode_set(mode="OBJECT"); f.J=J; f.headpivot=Vector(hd)
    for x in bpy.context.selected_objects: x.select_set(False)
    f.o.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active=o; mods=[(m.type,m.levels) for m in f.o.modifiers]; f.o.modifiers.clear(); bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    # the head must stay rigid
    vg=f.o.vertex_groups; hv=[int(i) for i in f.hv]
    for g in vg:
        if g.name!="head": g.remove(hv)
    vg["head"].add(hv,1.0,"REPLACE"); return o
def rot(o,b,axis,deg):   # turns a bone around a world axis at its own joint
    if LIVE: return
    pb=o.pose.bones[b]; bpy.context.view_layer.update(); h=pb.matrix.translation.copy(); R=Matrix.Translation(h)@Matrix.Rotation(math.radians(deg),4,axis)@Matrix.Translation(-h); pb.matrix=R@pb.matrix; bpy.context.view_layer.update()
def curl(o,s,amount,names=("index","middle","ring","pinky"),spread=0.0):
    for i,n in enumerate(names):
        for k,q in ((1,0.7),(2,1.0),(3,0.8)):
            b=o.pose.bones[n+str(k)+s]; p=o.pose.bones["hand"+s]; ax=(b.tail-b.head).normalized().cross(Vector(hand_normal(o,s))).normalized(); rot(o,n+str(k)+s,ax,-amount*q)
def hand_normal(o,s):    # points out of the back of the hand
    a=o.pose.bones["index1"+s].head-o.pose.bones["hand"+s].head; b=o.pose.bones["pinky1"+s].head-o.pose.bones["hand"+s].head; n=a.cross(b).normalized(); return n if s=="L" else -n
def keepfig(f): bpy.context.scene["fig"]=[float(f.k),*map(float,f.o0),*map(float,f.eye),float(f.er)]   # measures of the face, for blinking and smiling
def freeze(f,o):         # the pose becomes the new shape of the body, the skeleton stays for later movement
    keepfig(f); bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); ev=f.o.evaluated_get(dg); me=ev.to_mesh(); a=np.empty(len(me.vertices)*3); me.vertices.foreach_get("co",a); f.v=a.reshape(-1,3); ev.to_mesh_clear(); f.headM=o.pose.bones["head"].matrix@o.data.bones["head"].matrix_local.inverted()
    m=f.o.matrix_world.copy(); f.o.modifiers.clear(); f.o.parent=None; f.o.matrix_world=m; put(f.o,f.v); bpy.context.view_layer.objects.active=o; bpy.ops.object.mode_set(mode="POSE"); bpy.ops.pose.armature_apply(selected=False); bpy.ops.object.mode_set(mode="OBJECT")
def normals(f): me=f.o.data; me.update(); a=np.empty(len(me.vertices)*3); me.vertices.foreach_get("normal",a) if False else me.vertex_normals.foreach_get("vector",a); return a.reshape(-1,3)

def point(o,b,d,twist=0):      # turns a bone the shortest way into a direction
    if LIVE: return
    bpy.context.view_layer.update(); pb=o.pose.bones[b]; cur=(pb.tail-pb.head).normalized(); d=Vector(d).normalized(); h=pb.head.copy(); q=cur.rotation_difference(d).to_matrix().to_4x4(); R=Matrix.Rotation(math.radians(twist),4,d)@q; pb.matrix=Matrix.Translation(h)@R@Matrix.Translation(-h)@pb.matrix; bpy.context.view_layer.update()
def reach(o,s,target,pole,up="arm",lo="fore",rel=None):   # two-bone reach: hand to target, elbow towards pole
    bpy.context.view_layer.update(); a,b=o.pose.bones[up+s],o.pose.bones[lo+s]; H=a.head.copy(); T=Vector(target); l1=(a.tail-a.head).length; l2=(b.tail-b.head).length; D=T-H; d=min(D.length,(l1+l2)*0.995); n=D.normalized(); x=(l1*l1-l2*l2+d*d)/(2*d); hgt=math.sqrt(max(0,l1*l1-x*x)); p=(Vector(pole)-H); p=(p-n*p.dot(n)).normalized(); e=H+n*x+p*hgt; point(o,up+s,e-H); point(o,lo+s,H+n*d-e)
