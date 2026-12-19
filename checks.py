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
fly(50,'w')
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

from course import Course,GATES

# The default approach should pass the first two rings with controls centred.
q=Course()
p=q.start()
for _ in range(15*120):
    old=p.x,p.y,p.z
    p.step(1/120,(0,0,0,p.throttle,False))
    q.update(p,old)
assert q.hits==2 and q.score>225 and not p.crashed

def cross(q,offset):
    p=q.start()
    x,y,z,r=GATES[q.index]
    p.x,p.y,p.z=x+offset,y+1,z-1.4
    q.update(p,(p.x,y-1,p.z))
    return p

q=Course()
for _ in GATES: cross(q,0)
assert q.score==2300 and q.hits==8
q=Course()
cross(q,0)
cross(q,100)
assert q.score==200 and q.combo==0
assert cross(Course(),32).crashed
assert cross(Course(),44).crashed

for mode in (0,1,2):
    p=Course().start()
    p.weather=mode
    p.flap_target=20
    p.trim=3
    for _ in range(240): p.step(1/120,(0,0,0,.415,False))
    assert round(p.flap)==20 and p.pitch>2 and p.z>65
    assert (p.wind==p.vertical==0)==(mode==0)
print('PASS')
