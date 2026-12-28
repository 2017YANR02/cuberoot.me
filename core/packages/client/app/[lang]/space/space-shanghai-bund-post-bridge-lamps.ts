import { QuadraticBezierCurve3, TubeGeometry, Vector3 } from 'three';
import { localFace, panel, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { abutment, joint, pier } from './space-shanghai-bund-post-bridge-grade';
import { along, cuts, evenly, pair, seq, walk, type Works } from './space-shanghai-bund-post-bridge-kit';

const centre=9.277;

// The present parapets are solid. A deep drip, a sloped shoulder and a
// projecting rounded cap run uninterrupted between the movement joints.
function parapet({m,g,band,sweep}:Works,side:number) {
  const zs=[-abutment,-joint,joint,abutment].map(s=>along(s,side*centre));
  for(let slot=1;slot<zs.length;slot++){
    const a=zs[slot-1]+.012,b=zs[slot]-.012;
    const span=cuts(a,b);
    const course=(x:number,w:number,start:number,end:number,mat=m.shell)=>
      band(mat,span,side*x,w,z=>walk(z)+start,z=>walk(z)+end,true);
    course(9.269,.289,-.261,.978);
    course(9.263,.385,-.141,.103,m.relief);
    course(9.267,.351,.115,.153,m.granite);
    course(9.411,.052,.508,.551,m.granite);
    course(9.432,.034,.493,.513,m.wash);
    course(9.413,.123,.537,.652,m.relief);
    course(9.273,.346,.923,.981,m.granite);
    const lip:Point[]=[[-.18,.969],[.179,.969],[.206,.999],[.209,1.057],
      [.192,1.083],[.115,1.108],[-.122,1.108],[-.188,1.088],[-.204,1.056],[-.204,.994]];
    sweep(m.relief,span,z=>lip.map(([x,y])=>[side*centre+x,walk(z)+y,z]));
    for (const z of [a,b]) g.box([.368,.131,.009],[side*centre,walk(z)+1.032,z],m.granite);

    // The inner reveal is shallow. Gather the returned strips into the
    // pilasters without puncturing the solid flood parapet.
    const modules=evenly(a,b,slot===2?6:9);
    for (let i=1;i<modules.length;++i) {
      const start=modules[i-1]+.079,end=modules[i]-.079;
      const row=cuts(start,end);
      for (const y of [.236,.818]) {
        band(m.relief,row,side*9.117,.035,z=>walk(z)+y-.019,z=>walk(z)+y+.019,true);
      }
      for(const z of [start,end])g.box([.034,.61,.039],[9.117*side,walk(z)+.527,z],m.relief);
    }
  }
  for (const s of pair) {
    const z=along(s*joint,side*centre);
    g.box([.265,1.238,.023],[side*centre,walk(z)+.439,z],m.gap);
    const t=along(s*abutment,side*centre), x=side*centre, y=walk(t);
    g.box([.542,1.58,.625],[x,y+.298,t],m.shell);
    for(const [h,w,d] of [[.11,.627,.704],[1.094,.638,.726],[1.186,.698,.785]]) {
      g.box([w,.114,d],[x,y+h,t],m.relief);
    }
    g.box([.623,.054,.711],[x,y+1.26,t],m.granite);
  }
}

function torch(k:Works,side:number,s:number) {
  const {g,m,quad,lens}=k;
  const x=side*centre,z=along(s,x),y=walk(z);
  const ring=(h:number,w:number,d:number,cut:number):Vec3[]=>{
    const a=w/2,b=d/2;
    const outline:Point[]=[[-a+cut,-b],[a-cut,-b],[a,-b+cut],[a,b-cut],
      [a-cut,b],[-a+cut,b],[-a,b-cut],[-a,-b+cut]];
    return outline.map(([u,v])=>[x+u,y+h,z+v]);
  };
  const profile=[
    [-.257,1.072,1.561,.087],[.116,1.072,1.561,.087],[.196,.983,1.474,.067],
    [2.045,.983,1.446,.069],[2.119,.933,1.377,.074],[2.14,.947,1.391,.074],
    [2.193,.947,1.391,.074],[2.333,.854,1.176,.065],[2.368,.838,1.048,.054],
    [2.465,.834,.955,.053],[2.513,.772,.865,.047],[5.34,.69,.763,.043],
    [6.915,.667,.722,.042],[6.937,.721,.772,.046],[7.015,.721,.772,.046],
    [7.067,.665,.707,.045],[7.292,.064,.07,.014],
  ];
  const loops=profile.map(([h,w,d,c])=>ring(h,w,d,c));
  for(let i=1;i<loops.length;++i) {
    const a=loops[i-1],b=loops[i];
    for(let j=0;j<a.length;++j){
      const t=(j+1)%a.length;
      const material=i===8||i===15?m.granite:i>=10?m.tower:m.shell;
      quad(material,a[j],b[j],b[t],a[t]);
    }
  }
  const crown=loops.at(-1)!;
  quad(m.relief,crown[0],crown[7],crown[6],crown[5]);
  quad(m.relief,crown[0],crown[5],crown[4],crown[1]);
  quad(m.relief,crown[1],crown[4],crown[3],crown[2]);

  const inside=localFace(x,z,side*Math.PI/2);
  // Raised border, central access plate and the four bronze screw caps
  // in the plinth are visible at walking height beside the lamp column.
  panel(g,inside,[.769,1.34,.062],[0,y+1.024,.504],m.relief);
  panel(g,inside,[.688,1.254,.066],[0,y+1.025,.51],m.granite);
  panel(g,inside,[.643,1.197,.065],[0,y+1.026,.524],m.shell);
  for(const end of pair)for(const dir of pair) {
    lens(inside(end*.272,y+1.022+dir*.527,.561),.011,.016,.016,m.bronze);
  }
  for(const end of pair) {
    const face=localFace(x,z,end<0?Math.PI:0);
    panel(g,face,[.428,1.639,.041],[0,y+1.152,.715],m.relief);
    panel(g,face,[.311,1.441,.044],[0,y+1.151,.719],m.granite);
    panel(g,face,[.28,1.395,.046],[0,y+1.153,.723],m.shell);
  }
  // The downstream face catches a narrow grazing beam from the shoulder.
  panel(g,inside,[.256,.063,.142],[0,y+2.412,-.431],m.iron);
  panel(g,inside,[.204,.024,.103],[0,y+2.45,-.44],m.wash);

  const at=(u:number,h:number,v=0):Vec3=>[x-side*u,y+h,z+v];
  for(const [h,w,d] of [[4.945,.746,.824],[6.227,.71,.79]]) {
    g.box([w,.066,d],[x,y+h,z],m.iron);
    g.box([.115,.193,.189],at(w/2+.012,h),m.iron);
    for(const v of pair)g.box([.052,.086,.064],at(w/2+.055,h,.104*v),m.steel);
  }
  // Three slender, bowed stays meet at the single road-facing luminaire.
  for(const [start,rise] of [[4.949,.408],[6.224,.312],[6.224,.046]]) {
    const pt=(u:number,h:number)=>new Vector3(...at(u,h));
    const bow=new QuadraticBezierCurve3(pt(.39,start),pt(2.377,(start+6.126)/2+2*rise),pt(4.364,6.126));
    g.add(new TubeGeometry(bow,12,.0205,6,false),m.iron);
  }
  g.beam(at(4.201,6.128),at(4.894,6.05),.093,m.iron,.093,true);
  lens(at(4.868,6.027),.452,.097,.186,m.iron);
  lens(at(4.925,5.99),.371,.083,.157,m.lamp);
  for (const i of seq(5))g.box([.055,.04,.215],at(4.593+i*.104,6.114),m.iron);
}

export function lamps(k:Works) {
  for(const side of pair) {
    parapet(k,side);
    for(const s of pair)torch(k,side,s*pier);
  }
}
