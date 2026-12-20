import os,sys
from math import sin, cos, radians, atan2, degrees, exp
import json
from pathlib import Path
import pygame as pg

def clamp(x,a=-1,b=1):
    return min(b,max(a,x))

# Display name, maximum arcade speed (m/s), acceleration, control response, wing span factor.
FLEET=[('Trainer',61,3.65,1.,1.),('Acro',106,6,1.75,.78),
       ('Racer',153,8,1.35,.84),('Sprint Jet',236,12,1.2,.9),('Falcon',417,19,1.55,1.)]

class Plane:
    kind=0
    acro=False
    g=1.
    blackout=0.
    attitude=None

    @property
    def radius(self):
        return 5.8*FLEET[self.kind][4]

    @property
    def width(self):
        return max(1.45,self.radius*abs(cos(radians(self.bank)))) if self.acro else self.radius

    def toggle_acro(self):
        from panda3d.core import Quat
        if not self.airborne or self.crashed: return
        if self.acro:
            if abs(self.bank)>75 or not -30<self.pitch<25: return
            self.acro=False
            return
        self.attitude=Quat()
        self.attitude.setHpr((-self.heading,self.pitch,self.bank))
        self.acro=True

    def stunt(self,dt):
        # Arcade flight-path control in the aircraft's own frame; no Euler angle stops.
        from panda3d.core import Quat
        _,cap,power,rate,_=FLEET[self.kind]
        d=Quat()
        authority=clamp(self.speed/32,.2,1)
        pitch_rate=(self.elevator*52*rate+self.trim)*authority
        d.setHpr((-self.rudder*32*dt,pitch_rate*dt,self.roll*145*rate*dt))
        self.attitude=d*self.attitude
        self.attitude.normalize()
        h,self.pitch,self.bank=self.attitude.getHpr()
        self.heading=(-h)%360
        f=self.attitude.getForward()
        self.g=self.attitude.getUp().z+self.speed*radians(pitch_rate)/9.81
        self.speed=clamp(self.speed+dt*(power*(self.throttle-(self.speed/cap)**2)
                         -5*f.z-.02*abs(self.g)-self.gear*.65-self.flap*.025),0,cap)
        self.vs=self.speed*f.z+self.vertical-max(0,28-self.speed)*.9
        self.x+=(self.speed*f.x+self.wind+self.gust)*dt
        self.y+=self.speed*f.y*dt
        self.z+=self.vs*dt
        self.alpha=0
        self.status='STALL' if self.speed<24 else 'FLIGHT'
        if self.z<=0:
            self.z=0
            self.crashed=True
            self.status='CRASH'

    x=0.; y=-920.; z=0.; heading=0.; pitch=0.; bank=0.
    speed=0.; vs=0.; throttle=0.; crashed=False; airborne=False
    roll=elevator=rudder=trim=flap=flap_target=0.
    time=wind=gust=vertical=alpha=0.
    weather=1
    gear=gear_target=1.
    rpm=720.

    def toggle_gear(self):
        if self.airborne and not self.crashed:
            self.gear_target=1-self.gear_target
            return True
        return False
    status="READY"

    def step(self,dt,controls):
        if self.crashed: return
        r,e,y,t,brake=controls
        self.time+=dt
        u=self.time
        self.wind=(0,1.2,4)[self.weather]
        intensity=(0,.25,1)[self.weather]
        self.gust=intensity*(sin(2.1*u)+.55*sin(4.7*u))
        self.vertical=intensity*(1.6*sin(1.8*u)+.65*sin(5.7*u))
        self.throttle=t
        self.rpm+=(720+1980*t-self.rpm)*(1-exp(-2.8*dt))
        self.gear+=clamp(self.gear_target-self.gear,-dt/3,dt/3)
        if abs(self.gear_target-self.gear)<1e-6: self.gear=self.gear_target
        self.flap+=clamp(self.flap_target-self.flap,-10*dt,10*dt)
        for attr,target in zip(('roll','elevator','rudder'),(r,e,y)):
            v=getattr(self,attr)
            setattr(self,attr,v+(target-v)*(1-exp(-6*dt)))

        self.blackout=clamp(self.blackout+dt*(.65 if abs(self.g)>6 else -.85),0,.82)
        if self.acro:
            self.stunt(dt)
            return
        _,cap,power,rate,_=FLEET[self.kind]
        # Longitudinal point mass, SI units. Horizontal airspeed and vertical ground speed.
        v=self.speed
        ground=not self.airborne
        air_up=self.vs-self.vertical if not ground else 0
        gamma=atan2(air_up,max(v,1))
        authority=clamp((v/30)**2,0,1)
        self.bank=clamp(self.bank+dt*((52*rate*self.roll*authority+3*self.gust if not ground else 0)
                         -self.bank*(6 if ground else .32)),-78,78)
        self.pitch=clamp(self.pitch+dt*((24*rate*self.elevator+self.trim)*authority
                         -self.pitch-1.3*max(0,self.alpha-15)),0 if ground else -32,26)
        self.alpha=self.pitch-degrees(gamma)
        # Wing area 16.2 m², mass 1030 kg. Lift falls beyond the critical angle.
        q=.5*1.225*exp(-self.z/8500)*(v*v+air_up*air_up)*16.2/1030
        cl=clamp(.49+.092*self.alpha+.018*self.flap,-1.15,1.65+.015*self.flap)
        cl*=max(.32,1-.065*max(0,abs(self.alpha)-15))
        lift=q*cl
        drag=q*(.035+.014*self.gear+.055*cl*cl+.000085*self.flap**2+.01*max(0,abs(self.alpha)-15))
        if self.kind:
            # Arcade assist keeps faster aircraft controllable at cruise speed.
            factor=min(1.,(46/max(1,v))**2)
            lift*=factor
            drag*=factor
        thrust=3.65*(self.rpm-720)/1980/(1+(v/56)**2)
        if self.kind:
            thrust=power*(self.rpm-720)/1980*(1-.83*(v/cap)**2)
        self.g=lift/9.81
        bank=radians(self.bank)
        up=lift*cos(bank)
        az=up*cos(gamma)-drag*sin(gamma)+thrust*sin(radians(self.pitch))-9.81
        ax=thrust*cos(radians(self.pitch))-drag*cos(gamma)-up*sin(gamma)
        if ground:
            ax-=.32+6*brake
            if self.pitch<2: az=min(0,az)
        self.vs+=az*dt
        self.speed=clamp(v+dt*ax,0,cap if self.kind else 105)
        self.heading=(self.heading+dt*(self.rudder*(22 if ground else 8)*clamp(v/7,0,1)
                        +degrees(lift*sin(bank)/max(19,v))))%360
        drift=0 if ground else (self.wind+self.gust)*clamp(self.z/8,0,1)
        self.x+=(v*sin(radians(self.heading))+drift)*dt
        self.y+=v*cos(radians(self.heading))*dt
        self.z+=self.vs*dt
        if self.z<=0:
            self.z=0
            if self.gear<1 or abs(self.x)>32 or abs(self.y)>1060 or (self.airborne and
                (self.vs < -3.6 or abs(self.bank)>12 or self.pitch < -7 or v>45)):
                self.crashed=True
                self.status='CRASH'
                return
            if self.airborne: self.status='LANDED'
            elif self.status!='LANDED': self.status='ROTATE' if v>=28 else 'READY'
            self.vs=0
            self.airborne=False
        else:
            self.airborne=True
            self.status='STALL' if self.alpha>15 or v<22 else 'FLIGHT'

class Input:
    prompts=['중립 위치에서 Enter','스틱을 오른쪽 끝으로 밀고 Enter','스틱을 끝까지 당기고 Enter',
             '러더를 오른쪽 끝으로 돌리고 Enter','스로틀 최저에서 Enter','스로틀 최고에서 Enter']
    def __init__(self):
        pg.display.init()
        pg.joystick.init()
        self.devices={}
        self.keyboard_only=False
        self.joy=None
        self.phase=-1
        self.path=Path('hotas.json')
        if getattr(sys,'frozen',False):
            folder=Path(os.environ.get('LOCALAPPDATA',Path.home()))/'Skybound'
            folder.mkdir(parents=True,exist_ok=True)
            self.path=folder/'hotas.json'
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
        pressed=[]
        for event in pg.event.get():
            if event.type==pg.JOYBUTTONDOWN and self.profile and event.instance_id==self.joy.get_instance_id():
                pressed.append(event.button)
            if event.type==pg.JOYDEVICEADDED: self.add(event.device_index)
            if event.type==pg.JOYDEVICEREMOVED:
                j=self.devices.pop(event.instance_id,None)
                if j and j==self.joy:
                    self.joy=self.profile=None
                    self.phase=-1
                    self.sync=False

        return pressed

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
        if self.profile and not self.keyboard_only:
            raw=self.axes()
            vals=[(raw[i]-lo)/(hi-lo) for i,(lo,hi) in self.profile['axes']]
            def dead(v): return clamp((v-clamp(v,-.11,.11))/.89)
            r,e,y=[k or dead(v) for k,v in zip((r,e,y),vals)]
            if self.joy.get_numbuttons(): brake |= self.joy.get_button(0)
            if abs(vals[3]-t)<.05: self.sync=True
            if self.sync: t=clamp(vals[3],0,1)
        change=key('w')-key('s')
        if change:
            self.sync=False
            t=clamp(t+change*dt*.38,0,1)
        return r,e,y,t,brake
