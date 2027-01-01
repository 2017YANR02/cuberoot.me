"""Look for two missed turns in short intervals of continuous video.

This is a recovery pass on the measured paths. It never loads a human
solution, time labels, move counts or a solve database. Every proposal
must improve the image evidence and agree across separate passes. All
inferred moves and their time bounds are retained for manual inspection.
"""
from pathlib import Path
import argparse
import json
import numpy as np

def read(p):
    return json.loads(p.read_bytes())

def save(p,obj):
    tmp=p.with_suffix('.part')
    tmp.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
    tmp.replace(p)

def load_geometry(root):
    lines=(root/'shape.txt').read_text().splitlines()
    n,m,r,a=map(int,lines[0].split())
    assert m==6*n*n and r==24 and 4<=n<=7
    rows=[line.split() for line in lines[m+3:]]
    transforms={row[0]:np.argsort(np.array(row[-m:],int)) for row in rows}
    kinds={row[0]:tuple(map(int,row[1:4])) for row in rows[r:]}
    inverse={tuple(t):name for name,t in transforms.items()}
    assert len(kinds)==a
    flip={name:inverse[tuple(np.argsort(transforms[name]))] for name in ['-',*kinds]}
    return n,np.array(lines[1].split(),np.uint8),np.array(lines[2].split(),np.uint8),transforms,kinds,flip

def sequence(rows,meeting,rotation,flip,dwell):
    f,b=rows
    left=[(int(v[0]),v[1],0) for v in f if v[1]!='-' and int(v[0])<=meeting]
    right=[(int(v[0]),flip[v[1]],1) for v in reversed(b) if v[1]!='-' and int(v[0])>=meeting]
    assert len(left)+len(right)>2
    events=[]
    last=int(f[0][0])
    for t,token,d in left+[(meeting,v,2) for v in rotation]+right:
        if t-last>=dwell*2:
            mid=(t+last)//2
            events.append((mid,'-',int(mid>meeting),last+dwell,t-dwell))
        events.append((t,token,d,t,t))
        last=t
    return events

def candidates(initial,goal,ops,kinds,events,fps,error):
    """An action permutes indices. Move every one-turn alternative into
    the coordinates of the last image. A second correction can only be
    paired when transporting the target in reverse gives that same array.
    """
    m=len(goal)
    names=list(kinds)
    motions=np.array([ops[w] for w in names])
    inverted=np.argsort(motions,axis=1)
    state=initial
    before=[]
    for t,w,d,x,y in events:
        before.append(state)
        state=state[ops[w]]
    assert int((state!=goal).sum())==error
    suffix=np.arange(m)
    future={}
    for i in range(len(events)-1,-1,-1):
        t,w,d,x,y=events[i]
        if w=='-' and t>events[0][0] and t<events[-1][0]:
            expect=goal[np.argsort(suffix)]
            # Only add between measured turns. Never replace the final
            # state or attach a finishing sequence after the last turn.
            left=before[i][motions[:,suffix]]
            right=expect[inverted[:,suffix]]
            for a in np.nonzero(np.any(left!=state,axis=1))[0]:
                item=(i,names[a])
                if np.array_equal(left[a],goal):
                    yield [item]
                for j,move in future.get(left[a].tobytes(),()):
                    if events[j][0]-t>fps*2:
                        continue
                    yield [item,(j,move)]
            for a in np.nonzero(np.any(right!=goal,axis=1))[0]:
                future.setdefault(right[a].tobytes(),[]).append((i,names[a]))
        suffix=ops[w][suffix]

def measurements(root,cache,version,tag,n):
    if cache is None:
        # Memory files in the web worker cannot be memory-mapped. A trial
        # only receives votes freshly measured from this invocation.
        source = root/version/(tag+'.votes')
        return np.frombuffer(source.read_bytes(),np.float32).reshape(-1,6*n*n,6)
    return np.memmap(cache/(version+'-'+tag+'.bin'),np.float32,'r').reshape(-1,6*n*n,6)


def vectors(root,cache,n,rows,meeting,program,version):
    """The poses and the image do not change with the candidate colours."""
    crop=read(root/'crop.json')
    observations=[]
    for path,tag in zip(rows,['forward','reverse']):
        source=root/version/tag
        if program is not None:
            import subprocess
            dest=cache/(version+'-'+tag+'.bin')
            if not dest.exists() or min(dest.stat().st_mtime-(source.with_suffix('.path')).stat().st_mtime,
                    dest.stat().st_mtime-(cache/'pixels.bgr').stat().st_mtime)<0:
                tmp=dest.with_suffix('.partial')
                subprocess.run([str(program),str(root),str(cache),str(source),str(tmp),str(crop['frames'])],check=True)
                tmp.replace(dest)
        votes=measurements(root,cache,version,tag,n)
        assert len(votes)==crop['frames']
        end=abs(meeting-int(path[0][0]))+1
        ids=np.array([int(r[0]) for r in path[:end]])
        prior=np.stack([np.frombuffer(r[-1].encode(),dtype=np.uint8)-48 for r in path[:end]])
        assert ids[-1]==meeting
        visible=votes[ids]
        original=np.take_along_axis(visible,prior[:,:,None],axis=2)[:,:,0].sum(axis=1)
        observations.append((visible,prior,original,ids,[r[1] for r in path[:end]]))
    return observations

def evaluate(c,rows,views,events,ops,kinds,flip):
    proposed=[]
    stats=[]
    for d,(votes,prior,baseline,ids,seq) in enumerate(views):
        sign=1 if d==0 else -1
        edits={sign*(events[i][0]-int(ids[0])):w if d==0 else flip[w] for i,w in c if events[i][2]==d}
        if not edits:
            continue
        x=min(edits)
        if x<=0 or x>=len(seq)-1:
            return None
        states=[]
        board=prior[x-1]
        for ix in range(x,len(seq)):
            board=board[ops[edits.get(ix,seq[ix])]]
            states.append(board)
        alt=np.array(states)
        delta=np.take_along_axis(votes[x:],alt[:,:,None],axis=2)[:,:,0].sum(axis=1)-baseline[x:]
        # A confidently contradicted face invalidates the combination.
        stats.append((float(delta.sum()),int((delta>.65).sum()),int((delta<-.65).sum()),float(delta.min())))
        for i,w in c:
            frame,token,side,start,end=events[i]
            if side!=d:continue
            at=sign*(frame-int(ids[0]))
            ax,mask,q=kinds[w]
            # Direction of the physical axis in camera coordinates.
            camera=np.array(rows[d][at][11:20],float).reshape(3,3)
            axis=camera[:,ax]*q
            proposed.append(dict(frame=frame,span=[start,end],side=d,token=w,raw=edits[at],
                                 axis=axis.round(4).tolist(),width=mask.bit_count()))
    if not stats:return None
    gain,wins,losses,high=np.array(stats).sum(axis=0)
    return dict(moves=sorted(proposed,key=lambda m:m['frame']),gain=round(float(gain),4),
                wins=int(wins),losses=int(losses),minChange=round(min(t[-1] for t in stats),3))

def agrees(a,b,fps):
    if a['version']==b['version'] or len(a['moves'])!=len(b['moves']):return False
    for p,q in zip(a['moves'],b['moves']):
        if p['width']!=q['width'] or abs(p['frame']-q['frame'])>fps*.16:return False
        if np.linalg.norm(np.array(p['axis'])-q['axis'])>.65:return False
    return True

def propose(root,geometry,v):
    n,initial,goal,ops,kinds,flip=geometry
    crop=read(root/'crop.json')
    fps=crop['fps']
    j=read(root/v/'joined.json')
    assert j['forwardDir']==j['reverseDir']==v and j['order']==n
    error=j['join']['differences']
    if error<=0 or error>n*n*2:return
    rows=[[r.split() for r in (root/v/(tag+'.path')).read_text().splitlines()] for tag in ('forward','reverse')]
    meet=j['join']['frame']-crop['first']
    rotation=j['join']['rotation'].replace("2'","2").split()
    events=sequence(rows,meet,rotation,flip,max(2,int(round(.03*fps))))
    options=[]
    for changes in candidates(initial,goal,ops,kinds,events,fps,error):
        options.append(changes)
        if len(options)>100:return
    if options:return v,rows,meet,error,events,options


def assess(root,geometry,proposal,cache=None,program=None):
    n,_,_,ops,kinds,flip=geometry
    v,rows,meet,error,events,options=proposal
    votes=vectors(root,cache,n,rows,meet,program,v)
    for changes in options:
        record=evaluate(changes,rows,votes,events,ops,kinds,flip)
        if not record:continue
        record.update(version=v,previous=error,eligible=bool(record['gain']>3 and record['wins']>=3
            and record['losses']*3<record['wins'] and record['minChange']>-1.6))
        yield record


def corroborated(result,fps):
    accepted=[a for a in result if a['eligible'] and any(b['eligible'] and agrees(a,b,fps) for b in result)]
    return sorted(accepted,key=lambda a:-a['gain'])


def rank(root,cache,versions,program):
    geometry=load_geometry(root)
    result=[]
    for v in versions:
        proposal=propose(root,geometry,v)
        if proposal:
            result.extend(assess(root,geometry,proposal,cache,program))
    return result,corroborated(result,read(root/'crop.json')['fps'])


def materialize(root,cache,output,choices):
    """Persist a separate replayable pair. Never edit the path it came from.
    The simulator audits every prefix and suffix again in stitch.mts.
    """
    if not choices:return
    crop=read(root/'crop.json')
    selected=choices[0]
    if any(not agrees(selected,b,crop['fps']) and b['version']!=selected['version'] for b in choices):
        return
    if any(b['version']==selected['version'] and (len(b['moves'])!=len(selected['moves']) or
        any(abs(x['frame']-y['frame'])>crop['fps']*.16
            for x,y in zip(selected['moves'],b['moves']))) for b in choices):
        return
    version=selected['version']
    n,initial,goal,ops,kinds,flip=load_geometry(root)
    origin=root/version
    first=crop['first']
    bounds=origin/'window.json'
    if bounds.exists():save(output/'window.json',read(bounds))
    for side,tag in enumerate(['forward','reverse']):
        edits={row['frame']:row for row in selected['moves'] if row['side']==side}
        rows=[r.split() for r in (origin/(tag+'.path')).read_text().splitlines()]
        (output/(tag+'.anchors')).write_bytes((origin/(tag+'.anchors')).read_bytes())
        state=initial if not side else goal
        written=[]
        changes=[]
        modified=False
        votes=measurements(root,cache,version,tag,n)
        for row in rows:
            frame=int(row[0])
            if frame in edits:
                assert row[1]=='-'
                fix=edits[frame]
                row[1]=fix['raw']
                changes.append(dict(first=first+fix['span'][0],last=first+fix['span'][1],
                    frame=first+frame,move=row[1],source='inferred-gap',previousFit=float(row[2])))
                modified=True
            state=state[ops[row[1]]]
            if modified:
                # Re-measure the visible portion with the new colours.
                if frame in edits:
                    # No measured angle at the invisible crossing. Mark it
                    # explicitly as an inference and never show it as observed.
                    row[2]='0'
                elif not np.array_equal(state,np.frombuffer(row[-1].encode(),np.uint8)-48):
                    v=votes[frame]
                    mass=float(v[:,:4].sum()+v[:,4:].sum()-.13/1.13*(v[:,1].sum()+v[:,4].sum()))
                    row[2]=str(round(float(v[np.arange(len(state)),state].sum())/max(1e-6,mass),6))
                row[-1]=''.join(map(str,state))
            written.append(' '.join(row))
        assert len(edits)==len(changes)
        (output/(tag+'.path')).write_text('\n'.join(written)+'\n')
        save(output/(tag+'-inferred.json'),changes)
    save(output/'inferred.json',dict(source=version,support=[a['version'] for a in choices],
        actions=selected['moves'],gain=selected['gain'],previous=selected['previous']))
    return True


class GapReview:
    """One invocation, one view. Check cheap permutations before reading pixels.
    Keep only observations of candidates that could corroborate another pass.
    The usual stitch and replay must both verify the new paths before use.
    """
    def __init__(self,root):
        self.root=Path(root)
        self.geometry=load_geometry(self.root)
        self.pending=None
        self.eligible=[]
        self.complete=False

    def inspect(self,version):
        self.pending=None
        if self.complete:return False
        self.pending=propose(self.root,self.geometry,version)
        return self.pending is not None

    def needs_confirmation(self):
        return bool(self.eligible) and not self.complete

    def offer(self):
        proposal,self.pending=self.pending,None
        version=proposal[0]
        accepted=[]
        try:
            accepted=[r for r in assess(self.root,self.geometry,proposal) if r['eligible']]
            self.eligible.extend(accepted)
            choices=corroborated(self.eligible,read(self.root/'crop.json')['fps'])
            if not choices:return False
            target=self.root/'gap'
            target.mkdir()
            self.complete=True
            return bool(materialize(self.root,None,target,choices))
        finally:
            if not accepted or self.complete:
                sources={version}
                if self.complete:sources.update(r['version'] for r in self.eligible)
                for source in sources:
                    for direction in ('forward','reverse'):
                        (self.root/source/(direction+'.votes')).unlink(missing_ok=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    for name in ('root','cache','program','output'):parser.add_argument(name,type=Path)
    parser.add_argument('versions',nargs='+')
    args=parser.parse_args()
    results,picks=rank(args.root,args.cache,args.versions,args.program)
    args.output.mkdir(exist_ok=True)
    save(args.output/'alternatives.json',dict(evaluated=results,corroborated=picks))
    materialize(args.root,args.cache,args.output,picks)
    print(len(results),'trials',len(picks),'corroborated')
    for a in sorted(results,key=lambda p:-p['gain'])[:6]:
        print(a['version'],a['gain'],a['wins'],a['losses'],a['eligible'],[(m['frame'],m['token'],m['axis'])for m in a['moves']])

