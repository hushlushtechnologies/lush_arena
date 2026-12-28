# bake.py <name> [size] : one picture set for the whole light figure: colour, roughness and metal, small forms, glow. Result: <name>_bake.blend and r/bk/<name>_*.png
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from hero import *
import time
TRY=os.environ.get('TRY')
a=sys.argv[sys.argv.index("--")+1:]; n=a[0]; SZ=int(a[1]) if len(a)>1 else 2048; sc=bpy.context.scene; O=bpy.data.objects; low=[O[x] for x in sc["low"]]; high=[o for o in sc.objects if o.type=="MESH" and o not in low]
if O.get("fullbody"): O.remove(O["fullbody"]); high=[o for o in sc.objects if o.type=="MESH" and o not in low]
base=lambda o:o.name.split(".")[0]; lay=lambda o:o["layer"]; T0=time.time()
def only(L,act=None):
    for x in bpy.context.selected_objects: x.select_set(False)
    for x in L: x.hide_set(False); x.select_set(True)
    bpy.context.view_layer.objects.active=act or L[0]
# ---------------------------------------------------------------- flat layout
glass=[o for o in low if lay(o)=="glass"]; body=[o for o in low if lay(o)!="glass"]; SC=dict(skin=1.0,brow=1.3,lash=0.25,teeth=0.4,mouth=0.35,tongue=0.4,eye=1.15,hair=0.62,cloth=0.92,glove=0.95,gear=0.95,knit=1.0,prop=1.25,shoe=0.78,helm=1.1,band=1.1,hood=0.8)
mul={}
for o in body:
    me=o.data; keep=lay(o)=="skin"
    if keep:
        u=me.uv_layers[0]; q=np.empty(len(me.loops)*2); u.data.foreach_get("uv",q); q=q.reshape(-1,2); tile=np.floor(q[:,0]).astype(int); vi=np.empty(len(me.loops),dtype=np.int32); me.loops.foreach_get("vertex_index",vi); V=co(o); hz=O["rig"].data.bones["head"].head_local.z-0.02; m=np.ones(len(tile))
        for t in np.unique(tile): z=V[vi[tile==t]]; m[tile==t]=1.75 if z[:,2].mean()>hz else 1.05
        mul[o.name]=m; u.name="atlas"
    else:
        while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
        me.uv_layers.new(name="atlas")
import heapq
def charts(o,ang=74,small=0.012):      # cuts a surface into a few large pieces that can lie flat
    me=o.data; nf=len(me.polygons); N=np.empty(nf*3); me.polygons.foreach_get("normal",N); N=N.reshape(-1,3); Ar=np.empty(nf); me.polygons.foreach_get("area",Ar); Ar=np.maximum(Ar,1e-10); ef={}
    for p in me.polygons:
        for k in p.edge_keys: ef.setdefault(k,[]).append(p.index)
    nb=[[] for _ in range(nf)]; V=co(o)
    for (i,j),fs in ef.items():
        if len(fs)==2: l=float(np.linalg.norm(V[i]-V[j])); nb[fs[0]].append((fs[1],l)); nb[fs[1]].append((fs[0],l))
    lab=-np.ones(nf,int); S_=[]; ca=math.cos(math.radians(ang)); 
    for s in np.argsort(-Ar):
        if lab[s]>=0: continue
        c=len(S_); m=N[s]*Ar[s]; H=[(0.0,int(s))]; ar=0
        while H:
            _,f_=heapq.heappop(H)
            if lab[f_]>=0: continue
            u=m/np.linalg.norm(m)
            if N[f_]@u<ca: continue
            lab[f_]=c; m=m+N[f_]*Ar[f_]; ar+=Ar[f_]; u=m/np.linalg.norm(m)
            for g,_l in nb[f_]:
                if lab[g]<0 and N[g]@u>ca: heapq.heappush(H,(1-float(N[g]@u)+0.15*float(1-N[g]@N[f_]),g))
        S_.append([m,ar])
    tot=Ar.sum(); mem=[list(np.where(lab==c)[0]) for c in range(len(S_))]; todo=[(S_[c][1],c) for c in range(len(S_))]; heapq.heapify(todo)      # small pieces join the neighbour they share most with
    while todo:
        ar,c=heapq.heappop(todo)
        if not mem[c] or ar!=S_[c][1]: continue
        if ar>small*tot: break
        B={}
        for f_ in mem[c]:
            for g,l in nb[f_]:
                if lab[g]!=c: B[lab[g]]=B.get(lab[g],0)+l
        u=S_[c][0]/max(np.linalg.norm(S_[c][0]),1e-12); best=None
        for d,l in B.items():
            q=float(u@(S_[d][0]/max(np.linalg.norm(S_[d][0]),1e-12)))
            if q>-0.35 or ar<0.002*tot: v=l*(1.05+q); best=(v,d) if best is None or v>best[0] else best
        if best is None: continue
        d=best[1]; lab[mem[c]]=d; mem[d]+=mem[c]; mem[c]=[]; S_[d]=[S_[d][0]+S_[c][0],S_[d][1]+ar]; heapq.heappush(todo,(S_[d][1],d))
    sm=np.zeros(len(me.edges),bool); ei={tuple(sorted(e.vertices)):e.index for e in me.edges}
    for k,fs in ef.items():
        if len(fs)!=2 or lab[fs[0]]!=lab[fs[1]]: sm[ei[tuple(sorted(k))]]=True
    me.edges.foreach_set("use_seam",sm); return sum(1 for m in mem if m)
rest=[o for o in body if lay(o)!="skin"]; tot_=0
for o in rest: tot_+=charts(o,small=0.004 if lay(o)=="hair" else 0.02)
print("pieces",tot_,"%.0fs"%(time.time()-T0),flush=True); only(rest); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.unwrap(method="ANGLE_BASED",fill_holes=True,correct_aspect=False,margin=0.001); bpy.ops.object.mode_set(mode="OBJECT")
print("unwrap %.0fs"%(time.time()-T0),flush=True); only(body); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT"); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode="OBJECT")
for o in body:
    u=o.data.uv_layers["atlas"]; q=np.empty(len(o.data.loops)*2); u.data.foreach_get("uv",q); q=q.reshape(-1,2)*(mul[o.name][:,None] if o.name in mul else SC.get(lay(o),1)); u.data.foreach_set("uv",q.ravel().astype(np.float32))
from pack import pack
pack(body); print("layout %.0fs"%(time.time()-T0),flush=True)
if TRY=="uv":
    ta=0;fl=0
    A_=np.zeros((1024,1024,3),dtype=np.float32); rnd_=np.random.RandomState(3)
    for o in body:
        q=np.empty(len(o.data.loops)*2); o.data.uv_layers["atlas"].data.foreach_get("uv",q); q=q.reshape(-1,2); cc=rnd_.rand(3)*0.7+0.3; ar0=0
        for p in o.data.polygons:
            z=q[list(p.loop_indices)]; ar=0.5*sum(z[i,0]*z[(i+1)%len(z),1]-z[(i+1)%len(z),0]*z[i,1] for i in range(len(z))); ta+=abs(ar); ar0+=abs(ar); fl+=ar<0; c_=(z.mean(0)*1023).astype(int).clip(0,1023); e_=max(1,int(math.sqrt(abs(ar))*1023*0.6)); A_[max(0,c_[1]-e_):c_[1]+e_,max(0,c_[0]-e_):c_[0]+e_]=cc
        print("   %-18s %.1f%%"%(o.name,ar0*100))
    print("filled %.0f%%, turned over %d"%(ta*100,fl)); i=bpy.data.images.new("uv",1024,1024); i.pixels.foreach_set(np.dstack([A_,np.ones((1024,1024,1),dtype=np.float32)]).ravel()); i.filepath_raw=os.path.join(HERE,"r","uv.png"); i.file_format="PNG"; i.save(); sys.exit(0)

# ---------------------------------------------------------------- what each channel shows
gpu(sc,24,64,64); sc.cycles.use_denoising=False; sc.cycles.use_adaptive_sampling=False; mats=set(m for o in high for m in o.data.materials if m); chan={}
for m in mats:
    nt=m.node_tree; b=next((x for x in nt.nodes if x.type=="BSDF_PRINCIPLED"),None); out=next(x for x in nt.nodes if x.type=="OUTPUT_MATERIAL" and x.is_active_output); L=nt.links; orig=out.inputs[0].links[0].from_socket
    if not b: continue
    def val(s):     # the socket itself or a constant
        i=b.inputs[s]
        if i.links: return i.links[0].from_socket
        if i.type=="RGBA": r=nt.nodes.new("ShaderNodeRGB"); r.outputs[0].default_value=i.default_value[:]; return r.outputs[0]
        r=nt.nodes.new("ShaderNodeValue"); r.outputs[0].default_value=i.default_value; return r.outputs[0]
    e1=nt.nodes.new("ShaderNodeEmission"); L.new(val("Base Color"),e1.inputs[0]); e2=nt.nodes.new("ShaderNodeEmission"); cb=nt.nodes.new("ShaderNodeCombineColor"); ao=nt.nodes.new("ShaderNodeAmbientOcclusion"); ao.samples=6; ao.inputs["Distance"].default_value=0.16; L.new(ao.outputs["AO"],cb.inputs[0]); L.new(val("Roughness"),cb.inputs[1]); L.new(val("Metallic"),cb.inputs[2]); L.new(cb.outputs[0],e2.inputs[0]); e3=nt.nodes.new("ShaderNodeEmission"); L.new(val("Emission Color"),e3.inputs[0]); L.new(val("Emission Strength"),e3.inputs[1]); chan[m]=(L,out,orig,e1,e2,e3)
def channel(k):
    for L,out,orig,e1,e2,e3 in chan.values(): L.new({"col":e1.outputs[0],"orm":e2.outputs[0],"glow":e3.outputs[0],"nrm":orig}[k],out.inputs[0])
IM={}; lm=bpy.data.materials.new("bk"); lm.use_nodes=True; tn=lm.node_tree.nodes.new("ShaderNodeTexImage"); lm.node_tree.nodes.active=tn
for k,fill in (("col",(0.5,0.5,0.5,1)),("orm",(1,0.6,0,1)),("nrm",(0.5,0.5,1,1)),("glow",(0,0,0,1))):
    i=bpy.data.images.new(k,SZ,SZ,alpha=False,float_buffer=True); i.colorspace_settings.name="Non-Color"; i.generated_color=fill; i.pixels[:]; IM[k]=i
used=set(x for o in low if "src" in o for x in o["src"].split(";")); SKIP=("fly","lashes","eye1L","eye1R","eye0L","eye0R","brows","lash"); deco=[o for o in high if o.name not in used and base(o) not in SKIP]; print("details without own shape:",sorted(set(base(o) for o in deco))); deco=[o for o in deco if base(o) not in("cubeglass","glens","lglass") and not(n=="blaze" and base(o)=="trim" and np.mean([v.co.z for v in o.data.vertices])<1.0)]      # BLAZE: the trim at the hems lies half inside the cloth
for o in high: o.hide_render=base(o) in("eye1L","eye1R","fly","lashes") or (o.data.materials and o.data.materials[0] and "glass" in o.data.materials[0].name) or base(o) in("cubeglass","glens","lglass")
for o in low: o.hide_render=True; o.data.materials.clear(); o.data.materials.append(lm)
EXT=dict(skin=(0.004,0.012),brow=(0.004,0.012),eye=(0.006,0.05),hair=(0.012,0.034),shoe=(0.012,0.032),cloth=(0.014,0.034),glove=(0.009,0.022),gear=(0.010,0.026),knit=(0.008,0.022),prop=(0.006,0.018),helm=(0.012,0.03),band=(0.008,0.02),hood=(0.012,0.032)); CONST=dict(lash=((0.010,0.007,0.006),0.6),teeth=((0.93,0.92,0.90),0.25),mouth=((0.16,0.012,0.022),0.55),tongue=((0.62,0.13,0.17),0.4))
if n=="blaze": EXT["cloth"]=(0.024,0.046)      # wide folds
bk=sc.render.bake; bk.use_selected_to_active=True; bk.margin=10; bk.margin_type="ADJACENT_FACES"; bk.use_clear=False
GROUP=dict(skin="skin",brow="eyes",eye="eyeb",hair="hair",cloth="cloth",glove="cloth",shoe="cloth",hood="cloth",helm="cloth",band="cloth",gear="gear",knit="knit",prop="prop"); EXT["eyes"]=EXT["eyeb"]=(0.006,0.05); EXT["cloth1"]=EXT["cloth"]; job={}; grp=lambda o:GROUP[lay(o)]+("1" if GROUP[lay(o)]=="cloth" and o.get("g") else "")      # things that belong together are baked together
for o in high:     # finished shapes, so that nothing has to be calculated again for each picture
    if o.modifiers: applymods(o)
    me=o.data; V=co(o); lo_,hi_=V.min(0),V.max(0)       # patterns keep their place when things are joined
    for nm,q in (("oc",V),("gc",(V-lo_)/np.maximum(hi_-lo_,1e-6))): me.attributes.new(nm,"FLOAT_VECTOR","POINT").data.foreach_set("vector",q.astype(np.float32).ravel())
    if me.uv_layers:
        ac=(me.uv_layers.active or me.uv_layers[0]).name; [me.uv_layers.remove(me.uv_layers[x]) for x in [u.name for u in me.uv_layers] if x!=ac]; me.uv_layers[0].name="UVMap"
for m in mats:
    nt=m.node_tree
    for x in [x for x in nt.nodes if x.type=="TEX_COORD"]:
        for s,nm in (("Object","oc"),("Generated","gc")):
            for l in list(x.outputs[s].links): q=nt.nodes.new("ShaderNodeAttribute"); q.attribute_name=nm; nt.links.new(q.outputs["Vector"],l.to_socket)
    for x in list(nt.nodes):       # patterns without a given place use the measures of the thing
        if x.type in("TEX_NOISE","TEX_WAVE","TEX_VORONOI") and not x.inputs["Vector"].is_linked: q=nt.nodes.new("ShaderNodeAttribute"); q.attribute_name="gc"; nt.links.new(q.outputs["Vector"],x.inputs["Vector"])
def jn(L,nm):
    if not L: return None
    vis=[x.hide_render for x in L]; L=[x for x in L if not x.hide_render] or L; only(L); (len(L)>1 and bpy.ops.object.join()); o=bpy.context.view_layer.objects.active; o.name=nm; o.hide_render=False; return o
for o in body:
    if "src" in o and lay(o) in EXT:
        c=o.copy(); c.data=o.data.copy(); sc.collection.objects.link(c); c.vertex_groups.clear(); g=job.setdefault(grp(o),[set(),[]]); g[0]|=set(o["src"].split(";")); g[1].append(c)
        if c.data.shape_keys: c.shape_key_clear()
        if "p0" in c.data.attributes: q=np.empty(len(c.data.vertices)*3,dtype=np.float32); c.data.attributes["p0"].data.foreach_get("vector",q); c.data.vertices.foreach_set("co",q); c.data.update()
for g,(src,L) in job.items(): only(L); (len(L)>1 and bpy.ops.object.join()); job[g]=(src,bpy.context.view_layer.objects.active); job[g][1].hide_render=True
PROPD=("ballseam","keyslot","flamecore","gemring"); dp=[x for x in deco if base(x) in PROPD]; dt=[x for x in deco if base(x)=="tie"]; HD=jn([x for x in deco if x not in dp and x not in dt],"Hdeco"); HS={g:jn([O[x] for x in src if x in O]+(dp if g=="prop" else dt if g=="hair" else []),"H"+g) for g,(src,_) in job.items()}
print("ready %.0fs"%(time.time()-T0),flush=True)
for ch in ("col","orm","glow","nrm"):
    channel(ch); tn.image=IM[ch]; sc.cycles.samples={"col":12,"orm":20,"glow":4,"nrm":24}[ch]; t0=time.time()
    for g,(src,o) in job.items():
        S_=[HS[g]]+([HD] if HD and g not in("skin","eyes","eyeb","prop","hair") else [])
        if (ch=="glow" and g in("eyes","eyeb")) or (ch=="nrm" and g=="eyeb"): continue
        o.hide_render=False; only(S_+[o],o); bpy.ops.object.bake(type="NORMAL" if ch=="nrm" else "EMIT",use_clear=False,use_selected_to_active=True,cage_extrusion=EXT[g][0],max_ray_distance=EXT[g][1],margin=10); o.hide_render=True; TRY and print("   ",ch,g,"%.1fs"%(time.time()-t0),flush=True)
    # single-colour parts; they also need a smooth surface, or the neighbours in the picture spill into them
    if True:
        bk.use_selected_to_active=False; em=lm.node_tree.nodes.get("cc") or lm.node_tree.nodes.new("ShaderNodeEmission"); em.name="cc"; out=next(x for x in lm.node_tree.nodes if x.type=="OUTPUT_MATERIAL"); pl=out.inputs[0].links[0].from_socket; lm.node_tree.links.new(em.outputs[0],out.inputs[0])
        for o in body:
            if lay(o) in CONST: c,r=CONST[lay(o)]; em.inputs[0].default_value=(*c,1) if ch=="col" else (1,r,0,1) if ch=="orm" else (0.5,0.5,1,1) if ch=="nrm" else (0,0,0,1); only([o]); o.hide_render=False; bpy.ops.object.bake(type="EMIT",use_clear=False,use_selected_to_active=False,margin=6); o.hide_render=True
        lm.node_tree.links.new(pl,out.inputs[0]); bk.use_selected_to_active=True
    print(ch,"%.0fs"%(time.time()-t0))
# where are eyes, hair and the scalp between the locks?
MK=bpy.data.images.new("mask",SZ//2,SZ//2,alpha=False,float_buffer=True); MK.colorspace_settings.name="Non-Color"; MK.generated_color=(0,0,0,1); MK.pixels[:]; tn.image=MK; bk.use_selected_to_active=False; mt=lm.node_tree; em=mt.nodes["cc"]; at=mt.nodes.new("ShaderNodeAttribute"); at.attribute_name="scalp"; cb=mt.nodes.new("ShaderNodeCombineColor"); mt.links.new(at.outputs["Fac"],cb.inputs[0]); mt.links.new(em.outputs[0],next(x for x in mt.nodes if x.type=="OUTPUT_MATERIAL").inputs[0]); mt.links.new(cb.outputs[0],em.inputs[0]); sc.cycles.samples=1
for o in body:
    if lay(o) in("skin","eye","hair") or "scalp" in o.data.attributes: cb.inputs[1].default_value=float(lay(o)=="eye"); cb.inputs[2].default_value=float(lay(o)=="hair"); only([o]); o.hide_render=False; bpy.ops.object.bake(type="EMIT",use_clear=False,use_selected_to_active=False,margin=8); o.hide_render=True
MK.scale(SZ,SZ)
# the skin behind the lips takes the colour of the mouth
MI=bpy.data.images.new("inner",SZ,SZ,alpha=False,float_buffer=True); MI.colorspace_settings.name="Non-Color"; MI.generated_color=(0,0,0,1); MI.pixels[:]; tn.image=MI
for o in [x for x in body if lay(x)=="skin"]:
    me=o.data; V=np.empty(len(me.vertices)*3); me.vertices.foreach_get("co",V); V=V.reshape(-1,3); fs=np.empty(len(me.polygons),dtype=np.int32); me.attributes[".sculpt_face_set"].data.foreach_get("value",fs); iv=np.unique([v for p in me.polygons if fs[p.index] in(47,48) for v in p.vertices]).astype(int); w=np.zeros(len(V),dtype=np.float32)
    for v in iv: w[v]=smoothstep(0.004,0.017,V[v,1]-V[iv][np.abs(V[iv,0]-V[v,0])<0.009][:,1].min())
    me.attributes.new("inner","FLOAT","POINT").data.foreach_set("value",w); at.attribute_name="inner"; cb.inputs[1].default_value=0; cb.inputs[2].default_value=0; only([o]); o.hide_render=False; bpy.ops.object.bake(type="EMIT",use_clear=False,use_selected_to_active=False,margin=4); o.hide_render=True; me.attributes.remove(me.attributes["inner"])
channel("nrm")
# ---------------------------------------------------------------- finish the pictures
def arr(i): p=np.empty(SZ*SZ*4,dtype=np.float32); i.pixels.foreach_get(p); return p.reshape(SZ,SZ,4)
col,orm,nrm,glow=(arr(IM[k]) for k in ("col","orm","nrm","glow")); ao=np.clip(orm[:,:,:1],0,1); k=0.22; tint=np.array([0.50,0.36,0.46]); mk=arr(MK); c=np.clip(col[:,:,:3],0,1); hm=mk[:,:,2]>0.9
if mk[:,:,0].max()>0.5: hc=np.median(c[hm],axis=0)*0.72 if hm.any() else np.array([0.012,0.010,0.020]); q=smoothstep(0.15,0.75,mk[:,:,:1]); c=c*(1-q)+hc*q; orm[:,:,1]=np.where(hm,np.maximum(orm[:,:,1],0.62),orm[:,:,1]); ao=np.clip(orm[:,:,:1],0,1)
e_=mk[:,:,1]; orm[:,:,1]=np.where(e_>0.3,0.07,orm[:,:,1]); orm[:,:,2]=np.where(e_>0.3,0,orm[:,:,2]); k=np.where(hm[:,:,None],0.5,k); c=c*(1-k*(1-ao)*(1-tint)*1.6).clip(0,1); q=np.clip(arr(MI)[:,:,:1],0,1); c=c*(1-q)+np.array(CONST["mouth"][0])*q; orm[:,:,1:2]=orm[:,:,1:2]*(1-q)+CONST["mouth"][1]*q; GM=2.5
srgb=lambda x:np.where(x<=0.0031308,x*12.92,1.055*np.power(np.maximum(x,1e-9),1/2.4)-0.055)
def out(nm,a,size=None):
    i=bpy.data.images.new(nm,SZ,SZ,alpha=False); i.colorspace_settings.name="Non-Color"; q=np.ones((SZ,SZ,4),dtype=np.float32); q[:,:,:3]=np.clip(a[:,:,:3],0,1); i.pixels.foreach_set(q.ravel()); 
    if size and size!=SZ: i.scale(size,size)
    os.makedirs(os.path.join(HERE,"r","bk"),exist_ok=True); i.filepath_raw=os.path.join(HERE,"r","bk",nm+".png"); i.file_format="PNG"; i.save()
out(n+"_col",srgb(c)); out(n+"_orm",orm,SZ//2); out(n+"_nrm",nrm,SZ//2); out(n+"_glow",srgb(np.clip(glow[:,:,:3]/GM,0,1)),SZ//4); print("glow max",glow[:,:,:3].max())
sc["glowmax"]=GM; keepers=set(low)|{O["rig"]}
for g in job: O.remove(job[g][1])
for o in list(O):
    if o not in keepers: O.remove(o)
for o in low: o.hide_render=False
for i in [*IM.values(),MK]: bpy.data.images.remove(i)
from mend import mend; mend(n,[o for o in low if o.name in O])
bpy.ops.outliner.orphans_purge(do_recursive=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,n+"_bake.blend"),compress=True); print("done %.0fs"%(time.time()-T0))
