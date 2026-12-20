import pygame as pg
from panda3d.core import Texture,CardMaker,TextureStage
from scene import Mesh
from math import sin,cos,radians
from flight import FLEET

class Cockpit:
    def __init__(self,root):
        self.node=root.attachNewNode('cabin')
        m=Mesh()
        m.box(0,1.09,-.72,1.82,.28,.55,'354154','152030')
        m.box(0,1.08,-.18,1.86,.33,.032,'4a5962','101a21')
        m.box(0,1.64,-.32,1.3,1,.11,'b94932')
        for side in (-1,1):
            x=side*.66
            m.box(x,.08,-.57,.14,2,.43,'34444f','192530')
            m.box(x,0,-.06,.07,1.6,.06,'324354')
            m.face('243141',(x,.96,-.3),(x-side*.074,.96,-.3),
                   (x-side*.30,.7,.52),(x-side*.24,.7,.52))
            m.box(x,.05,-.12,.06,.075,.65,'17232c')
        m.box(0,.64,.42,1.45,.35,.15,'25343c')
        m.build(self.node)
        m=Mesh()
        m.box(0,0,0,.032,.032,.23,'60717a')
        m.box(0,0,.21,.24,.045,.035,'384852','14202b')
        for k in (-1,1): m.box(k*.12,0,.19,.04,.05,.11,'e5482d','172231')
        self.stick=m.build(self.node)
        self.stick.setPos(0,.74,-.561)
        m=Mesh()
        m.box(0,0,0,.035,.035,.14,'b2bfc4')
        m.box(0,0,.13,.066,.05,.04,'ec6338')
        self.lever=m.build(self.node)
        self.lever.setPos(-.413,.71,-.433)
        card=CardMaker('instruments')
        card.setFrame(-.61,.61,-.43,-.18)
        face=self.node.attachNewNode(card.generate())
        face.setY(.94)
        self.tex=Texture()
        self.tex.setup2dTexture(1000,205,Texture.TUnsignedByte,Texture.FRgba8)
        face.setTexture(self.tex)
        face.setTexScale(TextureStage.getDefault(),1,-1)
        face.setTexOffset(TextureStage.getDefault(),0,1)
        self.tex.setMinfilter(Texture.FTLinear)
        self.tex.setMagfilter(Texture.FTLinear)
        self.surface=pg.Surface((1000,205),pg.SRCALPHA)
        self.node.hide()

    def paint(self,p,font):
        s=self.surface
        s.fill('#1b2530')
        def text(x,y,label,color='white'):
            img=font.render(label,True,color)
            s.blit(img,img.get_rect(center=(x,y)))
        for i,(name,v,full) in enumerate([('KNOTS',p.speed*1.944,FLEET[p.kind][1]*1.944),
             ('ALT FT',p.z*3.281,1000),('ATT',p.pitch,90),('RPM',p.rpm,3000),('VSI',p.vs*196.85,3000)]):
            x=104+198*i
            for radius,col in [(92,'#4b5963'),(88,'#0b111a'),(81,'#17232d')]:
                pg.draw.circle(s,col,(x,100),radius)
            if i==2:
                a=pg.Surface((160,160),pg.SRCALPHA)
                a.fill('#4184b1')
                pg.draw.rect(a,'#a55f36',(0,80+int(p.pitch*1.5),160,200))
                pg.draw.line(a,'white',(0,80+p.pitch*1.5),(160,80+p.pitch*1.5),3)
                a=pg.transform.rotate(a,p.bank)
                b=pg.Surface((160,160),pg.SRCALPHA)
                b.blit(a,a.get_rect(center=(80,80)))
                pg.draw.circle(b,(0,0,0,0),(80,80),122,43)
                s.blit(b,(x-80,20))
                pg.draw.line(s,'orange',(x-38,100),(x+38,100),6)
            else:
                def point(t,r):
                    angle=radians(135+270*t)
                    return (x+r*cos(angle),100+r*sin(angle))
                for j in range(31):
                    pg.draw.line(s,'white',point(j/30,76),point(j/30,61 if j%5==0 else 70),2)
                t=.5+v/(2*full) if i==4 else v/full
                pg.draw.line(s,'orange',(x,100),point(max(0,min(1,t)),64),5)
                pg.draw.circle(s,'#b8d2d8',(x,100),6)
            text(x,62,name)
            text(x,132,f'{v:.0f}','#95ffdf')
        # Windows pygame native BGRA matches Panda's RGBA8 RAM layout.
        memoryview(self.tex.modifyRamImage()).cast('B')[:] = memoryview(s.get_buffer()).cast('B')
