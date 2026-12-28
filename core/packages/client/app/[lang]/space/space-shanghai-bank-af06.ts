import { DoubleSide, type Material, type Mesh } from 'three';
import { between, block, length, localFace, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Jiyang Third Village, west court. The estate map's 65–68 label falls
// within 4 m of this footprint. Six floors are visible in the end views.
// https://m.fang.com/xiaoqu/strategy/sh/1210756796.html
// https://m.fang.com/xiaoqu/photo/sh/1210756796.html
// https://m.fang.com/esf/sh/8_1021588769.html
// The long red ridge and the four north vents straddle tiles 214328/9.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214329/439057
const lot = 862247348;
const grade = .32, pitch = 2.8, eave = grade+6*pitch;

function face(m: Members,f: Face,l: number,r: number,b: number,t: number,d=0) {
  m.quad(f(r,b,d),f(r,t,d),f(l,t,d),f(l,b,d),r,b,l,t);
}

function sides(m: Members,f: Face,l: number,r: number,b: number,t: number,d: number) {
  for (const u of [l,r]) m.quad(f(u,b),f(u,b,d),f(u,t,d),f(u,t));
}

function ledge(m: Members,f: Face,l: number,r: number,y: number,d: number) {
  m.quad(f(l,y),f(l,y,d),f(r,y,d),f(r,y));
}

export const bankAF06: ShanghaiSite = {
  key: 'bankAF06',
  ways: [lot],
  build(lots,material) {
    const [sw,nw,ne,se] = lots.get('way/'+lot)!.points;
    const origin = between(between(sw,ne,.5),between(nw,se,.5),.5);
    const bearing = Math.atan2(ne[1]-nw[1],ne[0]-nw[0]);
    const x = length(nw,ne)/2-.548;
    const rz = length(nw,sw)/2-.112, rx = x+.374;
    const front = rz-1.682, rear = rz-.737;
    const south = localFace(0,front,0), north = localFace(0,-rear,Math.PI);
    const ends = [localFace(-x,0,Math.PI/2),localFace(x,0,-Math.PI/2)];
    const {g,finish,group} = block('Jiyang Third Village 65-68',origin,lots,material);
    const all: Members[] = [];
    const skin = (m: Material) => {
      m.side = DoubleSide;
      const batch = new Members(g,m);
      all.push(batch);
      return batch;
    };
    const wall = skin(exteriorFinish(finish('Ochre render',0xe4ca99,.015,.81,.059),'dash'));
    const base = skin(finish('Grey wash',0x929b99,.06,.79,.037));
    const trim = skin(finish('Off-white sashes',0xf0eadc,.16,.45,.082));
    const dark = skin(finish('Ironwork',0x40494d,.46,.44,.033));
    const roof = skin(exteriorFinish(finish('Red clay tiles',0xa64c38,.05,.69,.048),'tile'));
    const glass = skin(curtain(finish('Apartment glass',0x395567,.28,.26,.008),'apartment'));
    const outer = skin(architecturalGlass(finish('Sliding enclosure',0x9dbcc3,.28,.29,.004)));
    const lit = skin(finish('Warm blinds',0xe5bf91,.07,.52,.816));
    const cool = skin(finish('Pale curtains',0xb6c8d0,.09,.46,.46));

    function room(f: Face,l: number,r: number,b: number,t: number,d: number,unit: number,floor: number) {
      const zone = (unit*7+floor*19+unit*floor*3+lot%31)%43;
      const m = zone<5 ? lit : zone<8 ? cool : glass;
      const u = 5*(unit+17);
      m.quad(f(r,b,d),f(r,t,d),f(l,t,d),f(l,b,d),u+.94,floor+.052,u+.06,floor+.938);
    }

    function opening(f: Face,l: number,r: number,width: number,unit: number,floor: number,entry=false) {
      const y = grade+floor*pitch, t = y+pitch;
      const u = (l+r)/2, a = u-width/2, b = u+width/2;
      const sill = y+(entry ? 0 : .796), head = y+2.408, d = entry ? -.354 : -.157;
      const m = floor===0 ? base : wall;
      face(m,f,l,a,y,t);
      face(m,f,b,r,y,t);
      if (!entry) face(m,f,a,b,y,sill);
      face(m,f,a,b,head,t);
      sides(trim,f,a,b,sill,head,d);
      ledge(trim,f,a,b,head,d);
      ledge(trim,f,a,b,sill,d);
      if (entry) {
        face(dark,f,a,b,sill,head-.291,d);
        face(lit,f,a,b,head-.291,head,d);
        ledge(base,f,a-.304,b+.304,head+.056,.643);
        face(trim,f,a-.304,b+.304,head+.056,head+.157,.643);
        ledge(base,f,a-.304,b+.304,head+.157,.643);
        sides(trim,f,a-.304,b+.304,head+.056,head+.157,.643);
        face(base,f,a-.152,b+.152,-.03,grade/2,.408);
        sides(base,f,a-.152,b+.152,-.03,grade/2,.408);
        ledge(trim,f,a-.152,b+.152,grade/2,.408);
      } else {
        room(f,a,b,sill,head,d,unit,floor);
        face(trim,f,a,b,head-.322,head-.27,d+.031);
        ledge(trim,f,a-.059,b+.059,sill,.111);
        face(trim,f,a-.059,b+.059,sill-.064,sill,.111);
      }
      face(trim,f,u-.032,u+.032,sill,head,d+.053);
    }

    function condenser(f: Face,u: number,y: number) {
      const l = u-.384, r = u+.384, d = .361;
      face(trim,f,l,r,y,y+.493,d);
      sides(base,f,l,r,y,y+.493,d);
      ledge(base,f,l,r,y+.493,d);
      ledge(dark,f,l,r,y,d);
      const ring = (i: number,distance=d+.024) =>
        f(u-.09+.19*Math.cos(i*Math.PI/4),y+.249+.19*Math.sin(i*Math.PI/4),distance);
      for (let j=1;j<7;j++) dark.triangle(ring(0),ring(j),ring(j+1));
      for (let j=0;j<8;j++) base.quad(ring(j,d),ring(j),ring(j+1),ring(j+1,d));
    }

    // The street photographs show a narrow wall between adjacent loggias.
    // Some flats have closed the front with sliding glass, while others
    // retain the open recess and a shade over the lower sash.
    function loggia(l: number,r: number,j: number,floor: number) {
      const f = south, mid = (l+r)/2, y = grade+floor*pitch, head = y+pitch;
      const sill = y+.945, a = l+.085, b = r-.085, d = j%2 ? 1.16 : 1.327;
      const closed = (j*13+floor*7+j*floor*2)%19<14;
      const shade = (j*7+floor*5+j*floor)%17;
      const hinge = head-.162;
      const m = floor ? wall : base;
      face(m,f,l,a,y,head);
      face(m,f,b,r,y,head);
      room(f,a,b,y+.128,head,0,j,floor);
      face(trim,f,mid-.038,mid+.038,y+.128,head,.039);
      ledge(base,f,a,b,y,d);
      ledge(base,f,a,b,y+.128,d);
      sides(m,f,a,b,y,head,d);
      face(trim,f,a,b,y,y+.128,d);
      face(m,f,a,b,y+.128,sill-.096,d);
      face(trim,f,a,b,sill-.096,sill,d);
      face(trim,f,a,a+.072,sill,head,d);
      face(trim,f,b-.072,b,sill,head,d);
      if (closed) {
        const rail = shade<6 ? hinge-.026 : head;
        face(outer,f,a+.072,b-.072,sill,head,d);
        for (let i=1;i<=3;i++) {
          const u = a+(b-a)*i/4;
          face(trim,f,u-.026,u+.026,sill,rail,d+.022);
          trim.quad(f(u-.026,sill,d),f(u-.026,sill,d+.022),f(u-.026,rail,d+.022),f(u-.026,rail,d));
        }
        if (shade>=6) {
          face(dark,f,a,b,head-.296,head-.252,d+.039);
          for (const u of [a,b]) {
            dark.quad(f(u,head-.296,d),f(u,head-.296,d+.039),f(u,head-.252,d+.039),f(u,head-.252,d));
          }
        }
      }
      if (shade<6) {
        const h = hinge;
        dark.quad(f(a,h,d),f(a,h-.159,d+.285),f(b,h-.159,d+.285),f(b,h,d));
        face(shade<3 ? base : dark,f,a,b,h-.245,h-.159,d+.285);
      } else if (j%2 && floor>0 && shade>11) {
        // Shallow clothes rails on the alternate, less projecting bays.
        const level = sill-.198, end = d+.457;
        for (const p of [a+.113,b-.113]) {
          dark.quad(f(p,level,d),f(p,level,end),f(p,level+.042,end),f(p,level+.042,d));
          dark.triangle(f(p,level,d),f(p,level-.19,d),f(p,level,end));
        }
        for (const distance of [d+.243,end]) {
          face(trim,f,a+.113,b-.113,level,level+.042,distance);
        }
      }
    }

    const span = x/2;
    const centres = [-1.5*span,-.5*span,.5*span,1.5*span];
    for (let floor=0;floor<6;floor++) {
      const y = grade+floor*pitch;
      for (let j=0;j<16;j++) {
        const l = -x+span*j/4, r = l+span/4;
        if (j%4===2) {
          opening(south,l,r,2.188,j,floor);
          if ((floor+j)%4!==2) condenser(south,(l+r)/2-.536,y+.126);
        } else loggia(l,r,j,floor);
      }
      for (const [k,u] of centres.entries()) {
        const cell = 16+k*5;
        const cuts = [u-span/2,u-4.03,u-1.316,u+1.316,u+4.03,u+span/2];
        for (let j=0;j<5;j++) {
          const width = j===2 ? 1.667 : j%2===0 ? 1.764 : 1.065;
          opening(north,cuts[j],cuts[j+1],width,cell+j,floor,j===2 && floor===0);
        }
      }
      // The gable ends are largely blank. The one strip of utility
      // windows and condensers is close to the north corner on each end.
      for (const [i,f] of ends.entries()) {
        const centre = i===0 ? -rear+2.08 : rear-2.08;
        const left = i===0 ? -rear : -front, right = i===0 ? front : rear;
        const l = centre-1.43, r = centre+1.43;
        const m = floor ? wall : base;
        face(m,f,left,l,y,y+pitch);
        face(m,f,r,right,y,y+pitch);
        opening(f,l,r,1.362,36+i,floor);
        if ((i+floor)%4!==1) condenser(f,centre+.264,y+.156);
        const h = y+pitch-.057;
        face(base,f,left+.574,right-.574,h,h+.033,.017);
        ledge(base,f,left+.574,right-.574,h,.017);
        // Alternating coloured quoins alongside each corner drain.
        for (const u of [left+.084,right-.369]) {
          for (const y0 of [y+.11,y+1.49]) {
            face(base,f,u,u+.285,y0,y0+.664,.031);
            ledge(base,f,u,u+.285,y0+.664,.031);
          }
        }
        if (floor<3) {
          // Guard bars are carried by two rails just outside the jambs.
          for (const k of [y+.83,y+2.347]) {
            ledge(dark,f,centre-.737,centre+.737,k,.179);
            face(dark,f,centre-.737,centre+.737,k,k+.042,.179);
          }
          for (let j=-3;j<=3;j++) {
            const u = centre+j*.191;
            face(trim,f,u-.015,u+.015,y+.872,y+2.347,.179);
          }
        }
      }
    }
    for (const f of [north,south]) face(base,f,-x,x,-.03,grade);
    face(base,ends[0],-rear,front,-.03,grade);
    face(base,ends[1],-front,rear,-.03,grade);
    for (const [west,f] of ends.entries()) {
      const left = west===0 ? -rear : -front, right = west===0 ? front : rear;
      for (const u of [left+.45,right-.45]) {
        sides(base,f,u-.051,u+.051,-.03,eave,.138);
        face(trim,f,u-.051,u+.051,-.03,eave,.138);
        for (let i=0;i<6;i++) {
          const b = grade+pitch*i+.4;
          face(dark,f,u-.051,u+.051,b,b+.074,.15);
          dark.quad(f(u-.051,b,.138),f(u+.051,b,.138),f(u+.051,b,.15),f(u-.051,b,.15));
        }
      }
    }

    // Drainpipes return to the render between modules, clear of the
    // projecting windows. Narrow pale strips catch the low river light.
    for (const f of [south,north]) for (let j=1;j<4;j++) {
      const u = -x+span*j;
      sides(base,f,u-.047,u+.047,grade,eave,.115);
      face(trim,f,u-.047,u+.047,grade,eave,.115);
    }
    const tileBase = eave+.291, ridge = tileBase+2.038;
    const band = (f: Face,half: number,d: number) => {
      face(trim,f,-half,half,eave,tileBase-.108,d);
      face(dark,f,-half,half,tileBase-.108,tileBase,d);
    };
    trim.quad([-rx,eave,-rz],[rx,eave,-rz],[rx,eave,rz],[-rx,eave,rz]);
    band(north,rx,rz-rear);
    band(south,rx,rz-front);
    for (const f of ends) {
      band(f,rz,rx-x);
      wall.triangle(f(-rz,tileBase,rx-x),f(rz,tileBase,rx-x),f(0,ridge,rx-x));
    }
    // Single continuous ridge. Low ventilation housings interrupt the
    // otherwise straight eaves. Set each side cheek on the roof slope.
    for (const sign of [-1,1]) {
      roof.quad([-rx,tileBase,sign*rz],[rx,tileBase,sign*rz],[rx,ridge,0],[-rx,ridge,0]);
      const y = ridge-.152*(ridge-tileBase)/rz;
      roof.quad([-rx,y,sign*.152],[rx,y,sign*.152],[rx,ridge+.091,0],[-rx,ridge+.091,0]);
      for (const end of [-rx,rx]) roof.triangle([end,y,sign*.152],[end,ridge,0],[end,ridge+.091,0]);
      const f = localFace(0,0,sign===1 ? 0 : Math.PI);
      for (const c of centres) {
        const d = rz-.191, end = d-1.256;
        const start = ridge-d*(ridge-tileBase)/rz;
        const high = ridge-end*(ridge-tileBase)/rz;
        const wing = sign===1 ? .762 : .536;
        const l = c-wing, r = c+wing;
        face(trim,f,l,c-.21,start,high,d);
        face(trim,f,c+.21,r,start,high,d);
        face(dark,f,c-.21,c+.21,start,high,d);
        trim.triangle(f(l,high,d),f(r,high,d),f(c,high+.201,d));
        for (const u of [l,r]) {
          wall.triangle(f(u,start,d),f(u,high,d),f(u,high,end));
          roof.triangle(f(u,high,d),f(c,high+.201,d),f(u,high,end));
          roof.triangle(f(c,high+.201,d),f(c,high,end),f(u,high,end));
        }
      }
    }
    for (const batch of all) batch.flush();
    const result = group();
    // The block anchor is at -0.65, while street level is at -1.
    for (const child of result.children as Mesh[]) child.geometry.rotateY(-bearing).translate(0,-.35,0);
    return result;
  },
};
