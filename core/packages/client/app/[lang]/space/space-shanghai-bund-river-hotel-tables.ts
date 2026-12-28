import * as THREE from 'three';
import { onFace, ribbon, type Face } from './space-shanghai-block';
import { dining, pair, pi, type RiverHotel } from './space-shanghai-bund-river-hotel-kit';
import { chair, turn } from './space-shanghai-bund-river-hotel-decor';

const y=dining+.023, top=y+.761;

function service(k: RiverHotel,f: Face) {
  const {g,m,disc,box}=k;
  // Each place setting faces the chair. Both glass and plate are hollow.
  const plate=new THREE.LatheGeometry([[.012,.003],[.09,.003],[.142,.022],[.146,.019]]
    .map(([r,h])=>new THREE.Vector2(r,h)),10);
  g.add(plate,m.silk,f(0,top+.008,0));
  const goblet=new THREE.LatheGeometry([[.036,.005],[.004,.013],[.004,.104],[.047,.138],[.041,.204]].map(([r,h])=>new THREE.Vector2(r,h)),7);
  g.add(goblet,m.clear,f(.152,top+.002,-.163));
  disc(f(.152,top+.058,-.163),.003,.101,m.silver,4);
  const rim=new THREE.CylinderGeometry(.042,.042,.005,8,1,true);
  g.add(rim,m.silver,f(.152,top+.205,-.163));
  for (const d of pair) {
    const napkin=new THREE.ConeGeometry(.082,.153,4);
    onFace(g,f,napkin.scale(1,1,.731).rotateZ(-d*.487).translate(d*.023,top+.098,0),m.silk);
    box(f,[.015,.007,.191],[d*.169,top+.007,.041],m.silver);
    box(f,[.028,.008,.071],[d*.169,top+.008,-.074],m.silver);
  }
}

function linen(k: RiverHotel,f: Face,w: number,d: number) {
  // White damask over a longer ivory undercloth. The bias at a corner
  // hangs lower than the short edge over each diner's knees.
  const {g,m,box}=k;
  box(f,[w,.045,d],[0,top-.027,0],m.silk);
  for (let i=0;i<4;i++) {
    const edge=turn(f,0,0,pi*.5*i),dx=(i%2?d:w)/2,dz=(i%2?w:d)/2;
    for(const layer of pair) {
      const above=layer>0;
      const pts=[],hem=[];
      for(let j=0;j<=8;j++) {
        const a=j*.25-1, corner=Math.pow(a,6);
        const fold=.018*(1-corner)*Math.cos(21*a+.2*i);
        const h=(above?.293:.471)+.134*corner+.021*Math.cos(4.37*a);
        const flare=(above?.093:.074)+fold;
        const tuck=above?0:.025;
        pts.push(edge(a*(dx-tuck),top-(above?.003:.037),dz-tuck));
        hem.push(edge(a*(dx+flare*corner),top-h,dz+flare));
      }
      ribbon(g,pts,hem,above?m.silk:m.ivory);
    }
  }
}

export function table(k: RiverHotel,f: Face,large=false) {
  const {m,disc,globe,shadow,light}=k;
  const w=large?1.924:1.029, d=1.047;
  disc(f(0,y+.023,0),.391,.046,m.nero,12);
  disc(f(0,y+.377,0),.103,.728,m.wood,8);
  linen(k,f,w,d);
  for (const s of pair) {
    const across=large?[-.473,.473]:[0];
    for (const x of across) {
      const place=turn(f,x,.339*s,s<0?pi:0);
      service(k,place);
      const seat=turn(place,0,.471,.041*s+.109*x);
      chair(k,seat,y,true);
      for (const d of pair) k.flat(seat,.017,.299,[d*.205,y+.671,.289],m.gold);
    }
  }
  // Amber light, small cut flowers and a low reflection on the porcelain.
  const lamp=turn(f,-.237,0,0);
  disc(lamp(0,top+.021,0),.081,.037,m.gold,8);
  disc(lamp(0,top+.129,0),.014,.201,m.gold,8);
  disc(lamp(0,top+.269,0),.068,.117,m.bulb,12,.059);
  disc(lamp(0,top+.331,0),.063,.017,m.gold,12);
  light(lamp(0,top+.272,0));
  disc(f(.054,top+.064,.013),.047,.139,m.gold,8,.032);
  for(let j=0;j<4;j++) {
    const x=.054+.058*Math.cos(j*2.36),z=.013+.052*Math.sin(j*2.36);
    const h=top+.224+.037*(j%2);
    k.g.beam(f(.054,top+.113,.013),f(x,h,z),.006,m.fern);
    globe(f(x,h,z),.052,j%3?m.red:m.silk,[1,.849,1]);
  }
  shadow(f(0,y,0),w*.744,d*.854);
}
