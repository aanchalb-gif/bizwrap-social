# Generates an original, soft "premium" instrumental bed (no samples, no copyright): pad + bell arpeggio + bass.
import math, wave, struct, sys, random
SR=44100; DUR=float(sys.argv[2]); out=sys.argv[1]
n2f=lambda n:440*2**((n-69)/12)
# D major: Dmaj9, Bm9, Gmaj9, A6sus  (MIDI notes)
chords=[[50,57,61,64,66],[47,54,57,62,61],[43,50,54,59,57],[45,52,57,59,62]]
bar=DUR/4; step=bar/12  # 12 arpeggio notes per chord
N=int(SR*DUR); buf=[0.0]*N
def add(f,t0,t1,amp,att,rel,kind):
    a=int(t0*SR); b=min(N,int(t1*SR))
    for i in range(a,b):
        t=(i-a)/SR; L=(b-a)/SR
        if kind=='pad':
            env=min(1,t/att)*min(1,(L-t)/rel)
            s=math.sin(2*math.pi*f*t)+0.5*math.sin(2*math.pi*f*1.003*t)+0.15*math.sin(2*math.pi*2*f*t)
        else:
            env=min(1,t/0.005)*math.exp(-t*3.2)
            s=math.sin(2*math.pi*f*t)+0.25*math.sin(2*math.pi*2*f*t)+0.08*math.sin(2*math.pi*3.01*f*t)
        buf[i]+=amp*env*s
random.seed(7)
for c,ch in enumerate(chords):
    t0=c*bar; t1=t0+bar+0.6
    for nn in ch[1:]: add(n2f(nn),t0,min(t1,DUR),0.035,1.2,1.0,'pad')
    add(n2f(ch[0]-12),t0,min(t1,DUR),0.07,0.4,1.0,'pad')
    arp=[ch[1]+12,ch[2]+12,ch[3]+12,ch[4]+12,ch[3]+12,ch[2]+12]*2
    for k,nn in enumerate(arp):
        ts=t0+k*step
        if ts<DUR-0.3: add(n2f(nn),ts,min(ts+1.6,DUR),0.05 if k%3 else 0.07,0,0,'bell')
pk=max(abs(x) for x in buf)
fade=lambda i: min(1,i/(SR*0.8))*min(1,(N-i)/(SR*1.5))
with wave.open(out,'w') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(b''.join(struct.pack('<h',int(32000*0.9*buf[i]/pk*fade(i))) for i in range(N)))
