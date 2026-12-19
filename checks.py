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
fly(11,'w')
fly(.4,'arrow_down')
fly(3,'s')
fly(12)
fly(9,'space')
assert p.status=='LANDED' and not p.speed and not p.z
p=Plane()
fly(11,'w')
fly(.6,'arrow_down')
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
print('PASS')
