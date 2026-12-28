import * as THREE from 'three';
import { localFace, panel, type Face } from './space-shanghai-block';
import { hall, pair, salons, type Terminal } from './space-shanghai-bund-terminal-kit';
import type { Vec3 } from './space-state';

const turn = Math.PI*2;

// Circular panels and turned fittings have a common centre. Only the
// visible top or bottom is capped, avoiding internal faces at the joins.
export function disc(k: Terminal, x: number, y: number, z: number, r: number, mat: THREE.Material, n=12, below=false) {
  const point = (j: number): Vec3 => [x+r*Math.cos(j*turn/n),y,z+r*Math.sin(j*turn/n)];
  const b = k.batch(mat);
  for (let i=0; i<n; i++) b.triangle([x,y,z],point(below ? i : i+1),point(below ? i+1 : i));
}

function chair(k: Terminal, f: Face, y: number, mat: THREE.Material) {
  const { m, g, rod, batch } = k;
  const at = (u: number, h: number, d: number) => f(u,y+h,d);
  for (const side of pair) {
    rod(at(side*.192,0,-.193),at(side*.183,.428,-.144),.031,m.walnut);
    rod(at(side*.188,0,.216),at(side*.183,.429,.171),.031,m.walnut);
  }
  panel(g,f,[.478,.101,.452],[0,y+.451,0],mat);
  // Slightly splayed upholstered back, with a separate brass head rail.
  const back = batch(mat);
  const a = (s: number, d: number) => at(s*.211,.494,d+.162);
  const b = (s: number, d: number) => at(s*.242,.881,d+.222);
  for (const s of pair) {
    const d = s>0 ? .078 : 0;
    back.quad(a(s,d),a(s,.078-d),b(s,.078-d),b(s,d));
    back.quad(a(-s,d),a(s,d),b(s,d),b(-s,d));
  }
  back.quad(b(-1,.078),b(1,.078),b(1,0),b(-1,0));
  rod(b(-1,.041),b(1,.041),.024,m.gold);
}

function setting(k: Terminal, f: Face, y: number) {
  const { m, batch } = k;
  const [x,,z] = f(0,0,-.658);
  disc(k,x,y+.012,z,.145,m.linen,10);
  const a=f(-.055,y+.026,-.607), b=f(.055,y+.026,-.607);
  const c=f(0,y+.148,-.698), d=f(0,y+.019,-.738);
  batch(m.ivory).triangle(a,b,c);
  batch(m.ivory).triangle(a,c,d);
  batch(m.ivory).triangle(b,d,c);
}

// Banquet hall and private rooms share chairs, plates, folded napkins and
// timber round tables. The large hall adds a draped perimeter and turntable.
export function roundTable(k: Terminal, x: number, y: number, z: number, privateRoom = false, index = 0) {
  const { m, rod, batch } = k;
  const r = privateRoom ? .89 : 1.013, count = privateRoom ? 6 : 8;
  const upholstery = privateRoom ? index%2 ? m.ocean : m.velvet : m.ivory;
  const top = y+.774;
  rod([x,y,z],[x,y+.737,z],.37,m.walnut,10);
  rod([x,top-.083,z],[x,top,z],r*2,m.walnut,20);
  disc(k,x,top,z,r,privateRoom ? m.walnut : m.linen,20);
  disc(k,x,top+.023,z,.449,m.gold,14);
  disc(k,x,top+.026,z,.426,m.marble,14);
  if (!privateRoom) {
    const hem = (i: number, high: boolean): Vec3 => {
      const a = turn*i/28, radius = high ? r+.002 : r+.014+.029*(i%2);
      return [x+radius*Math.cos(a),high ? top-.003 : y+.166+.016*(i%2),z+radius*Math.sin(a)];
    };
    for (let i=0; i<28; i++)
      batch(m.linen).quad(hem(i,false),hem(i,true),hem(i+1,true),hem(i+1,false));
  }
  for (let i=0; i<count; i++) {
    const a = turn*i/count+.061*index;
    const f = localFace(x-(r+.28)*Math.sin(a), z+(r+.28)*Math.cos(a), a);
    chair(k,f,y,upholstery);
    setting(k,f,top);
  }
  k.drum(x,top+.026,z,.119,.161,m.gold,8,.092);
  const petals = (index%2 ? m.velvet : m.ivory);
  for (let j=0; j<3; j++) {
    const a=turn*j/3;
    k.g.add(new THREE.IcosahedronGeometry(.097,0),petals,[x+.073*Math.cos(a),top+.239+.016*j,z+.073*Math.sin(a)]);
  }
}

function chandelier(k: Terminal, x: number, z: number) {
  const { m, rod } = k;
  const at = (i: number, r: number, y: number): Vec3 => [x+r*Math.cos(turn*i/18),y,z+r*Math.sin(turn*i/18)];
  const h = hall+3.455;
  for (let j=0; j<18; j++) {
    if (j%6===0) rod(at(j,.317,salons-.34),at(j,1.176,h),.021,m.gold);
    rod(at(j,1.176,h),at(j+1,1.176,h),.076,m.gold);
    rod(at(j,1.164,h-.05),at(j+1,1.164,h-.05),.035,m.lamp);
    rod(at(j,1.176,h-.062),at(j,1.176,h-.331-.143*Math.cos(j*turn/6)),.052,m.lamp);
  }
}

function dais(k: Terminal) {
  const { g, m, rod, drum } = k;
  g.box([12.45,.176,4.03],[2.32,hall+.088,-10.262],m.walnut);
  g.box([12.23,.036,.101],[2.32,hall+.149,-8.221],m.gold);
  g.box([10.94,4.127,.549],[2.32,hall+2.217,-11.669],m.ocean);
  // Three flowing ribbons in the fluted wall behind the stage.
  for (const side of pair) for (let j=0; j<9; j++) {
    const x = 2.32+side*(4.41+j*.212);
    g.box([.126,4.258,.31],[x,hall+2.193,-11.431],j%3===0 ? m.gold : m.walnut);
  }
  for (let i=-1; i<=1; i++) {
    const at = (j: number): Vec3 => {
      const t=j/26;
      return [-1.96+8.56*t,hall+2.28+.41*Math.sin(turn*t-.19*i)+i*(.076+.293*Math.sin(Math.PI*t)),-11.363-.032*i];
    };
    for (let j=0; j<26; j++) rod(at(j),at(j+1),i===0 ? .045 : .029,i===0 ? m.lamp : m.gold);
  }
  for (const side of pair) for (const end of pair) {
    const x = 2.32+side*5.66, z = -9.64+.574*end;
    drum(x,hall+.176,z,.369,.914+.291*end,m.gold,12,.218);
    g.add(new THREE.IcosahedronGeometry(.385,1),m.ivory,[x,hall+1.235+.291*end,z]);
  }
}

function waitingArea(k: Terminal) {
  const { g, m, rod } = k;
  for (const x of [-25.53,-15.3,-7.68]) {
    const z = -10.241;
    g.box([5.154,.353,.941],[x,hall+.205,z],m.walnut);
    g.box([5.251,.886,.242],[x,hall+.672,z-.423],m.ocean);
    for (const side of pair) g.box([.194,.611,.968],[x+side*2.564,hall+.417,z],m.ocean);
    for (let i=-2; i<=2; i++)
      g.box([.971,.184,.746],[x+.98*i,hall+.443,z+.082],m.ocean);
    rod([x-2.46,hall+.216,z+.491],[x+2.46,hall+.216,z+.491],.047,m.gold);
    for (const side of pair) {
      const u=x+side*1.132;
      k.drum(u,hall,z+1.411,.205,.436,m.gold,10,.129);
      k.drum(u,hall+.432,z+1.411,.584,.07,m.marble,12);
    }
  }
}

export function banquet(k: Terminal) {
  const { g, m, rod } = k;
  const tables = [
    [-31.22,8.41],[-26.1,10.94],[-21.04,12],[-16,12.28],[-10.96,11.99],
    [-5.92,11.46],[-.88,10.27],[4.17,9.16],[9.21,7.64],[14.23,6.04],[19.28,4.26],
    [-26.8,5.86],[-21.41,6.467],[-16,6.65],[-10.59,6.18],[-5.18,5.83],
    [24.1,1.68],[27.5,-4.8],
  ];
  tables.forEach(([x,z],i)=>roundTable(k,x,hall,z,false,i));
  for (const [x,z] of [[-26,7.61],[-15.6,8.73],[-5.1,8.12],[5.3,5.718],[15.83,2.06],[2.32,-4.96]])
    chandelier(k,x,z);
  for (const [x,z] of [[-33.71,-2.91],[-25.18,-8.02],[-15.12,-8.18],[-7.11,-7.81],
    [10.77,-8.32],[23.15,-8.19],[31.5,-6.41],[-19.51,3.65],[-4.89,3.71],[12.1,2.84]]) {
    const h=salons-hall-.339;
    rod([x,hall,z],[x,hall+h,z],.394,m.ivory,12);
    k.drum(x,hall,z,.239,.219,m.gold,12,.212);
    k.drum(x,hall+h-.12,z,.337,.115,m.lamp,12,.416);
  }
  // Open buffet island on the landward side. The central aisle passes
  // between the island and the windows, clear of both stair landings.
  g.box([11.94,.998,1.389],[.444,hall+.499,-.86],m.walnut);
  g.box([12.13,.076,1.565],[.444,hall+1.02,-.86],m.marble);
  g.box([11.83,.049,.036],[.444,hall+.819,-.151],m.lamp);
  for (let i=0; i<8; i++) {
    const x=-4.484+1.393*i;
    k.drum(x,hall+1.058,-.828,.351,.109,m.silver,12,.394);
    k.g.add(new THREE.SphereGeometry(.368,12,4,0,turn,0,Math.PI/2).scale(1,.44,1),
      m.silver,[x,hall+1.16,-.828]);
    k.drum(x,hall+1.306,-.828,.054,.062,m.gold,8);
  }
  for (let j=0; j<6; j++) {
    const z = -8.7+j*3.954;
    if (z > -6.36 && z < -3.64) continue;
    const left = -32.2+Math.abs(j-2)*1.42, right = 25.5-Math.max(0,j-2)*7.34;
    rod([left,salons-.449,z],[right,salons-.449,z],.128,m.gold);
    rod([left,salons-.531,z],[right,salons-.531,z],.061,m.lamp);
  }
  waitingArea(k);
  dais(k);
}
