import { length, localFace, planPoint, type Face, type Point } from './space-shanghai-block';
import { tree } from './space-shanghai-planting';
import { box, foot, pair, pane, reveal, run, type House } from './space-shanghai-huangpu-street-kit';
import { passage } from './space-shanghai-huangpu-street-shell';

// A sheltered passage crosses the light well in the post-repair roof photo.
// Fit the two ends to the oblique walls so neither pitch projects into a room.
export function court(k: House) {
  const {m}=k;
  const west=k.edge(17), east=k.edge(8);
  const a=planPoint(west.f,5.461), b=planPoint(east.f,passage);
  const w=length(a,b), angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
  const f=localFace(a[0],a[1],angle);
  const gradient=(p: Point,q: Point) => {
    const x=q[0]-p[0], z=q[1]-p[1];
    return (x*Math.cos(angle)+z*Math.sin(angle))/(z*Math.cos(angle)-x*Math.sin(angle));
  };
  const left=gradient(k.p[17],k.p[0]), right=gradient(k.p[8],k.p[9]);
  const head=3.117, ridge=3.788, over=1.61, bay=15.95;
  const a0=(d: number,h=head)=>f(left*d,h,d);
  const b0=(d: number,h=head)=>f(w+right*d,h,d);
  const gable=(d: number)=>f(bay,ridge,d);
  const u=f(bay-over,head,over), v=f(bay+over,head,over), g=gable(0);
  const rear=5.836;
  m.roof.quad(a0(0,ridge),g,f(bay,head,-over),a0(-over));
  m.roof.quad(g,b0(0,ridge),b0(-over),f(bay,head,-over));
  m.roof.quad(a0(over),u,g,a0(0,ridge));
  m.roof.quad(v,b0(over),b0(0,ridge),g);
  m.roof.quad(f(bay-over,head,rear),gable(rear),g,u);
  m.roof.quad(gable(rear),f(bay+over,head,rear),v,g);
  m.zinc.chain([a0(0,ridge),g,b0(0,ridge)],.094,6);
  m.zinc.chain([u,g,v],.073,5);
  m.zinc.strut(g,gable(rear),.113,6);
  m.iron.strut(a0(-over),b0(-over),.099,6);
  m.iron.chain([a0(over),u,f(bay-over,head,rear),f(bay+over,head,rear),v,b0(over)],.093,6);
  // Plaster returns below the gable. The passage opens on the north side,
  // leaving a direct view of the service court, downpipes and facing windows.
  const width=1.287;
  box(m.lime,f,w/2,head-.037,0,w-.113,.119,width*2+.1);
  box(m.lime,f,bay,head-.044,(rear+width)/2,width*2+.066,.121,rear-width+.012);
  // The low passage is lit on both sides. Each opening has a proper sill,
  // two-sided frame and continuous plaster return through the wall thickness.
  const wall=(face: Face, span: number, count: number) => {
    const column=(l: number,r: number,b: number,t: number) => {
      pane(m.lime,face,l,r,b,t,.0785);
      pane(m.lime,face,r,l,b,t,-.0785);
    };
    const pitch=span/Math.max(1,count), half=.916, low=1.231, high=2.541;
    box(m.dark,face,0,foot+.206,0,span-.017,.412,.218);
    let a=-span/2;
    for (let j=0;j<count;j++) {
      const x=(j+.5)*pitch-span/2, left=x-half, right=x+half;
      column(a,left,foot,head);
      column(left,right,foot,low);
      column(left,right,high,head);
      reveal(m.wood,face,left,right,low,high,-.0785,.0785);
      pane(m.clear,face,left,right,low,high);
      for (const r of [-1,-.5,0,.5,1])
        box(m.wood,face,x+r*half,1.886,0,r%1 ? .049 : .069,1.356,.171);
      for (const y of [low,2.117,high]) box(m.wood,face,x,y,0,half*2+.06,.066,.172);
      box(m.sill,face,x,low-.062,.015,half*2+.164,.097,.326);
      a=right;
    }
    column(a,span/2,foot,head);
  };
  const sideWall=(x: number,end: number,d: number) => {
    const c=(x+end)/2, span=end-x;
    wall((x,y,z=0)=>f(c+(d>0?x:-x),y,d+(d>0?z:-z)),span,Math.floor(span/3.679));
  };
  const exit=w-4.411;
  sideWall(-width*left,exit-1.091,-width);
  sideWall(exit+1.091,w-width*right,-width);
  sideWall(width*left,bay-width,width);
  sideWall(bay+width,w+width*right,width);
  box(m.lime,f,exit,2.988,-width,2.182,.258,.163);
  for (const side of pair) {
    box(m.wood,f,exit+side*1.08,1.576,-width,.103,2.761,.202);
    box(m.lime,f,bay+side*width,(head+foot)/2,(rear+width)/2,.16,head-foot,rear-width+.05);
    box(m.dark,f,bay+side*width,foot+.206,(rear+width)/2,.201,.412,rear-width-.012);
  }
  wall((x,y,d=0)=>f(bay+x,y,rear-.197+d),2*width+.167,1);
  m.lime.triangle(f(bay-over,head,rear),f(bay+over,head,rear),gable(rear));

  for (const x of [3.517,10.354,17.031,23.357]) {
    box(m.iron,f,x,head-.136,0,.486,.097,.213);
    box(m.lamp,f,x,head-.187,0,.441,.034,.155);
  }
  box(m.stone,f,bay,foot+.083,rear-.007,2.478,.166,.126);

  // One tree inside the court is visible through the open half-landing
  // casements. Leave the narrow covered passage and its exit unobstructed.
  const root=f(w-4.274,foot,4.183);
  tree(k.g,root,5.761,1.125,m.wood.material,m.leaf.material);
  for (const side of pair) {
    box(m.stone,f,w-4.274+side*.681,foot+.136,4.183,.096,.272,1.456);
    box(m.stone,f,w-4.274,foot+.136,4.183+side*.681,1.246,.272,.098);
  }
  // Exposed water and utility runs on the court piers.
  for (const i of [10,12,14,17]) {
    const e=k.edge(i);
    const points=run(3).map(j=>e.f([.193,e.w/2,e.w-.193][j],6.195,.113));
    m.silver.chain(points,.054,6);
    for (const x of [.194,e.w-.192]) m.iron.strut(e.f(x,5.941,.082),e.f(x,6.302,.082),.054);
  }
}
