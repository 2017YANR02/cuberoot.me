import * as THREE from 'three';
import { cubic, offset } from './space-bund-regent-kit';
import { both, pi } from './space-bund-regent-interiors-kit';
import type { Plan } from './space-shanghai-block';
import { bob, ceiling, deck, end, pitch, rect, sill, soak, stair, swim, type Wellness } from './space-shanghai-regent-wellness-kit';

const bottom = .159;
const top = deck - .031;
const columnX = swim[0]+.547;
const rainZ = end + pitch*2;
const splay = 1.091;

// The long axis stays 25 metres. Trim the two outer corners so the
// continuous deck clears the original building's rounded steel piers.
function basin(tank: typeof swim): Plan {
  const [a,b,c,d]=tank;
  return tank===swim
    ? [[a+splay,b],[c,b],[c,d],[a+splay,d],[a,d-splay],[a,b+splay]]
    : rect(a,b,c,d);
}

function surface(tank: typeof swim,gap: number,n: number,rows: number) {
  const [a,b,c,d]=tank,width=c-a,depth=d-b;
  const plane = new THREE.PlaneGeometry(width-2*gap,depth-2*gap,n,rows).rotateX(-pi/2);
  const p=plane.getAttribute('position');
  if(tank===swim) {
    // The end rows meet the chamfered stones, including the wet edge.
    // Resample only the transverse coordinate. Topology and UVs stay regular.
    for(let j=0;j<p.count;j++){
      const edge=splay-depth/2+Math.abs(p.getZ(j))+(Math.SQRT2-1)*gap;
      const shift=Math.max(0,edge)*( .5-p.getX(j)/(width-2*gap) );
      p.setX(j,p.getX(j)+shift);
    }
  }
  return plane;
}

// There is a continuous base slab at Y .147 and the older drive runs under
// it. The short flight observed in the changing suite raises the entire wet
// deck. Both basins stay wholly above the existing foundation.
export function basinShell(k: Wellness) {
  const {m,slab,board} = k;
  const north = cubic([-22.178,-6.23],[-22.178,-9.91],[-20.607,-12.49],[-16.13,-12.49]);
  const south = cubic([-15.621,15.629],[-20.371,15.629],[-22.341,13.252],[-22.341,9.45]);
  const plan: Plan = [...north,[stair.x,-12.49],[stair.x,-4.061],[-15.621,-4.061],...south,[sill+.109,-6.23]];
  slab(m.shell,plan,.153,deck-.153,[basin(swim),basin(soak)]);
  slab(m.plaster,plan,ceiling,.067);

  // The north and south turns are fitted against the two original curved
  // spandrels. Stop before the mullions of the long glazed side.
  for (const arc of [north,south]) {
    for (let j=1;j<arc.length;j++) {
      k.span(arc[j-1],arc[j],w => {
        board(m.jadeWall,0,deck+1.591,0,w+.005,3.196,.071);
        board(m.silver,0,deck+.119,.034,w+.002,.053,.057);
        board(m.bronze,-w/2,deck+1.595,.038,.019,3.181,.033);
        board(m.glow,0,ceiling-.154,.053,w+.002,.036,.084);
      });
    }
  }
  board(m.jadeWall,-13.8,deck+1.592,-12.511,4.685,3.213,.114);
  board(m.jadeWall,-22.302,deck+1.592,-6.222,.277,3.213,.068);
  board(m.walnut,-22.384,ceiling-.016,1.61,.121,.035,15.684);
  board(m.wick,-13.8,ceiling-.171,-12.448,4.663,.027,.062);
  board(m.bronze,-22.339,.669,1.612,.174,1.059,15.685);
  for (const tank of [swim,soak]) lining(k,tank);
  waterfall(k);
  ladder(k,swim[0],-3.247,.5*pi);
  ladder(k,swim[0],11.345,.5*pi);
}

function lining(k: Wellness, tank: typeof swim) {
  const {m,board,add} = k;
  const [a,b,c,d] = tank;
  const w=c-a,h=d-b,x=(a+c)/2,z=(b+d)/2;
  const long=tank===swim;
  add(m.poolTile,surface(tank,.009,Math.ceil(w/.24),Math.ceil(h/.24)),x,bottom+.009,z);
  const plan=basin(tank);
  for(let j=0;j<plan.length;j++) {
    k.span(plan[j],plan[(j+1)%plan.length],width=>{
      board(m.wet,0,.69,.013,width+.019,1.038,.027);
      board(m.silver,0,deck-.119,.03,width-.043,.023,.009);
    });
  }
  // Mitre the coping and brass rim. Unlike intersecting trim boxes this
  // leaves only one walking surface at the corners.
  k.slab(m.jadeWall,offset(plan,.106),deck-.042,.052,[offset(plan,-.006)]);
  k.slab(m.bronze,offset(plan,.133),deck-.002,.01,[offset(plan,.111)]);
  for (const sign of both) {
    for (let i=0;i<(long?7:2);i++) {
      const p=long?b+1.77+i*3.57:z+(i-.5)*1.45;
      k.place(x+sign*(w/2-.031),.81,p,sign*pi/2,() => {
        k.add(m.silver,new THREE.CylinderGeometry(.086,.086,.032,12).rotateX(pi/2),0,0,0);
        k.add(m.crystal,new THREE.CylinderGeometry(.058,.058,.019,10).rotateX(pi/2),0,0,.024);
      });
    }
  }
  // A physically separate, gently displaced skin leaves the shadowed tiled
  // bed, submerged rungs and luminous fittings visible. Ends taper to zero
  // displacement against the stone instead of introducing a serrated gap.
  const skin = surface(tank,.021,long?22:14,long?144:16);
  const p=skin.getAttribute('position');
  for (let j=0;j<p.count;j++) {
    const u=p.getX(j),v=p.getZ(j);
    const dist=Math.hypot(u+x-columnX,v+z-rainZ);
    const wave=.0049*Math.sin(4.967*u+5.173*v+1.021*Math.cos(6.136*v))
      +.0031*Math.cos(7.293*u-5.192*v+Math.cos(6.701*u))
      +.0023*Math.sin(8.791*u+10.205*v);
    const r=long?.008*Math.exp(-1.68*Math.abs(dist-.483))*Math.sin(29.245*dist)
      :.0046*Math.sin(9.981*u-14.227*v+1.82*Math.sin(6.272*u));
    const across=long?(u+w/2+h/2-Math.abs(v)-splay)/Math.SQRT2:1;
    const fade=Math.min(1,Math.max(0,5*(Math.min(w/2-Math.abs(u),h/2-Math.abs(v),across)-.021)));
    p.setY(j,(wave+r)*fade);
  }
  skin.computeVertexNormals();
  add(m.water,skin,x,top,z);
}

function ladder(k: Wellness,x: number,z: number,heading: number) {
  const {m,place,tube,disc,board} = k;
  place(x,deck,z,heading,() => {
    for(const side of both) {
      const u=.284*side;
      tube(m.silver,[[u,-.951,-.218],[u,.038,-.218],[u,.426,-.165],[u,.628,.025],
        [u,.613,.301],[u,.398,.463],[u,.041,.471]],.025,18);
      disc(m.silver,u,.023,.471,.068,.044,.068,.82,14);
    }
    for(let i=0;i<3;i++) {
      board(m.silver,0,-.203-.281*i,-.218,.561,.044,.142);
      board(m.smoke,0,-.177-.281*i,-.222,.533,.01,.102);
    }
  });
}

// The shafts splay in a continuous trumpet into the plaster ceiling. The
// radius and the amplitude of the eight vertical flutes change independently
// so the soft folds travel up the trunk and flatten into the capital.
function column(k: Wellness,withRain: boolean) {
  const {m,add,disc,turn} = k;
  const profile=[
    [.157,.292,.009],[1.092,.286,.014],[1.208,.283,.013],
    [1.349,.249,.012],[1.711,.192,.018],[2.249,.179,.023],
    [2.762,.193,.033],[3.188,.226,.043],[3.527,.273,.043],
    [3.741,.323,.042],[3.938,.421,.041],[4.094,.553,.036],
    [4.237,.766,.028],[4.319,.953,.021],[4.406,1.221,.012],
  ];
  const vertices:number[]=[],indices:number[]=[],uv:number[]=[];
  const n=40;
  for(let j=0;j<profile.length;j++) {
    const [y,r,f]=profile[j];
    for(let i=0;i<n;i++) {
      const a=i*2*pi/n;
      const radius = r+f*Math.cos(8*a);
      vertices.push(radius*Math.cos(a),y,radius*Math.sin(a));
      uv.push(i/n,y);
      if(!j) continue;
      const low=(j-1)*n+i,next=(j-1)*n+(i+1)%n;
      indices.push(low,low+n,next,next,low+n,next+n);
    }
  }
  const col = new THREE.BufferGeometry();
  col.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  col.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  col.setIndex(indices);
  col.computeVertexNormals();
  add(m.shell,col);
  disc(m.silver,0,1.188,0,.309,.032,.309,.99,28);
  disc(m.bronze,0,1.132,0,.303,.083,.303,1,28);
  turn(m.silver,0,0,0,[[.487,3.666],[.509,3.671],[.517,3.707],[.482,3.739],[.467,3.692],[.487,3.666]],1,36);
  for(let j=0;j<4;j++) {
    const u=j*pi*.5;
    k.rod(m.silver,[.227*Math.cos(u),3.725,.227*Math.sin(u)],
      [.486*Math.cos(u),3.705,.486*Math.sin(u)],.025,.025,false);
  }
  if(!withRain) return;
  // Taper the individual filaments as they break into drops. A pair of
  // alternating triangular ribbons catches light from both directions.
  const drops:number[]=[],v:number[]=[];
  for (let j=0;j<76;j++) {
    const a=2*pi*j/76, dx=Math.cos(a),dz=Math.sin(a);
    const stop=j%3===0?1.18:1.217+1.493*bob(j+19);
    const section=(y:number,r:number,w:number):[number,number,number]=>[r*dx-w*dz,y,r*dz+w*dx];
    for(const [hi,lo] of [[3.673,stop], [stop-.031, Math.max(1.175,stop-.191-.378*bob(48+j))]]) {
      if(hi<=lo)continue;
      const q=.481+.014*bob(81+j),w=.0024+.0011*bob(35+j);
      const A=section(hi,q,-w), B=section(hi,q,w), C=section(lo,q+.006,-w*.64), D=section(lo,q+.006,w*.64);
      drops.push(...A,...B,...C,...C,...B,...D);
      v.push(0,1,1,1,0,0,0,0,1,1,1,0);
    }
    if(j%3===0)k.ball(m.crystal,.494*dx,1.196+.076*bob(264+j),.494*dz,.011,.028,.011,6);
  }
  const rain = new THREE.BufferGeometry();
  rain.setAttribute('position',new THREE.Float32BufferAttribute(drops,3));
  rain.setAttribute('uv',new THREE.Float32BufferAttribute(v,2));
  rain.computeVertexNormals();
  add(m.glass,rain);
  for(const r of [.473,.584,.676])k.ring(m.glass,0,top+.009,0,r,.004,r,false,34);
}
function waterfall(k: Wellness) {
  for(let j=0;j<4;j++) k.place(columnX,0,end+j*pitch,0,()=>column(k,j===2));
}
