from panda3d.core import *
from math import sin,cos,pi
from random import Random

def color(h):
    return tuple(bytes.fromhex(h)[i]/255 for i in range(3))+(1,)

class Mesh:
    def __init__(self):
        self.data=GeomVertexData('mesh',GeomVertexFormat.getV3c4(),Geom.UHStatic)
        self.v=GeomVertexWriter(self.data,'vertex')
        self.c=GeomVertexWriter(self.data,'color')
        self.tris=GeomTriangles(Geom.UHStatic)
    def face(self,h,*pts):
        n=self.v.getWriteRow()
        for p in pts:
            self.v.addData3(*p)
            self.c.addData4(*color(h))
        for i in range(2,len(pts)): self.tris.addVertices(n,n+i-1,n+i)
    def box(self,x,y,z,w,l,d,h,side=None):
        a,b=x-w/2,x+w/2
        s,t=y-l/2,y+l/2
        top=[(a,s,z+d),(b,s,z+d),(b,t,z+d),(a,t,z+d)]
        bot=[(i,j,z) for i,j,k in top]
        self.face(h,*top)
        if d:
            self.face(side or h,*bot)
            for i in range(4): self.face(side or h,top[i-1],top[i],bot[i],bot[i-1])
    def build(self,parent):
        g=Geom(self.data)
        g.addPrimitive(self.tris)
        node=GeomNode('geometry')
        node.addGeom(g)
        obj=parent.attachNewNode(node)
        obj.setTwoSided(True)
        return obj

def world(root):
    m=Mesh()
    rng=Random(37)
    m.box(0,0,-2,80000,80000,0,'36899b')
    for i in range(-24,6):
        for j in range(-24,24):
            if (i/25)**2+(j/24)**2>1 or i>3+sin(j*.6): continue
            m.box(i*200,j*200,-1,200,200,0,rng.choice(['7eab76','86b47e','a1bb77','94b57b']))
            if abs(i)<2 and abs(j)<7: continue
            for _ in range(4):
                x=i*200+rng.uniform(-90,90)
                y=j*200+rng.uniform(-90,90)
                for k in (-1,1):
                    m.face('397665' if k==1 else '275955',(x,y-5,0),(x+k*5,y+4,0),(x,y,14))
    for i in range(700):
        m.box(rng.uniform(1100,5200),rng.uniform(-4800,4800),-1.8,rng.uniform(5,60),3,0,'69baba')
    m.box(0,0,-.5,160,2250,0,'a6bb78')
    m.box(-120,0,-.3,25,1900,0,'747b7c')
    for y in (-920,0,920):
        m.box(-75,y,-.2,110,25,0,'747b7c')
    for y in range(-900,901,150):
        m.box(-215,y,0,95,72,22,'efdfc0','8a969c')
        m.box(-166,y,0,5,56,17,'465268')
    m.box(-145,-570,0,15,15,44,'eee4cd')
    m.box(-145,-570,44,26,26,8,'ee6639','264861')
    m.box(0,0,0,64,2120,0,'42495a')
    for k in [-1,1]:
        m.box(k*30,0,.04,.65,2100,0,'fff4d9')
        for x in range(-26,28,5): m.box(x,k*1010,.05,2.6,60,0,'fffbec')
        for x in [-16,16]: m.box(x,k*750,.05,6,42,0,'fffbec')
        for y in range(-1050,1051,50): m.box(k*33,y,0,.7,.7,.6,'ffdf91')
    for y in range(-945,946,45): m.box(0,y,.05,1.3,23,0,'fffbec')
    return m.build(root)

def aircraft(root):
    m=Mesh()
    white,red,shade='fffcf2','e43e27','b9cad5'
    def ring(y,w,z,h):
        return [(w*cos(i*pi/4),y,z+h*sin(i*pi/4)) for i in range(8)]
    sections=[(-4.5,.12,.42,.16),(-1.4,.62,0,.69),(.95,.69,0,.73),(2.1,.48,-.08,.47),(2.5,.13,-.08,.13)]
    for j,(a,b) in enumerate(zip(sections,sections[1:])):
        u,v=ring(*a),ring(*b)
        for i in range(8):
            c=red if j==3 or i in (0,3) else white if i<4 else shade
            m.face(c,u[i],v[i],v[(i+1)%8],u[(i+1)%8])
    m.box(0,0,.27,1.21,1.85,.67,'426381','19364a')
    m.box(0,-.95,.25,.07,.06,.7,white)
    m.box(0,.15,.91,11.6,1.61,.13,white,shade)
    m.box(0,-3.9,.35,4,1,.09,white,shade)
    for k in (-1,1):
        m.box(k*5.48,.15,1.045,.6,1.62,0,red)
        m.box(k*4.99,.15,1.045,.12,1.62,0,red)
        m.box(k*1.83,-3.9,.45,.34,1,0,red)
        m.face(shade,(k*.45,0,-.44),(k*.45,.1,-.58),(k*3.9,.1,.94),(k*3.8,0,.94))
        m.face(red,(k*.055,-4.55,.35),(k*.055,-4.55,2.08),(k*.055,-4.06,2.08),(k*.055,-2.82,.35))
    m.box(0,-4.54,.35,.12,.06,1.73,red)
    return m.build(root)

def sky(camera):
    # Camera background with a soft horizon gradient.
    m=Mesh()
    for i in range(128):
        t=i/127
        rgb=bytes(round(a+(b-a)*t) for a,b in zip((140,201,235),(46,124,190)))
        m.box(0,100, -8+i*.5,190,0,.51,rgb.hex())
    node=m.build(camera)
    node.setBin('background',0)
    node.setDepthWrite(False)
    node.setDepthTest(False)
    node.setFogOff()


def clouds(root):
    m=Mesh()
    rng=Random(12)
    for _ in range(95):
        x,y,z=rng.uniform(-4500,4500),rng.uniform(-4200,4400),rng.uniform(480,950)
        for i in range(7):
            a,b=x+rng.uniform(-230,230),y+rng.uniform(-110,110)
            r=rng.uniform(55,155)
            ring=[(a+r*cos(k*pi/4),b+r*sin(k*pi/4),z) for k in range(8)]
            for k in range(8):
                m.face('fff9e9',ring[k-1],ring[k],(a,b,z+r*.65))
                m.face('e4f0f5',ring[k-1],ring[k],(a,b,z-r*.13))
    m.build(root)

def moving_parts(model):
    m=Mesh()
    for k in (-1,1):
        m.box(0,0,k*.57-.48,.15,.07,.96,'242936')
        m.box(0,0,k*.98-.06,.16,.08,.12,'f9b643')
    prop=m.build(model)
    prop.setPos(0,2.53,-.08)
    m=Mesh()
    for k in (-1,1):
        m.box(k*2.05,-.18,0,2.65,.36,.08,'d8e3eb','b93a29')
    flaps=m.build(model)
    flaps.setPos(0,-.65,.91)
    return prop,flaps

def landing_gear(model):
    parts=[]
    for x,y in [(-1,-.48),(1,-.48),(0,1.7)]:
        m=Mesh()
        m.box(0,0,-.94,.095,.11,.94,'abb9c5')
        for side in (-1,1):
            for i in range(16):
                def rim(j,r,w): return (side*w,r*sin(j*pi/8),-.93+r*cos(j*pi/8))
                m.face('1b202a',rim(i,.26,.12),rim(i+1,.26,.12),rim(i+1,.26,0),rim(i,.26,0))
                m.face('272f39',rim(i,.26,.12),rim(i+1,.26,.12),rim(i+1,.11,.12),rim(i,.11,.12))
                m.face('a4bac4',rim(i,.11,.12),rim(i+1,.11,.12),rim(0,0,.12))
        part=m.build(model)
        part.setPos(x,y,-.2)
        parts.append(part)
    return parts

def industrial_course(root):
    from course import BLOCKS,WIDTH,LOW,HIGH,DEPTH
    m=Mesh()
    for sign in (-1,1):
        x=sign*(WIDTH+3)
        for y in range(-900,2600,100):
            m.box(x,y,0,6,99,110,'445567','35475a')
            for z in (LOW,HIGH):
                m.box(x,y,z,6.4,99,1.2,'76f2de')
            m.box(x,y,0,6.6,4,110,'62778b')
    for y,a,b,lo,hi in BLOCKS:
        w=b-a
        x=(a+b)/2
        m.box(x,y,lo,w,2*DEPTH,hi-lo,'8296a5','29394d')
        for z in range(lo+3,hi-1,8):
            m.box(x,y-DEPTH-.1,z,w-.5,.2,1,'586c7f')
        # Paint high-contrast directional chevrons directly on the impact face.
        face=y-DEPTH-.45
        for sign in ([-1,1] if w<50 else [1 if a==-WIDTH else -1]):
            for j in range(3):
                for side in (-1,1):
                    def point(u,v):
                        if lo or hi<HIGH:
                            return (x+v,face,(lo+10+6*j if lo else hi-10-6*j)+(-u if lo else u))
                        return (x+sign*(u+6*j-6),face,60+v)
                    m.face('ffce47',point(0,0),point(3,0),point(-3,side*8),point(-6,side*8))
        for edge in (a+1.5,b-1.5):
            m.box(edge,y,lo,3,2*DEPTH+.6,hi-lo,'ff5929')
            for z in range(lo+2,hi-3,9):
                m.box(edge,y, z,3.1,2*DEPTH+.9,3,'fff1cc')
        for z in (lo,hi-2):
            m.box(x,y,z,w,2*DEPTH+1,2,'ffb12a')
    return m.build(root)
