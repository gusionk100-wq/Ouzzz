import json, subprocess, numpy as np
SR=44100
y=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','kes.wav','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)
W=json.load(open('kes_words.json'))['words']
ws=[w['word'] for w in W]
gaps={}  # index of word AFTER which silence goes -> seconds
for i,w in enumerate(ws):
    if w=='Chapter': gaps[i-1]=gaps.get(i-1,0)+.5
    if w=='Chapter':
        j=i+2
        while not ws[j].endswith('.'): j+=1
        gaps[j]=.55
    if w in('Three.','Two.') and i+1<len(ws) and ws[i+1] in ('Two.','One.'): gaps[i]=.55
    if w=='One.' and ws[i-1]=='Two.': gaps[i]=.35
    if w=='wait.' or (w=='B.' and ws[i-2]=='A'): gaps[i]=.45
    if w=='Click.': gaps[i]=.9; gaps[i-1]=.3
print(sorted((ws[k],v) for k,v in gaps.items()))
out=[];shift=0;pos=0;segs=[]
for i,w in enumerate(W):
    s,e=w['start']+shift,w['end']+shift
    out.append({'word':w['word'],'start':round(s,3),'end':round(e,3)})
    if i in gaps:
        # cut point: middle of the pause after word i
        nxt=W[i+1]['start'] if i+1<len(W) else W[i]['end']
        cut=int((W[i]['end']+nxt)/2*SR)
        segs.append(y[pos:cut]); segs.append(np.zeros(int(gaps[i]*SR),np.float32)); pos=cut; shift+=gaps[i]
segs.append(y[pos:])
z=np.concatenate(segs)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','voice.wav'],input=z.tobytes(),check=True)
json.dump({'words':out,'duration':round(len(z)/SR,3)},open('words.json','w'),indent=0)
print(len(z)/SR)
