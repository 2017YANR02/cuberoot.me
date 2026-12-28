import { localFace, type Plan } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { gallery, lobby, pi, podium, signs, southReturn, type Kit } from './space-shanghai-new-shanghai-kit';
import { planter } from './space-shanghai-new-shanghai-planting';
import type { Vec3 } from './space-state';

const head = gallery - .327;
const slopeStart = -10.627, slopeTop = -22.271;
const voidWidth = 10.616;
const pitch = (podium-gallery)/6;

// The rear atrium is a separate daylight space. The first landing wraps
// around the stair openings and the upper galleries recede to admit light.
export function lightCourt(k: Kit) {
  const { m, box, slab, drum } = k;
  const outline: Plan = [
    [-37.24,-20.9], [-31.24,-20.9], [-31.24,-27.84], [11.2,-27.84],
    [11.2,-16.45], [15.12,-16.45], [15.12,-10.5], [19.85,-10.5],
    [19.85,10.5], [15.12,10.5], [15.12,16.45], [11.2,16.45], ...southReturn,
  ];
  const aperture: Plan = [[slopeTop,-voidWidth],[-10.4,-voidWidth],[-10.4,voidWidth],[slopeTop,voidWidth]];
  slab(m.white,outline,head,gallery,[aperture]);
  // Keep the generous rear passage in line with the Jinzhou Street doors.
  for (const s of signs) {
    box(m.stone,-32.647,(head+lobby)/2,s*5.044,9.183,head-lobby+.046,.281);
    box(m.stone,-28.136,(head+lobby)/2,s*9.021,.309,head-lobby+.043,8.32);
    box(m.stone,-19.062,(head+lobby)/2,s*13.242,17.907,head-lobby+.029,.203);
    box(m.black,-32.59,lobby+.006,s*4.736,9.284,.014,.212);
    box(m.lamp,-32.618,head-.045,s*3.075,8.811,.093,.195);
    // Polished joints and hall lights continue down to the side entrance.
    for(let j=0;j<4;j++) {
      box(m.satin,-32.58,lobby+.53+1.414*j,s*4.904,9.198,.019,.021);
      box(m.satin,-28.017,lobby+.53+1.414*j,s*9.031,.143,.017,8.24);
      box(m.ink,-33.951+j*1.752,head-.021,s*1.615,.192,.044,.193);
      box(m.lamp,-33.951+j*1.752,head-.046,s*1.615,.139,.021,.137);
    }
    for(let j=0;j<5;j++) {
      box(m.satin,-27.986,(head+lobby)/2,s*(5.243+j*1.853),.045,head-lobby,.017);
      box(m.satin,-36.378+j*1.858,(head+lobby)/2,s*4.897,.018,head-lobby,.041);
    }
    // A recessed pair of service doors at the rear of the office core.
    box(m.black,-27.966,lobby+1.374,s*8.114,.047,2.747,2.19);
    for(const t of signs) {
      box(m.satin,-27.935,lobby+1.309,s*8.114+t*.49,.042,2.615,.938);
      box(m.chrome,-27.884,lobby+1.184,s*8.114+t*.129,.085,.588,.034);
    }
    box(m.alloy,-27.928,lobby+2.799,s*8.114,.101,.17,2.222);
    box(m.lamp,-27.854,lobby+2.814,s*8.114,.056,.114,.356);
    // Massive paired round columns baffle the escalators in the leasing plan.
    const z=6.142*s, x=-16.334;
    drum(m.black,x,(podium+lobby)/2,z,1.015,podium-lobby,.999,20);
    for (let j=0;j<6;j++) {
      drum(m.chrome,x,gallery+j*pitch,z,1.032,.117,1.038,20);
    }
    drum(m.alloy,x,lobby+.146,z,1.156,.293,1.168,20);
    planter(k,-24.21,lobby,s*5.387,2.483);
    planter(k,-9.046,lobby,s*7.524,1.886);
    stair(k,9.361*s);
  }
  // The long back of the service core and the stone doors in the atrium.
  box(m.ashlar,-7.972,(head+lobby)/2,0,.241,head-lobby,15.547);
  for(let j=-1;j<=1;j++) {
    box(m.black,-8.127,lobby+1.249,j*2.572,.131,2.51,1.777);
    for(const s of signs) box(m.alloy,-8.214,lobby+1.197,j*2.572+s*.382,.072,2.383,.733);
    box(m.lamp,-8.234,lobby+2.562,j*2.572,.054,.083,.534);
  }

  // Perimeter guards and doors leave a continuous passage across the
  // upper landing. Later floor plates step further away from the skylight.
  const rear=-30.751, east=-8.299;
  const roof: Plan = [[rear,-13.467],[east,-13.467],[east,13.467],[rear,13.467]];
  slab(m.white,roof,podium-.334,podium-.268,
    [[[-27.76,-7.63],[-20.257,-7.63],[-20.257,7.63],[-27.76,7.63]]]);
  for(let j=0;j<6;j++) {
    const y=gallery+j*pitch;
    const west=j ? -27.756 : slopeTop;
    const low=j ? -10.428 : -10.4;
    if(j) {
      const frame: Plan=[[rear,-13.432],[east,-13.432],[east,13.432],[rear,13.432]];
      slab(m.stone,frame,y-.283,y,[[[west,-voidWidth],[low,-voidWidth],[low,voidWidth],[west,voidWidth]]]);
    }
    for(const s of signs) {
      const x=s<0 ? rear : east;
      const outward=s<0 ? -pi/2:pi/2;
      const f=localFace(x,0,outward);
      sheet(m.cool,f,y,y+pitch-.225,-13.517,13.517,0,0,j,16,j+.97);
      for(let i=-4;i<=4;i++) m.chrome.strut(f(i*2.972,y),f(i*2.972,y+pitch-.163),.129);
      const z=s*13.437;
      box(m.ashlar,(rear+east)/2,y+pitch*.475,z,east-rear,pitch*.957,.142);
      for(let i=0;i<5;i++) {
        const u=rear+2.34+i*4.517;
        box(m.walnut,u,y+1.313,z-s*.089,2.091,2.626,.098);
        box(m.dark,u,y+1.215,z-s*.15,1.687,2.431,.042);
        box(m.alloy,u,y+1.313,z-s*.179,.045,2.422,.047);
        box(m.lamp,u,y+2.789,z-s*.144,1.846,.112,.098);
      }
      // Only the western guard opens onto the upper escalator landings.
      const opening = !j && s<0 ? 8.232 : voidWidth;
      parapet(k,[s<0 ? west:low, y,-opening],[s<0 ? west:low,y,opening],8);
      parapet(k,[west,y,s*voidWidth],[low,y,s*voidWidth],7);
    }
  }
}

function parapet({ m }: Kit, a: Vec3, b: Vec3, count: number) {
  const p = (t: number, d: number): Vec3 => [a[0]+t*(b[0]-a[0]),a[1]+d,a[2]+t*(b[2]-a[2])];
  m.clear.quad(p(0,.106),p(0,1.084),p(1,1.084),p(1,.106));
  for(let i=0;i<count;i++) {
    const t = (i+.5)/count;
    m.alloy.strut(p(t,0),p(t,1.102),.059);
  }
  m.chrome.strut(p(0,1.101),p(1,1.101),.091);
  m.black.strut(p(0,.078),p(1,.078),.117,4,.159);
  m.cove.strut(p(0,-.146),p(1,-.146),.074);
}

// Share a six-sided section through every turn of the hand belt. Orient
// each section on the tangent bisector to keep the return closed in profile.
function belt({m}: Kit, points: Vec3[]) {
  const section = points.map(([x,y,z], i) => {
    const a=points[Math.max(0,i-1)], b=points[Math.min(points.length-1,i+1)];
    const prev=Math.hypot(x-a[0],y-a[1]) || 1, next=Math.hypot(b[0]-x,b[1]-y) || 1;
    const heading=Math.atan2((y-a[1])/prev+(b[1]-y)/next,(x-a[0])/prev+(b[0]-x)/next);
    return Array.from({ length:6 }, (_,j):Vec3=>{
      const r=.059*Math.cos(j*pi/3);
      return [x-r*Math.sin(heading),y+r*Math.cos(heading),z+.059*Math.sin(j*pi/3)];
    });
  });
  for(let i=1;i<section.length;i++) for(let j=0;j<6;j++) {
    const a=section[i-1], b=section[i], next=(j+1)%6;
    m.ink.quad(a[j],a[next],b[next],b[j]);
  }
}

// The visible escalators use static walkable treads in both directions.
// No ramp or collision-only surface passes through the glass balustrades.
function stair(k:Kit,z:number) {
  const {m,fill,box}=k;
  const n=34;
  const x = (i:number)=>slopeStart+(slopeTop-slopeStart)*i/n;
  const y = (i:number)=>lobby+(gallery-lobby)*i/n;
  const outer=.864;
  for(let i=0;i<n;i++) {
    fill(m.dark,x(i+1),y(i)-.043,z-.817,x(i),y(i+1),z+.817);
    box(m.alloy,x(i)-.043,y(i+1)+.003,z,.078,.01,1.636);
  }
  for(const s of signs) {
    const p = (i:number,h:number): Vec3=>[x(i),y(i)+h,z+s*outer];
    m.alloy.quad(p(0,-.48),p(n,-.48),p(n,.144),p(0,.144));
    m.clear.quad(p(0,.03),p(0,1.14),p(n,1.14),p(n,.03));
    m.lamp.strut(p(0,.167),p(n,.167),.093);
    const path: Vec3[]=[];
    // Horizontal handrail returns at both ends.
    for(const i of [0,n]) {
      const dir = i ? -1 : 1;
      const turn=(a:number):Vec3=>[x(i)+dir*(.52+.425*Math.sin(a)),y(i)+.716+.425*Math.cos(a),z+s*outer];
      const loop=[p(i,1.141),...Array.from({length:9},(_,j)=>turn(j*pi/8)),p(i,.291)];
      path.push(...(i ? loop : loop.reverse()));
      m.clear.quad(p(i,0),p(i,1.14),turn(0),turn(pi));
      box(m.alloy,x(i)+.321*dir,y(i)+.159,z+s*outer,.741,.319,.164);
    }
    belt(k,path);
  }
  const p=(i:number,d:number):Vec3=>[x(i),y(i)-.467,z+d];
  m.alloy.quad(p(0,-outer),p(0,outer),p(n,outer),p(n,-outer));
}
