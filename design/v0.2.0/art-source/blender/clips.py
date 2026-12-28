# clips.py <name> : the movements of our people. Poses first, then the way between them, feet stay on the floor. Result: <name>_clips.blend (skeleton with actions)
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from hero import *
from mathutils import Quaternion
FPS=30; V_=Vector
def eu(x=0,y=0,z=0): return Matrix.Rotation(math.radians(z),3,"Z")@Matrix.Rotation(math.radians(y),3,"Y")@Matrix.Rotation(math.radians(x),3,"X")
class Act:
    def __init__(s,A,n,T):
        s.A=A; s.n=n; s.T=T; s.B=A.pose.bones; s.names=[b.name for b in s.B]
        for b in s.B: b.rotation_mode="QUATERNION"
        s.rest={b.name:A.data.bones[b.name].matrix_local.copy() for b in s.B}; s.head={k:m.translation.copy() for k,m in s.rest.items()}; r=s.rest; s.sh=s.head["armL"]; s.al=(s.head["foreL"]-s.head["armL"]).length+(s.head["handL"]-s.head["foreL"]).length; s.up=lambda:bpy.context.view_layer.update(); s.HB=s.head["hips"].z
    def reset(s):
        for b in s.B: b.matrix_basis=Matrix()
        s.up()
    def get(s): return {b.name:(b.location.copy(),b.rotation_quaternion.copy()) for b in s.B}
    def put(s,p):
        for b in s.B: b.location,b.rotation_quaternion=p[b.name]
        s.up()
    def make(s,fn): s.reset(); fn(); return s.get()
    def move(s,b,d): p=s.B[b]; p.matrix=Matrix.Translation(V_(d))@p.matrix; s.up()
    def turn(s,b,R): p=s.B[b]; h=p.matrix.translation.copy(); p.matrix=Matrix.Translation(h)@(R@s.rest[b].to_3x3()).to_4x4(); s.up()     # world turn, measured from the resting pose
    def yaw(s,b): R=s.B[b].matrix.to_3x3()@s.rest[b].to_3x3().inverted(); d=R@V_((0,-1,0)); return math.degrees(math.atan2(d.x,-d.y))
    def foot(s,k,pos,yaw=0,pitch=0,out=0):     # ankle to a place, sole at an angle, knee forward
        y=math.radians(yaw); f=V_((math.sin(y),-math.cos(y),0)); h=s.B["leg"+k].head; reach(s.A,k,pos,(h+V_(pos))/2+f*2+V_((out,0,0)),up="leg",lo="shin"); s.turn("foot"+k,eu(z=yaw)@eu(x=pitch))
    def arm(s,k,d,pole,hd=None,back=None,c=None,cn=("index","middle","ring","pinky"),th=None):     # hand target measured in arm lengths from the resting shoulder, for the left side
        for b in s.B:
            if b.name[-1]==k and (b.name[:-1] in("arm","fore","hand") or b.name[-2] in "123"): b.matrix_basis=Matrix()
        s.up(); x=1 if k=="L" else -1; q=s.B["arm"+k].head.copy(); m=lambda v:V_((v[0]*x,v[1],v[2])); reach(s.A,k,q+m(d)*s.al,q+m(pole)*s.al)
        if hd: orient(s.A,k,m(hd),m(back))
        if c is not None: curl(s.A,k,c,cn)
        if th: curl(s.A,k,th,("thumb",))
    def upright(s,R=Matrix.Identity(3),pos=None,scale=1):       # the thing in the hand keeps standing upright
        p=s.B["prop"]; h=pos if pos is not None else p.matrix.translation.copy(); p.matrix=Matrix.Translation(h)@(R@s.T.inverted()@s.rest["prop"].to_3x3()).to_4x4(); s.up()
def blend(a,b,t): return {k:(a[k][0].lerp(b[k][0],t),a[k][1].slerp(b[k][1] if a[k][1].dot(b[k][1])>=0 else -b[k][1],t)) for k in a}
ease=lambda t:t*t*(3-2*t)
def snap(t,o=1.4): t=min(max(t,0),1); q=t-1; return 1+q*q*((o+1)*q+o)      # a little too far, then back
LAG={"head":-0.05,"neck":-0.05,"chest":-0.02,"spine":0.0,"hips":0.0,"clav":0.0,"arm":0.0,"fore":0.03,"hand":0.07}
def lag(b,a=1): 
    for k,v in LAG.items():
        if b.startswith(k): return v*a
    return 0.10*a if b[:-1][-1:] in "123" else 0
def track(keys,t,a=1):     # keys: (time, pose, way), every bone a little earlier or later
    out={}
    for b in keys[0][1]:
        u=t-lag(b,a); i=0
        while i<len(keys)-2 and u>=keys[i+1][0]: i+=1
        (t0,p0,_),(t1,p1,w)=keys[i],keys[i+1]; k=min(max((u-t0)/(t1-t0),0),1); k={"e":ease,"s":snap,"l":lambda x:x,"i":lambda x:x*x,"o":lambda x:1-(1-x)**2}[w](k); q0,q1=p0[b][1],p1[b][1]; q1=q1 if q0.dot(q1)>=0 else -q1
        out[b]=(p0[b][0].lerp(p1[b][0],k),q0.slerp(q1,k) if 0<=k<=1 else (q0.inverted()@q1).to_exponential_map().__mul__(k) and q0@Quaternion((q0.inverted()@q1).to_exponential_map()*k))
    return out
sin=lambda t,p=0:math.sin(2*math.pi*(t+p))
# ---------------------------------------------------------------- the approved standing poses
def stance(a):
    A=a.A; n=a.n
    if n=="rayan":
        rot(A,"hips","Z",-10); rot(A,"spine","X",4); rot(A,"chest","Z",-6); rot(A,"chest","Y",-4); rot(A,"neck","Z",8); rot(A,"head","Z",10); rot(A,"head","Y",7); rot(A,"head","X",-2)
        rot(A,"clavL","Y",-10); reach(A,"L",(0.47,-0.27,1.55),(0.60,0.05,1.0)); point(A,"handL",(0.10,-0.35,0.55)); curl(A,"L",66); reach(A,"R",(-0.150,-0.225,1.235),(-0.62,0.10,0.92)); point(A,"handR",(0.72,-0.05,0.42),-20); curl(A,"R",58)
        rot(A,"legL","Y",-6); rot(A,"legL","Z",14); rot(A,"legR","Y",5); rot(A,"legR","X",-9); rot(A,"shinR","X",12)
    if n=="nova":
        rot(A,"hips","Z",12); rot(A,"spine","X",2); rot(A,"spine","Y",3); rot(A,"chest","Z",4); rot(A,"chest","Y",-5); rot(A,"neck","Z",-8); rot(A,"head","Z",-8); rot(A,"head","Y",5); rot(A,"head","X",3)
        reach(A,"R",(-0.255,-0.30,1.10),(-0.55,0.16,0.85)); orient(A,"R",(-0.10,-1,0.16),(-0.12,0.1,-1)); curl(A,"R",14); reach(A,"L",(0.215,-0.02,0.93),(0.70,0.25,1.05)); orient(A,"L",(-0.50,-0.50,-0.60),(0.8,-0.4,0.3)); curl(A,"L",40)
        rot(A,"legL","Y",-7); rot(A,"legL","Z",-6); rot(A,"legR","X",-6); rot(A,"shinR","X",10)
    if n=="blaze":
        rot(A,"hips","Z",8); rot(A,"spine","X",3); rot(A,"chest","Z",6); rot(A,"chest","Y",5); rot(A,"neck","Z",-6); rot(A,"head","Z",-10); rot(A,"head","Y",-6)
        rot(A,"clavR","Y",8); reach(A,"R",(-0.46,-0.24,1.50),(-0.62,0.02,1.0)); orient(A,"R",(-0.10,-0.14,1),(-0.2,1,0.1)); curl(A,"R",68,("middle","ring","pinky")); curl(A,"R",6,("index",)); reach(A,"L",(0.245,-0.045,1.005),(0.75,0.22,1.10)); orient(A,"L",(-0.55,-0.45,-0.55),(0.7,-0.5,0.4)); curl(A,"L",42)
        rot(A,"legR","Y",7); rot(A,"legR","Z",-12); rot(A,"legL","Y",-4); rot(A,"legL","X",-10); rot(A,"shinL","X",14)
    if n=="pixel":
        rot(A,"hips","Z",-6); rot(A,"spine","X",2); rot(A,"chest","Z",-5); rot(A,"chest","Y",3); rot(A,"neck","Z",5); rot(A,"head","Z",9); rot(A,"head","Y",-8); rot(A,"head","X",-2)
        reach(A,"L",(0.275,-0.285,1.245),(0.60,0.12,0.95)); orient(A,"L",(0.16,-0.75,0.62),(0.1,0.6,-1)); curl(A,"L",16); reach(A,"R",(-0.225,-0.02,0.975),(-0.70,0.22,1.08)); orient(A,"R",(0.55,-0.45,-0.55),(-0.7,-0.5,0.4)); curl(A,"R",42)
        rot(A,"legR","Y",6); rot(A,"legR","Z",-10); rot(A,"legL","X",-7); rot(A,"shinL","X",12)
    if n=="nitro":
        rot(A,"hips","Z",-14); rot(A,"spine","X",3); rot(A,"chest","Z",-4); rot(A,"chest","Y",-4); rot(A,"neck","Z",8); rot(A,"head","Z",8); rot(A,"head","Y",4)
        rot(A,"clavL","Y",-8); reach(A,"L",(0.40,-0.30,1.33),(0.62,0.05,0.95)); orient(A,"L",(0.02,-0.45,0.95),(1,0.0,0.1)); curl(A,"L",74); reach(A,"R",(-0.235,-0.03,1.00),(-0.72,0.22,1.12)); orient(A,"R",(0.55,-0.45,-0.55),(-0.7,-0.5,0.4)); curl(A,"R",42)
        rot(A,"legL","Y",-6); rot(A,"legL","Z",10); rot(A,"legR","Y",6); rot(A,"legR","X",-8); rot(A,"shinR","X",12)
FREE={"rayan":"R","nova":"L","blaze":"L","pixel":"R","nitro":"R"}; HAS={"rayan":"L","nova":"R","blaze":"R","pixel":"L","nitro":None}
def build(a,only=None):
    A=a.A; n=a.n; F=FREE[n]; H=HAS[n]; hold=HAS[n] or "L"; sx=lambda k:1 if k=="L" else -1; other={"L":"R","R":"L"}
    S=a.make(lambda:stance(a)); feet={}
    a.put(S)
    for k in "LR":
        p=a.B["foot"+k].head; w=a.yaw("foot"+k); feet[k]=(V_((p.x,p.y,a.head["foot"+k].z)),max(-28,min(28,w)))
    drop=min(0,min(((feet[k][0]-a.B["leg"+k].head).length*-1+(a.head["foot"+k]-a.head["leg"+k]).length*0.992) for k in "LR")); a.sway=drop
    def ground(dz=0,dx=0,dy=0,lift={}):
        a.move("hips",(dx,dy,drop-0.006+dz))
        for k in "LR": p,w=feet[k]; l=lift.get(k,(0,0)); a.foot(k,p+V_((0,0,l[0])),w,l[1])
    def thing(t,amp=1.0,phase=0.0):      # what the thing in the hand does by itself
        if not H: return
        if n=="rayan": a.upright(eu(x=amp*5*sin(t,phase),y=amp*3.5*sin(t,phase+0.2)))
        elif n in("nova","pixel"): p=a.B["prop"]; h=p.matrix.translation+V_((0,0,0.012*sin(t))); a.upright(eu(z=14*sin(t),y=3*sin(t,0.25)),h)
        else: p=a.B["prop"]; a.upright(eu(z=360*t))
    def tails(t,wind=1.0,k=1):
        for c in "ab":
            for i in range(1,5):
                b="tail%s%d"%(c,i)
                if b in a.B:
                    if c=="b" and i==1: rot(A,b,"X",-12)
                    rot(A,b,"Z",wind*(5+2*i)*sin(k*t,-0.13*i+(0 if c=="a" else 0.3))*(0.25 if c=="b" else 1)); rot(A,b,"Y" if c=="a" else "X",wind*(4+2*i)*sin(k*t,-0.13*i+0.2)*(0.35 if c=="b" else 1))
    C={}
    # --- idle: 4 s, breathing, weight moves softly, a look to the side
    def idle(t):
        a.put(S); b=sin(t*2,-0.08); w=sin(t); ground(0.0035*b-0.004,0.011*w,0.002*b); rot(A,"spine","X",-0.8*b); rot(A,"spine","Y",1.3*w); rot(A,"chest","X",-1.5*b); rot(A,"chest","Y",-0.9*w)
        rot(A,"neck","X",0.9*sin(t*2,-0.16)); rot(A,"head","X",1.1*sin(t*2,-0.2)); rot(A,"head","Z",4.0*sin(t,0.12)); rot(A,"head","Y",1.5*sin(t,-0.1))
        for k in "LR": rot(A,"clav"+k,"Y",-sx(k)*1.6*sin(t*2,-0.12)); rot(A,"arm"+k,"X",0.9*sin(t*2,-0.2)); rot(A,"fore"+k,"X",1.6*sin(t*2,-0.27)); rot(A,"hand"+k,"X",1.8*sin(t*2,-0.34))
        thing(t*2 if n=="rayan" else t*(2 if n!="blaze" else 4),0.55); tails(t,0.9,2)
    C["idle"]=(4.0,idle)
    # --- wave: the free arm goes up and waves three times, then back to the standing pose
    def up(): stance(a); rot(A,"spine","Y",sx(F)*3); rot(A,"chest","Y",sx(F)*4); rot(A,"chest","Z",-sx(F)*4); rot(A,"head","Y",-sx(F)*7 if n!="rayan" else -4); rot(A,"head","X",-3); rot(A,"clav"+F,"Y",-sx(F)*13)
    def fan(k,g):      # open hand, fingers apart
        nr=V_(hand_normal(A,k)); q=1 if k=="L" else -1
        for nm,m in (("index",1.0),("middle",0.25),("ring",-0.6),("pinky",-1.6),("thumb",1.6)): rot(A,nm+"1"+k,nr,m*g*q)
    def wv(d): 
        def f(): up(); a.arm(F,(0.50+0.02*d,-0.26,0.50-0.02*abs(d)),(1.4,0.10,-0.9),(0.10+0.42*d,-0.12,1),(0.05,1,0.12),-12); fan(F,9)
        return f
    def fwd(): stance(a); rot(A,"chest","Y",-sx(F)*3); rot(A,"head","X",3); a.arm(F,(0.42,-0.42,-0.55),(1.2,0.5,-0.4),(0.3,-0.5,-0.6),(0.7,0.2,0.5),30)
    W1,W2,W3,WA=[a.make(q) for q in (wv(0),wv(1),wv(-0.8),fwd)]
    kw=[(0,S,"e"),(0.22,WA,"e"),(0.58,W2,"s"),(0.84,W3,"e"),(1.10,W2,"e"),(1.36,W3,"e"),(1.62,W2,"e"),(1.86,W1,"e"),(2.10,WA,"e"),(2.6,S,"e")]
    def wave(t):
        s=t*2.6; a.put(track(kw,s)); u=max(0,min(1,(s-0.15)/0.45))*max(0,min(1,(2.4-s)/0.5)); u=ease(u); ground(0.012*u*(0.5+0.5*sin(s/0.52,0.2))-0.004*(1-u),-sx(F)*0.012*u); thing(s/1.3,0.8); tails(t,1.0,2)
    C["wave"]=(2.6,wave)
    # --- cheer: down, jump with both arms up, land, one more fist, back
    def crouch(): 
        rot(A,"spine","X",14); rot(A,"chest","X",10); rot(A,"head","X",-14)
        for k in "LR":
            if k==H and n!="rayan": continue
            a.arm(k,(0.38,0.10,-0.78),(1.1,1.0,-0.4),(0.2,-0.3,-0.9),(0.8,0.4,0.1),64 if k!=H or n=="rayan" else 14,th=30)
        if H and n!="rayan": a.arm(H,(0.34,-0.42,-0.36),(1.0,0.5,-1.0),(0.0,-1,0.2),(0,0.1,-1),14)
    def high(q=0):
        def f():
            rot(A,"spine","X",-6); rot(A,"chest","X",-7); rot(A,"head","X",-9); rot(A,"spine","Y",q*3)
            for k in "LR":
                rot(A,"clav"+k,"Y",-sx(k)*20)
                if k==H and n in("nova","pixel"): a.arm(k,(0.42,-0.22,0.74),(1.2,0.1,-0.2),(0.10,-0.35,0.9),(0.1,1,0.1),12)
                elif k==H and n=="blaze": a.arm(k,(0.34,-0.14,0.82),(1.2,0.2,-0.2),(0.02,-0.1,1),(0.1,1,0.1),68,("middle","ring","pinky"))
                else: a.arm(k,(0.40 if k==F else 0.46,-0.16,0.80 if k!=H else 0.70),(1.2,0.2,-0.2),(0.02,-0.12,1),(0.25,1,0.1),70,th=34)
        return f
    def pump(): 
        rot(A,"spine","X",7); rot(A,"chest","X",5); rot(A,"head","X",-6); rot(A,"chest","Z",sx(F)*8)
        a.arm(F,(0.36,-0.50,0.10),(1.0,-0.1,-1.2),(0.0,-0.25,1),(0.4,-1,0.2),74,th=34); a.arm(other[F],(0.46,-0.20,0.60) if H else (0.42,0.0,-0.66),(1.2,0.3,-0.4),(0.04,-0.2,1) if H else (0.1,-0.7,-0.6),(0.2,1,0.1) if H else (0.9,0.3,0.2),(66 if n in("rayan","nitro") else 14 if n!="blaze" else 60))
    K0,K1,K1b,K2=a.make(crouch),a.make(high(1)),a.make(high(-1)),a.make(pump)
    kc=[(0,S,"e"),(0.30,K0,"e"),(0.52,K1,"o"),(0.92,K1b,"e"),(1.14,K0,"e"),(1.40,K2,"s"),(1.72,K2,"e"),(2.4,S,"e")]
    def cheer(t):
        s=t*2.4; p=track(kc,s,0.7); a.put(p); I=lambda xs,ys:float(np.interp(s,xs,ys)); air=max(0,min(1,(s-0.44)/0.56)); z=0.24*4*air*(1-air); cr=-0.105*ease(I([0,0.30,0.45,0.98,1.12,1.42],[0,1,0,0,0.85,0.05])); tuck=ease(max(0,min(1,4*air*(1-air)))); ground(z+cr,0,0.02*I([0,0.3,0.5],[0,1,0]),{"L":(z*0.98+0.045*tuck,42*tuck),"R":(z*0.98+0.10*tuck,50*tuck)}); thing(s/1.2,1.6); tails(t,1.8,3)
    C["cheer"]=(2.4,cheer)
    # --- walk: 32 frames, two steps on the spot, a springy step
    def wbase(): rot(A,"spine","X",4); rot(A,"head","X",-3)
    base=a.make(wbase); L=0.185*(a.head["legL"].z/0.80); lz=a.head["footL"].z; lx=a.head["footL"].x*0.80; hu=0.190 if n=="rayan" else 0.177      # how far the ankle rises when the heel lifts, so the tip of the shoe stays on the floor
    def step(p):     # one foot over a whole round: forward, lift, sole angle
        p%=1.0
        if p<0.56: q=p/0.56; y=-L+2*L*q; pit=float(np.interp(q,[0,0.16,0.55,0.8,1],[-20,0,0,14,38])); z=0.0+(math.sin(math.radians(max(pit,0)))*hu)+(math.sin(math.radians(max(-pit,0)))*0.035)
        else: q=(p-0.56)/0.44; e_=ease(q); y=L-2*L*e_; pit=float(np.interp(q,[0,0.25,0.7,1],[38,46,-8,-20])); z=float(np.interp(q,[0,0.3,0.6,1],[0.616*hu,0.142,0.085,0.012]))
        return y,z,pit
    def walk(t):
        a.put(base); c=lambda p=0:sin(t,p); a.move("hips",(0.014*c(0.03),0,-0.030-0.019*math.cos(4*math.pi*(t-0.045)))); rot(A,"hips","Z",7*math.cos(2*math.pi*t)); rot(A,"hips","Y",3.4*c(0.02)); rot(A,"spine","Z",-6*math.cos(2*math.pi*(t-0.02))); rot(A,"spine","Y",-2.6*c(0.0)); rot(A,"chest","Z",-9*math.cos(2*math.pi*(t-0.03))); rot(A,"chest","X",1.5*sin(2*t,0.1)); rot(A,"neck","Z",4.5*math.cos(2*math.pi*(t-0.03))); rot(A,"head","Z",3.2*math.cos(2*math.pi*(t-0.04))); rot(A,"head","X",2.0*sin(2*t,0.22)); rot(A,"head","Y",1.6*c(-0.05))
        for k,o in (("L",0.0),("R",0.5)): y,z,pit=step(t+o); a.foot(k,V_((sx(k)*lx,a.head["footL"].y+y,lz+z)),sx(k)*7,pit)
        for k,o in (("L",0.5),("R",0.0)):
            w=math.cos(2*math.pi*(t+o-0.03)); w2=math.cos(2*math.pi*(t+o-0.09)); f=(w+1)/2      # +1: arm is in front
            if k==H and n=="rayan": a.arm(k,(0.36,-0.16-0.10*w,-0.80),(0.9,1.2,-0.5),(0.12,-0.16-0.08*w2,-1),(0.9,0.35,0.1),72,th=40)
            elif k==H and n in("nova","pixel"): a.arm(k,(0.36,-0.55-0.04*w,-0.34+0.02*sin(2*t)),(1.0,0.6,-1.0),(0.0,-1,0.22),(0,0.1,-1),14)
            elif k==H: b=abs(math.sin(math.pi*(t+0.25)));a.arm(k,(0.52,-0.42,-0.62+0.16*b),(1.2,0.7,-0.3),(0.05,-1,-0.25+0.35*b),(0.0,0.1,1),16)
            else: a.arm(k,(0.33+0.05*(1-f),-0.10-0.44*w,-0.86+0.10*f),(0.9,1.4,-0.3),(0.02,-0.30-0.45*w2,-1+0.25*f),(0.95,0.25,0.0),36,th=16)
        if n=="blaze":        # bounces the ball while walking
            h=a.B["handR"].head; m=a.B["middle1R"].head; b=abs(math.sin(math.pi*(t+0.25))); fl=0.155; top=m.z-0.150; a.upright(eu(x=-360*t),V_((m.x-0.01,m.y-0.02,fl+(max(top,fl)-fl)*(1-(1-b)**2) if b<0.999 else top)))
        else: thing(t if n=="rayan" else t,1.6 if n=="rayan" else 1.0,0.1)
        tails(t,1.5,1)
    C["walk"]=(32/30,walk)
    for nm,(d,fn) in C.items():
        if only and nm not in only: continue
        ac=bpy.data.actions.new(nm); A.animation_data_create(); A.animation_data.action=ac; N=round(d*FPS)
        for i in range(N+1):
            fn(i/N if nm in("idle","walk") else i/N)
            for b in a.B:
                b.scale=(1,1,1); b.keyframe_insert("rotation_quaternion",frame=i)
                if b.name in("hips","prop"): b.keyframe_insert("location",frame=i)
        ac.use_fake_user=True; print(nm,N,"frames")
if __name__=="__main__":
    n=sys.argv[sys.argv.index("--")+1]; sc=bpy.context.scene; A=bpy.data.objects["rig"]; T=Matrix([sc["T"][i*4:i*4+4] for i in range(4)]).to_3x3() if "T" in sc else Matrix.Identity(3)
    for o in list(bpy.data.objects):
        if o!=A: bpy.data.objects.remove(o)
    sc.render.fps=FPS; build(Act(A,n,T)); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,n+"_clips.blend"),compress=True)
