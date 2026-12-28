import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from studio import *
# final.py -- name w h samples camx camy camz tx ty tz lens
a=sys.argv[sys.argv.index("--")+1:]; sc=bpy.context.scene; n=a[0]; w,h,q=map(int,a[1:4]); v=list(map(float,a[4:])); studio(sc,q,w,h,True,c=(0,0,v[5])); camera(sc,v[:3],v[3:6],v[6]); shot(sc,n)
