from math import sin, radians
from flight import Plane

# Along-track centre, left/right limits and vertical extent of each solid obstacle.
WIDTH=82
LOW,HIGH=22,98
BLOCKS=[
    (-680,-13,82,0,115), (-440,-82,-8,0,115),
    (-220,-82,82,0,63), (5,13,82,0,115),
    (225,-82,82,57,115), (445,-82,-9,0,115),
    (650,-14,25,0,115), (860,-82,82,0,67),
    (1060,-82,7,0,115), (1260,-82,82,62,115),
    (1460,-9,82,0,115), (1660,-82,82,0,65),
    (1860,-82,-10,0,115), (2060,-18,22,0,115),
    (2260,-82,82,54,115), (2460,0,82,0,115)]
DEPTH=10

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
        # Conservative swept airframe bounds for the 120 Hz physics step.
        dz=max(2,1+5.8*abs(sin(radians(p.bank))))
        bottom=min(old[2],p.z)+1.4-dz
        top=max(old[2],p.z)+1.4+dz
        xmin=min(old[0],p.x)-5.8
        xmax=max(old[0],p.x)+5.8
        if xmin<-WIDTH or xmax>WIDTH or bottom<LOW or top>HIGH or p.y<old[1]:
            self.reason='비행 구역 이탈'
        elif (old[1]-4.6<=y+DEPTH and p.y+2.7>=y-DEPTH and
              xmax>=left and xmin<=right and bottom<=high and top>=low):
            self.reason='장애물 충돌'
        elif p.y-4.6>y+DEPTH:
            self.index+=1
            self.score+=100+round(min(p.speed,60))
        if self.reason:
            p.crashed=True
            p.status='CRASH'
