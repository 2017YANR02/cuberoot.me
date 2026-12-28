import { between, length, offsetPoint, type Point, type Plan } from './space-shanghai-block';
import { ray, type Opera } from './space-shanghai-shanghai-grand-opera-kit';
import { deck, fanStart, leaves, soffitAt, sweep } from './space-shanghai-shanghai-grand-opera-fan';
import { foyerPlan } from './space-shanghai-shanghai-grand-opera-entry';

// The public side of Harmony Hall and Soar Theatre follows the two
// horseshoes on the ground plan. The rear stage machinery stays enclosed.
const harmony: Plan = [
  [-77,84.5],[-77,61.6],[-76.1,57.9],[-74.4,55.4],[-69,51.3],[-62.1,48.4],
  [-55.5,47.4],[-49,47.6],[-43,48.7],[-37.3,51.2],[-34.1,54.2],[-32.5,58.7],
  [-32.5,62],[-32.5,84.5],
];
const soar: Plan = [
  [33,84.5],[33,63],[34.1,58],[37,54.4],[42,52.1],[48,50.98],[56.33,50.98],
  [61.5,51.8],[67,54.1],[71.3,58.6],[72.6,64.4],[72.6,84.5],
];
const floor = .023;
const gallery = 5.4;

function core(k: Opera, path: Plan, front: boolean) {
  const {m,bar,face}=k;
  for (let i=0;i<path.length-1;i++) {
    const a=path[i], b=path[i+1], ha=soffitAt(a)+.305, hb=soffitAt(b)+.305;
    face(front?m.wine:m.ivory,a,b,0,ha,0,hb);
    bar(a,b,.131,.219,.064,front?m.garnet:m.seam,.019);
    if (!front) continue;
    const n=Math.ceil(length(a,b)/1.13);
    for (let j=0;j<n;j++) {
      const p=between(a,b,j/n),q=between(a,b,(j+.015)/n);
      bar(p,q,1.836,3.61,.019,m.garnet,.024);
    }
  }
}

// The galleries flare and retreat around the auditorium. The ground level
// is a continuous route under the balconies, with a second public circuit
// up the red stair. Leave an opening in only that staircase landing.
function galleries(k: Opera, path: Plan, levels: number, main: boolean) {
  const {m,top,face,bar}=k;
  for(let storey=0;storey<levels;storey++) {
    const y=gallery+storey*4.83, soffit=y-1.135;
    const width=main ? [6.1,7.65,6.9,5.2][storey] : [5.74,6.87,5.82][storey];
    const outer=path.map((_,i)=>offsetPoint(path,i,-width));
    const lip=outer.map((_,i)=>offsetPoint(outer,i,-.123));
    function parapet(u: Point,v: Point,p: Point,q: Point) {
      face(m.scarlet,p,q,soffit,y+1.187);
      face(m.wine,v,u,y,y+1.187);
      top(m.garnet,p,u,v,q,y+1.187);
      bar(p,q,soffit+.116,.041,.044,m.garnet,.026);
    }
    for(let i=0;i<path.length-1;i++) {
      const u=outer[i], v=outer[i+1], p=lip[i], q=lip[i+1], a=path[i], b=path[i+1];
      top(m.ivory,u,a,b,v,y);
      top(m.garnet,p,q,b,a,soffit);
      if (main && !storey && i===path.length-2) {
        parapet(u,[u[0],67.6],p,[p[0],67.6]);
        parapet([u[0],71.6],v,[p[0],71.6],q);
        face(m.scarlet,[p[0],67.6],[p[0],71.6],soffit,y);
        top(m.ivory,[p[0],67.6],[u[0],67.6],[u[0],71.6],[p[0],71.6],y);
      } else parapet(u,v,p,q);
      // Parallel narrow recessed fixtures visible from the stalls foyer.
      for (const t of [.24,.71]) {
        const start=between(a,u,t), end=between(b,v,t);
        bar(between(start,end,.13),between(start,end,.87),soffit-.022,.042,.076,m.lamp);
      }
    }
    const last=path.length-1;
    face(m.wine,path[0],lip[0],soffit,y+1.187);
    face(m.wine,lip[last],path[last],soffit,y+1.187);
  }
}

function foyerStair({m,quad,top,face,bar}: Opera) {
  const start=-13.155, end=-26.277, z0=67.59, z1=71.61;
  const rise=(gallery-floor)/32, run=.339;
  const landing=start-end-32*run;
  const edge=(i: number)=>start-i*run-(i>16?landing:0);
  for (let i=0;i<32;i++) {
    const a=edge(i), b=edge(i+1), at=floor+i*rise;
    face(m.cut,[a,z0],[a,z1],at,at+rise);
    top(m.ivory,[a,z0],[b,z0],[b,z1],[a,z1],at+rise);
    bar([a,z0],[a,z1],at+rise-.018,.027,.036,m.champagne,.013);
  }
  // A low, deep red guard sweeps along both stringers. Above the
  // intermediate landing a continuous handrail returns into the gallery.
  const x=[start,edge(16),edge(17)+run,end];
  const y=[floor,gallery*.5+.0115,gallery*.5+.0115,gallery];
  for (let j=0;j<3;j++) {
    for (const side of [1,-1]) {
      const z=side===1?z0:z1;
      const a:Point=[x[j],z], b:Point=[x[j+1],z];
      const A=y[j], B=y[j+1];
      bar(a,b,A+.349,1.717,.147,m.scarlet,0,B+.349);
      bar(a,b,A+1.243,.061,.158,m.garnet,0,B+1.243);
      bar(a,b,A+.924,.057,.058,m.champagne,side*-.167,B+.924);
    }
    quad(m.garnet,[x[j],y[j]-.465,z0],[x[j],y[j]-.465,z1],
      [x[j+1],y[j+1]-.465,z1],[x[j+1],y[j+1]-.465,z0]);
  }
}

function column({m,g}: Opera, x: number, z: number, w: number) {
  const h=soffitAt([x,z])+.23;
  g.box([w,h,w],[x,h/2,z],m.ivory);
  for (const sign of [-1,1]) {
    for (let i=0;i<3;i++) {
      const d=(i-1)*w*.25;
      g.box([.025,h*.38,.027],[x+d,h*(.32+i*.17),z+sign*w*.5],m.seam);
      g.box([.027,h*.38,.025],[x+sign*w*.5,h*(.31+i*.16),z+d],m.seam);
    }
  }
}

function counters({m,g}: Opera) {
  // Equipment at the recessed service point on the west stalls level.
  g.box([5.92,3.74,.215],[-55,1.87,47.24],m.garnet);
  g.box([5.28,3.26,.219],[-55,1.63,47.184],m.black);
  g.box([5.65,.094,.17],[-55,3.179,46.99],m.lamp);
  g.box([5.71,.952,.97],[-55,.51,45.92],m.scarlet);
  g.box([5.84,.097,1.117],[-55,1.035,45.92],m.ivory);
  for (const x of [-56.43,-54.84,-53.32]) {
    g.box([.078,.275,.049],[x,1.202,45.94],m.silver);
    g.box([.568,.352,.053],[x,1.418,45.94],m.black);
    g.box([.49,.27,.026],[x,1.423,45.903],m.obscure);
  }
  for(const x of [-70.8,-68.1,43.3,46,48.7]) {
    const z=x<0?48.64:49.5;
    g.box([.636,.943,.633],[x,.512,z],m.ivory);
    g.box([.634,.042,.624],[x,.999,z],m.black);
    g.box([.239,.023,.264],[x,1.031,z-.09],m.glow);
  }
}

export function foyer(k: Opera) {
  const {g,m,bar}=k;
  g.extrude({points:foyerPlan},.004,floor-.004,m.pearl);
  core(k,harmony,true);
  core(k,soar,true);
  core(k,[[-117,118],[-93,84.5],[-77,84.5]],true);
  core(k,[[-32.5,84.5],[33,84.5]],true);
  core(k,[[72.6,84.5],[101.9,83]],true);
  core(k,[[6,-24],[29,-33],[65,-14],[66,16],[99,24],[112,24]],false);
  core(k,[[-11,-27],[-6.1,-29],[6,-24]],false);
  galleries(k,harmony,4,true);
  galleries(k,soar,3,false);
  foyerStair(k);
  counters(k);
  for (const [x,z,w] of [[-91,70,1.59],[-75,45.7,1.51],[-50,38,1.63],[-28,39,1.46],
    [-5,42,1.72],[17,37,1.58],[32,26.2,1.55],[48,6,1.71],[64,27,1.53],
    [86,43,1.65],[-15,79.2,1.57],[15,79.2,1.57]]) column(k,x,z,w);
  // Ceiling lighting is aligned with the actual radial soffit joints.
  for(let i=27;i<leaves;i++) {
    const a=fanStart+sweep*(i+.48)/leaves;
    const h=deck*(i+1)/leaves-1.882;
    const r0=i<44?30:43;
    const r1=i<38?50:i<46?84:i<58?60:83;
    for(let r=r0;r<r1-1;r+=6.17) {
      const u=ray(a,r),v=ray(a,Math.min(r1,r+5.51));
      bar(u,v,h+.039,.095,.327,m.ivory);
      bar(u,v,h-.026,.037,.119,m.lamp);
    }
  }
}
