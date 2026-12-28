import * as THREE from 'three';
import { front, length, onFace, scaled, sides, type Face, type Plan } from './space-shanghai-block';
import { base, centre, east, floor, lantern, office, officeRow, pair, rows, shaft, shoulder, type Bright } from './space-shanghai-bund-bright-kit';

export function bankName(k: Bright, f: Face, x: number, y: number, z: number, scale: number) {
  const { m, sign, rect, g } = k;
  sign(m.signs,f,'ICBC',[x-7.65*scale,y,z],4.86*scale,1.44*scale,.138*scale);
  sign(m.signs,f,'中国工商银行',[x+3.955*scale,y,z],11.92*scale,1.625*scale,.134*scale);
  // Raised channel letters share two rails. Return the stanchions into
  // the stone piers instead of spanning the lower arched openings.
  for (const s of pair) {
    const h=y+s*.416*scale;
    rect(m.shadow,f,x,h,z-.064,20.06*scale,.047*scale,.149);
  }
  for (const i of [-9.46,-5.91,-3.69,3.69,5.91,9.46]) {
    const u=x+i*scale;
    m.bronze.strut(f(u,y-.454*scale,z-.091),f(u,y+.454*scale,z-.091),.079);
    m.bronze.strut(f(u,y-.42*scale,-.255),f(u,y-.42*scale,z-.093),.091);
    m.bronze.strut(f(u,y+.118*scale,-.264),f(u,y+.416*scale,z-.084),.083);
  }
  const cx = x-3.62*scale;
  onFace(g,f,new THREE.RingGeometry(.934*scale,1.194*scale,32).translate(cx,y,z+.141*scale),
    m.vermilion.material);
  for (const s of pair) {
    rect(m.vermilion,f,cx,y+s*.482*scale,z+.073*scale,1.513*scale,.218*scale,.168*scale);
    rect(m.vermilion,f,cx+s*.48*scale,y,z+.075*scale,.227*scale,.911*scale,.17*scale);
    rect(m.vermilion,f,cx+s*.823*scale,y,z+.068*scale,.579*scale,.204*scale,.152*scale);
  }
}

// Single sheet per opaque strip. The opening has a stone head, a recessed
// metal sill and deep jambs. The furnished storey has no opaque outer glass.
function windowStack(k: Bright, f: Face, u: number, w: number, count: number, column: number, n: number) {
  const { m, pane } = k;
  const lo = u-w/2, hi = u+w/2;
  const top = floor(n);
  const lining = (a: number,b: number) => {
    k.rect(m.white,f,(a+b)/2,office+1.358,-.204,b-a+.017,2.748,.297);
  };
  if (!count) {
    pane(m.facing,f,lo,hi,base,top,0);
    lining(lo,hi);
    return;
  }
  const span = (w-.66)/count, glass = Math.min(1.42,span*.634);
  let start = lo;
  for (let i=0; i<count; i++) {
    const mid = lo+.33+span*(i+.5);
    const a = mid-glass/2, b = mid+glass/2;
    pane(m.facing,f,start,a,base,top,0);
    lining(start,a);
    for (const edge of [a,b]) {
      m.shadow.quad(f(edge,base,0), f(edge,top,0), f(edge,top,-.254), f(edge,base,-.254));
    }
    start = b;
    for (let j=0; j<n; j++) {
      const bottom = floor(j), y = bottom+.746, head = bottom+2.544;
      const next = floor(j+1);
      const material = j===officeRow ? m.clear : m.window;
      // Each strip spans one independent office bay. Offset the pane
      // address to prevent the same bank of blinds repeating on all sides.
      pane(material,f,a,b,y,head,-.228,column+i*3,j+4*((column+i*3)%7)+21);
      if (j!==officeRow && (i*13+j*7+column*3)%11<3) {
        pane(m.cove,f,mid-.243,mid+.243,head-.159,head-.082,-.181);
      }
      const sill = j===0 ? base : floor(j-1)+2.544;
      pane(m.sill,f,a,b,sill,y,-.071);
      m.silver.quad(f(a,y,-.256),f(a,y,-.016),f(b,y,-.016),f(b,y,-.256));
      m.shadow.quad(f(a,head,-.259),f(a,head,-.07),f(b,head,-.07),f(b,head,-.259));
      pane(m.bronze,f,a,b,y,y+.086,-.204);
      pane(m.bronze,f,a,b,head-.072,head,-.204);
      if (j===n-1) pane(m.sill,f,a,b,head,next,-.071);
      if (j===12) {
        pane(m.facing,f,a,b,head+.197,next-.211,-.021);
        pane(m.shadow,f,a,b,next-.206,next-.118,-.047);
      }
      if (j===officeRow) {
        k.rect(m.white,f,mid,bottom+.357,-.284,glass+.145,.714,.229);
        k.rect(m.linen,f,mid,bottom+.734,-.344,glass+.17,.042,.289);
        for (const x of [a,b]) k.rect(m.bronze,f,x,bottom+1.64,-.227,.069,1.83,.067);
      }
    }
  }
  pane(m.facing,f,start,hi,base,top,0);
  lining(start,hi);
  k.rect(m.white,f,u,office+2.64,-.247,w,.232,.256);
}

// Four taller bays sit inside each of the upper pilaster screens. The short
// side walls end a storey earlier and the north-east return is blue glass.
function attic(k: Bright) {
  const { m, rect, shape, pane } = k;
  const parapet = scaled(shaft,.987,centre);
  shape(m.shadow,scaled(shaft,1.007,centre),shoulder-.009,.202);
  shape(m.trim,scaled(shaft,1.029,centre),shoulder+.187,.283);
  shape(m.shadow,parapet,lantern-4.037,.277);
  sides(parapet,(a,b,index,w)=>{
    const f = front(a,b);
    if (index===2 || index===3 || index===4) return;
    const main = [0,6,7,13].includes(index);
    const h = lantern-4.03;
    if (!main) {
      pane(m.facing,f,-w/2,w/2,shoulder+.442,h,0);
      return;
    }
    const signFace = index===0 || index===6;
    const slide = index===0 ? 2.12 : index===6 ? -2.12 : index===7 ? 2.12 : -2.12;
    const span = 11.62;
    const l = slide-span/2, r = slide+span/2;
    for (const s of pair) {
      const left = s===1?r:-w/2, right = s===1?w/2:l;
      const wing = (left+right)*.5;
      if (signFace && right-left>6) {
        pane(m.blue,f,left,right,shoulder+.45,h,.061,24*index,1,6,3);
        for (let j=1;j<6;j++) {
          const u = left+(right-left)*j/6;
          m.silver.strut(f(u,shoulder+.46,.121),f(u,h,.121),.082);
        }
      } else {
        pane(m.facing,f,left,right,shoulder+.45,h,-.196);
        for (const x of [left,right]) {
          m.facing.quad(f(x,shoulder+.439,-.213),f(x,h,-.213),f(x,h,.041),f(x,shoulder+.439,.041));
        }
        for (let i=0;i<3;i++)
          pane(m.window,f,wing-.69,wing+.69,shoulder+i*3.11+.97,shoulder+i*3.11+2.68,-.182,36+index,i);
      }
      rect(m.trim,f,wing,h-.14,.025,right-left+.06,.314,.877);
      // Set-back maintenance rail around each projecting shoulder.
      m.bronze.strut(f(left,h+1.126,-.324),f(right,h+1.126,-.324),.068);
      m.bronze.strut(f(left,h+.777,-.324),f(right,h+.777,-.324),.043);
      const bays=Math.ceil((right-left)/1.46);
      for (let j=0;j<bays;j++) {
        const u=left+(j+.5)*(right-left)/bays;
        m.bronze.strut(f(u,h+.149,-.324),f(u,h+1.132,-.324),.057);
      }
    }
    for (let j=0;j<4;j++) {
      const x = l+(j+.5)*span/4;
      pane(m.blue,f,x-.652,x+.652,shoulder+.442,lantern-.765,-.108,80+index,j,1,4);
      for (let i=1;i<4;i++) rect(m.bronze,f,x,shoulder+i*3.1+.379,-.049,1.356,.104,.089);
    }
    for (let j=0;j<5;j++) {
      const width = j===0 || j===4 ? .813 : span/4-1.302;
      const x = l+j*span/4+(j===0?.384:j===4?-.384:0);
      rect(m.limestone,f,x,(shoulder+lantern)/2,.005,width,lantern-shoulder-.46,.624);
      if (j>0 && j<4) for (const d of [-.47,0,.47]) {
        m.trim.strut(f(x+d,shoulder+.69,.331), f(x+d,lantern-1.154,.331),.066);
      }
    }
    rect(m.facing,f,slide,lantern-.631,.029,span+.177,.996,.948);
    rect(m.trim,f,slide,lantern-.279,.033,span+.664,.281,1.298);
    rect(m.shadow,f,slide,lantern-.072,.02,span+.865,.136,1.51);
    if (signFace) bankName(k,f,0,shoulder+1.74,.944,.995);
  });
  // The central deck is set back to leave a catwalk under the glass arches.
  const drum: Plan = Array.from({length:6},(_,i)=>{
    const a = i*Math.PI/3;
    return [centre[0]+13.64*Math.cos(a),centre[1]+13.64*Math.sin(a)];
  });
  shape(m.shadow,drum,lantern-4.01,3.901);
  shape(m.sill,scaled(drum,1.029,centre),lantern-.118,.149);
  sides(drum,(a,b,i,w)=>{
    const f=front(a,b), top=lantern-.122, low=lantern-3.761;
    pane(m.blue,f,-w/2,w/2,low,top,.057,50+i,3,8,2);
    for (let j=0;j<8;j++) {
      const u=w*(j/8-.5);
      m.silver.strut(f(u,low,.091),f(u,top,.091),.095);
      m.bronze.strut(f(u+.048,low,.093),f(u+.048,low+.931,.093),.13);
    }
    for (const h of [low+.751,low+1.161,low+2.618])
      m.bronze.strut(f(-w/2,h,.093),f(w/2,h,.093),.094);
    m.ice.strut(f(-w/2,top-.046,.197),f(w/2,top-.046,.197),.069);
  });
  for (let i=2;i<5;i++) {
    const a = shaft[i], b = shaft[i+1];
    const f = front(a,b), w = length(a,b);
    const lo = floor(20), top = lantern-3.266;
    pane(m.blue,f,-w/2,w/2,lo,top,.073,56+3*i,1,3,5);
    for (let j=0;j<3;j++) {
      const x = -w/2+j*w/3;
      m.silver.strut(f(x,lo,.123),f(x,top,.123),.081);
    }
    for (let j=1;j<=5;j++) {
      rect(m.bronze,f,0,lo+(top-lo)*j/5,.12,w,.079,.068);
    }
    rect(m.sill,f,0,lo-.089,.128,w,.224,.42);
    rect(m.trim,f,0,top+.039,.091,w,.152,.428);
  }
  const nose = shaft.slice(2,6);
  const cap: [number,number] = [27.55,-11.46];
  const roof = scaled(nose,.581,cap);
  sides(nose, (a,b,index,w)=>{
    const f = front(a,b);
    const lo = lantern-3.19, top = lantern-1.74;
    const u = roof[index], v = roof[(index+1)%roof.length];
    m.blue.quad([a[0],lo,a[1]],[u[0],top,u[1]],[v[0],top,v[1]],[b[0],lo,b[1]],0,0,3,1);
    if (index===3) pane(m.blue,f,-w/2,w/2,lantern-4.01,lo,0,1,1,5,1);
  });
  shape(m.bronze,roof,lantern-1.757,.162);
}

export function brightTower(k: Bright) {
  const { m, shape } = k;
  k.slab(m.fabric,scaled(shaft,.991,centre),office,.178,[[east,-10.67,10.78,-10.591,-.36]]);
  shape(m.white,scaled(shaft,.991,centre),office+2.731,.124);
  sides(shaft,(a,b,index,w)=>{
    const f = front(a,b);
    const count = [0,6,7,13].includes(index) ? 9 : [2,3,4,9,11].includes(index) ? 1 : 0;
    const n = index>=2 && index<=4 ? 20 : rows;
    windowStack(k,f,0,w,count,16*index,n);
    if (count===9) {
      for (let i=0;i<9;i++) {
        const u = (i-4)*(w-.66)/9;
        for (const s of pair) {
          const x = u+s*.73;
          k.pane(m.shadow,f,x-.028,x+.028,base,shoulder,-.047);
        }
        // Brackets at the foot of the piers carry the facade uplights.
        k.rect(m.bronze,f,u,base+.062,.177,.353,.159,.451);
        k.rect(m.lamp,f,u,base+.159,.25,.236,.041,.167);
      }
    }
  });
  attic(k);
}
