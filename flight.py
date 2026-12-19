from math import sin, cos, radians, tan, degrees, exp
import json
from pathlib import Path
import pygame as pg

def clamp(x,a=-1,b=1):
    return min(b,max(a,x))

class Plane:
    x=0.; y=-920.; z=0.; heading=0.; pitch=0.; bank=0.
    speed=0.; vs=0.; throttle=0.; crashed=False; airborne=False
    roll=elevator=rudder=0.
    status="READY"
    def step(self,dt,controls):
        if self.crashed: return
        r,e,y,t,brake=controls
        self.throttle=t
        for attr,target in zip(('roll','elevator','rudder'),(r,e,y)):
            v=getattr(self,attr)
            setattr(self,attr,v+(target-v)*(1-exp(-5*dt)))
        v=self.speed
        ground=self.z<=0
        authority=clamp(v/28,0,1)
        self.bank=clamp(self.bank+dt*(55*self.roll*authority-self.bank*(5 if ground else .17)),-74,74)
        self.pitch=clamp(self.pitch+dt*(29*self.elevator*authority-.85*self.pitch),0 if ground else -32,24)
        self.heading=(self.heading+dt*(self.rudder*(22 if ground else 8)*clamp(v/7,0,1)
                       +degrees(9.81*tan(radians(self.bank))/max(19,v))))%360
        # Simplified lift response, tuned for a 27 m/s rotation.
        stall=clamp((v-29)*.65,-15,1.5)
        target=v*sin(radians(self.pitch))*.81+stall+4*(cos(radians(self.bank))-1)
        if ground and (v<26 or self.pitch<3): target=min(0,target)
        self.vs+=(target-self.vs)*(1-exp(-2*dt))
        drag=.00083*v*v+(.34 if ground else .18)
        self.speed=clamp(v+dt*(3.6*t-drag-9.81*self.vs/max(20,v)-(6 if brake and ground else 0)),0,108)
        self.x+=v*sin(radians(self.heading))*dt
        self.y+=v*cos(radians(self.heading))*dt
        self.z+=self.vs*dt
        if self.z<=0:
            self.z=0
            if abs(self.x)>32 or abs(self.y)>1060 or (self.airborne and
                (self.vs < -3.6 or abs(self.bank)>12 or self.pitch < -7 or v>45)):
                self.crashed=True
                self.status='CRASH'
                return
            if self.airborne: self.status='LANDED'
            elif self.status!='LANDED': self.status='ROTATE' if v>=26 else 'READY'
            self.vs=0
            self.airborne=False
        else:
            self.airborne=True
            self.status='STALL' if v<24 else 'FLIGHT'

class Input:
    prompts=['중립 위치에서 Enter','스틱을 오른쪽 끝으로 밀고 Enter','스틱을 끝까지 당기고 Enter',
             '러더를 오른쪽 끝으로 돌리고 Enter','스로틀 최저에서 Enter','스로틀 최고에서 Enter']
    def __init__(self):
        pg.display.init()
        pg.joystick.init()
        self.devices={}
        self.joy=None
        self.phase=-1
        self.path=Path('hotas.json')
        self.profile=None
        self.sync=False
        self.trigger=False
        for i in range(pg.joystick.get_count()): self.add(i)

    def add(self,i):
        j=pg.joystick.Joystick(i)
        name=j.get_name().lower()
        if 'hotas' in name or 't.flight' in name or 'thrustmaster' in name:
            self.devices[j.get_instance_id()]=j
            self.joy=j
            self.profile=None
            self.phase=-1
            self.trigger=False
            self.sync=False
            try:
                data=json.loads(self.path.read_text())
                if data['guid']==j.get_guid() and data['count']==j.get_numaxes():
                    self.profile=data
            except (OSError,ValueError,KeyError): pass

    def poll(self):
        for event in pg.event.get():
            if event.type==pg.JOYDEVICEADDED: self.add(event.device_index)
            if event.type==pg.JOYDEVICEREMOVED:
                j=self.devices.pop(event.instance_id,None)
                if j and j==self.joy:
                    self.joy=self.profile=None
                    self.phase=-1
                    self.sync=False

    def axes(self):
        return [self.joy.get_axis(i) for i in range(self.joy.get_numaxes())]

    def calibrate(self):
        if not self.joy: return
        self.phase=0 if self.phase<0 else -1
        self.samples=[]
        self.error=''

    def record(self):
        if self.phase<0: return
        cur=self.axes()
        if self.phase:
            ref=self.samples[0] if self.phase<4 else self.samples[-1]
            if self.phase!=4:
                candidates=[i for i in range(len(cur)) if i not in self.used]
                i=max(candidates,key=lambda i:abs(cur[i]-ref[i]),default=None)
                if i is None or abs(cur[i]-ref[i])<.45:
                    self.error='축 움직임이 작습니다. 다시 시도하세요.'
                    return
                self.used[i]=[ref[i],cur[i]]
        else: self.used={}
        self.error=''
        self.samples.append(cur)
        self.phase+=1
        if self.phase==6:
            self.profile=dict(guid=self.joy.get_guid(),count=len(cur),axes=list(self.used.items()))
            self.path.write_text(json.dumps(self.profile))
            self.phase=-1
            self.sync=False

    def read(self,key,t,dt):
        r=key('arrow_right')-key('arrow_left')
        e=key('arrow_down')-key('arrow_up')
        y=key('d')-key('a')
        brake=key('space')
        if self.profile:
            raw=self.axes()
            vals=[(raw[i]-lo)/(hi-lo) for i,(lo,hi) in self.profile['axes']]
            def dead(v): return clamp((v-clamp(v,-.06,.06))/.94)
            r,e,y=[k or dead(v) for k,v in zip((r,e,y),vals)]
            if self.joy.get_numbuttons(): brake |= self.joy.get_button(0)
            if abs(vals[3]-t)<.05: self.sync=True
            if self.sync: t=clamp(vals[3],0,1)
        change=key('w')-key('s')
        if change:
            self.sync=False
            t=clamp(t+change*dt*.38,0,1)
        return r,e,y,t,brake
