import * as THREE from 'three';
import { front, length, localFace, type Face, type Plan } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { court, gallery, lobby, pi, podium, signs, southReturn, tau, type Kit } from './space-shanghai-new-shanghai-kit';
import type { Vec3 } from './space-state';

// The plan turns at the Jinzhou Street corner. At the opposite end the
// two projecting exhaust stacks are separate from the seven-storey wall.
const west = -37.24, back = -31.24;
const footprint: Plan = [
  [west,-20.9],[back,-20.9],[back,-27.84],[11.2,-27.84],[11.2,-16.45],
  [11.2,16.45],...southReturn,
];
const pitch = (podium-gallery)/6;

export function granitePodium(k: Kit) {
  const { m, slab, box } = k;
  footprint.forEach((a, i) => {
    if (i===4) return;
    const b = footprint[(i+1)%footprint.length], f = front(a,b);
    const w = length(a,b), r = w/2;
    const rear=i===footprint.length-1, south=i===footprint.length-2;
    const count = i===2 || rear ? 10 : south ? 9 : 0;
    if (count) {
      galleryWall(k,f,w,count,rear);
    } else if(i===6) {
      // East of the setback, the shaft continues down into the recessed
      // return. The raised apron beneath this bay stays open to the street.
      sheet(m.jade,f,lobby-.03,gallery,-r,r,0,0,0,6,1);
      sheet(m.jade,f,gallery,podium,-r,r,0,0,1,6,7);
      for(let j=1;j<6;j++) {
        const u=-r+j*w/6;
        m.dark.strut(f(u,lobby,.016),f(u,podium,.016),.043);
      }
    } else {
      sheet(m.ashlar,f,lobby-.03,podium,-r,r,0);
    }
    for (let j = 0; j<=6; j++) {
      const y = gallery + j*pitch;
      m.umber.strut(f(-r,y,.041), f(r,y,.041), .136,4,j===6?.229:.339);
    }
    m.alloy.strut(f(-r,podium+.163,.04),f(r,podium+.163,.04),.213,4,.062);
  });
  // The rear light well skylight is cut through the roof, independent of
  // the sloping roof glazing against the north wall of the shaft.
  const well: Plan = [[-27.76,-7.63],[-20.257,-7.63],[-20.257,7.63],[-27.76,7.63]];
  slab(m.dark,[...footprint.slice(0,4),...southReturn],
    podium-.292,podium,[well]);
  const ridge = -24.0085;
  for (const s of signs) {
    const edge = ridge+s*3.7515;
    const point = (j: number, t: number): Vec3 => [edge*(1-t)+ridge*t, podium+.167+t*1.714, -7.63+15.26*j/10];
    for(let i=0;i<=10;i++) {
      m.alloy.strut(point(i,0),point(i,1),.105);
      if(i<10) m.clear.quad(point(i,0),point(i,1),point(i+1,1),point(i+1,0));
    }
    for(const u of [0,.5]) m.dark.strut(point(0,u),point(10,u),.106);
    for(const j of [0,10]) {
      m.clear.triangle(point(j,0),point(j,1),[ridge,podium+.167,point(j,0)[2]]);
      m.dark.strut(point(j,0),[ridge,podium+.167,point(j,0)[2]],.105);
    }
    box(m.alloy,edge,podium+.067,0,.207,.209,15.32);
  }
  box(m.alloy,ridge,podium+1.88,0,.131,.186,15.356);
  for (let i=0; i<=14; i++) {
    const x = -10.5+i*1.5;
    m.alloy.strut([x,podium+.169,-21.42],[x,podium+2.316,-18.475],.097);
    if (i<14) {
      m.cool.quad([x,podium+.169,-21.42],[x,podium+2.316,-18.475],
        [x+1.5,podium+2.316,-18.475],[x+1.5,podium+.169,-21.42],i,0,i+1,1);
    }
  }
  box(m.umber,0,podium+.095,-21.422,21.16,.223,.13);
  for (const s of signs) {
    const x=s*10.5;
    m.alloy.triangle([x,podium+.169,-21.42],[x,podium+2.316,-18.475],[x,podium,-18.475]);
    box(m.alloy,ridge,podium+.068,s*7.63,7.552,.192,.171);
    exhaust(k,s);
  }
  rearEntry(k);
}

function galleryWall({ m,g }: Kit, f: Face, w: number, count: number, rear: boolean) {
  const span = w/count;
  const glass = (left: number,right: number,bottom: number,top: number,bays: number,seed: number) => {
    sheet(m.jade,f,bottom,top,left,right,-.139,seed,.035,seed+bays,.971);
    for (const u of [left,right]) {
      m.alloy.quad(f(u,bottom), f(u,top), f(u,top,-.157), f(u,bottom,-.157));
    }
    for (const y of [bottom,top]) {
      m.dark.quad(f(left,y), f(right,y), f(right,y,-.157), f(left,y,-.157));
    }
  };
  for(let i=0;i<count;i++) {
    const left = -w/2+i*span, right = left+span, u = left+span/2;
    // Leave two ground bays open to the western secondary doors.
    if (!rear || i<4 || i>5) {
      const a = left+.421, b = right-.421;
      const lo = lobby+.589, hi = gallery-.821;
      sheet(m.ashlar,f,lobby-.032,lo,left,right,0);
      sheet(m.ashlar,f,hi,gallery,left,right,0);
      sheet(m.ashlar,f,lo,hi,left,a,0);
      sheet(m.ashlar,f,lo,hi,b,right,0);
      glass(a,b,lo,hi,3,i*4);
      m.alloy.strut(f(a,hi-1.27,-.078),f(b,hi-1.27,-.078),.11);
    }
    // Four narrow punched lights over four more, with deep granite jambs.
    for(let level=0;level<3;level++) {
      const y = gallery + level*pitch;
      sheet(m.ashlar,f,y,y+.818,left,right,0);
      sheet(m.ashlar,f,y+pitch-.818,y+pitch,left,right,0);
      sheet(m.ashlar,f,y+pitch/2-.106,y+pitch/2+.106,left,right,0);
      for (const s of signs) {
        const lo = y+(s<0 ? .818 : pitch/2+.106), hi = y+(s<0 ? pitch/2-.106 : pitch-.818);
        let last = left;
        for(let j=0;j<4;j++) {
          const a=u+(j-1.5)*.753-.244, b=a+.488;
          sheet(m.ashlar,f,lo,hi,last,a,0);
          glass(a,b,lo,hi,1,i*7+j+level*15);
          last=b;
        }
        sheet(m.ashlar,f,lo,hi,last,right,0);
      }
    }
    for (let j=3;j<5;j++) {
      const y = gallery+j*pitch;
      const a=left+.396,b=right-.396;
      sheet(m.ashlar,f,y,y+pitch,left,a,0);
      sheet(m.ashlar,f,y,y+pitch,b,right,0);
      glass(a,b,y+.126,y+pitch-.126,3,i*3);
      for(const p of [a,u,b]) {
        m.alloy.strut(f(p,y,-.072),f(p,y+pitch,-.072),.083);
      }
    }
    // Triangulate the actual round aperture. A short reveal connects it
    // to the recessed dark glass disk behind the top stone course.
    const y = podium-pitch/2, r=.986, n=20;
    const frame=new THREE.Shape();
    frame.moveTo(-span/2,-pitch/2); frame.lineTo(span/2,-pitch/2);
    frame.lineTo(span/2,pitch/2); frame.lineTo(-span/2,pitch/2); frame.closePath();
    const cut=new THREE.Path(Array.from({length:n}, (_,j)=>
      new THREE.Vector2(r*Math.cos(j*tau/n), r*Math.sin(j*tau/n))));
    frame.holes.push(cut);
    const p=f(u,y), q=f(u+1,y);
    const yaw=-Math.atan2(q[2]-p[2],q[0]-p[0]);
    g.add(new THREE.ShapeGeometry(frame,n/2).rotateY(yaw),m.ashlar.material,p);
    g.add(new THREE.CircleGeometry(r+.024,n).rotateY(yaw),m.dark.material,f(u,y,-.275));
    const arc=(j:number,d:number)=>f(u+r*Math.cos(j*tau/n),y+r*Math.sin(j*tau/n),d);
    for(let j=0;j<n;j++) m.dark.quad(arc(j,0),arc(j+1,0),arc(j+1,-.275),arc(j,-.275));
  }
}

function exhaust({m,box,ring,drum}: Kit, s: number) {
  const x=14.889, z=s*20.581, side=7.342;
  const top=lobby+17.065;
  box(m.ashlar,x,(top+lobby)/2-.017,z,side,top-lobby+.044,side);
  for(let j=0;j<4;j++) {
    const y=lobby+4.266*j;
    box(m.umber,x,y+.096,z,side+.125,.337,side+.125);
    ring(m.umber,x+side/2+.016,y+2.213,z,1.476,.22,28,'x');
    for(const t of signs) ring(m.umber,x,y+2.213,z+t*(side/2+.016),1.474,.221,28,'z',t<0);
  }
  box(m.umber,x,top+.054,z,side+.166,.189,side+.166);
  drum(m.vent,x,top+1.419,z,1.543,2.621,1.521,20);
  for (let j=0;j<3;j++) {
    const r=1.976+.597*j, y=top+2.154+j*.448;
    drum(m.chrome,x,y,z,r,.303,r-.449,24);
    drum(m.dark,x,y+.198,z,r,.11,r,24);
  }
  drum(m.alloy,x,top+3.346,z,3.197,.171,3.181,24);
  ring(m.lamp,x,top+3.439,z,3.08,.14,32);
}

function rearEntry({ m, box, fill }: Kit) {
  const mid = (21.875-20.9)/2, r=(21.875+20.9)/10;
  const f=localFace(west,mid,pi/2);
  for(const s of signs) {
    const u = s*(r+1.38)/2;
    sheet(m.clear,f,lobby,gallery,u-(r-1.38)/2,u+(r-1.38)/2,0);
    for(const end of [r,1.38]) m.alloy.strut(f(s*end,lobby),f(s*end,gallery),.148);
    const start=s*1.425, end=s*2.859;
    sheet(m.clear,f,lobby+.034,lobby+2.815,Math.min(start,end),Math.max(start,end),.146);
    for(const edge of [start,end]) m.satin.strut(f(edge,lobby,.146),f(edge,lobby+2.815,.146),.068);
    for(const y of [lobby+.096,lobby+2.798]) m.chrome.strut(f(start,y,.146),f(end,y,.146),.088,4,.136);
    m.red.strut(f(start,lobby+1.178,.155),f(end,lobby+1.178,.155),.022,4,.058);
    m.chrome.strut(f(start+.113*s,lobby+.917,.168),f(start+.113*s,lobby+1.569,.168),.057);
    m.satin.strut(f(0,lobby+4.321),f(r*s,lobby+4.321),.078);
  }
  sheet(m.clear,f,lobby+2.87,gallery,-1.38,1.38,0);
  box(m.chrome,west,lobby+2.87,mid,.195,.191,2*r);
  box(m.dark,west-1.516,lobby+3.542,mid,3.036,.226,9.469);
  box(m.lamp,west-2.885,lobby+3.42,mid,.133,.061,8.996);
  fill(m.umber,west-.569,court-.013,mid-4.625,west,lobby-.187,mid+4.625);
  fill(m.stone,west-.569,lobby-.188,mid-4.625,west,lobby,mid+4.625);
  for(let j=0;j<13;j++) {
    const x=west-.569-.267*j;
    fill(m.umber,x-.267,court-.014,mid-4.625,x,lobby-.16*j,mid+4.625);
  }
}
