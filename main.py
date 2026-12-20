import os,sys
from pathlib import Path

if getattr(sys,'frozen',False):
    os.chdir(sys._MEIPASS)
    os.environ['PANDA_PRC_DIR']=str(Path(sys._MEIPASS)/'panda3d'/'etc')
    if sys.stdout is None: sys.stdout=open(os.devnull,'w')
    if sys.stderr is None: sys.stderr=open(os.devnull,'w')
os.environ['SDL_JOYSTICK_ALLOW_BACKGROUND_EVENTS']='1'
os.environ['PYGAME_HIDE_SUPPORT_PROMPT']='1'
from scene import *
import canyon
from course import Course,BLOCKS,hint,offset,MOTION,LIMIT,LOW,HIGH,DEPTH
from engine import Engine
from flight import Plane,Input,pg
from direct.showbase.ShowBase import ShowBase
loadPrcFileData('', '''window-title Skybound | Coastal Field 0.3.2
win-size 1280 800
sync-video true
audio-library-name p3openal_audio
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
        self.coast=self.render.attachNewNode("coast")
        world(self.coast)
        sky(self.camera)
        clouds(self.render)
        self.model=aircraft(self.render)
        shadow=Mesh()
        shadow.box(0,0,0,10,1,0,'303746')
        shadow.box(0,0,.001,1,6,0,'303746')
        self.shadow=shadow.build(self.render)
        self.prop,self.flaps=moving_parts(self.model)
        self.track,self.moving=industrial_course(self.render)
        self.wheels=landing_gear(self.model)
        self.engine=Engine(self.loader)
        self.race=self.side=self.crazy=False
        self.rocks=None
        self.weather=1
        self.controls=Input()
        self.reset()
        for k,fn in [('escape',self.userExit),('r',self.reset),('p',self.pause),
                     ('f2',self.setup_stick),('enter',self.controls.record)]:
            self.accept(k,fn)
        for key in 'ghfvmbctkx':
            self.accept(key,self.action,[key])
        pg.font.init()
        font=pg.font.match_font('malgungothic',bold=True) or pg.font.match_font('segoeui')
        self.fonts={n:pg.font.Font(font,n) for n in (15,18,24,32)}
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
        if key in ('g','x'):
            self.race=not (self.race and self.crazy==(key=='x'))
            self.crazy=self.race and key=='x'
            self.reset()
        if key=='h': self.p.toggle_gear()
        if key=='k':
            self.controls.keyboard_only=not self.controls.keyboard_only
            self.controls.sync=False
        if key=='m': self.engine.muted=not self.engine.muted
        if key=='c': self.side=not self.side
        if key=='b' and not self.race:
            self.weather=(self.weather+1)%3
            self.p.weather=self.weather
        if key=='t': self.p.trim=0
        if key=='f': self.p.flap_target=min(30,self.p.flap_target+10)
        if key=='v': self.p.flap_target=max(0,self.p.flap_target-10)

    def reset(self):
        self.course=canyon.Canyon() if self.crazy else Course()
        self.count=canyon.COUNT if self.crazy else len(BLOCKS)
        self.limit=canyon.LIMIT if self.crazy else LIMIT
        self.mode='CRAZY' if self.crazy else 'EXPERT'
        if self.crazy and self.rocks is None:
            self.rocks,self.canyon_parts=make_canyon(self.render)
        if self.rocks:
            self.rocks.show() if self.crazy else self.rocks.hide()
        self.coast.hide() if self.crazy else self.coast.show()
        self.p=self.course.start() if self.race else Plane()
        if not self.race: self.p.weather=self.weather
        self.side=False
        self.angle=0
        self.track.show() if self.race and not self.crazy else self.track.hide()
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
            if not c.keyboard_only and button in (1,2,5): self.action({1:'f',2:'v',5:'h'}[button])
        self.notice-=dt
        finished=self.race and self.course.index==self.count
        if not p.crashed and not finished and not self.paused and c.phase<0:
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
                    self.course.update(p,old)
                    if self.course.index==self.count or p.crashed: break
                self.acc-=1/120
        if self.race:
            parts,shift=(self.canyon_parts,canyon.shift) if self.crazy else (self.moving,offset)
            for index,node in parts.items():
                dx,dz=shift(index,p.time)
                node.setPos(dx,0,dz)
        self.engine.update(p,finished or self.paused or p.crashed or c.phase>=0,self.side)
        for i,part in enumerate(self.wheels):
            if i<2: part.setR((1-2*i)*(1-p.gear)*90)
            else: part.setP((1-p.gear)*-90)
            part.show() if p.gear else part.hide()
        self.prop.setR(self.angle)
        self.flaps.setP(p.flap)
        self.model.setPosHpr(p.x,p.y,p.z+1.4,-p.heading,p.pitch,p.bank)
        self.shadow.setPosHpr(p.x,p.y,8.2 if self.crazy else .1,-p.heading,0,0)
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
        label(43,47,'SKYBOUND   /   03.2',18,mint,'midleft')
        label(43,76,f'{self.mode} {self.course.index}/{self.count}    ·    {self.course.score} 점' if self.race else 'G  EXPERT    X  CRAZY',18,'white','midleft')
        panel(520,24,240,58)
        label(640,52,f'HDG   {round(p.heading)%360:03}°',24)
        panel(981,24,275,74)
        mode='K  ·  키보드 전용' if c.keyboard_only else 'K  ·  HOTAS 연결됨' if c.profile else 'HOTAS  ·  F2 설정 필요' if c.joy else '키보드 조종'
        label(1118,46,mode,18,mint)
        label(1118,75,f'{globalClock.getAverageFrameRate():.0f} FPS    /    P 일시정지    R 재시작',15)
        panel(24,108,278,127)
        sound='OFF' if self.engine.muted or not self.engine.voices else 'ON'
        label(40,128,f'{p.rpm:.0f} RPM     M 소리 {sound}   C 시점',15,'white','midleft')
        label(40,156,f'플랩 {p.flap:.0f}°   트림 {p.trim:+.1f}°   받음각 {p.alpha:.0f}°',15,mint,'midleft')
        weather=['무풍','약풍','강풍'][p.weather]
        label(40,184,f'{weather}   동쪽 {(p.wind+p.gust)*1.944:.1f} kt   상하풍 {p.vertical:+.1f} m/s',15,'white','midleft')
        gear='내림' if p.gear==1 else '접힘' if not p.gear else f'작동 중 {p.gear:.0%}'
        label(40,212,f'H 기어 {gear}    F/V 플랩 목표 {p.flap_target}°',15,mint if p.gear==1 else '#ffcf80','midleft')
        if self.race:
            q=self.course
            panel(360,98,560,68)
            if q.index==self.count:
                info=f'완주   {q.score} 점    R 다시 도전    {("X" if self.crazy else "G")} 자유비행'
                detail=f'{p.time:.1f}초   ·   장애물 {self.count}개 회피 성공'
            elif self.crazy:
                panel(998,108,240,195)
                label(1118,129,'협곡 경로   /   전방 470 m',15,mint)
                canyon.draw_map(s,p,q.index)
                i=q.index
                kind=canyon.ROWS[i][2]
                dist=max(0,canyon.station(i)-p.y-7)
                after=canyon.LABEL[canyon.ROWS[i+1][2]] if i+1<self.count else '결승'
                info=f'{max(0,self.limit-p.time):04.1f}초 남음    {dist:.0f} m    {canyon.LABEL[kind]}    ·    다음 {after}'
                center,w=canyon.channel(p.y)
                margin=w-abs(p.x-center)-5.8
                detail=f'암벽 여유 {max(0,margin):.0f} m    /    수면 8 m   상한 92 m    현재 {p.z+1.4:.0f} m'
            else:
                block=BLOCKS[q.index]
                moving='이동식 ' if q.index in MOTION else ''
                info=f'{max(0,self.limit-p.time):04.1f}초 남음    {max(0,block[0]-p.y-DEPTH):.0f} m    {moving}{hint(block)} 회피'
                following=hint(BLOCKS[q.index+1]) if q.index+1<self.count else '결승'
                detail=f'다음  {following}     /     고도 제한 {LOW}–{HIGH} m    현재 {p.z+1.4:.0f} m'
            label(640,119,info,18,'#ff8564' if self.limit-p.time<10 and q.index<self.count else '#ffda91')
            label(640,146,detail,15)
        panel(24,658,1232,118)
        for i,(name,val,unit) in enumerate([('속도',p.speed*1.944,'kt'),('고도 AGL',p.z*3.281,'ft'),('상승률',p.vs*196.85,'ft/min'),('출력',p.throttle*100,'%'),('피치',p.pitch,'°'),('뱅크',p.bank,'°')]):
            x=127+205*i
            label(x,678,name+'   '+unit,15,mint)
            label(x,712,f'{val:.0f}',32)
        label(640,753,'W/S 출력   방향키 조종   A/D 러더   Space 제동   F/V 플랩   PgUp/Dn 트림   H 기어   G 도전   X 협곡   F2 HOTAS   Esc 종료',18)
        msg={'READY':'W로 출력 증가  ·  61 kt에서 ↓로 기수 올리기','ROTATE':'↓ 를 눌러 기수를 12°까지 올리세요','STALL':'실속 위험  ·  기수를 낮추고 출력 증가','CRASH':'충돌  ·  R로 재시작','LANDED':'착륙  ·  S로 출력 감소 후 Space로 제동','FLIGHT':''}[p.status]
        if not c.keyboard_only and c.profile and not c.sync and not p.crashed: msg=f'스로틀을 현재 출력 {p.throttle:.0%}에 맞춰 연결하세요'
        if self.race and self.course.index==self.count: msg=''
        if p.airborne and p.z<18 and p.vs<0 and p.gear<1 and not p.crashed:
            msg='착륙 전 기어를 완전히 내리세요  ·  H'
        if self.course.reason: msg=self.course.reason+'  ·  R 재도전'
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
    if '--self-test' in sys.argv:
        game.action('k')
        game.action('g')
        for _ in range(30): game.taskMgr.step()
        game.action('x')
        assert game.crazy
        game.action('h')
        game.action('f')
        for _ in range(10): game.taskMgr.step()
        assert game.p.gear>0 and game.p.flap>0
        print('Graphics:',game.win.getGsg().getDriverRenderer(),'Audio:',game.engine.playing())
        game.destroy()
    else:
        game.run()
