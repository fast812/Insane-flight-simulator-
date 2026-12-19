"""Generate original seamless PCM sources for the aircraft audio mixer."""
from array import array
from math import tau,sin,exp,tanh
from pathlib import Path
from random import Random
import wave

RATE=44100
SECONDS=4

def generate():
    rng=Random(83)
    low=mid=body=0
    pipe=prev=0
    ignition=1
    tracks={name:array('h') for name in ('exhaust','prop','air','valves')}
    for i in range(RATE*SECONDS):
        t=i/RATE
        noise=rng.uniform(-1,1)
        low+=.018*(noise-low)
        mid+=.16*(noise-mid)
        body+=.048*(noise-body)
        # Four cylinders, 4-stroke, 1800 RPM reference. Slight timing and level imbalance.
        cycle=t*60+.036*sin(3*tau*t)+.018*sin(5.25*tau*t)
        a=cycle%1
        if a<.002: ignition=rng.uniform(.82,1.18)
        # Damped exhaust-pipe resonance excited by combustion and turbulent flow.
        pipe,prev=1.9805*pipe-.981*prev+.024*(mid+.55*exp(-10*a)*ignition),pipe
        pulse=(1,.89,1.03,.94)[int(cycle)%4]
        decay=exp(-a*6)
        rumble=sin(tau*a)+.52*sin(2*tau*a)+.32*sin(tau*cycle/2)
        exhaust=tanh(.21*rumble+pulse*ignition*decay*(1.35*sin(tau*3*a)+2*mid)
                     +1.05*low+.46*(pipe-2.63))
        blade=sin(tau*(a+.014*sin(tau*t*2.5)))
        prop=.22*blade+.11*sin(2*tau*a)+(.4+1.2*blade**4)*(mid-body)
        air=1.7*low+.36*mid+.06*noise
        valves=(sin(tau*6*a)+.5*sin(tau*9*a))*.08+(noise-mid)*(.08+.65*decay)
        for name,sample in zip(tracks,(exhaust,prop,air,valves)):
            tracks[name].append(int(28500*max(-1,min(1,sample))))
    Path('sounds').mkdir(exist_ok=True)
    for name,buf in tracks.items():
        # Blend a whole number of engine cycles at the seam.
        n=RATE//5
        for i in range(n):
            buf[i]=int(buf[i]*i/n+buf[i-n]*(1-i/n))
        dc=sum(buf[:-n])//(len(buf)-n)
        buf=array('h',(max(-32768,min(32767,x-dc)) for x in buf))
        with wave.open('sounds/'+name+'.wav','wb') as wav:
            wav.setparams((1,2,RATE,0,'NONE','NONE'))
            wav.writeframes(buf[:-n].tobytes())

if __name__=='__main__': generate()
