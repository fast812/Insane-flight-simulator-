import os,sys
os.environ['SDL_JOYSTICK_ALLOW_BACKGROUND_EVENTS']='1'
os.environ['PYGAME_HIDE_SUPPORT_PROMPT']='1'
from scene import *
from course import Course,GATES
from engine import Engine
from flight import Plane,Input,pg
from direct.showbase.ShowBase import ShowBase
loadPrcFileData('', '''window-title Skybound | Coastal Field 0.2
win-size 1280 800
sync-video true
audio-library-name null
framebuffer-multisample 1
multisamples 2
''')
class Game(ShowBase):
    def __init__(self):
        super().__init__()
        self.disableMouse()
        self.setBackgroundColor(.55,.79,.92)
        self.camLens.setFov(70)
        self.camLens.setNearFar(.15,30000)
        fog=Fog('sea mist')
        fog.setColor(.55,.79,.92)
        fog.setExpDensity(.00039)
        self.render.setFog(fog)
        world(self.render)
        sky(self.camera)
        clouds(self.render)
        self.model=aircraft(self.render)
        shadow=Mesh()
        shadow.box(0,0,0,10,1,0,'303746')
        shadow.box(0,0,.001,1,6,0,'303746')
        self.shadow=shadow.build(self.render)
        self.prop,self.flaps=moving_parts(self.model)
        self.gates=[gate(self.render,data) for data in GATES]
        self.engine=Engine()
        self.race=self.side=False
        self.weather=1
        self.controls=Input()
        self.reset()
        for k,fn in [('escape',self.userExit),('r',self.reset),('p',self.pause),
                     ('f2',self.setup_stick),('enter',self.controls.record)]:
            self.accept(k,fn)
        for key in 'gfvmbctk':
            self.accept(key,self.action,[key])
        pg.font.init()
        self.fonts={n:pg.font.Font('C:/Windows/Fonts/malgunbd.ttf',n) for n in (15,18,24,32)}
        self.surface=pg.Surface((1280,800),pg.SRCALPHA)
        self.texture=Texture()
        self.texture.setup2dTexture(1280,800,Texture.TUnsignedByte,Texture.FRgba8)
        cm=CardMaker('hud')
        cm.setFrameFullscreenQuad()
        card=self.render2d.attachNewNode(cm.generate())
        card.setTexture(self.texture)
        card.setTransparency(TransparencyAttrib.MAlpha)
        self.timer=1
        self.notice=0
        self.taskMgr.add(self.update,'flight')
    def setup_stick(self):
        if not self.controls.joy: self.notice=3
        self.controls.calibrate()
    def action(self,key):
        if self.controls.phase>=0: return
        if key=='g':
            self.race=not self.race
            self.reset()
        if key=='k':
            self.controls.keyboard_only=not self.controls.keyboard_only
            self.controls.sync=False
        if key=='m': self.engine.muted=not self.engine.muted
        if key=='c': self.side=not self.side
        if key=='b':
            self.weather=(self.weather+1)%3
            self.p.weather=self.weather
        if key=='t': self.p.trim=0
        if key=='f': self.p.flap_target=min(30,self.p.flap_target+10)
        if key=='v': self.p.flap_target=max(0,self.p.flap_target-10)

    def reset(self):
        self.course=Course()
        self.p=self.course.start() if self.race else Plane()
        self.p.weather=self.weather
        self.side=False
        self.angle=0
        for obj in self.gates:
            obj.show() if self.race else obj.hide()
        self.paused=False
        self.controls.sync=False
        self.acc=0
    def pause(self): self.paused=not self.paused
    def key(self,k):
        btn=ButtonRegistry.ptr().findButton(k) if len(k)>1 else KeyboardButton.asciiKey(k)
        return int(self.mouseWatcherNode.isButtonDown(btn))
    def update(self,task):
        dt=min(.1,globalClock.getDt())
        p,c=self.p,self.controls
        for button in c.poll():
            if not c.keyboard_only and button in (1,2): self.action('f' if button==1 else 'v')
        self.notice-=dt
        finished=self.race and self.course.index==len(GATES)
        if not finished and not self.paused and c.phase<0:
            self.acc+=dt
            while self.acc>=1/120:
                old=p.x,p.y,p.z
                trim=self.key('page_up')-self.key('page_down')
                if not c.keyboard_only and c.profile and c.joy.get_numbuttons()>=5:
                    trim+=c.joy.get_button(3)-c.joy.get_button(4)
                p.trim=max(-10,min(10,p.trim+trim*4/120))
                p.step(1/120,c.read(self.key,p.throttle,1/120))
                if not p.crashed: self.angle=(self.angle+p.rpm*6/120)%360
                if self.race:
                    i=self.course.index
                    self.course.update(p,old)
                    if i!=self.course.index:
                        self.gates[i].hide()
                        if self.course.index==len(GATES): break
                self.acc-=1/120
        self.engine.update(p.rpm,finished or self.paused or p.crashed or c.phase>=0)
        self.prop.setR(self.angle)
        self.flaps.setP(p.flap)
        self.model.setPosHpr(p.x,p.y,p.z+1.4,-p.heading,p.pitch,p.bank)
        self.shadow.setPosHpr(p.x,p.y,.1,-p.heading,0,0)
        self.shadow.show() if p.z<35 else self.shadow.hide()
        a=p.heading*pi/180
        self.camera.setPos(p.x-16*sin(a),p.y-16*cos(a),p.z+6.1)
        self.camera.setHpr(-p.heading,-10+p.pitch*.23,p.bank*.12)
        if self.side:
            self.camera.setPos(p.x+12*cos(a)+10*sin(a),p.y-12*sin(a)+10*cos(a),p.z+5)
            self.camera.lookAt(self.model)
        self.timer+=dt
        if self.timer>.08:
            self.hud()
            self.timer=0
        return task.cont
    def hud(self):
        s=self.surface
        s.fill((0,0,0,0))
        p,c=self.p,self.controls
        mint='#72f1d1'
        def panel(x,y,w,h):
            pg.draw.rect(s,(10,26,44,222),(x,y,w,h),border_radius=12)
        def label(x,y,msg,n=18,col='white',align='center'):
            img=self.fonts[n].render(msg,True,col)
            s.blit(img,img.get_rect(**{align:(x,y)}))
        panel(24,24,278,74)
        label(43,47,'SKYBOUND   /   02',18,mint,'midleft')
        label(43,76,f'링 {self.course.hits}/8    ·    {self.course.score} 점' if self.race else '해안 비행장   ·   G 링 도전',18,'white','midleft')
        panel(520,24,240,58)
        label(640,52,f'HDG   {round(p.heading)%360:03}°',24)
        panel(981,24,275,74)
        mode='K  ·  키보드 전용' if c.keyboard_only else 'K  ·  HOTAS 연결됨' if c.profile else 'HOTAS  ·  F2 설정 필요' if c.joy else '키보드 조종'
        label(1118,46,mode,18,mint)
        label(1118,75,f'{globalClock.getAverageFrameRate():.0f} FPS    /    P 일시정지    R 재시작',15)
        panel(24,108,278,98)
        sound='OFF' if self.engine.muted or not self.engine.voices else 'ON'
        label(40,128,f'{p.rpm:.0f} RPM     M 소리 {sound}   C 시점',15,'white','midleft')
        label(40,156,f'플랩 {p.flap:.0f}°   트림 {p.trim:+.1f}°   받음각 {p.alpha:.0f}°',15,mint,'midleft')
        weather=['무풍','약풍','강풍'][p.weather]
        label(40,184,f'B {weather}   동쪽 {(p.wind+p.gust)*1.944:.1f} kt   상하풍 {p.vertical:+.1f} m/s',15,'white','midleft')
        if self.race:
            q=self.course
            panel(360,98,560,45)
            if q.index==len(GATES):
                info=f'완주   {q.hits}/8   ·   {q.score} 점    R 다시 도전    G 자유비행'
            else:
                x,y,z,_=GATES[q.index]
                info=f'목표 {q.index+1}/8    전방 {y-p.y:.0f} m    좌우 {x-p.x:+.0f} m    높이 차 {z-p.z-1.4:+.0f} m'
            label(640,120,info,18,'#ffda91')
            if p.time<q.until:
                panel(520,152,240,42)
                label(640,173,q.message,18,mint)
        panel(24,658,1232,118)
        for i,(name,val,unit) in enumerate([('속도',p.speed*1.944,'kt'),('고도 AGL',p.z*3.281,'ft'),('상승률',p.vs*196.85,'ft/min'),('출력',p.throttle*100,'%'),('피치',p.pitch,'°'),('뱅크',p.bank,'°')]):
            x=127+205*i
            label(x,678,name+'   '+unit,15,mint)
            label(x,712,f'{val:.0f}',32)
        label(640,753,'W/S 출력   방향키 조종   A/D 러더   Space 제동   F/V 플랩   PgUp/Dn 트림   T 초기화   G 모드   F2 HOTAS   Esc 종료',18)
        msg={'READY':'W로 출력 증가  ·  61 kt에서 ↓로 기수 올리기','ROTATE':'↓ 를 눌러 기수를 12°까지 올리세요','STALL':'실속 위험  ·  기수를 낮추고 출력 증가','CRASH':'충돌  ·  R로 재시작','LANDED':'착륙  ·  S로 출력 감소 후 Space로 제동','FLIGHT':''}[p.status]
        if not c.keyboard_only and c.profile and not c.sync and not p.crashed: msg=f'스로틀을 현재 출력 {p.throttle:.0%}에 맞춰 연결하세요'
        if self.race and self.course.index==len(GATES): msg=''
        if self.notice>0: msg='HOTAS One을 PC 모드로 연결한 후 F2를 누르세요'
        if self.paused: msg='일시정지  ·  P로 계속'
        if msg:
            panel(370,595,540,44)
            label(640,617,msg,18,'#ffda91')
        if c.phase>=0:
            panel(250,235,780,280)
            label(640,278,f'HOTAS ONE    /    {c.phase+1} of 6',18,mint)
            label(640,334,c.prompts[c.phase],24)
            label(640,387,'    '.join(f'{i}: {v:+.2f}' for i,v in enumerate(c.axes())),15)
            label(640,430,c.error,18,'#ffda91')
            label(640,477,'다른 축은 중립 유지    ·    F2 취소',18)
        self.texture.setRamImageAs(pg.image.tobytes(s,'RGBA',True),'RGBA')

if __name__=='__main__':
    game=Game()
    game.run()
