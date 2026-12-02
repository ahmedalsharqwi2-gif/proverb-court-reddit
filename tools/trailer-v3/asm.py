import subprocess,json
order=['c0','c1','c2','g_hub','g_q','g_ev','g_bal','g_tl','g_torn','g_links','g_verdict','g_score','g_wis','zz']
tr=['fade','wipeleft','fadeblack','slideleft','wiperight','slideright','circleopen','wipeleft','slideleft','fade','wiperight','slideleft','fadewhite']
XD=0.3
dur={k:float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'seg/{k}.mp4']).decode()) for k in order}
inp=[]
for k in order: inp+=['-i',f'seg/{k}.mp4']
f='';cur='[0:v]';t=dur[order[0]];starts=[0]
for i,k in enumerate(order[1:],1):
    off=t-XD; starts.append(off)
    f+=f"{cur}[{i}:v]xfade=transition={tr[i-1]}:duration={XD}:offset={off:.3f}[x{i}];"; cur=f'[x{i}]'; t=off+dur[k]
open('final/timeline.json','w').write(json.dumps({'total':t,'order':order,'starts':starts,'dur':dur}))
print('total',t)
subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error']+inp+['-filter_complex',f.rstrip(';'),'-map',cur,'-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-r','30','final/video_nosound.mp4'],check=True)
