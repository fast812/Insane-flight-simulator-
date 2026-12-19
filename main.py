import os,sys
os.environ['SDL_JOYSTICK_ALLOW_BACKGROUND_EVENTS']='1'
os.environ['PYGAME_HIDE_SUPPORT_PROMPT']='1'
from scene import *
from flight import Plane,Input,pg
from direct.showbase.ShowBase import ShowBase
loadPrcFileData('', '''window-title Skybound | Coastal Field 0.1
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
        self.controls=Input()
        self.reset()
        for k,fn in [('escape',self.userExit),('r',self.reset),('p',self.pause),
                     ('f2',self.setup_stick),('enter',self.controls.record)]:
            self.accept(k,fn)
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
    def reset(self):
        self.p=Plane()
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
        c.poll()
        self.notice-=dt
        if not self.paused and c.phase<0:
            self.acc+=dt
            while self.acc>=1/120:
                p.step(1/120,c.read(self.key,p.throttle,1/120))
                self.acc-=1/120
        self.model.setPosHpr(p.x,p.y,p.z+1.4,-p.heading,p.pitch,p.bank)
        self.shadow.setPosHpr(p.x,p.y,.1,-p.heading,0,0)
        self.shadow.show() if p.z<35 else self.shadow.hide()
        a=p.heading*pi/180
        self.camera.setPos(p.x-16*sin(a),p.y-16*cos(a),p.z+6.1)
        self.camera.setHpr(-p.heading,-10+p.pitch*.23,p.bank*.12)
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
        label(43,47,'SKYBOUND   /   01',18,mint,'midleft')
        label(43,76,'해안 비행장    ·    RWY 36',18,'white','midleft')
        panel(520,24,240,58)
        label(640,52,f'HDG   {round(p.heading)%360:03}°',24)
        panel(981,24,275,74)
        mode='HOTAS  ·  연결됨' if c.profile else 'HOTAS  ·  F2 설정 필요' if c.joy else '키보드 조종'
        label(1118,46,mode,18,mint)
        label(1118,75,f'{globalClock.getAverageFrameRate():.0f} FPS    /    P 일시정지    R 재시작',15)
        panel(24,658,1232,118)
        for i,(name,val,unit) in enumerate([('속도',p.speed*1.944,'kt'),('고도 AGL',p.z*3.281,'ft'),('상승률',p.vs*196.85,'ft/min'),('출력',p.throttle*100,'%'),('피치',p.pitch,'°'),('뱅크',p.bank,'°')]):
            x=127+205*i
            label(x,678,name+'   '+unit,15,mint)
            label(x,712,f'{val:.0f}',32)
        label(640,753,'W / S  출력     ↑ / ↓  기수 내림 / 올림     ← / →  롤     A / D  러더     Space  제동     F2  HOTAS 설정     Esc  종료',18)
        msg={'READY':'W로 출력 증가  ·  51 kt에서 ↓로 기수 올리기','ROTATE':'↓ 를 눌러 기수를 8°까지 올리세요','STALL':'실속 위험  ·  기수를 낮추고 출력 증가','CRASH':'충돌  ·  R로 재시작','LANDED':'착륙  ·  S로 출력 감소 후 Space로 제동','FLIGHT':''}[p.status]
        if c.profile and not c.sync and not p.crashed: msg=f'스로틀을 현재 출력 {p.throttle:.0%}에 맞춰 연결하세요'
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
