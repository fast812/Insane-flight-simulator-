from canyon import Canyon,COUNT,station
from flight import clamp
from math import radians,sin
q=Canyon()
p=q.start()
path=[(-24,48),(-74,58),(-90,77),(-50,61),(10,36),(58,43),(87,56),(55,77),(-3,67),(-65,51),(-80,35),(-37,44),(23,58),(80,78),(91,68),(44,52),(-21,34),(-76,53),(-94,76),(-54,65),(8,53),(66,35),(73,42),(22,54)]
for _ in range(14000):
    i=q.index
    x,z=path[i]
    dt=max(.85,(station(i)-p.y)/p.speed)
    u=max(0,min(COUNT,(p.y+920+80)/170))
    j=min(COUNT-1,int(u))
    last=path[j-1][0] if j else 0
    target=last+(path[j][0]-last)*(u-j)
    vx=clamp((target-p.x)/1.78,-23,23)
    bank=clamp((vx-p.wind-p.speed*sin(radians(p.heading)))*5,-55,55)
    roll=clamp((bank-p.bank)*.055)
    pitch=clamp((z-p.z)/dt*1.35,-16,16)
    elev=clamp((pitch-p.pitch)*.09+pitch/24)
    old=p.x,p.y,p.z
    p.step(1/120,(roll,elev,0,clamp(.415+(45-p.speed)*.1,0,1),False))
    q.update(p,old)
    if q.index!=i or p.crashed:
        print(i,round(p.x,1),round(p.z,1),round(p.y,1),q.score,q.reason)
    if p.crashed or q.index==COUNT: break
assert q.index==COUNT
print(p.time,'PASS')

# Wall, water, ceiling, sliding barrier, timeout, and no post-finish scoring.
from canyon import LIMIT,shift
score=q.score
q.update(p,old)
assert q.score==score
for x,y,z,t,expected in [(-59,-917,48,0,'암벽 충돌'),(0,-917,8,0,'수면 충돌'),
                          (0,-917,91,0,'협곡 이탈'),(0,-917,48,LIMIT+1,'제한 시간 초과'),
                          (-12,-750,48,1.31,''),(-12,-750,48,3.93,'장애물 충돌')]:
    q=Canyon()
    p=q.start()
    p.x,p.y,p.z,p.time=x,y,z,t
    q.update(p,(x,y-.3,z))
    assert q.reason==expected,(q.reason,expected)
print('CANYON PASS')
