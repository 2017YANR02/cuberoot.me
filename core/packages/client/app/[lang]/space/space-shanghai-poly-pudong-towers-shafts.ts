import { between, length, type Plan, type Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { deck, east, eastTop, link, linkTop, paired, pt, west, westTop, type PolyKit } from './space-shanghai-poly-pudong-towers-kit';

// The long edges of both towers change ridge position at a bronze belt.
// Seen from the park the two resulting facets meet on a knife edge, with
// a triangular soffit on one side and a ledge on the other.
export function polyShafts({m,edge,box,slab,cylinder}:PolyKit) {
  const [nw,sw,south,throat,bend,north]=west;
  const [ne,elbow,kink,turn,heel,se,back,point,far]=east;
  function panelRun(a:Point,b:Point,start:number,end:number,cols:number,salt:number) {
    const {pane,post,band,span}=edge(a,b);
    const low=paired(start), high=paired(end), step=span/cols;
    pane(m.sky,0,span,low,high,0,salt,2*start,cols,2*(end-start));
    for(let i=0;i<cols;i++) {
      const u=i*step;
      post(m.bronze,u,.227,low,high,-.075,.096);
      // Shadow joint between the two champagne aluminium pressings.
      pane(m.graphite,u-.017,u+.017,low,high,.1);
    }
    for(let i=start;i<end;i++) {
      const y=paired(i), top=paired(i+1), mid=(y+top)/2;
      band(m.bronze,y,y+.56,-.09,.12);
      pane(m.graphite,0,span,y+.025,y+.064,.124);
      // Intermediate slab joint is much finer than the paired-storey transom.
      pane(m.graphite,0,span,mid-.057,mid+.057,.112);
      if(i===end-1) band(m.graphite,top-.075,top,-.065,.115);
      if(i===14 || i===5 || i===12) {
        const lo=i===14?mid+.04:y+.61, hi=lo+(i===14?1.95:1.4);
        for(let j=0;j<cols;j++) {
          if(i===5 && (salt!==39 && salt!==105 || j<1 || j>6)) continue;
          if(i===12 && (salt!==39 || j%3!==1)) continue;
          const u=j*step;
          if(i===12) {
            pane(m.deep,u+.13,u+.25,lo,hi+.9,.021);
            continue;
          }
          const r=u+step-.125;
          pane(m.grille,u+.125,r,lo,hi,.034);
          for(let k=1;k<4;k++) pane(m.graphite,u+.125,r,lo+k*(hi-lo)/4-.03,lo+k*(hi-lo)/4+.03,.047);
        }
      }
    }
  }

  function cap(mat:Members,a:Point,b:Point,c:Point,y:number,up:boolean) {
    const facesUp=(b[1]-a[1])*(c[0]-a[0])>(b[0]-a[0])*(c[1]-a[1]);
    const [p,q]=facesUp===up?[b,c]:[c,b];
    mat.triangle(pt(a,y),pt(p,y),pt(q,y),...a,...p,...q);
  }
  function folds(a:Point,b:Point,offset:number,breaks:number[],ridges:number[],seed:number) {
    const run=length(a,b);
    const ridge=(t:number):Point=>{
      const p=between(a,b,t);
      return [p[0]+offset*(b[1]-a[1])/run,p[1]-offset*(b[0]-a[0])/run];
    };
    let last=0;
    for(let j=0;j<ridges.length;j++) {
      const i=breaks[j], end=breaks[j+1], now=ridges[j], p=ridge(now);
      const n=Math.round(now*22);
      panelRun(a,p,i,end,n,seed);
      panelRun(p,b,i,end,22-n,seed+n);
      if(j) {
        const low=Math.min(last,now),high=Math.max(last,now);
        const crossing=between(a,ridge(high),1/(1-low+high));
        for(const t of [last,now]) {
          const up=t===last;
          cap(up?m.graphite:m.deep,t===low?a:b,ridge(t),crossing,paired(i),up);
        }
      }
      last=now;
    }
    return [ridge(ridges[0]),ridge(last)];
  }
  const [westFoot,westApex]=folds(sw,nw,3.15,[0,2,5,7,11,15],[.74,.27,.74,.27,.74],39);
  const run=length(far,back);
  const fraction=((point[0]-far[0])*(back[0]-far[0])+(point[1]-far[1])*(back[1]-far[1]))/(run*run);
  const projection=between(far,back,fraction);
  const [eastFoot,eastApex]=folds(far,back,length(point,projection),[0,3,5,7,10],[fraction,.30,fraction,.71],105);
  slab(m.graphite,[nw,north,bend,throat,elbow,ne,far,eastFoot,back,se,heel,south,sw,westFoot],deck-.32,deck);
  panelRun(nw,north,0,15,6,0);
  panelRun(north,bend,0,15,10,6);
  panelRun(bend,throat,0,15,1,16);
  panelRun(throat,south,9,15,11,17);
  panelRun(south,sw,0,15,6,28);
  panelRun(ne,far,0,10,6,82);
  panelRun(back,se,0,10,6,128);
  panelRun(se,heel,0,10,9,134);
  panelRun(heel,turn,9,10,2,143);
  panelRun(turn,kink,9,10,3,145);
  panelRun(kink,elbow,9,10,5,148);
  panelRun(elbow,ne,0,10,2,153);

  // The link only needs two exposed ends. Its folded party walls are the
  // original OSM seams. Leave the river-facing double-height room transparent.
  for(const [a,b,northFace] of [[link[5],link[4],true],[link[1],link[0],false]] as const) {
    const {span,pane,post,band}=edge(a,b), count=northFace?5:6;
    for(let i=0;i<9;i++) {
      const y=paired(i), high=paired(i+1);
      const open=northFace && i===7;
      pane(open?m.clear:m.smoke,0,span,y,high,0,163,2*i,count,2);
      band(m.graphite,y,y+.34,-.18,.085);
      band(m.graphite,high-.18,high,-.15,.076);
      for(const h of [1.52,4.3,6.9]) band(m.graphite,y+h-.027,y+h+.027,-.083,.07);
      if(open) {
        for(let j=0;j<=count;j++) post(m.graphite,j*span/count,.108,y+.34,high-.18,-.158,.09);
      } else {
        const top=high-.51;
        pane(m.grille,.14,span-.14,top-.38,top,.055);
        for(let j=1;j<count;j++) post(m.deep,j*span/count,.061,y+.34,high-.18,-.08,.076);
      }
    }
  }
  function parapet(ring:Plan,y:number) {
    slab(m.graphite,ring,y-1.19,y-.912);
    for(let i=0;i<ring.length;i++) {
      const a=ring[i],b=ring[(i+1)%ring.length];
      const {band,pane,span}=edge(a,b);
      pane(m.grille,span,0,y-.925,y-.378,-.127);
      band(m.bronze,y-.46,y,-.165,.136);
      band(m.steel,y-.079,y,-.192,.159);
    }
  }
  parapet([nw,north,bend,throat,south,sw,westApex],westTop);
  parapet([ne,far,eastApex,back,se,heel,turn,kink,elbow],eastTop);
  parapet(link,linkTop);

  // Recess the mechanical trays below the parapet silhouette. The main
  // service volume is already within the glazed upper band.
  for(const [x,z,parapet] of [[5.7,25.6,westTop],[32.7,40.7,eastTop]]) {
    const y=parapet-.888;
    box(m.grille,x,y+.24,z,6.2,.56,13.3);
    box(m.graphite,x,y+.55,z,6.29,.076,13.4);
    for(const u of [-1.48,1.48]) for(const v of [-4.45,0,4.45]) {
      cylinder(m.steel,x+u,y+.66,z+v,1.1,.21,1.13,16);
      cylinder(m.deep,x+u,y+.77,z+v,1.015,.036,1.015,16);
      for(let i=-3;i<=3;i++) {
        box(m.steel,x+u+i*.26,y+.803,z+v,.032,.036,2*Math.sqrt(1.02-(i*.26)**2));
      }
    }
  }
}
