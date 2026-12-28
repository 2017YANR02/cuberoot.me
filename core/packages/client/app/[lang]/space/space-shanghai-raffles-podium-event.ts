import { localFace } from './space-shanghai-block';
import { floor, type Podium } from './space-shanghai-raffles-podium-kit';
import { jupiter, jupiterHook } from './space-shanghai-raffles-podium-atrium';

// Opening-week installation in the Jupiter court. Interpret the arches,
// red orbit and flown mirror balls without copying the advertising artwork.
// https://www.sohu.com/a/477314143_141121
export function eventCourt(k:Podium) {
  const {m,mesh,box,oval,face}=k;
  const [x,z,,,yaw]=jupiter;
  const f=localFace(x,z,yaw+Math.PI/2);
  const frame=mesh(m.steel),red=mesh(m.red),edge=mesh(m.honey);
  const pt=(i:number,y:number,r:number,turns=1)=>{
    const a=i*Math.PI/18*turns;
    return f(r*Math.cos(a),y,r*Math.sin(a));
  };
  // Two shallow, concentric risers give the circular platform an accessible lip.
  for(let i=0;i<36;i++) {
    const j=i+1;
    const riser=(y:number,h:number,r:number,r2:number)=>{
      mesh(m.red).quad(pt(i,y,r),pt(i,y+h,r),pt(j,y+h,r),pt(j,y,r));
      if(r2)mesh(m.graphite).quad(pt(i,y+h,r),pt(i,y+h,r2),pt(j,y+h,r2),pt(j,y+h,r));
      else mesh(m.graphite).triangle(pt(i,y+h,r),f(0,y+h),pt(j,y+h,r));
    };
    riser(floor,.175,5.697,5.247);
    riser(floor+.175,.173,5.247,0);
    const y=floor+.351;
    edge.quad(pt(i,y,5.07),pt(i,y,4.996),pt(j,y,4.996),pt(j,y,5.07));
  }
  const stage=floor+.348;
  for(const s of [-1,1]) {
    const x=s*4.481;
    box(f,x,1.238,-.831,.516,1.366,.763,m.graphite);
    box(f,x,2.347,-.831,.11,1.986,.121,m.steel);
    box(f,x,3.329,-.831,1.13,.128,.111,m.graphite);
    for(let j=-1;j<=1;j++){
      const u=x+.385*j;
      box(f,u,3.146,-.845,.276,.278,.395,m.graphite);
      face(f,u-.096,u+.096,3.051,3.241,-.641,m.opal);
    }
    const hoop=(i:number,r:number,v:number)=>{
      const a=Math.PI*i/12;
      return f(s*4.116+r*Math.cos(a),stage+2.138+r*Math.sin(a),v);
    };
    for(let j=0;j<12;j++) {
      red.quad(hoop(j,1.239,.671),hoop(j+1,1.239,.671),hoop(j+1,1.023,.671),hoop(j,1.023,.671));
      edge.strut(hoop(j,1.011,.694),hoop(j+1,1.011,.694),.061);
    }
    for(const u of [-1,1])box(f,s*4.116+u*1.13,stage+1.069,.62,.216,2.138,.156,m.red);
  }
  // The inner arch is open on both sides, with a curved soffit over the stage.
  for(let i=0;i<20;i++){
    const arc=(j:number,r:number,v:number)=>{
      const a=j*Math.PI/20;
      return f(Math.cos(a)*r,stage+2.198+Math.sin(a)*r,v);
    };
    const panel=(j:number)=>arc(j,3.092,-.274);
    red.quad(panel(i),panel(i+1),arc(i+1,2.736,-.274),arc(i,2.736,-.274));
    mesh(m.graphite).quad(arc(i,2.736,-.274),arc(i+1,2.736,-.274),arc(i+1,2.736,-1.31),arc(i,2.736,-1.31));
    edge.strut(arc(i,2.925,-.239),arc(i+1,2.925,-.239),.075);
  }
  for(const s of [-1,1])box(f,s*2.912,stage+1.099,-.791,.356,2.198,1.036,m.red);
  box(f,0,7.347,-2.323,4.402,13.587,.462,m.red);
  face(f,-1.977,1.977,1.213,4.681,-2.079,m.poster,1,1,0);
  face(f,-1.835,1.835,8.421,12.927,-2.073,m.poster,1,1,4);
  for(let i=0;i<42;i++) {
    const ribbon=(j:number,h:number)=>pt(j,8.677-j*.085+h,4.676);
    mesh(m.graphite).quad(ribbon(i,0),ribbon(i,.939),ribbon(i+1,.939),ribbon(i+1,0));
    const inner=(j:number,h:number)=>pt(j,8.677-j*.085+h,4.639);
    mesh(m.graphite).quad(inner(i+1,0),inner(i+1,.939),inner(i,.939),inner(i,0));
    if(i%3===0) {
      const diode=(j:number,h:number)=>pt(j,8.677-j*.085+h,4.689);
      edge.quad(diode(i,.296),diode(i,.619),diode(i+1,.619),diode(i+1,.296));
    }
    for(const y of [0,.94])red.strut(ribbon(i,y),ribbon(i+1,y),.096);
  }
  // Flown from the rooflight grid. The metal bulbs drop at unequal heights.
  for(let i=0;i<5;i++){
    const n=7.2*i,x=4.676*Math.cos(n*Math.PI/18),z=4.676*Math.sin(n*Math.PI/18);
    const y=10.174+.489*i;
    const hook=jupiterHook(x,z),base=f(x,9.547-n*.085,z),t=(y-base[1])/(hook[1]-base[1]);
    frame.strut(hook,base,.029);
    oval([base[0]+(hook[0]-base[0])*t,y,base[2]+(hook[2]-base[2])*t],.282,.282,.282,m.steel);
  }
  for(let i=0;i<58;i++) {
    const spiral=(j:number)=>pt(j,13.516+.094*j,1.174+.047*j,1.5);
    red.strut(spiral(i),spiral(i+1),.17);
    if(i%16===0) {
      const angle=i*Math.PI/12,r=1.174+.047*i;
      frame.strut(spiral(i),jupiterHook(r*Math.cos(angle),r*Math.sin(angle)),.029);
    }
  }
}
