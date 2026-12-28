import * as THREE from 'three';
import { localFace, panel, type Face, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { entranceZ, facade, facing, ground, line, roof, southZ, tau, upper, type Museum } from './space-shanghai-expo-pingpong-kit';
import { museumMarks, sign } from './space-shanghai-expo-pingpong-type';

const west = -20.25, east = 20.31, north = -27.86;
const radius = 6.65, cx = east-radius;
const angle = -facing, cos = Math.cos(angle);
const tangent = cx+radius*Math.sin(angle);
const cz = southZ(tangent)-radius*cos;
const shoulder = 10.27;
const front: Face = localFace(0,southZ(0),facing);
const side: Face = localFace(east,0,-Math.PI/2);
const round = (t:number, y:number, offset=0): Vec3 => {
  const a=angle+t*(Math.PI/2-angle);
  return [cx+(radius+offset)*Math.sin(a), y, cz+(radius+offset)*Math.cos(a)];
};
const arc = (y:number, out=0) => line(10,t=>round(t,y,out));
const frontStart = west/cos, frontEnd = tangent/cos;
const eastStart = -cz, eastEnd = -north;
const soffit = upper-.86;

// Reading the aperture clusters from south and southeast photographs.
// Coordinates are metres along the tangent of each elevation. Each circular
// rebate goes through the skin and terminates in a coloured, recessed pane.
type Eye = [u:number, fraction:number, radius:number, colour:number];
const southEyes: Eye[][] = [
  [[-14.3,.872,.178,1],[-11.6,.68,.235,0],[-8.4,.81,.27,2],[-6.8,.26,.155,1],[-5.15,.34,.16,3],[-3.06,.78,.163,0]],
  [[-19.4,.68,.35,0],[-18.1,.8,.32,3],[-15.5,.48,.27,1],[-12.4,.62,.39,0],[-10.5,.45,.42,3],[-9.1,.6,.22,1],[-7.3,.45,.315,2],[-6.1,.41,.31,3],[-4.2,.48,.27,0],[-.8,.65,.23,2]],
  [[-19.15,.42,.31,3],[-16.3,.28,.245,1],[-13.7,.55,.23,2],[-11.7,.39,.3,1],[-10.1,.78,.185,0],[-8.25,.46,.39,3],[-5.73,.6,.31,2],[-3.9,.67,.16,1],[-.55,.42,.17,3]],
  [[-19.88,.33,.23,0],[-18.3,.27,.31,3],[-15.31,.72,.25,1],[-9.96,.29,.275,2],[-7.63,.52,.18,0],[-5.92,.73,.27,3],[-4.24,.28,.18,2],[-2.2,.71,.16,3]],
];
const eastEyes: Eye[][] = [
  [[7.7,.71,.18,0],[9.8,.24,.17,2],[11.2,.58,.26,1],[14.1,.56,.34,0],[15.63,.37,.29,3],[18.3,.31,.34,1],[20.93,.77,.27,0]],
  [[4.82,.66,.19,2],[7.28,.51,.23,3],[10.84,.56,.335,0],[14.51,.41,.25,1],[16.19,.36,.26,0],[18.57,.71,.37,3],[21.7,.28,.21,0]],
  [[3.76,.71,.19,0],[5.18,.42,.21,3],[8.67,.63,.275,2],[11.32,.32,.24,1],[13.55,.46,.25,2],[18.15,.29,.37,0],[21.04,.63,.27,3]],
  [[7.9,.36,.19,0],[10.23,.54,.18,2],[12.1,.3,.25,3],[15.46,.69,.275,0],[17.9,.58,.22,1]],
];

function pierced(s: Museum, f: Face, corners: Plan, holes: Eye[], at: number) {
  const {m,tri,quad}=s;
  const colour=[m.blue,m.red,m.gold,m.green];
  const rim=corners.map(([u,y])=>new THREE.Vector2(u,y));
  const stops=holes.map(([u,y,r,k])=>{
    const points: THREE.Vector2[]=[];
    const n=r>.24?16:12;
    for(let j=0;j<n;j++) points.push(new THREE.Vector2(u+r*Math.cos(tau*j/n),y+r*Math.sin(tau*j/n)));
    for(let j=0;j<n;j++) {
      const a=points[j], b=points[(j+1)%n];
      const lo=f(a.x,a.y,at-.168), hi=f(b.x,b.y,at-.168);
      quad(m.slate,f(a.x,a.y,at),f(b.x,b.y,at),hi,lo);
      tri(colour[k],lo,hi,f(u,y,at-.168));
    }
    return points;
  });
  const points=[...rim,...stops.flat()].map(({x,y})=>f(x,y,at));
  for(const [i,j,k] of THREE.ShapeUtils.triangulateShape(rim,stops)) tri(m.shell,points[i],points[j],points[k]);
}

function metalSkin(s:Museum) {
  const {m,strip,plane,quad,beam}=s;
  const limit=(y:number)=>Math.max(frontStart,((13.06-y)/.229-20.25)/cos);
  const edge=(y:number, out:number):Vec3[]=>[
    front(limit(y),y,out), ...arc(y,out), side(eastEnd,y,out),
    [east+out,y,north-out], [west-out,y,north-out], [west-out,y,southZ(west)+out],
  ];
  // Each band overhangs the one below by 80 mm. Bend the soffit around
  // the corner rather than applying straight seams through the balcony.
  for(let row=0;row<4;row++) {
    const h=(roof-shoulder)/4, y=shoulder+row*h, depth=row*.08;
    const base=y+(row ? .107 : 0), top=y+h;
    const rowEyes=(a:Eye[]):Eye[]=>a.map(([x,t,r,col])=>[x,base+t*(top-base),r,col]);
    pierced(s,front,[[limit(base),base],[frontEnd,base],[frontEnd,top],[limit(top),top]],rowEyes(southEyes[row]),depth);
    pierced(s,side,[[eastStart,base],[eastEnd,base],[eastEnd,top],[eastStart,top]],rowEyes(eastEyes[row]),depth);
    strip(m.shell,arc(base,depth),arc(top,depth));
    const [a,b,d]=[edge(base,depth),edge(top,depth),edge(base,depth-.22)];
    const end=a.length-4;
    // North and west are largely blind service faces.
    const p=a.at(-1)!,q=b.at(-1)!;
    const back0=a.at(-2)!, back1=b.at(-2)!;
    const r:Vec3=[east+depth,base,north-depth], t:Vec3=[east+depth,top,north-depth];
    quad(m.shell,r,back0,back1,t);
    quad(m.shell,back0,p,q,back1);
    if(row) {
      if(row>1) quad(m.shell,p,a[0],b[0],q);
      else quad(m.shell,p,front(frontStart,base,depth),b[0],q);
      quad(m.shell,a[end],r,t,b[end]);
    }
    if(row>0) {
      const reveal=(z:number,o:number)=>[front(limit(z),z,o),...arc(z,o),side(eastEnd,z,o)];
      strip(m.dark,reveal(y,depth-.14),reveal(base,depth-.14));
      strip(m.steel,reveal(base,depth-.14),a.slice(0,end+1));
      strip(m.steel,reveal(y,depth-.08),reveal(y,depth-.14));
      for(const z of [p,back0,r]) {
        const pred=z===r?back0:z===back0?p:z;
        if(pred!==z) quad(m.slate,[z[0],y,z[2]],[pred[0],y,pred[2]],pred,z);
      }
      // Narrow dark returns behind the two end joints.
      if(row>1) beam(m.dark,[p[0],y+.05,p[2]],[a[0][0],y+.05,a[0][2]],.102);
      beam(m.dark,[r[0],y+.05,r[2]],[a[end][0],y+.05,a[end][2]],.102);
    }
    if(!row) strip(m.steel,a.slice(0,end+1),d.slice(0,end+1));
  }

  // A continuous cut around the south-east corner frames the glazed upper
  // gallery. Both jambs taper towards the recessed ribbon of windows.
  const southJoin=6.08, eastJoin=12.92;
  const low=ground, rail=upper+.29;
  pierced(s,side,[[eastJoin,shoulder],[eastEnd,shoulder],[eastEnd,low],[eastJoin+4.73,low]],
    [[17.4,9.14,.41,0],[21.05,9.61,.33,2],[19.4,7.33,.48,1],[22.18,6.64,.31,3],[17.45,5.44,.32,2],[21.4,3.62,.315,0],[19.3,2.12,.31,2]],0);
  const rise=(u:number)=>13.06-.229*(cos*u+20.25);
  // South metal below the top bands stops where the inclined glazed gable starts.
  const cut=limit(shoulder);
  pierced(s,front,[[cut,shoulder],[southJoin,shoulder],[southJoin-1.68,soffit],[4.07,soffit],[4.07,rise(4.07)]],
    [[-6.43,9.994,.184,0],[-5.13,9.81,.162,3],[-3.687,9.62,.229,1],[-2.14,9.144,.2,2]],0);
  const frontage=(y:number, out:number, extra=0)=>[
    front(southJoin-extra,y,out), ...arc(y,out), side(eastJoin+extra,y,out),
  ];
  strip(m.slate,frontage(shoulder,-.21),frontage(shoulder,-1.38));
  strip(m.slate,frontage(soffit,-1.36,1.63),frontage(soffit,-.14,1.63));
  strip(m.mint,frontage(soffit,-.14,1.63),frontage(rail,-.14,1.11));
  strip(m.steel,frontage(rail,-.14,1.11),frontage(rail,-.46,1.11));
  strip(m.smoke,frontage(rail,-.46,1.11),frontage(shoulder,-.46));
  for(const [f,u,v] of [[front,southJoin,frontEnd],[side,eastJoin,eastStart]] as const) {
    const dx=u<v?-1:1;
    const bays=Math.round(Math.abs(v-u)/1.68);
    const start=f(u,shoulder,0), end=f(u+1.65*dx,soffit,0);
    quad(m.slate,start,end,f(u+1.65*dx,soffit,-1.35),f(u,shoulder,-1.35));
    for(let j=0;j<=bays;j++) {
      const x=u+(v-u)*j/bays;
      const delta=j===0 ? dx : 0;
      beam(m.steel,f(x,shoulder,-.393),f(x+delta*1.11,rail,-.393),.079,.089);
      beam(m.slate,f(x+delta*1.11,rail,-.105),f(x+delta*1.63,soffit,-.105),.041,.055);
    }
    const length=Math.abs(v-u);
    for(const y of [soffit+.045,rail-.034,shoulder-.05]) {
      const d=(shoulder-y)/(shoulder-soffit)*1.62;
      plane(m.steel,f,(u+v+dx*d)/2,y,-.083,length+d,.065);
    }
    // Slatted interior blinds visible behind the tinted ribbon.
    for(let j=0;j<11;j++) plane(f===front?m.brown:m.slate,f,(u+v)/2,rail+.102+j*.211,-.432,length,f===front?.108:.028);
  }
  for(let j=1;j<10;j++) {
    beam(m.steel,round(j/10,rail,-.39),round(j/10,shoulder,-.39),.074);
    beam(m.slate,round(j/10,soffit,-.106),round(j/10,rail,-.106),.045);
  }
  for(const y of [soffit+.045,rail-.034,shoulder-.05]) strip(m.steel,arc(y-.033,-.083),arc(y+.033,-.083));
  museumMarks(s,front,10.84,15.73,2.14,.216);
}

function deck(s:Museum) {
  const {m,g,box,beam,quad}=s;
  const rim: Plan = [[west,north],[east,north],...arc(0).reverse().map(([x,,z]):[number,number]=>[x,z]),[west,southZ(west)]];
  g.extrude({points:rim},roof-.46,.29,m.slate);
  const pts: Vec3[] = rim.map(([x,z])=>[x*.993,roof-.04,z*.993]);
  pts.push(pts[0]);
  for(let i=1;i<pts.length;i++) {
    const a=pts[i-1], b=pts[i], n=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/2.87);
    beam(m.steel,[a[0],roof+.803,a[2]],[b[0],roof+.803,b[2]],.056);
    quad(m.clear,a,b,[b[0],roof+.8,b[2]],[a[0],roof+.8,a[2]]);
    for(let j=0;j<n;j++) box(m.steel,a[0]+(b[0]-a[0])*j/n,roof+.288,a[2]+(b[2]-a[2])*j/n,.054,1.077,.054);
  }
  // One screened roof enclosure visible above the front parapet.
  box(m.slate,1.3,roof+.91,-.9,11.78,2.19,9.15);
  box(m.steel,1.3,roof+2.043,-.9,11.99,.084,9.36);
  for(const dir of [-1,1]) {
    for(let i=0;i<13;i++) {
      box(m.steel,1.3,roof+.032+.154*i,-.9+dir*4.62,11.86,.087,.105);
      box(m.steel,1.3+dir*5.935,roof+.032+.154*i,-.9,.1,.087,9.17);
    }
    for(let i=-4;i<5;i++) box(m.slate,1.3+1.48*i,roof+.898,-.9+dir*4.69,.079,2.14,.045);
  }
}

function openings(s:Museum) {
  const {m,g,box,beam,quad,plane}=s;
  const h=shoulder-ground;
  box(m.shell,west+.132,ground+h/2,(north+entranceZ(west))/2,.264,h,entranceZ(west)-north);
  quad(m.slate,[west+.08,shoulder,entranceZ(west)],[west+.08,shoulder,southZ(west)],[west+.08,12.144,southZ(west)],[west+.08,12.144,entranceZ(west)]);
  box(m.shell,0,ground+h/2,north+.147,east-west,h,.294);
  // Core behind the recessed east elevation. A continuous glass plinth
  // beneath the balcony leaves the outer path clear.
  const service=localFace(18.75,0,-Math.PI/2);
  plane(m.smoke,service,0,(ground+soffit)/2,0,36.02,soffit-ground);
  for(let i=-10;i<=10;i++) beam(m.slate,service(i*1.8,ground),service(i*1.8,soffit),.108,.128);
  for(let i=1;i<4;i++) plane(m.slate,service,0,ground+1.605*i,.058,36,.112);
  quad(m.slate,service(18,ground),side(18,ground),side(18,soffit),service(18,soffit));
  quad(m.smoke,[18.75,ground,18],[15.35,ground,entranceZ(15.35)],[15.35,soffit,entranceZ(15.35)],[18.75,soffit,18]);
  const back=localFace(-3,north,Math.PI);
  for(const u of [-15,-12,2,5]) {
    plane(m.slate,back,u,2.2,.023,2.7,3.98);
    for(let i=0;i<14;i++)plane(m.steel,back,u,.63+.24*i,.055,2.53,.073);
  }
  const a=facade(2.4);
  const top=(u:number)=>Math.max(4.66,12.16-(2.4+cos*u+20.25)*.229);
  const courses=[ground,1.73,3.26,4.67,6.24,7.75,9.18,10.69,12.19];
  const pane=(u:number,v:number,door=false)=>{
    for(let i=0;i<courses.length-1;i++) {
      if(door&&i<2) continue;
      const lo=courses[i],hi=courses[i+1], left=top(u),right=top(v);
      if(lo>=left) break;
      const z=i<2?-.018:-.095;
      const tint=i<2||u< -11 ? m.clear:m.smoke;
      if(lo>=right) {
        const w=u+(v-u)*(left-lo)/(left-right);
        s.tri(tint,a(u,lo,z),a(w,lo,z),a(u,left,z));
      } else {
        quad(tint,a(u,lo,z),a(v,lo,z),a(v,Math.min(hi,right),z),a(u,Math.min(hi,left),z));
      }
      if(hi<Math.min(left,right)) beam(m.slate,a(u,hi),a(v,hi),.115,.084);
    }
  };
  for(const [start,end,n] of [[(west-2.4)/cos,-2,12],[2,(15.35-2.4)/cos,7]]) {
    for(let i=0;i<=n;i++) {
      const u=start+(end-start)*i/n;
      if(i<n)pane(u,u+(end-start)/n);
      beam(m.slate,a(u,ground),a(u,top(u)+.055),.114,.18);
    }
  }
  // Opening, both sets of parked sliding leaves, heads and guide channels.
  // There is no collision pane in the centre of the portal.
  pane(-2,2,true);
  for(const side of [-1,1]) {
    for(const v of [1.65,3.16]) beam(m.steel,a(v*side,ground,.213),a(v*side,3.32,.213),.083,.087);
    plane(m.clear,a,2.405*side,1.74,.21,1.5,2.97);
    plane(m.white,a,2.405*side,1.31,.229,1.5,.046);
    beam(m.chrome,a(1.835*side,.92,.275),a(1.835*side,1.61,.275),.037);
    plane(m.slate,a,5.93*side,1.46,.075,.86,1.66);
    plane(m.blue,a,5.93*side,1.61,.084,.75,1.19);
    plane(m.ice,a,5.93*side,1.08,.096,.75,.13);
  }
  panel(g,a,[7.12,.493,.476],[0,3.38,.18],m.slate);
  sign(s,a,'ITTF Museum',[0,3.376,.446],2.67,.232,m.opal);
  for(const u of [-2.8,2.8])box(m.dark,...a(u,.68,.98),.56,.93,.58);
  // Slab edges in the recess of the glass wedge.
  g.extrude({points:[[west+.2,26.73],[-7,23.76],[-7,entranceZ(-7)-.12],[west+.2,entranceZ(west)-.16]]},4.72,.174,m.slate);
}

export function museumShell(s:Museum) {
  metalSkin(s);
  deck(s);
  openings(s);
}
