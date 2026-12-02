import subprocess,sys,os
W,H,FPS=1920,1080,30
R='/downloads/trailer-v3/rec/'; OUT='/downloads/trailer-v3/seg/'
FB='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'; FS='/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
CLEAN=bool(os.environ.get('CLEAN')); 
if CLEAN: OUT='/downloads/trailer-v3/seg_clean/'
os.makedirs(OUT,exist_ok=True)
def esc(t): return t.replace("'", "\u2019").replace(':','\\:').replace(',','\\,')
def run(c): subprocess.run(c,check=True)
def txt(s,size,y,x,color='0xfff3d6',font=FB,t0=0.3):
    if CLEAN: return 'null'
    a=f"min(1,max(0,(t-{t0})/0.45))"
    return f"drawtext=fontfile={font}:text='{esc(s)}':fontcolor={color}:fontsize={size}:x='{x}':y='{y}+28*(1-{a})':alpha='{a}':shadowcolor=black@0.6:shadowx=3:shadowy=3"
def tagf(t): return 'null' if CLEAN else f"drawtext=fontfile={FB}:text='{esc(t)}':fontcolor=white@0.65:fontsize=22:x=w-text_w-40:y=h-44"
def fade(d): return f"fade=t=in:st=0:d=0.3,fade=t=out:st={d-0.3}:d=0.3"
def clip(name,src,ss,dur,speed,side,head,sub,tag,mode='side'):
    """real recorded gameplay: big panel + animated headline. mode side|close. speed>1 = time-lapse (labelled)."""
    PH=1000 if mode=='side' else 2200; PW=int(PH*430/900)
    if mode=='close': PW=1180; PH=int(PW*900/430)
    px = 170 if side=='L' else W-170-PW
    tx = (px+PW+100) if side=='L' else 170
    if mode=='close': px=(W-PW)//2 if side=='C' else (170 if side=='L' else W-170-PW); tx=(px+PW+80) if side=='L' else 100
    f=(f"[0:v]setpts=PTS/{speed},fps={FPS},split[a][b];[b]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},boxblur=45:6,eq=brightness=-0.35:saturation=1.1,colorbalance=rs=0.08:bs=-0.1[bg];"
       f"[a]scale={PW}:{PH}:flags=lanczos[p];")
    if mode=='side':
        f+=f"[bg][p]overlay={px}:{(H-PH)//2}:shortest=1,drawbox=x={px-4}:y={(H-PH)//2-4}:w={PW+8}:h={PH+8}:color=0xf6c445@0.95:t=4"
    else:
        f+=f"[bg][p]overlay={px}:y='-{int(PH*0.22)}':shortest=1,drawbox=x={px-4}:y=0:w={PW+8}:h={H}:color=0xf6c445@0.9:t=4"
    f+=f",{txt(head,84,380,tx,font=FS,color='0xffd36a')},{txt(sub,38,500,tx,t0=0.7)},{tagf(tag)},{fade(dur)}[o]"
    run(['ffmpeg','-y','-hide_banner','-loglevel','error','-ss',str(ss),'-t',str(dur*speed+0.2),'-i',R+src,'-filter_complex',f,'-map','[o]','-t',str(dur),'-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-r',str(FPS),OUT+name+'.mp4'])
T4='Recorded gameplay · build 0.1.4 (local run)'
if __name__=='__main__':
    S={}
    # (name, src, ss, dur, speed, side, head, sub, mode)
    S['g_hub']=lambda: clip('g_hub','hub.mp4',0.5,5.0,1,'R','Explore the city.','Eight districts. One road.',T4)
    S['g_bal']=lambda: clip('g_bal','case1.mp4',30,3.6,1,'L','Weigh the evidence.','Which weight lies?',T4)
    S['g_balclose']=lambda: clip('g_balclose','case1.mp4',37,3.2,1,'C','','',T4,'close')
    S['g_torn']=lambda: clip('g_torn','torn.mp4',1,4.0,1.4,'R','Piece it together.','Rebuild the torn sheet.',T4)
    S['g_tl']=lambda: clip('g_tl','timeline.mp4',0.5,3.8,1.5,'L','Rebuild the timeline.','Order what really happened.',T4)
    S['g_cipher']=lambda: clip('g_cipher','cipher.mp4',1,4.2,4,'R','Crack the cipher.','Sped up. Real input, real decode.',T4)
    S['g_q']=lambda: clip('g_q','case1.mp4',8,3.6,1,'L','Question witnesses.','Six questions. Choose well.',T4)
    S['g_ev']=lambda: clip('g_ev','case1.mp4',14,3.0,1,'R','Examine the evidence.','Every object tells a story.',T4)
    S['g_links']=lambda: clip('g_links','case1.mp4',51,3.4,1.2,'L','Connect the clues.','Mark what cannot both be true.',T4)
    S['g_verdict']=lambda: clip('g_verdict','case1.mp4',64,3.6,1.5,'R','Deliver your verdict.','Prove it with evidence.',T4)
    S['g_score']=lambda: clip('g_score','case1.mp4',77.3,4.0,1,'L','Scored on the server.','85 out of 100. Your real result.',T4)
    S['g_wis']=lambda: clip('g_wis','wisdom.mp4',2,5.0,1,'R','Discover its wisdom.','A real proverb. Every case.',T4)
    for k in sys.argv[1:]: S[k]()
