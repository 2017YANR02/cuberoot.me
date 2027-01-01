"""Replay a pixel reader dump without a reference reconstruction.
Only an independently checked, full, known-scramble attempt can earn a pass.
"""
import argparse
from pathlib import Path
from collections import Counter
import json
import cv2 as cv
import numpy as np
from grid_preview import frame_image,layout

def read(p):
    return json.loads(p.read_text())
def store(p, x):
    temp=p.with_suffix(p.suffix+'.temp')
    temp.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
    temp.replace(p)
def geometry(p):
    lines=p.read_text().splitlines()
    n,k,r,a=map(int,lines[0].split())
    if k!=6*n*n or r!=24:
        raise ValueError("Invalid geometry")
    start=''.join(lines[1].split())
    finish=''.join(lines[2].split())
    def perm(xs):
        out=[0]*k
        for j,d in enumerate(map(int,xs)):
            out[d]=j
        if sorted(out)!=list(range(k)):
            raise ValueError("Invalid permutation")
        return out
    turns={}
    for line in lines[3+k+r:]:
        label,axis,mask,q,*to=line.split()
        turns[label]=(int(axis),int(mask),int(q),perm(to))
    endstates={''.join(finish[i] for i in perm(line.split()[10:])) for line in lines[3+k:3+k+r]}
    assert len(endstates)==24 and len(turns)==a
    return start,finish,turns,endstates

def nearby(lines, fps):
    # Identify sustained disagreement, retaining the individual frame range.
    # A single blurry frame while turning is not evidence that a move is wrong.
    span=max(4,round(.23*fps))
    ratios=np.array([float(row[2]) if float(row[3])>2 else 0 for row in lines])
    if len(lines)<span*2:return None
    weak=np.convolve(ratios, np.ones(span)/span, mode='valid')
    bad=np.flatnonzero((weak[:-span]<.74)&(weak[span:]<.76))
    if not len(bad):return None
    a=int(bad[0])
    return (a,min(len(lines)-1,a+2*span-1))

def audit(root,folder,cache,name,geom,boxes,crop,images):
    steps=[]
    first=boxes['first']
    times=boxes['time']
    fps=crop['fps']
    rev=name=='reverse'
    lines=[x.split() for x in (folder/(name+'.path')).read_text().splitlines()]
    i=int(lines[0][0])
    start,finish,ops,ends=geom
    b=finish if rev else start
    turns=0
    for j,row in enumerate(lines):
        frame=int(row[0])
        if frame!=i+j*(-1 if rev else 1) or not(0<=frame<crop['frames']):
            raise ValueError('Frame gap')
        if row[1]!='-':
            k=row[1]
            a,m,q,dest=ops[k]
            b=''.join(b[p] for p in dest)
            turns+=1
            steps.append(dict(frame=frame+first,seconds=times[frame],candidate=k,fit=round(float(row[2]),4)))
        if b!=row[-1]:
            raise ValueError('Replay differs at frame '+str(frame))
    final=int(lines[-1][0])
    bounds=folder/'window.json'
    begin,end=0,crop['frames']-1
    if bounds.exists():
        w=read(bounds)
        assert w==read(root/'window.json') and w['frames']==crop['frames']
        if (w['first'],w['last'])!=(begin,end):
            begin,end=w['first'],w['last']
            assert 0<=begin<=i<=end<crop['frames']
            assert w['expected']>0 and end-begin>=w['expected']+int(2.35*fps)
    if final!=(begin if rev else end):
        raise ValueError("Partial clip")
    mismatch=min(sum(x!=y for x,y in zip(b,goal)) for goal in ({start} if rev else ends))
    risk=nearby(lines,fps)
    issue=None
    if risk:
        a,z=risk
        x,y=sorted((int(lines[a][0]),int(lines[z][0])))
        guesses=[s for s in steps if x+first<=s['frame']<=y+first]
        issue=dict(start=x+first,end=y+first,seconds=[times[x],times[y]],candidates=guesses)
        compact=folder/'forward.steps.json'
        if not rev and compact.is_file():
            measures=read(compact)
            assert all(first<=m['firstFrame']<=m['lastFrame']<=final+first for m in measures)
            issue['stepCandidates']=[dict(number=j,**m) for j,m in enumerate(measures,1)
                                     if m['lastFrame']>=first+x and m['firstFrame']<=first+y]
            issue['stepsBefore']=sum(m['lastFrame']<first+x for m in measures)
        positions=np.linspace(max(a-round(.16*fps),0),min(z+4,len(lines)-1),8,dtype=int)
        anchors={t[0]:float(t[4]) for t in [s.split() for s in (folder/(name+'.anchors')).read_text().splitlines()]}
        ratio=anchors[str(i)]
        data=layout(root)
        drawings=[cv.resize(frame_image(images[int(lines[t][0])],data,lines[t],ratio,True,2,first),(243,243),interpolation=cv.INTER_AREA) for t in positions]
        cv.imwrite(str(folder/(name+'-drift.jpg')),np.vstack([np.hstack(drawings[:4]),np.hstack(drawings[4:])]))
    return dict(start=i+first,end=final+first,frames=len(lines),firstDisagreement=issue,
                finalStickerDifferences=mismatch,observedQuarterTurns=turns,candidates=steps)
def run(root,cache,version,official,publish):
    data=read(root/'input.json')
    if not data.get('scramble') or data['scramble'].split()!=official.split():
        raise ValueError('Official scramble missing or changed')
    boxes=read(root/'boxes.json')
    crop=read(root/'crop.json')
    folder=root/version
    geom=geometry(root/'shape.txt')
    images=np.memmap(cache/'pixels.bgr',np.uint8,'r').reshape(-1,320,320,3)
    assert len(images)==len(boxes['time'])==crop['frames']
    rows={d:audit(root,folder,cache,d,geom,boxes,crop,images) for d in ['forward','reverse']}
    f=rows['forward'];risk=f['firstDisagreement']
    note=''
    if risk:
        note=f"第 {risk['start']}–{risk['end']} 帧（{risk['seconds'][0]:.2f}–{risk['seconds'][1]:.2f} 秒）开始连续对不上。"
        if 'stepCandidates' in risk:
            group=risk['stepCandidates']
            if group:
                n,m=group[0]['number'],group[-1]['number']
                where=str(n) if n==m else f'{n}–{m}'
                note+=f"请先看候选第 {where} 步（"+' '.join(s['token'] for s in group)+"）。"
            elif risk['stepsBefore']:
                note+=f"候选第 {risk['stepsBefore']} 步之后，这段没读到动作。"
            else:
                note+="起手还没读到第一步。"
            note+="首个错步待核。"
        elif risk['candidates']:
            note+='这段识别为 '+' '.join(s['candidate'] for s in risk['candidates'])+'，具体错步待核。'
    if not f['finalStickerDifferences']:
        note+='正向回放的六面颜色一致，还要核对原片和完整动作。'
    else:note+=f"从官方打乱回放到最后，仍有 {f['finalStickerDifferences']} 格不符。"
    # Reverse fits are diagnostic evidence only. They cannot grant a pass.
    solved=bool(f['finalStickerDifferences']==0 and f['observedQuarterTurns'] and
                f['observedQuarterTurns']<f['frames'] and not risk)
    ev=dict(kind='independent-pixels',verifiedScramble=True,fullClip=True,frames=crop['frames'],
            scramble=official,version=version,note=note,solved=solved,source='pixels',mode='given',
            exactMistake=None,**rows)
    store(folder/'verification.json',ev)
    if publish:
        path=root/'verification.json'
        if path.exists() and read(path)['solved'] and not solved:
            raise ValueError('Previously solved attempt regressed')
        store(path,ev)
    print(root.name,version,note)
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('root',type=Path)
    parser.add_argument('cache',type=Path)
    parser.add_argument('version')
    parser.add_argument('official')
    parser.add_argument('--publish-local',action='store_true')
    a=parser.parse_args()
    run(a.root,a.cache,a.version,a.official,a.publish_local)

