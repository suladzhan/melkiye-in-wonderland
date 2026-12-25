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

sets={'blocks':blocks}
for name in sys.argv[1:] or sets:
    sets[name]()
    files=list((home/name).glob('*.wav'))
    print(name,len(files),'files',round(sum(f.stat().st_size for f in files)/1024),'KB')
