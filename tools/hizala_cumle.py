# robust per-sentence alignment: sentence breaks = the N-1 longest pauses
import sys,json,re,subprocess,numpy as np
from pocketsphinx import Decoder
wav,script,out=sys.argv[1:4];SR=16000
y=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',wav,'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True,check=True).stdout,np.int16)
NUM={'2':'two','4':'four'}
def say(w):
    w=w.lower().strip('"\'.,:;!?…').replace('’',"'").replace('…','');return NUM.get(w,w).split()
def align(lo,hi,ws):
    d=Decoder(samprate=SR,bestpath=False,loglevel='FATAL');d.set_align_text(' '.join(t for w in ws for t in say(w)))
    d.start_utt();d.process_raw(y[int(lo*SR):int(hi*SR)].tobytes(),full_utt=True);d.end_utt()
    sg=d.seg()
    return [] if sg is None else [((s.start_frame)/100+lo,(s.end_frame+1)/100+lo) for s in sg if s.word not in('<s>','</s>','<sil>','[NOISE]')]
ws=open(script).read().split()
hop=SR//100;fr=np.sqrt(np.mean((y[:len(y)//hop*hop].astype(np.float32)/32768).reshape(-1,hop)**2,1)+1e-12)
db=20*np.log10(fr);loud=db>np.percentile(db,95)-35
isl=[];i=0
while i<len(loud):
    if loud[i]:
        j=i
        while j<len(loud) and loud[j]:j+=1
        if j-i>=3:isl.append((i/100,j/100))
        i=j
    else:i+=1
sents=[];cur=[]
for k,w in enumerate(ws):
    cur.append(k)
    if re.search(r'[.?!:"…]$',w):sents.append(cur);cur=[]
if cur:sents.append(cur)
H=json.load(open(sys.argv[4]))['words']
hd=[H[s[-1]]['end']-H[s[0]]['start'] for s in sents]
f=(isl[-1][1]-isl[0][0])/(H[-1]['end']-H[0]['start'])
hd=[d*f for d in hd]
cand=[k for k in range(len(isl)-1) if isl[k+1][0]-isl[k][1]>=.12]
# DP: sentence j ends at island end cand index
import functools
starts=[isl[0][0]]+[isl[k+1][0] for k in cand]; ends=[isl[k][1] for k in cand]+[isl[-1][1]]
NE=len(ends)
@functools.lru_cache(None)
def best(j,si):   # sentence j starts at starts[si]; returns (cost, list of end idx)
    if j==len(sents)-1: return ((ends[-1]-starts[si]-hd[j])**2,(NE-1,))
    r=(1e9,())
    for e in range(si,NE-1):
        c=(ends[e]-starts[si]-hd[j])**2
        if c>r[0]:
            if ends[e]-starts[si]>hd[j]:break
            continue
        sub=best(j+1,e+1)
        if c+sub[0]<r[0]:r=(c+sub[0],(e,)+sub[1])
    return r
cost,path=best(0,0)
br=[cand[e] for e in path[:-1]];segs=[];a=isl[0][0]
for k in br:segs.append((a,isl[k][1]));a=isl[k+1][0]
segs.append((a,isl[-1][1]))
res=[None]*len(ws)
for s,(a,b) in zip(sents,segs):
    sg=align(max(0,a-.12),b+.12,[ws[k] for k in s])
    ok=len(sg)==len(s)
    print('ok ' if ok else 'BAD',round(a,2),round(b,2),' '.join(ws[k] for k in s)[:60])
    for q,k in enumerate(s):res[k]=sg[q] if ok else (a+(b-a)*q/len(s),a+(b-a)*(q+1)/len(s))
W={'words':[{'word':w,'start':round(st,3),'end':round(en,3)} for w,(st,en) in zip(ws,res)],'duration':len(y)/SR}
json.dump(W,open(out,'w'),indent=0);print(len(ws),'words',round(len(y)/SR,2),'s',round(len(ws)/(len(y)/SR),2),'w/s')
