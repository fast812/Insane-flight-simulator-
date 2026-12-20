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

def aircraft(root,kind=0):
    m=Mesh()
    white,red,shade='fffcf2','e43e27','b9cad5'
    red=['e43e27','ffb020','16b6be','6a84cd','ef6638'][kind]
    if kind>=3:
        white,shade=('c6d5e6','637890') if kind==3 else ('647681','34424e')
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
    if kind<3: m.box(0,.15,.91,11.6,1.61,.13,red if kind==2 else white,shade)
    if kind==1: m.box(0,.1,-.35,10,1.4,.1,red,shade)
    if kind>=3:
        m.face(white,(-.48,2,0),(.48,2,0),(0,4.8,0))
        m.face(shade,(0,2,.45),(.48,2,0),(0,4.8,0))
        m.face(shade,(0,2,.45),(-.48,2,0),(0,4.8,0))
        for k in (-1,1):
            sweep=2 if kind==3 else 3.2
            m.face(white,(0,1.3,0),(k*5.8,-sweep,0),(k*5.8,-sweep-.85,0),(0,-2.6,0))
            m.box(k*5.65,-sweep-.4,0,.3,.85,.09,red)
            m.box(k*.55,-2.4,-.3,.57,2.8,.6,shade,'263746')
            m.box(k*.55,-3.83,-.23,.43,.05,.46,'ff993d')
            if kind==4: m.face(white,(k*.65,-3.9,0),(k*1.1,-4,1.8),(k*.65,-2.4,0))
    m.box(0,-3.9,.35,4,1,.09,white,shade)
    for k in (-1,1):
        if kind<3: m.box(k*5.48,.15,1.045,.6,1.62,0,red)
        if kind<3: m.box(k*4.99,.15,1.045,.12,1.62,0,red)
        m.box(k*1.83,-3.9,.45,.34,1,0,red)
        if kind<3: m.face(shade,(k*.45,0,-.44),(k*.45,.1,-.58),(k*3.9,.1,.94),(k*3.8,0,.94))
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
    from course import BLOCKS,WIDTH,LOW,HIGH,DEPTH,MOTION
    track=root.attachNewNode("track")
    moving={}
    m=Mesh()
    for sign in (-1,1):
        x=sign*(WIDTH+3)
        for y in range(-900,BLOCKS[-1][0]+150,100):
            m.box(x,y,0,6,99,110,'445567','35475a')
            for z in (LOW,HIGH):
                m.box(x,y,z,6.4,99,1.2,'76f2de')
            m.box(x,y,0,6.6,4,110,'62778b')
    m.build(track)
    for index,(y,a,b,lo,hi) in enumerate(BLOCKS):
        m=Mesh()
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
                    m.face('ff69cc' if index in MOTION else 'ffce47',point(0,0),point(3,0),point(-3,side*8),point(-6,side*8))
        for edge in (a+1.5,b-1.5):
            m.box(edge,y,lo,3,2*DEPTH+.6,hi-lo,'ff5929')
            for z in range(lo+2,hi-3,9):
                m.box(edge,y, z,3.1,2*DEPTH+.9,3,'fff1cc')
        for z in (lo,hi-2):
            m.box(x,y,z,w,2*DEPTH+1,2,'ffb12a')
        node=m.build(track)
        if index in MOTION: moving[index]=node
    return track,moving

def make_canyon(root):
    import canyon as c
    track=root.attachNewNode('Redwater')
    rng=Random(835)
    m=Mesh()
    m.box(0,1150,8,1800,6000,0,'187c88')
    # Horizontal strata with sunlit ledges and contrasting shaded cliffs.
    for side in (-1,1):
        prev=None
        levels=[6,13,15,26,28,44,47,53,69,72,85,90,100,119,123,148,174]
        shades=['864234','f6ad6d','bb5940','e88955','8d3d30','c4623c','ac4b36',
                'd5784d','ffc37d','b6553c','f19c61','cb6741','ad492f','ed9758','b4573a','ef9256']
        for y in range(c.START-170,c.station(c.COUNT-1)+380,17):
            center,w=c.channel(y)
            x=center+side*w
            heights=[]
            lip=rng.uniform(0,32)
            for j,z in enumerate(levels):
                recess=[0,0,2,1,4,0,2,1,0,3,1,4,1,3,7,13,47][j]
                depth=recess+rng.random()*(1.7 if z<95 else 6)
                height=z+(sin(y*.017)*3+rng.random())*(z>15)+lip*max(0,z-108)/70
                heights.append((x+side*depth,y,height))
            if prev:
                for j,base in enumerate(shades):
                    light=rng.uniform(.81,1.08)*(.75 if side==-1 else 1)
                    def tint(k):
                        return ''.join(f'{min(255,int(n*light*k)):02x}' for n in bytes.fromhex(base))
                    m.face(tint(1),prev[j],heights[j],heights[j+1])
                    m.face(tint(.91),prev[j],heights[j+1],prev[j+1])
                # Bright foam at the two banks.
                xx=prev[0][0]
                m.face('a3dbcf',(x,y,8.1),(xx,y-17,8.1),(xx-side*2,y-17,8.1),(x-side*rng.uniform(1,4),y,8.1))
            for j in range(4):
                m.box(center+rng.uniform(-w,w),y+rng.uniform(-8,8),8.05,rng.uniform(.1,1.2),rng.uniform(3,13),0,rng.choice(['349ba1','49aeae','268992']))
            prev=heights
    m.build(track)
    moving={}
    for i,(x,w,kind,h) in enumerate(c.ROWS):
        y=c.station(i)
        a,b,lo,hi=c.bounds(i,0)
        dx,dz=c.shift(i,0)
        a,b,lo,hi=a-dx,b-dx,lo-dz,hi-dz
        m=Mesh()
        mid=(a+b)/2
        span=b-a
        if kind=='B':
            # Stone bridge deck with a deep rock shelf behind it.
            m.box(mid,y,lo,span,14,hi-lo,'f7ad67','923e30')
            for z in range(lo+4,hi,8):
                m.box(mid,y,z,span,14.3,3,'c9734a')
            m.box(mid,y,lo,span,14.6,2,'ffcc72')
        else:
            m.box(mid,y,lo,span,14,hi-lo,'728896','203746')
            for u in range(int(a)+2,int(b),7):
                m.box(u,y,lo,1,14.4,hi-lo,'496373')
            for z in range(int(lo)+7,int(hi),14):
                m.box(mid,y,z,span,14.6,.65,'4b6b74')
            if kind=='D':
                m.box(mid,y,hi-3,span,15,3,'ffc84b')
            else:
                edge=a+1.5 if kind=='L' else b-1.5
                m.box(edge,y,lo,3,15,hi-lo,'ff532d')
                for z in range(9,110,8):
                    m.box(edge,y,z,3.1,15.2,3,'fff5c5')
        for j in range(3):
            for side in (-1,1):
                def pt(u,v):
                    if kind in 'LR':
                        return ((a+9+j*6+u if kind=='L' else b-9-j*6-u),y-7.6,51+v)
                    return (x+v,y-7.6,(lo+7+j*6+u if kind=='B' else hi-7-j*6-u))
                m.face('72ffdf',pt(0,0),pt(3,0),pt(9,side*9),pt(6,side*9))
        node=m.build(track)
        moving[i]=node
    return track,moving
