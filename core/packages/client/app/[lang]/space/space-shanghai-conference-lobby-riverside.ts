import * as THREE from 'three';
import { both, pi, type Hotel, type Mat } from './space-shanghai-conference-lobby-kit';
import { cx, cz, diningAxis, westPortal } from './space-shanghai-conference-lobby-plan';
import { chair, table, tea } from './space-shanghai-conference-lobby-furniture';
import type { Point } from './space-shanghai-block';

const radius = 16.836;
const entrance = [diningAxis-.253, diningAxis+.253];
const polar = (r: number, a: number): Point => [cx+r*Math.cos(a),cz+r*Math.sin(a)];

// On the first floor of the small globe the visitor sees the rotunda
// columns and ring beams. The hotel rooms start above the restaurant.
function floorAndGlazing(k: Hotel) {
  const { m, add, box, span, wall, slab, tile } = k;
  const annulus = (mat: Mat, r: number, outer: number, y: number, levels: number, down = false) => {
    add(mat,new THREE.RingGeometry(r,outer,76,levels).rotateX((down?1:-1)*pi/2),cx,y,cz);
  };
  add(m.shale,new THREE.CircleGeometry(.11,76).rotateX(-pi/2),cx,0,cz);
  annulus(m.shale,.11,8.623,0,8);
  annulus(m.gold,8.623,8.674,0,1);
  annulus(m.oak,8.674,radius,0,7);
  annulus(m.plaster,8.663,radius+.097,4.069,3,true);
  const [lo,hi]=entrance;
  // The return walls touch the actual chord on each end of the opening.
  const corridor: Point[] = Array.from({length:13},(_,i)=>polar(radius-.106,lo+(hi-lo)*i/12));
  const left:Point=[westPortal,-31.289],right:Point=[westPortal,-23.133];
  wall(left,corridor[0],4.278);
  wall(corridor.at(-1)!,right,4.278);
  corridor.push(right,left);
  slab(m.shale,corridor,-.058,.066);
  slab(m.shell,corridor,4.03,.131);
  box(m.gold,westPortal,.005,-27.216,.125,.012,8.069);
  for(const z of [-29.45,-25.615])box(m.glow,3.593,4.008,z,4.687,.046,.074);
  // Along this arc the glass, recess and the structural mullions are the
  // original rotunda. Add just the inner piers, window seat and cornice.
  const first=1.674, last=4.674;
  const ring = (mat: Mat, y: number, r: number, h: number, n: number) => {
    const geo=new THREE.CylinderGeometry(r,r,h,n,1,true,pi/2-last,last-first);
    // The glass-side lining faces into the dining room.
    const index=geo.index!;
    for(let i=0;i<index.count;i+=3) {
      const a=index.getX(i);
      index.setX(i,index.getX(i+1));
      index.setX(i+1,a);
    }
    geo.computeVertexNormals();
    add(mat,geo,cx,y,cz);
  };
  ring(m.wenge,.094,radius-.067,.188,68);
  ring(m.gold,.194,radius-.084,.021,68);
  ring(m.gold,3.945,radius-.084,.232,68);
  ring(m.wick,3.812,radius-.107,.043,68);
  for(let i=0;i<19;i++){
    const a=first+(last-first)*i/18;
    const [x,z]=polar(radius-.079,a);
    k.place(x,0,z,a,()=>{
      box(m.shell,0,2.033,0,.436,4.128,.118);
      box(m.gold,-.222,2.058,0,.028,3.929,.036);
    });
  }
  for(const [a,b,n] of [[hi,first,11],[last,lo+2*pi,7]]) {
    for(let i=0;i<n;i++){
      const p=polar(radius,a+(b-a)*i/n),q=polar(radius,a+(b-a)*(i+1)/n);
      span(p,q,w=>{
        box(m.walnut,0,2.048,0,w+.079,4.165,.233);
        box(m.piano,0,.167,.132,w+.043,.317,.087);
        box(m.gold,w*.499,2.037,.121,.047,4.023,.114);
        box(m.glow,0,3.959,.153,w+.009,.057,.089);
        if(i>0 && i<n-1){
          box(m.tea,0,1.71,.149,w-.213,1.602,.084);
          for(let j=0;j<4;j++)box(m.wenge,(j-1.5)*w*.194,1.676,.192,.023,1.677,.048);
          box(m.bronze,0,.512,.498,w,1.024,.878);
          box(m.shale,0,1.068,.597,w+.067,.091,1.089);
          if(i%2)for(const sign of both) {
            const u=sign*w*.214;
            box(m.piano,u,2.187,.787,.022,.482,.022);
            k.cylinder(m.gold,u,1.913,.787,.131,.267,.065,9,true);
            k.cylinder(m.smoke,u,1.777,.787,.12,.022,.116,9);
          }
          for(let j=0;j<2;j++) {
            const t=(j-.5)*w*.449;
            k.cylinder(m.satin,t,1.211,.794,.192,.19,.179,9);
            k.cylinder(m.gold,t,1.303,.794,.201,.046,.205,9,true);
          }
          box(m.wenge,0,2.582,.328,w+.051,.324,.632);
          box(m.glow,0,2.413,.452,w-.056,.064,.298);
        }
      });
    }
  }
  // The storey cap above the light cove stays closed on both sides.
  tile(m.walnut,cx,5.01,cz,19.198,19.193,Infinity,true);
}

function torchColumn(k: Hotel, a: number, r: number, small = false) {
  const { m, place, cylinder, strip, box } = k;
  const [x,z]=polar(r,a), h=small?4.076:4.317, rad=small?.336:.482;
  k.mark(x,z,rad*1.719,.62);
  place(x,0,z,a+pi/2,()=>{
    cylinder(m.maple,0,h*.5,0,rad,h,rad,24,true);
    cylinder(m.bronze,0,.467,0,rad+.071,.934,rad+.061,16,true);
    for (const y of [.062,.823,.932])cylinder(m.gold,0,y,0,rad+.093,.061,rad+.09,16,true);
    cylinder(m.bronze,0,.971,0,rad+.113,.089,rad+.082,16,true);
    // The bright seam follows the split in the gold sleeve rather than
    // continuing as a luminous strip across the glass.
    for (const s of both) {
      strip(m.gold,7,(u,b)=>{
        const t=s>0?u:1-u,theta=s*t*1.64;
        return [(rad+.013)*Math.sin(theta),b?h:h-1.183+.947*Math.sqrt(t),(rad+.013)*Math.cos(theta)];
      });
      strip(m.glow,7,(u,b)=>{
        const t=s>0?u:1-u,theta=s*t*1.64;
        return [(rad+.029)*Math.sin(theta),h-1.196+.947*Math.sqrt(t)+(b?.036:-.036),(rad+.029)*Math.cos(theta)];
      });
    }
    box(m.glow,0,(h-.182)/2,rad+.023,.067,h-2.165,.042);
  });
}

function canopy(k: Hotel) {
  const {m, cylinder, bar, strip, add} = k;
  const ring = (mat: Mat, inside: number, outside: number, y: number) => {
    add(mat,new THREE.RingGeometry(inside,outside,48).rotateX(pi/2),cx,y,cz);
  };
  // Warm stepped soffits with a three-ring metal pendant and translucent
  // folded mesh lantern. The whole lamp fits beneath the existing 5.66 slab.
  for(let i=0;i<4;i++) {
    const r=8.699-i*.738,h=4.056+i*.185;
    ring(m.shell,r-.739,r,h);
    k.turn(m.walnut,cx,0,cz,[[r-.733,h+.196],[r-.733,h-.011]],1,48);
    k.turn(m.glow,cx,0,cz,[[r-.739,h+.143],[r-.739,h+.098]],1,48);
  }
  for (const [n,r] of [[19,10.255],[26,14.451]])for(let i=0;i<n;i++) {
    const [x,z]=polar(r,(i+.451)*2*pi/n);
    add(m.wenge,new THREE.CircleGeometry(.148,10).rotateX(pi/2),x,4.047,z);
    add(m.wick,new THREE.CircleGeometry(.092,10).rotateX(pi/2),x,4.041,z);
  }
  ring(m.shell,.869,5.749,4.793);
  ring(m.gold,.155,.87,4.675);
  cylinder(m.wenge,cx,4.739,cz,.871,.119,.866,24);
  for(const [h,r] of [[3.02,1.878],[3.122,1.877],[3.655,1.901],[3.911,1.525]]){
    k.turn(m.wenge,cx,h,cz,[[r-.047,-.031],[r,-.031],[r,.031],[r-.047,.031],[r-.047,-.031]],1,32);
  }
  for(let j=0;j<12;j++){
    const a=j*pi/6, [x,z]=polar(1.87,a);
    bar(m.gold,[x,3.018,z],[x,4.798,z],.034);
    if(j%2===0) {
      const [u,v]=polar(1.488,a);
      bar(m.gold,[x,3.911,z],[u,3.911,v],.026);
    }
    cylinder(m.glow,x,3.39,z,.042,.178,.048,7);
    const v=pi/6;
    strip(j%2 ? m.glow : m.gold,5,(u,second)=>{
      const t=second?1:0, theta=a+v*t+.416*u;
      const r=.182+.921*Math.sin(u*1.713);
      return [cx+r*Math.cos(theta),3.012+1.652*u+.163*t,cz+r*Math.sin(theta)];
    });
  }
  for(let i=0;i<8;i++)torchColumn(k,diningAxis+(i+.5)*pi/4,8.36);
  for(let i=0;i<5;i++)torchColumn(k,1.941+.625*i,15.165,true);
}

function buffet(k: Hotel) {
  const { m, place, cylinder, box, bar, add } = k;
  const x=cx+3.168,z=cz-4.937;
  k.mark(x,z,2.426,.61);
  place(x,0,z,.552,()=>{
    // The central counter has curved dark stone ends. A suspended brass
    // warming shelf carries foliage above the plates and low serving bowls.
    box(m.bronze,0,.528,0,4.337,1.056,1.311);
    box(m.shale,0,1.081,0,4.337,.076,1.391);
    for(const s of both) {
      const x=2.159*s;
      add(m.bronze,new THREE.CylinderGeometry(.653,.653,1.056,13,1,true,s>0?0:pi,pi),x,.528,0);
      cylinder(m.shale,x,1.081,0,.694,.076,.694,16);
      for(const q of both) {
        bar(m.gold,[s*1.807,2.347,q*.276],[s*1.807,4.802,q*.276],.031);
        for(let i=0;i<5;i++)cylinder(m.satin,x+s*.348,1.137+i*.034,q*.21,.148,.038,.172,10,true);
        cylinder(m.satin,x+s*.348,1.281,q*.21,.175,.023,.182,10);
      }
    }
    box(m.glow,0,2.35,0,4.324,.239,.76);
    for(const h of [2.22,2.47])box(m.gold,0,h,0,4.338,.036,.783);
    for(let i=-2;i<=2;i++){
      const x=i*.873;
      box(m.wenge,x,2.061,.159,.016,.307,.016);
      cylinder(m.gold,x,1.904,.159,.149,.186,.053,10,true);
      cylinder(m.smoke,x,1.809,.159,.141,.02,.135,10);
    }
    for(let j=0;j<26;j++)k.orb(m.leaf,(j-12.5)*.151,2.499+.046*Math.sin(j),.246*Math.sin(2.4*j),.143,.109,.116);
    for(let i=-3;i<=3;i++){
      const x=.667*i;
      cylinder(m.satin,x,1.201,.036,.205,.158,.249,10);
      cylinder(i%2?m.ochre:m.garnet,x,1.286,.036,.217,.053,.195,10);
      box(m.piano,x,1.182,.518,.247,.127,.041);
      box(m.gold,x,1.205,.544,.16,.019,.013);
    }
  });
}

function tables(k: Hotel) {
  const { m, cylinder, box } = k;
  for(const [i,a] of [1.668,2.265,2.861,3.486,4.09,4.7,.242,.694,1.18,5.239].entries()){
    const [x,z]=polar(12.898,a);
    table(k,x,z,a,1.118,.816,.759);
    const color=[m.tea,m.olive,m.ochre][i%3];
    for(const s of both) {
      const b=a+s*pi/2;
      chair(k,x+.827*Math.cos(b),z+.827*Math.sin(b),b+pi/2,color,'dining');
      cylinder(m.satin,x+.263*Math.cos(b),.776,z+.263*Math.sin(b),.139,.022,.151,9);
    }
    cylinder(m.jade,x,.846,z,.063,.171,.047,8);
    k.orb(m.garnet,x,.956,z,.081,.082,.08,1);
    if(i===2 || i===3)tea(k,x+.36*Math.cos(a),.759,z+.36*Math.sin(a));
    // Short upholstered backs follow the curve of the perimeter seating.
    const [u,v]=polar(11.927,a);
    k.place(u,0,v,a-pi/2,()=>{
      box(m.walnut,0,.236,0,1.692,.447,.63);
      box(m.olive,0,.494,0,1.725,.117,.688);
      box(m.grey,0,.739,-.26,1.708,.826,.091);
      for(let j=-5;j<=5;j++)box(m.olive,j*.146,.818,-.191,.117,.534,.072);
      box(m.gold,0,1.182,-.269,1.742,.081,.124);
    });
  }
  for(const [u,v] of [[-3.992,3.393],[2.787,3.883],[-3.438,-3.591]]) {
    const x=cx+u,z=cz+v;
    table(k,x,z,0,2.213,2.213,.758,true);
    cylinder(m.boucle,x,.68,z,1.15,.182,1.108,22);
    for(let j=0;j<6;j++){
      const a=j*pi/3+.331;
      chair(k,x+1.411*Math.cos(a),z+1.411*Math.sin(a),a+pi/2,m.boucle,'linen');
      k.place(x,.771,z,a-pi/2,()=>{
        cylinder(m.satin,0,.013,.819,.152,.026,.156,12);
        cylinder(m.shale,0,.026,.819,.136,.006,.133,11,true);
        box(m.boucle,0,.045,.817,.087,.043,.186);
        for(const s of both) {
          box(m.silver,s*.197,.006,.829,.019,.011,.206);
          box(m.gold,s*.197,.014,.894,.024,.018,.083);
        }
        k.turn(m.glass,.165,0,.596,[[.047,0],[.012,.013],[.012,.099],[.055,.136],[.051,.204]],1,7);
      });
    }
    cylinder(m.jade,x,.881,z,.107,.222,.073,10);
    for(let i=0;i<6;i++){
      const theta=i*2*pi/5, h=i?1.087+.026*Math.sin(i*3.713):1.152;
      const a=x+(i?.108:0)*Math.cos(theta),b=z+(i?.108:0)*Math.sin(theta);
      k.bar(m.leaf,[x,.943,z],[a,h,b],.018);
      k.orb(i===4?m.ochre:m.garnet,a,h,b,.071,.079,.073,1);
      if(i) k.orb(m.leaf,x+.119*Math.cos(theta+.42),1.031,z+.119*Math.sin(theta+.42),.093,.018,.052);
    }
  }
}

export function riversideDining(k: Hotel) {
  floorAndGlazing(k);
  canopy(k);
  buffet(k);
  tables(k);
}
