import { ExtrudeGeometry } from 'three';
import { front, length, offsetPoint, planPoint, ribbon, wall } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import { directions, elevation, roofY, type FaceKit, type Kit } from './space-bund-yokohama-kit';
import { anthemion } from './space-bund-yokohama-crown';
import { cornerSign } from './space-bund-yokohama-signs';
import { sash } from './space-bund-yokohama-windows';

function tallLight(k: Kit, side: FaceKit, x: number) {
  const { m } = k;
  const { box, span, bar, pane, carve, rim } = side;
  span(x,2.742,.004,8.846,-.991,-.023,m.stone);
  span(x,2.768,22.66,32.337,-.981,-.017,m.stone);
  pane(x,15.754,-.417,2.728,13.911,m.glass[0]);
  rim(x,15.732,-.341,2.84,14.061,.341,.493,m.rough);
  for (const s of directions) box(x+.354*s,15.73,-.367,.063,13.375,.117,m.iron);
  for (let i=0;i<8;i++) box(x,10.229+i*1.614,-.338,2.469,.041,.096,m.iron);
  box(x,22.957,.065,3.091,.266,.572,m.carved);
  carve([[x-1.637,23.082],[x,23.829],[x+1.637,23.082]],-.142,.448,m.rough);
  for (const s of directions) bar([x+s*1.667,23.079,.304],[x,23.835,.304],.147,m.carved);
  box(x,8.807,.283,3.11,.202,1.024,m.carved);
  box(x,9.809,.741,2.997,.066,.058,m.iron);
  for (let i=-8;i<=8;i++) box(x+.181*i,9.339,.732,.038,.952,.048,m.iron);
  for (const s of directions) box(x+1.43*s,9.813,.351,.049,.067,.792,m.iron);
}

// Only the first part of the side streets has the cornice, nameplate and
// full granite detailing seen from the Bund. The west wing follows the L
// of the original footprint, including the short return behind No. 26.
function sideWall(k: Kit, index: number, centres: number[]) {
  const p = k.plan;
  const a = p[(index+1)%p.length], b = p[index], width = length(a,b);
  const side = elevation(k.g,front(a,b));
  const { m } = k, { box, span, pane } = side;
  const south = index===1, north = index===3;
  const river = south || north;
  const u = (d:number) => south ? width/2-d : d-width/2;
  const body = (a:number,b:number) => {
    // Stop inside the front returns so a flush end cap cannot cover
    // the deep horizontal rustication at either street corner.
    const start=river && a===0 ? .057 : a;
    const x=u((start+b)/2), w=b-start+.011;
    if (river && a<16) {
      span(x,w,-.218,32.396,-1.044,-.063,m.stone);
      span(x,w,7.786,32.376,-.118,.015,m.stone);
      span(x,w,.274,1.316,-.198,.052,m.rough);
      span(x,w,1.282,7.784,-.173,-.021,m.ash);
      for (let i=0;i<11;i++) span(x,w,1.277+i*.589,1.815+i*.589,-.168,.041,m.rough);
    } else span(x,w,-.218,32.396,-1.044,.015,m.returnWall);
  };
  let cursor = 0;
  centres.forEach((d,i)=>{
    const x=u(d), special=south && i===1;
    const dressed=river && d<17;
    const w = special ? 2.724 : dressed ? 1.664 : (i%4===2 ? 2.161 : 1.808);
    body(cursor,d-w/2);
    cursor=d+w/2;
    if (special) {
      tallLight(k,side,x);
      return;
    }
    const jamb = (lo:number,hi:number) =>
      span(x,w+.012,lo,hi,-1.026,.001,dressed ? m.stone : m.returnWall);
    if (!river && i===2 && index===0) {
      jamb(-.233,.092);
      pane(x,1.724,-.31,w+.018,3.329,m.reveal);
      box(x,1.72,-.23,.087,3.281,.157,m.iron);
      side.rim(x,1.738,-.323,w+.017,3.337,.092,.18,m.iron);
      for (const s of directions) box(x+s*.117,1.467,-.266,.028,.557,.168,m.edge);
      box(x,.196,-.084,w+.104,.052,.627,m.ash);
      box(x,3.448,.032,w+.628,.122,.77,m.ash);
      jamb(3.359,9.37);
    } else {
      jamb(-.238,1.215);
      const transom=dressed ? 4.423 : 5.717;
      const lo=1.208;
      pane(x,(transom+lo)/2,-.252,w+.047,transom-lo+.105,m.glass[0]);
      box(x,(transom+lo)/2,-.171,.07,transom-lo,.13,m.iron);
      box(x,transom-.942,-.169,w,.071,.11,m.iron);
      if (dressed) {
        jamb(transom,5.456);
        sash(k,x,5.431,6.988,-.274,w,0,0,side);
        jamb(6.95,9.285);
      } else jamb(transom,9.285);
    }
    const rows = [[9.264,13.219],[15.096,17.658],[19.581,22.078],[23.683,25.295],[29.209,31.163]];
    for(let j=0;j<rows.length;j++) {
      const [lo,hi]=rows[j], y=(lo+hi)/2;
      const lit = (i*13+index*3+j*5)%17;
      const variant=lit<2 ? 3 : lit<6 ? 0 : lit<13 ? 1 : 2;
      if (dressed) sash(k,x,lo,hi,-.309,w,variant,j===3?0:.683,side);
      else {
        pane(x,y,-.237,w+.046,hi-lo+.064,m.glass[variant]);
        box(x,y,-.192,.072,hi-lo,.087,m.iron);
        pane(x,y+.205*(hi-lo),-.172,w,.067,m.iron);
      }
      jamb(hi-.016,j<rows.length-1 ? rows[j+1][0]+.02 : 32.367);
      if (dressed || j===0 || j===2) box(x,lo-.044,.021,w+.325,.137,.311,m.ash);
      if (dressed && j<3) {
        box(x,hi+.017,.012,w+.219,.123,.295,m.carved);
        pane(x,lo-.453,.029,.432,.123,m.vault);
      }
    }
  });
  body(cursor,width);
  // Narrow downpipes at the changes of bay spacing. Leave the corner
  // alley clear of buttresses or any side extension to the ground plan.
  const downpipes = centres.length < 4 ? [1] :
    [Math.max(1,Math.floor(centres.length*.31)),Math.round(centres.length*.755)];
  for (const j of downpipes) {
    const x=u((centres[j-1]+centres[j])*.5);
    box(x,16.238,.119,.09,31.943,.116,m.roof);
    for(let i=0;i<7;i++) box(x,1.494+i*4.94,.081,.19,.074,.22,m.iron);
  }
  for (const [y,h,d] of [[.693,1.033,.104],[1.232,.133,.155],[8.094,.219,.246],
    [8.529,.65,.167],[8.87,.128,.238],[28.792,.307,.261],[32.391,.223,.312]]) {
    box(0,y,.033,width+.066,h,d,m.ash);
  }
  span(0,width+.047,32.204,32.939,-.789,.048,m.returnWall);
  box(0,32.978,-.269,width+.054,.114,.916,m.ash);
  if (!river) return;
  const end=(centres[2]+centres[3])/2+1.197;
  const x=u(end/2);
  span(x,end,25.39,25.599,-.183,.168,m.carved);
  for (const distance of [1.089, end-1.197]) {
    const pier=u(distance);
    span(pier,2.08,24.037,24.948,-.031,.108,m.rough);
    span(pier,2.191,24.929,25.408,-.029,.183,m.carved);
    for(let i=-6;i<=6;i++) box(pier+.148*i,24.517,.117,.069,.714,.039,m.carved);
  }
  span(x,end,27.337,27.628,-.16,.204,m.carved);
  span(x,end,27.587,28.542,-.231,.278,m.ash);
  for(let i=0;i<Math.floor(end);i++) box(u(i+1.052),28.217,.649,.437,.568,1.048,m.rough);
  span(x,end,28.464,28.852,-.229,1.211,m.rough);
  span(x,end,28.839,29.113,-.247,1.373,m.carved);
  span(x,end,32.704,33.417,-.459,.217,m.rough);
  span(x,end,33.403,33.594,-.317,.098,m.carved);
  for(let i=0;i<8;i++) anthemion(k,side,u(.871+1.375*i),-.177,false);
  if(south) cornerSign(k,side,u(1.208));
}

// The aerial view shows a long, shallow rooflight between a transverse
// head house and service plant. It is separate from the lower hall vault.
function rooflight(k: Kit) {
  const { g,face,m,box,span } = k;
  const left=-6.661, right=6.661;
  const top = (x:number) => 34.306-.984*(x/right)**2;
  const row = (d:number) => Array.from({length:13},(_,i)=>{
    const x = left+(right-left)*i/12;
    return face(x,top(x),-d);
  });
  for (let i=0;i<10;i++) {
    const front=11.772+i*2.823;
    ribbon(g,row(front+2.823),row(front),m.glass[1],(u,v)=>[u/(right-left),v]);
  }
  const a=row(11.772), b=row(40.002);
  for(let j=0;j<a.length;j++) g.beam(a[j],b[j],.147,m.roof);
  for(let i=0;i<=10;i++) {
    const q=row(11.772+i*2.823);
    for(let j=1;j<q.length;j++) g.beam(q[j-1],q[j],.074,m.iron);
  }
  for(const s of directions) {
    box(s*6.706,32.761,-25.91,.458,1.189,28.486,m.ash);
    box(s*6.711,33.338,-25.891,.631,.148,28.563,m.roof);
    box(s*7.181,32.507,-25.899,.292,.342,28.603,m.rough);
  }
  span(0,14.317,32.105,34.432,-12.006,-8.298,m.returnWall);
  box(0,34.462,-10.102,14.666,.176,4.08,m.ash);
  span(0,14.12,32.134,34.348,-41.741,-39.977,m.returnWall);
  box(0,34.361,-40.839,14.446,.152,2.109,m.ash);
  for (let i=-2;i<=2;i++) {
    box(i*2.646,33.343,-8.282,2.12,1.157,.184,m.vault);
    for (let j=-2;j<=2;j++) box(i*2.646,33.344+j*.173,-8.178,2.167,.076,.122,m.roof);
  }
}

function roof(k: Kit) {
  const { g, plan, m, face, box } = k;
  // The hall's glass ceiling is sheltered by a light court. Its exact
  // outline, roof plant and openings beyond the photographed side bays
  // are estimates. They stay inside the mapped building.
  const points = plan.slice();
  points[2] = planPoint(face,-k.half,-1.925);
  points[3] = planPoint(face,k.half,-1.925);
  const ring = [points.at(-1)!,...points,points[0]];
  const core = points.map((_,i)=>offsetPoint(ring,i+1,-.807));
  // Preserve the caps and all five other faces of the original core.
  // Only the two triangles across the centre entrance need a notch.
  const backing = new ExtrudeGeometry(shanghaiShape({points:core}), {
    depth:roofY+.209, bevelEnabled:false, steps:1,
  }).rotateX(-Math.PI/2);
  const p = backing.getAttribute('position'), keep:number[] = [];
  const [nx,,nz] = face(0,0,1);
  const depth = core[2][0]*nx+core[2][1]*nz;
  const east = (i:number) => Math.abs(p.getX(i)*nx+p.getZ(i)*nz-depth)<.0001;
  for (let i=0;i<p.count;i+=3) if (!east(i)||!east(i+1)||!east(i+2)) keep.push(i,i+1,i+2);
  if (p.count-keep.length!==6) throw Error('Check the east return of Bund 24');
  g.add(backing.setIndex(keep),m.returnWall,[0,-.209,0]);
  const a = planPoint(face,-1.185,depth), b = planPoint(face,1.185,depth);
  wall(g,[core[3],b],-.209,roofY,m.returnWall,undefined,false);
  wall(g,[b,a],3.78,roofY,m.returnWall,undefined,false);
  wall(g,[a,core[2]],-.209,roofY,m.returnWall,undefined,false);
  g.extrude({points:core},roofY-.027,.094,m.roof);
  rooflight(k);
  // Set-back service housings and risers stay below the central parapet.
  for (const [x,z,w,d,h] of [[-2.33,-48.719,13.19,8.376,2.351],[17.02,-55.4,12.751,9.024,2.222]]) {
    box(x,32.18+h/2,z,w,h,d,m.returnWall);
    box(x,32.234+h,z,w+.351,.262,d+.433,m.roof);
    for (const s of directions) {
      box(x+s*w*.218,32.171+h*.514,z+d/2,w*.306,h*.58,.132,m.vault);
      for(let j=-2;j<=2;j++) box(x+s*w*.218,32.171+h*(.514+.089*j),z+d/2+.091,
        w*.319,.074,.118,m.roof);
    }
  }
  for (const [x,z] of [[-4.34,-57.672],[-.312,-57.672],[3.716,-57.672],[23.441,-41.058]]) {
    box(x,32.768,z,2.617,1.217,2.743,m.ash);
    box(x,33.382,z,2.771,.162,2.909,m.roof);
    box(x,33.466,z,2.171,.091,2.213,m.vault);
    for (let i=-5;i<=5;i++) box(x+i*.193,33.522,z,.072,.054,2.254,m.roof);
  }
  for (const s of directions) {
    const x=s*11.162;
    box(x,32.421,-30.515,.282,.264,52.024,m.roof);
    box(x*.855,32.339,-4.447,3.575,.114,.212,m.ash);
    for (let j=0;j<9;j++) box(x,32.364,-7.774-j*5.704,.727,.187,.417,m.ash);
    box(s*8.55,32.441,-29.073,.071,.076,32.17,m.alloy);
  }
  for(let i=0;i<4;i++) {
    const z=-38.003-2.816*i;
    box(15.88,33.128,z,5.112,1.742,1.763,m.ash);
    box(15.88,34.003,z,5.23,.189,1.929,m.roof);
    box(15.88,33.292,z+.881,4.694,1.167,.088,m.vault);
    for (let j=-3;j<=3;j++) box(15.88,33.27+j*.154,z+.962,4.761,.058,.132,m.roof);
  }
  // Flat inspection route from the head house to the western access shed.
  for(let i=0;i<22;i++) box(-9.124,32.271,-9.638-1.486*i,1.424,.069,1.445,m.ash);
}

function alleyGate(k: Kit) {
  const { m, box, span, bar, half } = k;
  const z = -1.69;
  span(half+.196,.409,-.133,2.479,z-.213,z+.213,m.rough);
  box(half+.192,2.489,z,.457,.154,.473,m.carved);
  span(half+1.192,1.592,.091,1.169,z-.048,z+.046,m.iron);
  for (const y of [1.211,2.103]) box(half+1.196,y,z,1.61,.09,.094,m.iron);
  for (let i=0;i<10;i++) box(half+.448+.166*i,1.636,z,.048,1.262,.048,m.iron);
  bar([half+.42,2.138,z],[half+1.99,1.194,z],.053,m.iron);
}

export function rearWings(k: Kit) {
  roof(k);
  sideWall(k,0,[2.93,7.18,11.576,15.761,20.369,24.522,29.788,33.927,38.013,42.048]);
  sideWall(k,1,[3.521,9.129,14.737,19.502,24.079,28.526,33.191,38.367,43.49,48.358,53.29,58.81,63.911,69.311]);
  sideWall(k,3,[3.414,8.218,13.063,17.946,22.918,28.137]);
  sideWall(k,4,[2.997,8.227,13.726]);
  sideWall(k,5,[2.888,7.672,12.394,17.935,22.696,27.309,32.585,37.364]);
  alleyGate(k);
}
