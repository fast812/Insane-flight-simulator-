from flight import Plane, Input
from tempfile import TemporaryDirectory
from pathlib import Path
from unittest.mock import Mock
p=Plane()
c=Input()
c.profile=None
def fly(seconds,*keys):
    for i in range(round(120*seconds)):
        p.step(1/120,c.read(lambda k:int(k in keys),p.throttle,1/120))
    print(keys,p.status,*[round(v,2) for v in (p.y,p.z,p.speed,p.vs,p.pitch)])
fly(13,'w')
fly(.8,'arrow_down')
fly(3,'s')
fly(12)
fly(9,'space')
assert p.status=='LANDED' and not p.speed and not p.z
p=Plane()
fly(13,'w')
fly(.9,'arrow_down')
fly(1,'arrow_right')
assert p.airborne and p.bank>20 and p.heading>0
p=Plane()
fly(55,'w')
assert p.crashed
with TemporaryDirectory() as tmp:
    c.path=Path(tmp)/'test.json'
    c.joy=Mock()
    c.joy.get_guid.return_value='demo'
    c.joy.get_numbuttons.return_value=1
    c.joy.get_button.return_value=0
    c.calibrate()
    for vals in [[0,0,1,0],[1,0,1,0],[0,1,1,0],[0,0,1,-1],[0,0,1,0],[0,0,-1,0]]:
        c.axes=lambda: vals
        c.record()
    assert c.path.exists()
    vals=[0,0,1,0]
    assert c.read(lambda k:0,0,.01)[3]==0 and c.sync
    vals=[1,1,-1,-1]
    assert c.read(lambda k:0,0,.01)==(1,1,1,1,0)

from course import Course,BLOCKS
for mode in (0,1,2):
    p=Course().start()
    initial_altitude=p.z
    p.weather=mode
    p.flap_target=20
    p.trim=3
    for _ in range(240): p.step(1/120,(0,0,0,.415,False))
    assert round(p.flap)==20 and p.pitch>2 and p.z>initial_altitude+1
    assert (p.wind==p.vertical==0)==(mode==0)

# A partial extension cannot support a touchdown.
assert not Plane().toggle_gear()
p=Course().start()
assert p.toggle_gear()
for _ in range(360): p.step(1/120,(0,0,0,.415,False))
assert p.gear==1
assert p.toggle_gear()
for _ in range(360): p.step(1/120,(0,0,0,.415,False))
assert p.gear==0
for gear in (0,.5,1):
    p=Course().start()
    p.gear=p.gear_target=gear
    p.z=.001
    p.speed=31
    p.vs=-1
    p.step(1/120,(0,0,0,0,False))
    assert p.crashed==(gear!=1)

for x,z in [(0,60),(-16,60),(-78,65),(-30,99),(-30,21)]:
    q=Course()
    p=q.start()
    p.x,p.y,p.z=x,-690,z
    q.update(p,(x,-691,z))
    assert p.crashed and q.score==0

# Closed-loop pilot uses normal flight controls with the forced strong wind.
from course import Course,BLOCKS
from flight import clamp
from math import radians,sin,pi
from course import MOTION,LIMIT
# Same aircraft position clears a moving wall at its low point only.
for phase,collision in [(pi/2,True),(3*pi/2,False)]:
    q=Course()
    q.index=2
    p=q.start()
    p.y=BLOCKS[2][0]
    p.z=65
    p.time=(phase+2*pi-2)/MOTION[2][2]
    q.update(p,(0,p.y-.4,p.z))
    assert p.crashed==collision
q=Course()
p=q.start()
p.time=LIMIT+.01
q.update(p,(p.x,p.y,p.z))
assert p.crashed and q.reason=='제한 시간 초과'
q=Course()
p=q.start()
path=[(-27,58),(21,60),(14,77),(-14,68),(-5,44),(29,53),(48,63),(39,80),(29,71),(0,49),(-31,56),(-18,77),(16,66),(48,55),(7,41),(-33,52),(-48,64),(-21,81),(22,68),(44,41),(49,53),(33,80)]
for _ in range(14000):
    i=q.index
    x,z=path[i]
    dt=max(.85,(BLOCKS[i][0]-p.y)/p.speed)
    vx=clamp((x-p.x)/dt,-20,20)
    bank=clamp((vx-p.wind-p.speed*sin(radians(p.heading)))*5,-55,55)
    roll=clamp((bank-p.bank)*.055)
    pitch=clamp((z-p.z)/dt*1.35,-16,16)
    elev=clamp((pitch-p.pitch)*.09+pitch/24)
    old=p.x,p.y,p.z
    p.step(1/120,(roll,elev,0,clamp(.415+(45-p.speed)*.1,0,1),False))
    q.update(p,old)
    if q.index!=i or p.crashed:
        print(i,round(p.x,1),round(p.z,1),round(p.y,1),q.score,q.reason)
    if p.crashed or q.index==len(BLOCKS): break
assert q.index==len(BLOCKS)
print(p.time,'PASS')
