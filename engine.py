from array import array
from math import tau, sin
import pygame as pg

class Engine:
    """Loop integer cycles and crossfade adjacent RPM bands."""
    def __init__(self):
        self.voices=[]
        self.muted=False
        try:
            pg.mixer.init(22050,-16,1,512,allowedchanges=0)
            pg.mixer.set_num_channels(24)
            for i in range(24):
                hz=24+3*i
                buf=array('h',(int(8500*(sin(a)+.41*sin(2*a)+.26*sin(3*a)+
                           .16*sin(7*a)+.08*sin(11*a))*(1+.13*sin(3*tau*j/22050)))
                           for j in range(22050) for a in [tau*j*hz/22050]))
                channel=pg.mixer.Channel(i)
                channel.set_volume(0)
                channel.play(pg.mixer.Sound(buffer=buf),loops=-1)
                self.voices.append(channel)
        except pg.error as error:
            print('Audio unavailable:',error)

    def update(self,rpm,quiet):
        band=(rpm-720)/90
        volume=0 if quiet or self.muted else .17+.26*band/22
        for i,ch in enumerate(self.voices):
            ch.set_volume(volume*max(0,1-abs(i-band)))
