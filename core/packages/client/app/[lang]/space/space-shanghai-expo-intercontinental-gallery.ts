import { length, localFace, planPoint, type Plan } from './space-shanghai-block';
import { bearing, both, frame, pavement, piano, polygon, seq, type Hotel } from './space-shanghai-expo-intercontinental-kit';

export const riseLength=11.28;
export const escalator=(h:Hotel)=>frame(h.A,12,-12.65,-.768);

export function expoGallery(h:Hotel) {
  const {m,A,box,bar,slab,pane,drum,batch}=h;
  const stairs=escalator(h),run=riseLength;
  const floor=frame(A,0,0,0,piano);
  const edge:Plan=[
    ...polygon(A,[[-22.13,-21.45],[-22.13,-41.81],[18.65,-41.81],[18.65,-24.14],[28.91,-24.14],[28.91,-18.12],[21.98,-18.12]]),
    planPoint(stairs,run,1.774),planPoint(stairs,run,-1.774),
  ];
  slab(edge,pavement+piano-.571,.571,m.chalk);
  const guard=(a:number,b:number)=>{
    const d=length(edge[a],edge[b]);
    const f=localFace(...edge[a],bearing(edge[a],edge[b]));
    const y=pavement+piano;
    pane(f,0,d,y+.09,y+1.123,0,m.clear);
    box(f,d*.5,y+.065,0,d,.131,.18,m.zinc);
    box(f,d*.5,y+1.132,0,d,.071,.093,m.chrome);
    box(f,d*.5,y-.354,0,d,.057,.059,m.zinc);
    for(let i=1,n=Math.ceil(d/2.12);i<n;i++) {
      box(f,i*d/n,y+.597,0,.035,1.09,.044,m.chrome,'y');
    }
  };
  guard(8,0);guard(5,6);guard(6,7);

  // The paired escalators are fixed for walking. Every passenger tread
  // is modelled, including the ridged edge and a landing at either end.
  const steps=30,inc=piano/steps,dx=run/steps;
  for(const side of both) {
    const z=.884*side;
    for(const i of seq(steps)){
      const x=i*dx,y=(i+1)*inc;
      batch(m.zinc).quad(stairs(x,y,z-.777),stairs(x,y,z+.777),stairs(x+dx,y,z+.777),stairs(x+dx,y,z-.777));
      batch(m.storm).quad(stairs(x,y-inc,z-.777),stairs(x,y-inc,z+.777),stairs(x,y,z+.777),stairs(x,y,z-.777));
      batch(m.brass).quad(stairs(x+.021,y+.004,z-.769),stairs(x+.021,y+.004,z+.769),stairs(x+.042,y+.004,z+.769),stairs(x+.042,y+.004,z-.769));
      if(i%2===0) {
        bar(stairs(x+.052,y+.001,z-.728),stairs(x+.052,y+.001,z+.728),.009,m.night);
      }
    }
    const z0=side*1.718;
    const start=stairs(0,0,z0),foot=stairs(run,0,z0),top=stairs(run,piano,z0);
    if(side<0)batch(m.marble).triangle(start,top,foot);
    else batch(m.marble).triangle(start,foot,top);
    bar(stairs(0,.034,z0),stairs(run,piano+.034,z0),.196,m.storm);
    bar(stairs(0,.208,z0),stairs(run,piano+.208,z0),.121,m.night);
  }
  for(const z of [-1.718,0,1.718]) {
    const a=stairs(0,.099,z),b=stairs(run,piano+.099,z);
    batch(m.clear).quad(a,b,stairs(run,piano+.972,z),stairs(0,.972,z));
    bar(stairs(0,1.046,z),stairs(run,piano+1.046,z),.099,m.night,6);
    bar(stairs(0,.155,z),stairs(run,piano+.155,z),.144,m.storm);
    for(const end of [0,1]){
      const u=end*run,y=end*piano,s=end?1:-1;
      const arc=(a:number)=>stairs(u+s*(.343+.284*Math.sin(a)),y+.762+.284*Math.cos(a),z);
      bar(stairs(u,y+1.046,z),arc(0),.099,m.night,6);
      for(const i of seq(6)) bar(arc(i*Math.PI/6),arc((i+1)*Math.PI/6),.095,m.night,6);
      bar(arc(Math.PI),stairs(u,y+.395,z),.091,m.storm);
      box(stairs,u+s*.17,y+.367,z,.58,.674,.118,m.storm);
    }
  }
  for(const z of [-.884,.884]){
    box(stairs,-.734,.007,z,1.457,.026,1.514,m.zinc);
    box(stairs,run+.667,piano+.011,z,1.308,.027,1.514,m.zinc);
  }
  // Keep the gallery walk continuous from the top landing. The banquet
  // prefunction room behind the restaurant doors is outside this visit.
  box(floor,-1.81,2.295,-30.49,40.837,4.691,1.021,m.wood);
  for(const i of seq(6)){
    const x=-19+i*6.87;
    box(floor,x,1.561,-29.882,3.407,3.131,.182,m.brass);
    for(const s of both) {
      box(floor,x+s*.773,1.461,-29.733,1.523,2.917,.143,m.wood);
      box(floor,x+s*.143,1.307,-29.631,.038,.617,.096,m.chrome);
    }
    box(floor,x,3.156,-29.804,3.268,.073,.071,m.glow);
  }
  for(const x of [-18,-13,-8,-3,2,7,12,17]){
    box(floor,x,4.793,-25.4,.04,.042,7.41,m.zinc);
    for(const z of [-24.5,-28.21]) drum(floor,x+.31,4.844,z,.11,.052,m.glow,8);
  }
  box(floor,-1.87,.008,-26.27,38.77,.023,4.53,m.wool);
  for(const z of [-28.31,-24.23]){
    box(floor,-1.858,.022,z,38.67,.009,.082,m.rust);
    box(floor,-1.877,.024,z+.162,38.654,.01,.032,m.blue);
  }
}
