import { localFace, type Face } from './space-shanghai-block';
import { tree } from './space-shanghai-planting';
import { box, east, middle, rear, skin, top, west, type Site, type Wing } from './space-shanghai-bund-marina-north-kit';

function parapet({m}: Site, f:Face, span:number, y:number) {
  box(m.silver,0,span,y-.034,y+.201,-.074,.046,f);
  skin(m.clear,f,.038,span-.038,y+.17,y+1.164,-.018);
  box(m.nickel,0,span,y+1.151,y+1.195,-.064,.039,f);
  const n=Math.ceil(span/1.63);
  for(let i=0;i<n;i++) {
    const x=i*span/n;
    box(m.silver,x-.017,x+.017,y+.196,y+1.162,-.047,.008,f,'posts');
  }
}

// A light trellis is set back from the leading edge. The west's smaller
// frame stands on the lower garden. Both leave the central skylight open.
function trellis({m}:Site,w:Wing) {
  const y=top(w), z=w.sash-2.19, h=y+3.17;
  const left=w.left+4.1, right=w.right-4.1;
  for(const v of [z,z-4.32]) {
    box(m.clay,left-.926,right+.926,h-.124,h+.057,v-.106,v+.106);
    for(let i=0;i<=4;i++) {
      const x=left+(right-left)*i/4;
      box(m.pale,x-.074,x+.074,y+.024,h-.12,v-.077,v+.077);
      box(m.silver,x-.142,x+.142,y+.053,y+.233,v-.136,v+.136);
    }
  }
  for(let j=0;j<=16;j++) {
    const x=left-.866+(right-left+1.732)*j/16;
    box(j%4===0?m.clay:m.silver,x-.055,x+.055,h-.011,h+.129,z-4.742,z+.126);
  }
  if(w===east) {
    const x=w.right-2.054, start=-24, end=w.sash+2.06;
    for(const v of [x-1.404,x+1.404]) {
      box(m.clay,v-.094,v+.094,h-.091,h+.064,start,end);
      for(let j=0;j<=6;j++) {
        const z=start+(end-start)*(j+.066)/6.132;
        box(m.pale,v-.071,v+.071,y+.034,h-.082,z-.07,z+.07);
      }
    }
    for(let j=0;j<=16;j++) {
      const v=start+(end-start)*j/16;
      box(m.silver,x-1.486,x+1.486,h+.04,h+.108,v-.044,v+.044);
    }
  }
}

function plantScreen({m,column}:Site,w:Wing) {
  const cx=middle(w), y=top(w), z=w===east?-17.37:-20.43, high=y+3.88;
  const width=w===east?12.9:11.7, d=11.28;
  const a=cx-width/2,b=cx+width/2,p=z-d/2,q=z+d/2;
  box(m.soffit,a+.03,b-.03,y+.014,y+3.227,p+.042,q-.042);
  for (const [f,span] of [
    [localFace(a,q,0),width], [localFace(b,p,Math.PI),width],
    [localFace(a,p,Math.PI/2),d], [localFace(b,q,-Math.PI/2),d],
  ] as const) {
    box(m.charcoal,0,span,y+.064,high-.067,-.066,.014,f);
    const n=Math.ceil(span/.242);
    for(let i=0;i<n;i++){
      const x=span*(i+.5)/n;
      box(m.silver,x-.044,x+.044,y+.086,high-.047,.009,.141,f,'posts');
    }
    for(const h of [y+.102,high-.09])
      box(m.pale,0,span,h-.062,h+.042,-.034,.168,f);
  }
  for(const x of [cx-2.481,cx+2.481]) {
    box(m.pale,x-1.867,x+1.867,y+3.188,y+3.549,z-2.914,z+2.916);
    for (const dz of [-1.321,1.321]) {
      column(m.charcoal,x,z+dz,y+3.53,y+3.584,1.084,16);
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/8;
        const dx=Math.cos(a),dv=Math.sin(a);
        m.silver.strut([x-dx,y+3.602,z+dz-dv],[x+dx,y+3.602,z+dz+dv],.028);
      }
      column(m.silver,x,z+dz,y+3.588,y+3.661,.243,12);
    }
  }
}

export function gardens(site: Site) {
  const {g,m}=site;
  for(const w of [west,east]) {
    const {left:L,right:R,sash}=w;
    const y=top(w), front=w.face+w.rake;
    // The structural roof covers the glass and the head of the return,
    // while the thin coping follows the inclined front plane.
    box(m.soffit,L+.012,R-.012,y-.378,y+.061,rear+.005,sash+.021);
    box(m.pale,L+.002,R-.002,y-.032,y+.073,sash+.018,front+.033);
    const p=front-.332, q=rear+.252;
    parapet(site,localFace(L+.225,p,0),R-L-.45,y+.053);
    parapet(site,localFace(R-.225,q,Math.PI),R-L-.45,y+.053);
    parapet(site,localFace(L+.225,q,Math.PI/2),p-q,y+.053);
    parapet(site,localFace(R-.225,p,-Math.PI/2),p-q,y+.053);
    trellis(site,w);
    plantScreen(site,w);
    // Break the edge planters at service paths beside the central screen.
    for(const x of [L+2.35,R-2.35]) {
      box(m.stone,x-1.34,x+1.34,y+.035,y+.305,rear+2.04,sash-.225);
      box(m.hedge,x-1.26,x+1.26,y+.266,y+.606,rear+2.157,sash-.338);
    }
    const bed=(a:number,b:number,u:number,v:number,h:number)=>{
      box(m.stone,a,b,y+.047,y+.307,u,v);
      box(m.hedge,a+.085,b-.085,y+.279,y+h,u+.097,v-.108);
    };
    const mid=middle(w), fore=w===east?front-1.32:sash-.3;
    for(const [a,b] of [[L+3.72,mid-.98],[mid+.98,R-3.72]]) {
      bed(a,b,fore-1.81,fore,.781);
      bed(a,b,rear+1.93,rear+4.01,.589);
      const n=w===east?2:3;
      for(let i=0;i<n;i++) {
        const x=a+(b-a)*(i+.49)/n;
        const h=1.416+.32*Math.cos(x*3.74);
        tree(g,[x,y+.669,fore-.916],h,1.184,m.bark.material,m.leaves.material);
      }
    }
    bed(L+5.13,L+6.55,rear+6.1,rear+19.3,.513);
    bed(R-6.55,R-5.13,rear+6.1,rear+19.3,.513);
    if(w===east) {
      bed(L+4.31,mid-1.12,sash-1.91,sash+.08,.678);
      bed(mid+1.12,R-4.31,sash-1.91,sash+.08,.694);
    }
  }
}
