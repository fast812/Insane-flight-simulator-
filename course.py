from math import sin, radians
from flight import Plane

# Along-track centre, left/right limits and vertical extent of each solid obstacle.
WIDTH=68
LOW,HIGH=26,92
LIMIT=100
BLOCKS=[
    (-680,-15,68,0,115), (-460,-68,-6,0,115),
    (-260,-68,68,0,65), (-65,5,68,0,115),
    (130,-68,68,55,115), (325,-68,0,0,115),
    (510,-20,19,0,115), (695,-68,68,0,68),
    (880,-68,12,0,115), (1065,-68,68,60,115),
    (1250,-12,68,0,115), (1435,-68,68,0,66),
    (1620,-68,-6,0,115), (1800,-17,19,0,115),
    (1980,-68,68,55,115), (2160,-5,68,0,115),
    (2335,-18,19,0,115), (2510,-68,68,0,66),
    (2685,-68,3,0,115), (2860,-68,68,59,115),
    (3035,-19,20,0,115), (3210,-68,68,0,68)]
DEPTH=10

# (lateral amplitude, vertical amplitude, radians/sec). Same clock for drawing and impact.
MOTION={2:(0,5,1.2),6:(15,0,1.05),7:(0,6,1.3),9:(0,5,1.5),
        11:(0,6,1.4),13:(17,0,1.1),14:(0,6,1.35),16:(17,0,1.25),
        17:(0,7,1.4),19:(0,6,1.45),20:(18,0,1.3)}

def offset(index,time):
    dx,dz,rate=MOTION.get(index,(0,0,0))
    phase=sin(time*rate+index)
    return dx*phase,dz*phase

def hint(block):
    _,left,right,bottom,top=block
    if bottom: return '아래로'
    if top<HIGH: return '위로'
    if left==-WIDTH: return '오른쪽'
    if right==WIDTH: return '왼쪽'
    return '좌우 선택'

class Course:
    def __init__(self):
        self.index=self.score=0
        self.reason=''
        self.gap=float('inf')
        self.chain=0
        self.flash=''
        self.until=0
        self.inverted=False
        self.skimming=0.

    def sample(self,p,clearance):
        self.gap=min(self.gap,clearance)
        self.inverted |= abs(p.bank)>150

    def passed(self,p,base):
        self.index+=1
        self.score+=base+round(min(p.speed,65))
        bonus=500 if self.gap<1 else 300 if self.gap<2 else 100 if self.gap<5 else 0
        self.chain=min(5,self.chain+1) if bonus else 0
        if bonus or self.inverted:
            points=bonus*self.chain+1000*self.inverted
            self.score+=points
            self.flash=(f'NEAR MISS  {self.gap:.1f} m  ×{self.chain}  ' if bonus else '')+('배면  ' if self.inverted else '')+f'+{points}'
            self.until=p.time+1.6
        self.gap=float('inf')
        self.inverted=False

    def start(self):
        p=Plane()
        p.speed=45
        p.z=58
        p.throttle=.415
        p.rpm=720+1980*p.throttle
        p.airborne=True
        p.gear=p.gear_target=0.
        p.weather=2
        p.status='FLIGHT'
        return p

    def update(self,p,old):
        if p.crashed or self.index==len(BLOCKS): return
        y,left,right,low,high=BLOCKS[self.index]
        dx,dz=offset(self.index,p.time)
        left,right=left+dx,right+dx
        low,high=low+dz,high+dz
        # Conservative swept airframe bounds for the 120 Hz physics step.
        dz=max(2,1+5.8*abs(sin(radians(p.bank))))
        bottom=min(old[2],p.z)+1.4-dz
        top=max(old[2],p.z)+1.4+dz
        xmin=min(old[0],p.x)-p.width
        xmax=max(old[0],p.x)+p.width
        if p.time>LIMIT:
            self.reason='제한 시간 초과'
        elif xmin<-WIDTH or xmax>WIDTH or bottom<LOW or top>HIGH or p.y<old[1]:
            self.reason='비행 구역 이탈'
        elif old[1]-4.6<=y+DEPTH and p.y+2.7>=y-DEPTH:
            gap=max(left-xmax,xmin-right,low-top,bottom-high)
            if gap<=0: self.reason='장애물 충돌'
            else: self.sample(p,gap)
        elif p.y-4.6>y+DEPTH:
            self.passed(p,100)
        if self.reason:
            p.crashed=True
            p.status='CRASH'
