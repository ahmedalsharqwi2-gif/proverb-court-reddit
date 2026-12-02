#!/usr/bin/env python3
"""Original trailer soundtrack, synthesized from scratch (numpy sines/noise only).
No samples, no third-party material, no license needed. Output: music.wav, cues.wav (44.1k stereo)."""
import numpy as np, wave, sys
SR=44100; DUR=55.0; N=int(SR*DUR)
rng=np.random.default_rng(7)
t=np.arange(N)/SR
def env(n,a,r):
    e=np.ones(n); a=int(a*SR); r=int(r*SR)
    e[:a]=np.linspace(0,1,a); e[-r:]=np.linspace(1,0,r); return e
def note(f,d,amp=1.0,harm=(1,.5,.25,.12),a=.02,r=.4):
    n=int(d*SR); tt=np.arange(n)/SR
    y=sum(h*np.sin(2*np.pi*f*(i+1)*tt) for i,h in enumerate(harm))
    e=np.exp(-tt*2.2)*np.minimum(1,tt/a)
    e*=np.minimum(1,(d-tt)/r)
    return amp*y*e
def mid(f): return 440*2**((f-69)/12)
m=np.zeros(N)
# chord pad: Am - F - C - G, 4 bars of ~3.4s repeating (13.75s per cycle of 4 chords)
chords=[(57,60,64),(53,57,60),(60,64,67),(55,59,62)]
bar=3.4375
for i in range(int(DUR/bar)+1):
    ch=chords[i%4]; s=int(i*bar*SR)
    for p in ch:
        y=note(mid(p),bar+0.6,.10,harm=(1,.3,.1),a=.8,r=.9)
        y=y[:max(0,min(len(y),N-s))]; m[s:s+len(y)]+=y
    # bass
    y=note(mid(ch[0]-12),bar,.16,harm=(1,.4),a=.05,r=.5); y=y[:max(0,min(len(y),N-s))]; m[s:s+len(y)]+=y
# soft arpeggio from 5s on, gets busier after 12s
step=bar/8
for i in range(int(DUR/step)):
    tm=i*step
    if tm<5: continue
    ch=chords[int(tm/bar)%4]
    if tm<12 and i%2: continue
    p=ch[i%3]+12*(1 if (i//3)%2 else 0)
    y=note(mid(p+12),.5,.07,harm=(1,.35,.1),a=.005,r=.3)
    s=int(tm*SR); y=y[:max(0,min(len(y),N-s))]; m[s:s+len(y)]+=y
# gentle pulse (low heartbeat) 12-35s
for tm in np.arange(12,35,0.8606):
    y=note(55,.35,.2,harm=(1,.2),a=.005,r=.25); s=int(tm*SR); y=y[:max(0,min(len(y),N-s))]; m[s:s+len(y)]+=y
# final resolve chord A major-ish at 51s
for p in (57,61,64,69):
    y=note(mid(p),4.0,.16,harm=(1,.35,.12),a=.1,r=1.5); s=int(51*SR); y=y[:N-s]; m[s:s+len(y)]+=y
# master envelope: fade in/out, build
m*=env(N,1.5,2.5)*(0.75+0.25*np.clip((t-12)/20,0,1))
m=m/np.max(np.abs(m))*0.55
# cues
c=np.zeros(N)
def add(tm,y,g):
    s=int(tm*SR); y=y[:max(0,min(len(y),N-s))]; c[s:s+len(y)]+=g*y
def whoosh(d=0.35):
    n=int(d*SR); x=rng.standard_normal(n); k=np.ones(60)/60; x=np.convolve(x,k,'same')-np.convolve(x,np.ones(600)/600,'same')
    return x/np.max(np.abs(x))*np.sin(np.linspace(0,np.pi,n))
def chime(f=1318.5,d=1.2): return note(f,d,1,harm=(1,.4,.15),a=.002,r=.5)
def thump(d=.6):
    n=int(d*SR); tt=np.arange(n)/SR; f=90*np.exp(-tt*9)+40
    return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-tt*7)+0.3*rng.standard_normal(n)*np.exp(-tt*60)
starts=[0,5,8.5,12,14.6,17.2,19.8,22.4,25,28,30.5,33,35,38,41,44,46.3,48.6,51]
for tm in starts[1:]: add(tm-0.12,whoosh(),0.18)
add(34.1,thump(),0.9); add(34.1,thump(),0.0)   # verdict gavel
add(35.2,chime(),0.35); add(35.35,chime(1568),0.3)  # page recovered
add(41.2,chime(1174.7),0.2)
add(51.1,chime(880,2.5),0.3)
c=c/np.max(np.abs(c))*0.6
def save(fn,x):
    s=(np.clip(x,-1,1)*32767).astype('<i2'); st=np.column_stack([s,s]).ravel()
    w=wave.open(fn,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes()); w.close()
out=sys.argv[1] if len(sys.argv)>1 else '.'
save(out+'/music.wav',m); save(out+'/cues.wav',c)
print('peaks',float(np.max(np.abs(m))),float(np.max(np.abs(c))))
