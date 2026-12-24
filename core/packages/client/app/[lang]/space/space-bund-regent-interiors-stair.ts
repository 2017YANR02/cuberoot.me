import * as THREE from 'three';
import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { both, pi, samples, type Studio } from './space-bund-regent-interiors-kit';
import type { Furniture } from './space-bund-regent-interiors-furniture';
import type { Salon } from './space-bund-regent-interiors-salon';

// Relative to the lobby finish. Public floors share a genuine opening, so a
// camera at either landing can see the piano through the eye of the stair.
export const restaurant = 4.92;
export const lobbyCeiling = 4.268;
export const diningCeiling = 4.394;

export function stairAtrium(k: Studio, f: Furniture, salon: Salon) {
  const { m, add, box, rod, disc, ring, slab, strip, turn, tube, place, span } = k;
  const { candles, sofa, pedestal, fruit, books } = f;
  const hole = 3.686, square = 3.92;
  const inner = 1.643, outer = 3.322;
  const rise = restaurant, apron = .336, ceiling = lobbyCeiling;

  function deck(w: number, d: number, x: number, z: number, y: number, up: boolean) {
    const pitch = up ? .23 : .348;
    const panel = new THREE.PlaneGeometry(w,d,Math.ceil(w/pitch),Math.ceil(d/pitch));
    add(up ? m.tile : m.plaster,panel.rotateX((up?-1:1)*pi/2),x,y,z);
  }
  function horizontal(y: number, up: boolean) {
    deck(31.2,9-square,0,(-square-9)/2,y,up);
    deck(31.2,10.8-square,0,(square+10.8)/2,y,up);
    for (const s of both) deck(15.6-square,2*square,s*(15.6+square)/2,0,y,up);
    for(let i=0;i<6;++i) strip(up ? m.tile : m.plaster,112,(u,outside) => {
      const a = (up?1:-1)*u*2*pi;
      const x = Math.cos(a), z = Math.sin(a);
      const r = hole + (square/Math.max(Math.abs(x),Math.abs(z))-hole)*(i+Number(outside))/6;
      return [r*x,y,r*z];
    });
  }
  function arcPoint(a: number, r: number, y: number): Vec3 {
    return [r*Math.cos(a),y,r*Math.sin(a)];
  }
  function guard(a: Vec3, b: Vec3) {
    span([a[0],a[2]],[b[0],b[2]],length => {
      k.pane(0,rise+.526,0,length,1.054);
      box(m.gold,0,rise+.041,0,length,.074,.036);
      box(m.wenge,0,rise+1.057,0,length+.014,.043,.062);
      box(m.bronze,-length/2,rise+.542,0,.027,1.051,.044);
    });
  }
  function landing() {
    horizontal(ceiling,false);
    horizontal(rise,true);
    strip(m.plaster,112,(u,up) => arcPoint(u*2*pi,hole,up?rise:ceiling));
    ring(m.glow,0,ceiling+.033,0,hole-.023,.017,hole-.023,false,96);
    ring(m.wenge,0,ceiling-.032,0,hole,.058,hole,false,96);
    const a0 = 2*pi-Math.asin(outer/hole), a1 = 2*pi-Math.asin(inner/hole);
    const shape = samples<Point>(18,t => {
      const a = a0+(a1-a0)*t;
      return [hole*Math.cos(a),hole*Math.sin(a)];
    });
    const connection: Point[] = [[0,-inner],[0,-outer],...shape];
    slab(m.plaster,connection,rise-.241,.238);
    k.deck(m.tile,connection,rise,true,.251);
    for (const a of [a0,a1]) {
      const z = hole*Math.sin(a);
      guard([0,rise,z],arcPoint(a,hole,rise));
    }
    const angles = samples(29,t => a1+(a0+2*pi-a1)*t);
    for (let i=1;i<angles.length;++i) guard(arcPoint(angles[i-1],hole,rise),arcPoint(angles[i],hole,rise));
  }

  function flight() {
    const count = 28;
    const angle = (u: number) => .653+(1.5*pi-.653)*u;
    const y = (u: number) => apron + (rise-apron)*u;
    const stepPoint = (u: number,r: number): Point => [r*Math.cos(angle(u)),r*Math.sin(angle(u))];
    for (let i=0;i<count;++i) {
      const a=i/count,b=(i+1)/count,mid=(a+b)*.5;
      slab(m.satin,[stepPoint(a,inner),stepPoint(a,outer),stepPoint(mid,outer),stepPoint(b,outer),
        stepPoint(b,inner),stepPoint(mid,inner)],y(a)-.064,y(b)-y(a)+.064);
      const start = arcPoint(angle(a),inner+.078,y(b)-.031);
      const finish = arcPoint(angle(a),outer-.078,y(b)-.031);
      rod(m.glow,start,finish,.011,.017,false);
      if (i%2===0) {
        place(...arcPoint(angle(mid),outer-.089,y(mid)+.244),angle(mid),() => {
          box(m.gold,0,0,0,.041,.113,.119,.018);
          box(m.wick,-.019,0,0,.028,.077,.086,.012);
        });
      }
    }
    const edge = (u: number,r: number,offset: number) => arcPoint(angle(u),r,y(u)+offset);
    strip(m.plaster,112,(u,out) => edge(1-u,out?outer:inner,-.238));
    for (const r of [inner,outer]) {
      const sides = [r-.081,r+.081];
      const railPoint = (u: number) => edge(u,r,1.039);
      for (const s of both) {
        const radial = r+s*.081;
        strip(m.plaster,112,(u,hi) => edge(s<0?u:1-u,radial,hi?1.02:-.239));
      }
      strip(m.satin,112,(u,out) => edge(u,sides[+out],1.02));
      strip(m.plaster,112,(u,out) => edge(1-u,sides[+out],-.239));
      tube(m.wenge,samples(72,railPoint),.059,112);
      tube(m.gold,samples(72,t => edge(t,r,1.006)),.04,112);
      for (const t of [0,1]) {
        const [x,,z] = edge(t,r,0);
        const bottom = Math.max(.003,y(t)-.239);
        disc(m.plaster,x,(bottom+y(t)+1.02)*.5,z,.082,y(t)+1.02-bottom,.082,1,14);
        disc(m.wenge,x,y(t)+1.039,z,.063,.082);
      }
    }
    for (let i=0;i<3;++i) {
      const r=3.974-i*.205;
      disc(m.satin,0,.056+.112*i,0,r,.112,r,1,76);
      ring(m.glow,0,.069+.112*i,0,r,.013,r,false,76);
    }
  }

  function backdrop() {
    const from = .491*pi, to=1.53*pi;
    strip(m.wenge,96,(u,up) => arcPoint(from+(to-from)*u,4.249,up?ceiling:.003));
    for (let i=0;i<=63;++i) {
      const a = from+(to-from)*i/63;
      place(...arcPoint(a,4.187,0),a,() => {
        box(m.shale,0,ceiling*.5,0,.088,ceiling,.155,.023);
        box(m.ink,.038,ceiling*.5,.08,.081,ceiling,.025);
      });
    }
    place(0,apron,0,0,() => {
      disc(m.pearl,0,.012,0,1.572,.024,1.572,1,54);
      place(-.092,.026,.071,-1.354,() => salon.grandPiano(false));
    });
    // Two ends of the raised landing and a pair of hurricane lanterns.
    sofa(1.326,-4.256,0,1.914,m.aqua,[m.aqua,m.grey]);
    pedestal(2.422,-3.778,.302,.527);
    books(2.444,.534,-3.716,2);
    fruit(2.413,.607,-3.847);
    for (const s of both) {
      for (let i=0;i<2;++i) {
        const x = 2.519+.405*i,z = s*(3.08-.118*i),h = .734-.204*i;
        box(m.wenge,x,.081,z,.302,.161,.316);
        for (const a of both) for (const b of both)
          box(m.bronze,x+.141*a,.15+h/2,z+.146*b,.014,h,.014);
        box(m.wenge,x,.151+h,z,.325,.022,.329);
        candles(x,.163,z,h*.77);
      }
      box(m.shell,3.818,2.139,4.279*s,.65,4.273,.868);
      box(m.shale,4.152,2.135,4.279*s,.05,4.244,.738);
      box(m.bronze,4.218,3.732,4.279*s,.071,.074,.639,.029);
      box(m.glow,4.251,3.718,4.279*s,.064,.051,.594,.026);
    }
    turn(m.bronze,0,ceiling,0,[[hole,-.071],[hole+.043,-.065],[hole+.044,-.027]],1,96);
  }
  place(0,0,5,0,() => {
    landing();
    flight();
    backdrop();
  });
}
