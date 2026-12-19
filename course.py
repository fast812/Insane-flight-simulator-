from math import hypot
from flight import Plane

# x, y, centre altitude, inner radius (metres)
GATES=[(0,-620,65,32),(10,-300,68,30),(-35,40,80,29),
       (-92,400,72,28),(-66,750,58,27),(10,1100,72,26),
       (42,1470,90,25),(0,1840,70,24)]

class Course:
    def __init__(self):
        self.index=self.score=self.combo=self.hits=0
        self.message=''
        self.until=0

    def start(self):
        p=Plane()
        p.speed=45
        p.z=63.6
        p.throttle=.415
        p.rpm=720+1980*p.throttle
        p.airborne=True
        p.status='FLIGHT'
        return p

    def update(self,p,old):
        if p.crashed or self.index==len(GATES): return
        x,y,z,r=GATES[self.index]
        if not old[1]<y<=p.y: return
        # Interpolate the plane crossing, including clearance for the wings.
        f=(y-old[1])/(p.y-old[1])
        dx=old[0]+f*(p.x-old[0])-x
        height=old[2]+f*(p.z-old[2])+1.4
        d=hypot(dx,height-z)
        if abs(abs(dx)-r-12)<9 and height<z+14 or r-5.8<d<r+8:
            p.crashed=True
            p.status='CRASH'
            return
        if d<=r-5.8:
            self.combo+=1
            self.hits+=1
            points=100+round(100*(1-d/(r-5.8)))+25*(self.combo-1)
            self.score+=points
            self.message=f'+{points}   /   {self.combo} 연속 통과'
        else:
            self.combo=0
            self.message='통과 실패'
        self.index+=1
        self.until=p.time+2
