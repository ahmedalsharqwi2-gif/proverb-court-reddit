import subprocess,json,os,sys
SEG='seg_clean' if os.environ.get('CLEAN') else 'seg'
VOUT='video_clean_nosound.mp4' if os.environ.get('CLEAN') else 'video_nosound.mp4'
order=['s0a','s0b','s1','s1b','p1','p2','p3','p4','p5','w1','w2','w3','v1','k1','k2','m1','m2','m3','z']
tr=['fade','wipeleft','fadeblack','slideleft','wiperight','slideright','circleopen','wipeleft','slideleft','fade','wiperight','slideleft','fadewhite','fade','wipeleft','slideright','circleopen','fadeblack']
XD=0.3
dur={k:float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'{SEG}/{k}.mp4']).decode()) for k in order}
inp=[];
for k in order: inp+=['-i',f'{SEG}/{k}.mp4']
f='';cur='[0:v]';t=dur[order[0]]
for i,k in enumerate(order[1:],1):
    off=t-XD
    f+=f"{cur}[{i}:v]xfade=transition={tr[i-1]}:duration={XD}:offset={off:.3f}[x{i}];"; cur=f'[x{i}]'; t=off+dur[k]
f=f.rstrip(';')
open('timeline_clean.json' if os.environ.get('CLEAN') else 'timeline.json','w').write(json.dumps({'total':t,'dur':dur,'order':order}))
subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error']+inp+['-filter_complex',f,'-map',cur,'-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-r','30',VOUT],check=True)
print('total',t)
