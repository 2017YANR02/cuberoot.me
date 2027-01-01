import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import type { Axis } from './space-shanghai-banks31-nanmatou-plan';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';

type Car = {u: number; v: number; width: number; length: number; height: number; facing: number; coat?: string};

export function parkedCars(p: Plot, axis: Axis, grade: number, parked: Car[], streetView=false) {
  const { point, box } = stations(p,axis);
  if (streetView) p.surface('tinted-auto','glazing',0x43535c,.447,.235,.026);
  // Separate waist and shoulder bands. Flat centre faces and clipped
  // corners allow the front/rear slopes and the lamps to read at a distance.
  for (const [i, car] of parked.entries()) {
    const { u, v, width, length, height, facing } = car;
    const r = width / 2, d = length / 2, h = grade + height;
    const coat = car.coat ?? ['shell','zinc','liner','shell','panel','rust','ink'][i % 7];
    const at = (a: number, y: number, b: number): Vec3 => {
      const [x,z] = point(u + a * facing, v + b * facing);
      return [x,y,z];
    };
    const ring = (w: number, lo: number, hi: number, y: number, c: number) =>
      [at(-w+c,y,lo),at(w-c,y,lo),at(w,y,lo+c),at(w,y,hi-c),
        at(w-c,y,hi),at(-w+c,y,hi),at(-w,y,hi-c),at(-w,y,lo+c)];
    const belt = (mat: string, a: Vec3[], b: Vec3[]) => {
      for (let j = 0; j < 8; j++) {
        const n = (j+1) % 8;
        p.quad(mat,a[j],b[j],b[n],a[n]);
      }
    };
    const suv = height > 1.6;
    const base = ring(r-.09,-d+.06,d-.08,grade+.22,.293);
    const sill = ring(r,-d,d,grade+.47,.262);
    const lower = ring(r-.021,-d+.055,d-.08,grade+.91,.238);
    const window = ring(r-.102,-d+(suv ? .32 : .67),d-.84,grade+.986,.125);
    const roof = ring(r-.227,-d+(suv ? .516 : 1.06),d-1.67,h-.059,.117);
    belt('ink',base,sill);
    belt(coat,sill,lower);
    belt(coat,lower,window);
    belt(streetView?'tinted-auto':'liner',window,roof);
    if (streetView) {
      // Reuse the waist and roof stations instead of placing a second
      // shell over the glazing. The car envelope includes 27 mm per side.
      for (const j of [2,6]) {
        p.beam('zinc',window[j],window[j+1],.044,4);
        p.beam('ink',roof[j],roof[j+1],.052,4);
      }
      for(const s of [-1,1]) {
        const atSide=(y:number,z:number)=>at(s*(r+.008),grade+y,z);
        p.beam('ink',at(s*(r-.087),grade+.991,-.744),at(s*(r-.209),h-.062,-.691),.112,4);
        p.beam('zinc',at(s*(r-.086),grade+.999,d-.961),at(s*(r-.204),h-.064,d-1.788),.058,4);
        for(const z of [-.754,.399]) p.beam('liner',atSide(.388,z),atSide(.879,z),.027,4);
        for(const z of [-.672,.497]) p.beam('zinc',atSide(.818,z),atSide(.818,z+.139),.036,4);
        p.beam('liner',at(.618*s,grade+1.011,d-.851),at(.249*s,grade+1.092,d-.924),.029,4);
        p.beam('zinc',at(.651*s,grade+.639,d+.011),at(.672*s,grade+.49,d+.008),.049,4);
        box('signal',u+s*.761,v-facing*(d-.147),grade+.751,.085,.253,.121);
      }
      for (const k of [-1,0,1]) box('panel',u,v+facing*(d+.021),grade+.636+k*.057,.618,.023,.017);
      box('ink',u,v-facing*(d+.006),grade+.773,.513,.035,.089);
      box('zinc',u,v-facing*(d+.031),grade+.762,.148,.021,.071);
    }
    const top = at(0,h,-.33);
    for (let j = 0; j < 8; j++) p.tri(coat,roof[j],top,roof[(j+1)%8]);
    // The old open-ended wheel struts left holes below the belt.
    // Use one shared rim for the tread, side wall and hub. Wind the
    // opposite side in reverse so the outward faces survive back culling.
    function wheel(s:number,z:number) {
      const rim=(j:number,depth:number,radius:number)=>{
        const t=s*Math.PI*j/5;
        return at(s*(r+depth),grade+.333+radius*Math.cos(t),z+radius*Math.sin(t));
      };
      const centre=at(s*(r+.029),grade+.333,z);
      for (let j=0;j<10;j++) {
        const a=rim(j,-.186,.332),b=rim(j+1,-.186,.332);
        const c=rim(j+1,.016,.332),e=rim(j,.016,.332);
        const h=rim(j,.019,.194),k=rim(j+1,.019,.194);
        p.quad('ink',a,b,c,e);
        p.quad('ink',e,c,k,h);
        p.tri(j%2?'panel':'zinc',h,k,centre);
      }
    }
    for (let j=0;j<8;j++) p.tri('ink',base[j],base[(j+1)%8],at(0,grade+.263,0));
    box('ink',u,v+facing*(d-.023),grade+.597,.701,.066,.273);
    for (const end of [-1,1]) box('zinc',u,v+end*(d+.011),grade+.529,.486,.032,.139);
    for (const s of [-1,1]) {
      if(!streetView) p.beam(coat, at(s*(r-.091),grade+.91,-.381),at(s*(r-.22),h-.02,-.37),.106);
      for (const t of [-1,1]) {
        wheel(s,t*(d-.811));
        box('zinc',u+s*(r-.014),v+facing*(.325+t*.59),grade+.839,.072,.225,.043);
      }
      box('signal',u + s*.517,v-facing*(d-.015),grade+.771,.454,.133,.175);
      box('shell',u + s*.526,v+facing*(d-.057),grade+.732,.458,.131,.164);
    }
  }
}
