# squeeze.py : packs an exported model tightly. Whole numbers instead of fractions, triangles in a good order, only movements that really move, own picture quality.
import json,struct,ctypes,os,sys,heapq
import numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16); CODE={np.dtype(v):k for k,v in CT.items()}
def library():
    from io_scene_gltf2.io.exp.meshopt import MeshoptEncoder
    st={"gltf_meshopt_extension":"EXT_meshopt_compression"}; MeshoptEncoder.load_library(st); return st["meshopt_encoder"]
def order(T,nv,size=24):      # neighbours one after the other: small file and quick to draw (Forsyth)
    use=[[] for _ in range(nv)]
    for t,q in enumerate(T):
        for v in q: use[v].append(t)
    left=np.array([len(u) for u in use]); pos=-np.ones(nv,int); done=np.zeros(len(T),bool); score=lambda v:-1.0 if not left[v] else (0.0 if pos[v]<0 else 0.75 if pos[v]<3 else (1-(pos[v]-3)/(size-3))**1.5)+2.0*left[v]**-0.5
    S=np.array([score(v) for v in range(nv)]); TS=S[T].sum(1); cache=[]; out=[]; nxt=0
    while len(out)<len(T):
        cand={t for v in cache for t in use[v] if not done[t]}
        if cand: b=max(cand,key=lambda t:TS[t])
        else:
            while done[nxt]: nxt+=1
            b=nxt
        out.append(b); done[b]=True; tri=[int(v) for v in T[b]]; old=cache; cache=(tri+[v for v in cache if v not in tri]); drop=cache[size:]; cache=cache[:size]
        for v in tri: left[v]-=1
        for v in drop: pos[v]=-1
        for i,v in enumerate(cache): pos[v]=i
        for v in cache+drop:
            n=score(v); d=n-S[v]; S[v]=n
            if d:
                for t in use[v]: TS[t]+=d
    return T[out]
def squeeze(src,dst,pics={},rot=13,nbits=9,uvbits=13):
    L=library(); raw=open(src,"rb").read(); jl=struct.unpack("<I",raw[12:16])[0]; J=json.loads(raw[20:20+jl]); BIN=raw[20+jl+8:]
    def view(i): v=J["bufferViews"][i]; o=v.get("byteOffset",0); return BIN[o:o+v["byteLength"]]
    def get(i):
        a=J["accessors"][i]; t=CT[a["componentType"]]; c=NC[a["type"]]; n=a["count"]; o=a.get("byteOffset",0); A=np.frombuffer(view(a["bufferView"]),t,n*c,o).reshape(n,c).copy() if "bufferView" in a else np.zeros((n,c),t)
        if "sparse" in a: s=a["sparse"]; ix=np.frombuffer(view(s["indices"]["bufferView"]),CT[s["indices"]["componentType"]],s["count"],s["indices"].get("byteOffset",0)); A[ix]=np.frombuffer(view(s["values"]["bufferView"]),t,s["count"]*c,s["values"].get("byteOffset",0)).reshape(-1,c)
        return A
    out=bytearray(); full=0; BV=[]; AC=[]; size={}
    def put(b,name,**k):     # a compressed part
        nonlocal full
        while len(out)%4: out.append(0)
        o=len(out); out.extend(b); cnt,st=k["count"],k["byteStride"]; v=dict(buffer=1,byteOffset=full,byteLength=cnt*st,extensions=dict(EXT_meshopt_compression=dict(buffer=0,byteOffset=o,byteLength=len(b),**k)))
        if k["mode"]=="ATTRIBUTES" and k.pop("vertex",True): v["byteStride"]=st; v["target"]=34962
        if k["mode"]=="TRIANGLES": v["target"]=34963
        full+=(cnt*st+3)//4*4; BV.append(v); size[name]=size.get(name,0)+len(b); return len(BV)-1
    ptr=lambda a:a.ctypes.data_as(ctypes.c_void_p)
    def verts(A,name,flt=None,bits=0,stride=None,anim=False):
        n=len(A)
        if flt: A=np.ascontiguousarray(A,np.float32); F=np.zeros((n,stride),np.uint8); (L.encodeFilterOct if flt=="OCTAHEDRAL" else L.encodeFilterQuat)(ptr(F),n,stride,bits,ptr(A)); A=F
        else: A=np.ascontiguousarray(A); A=np.frombuffer(A.tobytes(),np.uint8).reshape(n,-1); st=(A.shape[1]+3)//4*4; A=np.pad(A,((0,0),(0,st-A.shape[1])))
        A=np.ascontiguousarray(A); b=L.encodeVertexBufferBound(n,A.shape[1]); buf=(ctypes.c_ubyte*b)(); w=L.encodeVertexBuffer(buf,b,ptr(A),n,A.shape[1]); k=dict(byteStride=A.shape[1],count=n,mode="ATTRIBUTES")
        if flt: k["filter"]=flt
        i=put(bytes(buf[:w]),name,**k)
        if anim: BV[i].pop("byteStride",None); BV[i].pop("target",None)
        return i
    def acc(v,ct,typ,n,norm=False,off=0,**k): a=dict(bufferView=v,componentType=ct,count=n,type=typ,**k); norm and a.update(normalized=True); off and a.update(byteOffset=off); AC.append(a); return len(AC)-1
    # all skinned parts share one box, which goes into the bones
    P=[(m,p) for m in J["meshes"] for p in m["primitives"]]; allp=np.concatenate([get(p["attributes"]["POSITION"]) for _,p in P]); lo,hi=allp.min(0),allp.max(0); C=(lo+hi)/2; S=float((hi-lo).max()/2)*1.02
    for m,p in P:
        A={k:get(v) for k,v in p["attributes"].items()}; T=get(p["indices"]).reshape(-1,3).astype(np.int64); n=len(A["POSITION"]); T=order(T,n); first=-np.ones(n,int); seq=[]
        for v in T.ravel():
            if first[v]<0: first[v]=len(seq); seq.append(v)
        T=first[T].astype(np.uint32); n=len(seq); A={k:v[seq] for k,v in A.items()}; at={}
        q=(np.round((A["POSITION"]-C)/S*8191)*4).astype(np.int16); at["POSITION"]=acc(verts(q,"place"),5122,"VEC3",n,True,min=[float(x)/32767 for x in q.min(0)],max=[float(x)/32767 for x in q.max(0)])
        N=A["NORMAL"]/np.maximum(np.linalg.norm(A["NORMAL"],axis=1),1e-9)[:,None]; at["NORMAL"]=acc(verts(np.c_[N,np.zeros(n)],"direction","OCTAHEDRAL",nbits,8),5122,"VEC3",n,True)
        if "TEXCOORD_0" in A: at["TEXCOORD_0"]=acc(verts(np.round(np.clip(A["TEXCOORD_0"],0,1)*(2**uvbits-1)).astype(np.uint16)*0+np.minimum(np.round(np.clip(A["TEXCOORD_0"],0,1)*2**uvbits)*2**(16-uvbits),65535).astype(np.uint16),"picture place"),5123,"VEC2",n,True)
        W=A["WEIGHTS_0"].astype(float); W/=W.sum(1)[:,None]; Q=np.floor(W*255).astype(int); r=255-Q.sum(1); fr=np.argsort(-(W*255-Q),axis=1)
        for i in range(n): Q[i,fr[i,:r[i]]]+=1
        jt=A["JOINTS_0"].astype(np.uint8); jt[Q==0]=0; at["JOINTS_0"]=acc(verts(jt,"bones"),5121,"VEC4",n); at["WEIGHTS_0"]=acc(verts(Q.astype(np.uint8),"bones"),5121,"VEC4",n,True)
        tg=[]
        for t in p.get("targets",[]):
            d=(np.round(get(t["POSITION"])[seq]/S*8191)*4).clip(-32767,32767).astype(np.int16); x=dict(POSITION=acc(verts(d,"face"),5122,"VEC3",n,True,min=[float(x)/32767 for x in d.min(0)],max=[float(x)/32767 for x in d.max(0)]))
            if "NORMAL" in t: x["NORMAL"]=acc(verts(np.round(get(t["NORMAL"])[seq]*127).clip(-127,127).astype(np.int8),"face"),5120,"VEC3",n,True)
            tg.append(x)
        p["attributes"]=at; tg and p.update(targets=tg); I=np.ascontiguousarray(T.ravel(),np.uint32); b=L.encodeIndexBufferBound(len(I),n); buf=(ctypes.c_ubyte*b)(); w=L.encodeIndexBuffer(buf,b,ptr(I),len(I)); st=2 if n<65536 else 4; p["indices"]=acc(put(bytes(buf[:w]),"triangles",byteStride=st,count=len(I),mode="TRIANGLES"),5123 if st==2 else 5125,"SCALAR",len(I))
    for s in J["skins"]: M=get(s["inverseBindMatrices"]).reshape(-1,4,4).transpose(0,2,1).astype(float); D=np.eye(4); D[:3,:3]*=S; D[:3,3]=C; M=(M@D).transpose(0,2,1).reshape(-1,16).astype(np.float32); s["inverseBindMatrices"]=acc(verts(M,"skeleton",anim=True),5126,"MAT4",len(M))
    # movements: turns as small whole numbers, and only for bones that move
    RQ=[];VT=[];SM=[]; no=J["nodes"]; dropped=0
    for a in J.get("animations",[]):
        ch=[]; sm=[]
        for c in a["channels"]:
            s=a["samplers"][c["sampler"]]; t=get(s["input"])[:,0]; v=get(s["output"]).astype(float); path=c["target"]["path"]; nd=no[c["target"]["node"]]; rest=np.array(nd.get(path,[0,0,0,1] if path=="rotation" else [0,0,0] if path=="translation" else [1,1,1]),float)
            if s.get("interpolation","LINEAR")!="LINEAR": raise SystemExit("only straight steps are supported: "+s["interpolation"])
            if path=="rotation":
                for i in range(1,len(v)):
                    if v[i]@v[i-1]<0: v[i]=-v[i]
                same=(np.abs(np.abs(v@rest)-1)<2e-7).all()
            else: same=np.abs(v-rest).max()<(4e-5 if path=="translation" else 1e-3)
            if same: dropped+=1; continue
            sm.append((path,t,v)); ch.append(dict(sampler=len(sm)-1,target=c["target"]))
        a["channels"]=ch; a["_s"]=sm
    rots=[v for a in J["animations"] for p_,t,v in a["_s"] if p_=="rotation"]; vecs=[v for a in J["animations"] for p_,t,v in a["_s"] if p_!="rotation"]
    rv=verts(np.concatenate(rots),"movements","QUATERNION",rot,8,anim=True); mv=verts(np.round(np.concatenate(vecs)*2**16).astype(np.float64).astype(np.float32)/2**16,"movements",anim=True) if vecs else None
    tm={}; ts=[]; o=0
    for a in J["animations"]:
        for _,t,_v in a["_s"]:
            k=t.tobytes()
            if k not in tm: tm[k]=o; ts.append(t); o+=len(t)*4
    tv=verts(np.concatenate(ts)[:,None].astype(np.float32),"movements",anim=True); ta={}; ro=vo=0
    for a in J["animations"]:
        S_=[]
        for path,t,v in a.pop("_s"):
            k=t.tobytes()
            if k not in ta: ta[k]=acc(tv,5126,"SCALAR",len(t),off=tm[k],min=[float(t.min())],max=[float(t.max())])
            if path=="rotation": x=acc(rv,5122,"VEC4",len(v),True,off=ro); ro+=len(v)*8
            else: x=acc(mv,5126,"VEC3",len(v),off=vo); vo+=len(v)*12
            S_.append(dict(input=ta[k],output=x,interpolation="LINEAR"))
        a["samplers"]=S_
    for im in J.get("images",[]):      # pictures with the quality each one needs
        b=open(pics[im["name"].split("_")[-1]],"rb").read(); im["name"]=im["name"].split("_")[-1]
        while len(out)%4: out.append(0)
        BV.append(dict(buffer=0,byteOffset=len(out),byteLength=len(b))); out.extend(b); im["bufferView"]=len(BV)-1; im["mimeType"]="image/webp"; size["pictures"]=size.get("pictures",0)+len(b)
    for t in J.get("textures",[]):
        if "source" in t: t["extensions"]={"EXT_texture_webp":{"source":t.pop("source")}}
    while len(out)%4: out.append(0)
    J["buffers"]=[dict(byteLength=len(out)),dict(byteLength=full,extensions={"EXT_meshopt_compression":{"fallback":True}})]; J["bufferViews"]=BV; J["accessors"]=AC; ex=set(J.get("extensionsUsed",[]))|{"EXT_meshopt_compression","KHR_mesh_quantization","EXT_texture_webp"}; J["extensionsUsed"]=sorted(ex); J["extensionsRequired"]=["EXT_meshopt_compression","EXT_texture_webp","KHR_mesh_quantization"]
    def slim(x): return {k:slim(v) for k,v in x.items()} if isinstance(x,dict) else [slim(v) for v in x] if isinstance(x,list) else round(x,6) if isinstance(x,float) else x
    js=json.dumps(slim(J),separators=(",",":")).encode(); js+=b" "*(-len(js)%4); size["description"]=len(js); f=struct.pack("<4sII",b"glTF",2,12+8+len(js)+8+len(out))+struct.pack("<I4s",len(js),b"JSON")+js+struct.pack("<I4s",len(out),b"BIN\0")+bytes(out); open(dst,"wb").write(f)
    print("packed %.0f KB:"%(len(f)/1024),", ".join("%s %.0f"%(k,v/1024) for k,v in sorted(size.items(),key=lambda x:-x[1])),"| still tracks left out",dropped)
