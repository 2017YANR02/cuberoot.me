import { localFace, length, type Plan, type Point } from './space-shanghai-block';
import { airHandler } from './space-shanghai-roofs';
import { foyer, pair, spring, type Kit } from './space-shanghai-standard-chartered-kit';

// The short southeast volume is the second ring in relation/12882160
// and also way/957643178. The long course is not a second office tower.
const front: Point=[20.47,15.82], tip: Point=[37.74,3.004], rear: Point=[20.47,-15.82];
const plan: Plan=[front,tip,rear];
const coping=18.64;

function wing(k: Kit, a: Point, b: Point, count: number) {
  const { m,panel,sheet }=k, d=length(a,b), f=localFace(...a,Math.atan2(b[1]-a[1],b[0]-a[0]));
  const h=(coping-foyer)/2, lo=foyer+.21, hi=15.765;
  const step=(d-5.21)/count, centre=d/2+(count===4?-.942:.941), w=step*.604;
  const pier=(l:number,r:number)=>{
    panel(m.stone,f,(l+r)/2,foyer+h,-.213,r-l,h*2,.427);
    panel(m.rose,f,(l+r)/2,foyer+.105,.022,r-l-.014,.221,.065);
  };
  let last=0;
  for(let i=0;i<count;i++) {
    const x=centre+(i-(count-1)*.5)*step;
    pier(last,x-w/2);
    last=x+w/2;
    sheet(m.pane,f,x,lo,-.15,w,hi,340+i*2,1,2,3);
    for (const s of [-1,0,1]) {
      panel(m.mullion,f,x+s*w/2,(hi+lo)/2,-.098,.078,hi-lo,.179);
      if (s) panel(m.stone,f,x+s*(w/2+.191),(hi+lo)/2,.055,.17,hi-lo,.218);
    }
    for(let j=0;j<3;j++) {
      const h=lo+(hi-lo)*j/3;
      panel(m.sill,f,x,h+.326,-.105,w-.087,.611,.103);
      panel(m.mullion,f,x,h+.673,-.066,w-.032,.091,.131);
    }
  }
  pier(last,d);
  panel(m.stone,f,d/2,(hi+coping)/2,-.251,d-.067,coping-hi,.488);
  panel(m.stone,f,d/2,lo-.104,-.244,d-.034,.218,.441);
  panel(m.rose,f,d/2,coping-.162,-.197,d+.074,.061,.515);
  panel(m.alloy,f,d/2,coping+.026,-.196,d+.113,.091,.512);
  if (count===4) {
    for (const s of pair) panel(m.vent,f,centre+s*5.113,16.996,.033,1.067,.907,.17);
    panel(m.stone,f,centre,17.042,.018,7.662,.966,.157);
  }
}

export function bankAnnex(k: Kit) {
  const {m,box,slab}=k;
  wing(k,front,tip,4);
  wing(k,tip,rear,5);
  const internal:Plan=plan.map(([x,z])=>[x-.604,z*.962]);
  slab(m.sill,internal,coping-1.234,coping-.834);
  slab(m.ink,internal,13.147,spring-.31);
  box(m.stone,20.483,(spring+foyer)/2,0,.419,spring-foyer,31.668);
  box(m.stone,20.652,(coping+spring)/2,0,.368,coping-spring,31.665);
  for(const s of pair) box(m.stone,20.431,(foyer+spring)/2,s*15.911,.614,spring-foyer,.411);
  airHandler(k.g,localFace(25.134,.31,-1.55),0,coping-.838,0,6.711,.924,3.56,m.alloy.material,m.vent.material);
  box(m.sill,28.812,coping-.591,.521,.704,.53,6.714);
  for(const z of [-2.695,3.604]) box(m.sill,26.912,coping-.584,z,3.423,.498,.668);
  // Narrow inspection lights along the two mitred roof edges.
  for (const p of [front,rear]) {
    const q=(t:number):[number,number,number]=>[p[0]+(tip[0]-p[0])*t-.671,coping-.431,p[1]+(tip[1]-p[1])*t];
    m.alloy.strut(q(.117),q(.91),.089);
    for(let i=1;i<6;i++) {
      const [x,y,z]=q(i*.163);
      box(m.mullion,x,y-.205,z,.177,.424,.152);
    }
  }
}
