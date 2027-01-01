"""Draw the locally inferred grid at its original frame number."""
from pathlib import Path
import argparse
import json
import cv2 as cv
import numpy as np

def layout(root):
    rows=(root/"shape.txt").read_text().splitlines()
    n, count, turns, _=map(int,rows[0].split())
    slots=np.array([[float(x) for x in s.split()] for s in rows[3:3+count]])
    actions=[]
    for row in rows[3+count+turns:]:
        _,axis,mask,*_=row.split()
        key=(int(axis),int(mask))
        if key not in actions:actions.append(key)
    return n,slots,actions

def frame_image(im,layout_data,line,ratio,check,zoom,offset=0):
    n,slots,actions=layout_data
    frame,word,fit,mass,score,cut,angle,x,y,s,f,*data,state=line
    angle,x,y,s,f=map(float,[angle,x,y,s,f])
    m=np.array(list(map(float,data))).reshape(3,3)
    out=cv.resize(im,(320*zoom,320*zoom))
    color=[(255,255,255),(36,36,240),(30,210,35),(0,238,250),(0,129,255),(245,85,5)]
    pitch=3/(n+2*(ratio-1))
    boundary=np.linspace(-1.5,1.5,n+1)
    boundary[1:-1]=(np.arange(1,n)-n/2)*pitch
    axis,mask=actions[int(cut)] if int(cut)>=0 else (0,0)
    a,b=(axis+1)%3,(axis+2)%3
    roll=np.eye(3)
    roll[a,a]=roll[b,b]=np.cos(angle)
    roll[a,b]=np.sin(angle);roll[b,a]=-np.sin(angle)
    cells=[]
    for j,row in enumerate(slots):
        normal=row[3:]
        k=np.argmax(np.abs(normal))
        u,v=(k+1)%3,(k+2)%3
        layer=np.clip(np.floor((row[:3]/3+.5)*n).astype(int),0,n-1)
        basis=m@roll if (1<<int(layer[axis]))&mask else m
        turn=basis@normal
        if turn[2]-1.5*f<=.035:continue
        corners=[]
        for r,t in ((0,0),(0,1),(1,1),(1,0)):
            q=normal*1.5
            q[u]=boundary[layer[u]+r];q[v]=boundary[layer[v]+t]
            corners.append(basis@q)
        pos=np.asarray(corners)
        uv=pos[:,:2]*np.array([[s,-s]])/(1-f*pos[:,2,None])+np.array([x,y])
        cells.append((pos[:,2].mean(),np.round(uv*zoom).astype(np.int32),j))
    for _,pts,j in sorted(cells,key=lambda z:z[0]):
        cv.polylines(out,[pts],True,(23,32,40),1,cv.LINE_AA)
        if check:
            center=tuple(np.round(pts.mean(0)).astype(int))
            radius=max(2,int(zoom*s/n*.47))
            cv.circle(out,center,radius+1,(0,0,0),-1,cv.LINE_AA)
            cv.circle(out,center,radius,color[int(state[j])],-1,cv.LINE_AA)
    cv.rectangle(out,(0,0),(100*zoom,24*zoom),(27,29,32),-1)
    cv.putText(out,f"{int(frame)+offset}  {word if word!='-' else ''}",(6*zoom,17*zoom),0,.51*zoom,(250,250,250),zoom,cv.LINE_AA)
    return out

if __name__=='__main__':
    p=argparse.ArgumentParser()
    for name in ('root','cache','track','output'):p.add_argument(name,type=Path)
    p.add_argument('frames')
    p.add_argument('--columns',type=int,default=3)
    p.add_argument('--size',type=int,default=288)
    p.add_argument('--dots',action='store_true')
    p.add_argument('--pitch',type=float)
    a=p.parse_args()
    frames=np.memmap(a.cache/'pixels.bgr',np.uint8,'r').reshape(-1,320,320,3)
    path=[line.split() for line in a.track.read_text().splitlines()]
    anchors={row[0]:row for row in [line.split() for line in a.track.with_suffix('.anchors').read_text().splitlines()]}
    ratio=a.pitch or float(anchors[path[0][0]][4])
    layout_data=layout(a.root)
    offset=json.loads((a.root/'boxes.json').read_text())['first']
    lines={int(row[0]):row for row in path}
    images=[]
    for part in a.frames.split(','):
        ids=range(*map(int,part.split(':'))) if ':' in part else [int(part)]
        for i in ids:
            row=lines[i]
            frame=frame_image(frames[i],layout_data,row,ratio,a.dots,2,offset)
            images.append(cv.resize(frame,(a.size,a.size),interpolation=cv.INTER_AREA))
    while len(images)%a.columns:images.append(np.zeros_like(images[0]))
    out=np.vstack([np.hstack(images[k:k+a.columns]) for k in range(0,len(images),a.columns)])
    cv.imwrite(str(a.output),out,[cv.IMWRITE_JPEG_QUALITY,94])

