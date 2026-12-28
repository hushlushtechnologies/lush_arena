# Shapes one of our own figures out of the free base figures (CC0): blends, moves and scales regions with soft falloff.
from kit import *
import numpy as np
HEAD=(44,29,27,37,28,45,47,49,46,48); NECK=6
def co(o): a=np.empty(len(o.data.vertices)*3); o.data.vertices.foreach_get("co",a); return a.reshape(-1,3)
def put(o,a): o.data.vertices.foreach_set("co",a.astype(np.float32).ravel()); o.data.update()
def sets(o):
    fs=np.empty(len(o.data.polygons),dtype=np.int32); o.data.attributes[".sculpt_face_set"].data.foreach_get("value",fs); d={}
    for p in o.data.polygons: d.setdefault(int(fs[p.index]),set()).update(p.vertices)
    return {k:np.array(sorted(v)) for k,v in d.items()}
def smoothstep(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
class Fig:
    def __init__(s,mix,body=None):   # mix 0 = male, 1 = female; the head and the body can differ
        m,f=bpy.data.objects["GEO-body_male_stylized"],bpy.data.objects["GEO-body_female_stylized"]; s.o=m; s.S=sets(m)
        s.v=co(m)*(1-mix)+co(f)*mix; em=np.array([bpy.data.objects[m.name+".eye.L"].matrix_world.translation[:]]); ef=np.array([bpy.data.objects[f.name+".eye.L"].matrix_world.translation[:]]); s.eye=(em*(1-mix)+ef*mix)[0]; s.er=0.0385
        if body is not None:
            b=co(m)*(1-body)+co(f)*body; nk=s.S[NECK]; cb=b[nk].mean(0); ch=s.v[nk].mean(0); d=cb-ch; z=b[nk][:,2]; w=np.zeros(len(b)); w[nk]=smoothstep(np.percentile(z,20),np.percentile(z,90),z); w[np.unique(np.concatenate([s.S[k] for k in HEAD]))]=1; s.v=b*(1-w[:,None])+(s.v+d)*w[:,None]; s.eye=s.eye+d
        for n in [o.name for o in bpy.context.scene.objects]:
            if n!=m.name: bpy.data.objects.remove(bpy.data.objects[n])
        s.hv=np.unique(np.concatenate([s.S[k] for k in HEAD])); s.isHead=np.zeros(len(s.v),bool); s.isHead[s.hv]=True
    REF=np.array([0.06943228,-0.12018351,1.5918547]); REFR=0.059675
    def F(s,c): c=np.asarray(c,float); k=s.k; return np.array([c[0]*k,s.o0[1]+(c[1]-s.REF[1])*k,s.o0[2]+(c[2]-s.REF[2])*k])
    def frame(s): s.k=s.er/s.REFR; s.o0=s.eye.copy()
    def fall(s,c,r,p=1.0): d=np.linalg.norm(s.v-s.F(c),axis=1)/(r*s.k); w=np.clip(1-d*d,0,1)**2; return w**p
    def both(s,c): c=np.asarray(c,float); return [c,c*np.array([-1,1,1])]
    def move(s,c,r,d,only=None,sym=True,p=1.0):
        for i,k in enumerate(s.both(c) if sym else [np.asarray(c,float)]):
            w=s.fall(k,r,p); 
            if only is not None: w=w*only
            dd=np.asarray(d,float)*s.k*(np.array([-1,1,1]) if i else 1); s.v+=w[:,None]*dd
    def scale(s,c,r,k,only=None,sym=True,p=1.0):
        k=np.asarray(k,float)*np.ones(3)
        for q in (s.both(c) if sym else [np.asarray(c,float)]):
            w=s.fall(q,r,p)
            if only is not None: w=w*only
            s.v+=w[:,None]*(s.v-s.F(q))*(k-1)
    def bigeyes(s,k):      # eyeball and lids grow together, the area around follows softly
        e=s.eye.copy()
        for q in s.both(e):
            d=np.linalg.norm(s.v-q,axis=1); w=1-smoothstep(s.er*1.25,s.er*2.5,d); w*=s.isHead; s.v+=w[:,None]*(s.v-q)*(k-1)
        s.er*=k; s.big=k
    def headscale(s,k,pivot_drop=0.0):
        nz=s.v[s.S[NECK]][:,2]; lo,hi=np.percentile(nz,35),np.percentile(nz,92); w=smoothstep(lo,hi,s.v[:,2]); w[s.isHead]=1; mask=np.zeros(len(s.v)); mask[s.hv]=1; mask[s.S[NECK]]=1; w=w*mask
        py=s.v[s.S[NECK]][:,1].mean(); pv=np.array([0,py,(lo+hi)/2]); s.v+=w[:,None]*(s.v-pv)*(k-1); s.eye=pv+(s.eye-pv)*k; s.er*=k; s.hk=k
    def shift(s,d): s.v=s.v+np.asarray(d); s.eye=s.eye+np.asarray(d)
    def done(s): put(s.o,s.v)
