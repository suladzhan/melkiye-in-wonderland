"""Synthesise the short effects of the newer modes. Nothing is sampled.

    python tools/arcade_sounds.py            every set
    python tools/arcade_sounds.py blocks     one set

Output: 24 kHz mono WAV files in public/sfx/<set>.
"""
import sys,wave
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt

RATE=24000
home=Path(__file__).resolve().parents[1]/'public/sfx'
rng=np.random.default_rng(11)

def t(sec):return np.arange(int(sec*RATE))/RATE
def band(x,lo,hi,order=2):return sosfilt(butter(order,[lo,hi],'band',fs=RATE,output='sos'),x)
def low(x,f):return sosfilt(butter(2,f,'low',fs=RATE,output='sos'),x)
def high(x,f):return sosfilt(butter(2,f,'high',fs=RATE,output='sos'),x)
def noise(sec):return rng.standard_normal(int(sec*RATE))
def unit(x):return x/max(1e-9,np.abs(x).max())
def mix(sec,*parts):
    """parts: (start seconds, samples, gain)"""
    x=np.zeros(int(sec*RATE))
    for at,p,g in parts:
        a=int(at*RATE);p=p[:max(0,len(x)-a)];x[a:a+len(p)]+=p*g
    return x
def glide(sec,start,end,decay,bend=28):
    s=t(sec);f=end+(start-end)*np.exp(-s*bend)
    return np.sin(2*np.pi*np.cumsum(f)/RATE)*np.exp(-s*decay)
def mallet(f,sec=.5,decay=9,bright=.5):
    """A wooden bar: fundamental with the fourth and tenth partial."""
    s=t(sec)
    return (np.sin(2*np.pi*f*s)*np.exp(-s*decay)+bright*np.sin(2*np.pi*f*3.93*s)*np.exp(-s*decay*2.6)
            +bright*.35*np.sin(2*np.pi*f*9.6*s)*np.exp(-s*decay*6))*np.minimum(1,s/.002)
def bell(f,sec=.9,decay=4.5):
    s=t(sec)
    return sum(a*np.sin(2*np.pi*f*k*s)*np.exp(-s*decay*d) for k,a,d in [(1,1,1),(2,.55,1.5),(3.01,.3,2.2),(4.2,.18,3.2)])*np.minimum(1,s/.003)
def puff(sec,lo,hi,decay):
    return unit(band(noise(sec),lo,hi))*np.exp(-t(sec)*decay)
def save(folder,name,x,level=.85,fade=.015):
    out=home/folder;out.mkdir(parents=True,exist_ok=True)
    x=unit(x)*level;k=int(fade*RATE)
    if fade:x[-k:]*=np.linspace(1,0,k)
    with wave.open(str(out/(name+'.wav')),'wb') as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(RATE)
        w.writeframes((np.tanh(x*1.1)/np.tanh(1.1)*32000).astype('<i2').tobytes())
def note(n):return 440*2**((n-69)/12)

def blocks():
    save('blocks','pick',mix(.13,(0,glide(.13,520,780,34,18),1),(0,puff(.03,1500,5000,120),.25)),.5)
    save('blocks','place',mix(.2,(0,glide(.18,250,118,26),1),(0,puff(.05,700,3200,80),.55),(0,mallet(392,.16,30,.3),.35)),.8)
    save('blocks','back',mix(.2,(0,glide(.18,360,210,22,14),1)),.45)
    # One clear. The game raises its pitch with every step of a combo.
    save('blocks','clear',mix(.72,*[(i*.045,mallet(note(n),.6,8),.8) for i,n in enumerate([72,76,79,84])],
        (.02,high(puff(.4,2500,9000,9),2500),.28)),.8)
    save('blocks','blast',mix(.9,(0,glide(.5,150,48,9),1),(0,puff(.35,400,5200,12),.7),
        *[(.06+i*.05,bell(note(n),.7,6),.45) for i,n in enumerate([76,79,84,88,91])]),.9)
    save('blocks','wiped',mix(1.7,*[(i*.085,bell(note(n),1.1,4),.7) for i,n in enumerate([72,76,79,84,88,91,96])],
        (.6,bell(note(84),1.1,3),.6),(.6,bell(note(91),1.1,3),.5),(0,glide(.5,160,55,8),.6)),.85,.2)
    save('blocks','over',mix(1.3,*[(i*.19,mallet(note(n),.8,5,.25),.9) for i,n in enumerate([67,63,60,55])],
        (.57,glide(.6,98,62,5),.5)),.75,.1)
    save('blocks','record',mix(1.8,*[(a,bell(note(n),1,4),g) for a,n,g in
        [(0,72,.7),(.13,72,.6),(.26,72,.6),(.39,79,.9),(.72,76,.7),(.86,79,.7),(1,84,1),(1,76,.6)]]),.85,.25)

def paintball():
    # Air marker: a soft hollow pop, nothing like a firearm.
    for i,f in enumerate((430,470)):
        save('paintball','pop%d'%(i+1),mix(.16,(0,glide(.14,f*1.7,f*.55,38,46),1),(0,puff(.05,900,4200,95),.5),(.012,puff(.1,300,1100,40),.25)),.7)
    for i,(a,b_) in enumerate(((260,2600),(330,3200),(210,2100))):
        save('paintball','splat%d'%(i+1),mix(.26,(0,puff(.2,a,b_,26),1),(0,glide(.12,420-40*i,120,40,30),.6),(.05,puff(.16,1400,5200,34),.35),(.1,puff(.1,500,2400,50),.3)),.8)
    save('paintball','mark',mix(.34,(0,puff(.22,240,2400,20),1),(.02,mallet(note(88),.28,13,.3),.8),(.07,mallet(note(93),.26,13,.3),.8)),.85)
    save('paintball','ouch',mix(.42,(0,puff(.26,160,1700,15),1),(0,glide(.36,310,120,12,10),.9)),.85)
    save('paintball','out',mix(.8,*[(i*.1,mallet(note(n),.5,8,.35),.8) for i,n in enumerate((79,84,88))],(0,puff(.3,300,2800,14),.5)),.8)
    save('paintball','gone',mix(.8,*[(i*.13,mallet(note(n),.5,7,.2),.8) for i,n in enumerate((67,62,57))],(0,puff(.3,200,1700,14),.6)),.8)
    save('paintball','refill',mix(.5,*[(.04*i,puff(.03,1400+90*i,3600,120),.6+.03*i) for i in range(9)],(.38,glide(.1,300,620,40,30),.6)),.5)
    save('paintball','full',mix(.24,(0,mallet(note(84),.2,16),.8),(.07,mallet(note(91),.17,16),.8)),.6)
    save('paintball','jump',mix(.22,(0,glide(.2,210,420,18,14),1),(0,puff(.06,500,2400,60),.3)),.4)
    save('paintball','land',mix(.16,(0,puff(.12,110,900,40),1),(0,glide(.1,120,60,40),.8)),.55)
    save('paintball','duck',mix(.16,(0,puff(.14,600,2600,30),1)),.3)
    save('paintball','drop',mix(.5,(0,mallet(note(79),.4,9),.7),(.09,mallet(note(86),.4,9),.7)),.6)
    save('paintball','beep',mix(.18,(0,mallet(note(76),.17,18,.2),1)),.6)
    horn=lambda sec,f:sum(np.sin(2*np.pi*f*k*t(sec))/k for k in (1,2,3,4,5))*np.minimum(1,t(sec)/.02)*np.exp(-t(sec)*1.4)
    save('paintball','start',mix(.95,(0,low(horn(.8,392),3200),1),(0,low(horn(.8,494),3200),.8),(.03,puff(.4,900,4000,9),.12)),.75,.12)
    save('paintball','round-win',mix(1.4,*[(a,bell(note(n),.9,4.6),g) for a,n,g in ((0,72,.7),(.11,76,.7),(.22,79,.8),(.36,84,1),(.36,76,.5))]),.85,.2)
    save('paintball','round-lose',mix(1.1,*[(a,mallet(note(n),.7,5,.2),.9) for a,n in ((0,64),(.17,60),(.34,57))]),.7,.1)
    save('paintball','round-draw',mix(.9,*[(a,mallet(note(n),.6,6,.3),.9) for a,n in ((0,69),(.16,69))]),.7,.1)
    save('paintball','victory',mix(2.3,*[(a,bell(note(n),1.2,3.2),g) for a,n,g in
        ((0,67,.7),(.14,72,.7),(.28,76,.7),(.42,79,.9),(.7,76,.6),(.84,79,.8),(1.0,84,1),(1.0,79,.6),(1.0,72,.6))]),.85,.3)

sets={'blocks':blocks,'paintball':paintball}
for name in sys.argv[1:] or sets:
    sets[name]()
    files=list((home/name).glob('*.wav'))
    print(name,len(files),'files',round(sum(f.stat().st_size for f in files)/1024),'KB')
