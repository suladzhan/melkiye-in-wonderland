"""Mix kickboxing effects: Kenney CC0 impacts layered with synthesised bodies.

    python tools/boxing_sounds.py path/to/kenney_impact-sounds.zip

Bell, whooshes, crowd and the walk-out beat are generated here from scratch.
Output: 24 kHz mono WAV files in public/sfx/boxing.
"""
import io,subprocess,sys,wave,zipfile
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt

RATE=24000
out=Path(__file__).resolve().parents[1]/'public/sfx/boxing'
out.mkdir(parents=True,exist_ok=True)
rng=np.random.default_rng(7)
pack=zipfile.ZipFile(sys.argv[1])

def kenney(name):
    raw=subprocess.run(['ffmpeg','-v','error','-i','pipe:0','-ac','1','-ar',str(RATE),'-f','f32le','pipe:1'],
        input=pack.read('Audio/'+name+'.ogg'),stdout=subprocess.PIPE,check=True).stdout
    return np.frombuffer(raw,np.float32).astype(float)
def t(sec):return np.arange(int(sec*RATE))/RATE
def band(x,lo,hi,order=2):return sosfilt(butter(order,[lo,hi],'band',fs=RATE,output='sos'),x)
def low(x,f):return sosfilt(butter(2,f,'low',fs=RATE,output='sos'),x)
def noise(sec):return rng.standard_normal(int(sec*RATE))
def add(*parts):
    n=max(len(p) for p,_ in parts)
    x=np.zeros(n)
    for p,g in parts:x[:len(p)]+=p*g
    return x
def unit(x):return x/max(1e-9,np.abs(x).max())
def thump(sec,start,end,decay):
    s=t(sec)
    f=end+(start-end)*np.exp(-s*28)
    return np.sin(2*np.pi*np.cumsum(f)/RATE)*np.exp(-s*decay)
def slap(sec,lo,hi,decay):
    s=t(sec)
    return unit(band(noise(sec),lo,hi))*np.exp(-s*decay)
def save(name,x,level=.92,fade=.012):
    x=unit(x)*level
    k=int(fade*RATE)
    if fade:x[-k:]*=np.linspace(1,0,k)
    with wave.open(str(out/(name+'.wav')),'wb') as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(RATE)
        w.writeframes((np.tanh(x*1.15)/np.tanh(1.15)*32000).astype('<i2').tobytes())

for i in range(3):
    save(f'punch{i+1}',add((unit(kenney(f'impactPunch_medium_00{i}')),.85),(thump(.2,170,72,22),.6),(slap(.07,900,4200,70),.35)))
for i in range(2):
    save(f'heavy{i+1}',add((unit(kenney(f'impactPunch_heavy_00{i}')),.8),(thump(.36,140,46,11),.95),(slap(.11,700,5000,42),.5)))
    save(f'kick{i+1}',add((unit(kenney(f'impactPunch_heavy_00{i+2}')),.55),(slap(.16,1100,6500,30),.85),(thump(.26,120,55,16),.75)))
    save(f'block{i+1}',add((unit(low(kenney(f'impactSoft_medium_00{i+1}'),1500)),.9),(thump(.15,210,105,30),.5),(slap(.06,400,1500,70),.3)),.8)
    s=t(.24)
    f=np.sin(np.pi*np.clip(s/.22,0,1))**2
    save(f'whoosh{i+1}',band(noise(.24),[500,380][i],[2600,1900][i])*f,.6)
save('fall',add((unit(kenney('impactSoft_heavy_001')),.7),(thump(.6,95,38,7),1),(low(noise(.4),420)*np.exp(-t(.4)*12)*.6,.8)))
s=t(2.2)
bell=sum(a*np.sin(2*np.pi*f*s+p)*np.exp(-s*d) for f,a,d,p in
         [(742,.7,1.5,0),(1187,1,1.9,1),(1968,.72,2.8,2),(2874,.5,4,0),(3920,.3,6,1),(5210,.2,9,2)])
save('bell',add((bell,1),(slap(.03,2500,9000,120),1.6)),.85,.3)
clack=add((slap(.05,1400,5200,90),1),(thump(.06,900,700,60),.6))
save('clack',np.concatenate([clack,np.zeros(int(.11*RATE)),clack]),.7)

def crowd(sec,voices,lift):
    """Many vowel-like noises with their own slow swells."""
    n=int(sec*RATE);s=np.arange(n)/RATE
    x=band(rng.standard_normal(n),220,2600)*.5
    for _ in range(voices):
        f=rng.uniform(280,900)*lift
        v=band(rng.standard_normal(n),f*.86,f*1.16,1)+.5*band(rng.standard_normal(n),f*2.3,f*2.9,1)
        x+=v*np.clip(np.sin(2*np.pi*(s*rng.uniform(.25,1.4)+rng.random())),0,1)**2*1.6
    return x
loop=crowd(5.2,26,1)
k=int(.8*RATE)
fade=np.sqrt(np.linspace(0,1,k))
loop[:k]=loop[:k]*fade+loop[-k:]*fade[::-1]   # Equal-power seam.
save('crowd',loop[:-k],.62,0)
roar=crowd(3,34,1.32)
s=t(3)
save('roar',roar*np.minimum(1,s/.22)*np.exp(-np.clip(s-.8,0,9)*1.35),.9,.3)

# Two bars of an original walk-out groove at 92 bpm.
beat=60/92;n=int(8*beat*RATE);mix=np.zeros(n)
def hit(at,x,g):
    a=int(at*beat*RATE);x=x[:n-a];mix[a:a+len(x)]+=x*g
kick=thump(.32,150,44,13)
clap=slap(.2,900,5200,24)
for b in (0,1.5,2,4,5.5,6,7.5):hit(b,kick,1)
for b in (1,3,5,7):hit(b,clap,.6)
for b in np.arange(0,8,.5):hit(b,slap(.04,5000,11000,90),.16 if b%1 else .24)
for b,f in [(0,55),(.75,55),(1.5,65.4),(2.5,73.4),(4,55),(4.75,55),(5.5,82.4),(6.5,73.4),(7.25,65.4)]:
    s=t(.42)
    hit(b,low(np.sign(np.sin(2*np.pi*f*s))+np.sin(2*np.pi*f*2*s)*.5,620)*np.exp(-s*4.5),.42)
for b,f in [(0,220),(.5,261.6),(1,329.6),(2.5,293.7),(4,220),(4.5,261.6),(5,392),(6.5,329.6)]:
    s=t(.5)
    hit(b,band(sum(np.sign(np.sin(2*np.pi*f*q*s)) for q in (1,1.004,.5)),300,3200)*np.minimum(1,s/.012)*np.exp(-s*5),.13)
save('walkout',mix,.8,0)
total=sum(p.stat().st_size for p in out.glob('*.wav'))
print(len(list(out.glob('*.wav'))),'files',round(total/1024),'KB')
