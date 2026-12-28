import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import {
  balcony, courts, east, eastReturn, gallery, shops, upper, west, westReturn, westWall,
  type Finish, type Yard,
} from './space-shanghai-mifa-hall-kit';

// Public faces only. A shop is a short glazed reveal with display fittings,
// not an assertion about the current tenant or its private floor plan.
function front(k: Yard, a: Point, b: Point, into: Point, base: number, top: number,
  depth: number, style: number, spacing = 8.4) {
  const { m, box, quad, pipe } = k;
  const length = Math.hypot(b[0]-a[0],b[1]-a[1]);
  const tx = (b[0]-a[0])/length, ty = (b[1]-a[1])/length;
  const [nx,ny] = into;
  const f = (u: number, v: number, z: number): Vec3 => [a[0]+tx*u+nx*v, a[1]+ty*u+ny*v, base+z];
  function piece(mat: Finish, u: number, v: number, z: number, w: number, d: number, h: number) {
    const [x,y,alt] = f(u,v,z);
    box(mat,x,y,alt,w*Math.abs(tx)+d*Math.abs(nx),w*Math.abs(ty)+d*Math.abs(ny),h);
  }
  const h = top-base, head = Math.min(h-.286,3.822);
  const n = Math.max(1,Math.round(length/spacing)), step = length/n;
  piece(m.iron,length/2,.115,.133,length,.278,.266);
  piece(m.iron,length/2,.14,h-.117,length,.315,.234);
  piece(m.mesh,length/2,.067,(h+head)/2,length,.268,h-head-.084);
  piece(m.zinc,length/2,-.021,head-.02,length,.061,.046);
  if (depth>.55) {
    piece(m.pale,length/2,depth/2,.137,length,depth,.082);
    piece(m.iron,length/2,depth/2,head+.104,length,depth,.169);
  }
  for (let i=0; i<n; i++) {
    const variant = (style+i*3)%7;
    const mid = (i+.5)*step;
    const width = step-.194;
    piece(variant===0 || variant===6 ? m.masonry : m.panel,mid,depth+.044,head/2,width,.115,head);
    if (i===0) piece(m.iron,.074,depth/2,h/2,.143,depth+.055,h);
    piece(i%3===0 ? m.masonry : m.iron,(i+1)*step-.065,depth/2,h/2,.196,depth+.127,h);
    const u = i*step+.072, v = (i+1)*step-.101;
    quad(m.clear,f(u,-.01,.193),f(v,-.01,.193),f(v,-.01,head),f(u,-.01,head));
    const frames = Math.max(2,Math.round(step/1.88));
    for (let j=1; j<frames; j++) {
      piece(m.iron,i*step+j*step/frames,-.022,head/2,.051,.075,head);
    }
    piece(m.strip, mid, .226, head-.106,width-.265,.068,.043);
    piece(m.bronze,mid,-.038,.288,width,.044,.026);
    if (depth<.56) {
      piece(m.cool,mid,depth-.05,head*.532,width-.31,.054,head-.593);
      continue;
    }
    if (!base && variant%2) {
      const d = i*step + Math.max(1,Math.round(frames/2))*step/frames;
      piece(m.iron,d,-.062,2.87,2*step/frames,.071,.071);
      for (const s of [-1,1]) {
        const x = d+s*.103;
        pipe(m.bronze,f(x,-.129,.849),f(x,-.129,1.815),.041);
        for (const z of [.904,1.754]) pipe(m.bronze,f(x,-.124,z),f(x,-.021,z),.032);
      }
    }
    const back = [m.pale,m.cool,m.lining,m.mesh,m.pale,m.lining,m.cool][variant];
    piece(back,mid,depth-.073,head*.51,width-.306,.077,head-.609);
    if (variant===3 || variant===5) {
      // Oxidised metal lift returns and recessed pairs of stainless leaves.
      for (const s of [-1,1]) {
        piece(m.web, mid+s*1.136, .26, head/2,.194,.367,head);
        piece(m.zinc,mid+s*.506,.343,1.466,.976,.124,2.779);
      }
      piece(m.oxide,mid,.232,2.932,2.431,.348,.227);
      piece(m.black,mid,.047,2.918,.542,.061,.131);
      piece(m.strip,mid,.012,2.932,.202,.01,.024);
    } else if (variant%2===0) {
      // A shallow exhibition bay. Adjacent low, broad and tall plinths
      // are intentionally empty between exhibitions.
      for (const j of [-1,0,1]) {
        const u = mid+j*width*.234;
        const t = .426+.211*((i+j+4)%3);
        piece(m.pale,u,depth*.577,.168+t/2,width*.191,depth*.437,t);
        piece(m.iron,u,depth*.577,.163+t,width*.197,depth*.452,.023);
        piece(m.strip,u,depth*.349,.229,width*.174,.023,.033);
      }
    } else {
      piece(m.lining,mid,depth*.712,.542,width*.72,.471,.727);
      for (let j=0; j<3; j++) {
        const z = 1.284+.563*j;
        piece(m.iron,mid,depth-.332,z,width*.764,.316,.059);
        piece(m.strip,mid,depth-.449,z-.041,width*.721,.041,.018);
      }
    }
  }
}

function entrance(k: Yard, a: number, b: number, y: number, direction: number, top: number) {
  const { m, box, pipe, quad } = k;
  const center = (a+b)/2, length = b-a;
  const back = y+direction*.264;
  box(m.iron,center,back,top/2,length,.057,top);
  const first = direction>0 ? 4.72 : 4.03;
  const levels = [0,first,upper+2.02,gallery,Math.min(13.15,top)];
  if (top>13.25) levels.push(top);
  const count = Math.round(length/1.84);
  const pitch = length/count;
  for (let i=0;i<count;i++) {
    const u=a+pitch*i, v=u+pitch;
    box(m.iron,u,y,top/2,.09,.114,top);
    for (let j=1;j<levels.length;j++) {
      const floor = levels[j-1], ceil = levels[j];
      const door = j===1 && Math.abs((u+v)/2-center)<pitch*1.54;
      box(j===1 && !door && i%3===0 ? m.masonry : m.cool,
        (u+v)/2,back-.086*direction,(ceil+floor)/2,pitch-.097,.056,ceil-floor-.116);
      if (door) {
        box(m.iron,(u+v)/2,y-direction*.058,3.044,pitch-.063,.095,.137);
        for (const s of [-1,1]) {
          const x = (u+v)/2+s*(pitch/2-.126);
          pipe(m.zinc,[x,y-direction*.213,.798],[x,y-direction*.213,1.934],.046);
          for (const z of [.869,1.861]) pipe(m.zinc,[x,y-direction*.213,z],[x,y-direction*.042,z],.038);
        }
      }
    }
  }
  quad(m.clear,[a,y,.08],[b,y,.08],[b,y,top],[a,y,top]);
  for (const z of levels) box(m.iron,center,y,z+.041,length,.127,.094);
  box(m.mesh,center,y-direction*.479,3.377,6*pitch,.98,.164);
  box(m.strip,center,y-direction*.914,3.281,5.746*pitch,.048,.035);
  // Two short returns hold the interior doors below the retained fanlight.
  for (const s of [-1,1]) {
    box(m.masonry,center+s*(length/2-.273),y-direction*.195,first/2,.51,.7,first);
  }
}

function riverEntrance(k: Yard) {
  const { m, box, span, quad, beam, pipe } = k;
  // Match the two physical jambs of SH1862 01. The existing six mullions,
  // threshold, bronze pulls, lintel and river paving remain in the old mesh.
  // A single open leaf connects the court to the original apron at Y=-.56.
  const lo = 66.3462763242, hi = 74.9530153159;
  const center = (lo+hi)/2;
  span(m.paving,lo,hi,1.07,2.72,-.045,0);
  span(m.iron,lo,hi,1.06,2.83,9.395,9.49);
  for (const [a,b] of [[westReturn,lo],[hi,westWall]]) {
    span(m.masonry,a,b,2.465,2.781,0,17.566);
    const n = Math.max(1,Math.floor((b-a)/2.25));
    for (let i=0;i<n;i++) {
      const pitch=(b-a)/n, x=a+(i+.5)*pitch;
      box(m.iron,x,2.803,7.531,pitch-.097,.13,3.732);
      box(m.cool,x,2.883,7.531,pitch-.194,.071,3.595);
      box(m.iron,x,2.934,7.267,pitch-.162,.066,.091);
      box(m.iron,x,2.934,7.531,.059,.065,3.658);
    }
  }
  span(m.masonry,lo,hi,2.456,2.776,9.418,17.56);
  for (const z of [9.523,12.485,15.256,17.494]) {
    box(m.frame,(westReturn+westWall)/2,2.838,z,westWall-westReturn,.29,.327);
  }
  for (const [x,s] of [[lo,-1],[hi,1]]) {
    box(m.masonry,x+s*.104,1.927,4.728,.208,1.733,9.456);
    box(m.iron,x-s*.034,2.82,4.73,.106,.137,9.46);
    box(m.zinc,x-s*.008,1.131,4.737,.048,.09,9.417);
  }
  span(m.strip,lo+.111,hi-.111,2.468,2.526,9.357,9.397);
  box(m.iron,center,2.572,9.262,hi-lo,.331,.139);
  for (const x of [lo+1.019,center,hi-1.019]) {
    box(m.black,x,2.576,9.154,.346,.179,.084);
    box(m.spot,x,2.576,9.092,.267,.109,.053);
  }

  const a: Point = [71.435,-.453], b: Point = [71.186,.982];
  const head = 3.028, sill=.133;
  quad(m.clear,[...a,sill],[...a,head],[...b,head],[...b,sill]);
  for (const p of [a,b]) beam(m.iron,[...p,sill],[...p,head],.062);
  beam(m.iron,[...a,head-.03],[...b,head-.03],.058,.084);
  beam(m.iron,[...a,.207],[...b,.207],.061,.154);
  beam(m.iron,[69.945,-.485,3.077],[71.46,-.485,3.077],.078,.098);
  for (const h of [.265,1.518,2.957]) pipe(m.zinc,[...a,h-.085],[...a,h+.088],.079);
  for (const h of [.899,1.57]) pipe(m.bronze,[71.219,.815,h],[71.098,.793,h],.035);
  pipe(m.bronze,[71.098,.793,.854],[71.098,.793,1.615],.037);
}

function theatreSide(k: Yard) {
  const { m, span, box } = k;
  // A clear 2F link into the original east-end theatre. The door surround
  // and the leaves are owned by mifaStage, beyond the joint at X=-44.
  span(m.paving,-44,east,21.9,26.5,5.319,upper);
  span(m.mesh,-44,east,21.9,26.5,9.055,9.356);
  for (const y of [21.94,26.46]) {
    const s = y>24 ? -1 : 1;
    box(m.web,(-44+east)/2,y,7.256,east+44,.13,3.641);
    box(m.iron,(-44+east)/2,y+s*.086,5.585,east+44,.12,.29);
    box(m.bronze,(-44+east)/2,y+s*.129,6.364,east+44,.064,.042);
    box(m.strip,(-44+east)/2,y+s*.22,8.994,east+44,.097,.078);
    for (let i=0;i<7;i++) {
      const step = (44+east)/7;
      box(i%3===1?m.mesh:m.oxide,-44+step*(i+.5),y+s*.075,7.81,step-.044,.047,2.227);
    }
  }
  for (let j=0;j<4;j++) {
    const x = -43.56+2.784*j;
    box(m.iron,x,24.2,8.737,.166,4.486,.454);
    for (const y of [23.05,25.35]) {
      box(m.black,x,y,8.456,.225,.353,.116);
      box(m.spot,x,y,8.384,.142,.252,.044);
    }
  }
  span(m.masonry,east-.189,east,2.72,42.19,.0,upper-.233);
  span(m.masonry,east-.174,east,2.72,21.9,upper-.233,22.64);
  span(m.masonry,east-.174,east,26.5,42.19,upper-.233,13.234);
  span(m.masonry,east-.174,east,21.9,26.5,9.055,22.64);
  span(m.panel,east-.184,east-.01,26.5,28.509,13.22,22.64);
  for (const y of [6.61,11.8,16.55,21.72,26.68,30.65,35.5,40.03]) {
    const high = y>28.5 ? 13.18 : 22.62;
    box(m.iron,east+.058,y,high/2,.18,.23,high);
    box(m.oxide,east+.141,y,high/2,.076,.321,high);
  }
  for (const y of [10.7,18.6,24.2,34.9]) {
    box(m.web,east+.12,y,2.29,.12,4.81,4.23);
    for (const s of [-1,1]) {
      box(m.iron,east+.194,y+s*.69,1.601,.091,1.336,3.062);
      box(m.bronze,east+.312,y+s*.145,1.285,.098,.054,.607);
    }
    box(m.strip,east+.196,y,3.428,.078,2.949,.038);
  }
}

export function shopFronts(k: Yard) {
  const { span,m,box } = k;
  for (const [i,[a,b]] of shops.entries()) {
    front(k,[a,24.77],[b,24.77],[0,-1],0,upper-.139,2.253,1+i);
    front(k,[a,33.17],[b,33.17],[0,1],0,upper-.139,1.926,3+i);
    for (const [low,high] of [[upper,gallery],[gallery,balcony]]) {
      front(k,[a,18.665],[b,18.665],[0,-1],low,high-.173,1.579,2+i);
      front(k,[a,35.71],[b,35.71],[0,1],low,Math.min(high-.173,13.09),1.388,4+i);
    }
    front(k,[a,19.16],[b,19.16],[0,-1],balcony,17.455,1.315,6+i,10.253);
    // Finish the shop-side plenum up to the actual projecting second floor.
    span(m.iron,a,b,22.798,24.88,upper-.405,upper-.044);
    span(m.panel,a,b,24.75,24.774,upper-.388,upper-.018);
    for (const x of [a+.152,b-.152]) box(m.masonry,x,23.544,2.659,.265,2.47,5.285);
  }
  for (const [x,sgn] of [[eastReturn,1],[westReturn,-1],[westWall,1]]) {
    front(k,[x,2.887],[x,24.768],[sgn,0],0,upper-.245,.298,3,5.48);
    front(k,[x,33.171],[x,42.14],[sgn,0],0,upper-.245,.294,2,4.39);
    for (const [z,h] of [[upper,gallery],[gallery,balcony],[balcony,17.446]]) {
      front(k,[x,2.887],[x,18.66],[sgn,0],z,h-.238,.312,4,5.3);
      if (z!==balcony) front(k,[x,35.71],[x,42.14],[sgn,0],z,Math.min(h-.238,13.122),.281,1,5);
    }
  }
  for (const [a,b] of courts) {
    const high = a<0 ? 22.656 : 17.58;
    if (a<0) entrance(k,a,b,2.815,-1,high);
    else riverEntrance(k);
    entrance(k,a,b,42.068,1,13.138);
    // A ribbed spandrel at each return conceals only the retained backing.
    for (const x of [a+.242,b-.242]) box(m.web,x,3.087,(high+4.06)/2,.418,.577,high-4.06);
  }
  span(m.masonry,west,west+.157,16.798,37.44,0,13.104);
  span(m.panel,west,west+.132,16.798,28.4,13.104,17.53);
  front(k,[west-.419,24.8],[west-.419,33.14],[1,0],0,5.278,.289,1,4.4);
  theatreSide(k);
}
