#!/usr/bin/env python3
"""Daily Verdict trailer V2 first cut. 1920x1080@30. ffmpeg + numpy only. All art from the repo, all gameplay from real Reddit captures."""
import subprocess, os, sys, numpy as np
D='/downloads/'; A=D+'proverb-court-reddit/src/client/public/art/'; B=D+'proverb-court-reddit/src/client/public/book/'
FB='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'; FS='/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
W,H,FPS=1920,1080,30
import os
CLEAN=bool(os.environ.get('CLEAN'))
OUT='/downloads/trailer-v2/seg_clean/' if CLEAN else '/downloads/trailer-v2/seg/'
os.makedirs(OUT,exist_ok=True)
def esc(t): return t.replace("'", "\u2019").replace(':','\\:').replace(',','\\,')
def run(cmd):
    r=subprocess.run(cmd,capture_output=True,text=True)
    if r.returncode: print(' '.join(cmd)[:400]); print(r.stderr[-800:]); sys.exit(1)
def txt(s,size,y,x='(w-text_w)/2',color='0xfff3d6',font=FB,t0=0.3,dur=None,slide=28):
    if CLEAN: return 'null'
    a=f"min(1,max(0,(t-{t0})/0.45))"
    yy=f"{y}+{slide}*(1-{a})"
    return f"drawtext=fontfile={font}:text='{esc(s)}':fontcolor={color}:fontsize={size}:x='{x}':y='{yy}':alpha='{a}':shadowcolor=black@0.6:shadowx=3:shadowy=3"
def fadeio(dur): return f"fade=t=in:st=0:d=0.3,fade=t=out:st={dur-0.3}:d=0.3"
def TAGF(tag): return f"drawtext=fontfile={FB}:text='{esc(tag)}':fontcolor=white@0.6:fontsize=22:x=w-text_w-40:y=h-44"
def shot(name,src,crop,dur,side,head,sub,tag,video=False,ss=0,kb=0.08):
    """big gameplay panel (Ken Burns) over blurred own background, headline on the opposite side."""
    x,y,w,h=crop
    PH=960; PW=int(w*PH/h)
    px = 150 if side=='L' else W-150-PW
    tx = (px+PW+90) if side=='L' else 150
    inp=['-ss',str(ss),'-t',str(dur+0.1),'-i',src] if video else ['-framerate','30','-loop','1','-t',str(dur+0.1),'-i',src]
    f=(f"[0:v]split[a0][a1];[a1]crop={w}:{int(h*0.30)}:{x}:{y+int(h*0.28)},scale=700:-2:flags=lanczos,format=yuv420p[dt];[a0]crop={w}:{h}:{x}:{y},scale={PW*2}:{PH*2}:flags=lanczos,zoompan=z='1+{kb}*on/{int(dur*FPS)}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s={PW}x{PH}:fps={FPS},format=yuv420p[p];"
       f"[0:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},boxblur=40:6,eq=brightness=-0.32:saturation=1.25,fps={FPS}[bg];"
       f"[bg][p]overlay={px}:{(H-PH)//2}:shortest=1[b2];[b2][dt]overlay={tx}:y=640:shortest=1,drawbox=x={tx-4}:y=636:w=708:h={int(700*h*0.30/w)+8}:color=0xf6c445@0.9:t=4,drawbox=x={px-4}:y={(H-PH)//2-4}:w={PW+8}:h={PH+8}:color=0xf6c445@0.9:t=4,"
       f"{txt(head,84,380,x=tx,font=FS,color='0xffd36a')},{txt(sub,38,500,x=tx,t0=0.7)},"
       f"{'null' if CLEAN else chr(100)+'rawbox=x='+str(tx)+':y=480:w=min(420,420*(t-0.4)/0.6):h=5:color=0xf6c445:t=fill'},"
       f"{'null' if CLEAN else TAGF(tag)},{fadeio(dur)}[o]")
    run(['ffmpeg','-y','-hide_banner','-loglevel','error']+inp+['-filter_complex',f,'-map','[o]','-t',str(dur),'-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-r',str(FPS),OUT+name+'.mp4'])
def particles(path,dur,seed=3):
    rng=np.random.default_rng(seed); n=70; w,h=960,540
    px=rng.uniform(0,w,n); py=rng.uniform(0,h,n); sp=rng.uniform(8,30,n); r=rng.uniform(1.2,3.4,n); ph=rng.uniform(0,6.28,n)
    yy,xx=np.mgrid[0:h,0:w]
    p=subprocess.Popen(['ffmpeg','-y','-hide_banner','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-r',str(FPS),'-i','-','-vf',f'scale={W}:{H}:flags=bicubic','-c:v','libx264','-crf','18','-pix_fmt','yuv420p',path],stdin=subprocess.PIPE)
    for i in range(int(dur*FPS)):
        t=i/FPS; img=np.zeros((h,w),np.float32)
        for k in range(n):
            x=(px[k]+12*np.sin(t*0.7+ph[k]))%w; y=(py[k]-sp[k]*t)%h
            a=0.55+0.45*np.sin(t*2.3+ph[k])
            x0,x1,y0,y1=int(max(0,x-10)),int(min(w,x+10)),int(max(0,y-10)),int(min(h,y+10))
            if x1>x0 and y1>y0:
                d=((xx[y0:y1,x0:x1]-x)**2+(yy[y0:y1,x0:x1]-y)**2)/(r[k]**2)
                img[y0:y1,x0:x1]+=a*np.exp(-d)
        img=np.clip(img,0,1)
        rgb=np.stack([img*255,img*205,img*95],-1).astype(np.uint8)
        p.stdin.write(rgb.tobytes())
    p.stdin.close(); p.wait()
if __name__=='__main__':
    what=sys.argv[1] if len(sys.argv)>1 else 'all'
    if what in('particles','all'): particles(OUT+'particles.mp4',60)

def art_scene(name,bgsrc,dur,fg,fgh,fgx,fgy,lines,tag=None,kb=0.12,fog=True):
    """cinematic art scene: pushed-in background art + cutout character + animated type + fog. lines=[(text,size,y,font,color,t0)]"""
    inp=['-framerate','30','-loop','1','-t',str(dur+0.1),'-i',bgsrc,'-i',D+'trailer-v2/seg/particles.mp4']
    n=2
    if fg: inp+=['-framerate','30','-loop','1','-t',str(dur+0.1),'-i',fg]
    f=(f"[0:v]scale={W*2}:{H*2}:force_original_aspect_ratio=increase,crop={W*2}:{H*2},zoompan=z='1+{kb}*on/{int(dur*FPS)}':x='iw/2-(iw/zoom/2)+40*on/{int(dur*FPS)}':y='ih/2-(ih/zoom/2)':d=1:s={W}x{H}:fps={FPS},eq=brightness=-0.2:saturation=0.72,colorbalance=rs=0.12:gs=0.03:bs=-0.14:rm=0.08:bm=-0.08,vignette=PI/4[b];")
    last='[b]'
    if fog:
        f+=(f"[0:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},boxblur=60:8,eq=brightness=0.25,fps={FPS},"
            f"format=rgba,colorchannelmixer=aa=0.28[fogl];{last}[fogl]overlay=x='-60+40*sin(t*0.5)':y=0:shortest=1[bf];")
        last='[bf]'
    f+=f"{last}format=gbrp[bq];[1:v]format=gbrp[pq];[bq][pq]blend=all_mode=screen:all_opacity=0.9:shortest=1,format=yuv420p[bp];"; last='[bp]'
    if fg:
        f+=(f"[2:v]scale=-2:{fgh},format=rgba,fade=t=in:st=0.3:d=0.8:alpha=1[hh];{last}[hh]overlay=x='{fgx}':y='{fgy}+10*sin(t*1.4)':shortest=1[bh];"); last='[bh]'
    dt=','.join(txt(s,sz,y,x=(str(l[6]) if len(l)>6 else '(w-text_w)/2'),font=ft,color=c,t0=t0) for l in lines for (s,sz,y,ft,c,t0) in [l[:6]])
    if tag and not CLEAN: dt+=','+TAGF(tag)
    f+=f"{last}{dt+',' if dt else ''}{fadeio(dur)}[o]"
    run(['ffmpeg','-y','-hide_banner','-loglevel','error']+inp+['-filter_complex',f,'-map','[o]','-t',str(dur),'-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-r',str(FPS),OUT+name+'.mp4'])
G='0xffd36a'; P='0xfff3d6'
T3='Real Reddit gameplay \u00b7 build 0.1.3'; T2='Real Reddit gameplay \u00b7 build 0.1.2'
def scenes(which):
    S={}
    S['s0a']=lambda: art_scene('s0a',A+'scene/courtroom.webp',3.5,None,0,0,0,[('A city built on secrets.',90,430,FS,P,0.5)],kb=0.15)
    S['s0b']=lambda: art_scene('s0b',A+'scene/bg-court.webp',3.5,None,0,0,0,[('DAILY VERDICT',140,380,FS,G,0.3),('The Lost Book of Wisdom',54,560,FB,P,1.0)],kb=0.10)
    S['s1']=lambda: art_scene('s1',A+'scene/bg-court.webp',6.0,A+'hoot/hoot-hero.webp',900,1000,100,[('Meet Hoot.',96,330,FS,G,0.5,90),('The Book of Wisdom is missing.',44,470,FB,P,1.2,90)],kb=0.08)
    S['s1b']=lambda: art_scene('s1b',B+'bg_archive.webp',3.0,B+'cover.webp',800,380,140,[],kb=0.06)
    c013=(350,48,580,852); c012=(452,38,376,646)
    S['p1']=lambda: shot('p1',D+'cloud-browser-20261202-165152.png',c012,2.8,'L','Weigh the evidence.','Balance the weights.',T2)
    S['p2']=lambda: shot('p2',D+'cloud-browser-20261202-165627.png',c012,2.8,'R','Piece it together.','Rebuild the torn page.',T2)
    S['p3']=lambda: shot('p3',D+'cloud-browser-20261202-165358.png',c012,2.8,'L','Rebuild the timeline.','Order what really happened.',T2)
    S['p4']=lambda: shot('p4',D+'cloud-browser-20261202-165934.png',c012,2.8,'R','Crack the cipher.','Decode the carved marks.',T2)
    S['p5']=lambda: shot('p5',D+'cloud-browser-20261202-165759.png',c012,2.8,'L','Connect the clues.','Pin evidence to the board.',T2)
    S['w1']=lambda: shot('w1',D+'cloud-browser-20261202-181134.png',c013,2.4,'R','Question witnesses.','Six questions. Choose well.',T3)
    S['w2']=lambda: shot('w2',D+'cloud-browser-20261202-181148.png',c013,2.4,'L','Listen closely.','Every answer is a clue.',T3)
    S['w3']=lambda: shot('w3',D+'cloud-browser-20261202-181151.png',c013,2.4,'R','Examine the evidence.','Objects cannot lie.',T3)
    S['v1']=lambda: shot('v1',D+'cloud-browser-20261202-170251.png',c012,2.4,'L','Deliver your verdict.','Prove it with evidence.',T2)
    S['k1']=lambda: art_scene('k1',B+'bg_archive.webp',4.5,B+'spread.webp',560,600,260,[('Recover the pages',70,120,FS,G,0.4),('of wisdom.',70,200,FS,G,0.8)],kb=0.06)
    S['k2']=lambda: shot('k2',D+'cloud-browser-20261202-163616.png',c012,3.0,'R','Wisdom, page by page.','Solve a case. Keep a proverb.',T2)
    S['m1']=lambda: shot('m1',D+'cloud-browser-20261202-181051.png',c013,3.0,'L','Travel the Old City.','Eight cases. One road.',T3)
    S['m2']=lambda: shot('m2',D+'cloud-browser-20261202-181048.png',c013,3.0,'R','A new case every day.','Daily Verdict, on Reddit.',T3)
    S['m3']=lambda: shot('m3',D+'cloud-browser-20261202-163917.png',c012,2.0,'L','Survival runs.','How long can you last?',T2)
    S['z']=lambda: art_scene('z',A+'scene/courtroom.webp',7.0,A+'hoot/hoot-hero.webp',760,1150,160,[('DAILY VERDICT',104,330,FS,G,0.3,90),('Live the story. Discover the wisdom.',46,500,FB,P,0.9,90),('Play on Reddit.',34,580,FB,'0xdcb98a',1.5,90)],kb=0.08)
    for k in which: S[k]()
if __name__=='__main__' and len(sys.argv)>2: scenes(sys.argv[2:])
