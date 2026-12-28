# Materials, all made of nodes: skin, eyes, hair, leather, cloth, metal, glass
from kit import *
class N:
    def __init__(s,name): s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.b=next(n for n in s.t.nodes if n.type=="BSDF_PRINCIPLED"); s.out=next(n for n in s.t.nodes if n.type=="OUTPUT_MATERIAL")
    def n(s,typ,**k):
        x=s.t.nodes.new("ShaderNode"+typ)
        for a,v in k.items():
            if hasattr(x,a) and not a[0].isupper(): setattr(x,a,v)
            else: x.inputs[a.replace("_"," ")].default_value=v
        return x
    def l(s,a,b): s.t.links.new(a,b)
    def attr(s,n): x=s.n("Attribute"); x.attribute_name=n; return x.outputs["Fac"]
    def mix(s,fac,a,b,mode="MIX"):
        x=s.t.nodes.new("ShaderNodeMix"); x.data_type="RGBA"; x.blend_type=mode; I=[i for i in x.inputs if i.enabled]; f=x.inputs[0]; A=x.inputs[6]; B=x.inputs[7]
        for q,v in ((f,fac),(A,a),(B,b)):
            if hasattr(v,"node"): s.l(v,q)
            elif isinstance(v,(int,float)): q.default_value=v
            else: q.default_value=(*v,1)
        return x.outputs[2]
    def math(s,op,a,b=None,c=None,clamp=False):
        x=s.n("Math"); x.operation=op; x.use_clamp=clamp
        for i,v in enumerate((a,b,c)):
            if v is None: continue
            if hasattr(v,"node"): s.l(v,x.inputs[i])
            else: x.inputs[i].default_value=v
        return x.outputs[0]
    def ramp(s,fac,stops,interp="LINEAR"):
        x=s.n("ValToRGB"); r=x.color_ramp; r.interpolation=interp
        while len(r.elements)<len(stops): r.elements.new(0.5)
        for e,(p,c) in zip(r.elements,stops): e.position=p; e.color=(*c,1) if len(c)==3 else c
        s.l(fac,x.inputs[0]); return x.outputs[0]
    def noise(s,scale,detail=4,rough=0.55,vec=None,dist=0):
        x=s.n("TexNoise"); x.inputs["Scale"].default_value=scale; x.inputs["Detail"].default_value=detail; x.inputs["Roughness"].default_value=rough; x.inputs["Distortion"].default_value=dist
        if vec is not None: s.l(vec,x.inputs["Vector"])
        return x.outputs[0]
    def obj(s): return s.n("TexCoord").outputs["Object"]
    def uv(s): return s.n("TexCoord").outputs["UV"]
    def mapping(s,vec,scale=(1,1,1),loc=(0,0,0),rot=(0,0,0)):
        x=s.n("Mapping"); x.inputs["Scale"].default_value=scale; x.inputs["Location"].default_value=loc; x.inputs["Rotation"].default_value=rot; s.l(vec,x.inputs["Vector"]); return x.outputs[0]
    def bump(s,h,strength=0.3,dist=0.002,normal=None):
        x=s.n("Bump"); x.inputs["Strength"].default_value=strength; x.inputs["Distance"].default_value=dist; s.l(h,x.inputs["Height"])
        if normal is not None: s.l(normal,x.inputs["Normal"])
        return x.outputs[0]
    def set(s,**k):
        for a,v in k.items():
            q=s.b.inputs[a.replace("_"," ")]
            if hasattr(v,"node"): s.l(v,q)
            else: q.default_value=(*v,1) if isinstance(v,tuple) and len(v)==3 and len(q.default_value)==4 else v
        return s.m
def skin(name,base,blush,lip,freck=0.0,freckc=(0.25,0.09,0.04)):
    n=N(name); o=n.obj(); a=n.mix(n.math("MULTIPLY",n.noise(18,4,0.6,o),0.35),base,tuple(x*0.86 for x in base)); a=n.mix(n.attr("blush"),a,blush)
    if freck>0:
        v=n.n("TexVoronoi"); v.inputs["Scale"].default_value=150; v.inputs["Randomness"].default_value=1; n.l(o,v.inputs["Vector"]); spots=n.ramp(v.outputs["Distance"],[(0.10,(1,1,1)),(0.30,(0,0,0))]); some=n.ramp(n.noise(75,2,0.5,o),[(0.50,(0,0,0)),(0.58,(1,1,1))]); k=n.math("MULTIPLY",n.math("MULTIPLY",spots,some),n.math("MULTIPLY",n.attr("freckle"),freck)); a=n.mix(k,a,freckc)
    a=n.mix(n.attr("lip"),a,lip); pores=n.noise(420,3,0.6,o); big=n.noise(60,3,0.5,o)
    nb=n.bump(n.math("ADD",n.math("MULTIPLY",pores,0.5),big),0.16,0.0012); r=n.math("ADD",0.45,n.math("MULTIPLY",pores,0.16)); r=n.math("SUBTRACT",r,n.math("MULTIPLY",n.attr("lip"),0.14))
    return n.set(Base_Color=a,Roughness=r,Normal=nb,Subsurface_Weight=0.22,Subsurface_Radius=(1.0,0.32,0.18),Subsurface_Scale=0.022,Specular_IOR_Level=0.42,Coat_Weight=0.03,Coat_Roughness=0.35)
def iris(name,inner,outer,ring=(0.02,0.012,0.01),R=1.0,ri=0.56,rp=0.25):
    n=N(name); o=n.obj(); x=n.n("SeparateXYZ"); n.l(o,x.inputs[0]); X,Y,Z=x.outputs; r=n.math("DIVIDE",n.math("SQRT",n.math("ADD",n.math("MULTIPLY",X,X),n.math("MULTIPLY",Z,Z))),R); ang=n.math("ARCTAN2",Z,X)
    c=n.n("CombineXYZ"); n.l(n.math("MULTIPLY",ang,3.2),c.inputs[0]); n.l(n.math("MULTIPLY",r,1.6),c.inputs[1]); fib=n.noise(7,5,0.7,c.outputs[0]); t=n.math("DIVIDE",n.math("SUBTRACT",r,rp),ri-rp); t=n.math("ADD",t,n.math("MULTIPLY",n.math("SUBTRACT",fib,0.5),0.7))
    col=n.ramp(t,[(0.0,inner),(0.55,outer),(0.92,tuple(q*0.35 for q in outer)),(1.0,ring)]); fibc=n.ramp(fib,[(0.3,(0.45,0.45,0.45)),(0.7,(1.5,1.5,1.5))]); col=n.mix(0.8,col,fibc,"MULTIPLY")
    low=n.math("MULTIPLY",n.math("SUBTRACT",0.0,Z),1.6/R,clamp=True); col=n.mix(low,col,(1.7,1.5,1.3),"MULTIPLY") if False else n.mix(n.math("MULTIPLY",low,0.36),col,tuple(min(1,q*2.2+0.05) for q in inner))
    pup=n.math("SMOOTH_MIN",1,0) if False else n.ramp(n.math("DIVIDE",r,1.0),[(rp-0.02,(0,0,0)),(rp+0.015,(1,1,1))]); col=n.mix(pup,(0.004,0.004,0.005),col)
    wv=n.noise(9,5,0.7,o); white=n.mix(n.math("MULTIPLY",wv,0.25),(0.86,0.85,0.84),(0.80,0.62,0.58)); edge=n.ramp(r,[(ri-0.012,(0,0,0)),(ri+0.035,(1,1,1))]); col=n.mix(edge,col,white)
    return n.set(Base_Color=col,Roughness=0.35,Subsurface_Weight=0.0,Specular_IOR_Level=0.2)
def cornea(name="cornea"):
    n=N(name); t=n.n("BsdfTransparent"); g=n.n("BsdfGlossy"); g.inputs["Roughness"].default_value=0.02; f=n.n("LayerWeight"); f.inputs["Blend"].default_value=0.5; m=n.n("MixShader"); n.l(n.math("ADD",0.06,n.math("MULTIPLY",n.math("POWER",f.outputs["Facing"],4.0),0.55)),m.inputs[0]); n.l(t.outputs[0],m.inputs[1]); n.l(g.outputs[0],m.inputs[2]); n.l(m.outputs[0],n.out.inputs[0]); return n.m
def hair(name,root,tip,streak=None,rough=0.38):
    n=N(name); u=n.uv(); st=n.noise(1,6,0.72,n.mapping(u,(46,1.3,1))); fine=n.noise(1,3,0.7,n.mapping(u,(120,2.2,1))); s=n.n("SeparateXYZ"); n.l(u,s.inputs[0]); c=n.ramp(s.outputs[1],[(0.0,tuple(q*0.35 for q in root)),(0.3,root),(1.0,tip)]); c=n.mix(n.ramp(st,[(0.35,(0,0,0)),(0.62,(1,1,1))]),n.mix(1.0,c,(0.45,0.42,0.45),"MULTIPLY"),c)
    if streak: c=n.mix(n.math("MULTIPLY",n.attr("streak"),0.85),c,streak)
    b=n.bump(n.math("ADD",st,n.math("MULTIPLY",fine,0.5)),0.75,0.004)
    return n.set(Base_Color=c,Roughness=rough,Normal=b,Specular_IOR_Level=0.55,Anisotropic=0.6,Sheen_Weight=0.15,Subsurface_Weight=0.0)
def leather(name,col,worn,rough=0.5,scale=1.0):
    n=N(name); o=n.obj(); v=n.n("TexVoronoi"); v.inputs["Scale"].default_value=330*scale; n.l(o,v.inputs["Vector"]); grain=v.outputs["Distance"]; big=n.noise(22*scale,5,0.65,o); fine=n.noise(260*scale,3,0.6,o)
    g=n.n("NewGeometry"); pt=n.ramp(g.outputs["Pointiness"],[(0.49,(0,0,0)),(0.58,(1,1,1))]); wear=n.math("MULTIPLY",pt,n.ramp(big,[(0.35,(0.15,0.15,0.15)),(0.65,(1,1,1))]))
    c=n.mix(n.ramp(big,[(0.3,(0,0,0)),(0.75,(1,1,1))]),tuple(q*0.62 for q in col),col); c=n.mix(n.math("MULTIPLY",wear,0.75),c,worn); r=n.math("ADD",rough-0.12,n.math("MULTIPLY",big,0.3))
    b=n.bump(n.math("ADD",n.math("MULTIPLY",grain,0.8),n.math("MULTIPLY",fine,0.4)),0.35,0.0012,n.bump(big,0.35,0.004)); return n.set(Base_Color=c,Roughness=r,Normal=b,Specular_IOR_Level=0.5,Coat_Weight=0.12,Coat_Roughness=0.4)
def cloth(name,col,dark=None,weave=900,rough=0.85,sheen=0.35,tint=(1,1,1)):
    n=N(name); o=n.obj(); u=n.uv(); a=n.n("TexWave"); a.inputs["Scale"].default_value=weave/6.28; a.bands_direction="X"; n.l(u,a.inputs["Vector"]); b=n.n("TexWave"); b.bands_direction="Y"; b.inputs["Scale"].default_value=weave/6.28; n.l(u,b.inputs["Vector"]); w=n.math("MULTIPLY",a.outputs[1],b.outputs[1])
    big=n.noise(9,5,0.6,o); fz=n.noise(500,2,0.7,o); c=n.mix(n.ramp(big,[(0.3,(0,0,0)),(0.7,(1,1,1))]),dark or tuple(q*0.8 for q in col),col); c=n.mix(n.math("MULTIPLY",w,0.18),c,tuple(q*0.55 for q in col))
    return n.set(Base_Color=c,Roughness=rough,Normal=n.bump(n.math("ADD",w,n.math("MULTIPLY",fz,0.6)),0.30,0.0009),Sheen_Weight=sheen,Sheen_Tint=tint,Specular_IOR_Level=0.2)
def knit(name,col,dark,nu=26,nv=150,stripe=None):   # stockinette stitches from the uv of a tube: u around, v along
    n=N(name); s=n.n("SeparateXYZ"); n.l(n.uv(),s.inputs[0]); U,V=s.outputs[0],s.outputs[1]; fu=n.math("FRACT",n.math("MULTIPLY",U,nu)); d=n.math("ABSOLUTE",n.math("SUBTRACT",fu,0.5)); vv=n.math("ADD",n.math("MULTIPLY",V,nv),n.math("MULTIPLY",d,1.5)); fv=n.math("FRACT",vv)
    leg=n.math("SUBTRACT",1.0,n.math("ABSOLUTE",n.math("SUBTRACT",n.math("MULTIPLY",d,4),1.0))); row=n.math("SINE",n.math("MULTIPLY",fv,3.14159)); h=n.math("MULTIPLY",n.math("POWER",n.math("MAXIMUM",leg,0.0),0.6),n.math("POWER",n.math("MAXIMUM",row,0.0),0.5)); fz=n.noise(700,3,0.7,n.obj()); big=n.noise(14,3,0.5,n.obj())
    c=n.mix(h,dark,col); c=n.mix(n.math("MULTIPLY",big,0.35),c,tuple(min(1,q*1.35) for q in col))
    if stripe:
        k=n.math("GREATER_THAN",n.math("FRACT",n.math("MULTIPLY",V,stripe[1])),stripe[2]); c=n.mix(n.math("MULTIPLY",k,1.0),c,n.mix(h,tuple(q*0.45 for q in stripe[0]),stripe[0]))
    return n.set(Base_Color=c,Roughness=0.92,Normal=n.bump(n.math("ADD",h,n.math("MULTIPLY",fz,0.35)),0.95,0.0055),Sheen_Weight=0.55,Sheen_Tint=(1,0.9,0.7),Specular_IOR_Level=0.1)
def metal(name,col,rough=0.3,dirt=0.5,sc=1.0):
    n=N(name); o=n.obj(); a=n.noise(40*sc,5,0.65,o); s=n.noise(1,3,0.6,n.mapping(o,(600*sc,40*sc,600*sc))); c=n.mix(n.math("MULTIPLY",n.ramp(a,[(0.45,(1,1,1)),(0.7,(0,0,0))]),dirt),col,tuple(q*0.22 for q in col)); return n.set(Base_Color=c,Metallic=1.0,Roughness=n.math("ADD",rough-0.1,n.math("MULTIPLY",a,0.32)),Normal=n.bump(n.math("ADD",a,n.math("MULTIPLY",s,0.3)),0.10,0.001))
def glass(name,col,rough=0.03,trans=0.85,emit=0.0):
    n=N(name); m=n.set(Base_Color=col,Roughness=rough,Transmission_Weight=trans,IOR=1.45,Coat_Weight=1.0,Coat_Roughness=0.02); 
    if emit: n.set(Emission_Color=col,Emission_Strength=emit)
    return m
def glow(name,col,s): n=N(name); return n.set(Base_Color=col,Emission_Color=col,Emission_Strength=s,Roughness=0.3)
def mirrorlens(name,a=(0.10,0.012,0.36),b=(0.75,0.10,0.55),c=(1.0,0.55,0.12)):
    n=N(name); s=n.n("SeparateXYZ"); r=n.n("TexCoord"); n.l(r.outputs["Reflection"],s.inputs[0]); t=n.math("ADD",n.math("MULTIPLY",s.outputs[2],0.55),0.42); col=n.ramp(t,[(0.0,(0.02,0.004,0.09)),(0.45,a),(0.66,b),(0.80,c),(0.90,(1.0,0.80,0.45)),(1.0,(0.75,0.35,1.0))]); return n.set(Base_Color=tuple(q*0.4 for q in a),Emission_Color=col,Emission_Strength=0.55,Roughness=0.04,Metallic=0.6,Coat_Weight=1.0,Coat_Roughness=0.02)

def lift(m,s):      # lets a colour glow a little by itself, so that it stays fresh in the shade
    b=next(n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED"); i=b.inputs["Base Color"]
    if i.links: m.node_tree.links.new(i.links[0].from_socket,b.inputs["Emission Color"])
    else: b.inputs["Emission Color"].default_value=i.default_value
    b.inputs["Emission Strength"].default_value=s; return m
