import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { roundedPlan, wall, type Face, type Lot } from './space-shanghai-block';
import { guestFloor, level, orient, pair, seq, workshop, type Mat } from './space-shanghai-bund-hyatt-kit';
import { wingPlan } from './space-shanghai-bund-hyatt-towers';
import { regentFinish } from './space-bund-regent-interiors-finish';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { skyStorey } from './space-shanghai-hyatt-sky-suite-plan';

export type Suite = ReturnType<typeof fittings>;
export const quarter = Math.PI / 2;
export const base = level(guestFloor);
const suiteName = 'Hyatt West Tower Deluxe Bund Suite';

export function fittings(lots: Lot, material: MaterialFactory, font: Font) {
  // Reuse the tower's plan, furniture coordinates, glass, finishes and
  // guest-room bounce grid. No other wing or floor is generated here.
  const s = workshop(lots,material,font);
  const { g,m,cap,drum,box,oval,lamp } = s;
  const wing = wingPlan(s,-1), f = orient(wing.tip,0,0,0,base);
  g.group.name = suiteName;
  const accent = (name: string, color: number, metal: number, rough: number, light: number) => {
    const mat = material(color,metal,rough,light);
    mat.name = suiteName+' '+name;
    return mat;
  };
  m.linen = regentFinish(accent('dove grey boucle',0xafa9a1,.008,.875,.452),'cloth');
  m.rose = regentFinish(accent('dusty rose upholstery',0xd79485,.012,.812,.438),'velvet');
  m.wool = regentFinish(accent('champagne cut pile',0xcbbaa2,.011,.925,.363),'rug');
  m.oak = regentFinish(accent('honey wood panels',0xc79566,.016,.566,.332),'walnut');
  m.wood = regentFinish(accent('dark walnut',0x684434,.048,.386,.308),'walnut');
  const enamel=accent('glazed porcelain',0xf7f4ed,.046,.205,.356);
  const mirror=accent('smoke silver',0x829aa3,.657,.114,.217);
  const screen=accent('standby screen',0x17222a,.341,.109,.055);
  const brass=accent('satin brass',0xc59a65,.541,.322,.188);
  const ink=accent('midnight lacquer',0x423731,.082,.263,.207);
  const peach=accent('apricots',0xf09a40,.015,.532,.251);
  const silk=accent('warm gauze',0xe7dac2,.011,.798,.389);
  silk.side=THREE.DoubleSide;
  for (const mat of Object.values(m)) mat.name=mat.name.replace('Hyatt on the Bund',suiteName);
  const finish=()=>{
    const result=s.complete();
    // Bake at the reference guest-floor elevation. Shift the finished
    // meshes once, keeping the original parent origin at ground datum.
    const dy=level(skyStorey)-base;
    for (const mesh of result.children as THREE.Mesh[]) {
      mesh.geometry.translate(0,dy,0);
    }
    return result;
  };

  // Horizontal rings control the rollover of upholstery,
  // cushions, stone vessels and their rims. All radii are semi-axes.
  type Section = [y: number, xRadius: number, zRadius: number];
  function shape(at: Face, rings: Section[], cover: Mat, power=3.6, steps=24, close=true) {
    const rows = rings.map(([,w,d])=>roundedPlan(at,w,d,power,steps));
    const y=at(0,0)[1];
    for (let i=1;i<rows.length;i++)
      wall(g,rows[i-1],y+rings[i-1][0],y+rings[i][0],cover,rows[i]);
    if (close) {
      cap(rows[0],y+rings[0][0],cover,[],true);
      cap(rows.at(-1)!,y+rings.at(-1)![0],cover);
    }
    return rows;
  }
  // Recessed visible wafer with a diffusing disk below the trim.
  function down(at: Face, x: number, z: number, y=3.083, strength=.174) {
    drum(at,x,y,z,.082,.027,m.bronze,.082,16);
    drum(at,x,y-.018,z,.068,.013,m.opal,.068,16);
    lamp(at(x,y-.18,z),strength);
  }
  function controls(at: Face, count: number) {
    box(at,0,0,0,.081*count+.033,.124,.026,ink);
    for(const i of seq(count)) {
      const x=(i-(count-1)/2)*.081;
      box(at,x,.003,.018,.068,.087,.009,m.bronze);
      box(at,x,.027,.024,.025,.005,.004,brass);
    }
  }
  // Rectangular recessed seams and directional grain are independent of
  // the room orientation, avoiding extra textures for close-up details.
  function wallPanels(at: Face, width: number, n: number, height: number, cover: Mat) {
    const pitch=width/n;
    for (const i of seq(n)) {
      const x=(i-(n-1)/2)*pitch;
      box(at,x,height/2,.012,pitch-.008,height-.018,.026,cover);
    }
    box(at,0,.052,.031,width,.098,.046,m.bronze);
    box(at,0,.109,.044,width,.006,.019,brass);
    box(at,0,height-.081,.043,width,.151,.093,cover);
    box(at,0,height-.166,.068,width,.021,.024,m.opal);
  }
  // Turned stems with a distinct stem shadow, lip and flared foot.
  function vase(at: Face, x: number, z: number, y: number, count=5) {
    const p=orient(at,x,z,0,y);
    shape(p,[[0,.057,.057],[.045,.086,.086],[.104,.076,.076],[.16,.029,.029],[.189,.042,.042]],enamel,2,16);
    drum(p,0,.191,0,.038,.006,ink);
    for (const i of seq(count)) {
      const t=2.4*i, b=count===1?.037:.087, h=.382+.045*Math.sin(t);
      const u=b*Math.cos(t),v=b*Math.sin(t);
      g.beam(p(0,.19),p(u,h,v),.006,m.leaf);
      const leaf=orient(p,.72*u,.72*v,t,.269);
      oval(leaf,.043,.015,0,.064,.011,.019,m.leaf);
      const bloom=orient(p,u,v,t,h);
      for (const j of seq(5)) {
        const petal=orient(bloom,0,0,j*1.25664);
        oval(petal,.019,.011,0,.032,.022,.022,i%3===1?m.rose:m.crimson);
      }
      oval(bloom,0,.034,0,.013,.01,.013,peach);
    }
  }
  function cup(at: Face,x: number,z: number,y: number,turn=0) {
    const c=orient(at,x,z,turn,y);
    drum(c,0,.006,0,.063,.012,enamel,.081,20);
    drum(c,0,.017,0,.03,.013,m.bronze,.029,16);
    drum(c,0,.053,0,.032,.066,enamel,.045,20,true);
    drum(c,0,.08,0,.044,.004,m.wood,.044,20);
    drum(c,0,.087,0,.045,.003,brass,.045,20,true);
    const h=(t:number):Vec3=>c(.039+.028*Math.cos(t),.056+.023*Math.sin(t));
    for(const i of seq(6))g.beam(h(-1.592+i*.534),h(-1.592+(i+1)*.534),.006,enamel,.006,true);
  }
  return { ...s, f, wing, finish, enamel, mirror, screen, brass, ink, peach, silk,
    shape, down, controls, wallPanels, vase, cup };
}

// A single flexible piece of fabric, with a weighted hem and a changing
// pleat depth at the tie. The strip follows the local glazing tangent.
export function folds(s: Suite, at: Face, width: number, height: number, n: number, cover: Mat) {
  const {quad}=s;
  const point=(i:number,h:number) => {
    const t=i/(n*6), angle=t*n*2*Math.PI;
    const gather=Math.exp(-((h-.46)**2)/.035);
    return at((t-.5)*width*(1-.21*gather),.017+h*height+.009*Math.sin(angle)*(1-h),
      (.079-.025*h-.024*gather)*Math.cos(angle+.265*h)+.008*Math.sin(angle*2.2));
  };
  const rows=[0,.016,.19,.37,.46,.6,.93,.986,1];
  for (const i of seq(n*6)) for (const j of seq(rows.length-1)) {
    const a=rows[j], b=rows[j+1];
    quad(j===0?s.silk:cover,point(i,a),point(i+1,a),point(i+1,b),point(i,b));
  }
}

export function pull(s: Suite, at: Face, w: number, tone: Mat) {
  const {box}=s;
  for (const d of pair) box(at,d*(w/2-.023),0,.02,.021,.031,.047,tone);
  box(at,0,0,.047,w,.023,.018,tone);
}
