from panda3d.core import AudioSound

class Engine:
    def __init__(self,loader):
        self.muted=False
        self.voices=[]
        for name in ('exhaust','prop','air','valves'):
            sound=loader.loadSfx('sounds/'+name+'.wav')
            sound.setLoop(True)
            sound.setVolume(0)
            sound.play()
            self.voices.append(sound)

    def playing(self):
        return any(s.status()==AudioSound.PLAYING and s.getVolume()>0 for s in self.voices)

    def update(self,p,quiet,side,cabin=False):
        load=p.throttle
        rpm=p.rpm/1800
        flow=min(1.4,p.speed/55)
        volumes=(.24+.34*load, (.1+.23*load)*(.8 if side else 1),
                 flow**2*(.18+.12*p.gear+.004*p.flap),.07+.055*load)
        if cabin:
            volumes=tuple(v*k for v,k in zip(volumes,(.58,.52,.45,.7)))
        rates=(rpm,rpm,.7+.46*flow,rpm)
        for sound,gain,rate in zip(self.voices,volumes,rates):
            sound.setPlayRate(rate)
            sound.setVolume(0 if quiet or self.muted else gain)
