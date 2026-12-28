import { between, front, length, localFace, panel, type Face, type Plan, type Point } from './space-shanghai-block';
import { angle, at, boarding, pairs, quay, type West } from './space-shanghai-bund-pier-west-kit';
import { hoist } from './space-shanghai-bund-pier-west-hoist';
import type { Vec3 } from './space-state';

const half=1.258, radius=2.012, opening=Math.asin(half/radius);
const jamb=radius*Math.cos(opening), roof=boarding+2.91, tau=2*Math.PI;

// Cut two chords out of each swivel. The floor, sealed corrugations,
// portal joints and the straight tunnels end on exactly the same chords.
function turntable(k: West, p: Point, first: number, second: number) {
  const {m,slab,lines,strut,disk} = k;
  const end=first+(second-first+tau)%tau;
  const points: Plan=[];
  const rim = (a: number,r=radius): Point => [p[0]+r*Math.cos(a),p[1]+r*Math.sin(a)];
  for (const [from,to] of [[first+opening,end-opening],[end+opening,first+tau-opening]]) {
    const count = 2*Math.ceil((to-from)*radius/.129);
    const arc: Plan=[];
    for (let i=0;i<=count;i++) {
      const u=from+(to-from)*i/count;
      const pt=rim(u,radius+(i%2 ? .044 : 0));
      arc.push(pt);
      if (i%2===0) points.push(rim(u));
      if (i>0) {
        const prev=arc[i-1];
        lines(m.boot).quad(at(prev,boarding-.031),at(prev,roof+.052),at(pt,roof+.052),at(pt,boarding-.031));
      }
    }
    for (let i=0;i<count;i+=2) {
      const a=arc[i], b=arc[i+2];
      for (const y of [boarding,roof]) strut(at(a,y),at(b,y),.163,m.truss,.191);
      for (let j=1;j<5;j++) {
        const y=boarding+.584*j, over=1.027;
        strut(at(between(p,a,over),y),at(between(p,b,over),y),.027,m.truss,.022);
      }
      const c=between(p,a,.919), d=between(p,b,.919);
      strut(at(c,boarding+1.043),at(d,boarding+1.043),.059,m.nickel);
      if (i%8===0) strut(at(c,boarding+1.043),at(a,boarding+.992),.038,m.truss);
    }
  }
  slab(points,boarding+.009,.247,m.machinery);
  slab(points,roof+.145,.211,m.pale);
  disk(at(p,boarding-.325),1.41,.197,m.truss,24);
  disk(at(p,boarding-.455),1.286,.146,m.machinery,24);
  disk(at(p,roof+.155),1.181,.07,m.satin,24);
  disk(at(p,roof-.094),.549,.073,m.led,24);
}

function frameTube(k: West, f: Face, start: number, end: number, extended: boolean) {
  const {m,g,strut,lines} = k;
  const span=end-start, mid=(start+end)/2;
  const ceiling=roof-.135, deck=boarding+.014;
  panel(g,f,[span+.038,.22,half*2],[mid,deck-.11,0],m.truss);
  panel(g,f,[span-.018,.032,2.004],[mid,deck-.004,0],m.panels);
  panel(g,f,[span,.189,half*2+.078],[mid,roof-.027,0],m.pale);
  panel(g,f,[span-.107,.041,2.058],[mid,ceiling,0],m.ceiling);

  for (const side of pairs) {
    const v=side*(half-.027);
    const tube = (a: number,b: number,h: number,d: number,z: number,y: number,mat: typeof m.satin) =>
      panel(g,f,[b-a,h,d],[(a+b)*.5,y,z*side],mat);
    tube(start,end,.192,.145,1.188,boarding-.236,m.machinery);
    tube(start,end,.158,.171,1.207,roof+.058,m.satin);
    tube(start,end,.058,.039,1.264,boarding-.219,m.lamp);
    tube(start,end,.076,.052,1.034,boarding+.226,m.truss);
    tube(start,end,.035,.043,.917,ceiling-.053,m.led);
    tube(start,end,.016,.047,.925,deck+.017,m.amber);
    const pieces = extended ? 3 : 1;
    const bays = extended ? 4 : 6;
    for (let j=0;j<pieces;j++) {
      const left=start+j*span/pieces,right=start+(j+1)*span/pieces;
      const offset=extended ? j*.065 : 0;
      const face=v+offset*side;
      const inner = (u:number,y:number): Vec3 => f(u,y,face-.107*side);
      for (const y of [boarding+.113,roof-.18]) {
        tube(left,right,.191,.143,half+offset,y,m.satin);
        tube(left,right,.032,.15,half+offset,y+.065,m.machinery);
      }
      for (let i=0;i<bays;i++) {
        const u=left+i*(right-left)/bays, w=left+(i+1)*(right-left)/bays;
        lines(m.skin).quad(f(u,boarding+.116,face),f(u,roof-.126,face),
          f(w,roof-.126,face),f(w,boarding+.116,face),0,0,w-u,2.644);
        if (i) {
          strut(f(u,boarding+.122,face),f(u,roof-.134,face),.069,m.truss);
          strut(f(u,boarding+.122,face+.043*side),f(u,roof-.134,face+.043*side),.027,m.seam);
        }
        const hi=roof-.218, lo=boarding+.184;
        strut(inner(u,i%2?hi:lo),inner(w,i%2?lo:hi),.113,m.truss,.137);
        if (extended && j===1) strut(inner(u,i%2?lo:hi),inner(w,i%2?hi:lo),.075,m.nickel,.093);
        strut(f(u+.123,boarding+.99,side*.975),inner(u+.123,boarding+.9),.051,m.nickel);
      }
      tube(left-.042,left+.108,.051,.245,half+offset,boarding+.039,m.machinery);
      tube(left-.036,left+.128,2.992,.258,half+offset,boarding+1.404,m.enamel);
      if (j>0) {
        tube(left+.143,left+.197,2.981,.268,half+offset,boarding+1.408,m.seam);
        tube(left-.215,left-.116,3.052,.189,half+offset,boarding+1.418,m.truss);
      }
    }
    tube(end-.12,end+.045,2.967,.245,half,boarding+1.396,m.enamel);
    strut(f(start,boarding+1.011,side*.979),f(end,boarding+1.011,side*.979),.062,m.nickel,.062,8);
  }
  // Raised stops, sealing battens and a continuous sliding channel
  // under the two widths of telescopic sleeve.
  if (extended) for (const t of [1/3,2/3]) {
    panel(g,f,[.128,.044,half*2],[start+t*span+.016,roof+.091,0],m.machinery);
  }
  const count=extended?15:8;
  for (let i=0;i<count;i++) {
    const u=start+(i+.48)*span/count;
    panel(g,f,[.044,.041,2.412],[u,roof+.088,0],m.satin);
    panel(g,f,[.087,.067,1.844],[u,ceiling-.05,0],m.satin);
    if (i%2===0) panel(g,f,[.121,.081,1.671],[u,boarding-.242,0],m.machinery);
  }
}

function boot(k: West, frame: Face) {
  const {g,m,lines,strut,lightbox} = k;
  const face = (u: number, y: number, out=0) => frame(jamb+out,y,-u);
  const base=boarding+.034, stop=1.13;
  panel(g,face,[2.682,.222,stop+.059],[0,base-.111,stop*.5],m.machinery);
  // With no ship alongside, the safety doors close the floor edge.
  for (const sign of pairs) {
    const side=1.168*sign;
    panel(g,face,[.161,2.96,.189],[side,base+1.395,.159],m.enamel);
    panel(g,face,[1.109,2.444,.081],[sign*.549,base+1.198,.133],m.panels);
    panel(g,face,[.933,1.176,.138],[sign*.553,base+1.53,.144],m.machinery);
    for (let i=0;i<7;i++) {
      const u=side*.493;
      panel(g,face,[.894,.026,.155],[u,base+1.064+i*.156,.142],m.satin);
    }
    strut(face(sign*.073,base+.97,.06),face(sign*.073,base+1.514,.06),.048,m.nickel);
    panel(g,face,[.984,.081,.094],[sign*.536,base+.697,.135],m.amber);
  }
  panel(g,face,[2.478,.427,.157],[0,base+2.627,.138],m.navy);
  lightbox(face,m.led,[0,base+2.625,.219],'1',.202,.301);
  const rim = (i: number): Vec3[] => {
    const t=i/14, fold=i%2*.085;
    const w=half+.134*t+fold, h=roof+.063+.15*t+fold;
    return [face(-w,base+.018,t*stop),face(-w,h,t*stop),face(w,h,t*stop),face(w,base+.018,t*stop)];
  };
  for (let j=0;j<14;j++) {
    const p=rim(j),q=rim(j+1);
    for (let i=0;i<3;i++) lines(m.boot).quad(p[i],p[i+1],q[i+1],q[i]);
  }
  lines(m.rubber).chain(rim(14),.149);
  strut(face(-1.369,base,stop),face(1.369,base,stop),.126,m.rubber,.214);
  // Tie rods and the slack mesh return to the inside of the sill.
  for (const s of pairs) {
    strut(face(s*1.363,base+.36,.037),face(s*1.417,base+.36,1.063),.052,m.nickel);
    strut(face(s*1.398,base-.011,1.076),face(s*1.398,base+.548,1.076),.058,m.satin);
  }
  const net = (u: number,t: number) => face(.958*u*(1-.176*t),base-.085-(.837-.326*u*u)*t,
    stop+.024-.327*t+.082*(1-u*u)*t);
  for (let i=0;i<=12;i++) {
    const u=i/6-1;
    strut(net(u,0),net(u,1),.017,m.seam);
    if (!i) continue;
    for (let j=1;j<=6;j++) strut(net(u-1/6,j/6),net(u,j/6),.017,m.seam);
  }
  // Loose catch net under the retracted sill.
  for (let i=0;i<=10;i++) {
    const x=-1.154+.231*i;
    const p=face(x,base-.111,stop), q=face(.96*x,base-.513+.135*x*x/1.44,.63);
    strut(p,q,.018,m.seam);
    strut(q,face(x,base-.149,.062),.018,m.seam);
    if (i>0) strut(q,face(.96*(x-.231),base-.513+.135*(x-.231)**2/1.44,.63),.016,m.seam);
  }
}

export function westBridge(k: West) {
  const {m,g,local,survey,strut} = k;
  const start=between(survey[9],survey[15],.5), pivot=local(-587,587.6), cab=survey[12];
  const t=angle(start,pivot), u=angle(pivot,cab), v=angle(cab,survey[13]);
  const fixed=localFace(...start,t), sleeve=localFace(...pivot,u);
  const run=length(start,pivot);
  frameTube(k,fixed,-.379,run-jamb,false);
  frameTube(k,sleeve,jamb,length(pivot,cab)-jamb,true);
  turntable(k,pivot,t+Math.PI,u);
  turntable(k,cab,u+Math.PI,v);
  boot(k,localFace(...cab,v));

  // The blank corner of the swivel faces the fixed gangway. A left
  // arrow picks out the lateral section from the far end of the hall.
  const [x,,z]=fixed(run+1.768,0);
  const arrow=localFace(x,z,t+Math.PI/2), y=boarding+1.841;
  panel(g,arrow,[1.341,.528,.082],[0,y,0],m.navy);
  for (const s of pairs) {
    panel(g,arrow,[.094,.211,.223],[s*.423,y,-.143],m.machinery);
    strut(arrow(-.533,y,.059),arrow(-.345,y+s*.164,.059),.054,m.led);
  }
  strut(arrow(-.506,y,.06),arrow(.082,y,.06),.05,m.led);
  panel(g,arrow,[.413,.478,.034],[.401,y,.05],m.amber);
  k.lightbox(arrow,m.navy,[.401,y,.072],'1',.193,.377);

  // The short elbow is on a fixed rotary bearing. Only the outrigger
  // rolls along the wharf. The quayside and its fences are a separate lot.
  const axle=boarding-.533;
  k.disk(at(pivot,quay+.138),.87,.406,m.paving,20);
  k.disk(at(pivot,(axle+quay)/2),.476,axle-quay,m.truss,18);
  k.disk(at(pivot,axle-.191),.761,.388,m.satin,16,.973);
  for (let i=0;i<8;i++) {
    const t=i*Math.PI/4;
    strut([pivot[0]+.419*Math.cos(t),axle-1.34,pivot[1]+.419*Math.sin(t)],
      [pivot[0]+1.048*Math.cos(t),axle-.007,pivot[1]+1.048*Math.sin(t)],.075,m.machinery,.139);
  }
  // The fixed arm meets the curtain wall at a small skew angle. Cover
  // its wedge-shaped reveals, leaving the threshold continuous below.
  const surround=front(survey[9],survey[15]), w=length(survey[9],survey[15]);
  panel(g,surround,[w,.523,.231],[0,boarding+3.113,0],m.panels);
  for (const side of pairs) {
    panel(g,surround,[w*.5-1.163,2.907,.176],[-side*(w*.25+.592),boarding+1.429,0],m.satin);
    panel(g,fixed,[.552,2.937,.117],[.047,boarding+1.426,side*1.339],m.panels);
    strut(fixed(.079,0,side*1.047),fixed(.079,boarding-.245,side*1.047),.284,m.truss);
  }
  hoist(k,sleeve,length(pivot,cab)-jamb);
}
