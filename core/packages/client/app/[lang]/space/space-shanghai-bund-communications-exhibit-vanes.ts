import * as THREE from 'three';
import { onFace, type Face, type Plan, type Point } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { at, both, frame } from './space-shanghai-bund-communications-hall-kit';
import { right, side, type Museum } from './space-shanghai-bund-communications-exhibit-kit';
import { strokes } from './space-shanghai-bund-communications-exhibit-letters';

function clipped(poly:Plan,cut:number,sense:number) {
  const result:Plan=[];
  for(let j=0;j<poly.length;j++) {
    const a=poly[j],b=poly[(j+1)%poly.length];
    const inA=sense*(a[0]-cut)>=0;
    if(inA) result.push(a);
    if(inA!==(sense*(b[0]-cut)>=0)) {
      const t=(cut-a[0])/(b[0]-a[0]);
      result.push([cut,a[1]+t*(b[1]-a[1])]);
    }
  }
  return result;
}

function vanes(k:Museum,f:Face) {
  const {m,box,sheet,stroke,tri}=k;
  const count=13,pitch=.282,total=count*pitch;
  box(f,0,.016,-.028,total+.103,2.539,.06,m.bronze);
  for(const y of [.011,2.507]) {
    box(f,0,y,-.139,total+.131,.098,.301,m.orange);
    box(f,0,y+.021,-.293,total+.144,.014,.014,m.gold);
  }
  for(const sign of both) box(f,sign*(total+.038)/2,.081,-.141,.036,2.46,.294,m.bronze);
  const profiles:Plan[]=[];
  const save=(p:Plan)=>profiles.push(p);
  strokes('labour',-.827,1.869,1.366,.903,save,.198);
  strokes('move',.799,1.869,1.366,.903,save,.198);
  strokes('light',-.827,.75,1.366,.903,save,.198);
  strokes('honour',.799,.75,1.366,.903,save,.198);

  // Left faces share a projected coordinate. Slice each letter across
  // the folds so the two by two title aligns from the left-hand approach.
  // Walking towards the kiosk reveals twelve cards on each opposite face.
  for(let i=0;i<count;i++) {
    const x=(i+.5-count*.5)*pitch,lo=x-.5*pitch;
    const a=frame(f,x-.25*pitch,-.069-.25*pitch,-Math.PI/4);
    const b=frame(f,x+.25*pitch,-.069-.25*pitch, Math.PI/4);
    const span=pitch/Math.SQRT2;
    sheet(a,0,.104,0,span,2.406,m.red);
    sheet(b,0,.104,0,span,2.406,m.bronze);
    for(const p of profiles) {
      const q=clipped(clipped(p,lo,1),lo+pitch,-1);
      const lift=([u,y]:Point)=>at(a,(u-x)/Math.SQRT2,y,-.0018);
      for(let j=1;j<q.length-1;j++) {
        const [r,s,t]=[q[0],q[j],q[j+1]];
        const area=(s[0]-r[0])*(t[1]-r[1])-(s[1]-r[1])*(t[0]-r[0]);
        if(area>1e-7)tri(lift(r),lift(s),lift(t),m.rose);
      }
    }
    for(let j=0;j<12;j++) {
      const y=.212+j*.199,v=i*12+j;
      sheet(b,0,y-.086,-.002,.178,.173,m.gold);
      sheet(b,0,y-.082,-.004,.171,.166,m.pale);
      sheet(b,0,y+.047,-.006,.067,.014,m.red);
      const l=.052+.015*Math.sin(v*.693);
      stroke(b,-l,y+.006,-.011,y+.015,-.006,.005,m.bronze);
      stroke(b,-.014,y+.012,.018,y-.003,-.006,.005,m.bronze);
      stroke(b,.017,y-.004,.063,y+.012,-.006,.005,m.bronze);
      stroke(b,-.061,y-.019,.008,y-.018,-.006,.004,m.bronze);
      stroke(b,.028,y-.056,l,y-.049,-.006,.005,m.oak);
    }
  }
}

function station(k:Museum,f:Face) {
  const {m,g,box,sheet,ring,font}=k;
  box(f,0,.027,-.109,1.458,2.252,.216,m.maple);
  box(f,0,.039,-.221,1.407,2.206,.028,m.white);
  sheet(f,0,.399,-.238,1.338,1.512,m.steel);
  sheet(f,0,.429,-.241,1.283,1.456,m.ice);
  sheet(f,0,1.618,-.243,1.276,.254,m.red);
  const letters=new THREE.ShapeGeometry(font.generateShapes(labels.bundModelWorkers,1),1);
  letters.computeBoundingBox();
  const b=letters.boundingBox!,size=b.getSize(new THREE.Vector3());
  letters.translate(-(b.min.x+b.max.x)/2,-(b.min.y+b.max.y)/2,0);
  letters.scale(1.042/size.x,.109/size.y,1);
  onFace(g,f,letters.translate(0,1.743,.246),m.pale);
  for(let j=0;j<3;j++) for(let i=0;i<4;i++) {
    const x=(i-1.5)*.294,y=.504+j*.357;
    sheet(f,x,y,-.246,.242,.313,m.white);
    ring(f,x,y+.185,-.25,.088,.09,j===1?m.mist:m.ice,12);
    ring(f,x,y+.208,-.255,.034,.04,m.navy,9);
    ring(f,x,y+.135,-.254,.054,.06,m.azure,9,0,Math.PI);
    sheet(f,x,y+.047,-.252,.12,.016,m.azure);
  }
  const shelf:Face=(u,v,z=0)=>f(u,.927+.469*v+.883*z,.477-.883*v+.469*z);
  box(shelf,0,-.203,0,.964,.406,.068,m.steel);
  sheet(shelf,0,-.185,-.037,.907,.366,m.mist);
  sheet(shelf,-.075,.029,-.039,.655,.091,m.white);
  sheet(shelf,.33,.029,-.04,.119,.09,m.blue);
  for(let i=0;i<5;i++)sheet(shelf,(i-2)*.155,-.103,-.041,.133,.076,m.azure);
  for(const s of both) box(f,s*.302,.615,-.34,.129,.293,.286,m.zinc);
}

export function tail(k:Museum) {
  vanes(k,frame(k.entry,right,13.714,-side));
  station(k,frame(k.entry,right,10.595,-side));
}
