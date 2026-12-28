import { localFace, type Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { line, tau, type Museum } from './space-shanghai-expo-pingpong-kit';
import { racket, vitrine } from './space-shanghai-expo-pingpong-casework';
import { sign } from './space-shanghai-expo-pingpong-type';

function cabinet(s:Museum) {
  const {m,plane,box}=s;
  const f=localFace(-19.569,11.404,-Math.PI/2);
  vitrine(s,f,6.462,m.stone,m.opal,.907);
  const palette=[m.brown,m.oak,m.wine,m.brown,m.oak,m.red,m.white,m.brown];
  for(let row=0;row<3;row++) {
    for(let j=0;j<9;j++) {
      const u=(j-4)*.579+.152*(row%2);
      const h=2.963-row*.587;
      const l=j%4===0?.255:.166;
      racket(s,f,[u,h,.106],j%3===0?.262:.227,l,palette[(5*row+j)%palette.length],row===0&&j<3,.106*Math.sin(j*3.14+row));
      plane(m.slate,f,u,h-l-.158,.041,.157,.048);
      if((j+row)%4===1) {
        for(let k=0;k<5;k++){
          const a=tau*k/5;
          s.orb(m.gold,f(u+.031*Math.cos(a),h+.031*Math.sin(a),.139),.008,.008,.008,5);
        }
      }
    }
  }
  // Open presentation boxes on two levels, with hinged fabric-lined lids.
  for(const j of [-1,0,1]) {
    const u=1.874*j;
    const p=f(u,.931,.444);
    box(m.white,p[0],.959,p[2],.758,.361,1.613);
    box(m.brown,p[0],1.196,p[2],.566,.111,1.027);
    plane(m.brown,f,u,1.372,.157,1.046,.448);
    plane(j===0?m.wine:m.blue,f,u,1.371,.173,.965,.382);
    plane(m.steel,f,u,1.226,.418,.113,.039);
    racket(s,f,[u-.209,1.422,.45],.227,.127,m.oak,false,-.346);
    racket(s,f,[u+.214,1.407,.465],.216,.123,j===0?m.red:m.white,false,.339);
    s.orb(m.white,f(u,1.292,.481),.04,.04,.04,7);
  }
  sign(s,f,'ENGLAND',[0,3.628,.921],1.385,.202,m.white);
}

function velvet(s:Museum,frame:Face) {
  const {m,strip,plane}=s;
  plane(m.wine,frame,0,2.139,-.039,6.26,3.789);
  for(const x of [-2.14,0,2.14]) {
    plane(m.opal,frame,x,1.896,0,1.375,2.751);
    const drape=(t:number)=>line(13,v=>frame(x-.81+v*1.62,3.418-(.076+.525*Math.sin(Math.PI*v))*t,.153+.031*Math.sin(19*v)));
    strip(m.wine,drape(0),drape(1));
    for(const j of [-1,1]) {
      for(let k=0;k<9;k++) {
        const crease=(a:number)=>line(12,t=>{
          const span=.811-(.104+.538*(1-t)**2+.051*Math.sin(t*6))*a;
          return frame(x+j*span,3.336-2.883*t,.164+.075*Math.sin(5.5*Math.PI*a)+.042*Math.sin(t*4));
        });
        strip(k%3===1?m.red:m.wine,crease(k/9),crease((k+1)/9));
      }
      s.beam(m.gold,frame(x+j*.821,1.688,.205),frame(x+j*.634,1.637,.21),.033);
    }
  }
  for(const y of [3.357,3.612,3.789])plane(m.gold,frame,0,y,.229,6.129,.041);
}

// A diorama of the early Foster set with cloth, perimeter nets, turned legs
// and the semicircular cut-outs in the low sideboards.
function foster(s:Museum) {
  const {m,box,cylinder,beam,quad,strip,plane}=s;
  const x=-8.473,z=11.216;
  const frame=localFace(-5.829,z,Math.PI/2);
  velvet(s,frame);
  box(m.brown,-7.961,.339,z,4.357,.236,6.421);
  for(const side of [-1,1]) {
    const zz=z+side*3.124;
    box(m.wine,-7.913,2.173,zz,4.329,3.68,.147);
    for(const y of [.643,2.969,3.254])box(m.gold,-7.919,y,zz-side*.087,4.27,.037,.047);
  }
  plane(m.clear,frame,0,2.168,4.259,6.233,3.519);
  box(m.dais,-10.099,.74,z,.09,.559,6.374);
  sign(s,frame,'Foster',[0,.796,4.336],1.192,.198,m.white);
  box(m.brown,x,1.298,z,1.537,.107,2.896);
  box(m.green,x,1.355,z,1.566,.022,2.926);
  for(const j of [-1,1]) {
    for(const k of [-1,1]) {
      const v=x+j*.637, u=z+k*1.307;
      cylinder(m.brown,[v,.84,u],.068,.765,9,.084);
      for(const y of [.534,.953,1.13])s.orb(m.brown,[v,y,u],.104,.086,.104,8);
    }
    const edge=(t:number)=>line(24,q=>[x+j*(.775+t*.116+.024*Math.sin(q*33)),1.366-t*(.251+.066*Math.cos(q*35)),z-1.463+q*2.926]);
    strip(m.green,edge(0),edge(1));
    const end=(t:number)=>line(15,q=>[x-.782+q*1.564,1.366-t*(.258+.063*Math.sin(q*32)),z+j*(1.463+.114*t+.019*Math.sin(q*39))]);
    strip(m.green,end(0),end(1));
    const board=(v:number,y:number):Vec3=>[x+j*.718,y,z+v];
    for(let n=0;n<6;n++) {
      const start=-1.371+n*.457;
      const bar=line(10,t=>board(start+t*.457,1.482));
      const base=line(10,t=>board(start+t*.457,1.365+.082*Math.sqrt(Math.max(0,1-((t-.5)/.245)**2))));
      strip(m.oak,bar,base);
    }
    // Ball-catching end nets and their cantilevered brass arms.
    const knot=(v:number,t:number):Vec3=>[x+v*.718,1.433+t*(.273+.155*v*v),z+j*(1.376+.264*t+.086*(1-v*v))];
    for(let i=-8;i<=8;i++)beam(m.steel,knot(i/8,0),knot(i/8,1),.005);
    for(let n=0;n<=4;n++)s.tube(m.steel,line(5,v=>knot(2*v-1,n/4)),.003,5,3);
    for(const d of [-1,1])beam(m.gold,knot(d,0),knot(d,1),.021);
  }
  for(const j of [-1,1]) {
    const t=z+j*.819;
    cylinder(j===-1?m.red:m.brown,[x,1.389,t],.101,.025);
    beam(m.oak,[x,1.391,t+.067*j],[x-.01,1.391,t+.236*j],.033);
  }
  for(const j of [-1,1])beam(m.brown,[x+.731*j,1.366,z],[x+.731*j,1.584,z],.039);
  for(let i=0;i<=5;i++)beam(m.white,[x-.73,1.393+i*.036,z],[x+.73,1.393+i*.036,z],.003);
  for(let i=-12;i<=12;i++)beam(m.white,[x+i*.061,1.39,z],[x+i*.061,1.581,z],.003);
  quad(m.clear,[x-.735,1.367,z],[x+.735,1.367,z],[x+.735,1.584,z],[x-.735,1.584,z]);
}

export function origins(s:Museum) {
  cabinet(s);
  foster(s);
}
