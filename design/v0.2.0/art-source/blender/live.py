# live.py <name> : turns a detailed figure (built with LIVE=1) into a light one that can move.
# New simple surfaces, the detail baked into pictures, weights for the skeleton, blinking and smiling. Result: <name>_low.blend
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from hero import *
import bmesh
from mathutils.interpolate import poly_3d_calc
n=sys.argv[sys.argv.index("--")+1]; sc=bpy.context.scene; O=bpy.data.objects; A=O["rig"]; skin_=O["GEO-body_male_stylized"]; full=O["fullbody"]
k_,ox,oy,oz,ex,ey,ez,er=sc["fig"][:]; f=G(); f.k=k_; f.o0=np.array([ox,oy,oz]); f.REF=Fig.REF; f.F=lambda c: Fig.F(f,c); f.o=full; EYE=np.array([ex,ey,ez]); S=sets(full); base=lambda o:o.name.split(".")[0]
HEAD_=["head"]; PROP={"rayan":("L",("handle","eye","ltop","lbase","lglass","cage","cagering","flame","flamecore")),"nova":("R",("cubecore","cubeglass","edge","keyring","keyslot","halo")),"blaze":("R",("ball","ballseam")),"pixel":("L",("gem","gemring","gemcore")),"nitro":(None,())}[n]
# ---------------------------------------------------------------- the thing in the hand comes from the approved picture scene, with its place in the hand
for o in [o for o in O if base(o) in PROP[1]]: O.remove(o)
if PROP[0]:
    src=next(p for p in (os.path.join(HERE,n+"2.blend"),os.path.join(HERE,"scenes",n+"2.blend")) if os.path.exists(p))
    with bpy.data.libraries.load(src) as (a,b): b.objects=[x for x in a.objects if x.split(".")[0] in PROP[1] or x=="rig"]
    pr=next(o for o in b.objects if o.type=="ARMATURE"); H0=pr.data.bones["hand"+PROP[0]].matrix_local; H1=A.data.bones["hand"+PROP[0]].matrix_local; T=H1@H0.inverted(); sc["T"]=[float(x) for r in T for x in r]
    for o in b.objects:
        if o!=pr: sc.collection.objects.link(o)
    bpy.context.view_layer.update()
    for o in b.objects:
        if o!=pr: o.matrix_world=T@o.matrix_world
    bpy.data.objects.remove(pr); bpy.context.view_layer.update()
names={}
from turn import turn
print("turned the right way round:",sum(turn(o)[0] for o in sc.objects if o.type=="MESH" and o not in(full,skin_)))
for o in sc.objects:
    if o.type=="MESH" and o!=full: names.setdefault("skin" if o==skin_ else base(o),[]).append(o)
print(n,{k:len(v) for k,v in names.items()})
# ---------------------------------------------------------------- weights
Vf=co(full); Pf=[tuple(p.vertices) for p in full.data.polygons]; BF=BVHTree.FromPolygons([tuple(x) for x in Vf],Pf); GN=[g.name for g in full.vertex_groups]; WF=np.zeros((len(Vf),len(GN)))
for v in full.data.vertices:
    for g in v.groups: WF[v.index,g.group]=g.weight
WF/=np.maximum(WF.sum(1),1e-6)[:,None]
LIMB=[i for i,g in enumerate(GN) if g[:-1] in("arm","fore","hand") or g[-2:-1] in "123"]; Pt=[q for q in Pf if WF[list(q)][:,LIMB].sum()<0.02*len(q)]; BT=BVHTree.FromPolygons([tuple(x) for x in Vf],Pt)
def near(P,body=False):   # weights of the closest place on the body; body: things on the trunk never follow an arm
    out=np.zeros((len(P),len(GN))); B_,F_=(BT,Pt) if body else (BF,Pf)
    for i,p in enumerate(P):
        h=B_.find_nearest(Vector(p)); q=F_[h[2]]; w=poly_3d_calc([Vector(Vf[j]) for j in q],h[0]); out[i]=sum(WF[j]*x for j,x in zip(q,w))
    return out
def only(P,**k): W=np.zeros((len(P),len(GN))); [W.__setitem__((slice(None),GN.index(a)),b) for a,b in k.items()]; return W
def pieces(o):    # connected parts
    nb=[[] for _ in o.data.vertices]
    for a,b in o.data.edge_keys: nb[a].append(b); nb[b].append(a)
    c=-np.ones(len(nb),int); k=0
    for s in range(len(nb)):
        if c[s]>=0: continue
        st=[s]; c[s]=k
        while st:
            x=st.pop()
            for y in nb[x]:
                if c[y]<0: c[y]=k; st.append(y)
        k+=1
    return c,k
def setw(o,W,extra={}):
    o.vertex_groups.clear(); W=np.where(W<0.02,0,W); keep=np.argsort(-W,axis=1)[:,:4]; M=np.zeros_like(W); np.put_along_axis(M,keep,np.take_along_axis(W,keep,1),1); M/=np.maximum(M.sum(1),1e-6)[:,None]
    for j in np.where(M.max(0)>0)[0]:
        g=o.vertex_groups.new(name=GN[j]);
        for i in np.where(M[:,j]>0)[0]: g.add([int(i)],float(M[i,j]),"REPLACE")
    return o
def weigh(o,mode):
    P=co(o)
    if mode=="own":
        W=np.zeros((len(P),len(GN))); ng=[g.name for g in o.vertex_groups]
        for v in o.data.vertices:
            for g in v.groups:
                if ng[g.group] in GN: W[v.index,GN.index(ng[g.group])]=g.weight
        s=W.sum(1); bad=s<0.05
        if bad.any(): W[bad]=near(P[bad])
        W/=W.sum(1)[:,None]
        E=np.array(o.data.edge_keys[:]) if not isinstance(o.data.edge_keys,np.ndarray) else o.data.edge_keys
        W=lap(W,np.array([tuple(e) for e in o.data.edge_keys]),4,0.5)     # calm folds at elbows and hips
    elif mode in("near","trunk"): W=lap(near(P,mode=="trunk"),np.array([tuple(e) for e in o.data.edge_keys]),3,0.5)
    elif mode[:3]=="on:":      # lies on a piece of clothing and moves exactly with it
        g=next(o for o,_ in LOW if o.name=="low_"+mode[3:]); gv=co(g); gf=[tuple(p.vertices) for p in g.data.polygons]; gb=BVHTree.FromPolygons([tuple(x) for x in gv],gf); gw=np.zeros((len(gv),len(GN))); gn=[q.name for q in g.vertex_groups]; W=np.zeros((len(P),len(GN)))
        for v in g.data.vertices:
            for q in v.groups: gw[v.index,GN.index(gn[q.group])]=q.weight
        for i,p in enumerate(P):
            h=gb.find_nearest(Vector(p)); q=gf[h[2]]
            for j,x in zip(q,poly_3d_calc([Vector(gv[j]) for j in q],h[0])): W[i]+=gw[j]*x
        W=lap(W,np.array([tuple(e) for e in o.data.edge_keys]),2,0.5)
    elif mode=="rigid":
        W=near(P,True); c,k=pieces(o)
        for i in range(k): W[c==i]=W[c==i].mean(0)
    elif mode in("solid","stiff"): W=np.repeat(near(P,mode=="solid").mean(0)[None],len(P),0)
    elif mode=="foot":
        s="L" if P[:,0].mean()>0 else "R"; z=A.data.bones["foot"+s].head_local.z; t=smoothstep(z+0.005,z+0.085,P[:,2]); W=only(P,**{"foot"+s:1.0}); W[:,GN.index("foot"+s)]=1-t; W[:,GN.index("shin"+s)]=t
    elif mode=="hood": z=A.data.bones["head"].head_local.z; t=smoothstep(z-0.06,z+0.09,P[:,2]); W=np.zeros((len(P),len(GN))); W[:,GN.index("head")]=t; W[:,GN.index("chest")]=1-t
    elif mode=="collar": W=only(P,chest=0.72,neck=0.28)
    elif mode=="skirt": W=only(P,hips=1.0)      # coat.py sets the real weights
    elif mode in GN: W=only(P,**{mode:1.0})
    elif mode[:6]=="chain:":   # along a row of bones
        bs=mode[6:].split(","); W=np.zeros((len(P),len(GN))); H=[np.array(A.data.bones[b].head_local) for b in bs]+[np.array(A.data.bones[bs[-1]].tail_local)]; H=np.array(H); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(H,axis=0),axis=1))]; best=np.full(len(P),9.0); pos=np.zeros(len(P))
        for i in range(len(bs)):
            d=H[i+1]-H[i]; t=np.clip(((P-H[i])@d)/(d@d),0,1); q=np.linalg.norm(P-(H[i]+t[:,None]*d),axis=1); m=q<best; best[m]=q[m]; pos[m]=(L[i]+t*np.linalg.norm(d))[m]
        mid=(L[1:]+L[:-1])/2
        for i,b in enumerate(bs): W[:,GN.index(b)]=np.array([np.interp(p,mid,np.eye(len(bs))[i]) for p in pos])
    return setw(o,W)
# ---------------------------------------------------------------- more bones: eyes, the thing in the hand, loose cloth
bpy.context.view_layer.objects.active=A; bpy.ops.object.mode_set(mode="EDIT"); EB=A.data.edit_bones
def addb(nm,h,t,p): b=EB.new(nm); b.head=h; b.tail=t; b.parent=EB[p]; GN.append(nm); return b
for s,sx in (("L",1),("R",-1)): addb("eye"+s,(sx*ex,ey,ez),(sx*ex,ey-0.08,ez),"head")
if PROP[0]:
    P=np.concatenate([np.array(o.matrix_world@Vector(c))[None] for o in O if base(o) in PROP[1] for c in o.bound_box]); c=(P.min(0)+P.max(0))/2
    if n=="rayan": c=np.mean([np.array(o.matrix_world@Vector(q)) for o in names["handle"] for q in o.bound_box],0)
    addb("prop",c,c+np.array([0,0,0.08]),"hand"+PROP[0])
CH={}
if n=="rayan":
    for i,o in enumerate(names["tail"]):
        V=co(o); m=26; C=np.array([V[j*m:(j+1)*m].mean(0) for j in range(len(V)//m)]); nb_=3 if i==0 else 4; idx=np.linspace(0,len(C)-1,nb_+1).astype(int); bs=[]
        for j in range(nb_): b=addb("tail%s%d"%("ab"[i],j+1),C[idx[j]],C[idx[j+1]],bs[-1] if bs else "chest"); bs.append(b.name)
        CH[i]="chain:"+",".join(bs)
bpy.ops.object.mode_set(mode="OBJECT"); WF=np.hstack([WF,np.zeros((len(WF),len(GN)-WF.shape[1]))])
# ---------------------------------------------------------------- simple surfaces
def dup(o,drop=()):      # copy with all modifiers applied, in world space
    c=o.copy(); c.data=o.data.copy(); sc.collection.objects.link(c)
    for m in [m for m in c.modifiers if m.type in drop]: c.modifiers.remove(m)
    bpy.context.view_layer.update(); applymods(c); c.data.transform(o.matrix_world); c.matrix_world=Matrix(); c.parent=None; c.hide_render=False; c["src"]=o.name; return c
def tris(o): return sum(len(p.vertices)-2 for p in o.data.polygons)
def reduce(o,t):
    c=tris(o)
    if c>t: m=o.modifiers.new("d","DECIMATE"); m.ratio=t/c; m.use_collapse_triangulate=True; applymods(o)
    return o
def merge(L):
    for x in bpy.context.selected_objects: x.select_set(False)
    for x in L: x.select_set(True)
    bpy.context.view_layer.objects.active=L[0];
    if len(L)>1: bpy.ops.object.join()
    return bpy.context.view_layer.objects.active
def shell(L,voxel,t,it=6,fac=0.5):     # one closed skin around several things
    o=merge([dup(x) for x in L]); o["src"]=";".join(x.name for x in L); o.vertex_groups.clear(); m=o.modifiers.new("r","REMESH"); m.mode="VOXEL"; m.voxel_size=voxel; m=o.modifiers.new("s","SMOOTH"); m.iterations=it; m.factor=fac; applymods(o)
    c,k=pieces(o); sz=np.bincount(c); bad=np.isin(c,np.where(sz<60)[0])      # crumbs
    if bad.any(): bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[bm.verts[i] for i in np.where(bad)[0]],context="VERTS"); bm.to_mesh(o.data); bm.free()
    return reduce(o,t)
def wear_(o,t,th,rim=0.007):   # clothes: only the outer side, with a small turned-in edge
    c=dup(o,("SOLIDIFY","SUBSURF")); V=co(c); nn=np.empty(len(V)*3); c.data.vertex_normals.foreach_get("vector",nn); put(c,V+nn.reshape(-1,3)*th); reduce(c,t)
    if rim:
        bm=bmesh.new(); bm.from_mesh(c.data); bm.normal_update(); ed=[e for e in bm.edges if e.is_boundary]; nv={v:v.normal.copy() for e in ed for v in e.verts}; r=bmesh.ops.extrude_edge_only(bm,edges=ed);
        new=[q for q in r["geom"] if isinstance(q,bmesh.types.BMVert)]; old=list(nv)
        from mathutils.kdtree import KDTree
        kd=KDTree(len(old)); [kd.insert(v.co,i) for i,v in enumerate(old)]; kd.balance()
        for v in new: v.co=v.co-nv[old[kd.find(v.co)[1]]]*rim
        bm.to_mesh(c.data); bm.free()
    return c
def tuck(o,boots,dz,k):     # trouser legs get thinner inside the boots
    V=co(o); zt=max((b.matrix_world@Vector(c)).z for b in boots for c in b.bound_box)
    for sx in (1,-1):
        m=(V[:,0]*sx>0)&(V[:,2]<zt+0.02); q=V[m]; bo=[b for b in boots if sum((b.matrix_world@Vector(c)).x for c in b.bound_box)*sx>0][0]; bv=co(bo); bv=np.array([bo.matrix_world@Vector(p) for p in bv[::7]]); top=bv[bv[:,2]>zt-0.10]; c=(top.min(0)+top.max(0))/2; w=(1-smoothstep(zt-dz-0.03,zt+0.012,q[:,2]))[:,None]; T=q.copy(); T[:,:2]=c[:2]+(q[:,:2]-c[:2])*k; V[m]=q*(1-w)+T*w
    put(o,V)
def simple(o,t,drop=("SUBSURF",)): return reduce(dup(o,drop),t)
LOW=[]     # (object, layer)
def add(o,mode,layer,nm): o.name="low_"+nm; o.data.materials.clear(); weigh(o,mode); smooth(o); LOW.append((o,layer)); print("  %-10s %5d"%(nm,tris(o))); return o
side=lambda L,sx:[o for o in L if np.sign(sum((o.matrix_world@Vector(c)).x for c in o.bound_box))==sx]
def low(nm): return [o for o in names.get(nm,[]) if max((o.matrix_world@Vector(c)).z for c in o.bound_box)<0.50]
def many(nm,t,mode,layer="gear",drop=("SUBSURF",),flt=None):
    for o in names.get(nm,[]):
        if flt is None or flt(o): add(simple(o,t,drop),mode,layer,nm)
def dims(o): return (np.array([o.matrix_world@Vector(c) for c in o.bound_box]).max(0)-np.array([o.matrix_world@Vector(c) for c in o.bound_box]).min(0))
def press(inner,outers,gap=0.004,far=0.05):     # what lies underneath is pushed under the upper layer and left out where nobody can see it
    gap=0.006 if "cuff" in outers else gap; I=[o for o,_ in LOW if o.name.split(".")[0]=="low_"+inner]; U=[o for o,_ in LOW if o.name.split(".")[0] in ["low_"+x for x in outers]]
    if not I or not U: return
    vs=[];fs_=[]
    for o in U: k=len(vs); vs+=[tuple(p) for p in co(o)]; fs_+=[tuple(i+k for i in p.vertices) for p in o.data.polygons]
    B=BVHTree.FromPolygons(vs,fs_)
    def over(p,nr,back=0.035):      # height of the upper layer above this place (None: nothing there)
        d=Vector(nr); s=Vector(p)-d*back; t=0; best=None
        for _ in range(6):
            h=B.ray_cast(s,d,back+gap-t)
            if h[0] is None: break
            if h[1].dot(d)>0.15: best=t+h[3]-back
            t+=h[3]+1e-4; s=h[0]+d*1e-4
            if t>=back+gap: break
        return best
    for o in I:
        me=o.data; E=np.array([tuple(e) for e in me.edge_keys])
        V0=co(o); N=np.empty(len(V0)*3); me.vertex_normals.foreach_get("vector",N); N=lap(N.reshape(-1,3),E,6,0.6); ln=np.linalg.norm(N,axis=1); ok=ln>0.6; N/=np.maximum(ln,1e-6)[:,None]; T_=np.zeros(len(V0))
        if "p0" not in me.attributes: me.attributes.new("p0","FLOAT_VECTOR","POINT").data.foreach_set("vector",V0.astype(np.float32).ravel())      # the pictures are painted in the place before
        for r in range(4):
            V=V0-N*T_[:,None]; D=np.zeros(len(V))
            for i in np.where(ok)[0]:
                h=over(V[i],N[i])
                if h is not None: D[i]=gap-h
            for p in me.polygons:
                vs_=list(p.vertices); m_=N[vs_].mean(0); l_=np.linalg.norm(m_)
                if not ok[vs_].all() or l_<0.7: continue
                h=over(V[vs_].mean(0),m_/l_)
                if h is not None: D[vs_]=np.maximum(D[vs_],(gap-h)*0.8)
            if D.max()<2e-4: break
            S_=lap(D[:,None],E,3,0.5)[:,0]; T_=np.minimum(T_+np.maximum(D,S_),0.014)
        put(o,V0-N*T_[:,None]); me.update()
        cov=np.zeros(len(me.polygons),bool)
        for p in me.polygons: cov[p.index]=buried(p.center,p.normal,[B],far)
        ef={}
        for p in me.polygons:
            for v in p.vertices: ef.setdefault(v,[]).append(p.index)
        kill=[p.index for p in me.polygons if cov[p.index] and all(cov[q] for v in p.vertices for q in ef[v])]
        if kill: bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[bm.faces[i] for i in kill],context="FACES"); bm.to_mesh(me); bm.free()
        print("  %s under %s: %d hidden faces left out"%(inner,"+".join(outers),len(kill)))
# --- skin: the original net, on the final rounded surface; without the inside of the head
hi=dup(skin_); N0=len(skin_.data.vertices); lim=co(hi)[:N0]; sk=skin_.copy(); sk.data=skin_.data.copy(); sc.collection.objects.link(sk); sk.modifiers.clear(); put(sk,lim); O.remove(hi); sk["src"]=skin_.name
fs=np.empty(len(sk.data.polygons),dtype=np.int32); sk.data.attributes[".sculpt_face_set"].data.foreach_get("value",fs); V=co(sk); bm=bmesh.new(); bm.from_mesh(sk.data); bm.faces.ensure_lookup_table(); kill=[]
hairs=[o for o in names.get("hair",[])+names.get("buns",[])+names.get("helmet",[])+names.get("balaclava",[])]; BH=[hbvh(o) for o in hairs]
BC=[hbvh(o) for k in ("gloves","shirt","jacket","suit","coat","jersey","shorts","tights","socks","shoe","scarf","balaclava") for o in names.get(k,[])]
def buried(p,nr,BH=BH,far=0.25):    # scalp that hair or helmet hide completely
    p=Vector(p)+Vector(nr)*0.002; q=Vector(nr).orthogonal().normalized(); r=Vector(nr).cross(q)
    for a,b in ((0,0),(0.5,0),(-0.5,0),(0,0.5),(0,-0.5),(0.9,0.9),(-0.9,0.9),(0.9,-0.9),(-0.9,-0.9)):
        d=(Vector(nr)+q*a+r*b).normalized()
        if not any(h.ray_cast(p,d,far)[0] is not None for h in BH): return False
    return True
ZS=max([np.percentile(co(o)[:,2],60) for o in names.get("scarf",[]) if len(o.data.vertices)>200] or [9])      # the neck above the scarf stays
for i,face in enumerate(bm.faces):
    c=np.array(face.calc_center_median()); d=min(np.linalg.norm(c-EYE),np.linalg.norm(c-EYE*np.array([-1,1,1])))/er
    if fs[i]==49 or (fs[i]==37 and d<0.90) or (fs[i] in(47,48) and c[1]>f.F((0,-0.115,0))[1]): kill.append(face)
    elif fs[i] in (44,) and BH and (n=="nova" or (n=="nitro" and c[1]>f.F((0,-0.02,0))[1])) and buried(c,face.normal): kill.append(face)
    elif fs[i] not in HEAD and BC and not(n=="pixel" and fs[i] in (262,263)) and c[2]<ZS and not(n=="blaze" and c[2]>A.data.bones["armL"].head_local.z-0.12) and buried(c,face.normal,BC,0.06): kill.append(face)
bmesh.ops.delete(bm,geom=kill,context="FACES"); bm.to_mesh(sk.data); bm.free()
hb=[int(k) for k in np.unique(fs)]
scal=np.zeros(len(sk.data.vertices))      # scalp that shows between the locks gets the colour of the hair
if BH:
    f44=np.empty(len(sk.data.polygons),dtype=np.int32); sk.data.attributes[".sculpt_face_set"].data.foreach_get("value",f44); on=set(v for p in sk.data.polygons if f44[p.index]==44 for v in p.vertices); V=co(sk)
    for i in on:
        nr=sk.data.vertices[i].normal; p=V[i]; hit=0; q=Vector(nr).orthogonal().normalized(); r=Vector(nr).cross(q)
        for a_,b_ in ((0,0),(0.5,0),(-0.5,0),(0,0.5),(0,-0.5),(0.9,0.9),(-0.9,0.9),(0.9,-0.9),(-0.9,-0.9)): d=(Vector(nr)+q*a_+r*b_).normalized(); hit+=any(h.ray_cast(Vector(p)+Vector(nr)*0.002,d,0.12)[0] is not None for h in BH)
        scal[i]=1.0 if hit>=6 else 0.0
    if names.get("hair"):   # the whole back of the head down to the end of the hair, then single holes are closed
        H_=np.concatenate([co(o) for o in names["hair"]]); ym=np.median(H_[:,1]); low_=np.percentile(H_[H_[:,1]>ym][:,2],3)+0.006
        for i in on:
            if sk.data.vertices[i].normal[1]>0.15 and V[i][1]>ym and V[i][2]>low_: scal[i]=1.0
        nb_=[[] for _ in scal]
        for a_,b_ in sk.data.edge_keys: nb_[a_].append(b_); nb_[b_].append(a_)
        for _ in range(3): scal=np.array([1.0 if (scal[i]>0.5 or (i in on and nb_[i] and np.mean(scal[nb_[i]])>0.5)) else 0.0 for i in range(len(scal))])
    sk.data.attributes.new("scalp","FLOAT","POINT").data.foreach_set("value",scal.astype(np.float32))
add(sk,"own","skin","skin")
# mouth weight for speaking and laughing: upper lip stays, lower lip and chin go down
me=sk.data; fs=np.empty(len(me.polygons),dtype=np.int32); me.attributes[".sculpt_face_set"].data.foreach_get("value",fs); V=co(sk); up=np.zeros(len(V),bool); lo=np.zeros(len(V),bool); jaw=np.zeros(len(V),bool); far=np.ones(len(V),bool)
for p in me.polygons:
    vs=list(p.vertices)
    if fs[p.index]==47: up[vs]=True
    if fs[p.index]==48: lo[vs]=True
    if fs[p.index]==46: jaw[vs]=True
    if fs[p.index] in (46,47,48,45,44,6): far[vs]=False
zm=f.F((0,0,1.4735))[2]; corner=up&lo; fix=np.zeros(len(V)); w=np.zeros(len(V)); w[lo&~up]=1; fix[(lo|up)&~corner]=1; chin=jaw&(V[:,2]<zm-0.030*k_)&(np.abs(V[:,0])<0.055*k_)&(V[:,1]<f.F((0,-0.12,0))[1]); w[chin]=1; fix[chin]=1; nk=np.zeros(len(V),bool); nk[far]=True; nk|=(V[:,2]>zm+0.03*k_)|(V[:,2]<zm-0.13*k_)|((V[:,1]>f.F((0,-0.03,0))[1])); nk&=~(lo|up); fix[nk]=1; w[nk]=0
E_=np.array([tuple(e) for e in me.edge_keys]); w=lap(w[:,None],E_,160,0.7,fix)[:,0]; w=np.clip(w,0,1)
ko=lambda P:np.array([w[i] for i in range(len(P))])
# --- shape changes
def fall(P,c,r): d=np.linalg.norm(P-f.F(c),axis=1)/(r*k_); return np.clip(1-d*d,0,1)**2
two=lambda c:[(np.array(c),1),(np.array(c)*np.array([-1,1,1]),-1)]
M=np.array([0.055,-0.185,1.469])
def smile(P,a=1.0):
    D=np.zeros_like(P)
    for c,sx in two(M): D+=fall(P,c,0.046)[:,None]*np.array([sx*0.011,0.006,0.013])*k_
    for c,sx in two((0.088,-0.165,1.510)): D+=fall(P,c,0.062)[:,None]*np.array([sx*0.003,-0.007,0.010])*k_
    for c,sx in two((0.070,-0.17,1.548)): D+=fall(P,c,0.040)[:,None]*np.array([0,-0.001,0.006])*k_
    return D*a
def brow(P,a=1.0):
    D=np.zeros_like(P)
    for c,sx in two((0.080,-0.18,1.672)): D+=fall(P,c,0.075)[:,None]*np.array([0,0,0.017])*k_
    return D*a
def opening(P,w): h=f.F((0,-0.02,1.545)); a=math.radians(17); q=P-h; c,s=math.cos(a),math.sin(a); R=np.stack([q[:,0],q[:,1]*c-q[:,2]*s,q[:,1]*s+q[:,2]*c],1); R=np.stack([q[:,0],q[:,1]*c+0*q[:,1]-q[:,2]*s*0-0,q[:,2]*c+q[:,1]*s],1); D=(R-q)*w[:,None]; D[:,0]*=1; return D
cs=co(sk); EL={}; r37=set(); r28=set()
for p in me.polygons:
    if fs[p.index]==37: r37|=set(p.vertices)
    if fs[p.index]==28: r28|=set(p.vertices)
rim_=r37&r28; ring={}
for a_,b_ in me.edge_keys:
    if a_ in rim_ and b_ in rim_: ring.setdefault(a_,[]).append(b_); ring.setdefault(b_,[]).append(a_)
for sx in (1,-1):    # the edge of the eye opening is a closed ring: upper half and lower half
    ids=[i for i in ring if cs[i,0]*sx>0]; pos=lambda i:(cs[i]-EYE*np.array([sx,1,1]))/er; lft=min(ids,key=lambda i:pos(i)[0]*sx); path=[lft]; prev=None
    while True:
        nx=[j for j in ring[path[-1]] if j!=prev and j not in path[1:]]
        nx=[j for j in nx if j!=lft or len(path)>4]
        if not nx or nx[0]==lft: break
        prev=path[-1]; path.append(nx[0])
    q=np.array([pos(i) for i in path]); far_=int(np.argmax(q[:,0]*sx)); h1=q[:far_+1]; h2=np.r_[q[far_:],q[:1]][::-1]; ang=lambda q:np.degrees(np.arctan2(q[:,2],-q[:,1])); 
    if ang(h1).mean()<ang(h2).mean(): h1,h2=h2,h1
    xs=np.linspace(q[:,0].min() if sx>0 else (q[:,0]*sx).min(),(q[:,0]*sx).max(),30); at=lambda h:(lambda o:np.interp(xs,(h[:,0]*sx)[o],ang(h)[o]))(np.argsort(h[:,0]*sx)); EL[sx]=(xs,at(h1),at(h2)); print("ring",len(path),xs[[0,-1]].round(2))
print("lids",EL[1][1].round()[::4],EL[1][2].round()[::4])
def blink(P,lash=False):
    D=np.zeros_like(P)
    for sx in (1,-1):
        c=EYE*np.array([sx,1,1]); q=(P-c)/er; r=np.linalg.norm(q,axis=1); ang=np.degrees(np.arctan2(q[:,2],-q[:,1])); x=q[:,0]*sx; t=np.interp(x,EL[sx][0],EL[sx][1]); b=np.interp(x,EL[sx][0],EL[sx][2]); gap=np.maximum(t-b,0); inx=(x>EL[sx][0][0]-0.12)&(x<EL[sx][0][-1]+0.12)&(np.sign(P[:,0])==sx); near_=(r<1.9 if lash else r<1.60)&(q[:,1]<0.25)&inx
        meet=b+gap*0.08-3.0*np.minimum(gap/20,1); u=(ang-t)/46.0; wt=np.where(u<0,1.0,1-smoothstep(0,1,u)); wt=np.where(ang<(t+b)/2,0,wt); dn=(meet-t)*wt
        ub=(b-ang)/30.0; wb=np.where(ub<0,1.0,1-smoothstep(0,1,ub)); wb=np.where(ang>=(t+b)/2,0,wb); dn=np.where(ang<(t+b)/2,(meet-b)*wb,dn)
        fade=1-smoothstep(1.16,1.60,r) if not lash else 1.0; a=np.radians(ang+dn*fade); rad=np.hypot(q[:,1],q[:,2]); full_=np.linalg.norm(q,axis=1); rr=np.where((np.abs(dn)>0.5)&near_,np.maximum(full_,1.075 if not lash else 1.09),full_); rad2=np.sqrt(np.maximum(rr**2-q[:,0]**2,0.01)); rad2=np.where(rr>full_,rad2,rad)
        N=np.stack([q[:,0],-np.cos(a)*rad2,np.sin(a)*rad2],1)*er+c; D[near_]=(N-P)[near_]
    return D
KEYS=[]
def key(o,**k):
    if not o.data.shape_keys: o.shape_key_add(name="Basis",from_mix=False)
    P=co(o)
    for nm,D in k.items(): s=o.shape_key_add(name=nm,from_mix=False); s.data.foreach_set("co",(P+D).astype(np.float32).ravel()); s.value=0
key(sk,blink=blink(cs),smile=smile(cs)+opening(cs,w)*0.0,open=opening(cs,w),brow=brow(cs)); FACE=[sk]
for sx in (1,-1):       # brows and lashes
    b=shell(names["brows"],0.0030*k_,99999,3,0.4); P=co(b); bm=bmesh.new(); bm.from_mesh(b.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.x*sx<0],context="VERTS"); bm.to_mesh(b.data); bm.free(); reduce(b,230); add(b,"head","brow","brow"); P=co(b); key(b,brow=brow(P),smile=smile(P)*0.6); FACE.append(b)
la=names["lashes"][0]; Vl=co(la); s5=5; cnt=len(Vl)//(4*s5); st=Vl.reshape(cnt,4,s5,3).mean(2)       # every lash has four rings
for sx in (1,-1):
    q=st[np.sign(st[:,0,0])==sx]; q=q[np.argsort(q[:,0,0]*sx)][::2]; VV=[];FF=[]
    for i,l in enumerate(q): VV+=[l[0]+np.array([0,0.002,-0.001]),l[1]+(0,0,0.0),l[3]]
    for i in range(len(q)-1): a=i*3; FF+=[(a,a+3,a+4,a+1),(a+1,a+4,a+5,a+2)]
    l=mesh("lash",VV,FF); add(l,"head","lash","lash"); key(l,blink=blink(co(l),True)); FACE.append(l)
# --- eyes: one smooth ball front each, the coloured ring is baked
for s,sx in (("L",1),("R",-1)):
    src=O["eye1"+s]; bpy.ops.mesh.primitive_uv_sphere_add(segments=26,ring_count=18,radius=1); o=bpy.context.object; a=co(o)[:,[0,2,1]]*np.array([1,-1,1]); r=np.hypot(a[:,0],a[:,2]); a[:,1]-=np.exp(-(r/(0.56*0.95))**4)*(a[:,1]<0)*0.055; put(o,a*er*0.997); o.matrix_world=Matrix(); o.data.transform(src.matrix_world.normalized() if False else Matrix.LocRotScale(src.matrix_world.translation,src.matrix_world.to_quaternion(),None))
    c=np.array(src.matrix_world.translation); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.y>c[1]+er*0.25],context="VERTS"); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); o["src"]="eye0"+s; add(o,"eye"+s,"eye","eye")
te=mesh("teeth",*(lambda C:([p for t in C for p in ((t[0],t[1],t[2]+0.008*k_),(t[0],t[1]-0.001,t[2]-0.0065*k_))],[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(C)-1)]))([f.F((0.034*math.sin(a),-0.168-0.028*math.cos(a)+0.022,1.4790)) for a in np.radians(np.linspace(-78,78,13))])); add(te,"head","teeth","teeth")
# --- inside of the mouth: a dark red bag and a tongue, only seen when laughing
c0=f.F((0,-0.098,1.4655)); bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,radius=1); o=bpy.context.object; v=co(o)[:,[0,2,1]]*np.array([1,-1,1]); put(o,v*np.array([0.052,0.062,0.040])*k_+c0); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[q for q in bm.verts if q.co.y<c0[1]-0.036*k_],context="VERTS"); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); cen_=Vector(c0)
for q in bm.faces:
    if q.normal.dot(q.calc_center_median()-cen_)>0: q.normal_flip()
bm.to_mesh(o.data); bm.free(); add(o,"head","mouth","mouth"); key(o,open=np.stack([co(o)[:,0]*0,co(o)[:,0]*0,-0.030*k_*(co(o)[:,2]<c0[2])],1)); FACE.append(o)
bpy.ops.mesh.primitive_uv_sphere_add(segments=14,ring_count=8,radius=1); o=bpy.context.object; put(o,co(o)*np.array([0.030,0.040,0.011])*k_+f.F((0,-0.120,1.448))); add(o,"head","tongue","tongue"); key(o,open=np.repeat(np.array([[0,-0.004,-0.024]])*k_,len(o.data.vertices),0)); FACE.append(o)
# --- hair, clothes and equipment of each figure
def shoes(t,boots=False):
    for sx in (1,-1):
        L=[o for k in ("shoe","sole","collar","lace","toe","boot","bootband","buckle","toeband") for o in side(low(k),sx)]; add(shell(L,0.0062,t,4),"foot","shoe","shoe")
if n=="rayan":
    add(shell(names["hair"],0.0062*k_,7200,3),"head","hair","hair"); shoes(1500)
    add(wear_(names["shirt"][0],2900,0.0035),"own","cloth","shirt"); pa=wear_(names["pants"][0],2300,0.004,0); tuck(pa,names["boot"],0.020,0.80); add(pa,"own","cloth","pants"); add(wear_(names["vest"][0],1500,0.008,0.010),"on:shirt","cloth","vest"); add(wear_(names["gloves"][0],1100,0.004,0.004),"own","glove","gloves")
    add(shell([o for k in ("pack","packflap","bedroll","rollstrap") for o in names[k]],0.0075,2200,5),"chest","gear","pack"); add(shell([o for k in ("pouch","flap","tab") for o in names[k]],0.0045,800,3),"rigid","gear","pouches")
    many("map",110,"chest"); many("mapband",80,"chest"); many("belt",300,"on:pants"); many("strap",280,"on:vest"); many("wrist",150,"near"); many("thigh",190,"near"); add(simple(max(names["buckle"],key=lambda o:max(dims(o)) if 0.85<o.matrix_world.translation.z<1.06 else 0),110),"solid","gear","buckle")
    for o in names["scarf"]: big=dims(o)[0]>0.16; add(simple(o,1500 if big else 330),"collar","knit","scarf")
    for i,o in enumerate(names["tail"]): add(simple(o,460),CH[i],"knit","tail")
    for i,o in enumerate(names["fringe"]): add(simple(o,300),CH[i],"knit","fringe")
    many("ring",220,"head"); many("cup",110,"head"); many("lens",60,"head"); many("bridge",50,"head"); many("gstrap",200,"head")
    many("ltop",260,"prop","prop"); many("lbase",200,"prop","prop"); many("handle",150,"prop","prop"); many("eye",50,"prop","prop"); many("cage",44,"prop","prop"); many("cagering",120,"prop","prop"); many("flame",130,"prop","prop"); many("lglass",130,"prop","glass")
if n=="nova":
    add(shell(names["hair"],0.0065*k_,6000,3),"head","hair","hair"); shoes(1500); h=dup(names["hood"][0],("SUBSURF",)); add(reduce(h,2800),"hood","hood","hood"); many("hoodrim",300,"hood","hood")
    add(wear_(names["jacket"][0],3800,0.006),"own","cloth","jacket"); add(wear_(names["pants"][0],2600,0.004),"own","cloth","pants"); add(wear_(names["gloves"][0],1200,0.003,0.004),"own","glove","gloves")
    many("hem",300,"trunk"); many("cuff",150,"near"); many("strap",420,"on:jacket"); many("clip",80,"solid"); many("thigh",190,"near"); many("scarf",700,"collar"); many("cord",60,"chest"); many("cordend",40,"chest")
    many("cubecore",80,"prop","prop"); many("cubeglass",80,"prop","glass"); many("edge",28,"prop","prop"); many("keyring",90,"prop","prop"); many("keyslot",12,"prop","prop",("SUBSURF","BEVEL")); many("halo",380,"prop","prop")
if n=="blaze":
    add(shell(names["hair"],0.0042*k_,8500,2),"head","hair","hair"); shoes(1600)
    add(wear_(names["jersey"][0],2400,0.0035),"own","cloth","jersey"); add(wear_(names["shorts"][0],2200,0.0035),"own","cloth","shorts"); add(wear_(names["tights"][0],900,0.002,0),"own","glove","tights"); add(wear_(names["socks"][0],900,0.003,0),"own","glove","socks")
    many("cuff",150,"near",flt=lambda o:o.matrix_world.translation.z*0+np.mean([(o.matrix_world@Vector(c)).z for c in o.bound_box])>0.6); many("headband",300,"head","band"); many("ball",840,"prop","prop")
if n=="pixel":
    add(shell([o for k in ("hair","fringe_hair","side_hair","buns","Sphere") for o in names.get(k,[]) if o.data.materials[0].name.startswith("hairmat")],0.0052*k_,8200,2),"head","hair","hair"); many("tie",120,"head","hair"); shoes(1500)
    tp=wear_(names["top"][0],900,0.003,0); V=co(tp); z0=V[:,2].min(); m=1-smoothstep(z0+0.004,z0+0.05,V[:,2]); V[:,2]-=0.045*m; V[:,:2]*=(1-0.05*m)[:,None]; put(tp,V); add(tp,"own","cloth","top"); add(wear_(names["pants"][0],2100,0.003,0),"own","cloth","pants"); add(wear_(names["coat"][0],3300,0.006,0.009),"own","cloth","coat"); add(wear_(names["coatskirt"][0],1900,0.006,0.007),"skirt","cloth","coatskirt")
    many("coatbelt",260,"trunk"); many("lapel",150,"near","gear",("SUBSURF",)); many("cuff",180,"near"); many("scarf",520,"collar","knit"); many("belt",200,"trunk"); add(simple(names["buckle"][0],100),"solid","gear","buckle"); many("Cylinder",36,"skirt"); many("badge",60,"solid","gear"); from coat import hang; hang([o for o,_ in LOW],co)
    many("frame",190,"head"); many("temple",60,"head"); many("nosebridge",50,"head"); many("glens",48,"head","glass"); many("gem",76,"prop","prop"); many("gemcore",220,"prop","prop")
if n=="nitro":
    shoes(1600); add(wear_(names["suit"][0],5600,0.005,0.006),"own","cloth","suit"); add(wear_(names["gloves"][0],2600,0.003,0.004),"own","glove","gloves"); add(wear_(names["balaclava"][0],900,0.004,0.004),"head","glove","mask"); many("pad",110,"stiff","gear")
    many("belt",280,"trunk"); many("bb",70,"solid"); many("bs",90,"solid"); many("scarf",460,"collar"); many("collarline",200,"collar"); many("cuff",150,"near")
    for o,_ in LOW:
        if o.name.startswith("low_cuff"): V=co(o); c_=V.mean(0); ax_=np.linalg.svd(V-c_)[2][2]; q=V-c_; r_=q-(q@ax_)[:,None]*ax_; put(o,V+r_/np.maximum(np.linalg.norm(r_,axis=1),1e-6)[:,None]*0.0055)
    many("knuckle",60,"stiff","gear")
    add(reduce(dup(names["helmet"][0]),3600),"head","helm","helmet"); add(reduce(dup(names["visor"][0],("SUBSURF",)),700),"head","helm","visor"); many("winrim",360,"head","helm"); many("neckrim",200,"head","helm"); many("pivot",90,"head","helm")
for a_,b_ in dict(rayan=[("shirt",["vest","belt","strap","scarf"]),("pants",["belt","thigh","shoe"]),("vest",["strap","scarf"])],nova=[("jacket",["strap","hem","cuff","scarf","hood"]),("pants",["jacket","hem","thigh","shoe"])],blaze=[("hair",["band"]),("shorts",["jersey"]),("tights",["shorts"]),("socks",["shoe"])],pixel=[("top",["coat","belt","scarf"]),("pants",["coatskirt","coat","belt","shoe"]),("coat",["scarf","lapel","coatbelt","cuff"])],nitro=[("gloves",["cuff"]),("suit",["cuff"]),("suit",["belt","gloves","shoe","pad","scarf"]),("mask",["helmet"])])[n]: press(a_,b_)
if n=="nitro":      # the chin part of the helmet hides mouth and chin completely
    for o,l in [x for x in LOW if x[1] in("mouth","tongue","teeth")]: LOW.remove((o,l)); FACE=[x for x in FACE if x!=o]; O.remove(o)
    zw=min(co(o)[:,2].min() for o,_ in LOW if o.name.startswith("low_winrim")); nk=[o for o,_ in LOW if o.name.startswith("low_neckrim")]; zn=co(nk[0])[:,2].mean(); bm=bmesh.new(); bm.from_mesh(sk.data); kl=[p for p in bm.faces if zn-0.075<p.calc_center_median().z<zw-0.012]; bmesh.ops.delete(bm,geom=kl,context="FACES"); bm.to_mesh(sk.data); bm.free(); print("  hidden chin",len(kl))
    mo=next(o for o,_ in LOW if o.name.startswith("low_mask")); bm=bmesh.new(); bm.from_mesh(mo.data); bmesh.ops.delete(bm,geom=[p for p in bm.faces if p.calc_center_median().z<zw-0.004],context="FACES"); bm.to_mesh(mo.data); bm.free()
    me=mo.data; use={}      # a calm edge around the face
    for p in me.polygons:
        for e in p.edge_keys: use[e]=use.get(e,0)+1
    nb={}; V=co(mo)
    for (a,b),c in use.items():
        if c==1: nb.setdefault(a,[]).append(b); nb.setdefault(b,[]).append(a)
    for _ in range(14): V2=V.copy(); [V2.__setitem__(i,V[i]*0.4+V[j].mean(0)*0.6) for i,j in nb.items() if len(j)==2]; V=V2
    put(mo,V); mo.data.attributes.new("scalp","FLOAT","POINT").data.foreach_set("value",np.ones(len(V),dtype=np.float32))      # plain dark cloth, also where the edge was moved
    kr=next(o for o,_ in LOW if o.name.startswith("low_scarf")); T_=hbvh(kr); K_=co(kr); R_=co(nk[0]); m_=R_.mean(0); zb=K_[:,2].min()+0.35*(K_[:,2].max()-K_[:,2].min()); VV=[]; N_=24      # a plain dark tube between collar and helmet
    for j in range(4):
        for i in range(N_):
            a=2*math.pi*i/N_; d=Vector((math.cos(a),math.sin(a),0)); h=T_.ray_cast(Vector((m_[0],m_[1],zb)),d,0.2); lo_=(h[3]-0.004) if h[0] is not None else 0.075; q=R_-m_; hi_=0.90*np.hypot(q[:,0],q[:,1])[np.abs((np.arctan2(q[:,1],q[:,0])-a+math.pi)%(2*math.pi)-math.pi)<0.35].min(); t=j/3; r_=lo_*(1-t)+hi_*t; VV.append((m_[0]+d.x*r_,m_[1]+d.y*r_,zb*(1-t)+(zn+0.012)*t))
    tb=mesh("tube",VV,[(j*N_+i,j*N_+(i+1)%N_,(j+1)*N_+(i+1)%N_,(j+1)*N_+i) for j in range(3) for i in range(N_)]); add(tb,"near","lash","tube")
    q_=co(sk); sk.data.attributes["scalp"].data.foreach_set("value",(q_[:,2]<zw-0.006).astype(np.float32))      # the neck gets dark cloth
    # the green line lies on the collar
    kr=next(o for o,_ in LOW if o.name.startswith("low_scarf")); T_=hbvh(kr); cl=next(o for o,_ in LOW if o.name.startswith("low_collarline")); V=co(cl); m_=V.mean(0); a_=np.arctan2(V[:,1]-m_[1],V[:,0]-m_[0]); r_=np.median(np.hypot(V[:,0]-m_[0],V[:,1]-m_[1]))
    for i in range(len(V)):
        c_=np.array([m_[0]+r_*math.cos(a_[i]),m_[1]+r_*math.sin(a_[i]),V[np.abs(((a_-a_[i]+math.pi)%(2*math.pi))-math.pi)<0.12][:,2].mean()]); h_=T_.find_nearest(Vector(c_)); V[i]+=np.array(h_[0])+np.array(h_[1])*0.001-c_
    put(cl,V)
if n=="nova":      # trousers end a little above the lower edge of the jacket, so they cannot show through it
    P_=next(o for o,_ in LOW if o.name.startswith("low_pants")); J_=co(next(o for o,_ in LOW if o.name.startswith("low_jacket"))); zj=np.percentile(J_[:,2],2)+0.035; bm=bmesh.new(); bm.from_mesh(P_.data); kl=[p for p in bm.faces if p.calc_center_median().z>zj]; bmesh.ops.delete(bm,geom=kl,context="FACES"); bm.to_mesh(P_.data); bm.free(); print("  hidden trousers",len(kl))
if n=="pixel":     # sleeves end inside the cuffs
    C_=next(o for o,_ in LOW if o.name.startswith("low_coat") and "skirt" not in o.name and "belt" not in o.name); bm=bmesh.new(); bm.from_mesh(C_.data)
    for o in [o for o,_ in LOW if o.name.startswith("low_cuff")]:
        V=co(o); c_=V.mean(0); ax_=np.linalg.svd(V-c_)[2][2]; b_=A.data.bones["hand"+("L" if c_[0]>0 else "R")]; ax_*=np.sign((np.array(b_.head_local)-c_)@ax_); hw=np.abs((V-c_)@ax_).max()
        g=[p for p in bm.faces if np.linalg.norm(np.array(p.calc_center_median())-c_)<0.16]; g=list(set(g)|set(e for p in g for e in p.edges)|set(v for p in g for v in p.verts)); bmesh.ops.bisect_plane(bm,geom=g,plane_co=Vector(c_+ax_*hw*0.7),plane_no=Vector(ax_),clear_outer=True)
    bm.to_mesh(C_.data); bm.free()
if n=="rayan":     # the knot of the scarf is closed
    for o in [o for o,_ in LOW if o.name.startswith("low_scarf.")]:
        bm=bmesh.new(); bm.from_mesh(o.data); r_=bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary],sides=0); bmesh.ops.triangulate(bm,faces=r_["faces"]); [setattr(p,"smooth",True) for p in bm.faces]; bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); bm.to_mesh(o.data); bm.free(); print("knot closed",len(r_["faces"]))
SECOND=("pants","vest","gloves","hood","hoodrim","shorts","socks","band","top","helmet","visor")      # lies directly on something else: gets its pictures in a separate round
if n=="nitro": SECOND+=("scarf","collarline","pad")
for o,_ in LOW: o["g"]=int(o.name.split(".")[0][4:] in SECOND)
total=sum(tris(o) for o,_ in LOW); print("triangles",total); sc["low"]=[o.name for o,_ in LOW]; sc["layers"]=[l for _,l in LOW]
for o,_ in LOW: o["layer"]=_
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,n+"_low.blend"),compress=True)
