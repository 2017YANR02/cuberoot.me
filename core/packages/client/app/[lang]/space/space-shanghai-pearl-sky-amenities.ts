import type { Point } from './space-shanghai-block';
import { around, bay, lower, main, side, TAU, type Sky } from './space-shanghai-pearl-sky-kit';
import type { Vec3 } from './space-state';

// The published visit reports mention coffee in the sheltered 259 m room
// and viewing scopes upstairs. These removable furnishings are estimates,
// kept in small clusters, away from the three glazed doorways.
export function amenities(k: Sky) {
  for (const i of [29.5,31.5,36.5,38.5]) seats(k,i*bay,i===36.5);
  for (const i of [6.5,28.5,35.5]) scope(k,i*bay);
}

function seats(k: Sky, a: number, served: boolean) {
  const { m, drum, rod, profile, quad } = k;
  const f = around(a,13.69);
  const p = (u: number, y: number, z = 0) => f(u,lower+y,z);
  const ceiling = 262.66-lower;
  drum(m.white,p(0,ceiling-.046),.207,.094,16);
  drum(m.lamp,p(0,ceiling-.098),.126,.02,16);
  drum(m.nickel,p(0,.019),.259,.038,16,.201);
  drum(m.chrome,p(0,.372),.042,.684,10);
  drum(m.joint,p(0,.704),.114,.036,10,.179);
  drum(m.warm,p(0,.731),.403,.038,22,.424);
  drum(m.white,p(0,.752),.422,.017,22,.416);
  for (const s of side) {
    const u = s*.764;
    drum(m.nickel,p(u,.024),.208,.048,12,.137);
    drum(m.chrome,p(u,.229),.032,.388,10);
    drum(m.joint,p(u,.404),.127,.042,10,.175);
    drum(m.teal,p(u,.448),.209,.079,14,.224);
    const [x,,z] = p(u,0);
    const centre: Point = [x,z];
    const theta = a-s*Math.PI/2;
    // Curved timber half-shell on two chromed stays.
    const arc = 1.184;
    const low = lower+.494, high = lower+.817;
    profile(m.warm,[[.21,low],[.231,low],[.274,high-.012],[.271,high],[.248,high],[.21,low]],
      10,theta-arc,theta+arc,centre);
    const anchor = (b: number,r: number,y: number): Vec3 => [x+r*Math.cos(b),y,z+r*Math.sin(b)];
    for (const j of side) {
      const b=theta+j*arc;
      const end = [anchor(b,.21,low),anchor(b,.231,low),anchor(b,.274,high-.012),anchor(b,.248,high)];
      const [v,w,t,q] = j===1 ? end : end.reverse();
      quad(m.warm,v,w,t,q);
      rod(anchor(theta+j*.94,.163,lower+.417),anchor(theta+j*.94,.234,low+.123),.022,m.chrome,6);
    }
  }
  if (!served) return;
  for (const s of side) {
    const [x,,z]=p(.183*s,0,.071*s);
    const base = lower + .768;
    drum(m.white,[x,base-.002,z],.084,.013,14,.089);
    profile(m.white,[[.035,base],[.047,base+.077],[.049,base+.085],[.043,base+.085],[.042,base+.073]],
      14,0,TAU,[x,z]);
    drum(m.warm,[x,base+.076,z],.042,.005,14);
    const handle = (t: number) => p((.219+.034*Math.sin(t))*s,.812+.026*Math.cos(t),.071*s);
    for (let j=0;j<6;j++) rod(handle(j*Math.PI/6),handle((j+1)*Math.PI/6),.008,m.white,6);
  }
}

function scope(k: Sky, a: number) {
  const { m, drum, plate, rod } = k;
  const f = around(a,19.295,true);
  const p = (u: number,y: number,d: number) => f(u,main+y,d);
  drum(m.joint,p(0,.018,0),.224,.036,16);
  drum(m.chrome,p(0,.051,0),.185,.039,16,.117);
  drum(m.nickel,p(0,.529,0),.067,.935,12,.057);
  drum(m.joint,p(0,.969,0),.091,.077,12);
  drum(m.chrome,p(0,1.064,0),.099,.146,12,.113);
  plate(f,m.blue,[0,main+1.201,0],[.308,.153,.153]);
  plate(f,m.night,[0,main+1.205,.079],[.149,.096,.017]);
  plate(f,m.chrome,[0,main+1.232,.091],[.087,.014,.009]);
  plate(f,m.ice,[0,main+1.18,.093],[.047,.018,.012]);
  for (const s of side) {
    rod(p(s*.109,1.258,0),p(s*.128,1.447,0),.065,m.chrome);
    rod(p(s*.043,1.447,0),p(s*.182,1.447,0),.089,m.nickel,10);
    const lens = (d: number) => p(s*.073,1.482+.17*d,d);
    rod(lens(-.169),lens(.084),.135,m.nickel,12);
    rod(lens(-.201),lens(-.162),.152,m.joint,12);
    rod(lens(.076),lens(.143),.088,m.joint,10);
    rod(lens(.138),lens(.151),.099,m.chrome,10);
    // End lenses are real surfaces. The tubes would otherwise appear
    // open from the side of the aperture closest to the visitor.
    for (const t of side) {
      const centre = lens(t<0 ? -.202 : .152);
      const edge = (i: number): Vec3 => {
        const r = t<0 ? .076 : .0495;
        const theta = i*TAU*t/12;
        const x = r*Math.cos(theta), h = r*Math.sin(theta);
        const [dx,dy,dz]=p(x,h*.986,-h*.168);
        const at=p(0,0,0);
        return [centre[0]+dx-at[0],centre[1]+dy-at[1],centre[2]+dz-at[2]];
      };
      for (let j=0;j<12;j++) k.batch(m.night).triangle(centre,edge(j),edge(j+1));
    }
    rod(p(s*.181,1.444,0),p(s*.196,1.35,.087),.031,m.chrome,6);
    rod(p(s*.196,1.35,.087),p(s*.209,1.27,.112),.042,m.joint,8);
  }
}
