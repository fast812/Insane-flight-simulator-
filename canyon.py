"""Redwater canyon. All dimensions in metres, clock in simulation seconds."""
from math import sin, radians, floor
from course import Course

START=-920
STEP=170
LIMIT=102
LOW,HIGH=8,92
# River bend, half-width, hazard and its nominal edge (relative x or absolute z).
ROWS=[
    (0,57,'L',-6),(-51,54,'L',-4),(-91,51,'D',58),(-72,47,'R',4),
    (6,48,'B',57),(82,53,'L',1),(111,50,'L',-3),(55,48,'D',60),
    (-25,48,'R',-2),(-87,50,'R',-2),(-81,45,'B',54),(-15,49,'L',0),
    (45,48,'L',-1),(81,46,'D',61),(69,48,'R',1),(22,44,'R',0),
    (-19,47,'B',53),(-55,47,'L',-1),(-94,44,'D',58),(-75,45,'R',1),
    (-12,45,'R',0),(65,43,'B',54),(94,45,'L',1),(44,44,'L',0)]
COUNT=len(ROWS)
LABEL={'L':'왼쪽 틈','R':'오른쪽 틈','D':'수문 위','B':'다리 아래'}

def station(i):
    return START+STEP*(i+1)

def channel(y):
    u=max(0,min(COUNT,(y-START)/STEP))
    i=min(COUNT-1,floor(u))
    a,w=ROWS[i-1][:2] if i else (0,60)
    b,v=ROWS[i][:2]
    return a+(b-a)*(u-i),w+(v-w)*(u-i)

def shift(i,t):
    kind=ROWS[i][2]
    if kind=='B': return 0,0
    wave=sin(t*(1.2+.11*(i%5))+i*1.9)
    return (0,9*wave) if kind=='D' else ((6 if i<8 else 9)*wave,0)

def bounds(i,t):
    x,w,kind,h=ROWS[i]
    dx,dz=shift(i,t)
    if kind=='L': return x+h+dx,x+w+25,0,113
    if kind=='R': return x-w-25,x+h+dx,0,113
    if kind=='B': return x-w-20,x+w+20,h,110
    return x-w-20,x+w+20,dz, h+dz

class Canyon(Course):
    count=COUNT
    limit=LIMIT

    def start(self):
        p=super().start()
        p.z=48
        return p

    def update(self,p,old):
        if p.crashed or self.index>=COUNT: return
        i=self.index
        y=station(i)
        half=max(2,1+5.8*abs(sin(radians(p.bank))))
        bottom=p.z+1.4-half
        top=p.z+1.4+half
        x,w=channel(p.y)
        clearance=w-abs(p.x-x)-p.width
        if p.time>LIMIT: self.reason='제한 시간 초과'
        elif top>HIGH or p.y<old[1]: self.reason='협곡 이탈'
        elif bottom<LOW: self.reason='수면 충돌'
        elif clearance<0: self.reason='암벽 충돌'
        elif old[1]-4.6<=y+7 and p.y+2.7>=y-7:
            left,right,lo,hi=bounds(i,p.time)
            gap=max(left-p.x-p.width,p.x-p.width-right,lo-top,bottom-hi)
            if gap<=0: self.reason='장애물 충돌'
            else: self.sample(p,gap)
        elif p.y-4.6>y+7:
            self.passed(p,150)
        if not self.reason and bottom<LOW+3 and p.speed>30 and p.y>old[1]:
            self.skimming+=50/120
            self.score+=int(self.skimming)
            self.skimming%=1
        if self.reason:
            p.crashed=True
            p.status='CRASH'

def draw_map(surface,p,index):
    import pygame as pg
    # North-up strip map. Limit projection to the visible section of river.
    rect=pg.Rect(1016,148,204,142)
    previous=surface.get_clip()
    surface.set_clip(rect)
    def project(x,y):
        return round(rect.centerx+x*.57),round(rect.bottom-13-(y-p.y)*.27)
    banks=[[],[]]
    for j in range(-5,51):
        y=p.y+j*10
        x,w=channel(y)
        banks[0].append(project(x-w,y))
        banks[1].append(project(x+w,y))
    pg.draw.polygon(surface,'#195367',banks[0]+banks[1][::-1])
    for edge in banks: pg.draw.lines(surface,'#f1a565',False,edge,2)
    for i in range(index,min(COUNT,index+4)):
        x,w,kind,_=ROWS[i]
        a,b,_,_=bounds(i,p.time)
        y=station(i)
        pg.draw.line(surface,'#ff7462' if kind in 'LR' else '#ffda91',
                     project(max(a,x-w),y),project(min(b,x+w),y),4)
    x,y=project(p.x,p.y)
    pg.draw.polygon(surface,'#78ffd7',[(x+10*sin(radians(p.heading+a)),y-10*sin(radians(90-p.heading-a))) for a in (0,145,-145)])
    surface.set_clip(previous)
