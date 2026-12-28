import * as THREE from 'three';
import { avenueTree } from './space-shanghai-avenue';
import { front, length, localFace, roundedPlan, type Plan } from './space-shanghai-block';
import { ground, pair, pi, type Marine } from './space-shanghai-marine-tower-kit';
import type { Vec3 } from './space-state';

export function plant(k:Marine,x:number,y:number,z:number,h:number,flower=false) {
  const {m,drum}=k;
  const clay=flower?m.white:m.basalt;
  drum(clay,x,y+.161*h,z,.19*h,.322*h,.142*h,10);
  drum(clay,x,y+.301*h,z,.211*h,.034*h,.21*h,10);
  drum(m.walnut,x,y+.326*h,z,.175*h,.014*h,.174*h,9);
  for(let i=0;i<16;i++) {
    const t=2.4*i+x,c=Math.cos(t),s=Math.sin(t);
    const r=.45-.012*i, tip=.422+.031*i;
    const p=(d:number,l:number,w=0):Vec3=>[
      x+h*(d*c-w*s),y+h*l,z+h*(d*s+w*c),
    ];
    const b=i%4===1?m.bud:m.leaf;
    const centre=p(r*.61,tip+.106);
    for(const side of pair) {
      const edge=p(r*.53,tip+.039,.085*side);
      b.triangle(p(.054,.318),edge,centre);
      b.triangle(edge,p(r,tip-.084),centre);
    }
    if (flower&&i%5===1) {
      const head=p(r*.58,.937+.03*Math.sin(i));
      m.leaf.strut(p(0,.324),head,h*.012);
      m.enamel.quad(head,p(.205,1.026,-.073),p(.241,1.107),p(.205,1.026,.073));
      m.gold.strut(head,p(.274,1.046),h*.014);
    }
  }
}

// Cycads frame the main doors. Each dark leaf is a curved, folded
// ribbon, with the outer fronds bending back toward the planter.
function palm(k:Marine,x:number,y:number,z:number,h:number,pot=false) {
  const {m,drum}=k;
  const base=pot?y+.365:y;
  if(pot) {
    drum(m.basalt,x,y+.181,z,.326,.362,.244,9);
    drum(m.walnut,x,base,z,.307,.023,.308,10);
    for(let j=0;j<6;j++) {
      const a=j*pi/3;
      m.metal.chain([[x+.334*Math.cos(a),base,z+.334*Math.sin(a)],
        [x+.394*Math.cos(a+.52),y+.152,z+.394*Math.sin(a+.52)],
        [x+.334*Math.cos(a+1.047),base,z+.334*Math.sin(a+1.047)]],.011);
    }
  }
  drum(m.walnut,x,base+.152*h,z,.102*h,.312*h,.135*h,8);
  for(let i=0;i<15;i++) {
    const theta=2.4*i+x,s=Math.sin(theta),c=Math.cos(theta);
    // The two potted specimens are upright so the side ramp stays clear.
    const reach=(.835-.033*i)*(pot?.677:1),lean=.354+.041*i;
    const p=(j:number,d:number):Vec3=>{
      const t=j/5, w=d*h*(j===0||j===5?.004:.092*Math.sin(t*pi)), r=t*reach*h;
      const lift=.189+lean*t+(.353-.014*i)*Math.sin(pi*t)-(.274-.013*i)*t*t;
      return [x+c*r+s*w,base+h*(lift-.051*Math.abs(d)),z+s*r-c*w];
    };
    const b=i===7||i===11||i===13?m.bud:m.leaf;
    for(let j=0;j<5;j++) for(const d of pair)
      b.quad(p(j,0),p(j+1,0),p(j+1,d),p(j,d));
  }
}

export function ficus(k:Marine,x:number,y:number,z:number,h:number) {
  const {m,g,drum}=k;
  drum(m.walnut,x,y+h*.068,z,.201*h,.136*h,.16*h,12);
  for(let j=0;j<9;j++) {
    const a=2*pi*j/9,c=Math.cos(a),s=Math.sin(a);
    m.walnut.chain([[x+h*.145*c,y+h*.142,z+h*.145*s],
      [x+h*(.082*c-.026*s),y+h*.202,z+h*(.082*s+.026*c)],
      [x+h*.017*c,y+h*.332,z+h*.017*s]],.021*h);
  }
  drum(m.bronze,x,y+h*.126,z,.204*h,.018*h,.21*h,12);
  drum(m.leaf,x,y+h*.14,z,.173*h,.017*h,.172*h,12);
  for(let j=0;j<4;j++) {
    const s=Math.cos(j*1.87),c=Math.sin(j*1.87);
    const root:Vec3=[x+h*.102*s,y+.097*h,z+h*.102*c];
    const elbow:Vec3=[x-h*.027*c,y+.342*h,z+h*.029*s];
    m.walnut.strut(root,elbow,.043*h,6);
    const top:Vec3=[x+h*.137*s,y+h*(.41+.143*j),z+h*.122*c];
    m.walnut.strut(elbow,top,.021*h,5);
    const geo=new THREE.IcosahedronGeometry(1,1);
    g.add(geo.scale(h*.179,h*.126,h*.169),m.leaf.material,top);
    // Spread the leaf blades in a spiral over each clipped canopy. Vary
    // both inclination and reach so the edges read as individual leaves.
    for(let i=0;i<82;i++) {
      const t=i*2.4+j,cx=Math.cos(t),sz=Math.sin(t),v=(i+.5)/41-1;
      const r=.175*Math.sqrt(1-v*v),h2=.119*v;
      const a=(stretch:number,dy:number,across:number):Vec3=>[
        top[0]+h*(cx*r*stretch-sz*across),top[1]+h*(h2*stretch+dy),top[2]+h*(sz*r*stretch+cx*across),
      ];
      const pitch=.015+.023*Math.sin(i*5.13+z);
      const length=1.18+.137*Math.cos(i*.89+x);
      (i%5||v<-.45?m.leaf:m.bud).quad(
        a(.873,-.019,0),a(1.052,pitch*.677,-.024),a(length,pitch-.019,0),a(1.057,pitch*.811,.019));
    }
  }
}

// The small steel globe stands to the left of the prow. The meridians
// and five parallels are open, with the CSSC letters on a separate carrier.
function globe(k:Marine) {
  const {m,drum,box,text}=k;
  const x=-6.15,z=35.41,y=3.583,r=1.492;
  const f=localFace(x,z,0);
  box(m.basalt,x,ground+.123,z,3.24,.25,2.616);
  box(m.granite,x,.529,z,2.898,.14,2.346);
  // Flared, polished stone pedestal with a square bronze reveal.
  const plinth:Plan=[[1,1],[-1,1],[-1,-1],[1,-1]];
  const corner=(i:number,cap:boolean):Vec3=>{
    const [u,v]=plinth[i%4];
    return [x+u*(cap?.684:.96),cap?1.98:.59,z+v*(cap?.676:.916)];
  };
  for(let i=0;i<4;i++) {
    m.basalt.quad(corner(i,false),corner(i,true),corner(i+1,true),corner(i+1,false));
    m.bronze.strut(corner(i,false),corner(i,true),.014);
  }
  box(m.basalt,x,1.983,z,1.441,.092,1.422);
  box(m.bronze,x,.626,z,1.942,.036,1.855);
  for(const d of [-.57,.57])
    m.bronze.strut([x+d,.705,z+.902],[x+d,1.922,z+.69],.018);
  for(const [h,d] of [[.705,.902],[1.922,.69]]) box(m.bronze,x,h,z+d,1.146,.019,.016);
  drum(m.metal,x,2.03,z,.526,.119,.51,16);
  const p=(theta:number,phi:number):Vec3=>[
    x+r*Math.cos(theta)*Math.cos(phi),y+r*Math.sin(phi),z+r*Math.sin(theta)*Math.cos(phi),
  ];
  for(let j=0;j<12;j++) {
    const line=Array.from({length:17},(_,i)=>p(j*pi/6,(i-8)*pi/16));
    m.metal.chain(line,.032);
  }
  for(let j=-2;j<=2;j++) {
    const line=Array.from({length:24},(_,i)=>p(i*pi/12,j*pi/6));
    m.metal.chain(line,j===0?.063:.035,4,true);
  }
  for(const dy of [-.203,.192]) {
    m.mullion.strut(f(-1.672,y+dy,1.464),f(1.672,y+dy,1.464),.063);
    for (const u of [-.748,.748]) m.mullion.strut(f(u,y+dy,1.251),f(u,y+dy,1.474),.061);
  }
  text(m.metal,f,'CSSC',[0,y,1.502],3.47,.707,.125);
}

function border(k:Marine,points:Plan,trees:number[][]) {
  const {m,bar,slab,g}=k;
  slab(m.basalt,points,ground-.038,ground+.184);
  slab(m.leaf,points,ground+.1845,ground+.254);
  points.forEach((a,i)=>{
    const b=points[(i+1)%points.length];
    bar(m.granite,front(a,b),0,ground+.229,0,length(a,b)+.018,.124,.154);
  });
  for(const [x,z,h,w,kind] of trees) {
    avenueTree(g,[x,ground+.256,z,h*.25,h*.75,w,w*.82,.24*x,kind],m.walnut.material,m.foliage.material);
  }
}

export function marineCourt(k:Marine) {
  const {m,slab,box,g,drum}=k;
  // Keep the inner circulation route (OSM footway 958766057) clear.
  // The rear drop-off and paved return lie inside the Yinzhou Street lanes.
  const yard:Plan=[
    [-39.19,2.24],[-17.28,-27.4],[13.295,-27.4],[39.02,-.85],
    [22.73,16.24],[12.11,25.39],[0,27.34],[-12.35,25.31],[-23.49,17.715],
  ];
  slab(m.court,yard,.001,ground);
  // The path bends around the planted prow before it meets the intersection.
  const triangle:Plan=[[-31.93,42.18],[-19.795,26.97],[-13.178,30.01],[-.02,32.015],
    [13.342,29.43],[25.07,22.45],[33.562,30.35],[19.336,46.28],[-13.08,46.36],[-24.176,45.51]];
  slab(m.court,triangle,.001,ground);
  // One flush crossing down to the existing footway and back to the
  // planted court. Both falls stay within the width of the paving.
  slab(m.court,[[-1.94,26.81],[1.94,26.81],[1.94,32.41],[-1.94,32.41]],.002,.062);
  for(const s of pair) {
    const a=s<0?27.19:31.911,b=s<0?28.62:30.481;
    m.court.quad([-s*1.94,ground-.001,a],[s*1.94,ground-.001,a],
      [s*1.94,.062,b],[-s*1.94,.062,b]);
    for(const x of [-1.94,1.94]) {
      m.basalt.triangle([x,ground-.001,a],[x,.062,b],[x,.062,a]);
      m.metal.strut([x,ground-.005,a],[x,.062,b],.027);
    }
  }
  border(k,[[-26.71,41.17],[-18.37,29.1],[-11.283,32.21],[-4.3,33.651],[-4.02,41.809],[-15.78,43.95]],
    [[-17.65,34.29,7.61,2.318,5],[-22.43,39.81,4.37,1.33,1]]);
  border(k,[[4.32,41.74],[4.283,33.76],[14.452,31.179],[24.349,25.46],[29.413,31.11],[18.55,43.74]],
    [[15.81,34.43,8.52,2.32,5],[23.629,31.73,6.317,1.82,2]]);
  globe(k);
  for(const s of pair) {
    for(let j=0;j<8;j++) {
      const x=s*(6.905+j*1.853), z=40.15-.023*(x*x-92);
      const h=.514+.127*Math.cos(1.723*j);
      g.add(new THREE.IcosahedronGeometry(1,1).scale(1.409,h,.939),
        j%3===0?m.bud.material:m.leaf.material,[x,ground+.551,z]);
    }
    for(let j=0;j<20;j++) {
      const x=s*(6.27+j*.752),z=38.768-.025*(x*x-85)+.279*Math.cos(j);
      const h=.41+.199*Math.abs(Math.sin(1.423*j));
      g.add(new THREE.IcosahedronGeometry(1,0).scale(.82,h,.774),
        j%5?m.leaf.material:m.bud.material,[x,ground+.497,z]);
    }
    for(const u of [11.061,16.666]) {
      const z=35.742-.022*(u*u-108);
      avenueTree(g,[s*u,ground+.249,z,.762,2.153,1.31,1.14,u,1],m.walnut.material,m.foliage.material);
    }
    const pad=roundedPlan(localFace(10.289*s,-20.381,0),2.447,2.251,3.7,16);
    border(k,pad,[[10.246*s,-20.397,4.863,1.324,1]]);
    palm(k,s*5.459,.731,-19.117,1.102,true);
    box(m.basalt,10.496*s,ground+.121,-16.942,4.147,.242,1.847);
    box(m.leaf,10.496*s,ground+.258,-16.942,3.914,.061,1.608);
    palm(k,s*9.51,ground+.279,-16.892,1.274);
    palm(k,s*11.49,ground+.279,-16.96,1.591);
    plant(k,s*14.511,ground,-15.93,1.687);
    for(const u of [3.94,8.01,11.977]) {
      const z=-24.94;
      drum(m.metal,u*s,ground+.363,z,.085,.726,.105,8);
      drum(m.mullion,u*s,ground+.636,z,.096,.093,.096,8);
      drum(m.lamp,u*s,ground+.724,z,.082,.057,.082,8);
    }
    for(const j of [0,1,2]) {
      const a=s*(21.85+j*2.127),z=15.194-j*2.22;
      box(m.basalt,a,.348,z,.554,.277,.562);
      drum(m.metal,a,4.13,z,.034,7.448+j*.23,.084,8);
      drum(m.gold,a,7.892+j*.115,z,.095,.145,.095,8);
    }
  }
  drum(m.enamel,7.728,.643,-16.816,.068,.861,.069,9);
  drum(m.enamel,7.728,1.105,-16.816,.081,.081,.094,9);
  m.enamel.strut([7.496,1.042,-16.816],[7.96,1.042,-16.816],.119,8);
  for(const x of [7.496,7.96])
    m.metal.strut([x-.029,1.042,-16.816],[x+.029,1.042,-16.816],.143,8);
  // Three steel drain runs and two inset strips guide the accessible route.
  for(const a of [-13.61,-8.167,8.224,13.563])
    box(m.basalt,a,.214,-22.39,.068,.012,8.335);
  for(const z of [-25.527,-25.603,-25.679]) box(m.mullion,0,.213,z,26.55,.009,.034);
}
