"""Regression tests for the V0.4 arcade modes."""
from course import Course,BLOCKS
from endless import Endless
from flight import FLEET
from canyon import Canyon

def airborne():
    p=Course().start()
    p.weather=0
    p.z=450
    p.toggle_acro()
    return p

for kind in range(len(FLEET)):
    for axis in (0,1):
        p=airborne()
        p.kind=kind
        inverted=False
        for tick in range(1400):
            p.step(1/120,(int(axis==0),int(axis==1),0,.7,False))
            if p.attitude.getUp().z<-.95: inverted=True
            if inverted and p.attitude.getUp().z>.995: break
        assert inverted and p.attitude.getUp().z>.995 and not p.crashed
        assert abs(p.attitude.length()-1)<.001
        if axis: assert p.z>350
        p.toggle_acro()
        assert not p.acro
print('Five aircraft: complete roll and loop PASS')

for distance,points in [(.5,500),(1.5,300),(3,100),(6,0)]:
    q=Course()
    p=q.start()
    p.x=BLOCKS[0][1]-p.width-distance
    p.y=BLOCKS[0][0]
    q.update(p,(p.x,p.y-.4,p.z))
    p.y+=16
    q.update(p,(p.x,p.y-.4,p.z))
    assert q.index==1 and q.score==145+points
q=Course()
p=airborne()
p.bank=180
for i in range(7):
    q.sample(p,.9)
    q.passed(p,0)
    assert q.chain==min(i+1,5)
assert q.score==7*1045+500*25
q.passed(p,0)
assert not q.chain
q=Canyon()
p=q.start()
p.z=10
for _ in range(120):q.update(p,(p.x,p.y-.1,p.z))
assert q.score==50
print('Near miss, combo, inverted and low flight PASS')

q=Endless(83)
seen=set()
for i in range(1000):
    row=q.rows[i]
    y,x,k,w,phase=row
    seen.add(k)
    assert len(q.rows)<=10
    assert 21<=w<=34
    # Each cross-section must contain an opening for a level trainer.
    for t in (0.,1.,3.):
        for dx,dz in [(0,0),(0,-16),(0,16),(0,-28),(0,28),(13,0),(-13,0),(13,23),(-13,23)]:
            p=q.start()
            p.x,p.y,p.z,p.time=x+dx,y,54.6+dz,t
            q.update(p,(x,y-.4,p.z))
            if not p.crashed: break
            q.reason=''
        assert not p.crashed,(i,k,t)
    p.y=y+37
    q.update(p,(x,p.y-.4,p.z))
    assert q.index==i+1
assert len(seen)==6
q=Endless(1)
q.rows[0]=(-700,0,'회전 날개',28,0)
p=q.start()
p.y=-700
p.z=54.6
q.update(p,(0,-700.2,p.z))
assert p.crashed
print('1000 sections, 6 obstacle types and blade contact PASS')
