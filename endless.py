"""A rolling window of seeded gorge sections. Mesh and physics share the same boxes."""
from math import sin,cos,radians
from random import Random
from course import Course
from scene import Mesh

class Endless(Course):
    def __init__(self,seed):
        super().__init__()
        self.seed=seed
        self.rows={}
        self.nodes={}
        self.last=-1
        self.y=-920
        self.center=0
        self.rng=Random(seed)
        self.extend()

    def extend(self):
        while self.last<self.index+7:
            self.last+=1
            n=self.last
            level=min(1,n/45)
            self.y+=240-level*65
            self.center=max(-35,min(35,self.center+self.rng.choice([-24,-15,15,24])))
            kind=self.rng.choice(['터널','낙석','회전 날개','리프트','이동문','붕괴 다리'])
            self.rows[n]=(self.y,self.center,kind,34-level*13,self.rng.random()*6.28)
        self.rows.pop(self.index-3,None)

    def motion(self,i,t):
        y,x,kind,w,phase=self.rows[i]
        wave=sin(phase+t*(1+min(i,50)*.015))
        dx=wave*7 if kind=='이동문' else 0
        dz=wave*11 if kind=='리프트' else 0
        return dx,dz

    def parts(self,i,t):
        y,x,kind,w,phase=self.rows[i]
        dx,dz=self.motion(i,t)
        depth=30 if kind=='터널' else 6
        # x, altitude, half width, half height, half depth, roll.
        boxes=[(-110,55,30,60,120,0),(110,55,30,60,120,0)]
        a,b=x-w+dx,x+w+dx
        boxes.extend([((a-80)/2,55,(a+80)/2,60,depth,0),
                      ((80+b)/2,55,(80-b)/2,60,depth,0)])
        if kind=='회전 날개':
            boxes.append((x,56,w,1.5,2,(t*48+phase*57)%360))
        elif kind=='붕괴 다리':
            # A descending span closes the high route but always leaves a low passage.
            drop=24*min(1,max(0,1.5-abs((t*.4+phase)%3-1.5)))
            boxes.append((x,94-drop,w,17,6,0))
        elif kind=='낙석':
            boxes.append((x,111-(t*23+phase*20)%132,6,6,6,0))
        else:
            boxes.extend([(x+dx,9+dz,w,22,depth,0),(x+dx,103+dz,w,22,depth,0)])
        return boxes

    def update(self,p,old):
        if p.crashed:return
        i=self.index
        y=self.rows[i][0]
        half=max(2,1+p.radius*abs(sin(radians(p.bank))))
        if abs(p.x)+p.width>=80 or p.z+1.4-half<=8 or p.z+1.4+half>=105 or p.y<old[1]:
            self.reason='협곡 이탈'
        elif abs(p.y-y)<36:
            for x,z,w,h,d,angle in self.parts(i,p.time)[2:]:
                if not y-d-2.7<=p.y<=y+d+4.6: continue
                c,s=cos(radians(angle)),sin(radians(angle))
                u,v=p.x-x,p.z+1.4-z
                # Separating axes for a rotating blade and the aircraft envelope.
                gap=max(abs(u*c-v*s)-w-abs(c)*p.width-abs(s)*half,
                        abs(u*s+v*c)-h-abs(s)*p.width-abs(c)*half,
                        abs(u)-p.width-w*abs(c)-h*abs(s),
                        abs(v)-half-w*abs(s)-h*abs(c))
                if gap<=0:
                    self.reason='장애물 충돌'
                    break
                self.sample(p,gap)
        elif p.y>y+36:
            self.passed(p,150)
            self.extend()
        if self.reason:
            p.crashed=True
            p.status='CRASH'

    def draw(self,parent,t):
        for i in list(self.nodes):
            if i not in self.rows:
                for node in self.nodes.pop(i): node.removeNode()
        for i,(y,x,kind,w,phase) in self.rows.items():
            parts=self.parts(i,t)
            if i not in self.nodes:
                nodes=[]
                for j,(_,_,a,b,d,_) in enumerate(parts):
                    m=Mesh()
                    if j<2:
                        for k in range(10):
                            m.box(0,0,k*12-60,2*a,2*d,12,'bc704a',['804434','9a5236','a45c38'][k%3])
                    else:
                        m.box(0,0,-b,2*a,2*d,2*b,'385467','26384d' if j<4 else 'ab412e')
                        for k in (-1,1):
                            m.box(k*(a-.5),-d-.1,-b,1,.2,b*2,'ffbc54')
                            m.box(0,-d-.1,k*(b-.45)-.4,2*a,.2,.8,'6bf5dd')
                    nodes.append(m.build(parent))
                m=Mesh()
                m.box(0,0,8,160,240,0,'278591')
                for x0 in range(-70,80,10):
                    m.box(x0,0,8.1,.3,175,0,'46ada9')
                floor=m.build(parent)
                floor.setY(y)
                self.nodes[i]=nodes+[floor]
            for node,(x,z,a,b,d,r) in zip(self.nodes[i],parts):
                node.setPos(x,y,z)
                node.setR(r)
