import type { Vec3 } from './space-state';
import link from './space-shanghai-jinmao-link.json';
import { localFace, wordmark } from './space-shanghai-block';
import { upper } from './space-shanghai-jin-mao-base-arrival';
import { firstJamb, lastJamb, northPortals, southPortals } from './space-shanghai-jin-mao-base-openings';
import { bridge, court, east, mezzanine, north, pair, south, west, type Arcade } from './space-shanghai-jin-mao-base-kit';

// Align with the existing 2F escalator landing and leave a four-millimetre
// movement joint. This is a full-depth hole, not two coplanar plates.
function floor(k: Arcade) {
  const { deck, m, rod, box, rail } = k;
  const z0=north-.26, z1=south+.26;
  deck(m.stone, [
    [west(z0)+.039,z0], [east(z0)-.057,z0], [-.057,-7.2],
    [-.057,firstJamb], [upper,firstJamb], [upper,lastJamb],
    [-.057,lastJamb], [-.057,z1], [west(z1)+.039,z1],
  ], court, .244, [[[-43.154,-21.554], [-43.154,-10.446], [-38.886,-10.446], [-38.886,-21.554]]]);
  for (const z of [firstJamb-.041,lastJamb+.041]) {
    rail([upper-.018,z],[-.097,z],court);
    box(m.inox,(upper-.07)/2,3.582,z, -upper-.072,1.109,.063);
  }
  // Brass margins outline the walking aisles between the furnished islands.
  for (const z of [-17.353,-5.12,3.184]) {
    rod(m.brass,[-36.015,4.162,z],[-5.86,4.162,z],.04,4,.005);
  }
  for (const x of [-35.959,-17.109,-10.973]) {
    for (const [a,b] of [[-17.313,-5.16],[-5.082,3.14]]) rod(m.brass,[x,4.162,a],[x,4.162,b],.04,4,.005);
  }
  // A plastered return below the deck closes off the non-public volume
  // behind the base of the glazed west end.
  const a=-21.89,b=7.89;
  k.stock(m.granite).quad([west(a)+.386,.3,a],[west(a)+.386,3.92,a],[west(b)+.386,3.92,b],[west(b)+.386,.3,b],0,0,b-a,3.62);
}

const underside = (z:number) => 31.2-18.0625+Math.sqrt(18.0625**2-(z+7)**2)-.068;

// The old diagonals and top / lower chords are already in jinmaoGallery.
// Seat a folded stainless tray and shallow ribs between those chords,
// leaving the open triangular web of the photographed truss visible.
function trays(k: Arcade) {
  const { m, stock, rod } = k;
  for (const level of [court,mezzanine,bridge]) {
    for (const x of [-41.85,-40.19]) {
      const z0=-10.45,z1=-3.55;
      const a=level-.367,b=a+4;
      const l=x-.714,r=x+.714;
      stock(m.inox).quad([l,a,z0],[r,a,z0],[r,b,z1],[l,b,z1],0,0,r-l,7.976);
      stock(m.inox).quad([l,a,z0],[l,a+.306,z0],[r,a+.306,z0],[r,a,z0]);
      stock(m.inox).quad([l,b,z1],[r,b,z1],[r,b+.306,z1],[l,b+.306,z1]);
      for (const c of [l,r]) {
        const lo=c===r?z0:z1,hi=c===r?z1:z0;
        const y=c===r?a:b,h=c===r?b:a;
        stock(m.step).quad([c,y,lo],[c,y+.388,lo],[c,h+.388,hi],[c,h,hi],0,0,7.976,.388);
        rod(m.silver,[c,a-.405,z0],[c,b-.405,z1],.033,4,.032);
      }
      for (const [h,z] of [[a,z0],[b,z1]]) rod(m.inox,[l,h-.669,z],[r,h-.669,z],.064);
      for (let j=1;j<=7;j++) {
        const z=z0+j*(z1-z0)/8, y=a-.045+j*.5;
        rod(m.step,[l,y,z],[r,y,z],.051,4,.094);
        if (j%2===0) rod(m.inox,[l,y-.609,z],[r,y-.609,z],.069,4,.073);
      }
    }
  }
}

// Each new terminal starts exactly at a handrail endpoint in the
// existing escalator schedule. The old posts, treads and belts remain.
function terminals(k: Arcade) {
  const { stock, m, rod, box }=k;
  for (const flight of link.stairs) for (const i of [0,1]) {
    const dir=i===0?-1:1;
    for (const { rail } of flight.sides) {
      const [x0,y,z]=rail[i], x=x0+41.7;
      const p=(d:number,h:number):Vec3=>[x,y+h,z+dir*d];
      const bend:Vec3[]=[p(0,0),p(.108,.047*dir)];
      const head=.054*dir,r=.274;
      for (let j=0;j<=10;j++) {
        const t=j*Math.PI/10;
        bend.push(p(.442+r*Math.sin(t),head-r+r*Math.cos(t)));
      }
      stock(m.grip).chain(bend,.112,6);
      const center=p(.442,head-r);
      for (let j=2;j<12;j++) stock(m.clear).triangle(center,bend[j],bend[j+1]);
      stock(m.clear).quad(p(0,-.855),p(0,0),bend[2],p(.442,-.855));
      rod(m.inox,p(.452,head-.539),p(.452,-.858),.106);
      rod(m.silver,p(0,-.872),p(.689,-.872),.169,4,.148);
      rod(m.opal,p(.042,-.762),p(.64,-.762),.034,4,.027);
    }
    const [,y,z]=flight.sides[0].rail[i];
    const center=flight.steps[0][0]+41.7;
    box(m.step,center,y-.95,z+.419*dir,1.292,.016,.83);
    for (let q=-6;q<=6;q++) {
      const px=center+q*.095;
      rod(m.inox,[px,y-.94,z+.01*dir],[px,y-.94,z+.81*dir],.012,4,.004);
    }
  }
}

function escalatorPads(k: Arcade) {
  const { m, slab, rail, rod, box, g, font } = k;
  // The existing west flights all run north-to-south. An east-side return
  // lets walkers change from the lower pair to the upper pair at +8.16.
  slab(m.stone,-38.888,-36.746,-21.532,7.537,mezzanine,.235);
  rail([-36.812,-21.217],[-36.812,7.118],mezzanine);
  rail([-38.824,-10.398],[-38.824,-3.592],mezzanine);
  for (const [z0,z1,h] of [
    [-21.428,-10.522,mezzanine],[-3.481,7.42,mezzanine],
    [-21.428,-10.522,bridge],[-3.481,7.42,bridge],[-3.481,7.42,16.16],
  ]) {
    rail([-43.094,z0],[-43.094,z1],h);
    if (h>mezzanine) rail([-38.947,z0],[-38.947,z1],h);
    const edge=z0 < -10 ? z1 : z0;
    for (const [l,r] of [[-43.122,-42.606],[-41.097,-40.989],[-39.474,-38.909]]) {
      box(m.inox,(l+r)/2,h+.22,edge,r-l,.444,.123);
    }
    const target=z0<-10?z0+.72:z1-.72;
    if (h===mezzanine) for (const x of [-42.811,-39.274]) rod(m.silver,[x,h-.26,target],[x,underside(target),target],.058,6);
    rod(m.lamp,[-42.997,h-.291,(z0+z1)/2],[-38.986,h-.291,(z0+z1)/2],.066);
  }
  // Slim perimeter channels, paired suspension rods and flat louvred lights.
  for (let j=0; j<5; j++) {
    const z=-20.673+j*6.87;
    rod(m.inox,[-38.879,7.859,z],[-36.759,7.859,z],.104,4,.163);
    rod(m.lamp,[-38.765,7.766,z],[-36.873,7.766,z],.041,4,.038);
    rod(m.silver,[-36.774,7.954,z],[-36.774,underside(z),z],.045,6);
  }
  for (const [n,y,z] of [[2,court,-13.975],[3,mezzanine,-5.95],[4,bridge,4.366]]) {
    const x=n===3 ? -36.678 : -38.82;
    box(m.joint,x,y-.463,z,.178,.91,1.723);
    wordmark(g,localFace(x+.098,z,-Math.PI/2),font,n+'F',[0,y-.466,0],.995,.443,m.opal,{weight:0,depth:.024});
  }
}

function concourse(k: Arcade, northSide: boolean) {
  const { m, box, rod, slab, stock, disc, g, font } = k;
  const s = northSide ? -1 : 1;
  const z0 = northSide ? north : south, z=z0+s*.054;
  const openings = northSide ? northPortals : southPortals;
  const l = -43.311, r = northSide ? -6.42 : -32.475;
  const w=r-l,x=(l+r)/2;
  const back=z+3.481*s;
  const z1=Math.min(z,back),z2=Math.max(z,back);
  slab(m.stone,l,r,z1,z2,bridge,.214);
  slab(m.chalk,l,r,z1,z2,15.706,.186);
  for (const a of [l+.045,r-.045]) box(m.granite,a,13.844,(z+back)/2,.09,3.379,3.456);
  box(m.walnut,x,13.845,back,w-.01,3.37,.213);
  rod(m.brass,[l+.055,bridge+.01,z+1.247*s],[r-.055,bridge+.01,z+1.247*s],.023,4,.012);
  rod(m.lamp,[l+.137,15.472,z+2.387*s],[r-.13,15.472,z+2.387*s],.052,4,.089);
  const bays=northSide?10:3;
  for (let j=0; j<bays; j++) {
    const dx=w/bays,cx=l+(j+.5)*dx;
    const c=back-.198*s;
    box(m.bronze,cx,13.782,c,dx-.158,2.886,.284);
    box(m.oak,cx,13.835,c-.144*s,dx-.42,2.437,.037);
    box(m.opal,cx,14.994,c-.411*s,dx-.363,.052,.579);
    box(m.granite,cx,12.706,c-.409*s,dx-.337,.643,.548);
    stock(m.clear).quad([cx-dx/2+.193,12.975,c-.684*s],[cx-dx/2+.193,15.01,c-.684*s],
      [cx+dx/2-.193,15.01,c-.684*s],[cx+dx/2-.193,12.975,c-.684*s]);
    for (const sign of pair) box(m.brass,cx+sign*(dx/2-.197),13.988,c-.68*s,.04,2.028,.045);
    for (const dir of [-1,0,1]) {
      const px=cx+dir*.746, ph=.362+.157*((j+dir+3)%3);
      box(m.chalk,px,13.03+ph/2,c-.428*s,.426,ph,.389);
      if ((j+dir)%2===0) {
        disc(m.inox,px,13.084+ph,c-.4*s,.129,.106,10,.104);
        disc(m.brass,px,13.345+ph,c-.4*s,.084,.416,10,.158);
      } else {
        box(m.cocoa,px,13.178+ph,c-.404*s,.398,.29,.282);
        box(m.brass,px,13.274+ph,c-.563*s,.359,.024,.036);
      }
    }
    const lightZ=z+s*1.605;
    disc(m.bronze,cx,15.493,lightZ,.213,.055,12);
    disc(m.lamp,cx,15.459,lightZ,.168,.019,12);
  }
  for (const [a,b] of openings) {
    const x=(a+b)/2;
    for (const p of [a-.038,b+.038]) box(m.inox,p,13.85,z0+.437*s,.083,3.402,.777);
    box(m.bronze,x,15.099,z0+.431*s,b-a+.19,.792,.714);
    box(m.grip,x,15.01,z0-.023*s,b-a-.022,.459,.227);
    const face=localFace(x,z0-s*.151,northSide ? 0 : Math.PI);
    wordmark(g,face,font,'4F',[0,15.013,0],.52,.254,m.opal,{weight:0,depth:.015});
    rod(m.lamp,[a+.033,14.678,z0+.426*s],[b-.033,14.678,z0+.426*s],.058);
  }
}

function upperGalleries(k: Arcade) {
  const { m, box, rod, stock } = k;
  // Low-relief occupied bays sit behind the existing silver posts and
  // clear guard panels. Leave unlit units between occupied ones.
  for (const s of pair) {
    const z=s>0?8:-22;
    const x0=west(z), dx=(east(z)-x0)/6;
    for (const level of [1,2,3,4,5]) {
      const y=4*level+.16;
      for (let j=0; j<6; j++) {
        const x=x0+(j+.5)*dx;
        if (level===3 && (j===0 || (s>0 ? j===1 : j===4 || j===5))) continue;
        if (level===1 && (j===0 || (s<0 && (j===2 || j===3)))) continue;
        const bright=(j+level+(s>0?1:0))%4!==0;
        const u=z-.154*s;
        const w=dx-.764;
        box(m.bronze,x,y+1.742,u,w,3.255,.139);
        const panel=(i:number)=>x+w*(i-1.5)/4;
        for (let i=0; i<4; i++) {
          const c=panel(i), a=(w-.49)/8;
          const base=u-.081*s;
          const lit=bright && (level+j+i)%7!==0;
          box(lit?m.walnut:m.tint,c,y+1.65,base,2*a,2.782,.049);
          if (lit) {
            box((i+j)%2===0?m.chalk:m.granite,c,y+2.402,base-.049*s,a*1.948,1.138,.058);
            box(m.opal,c,y+2.879,base-.086*s,a*1.927,.137,.039);
            rod(m.brass,[c-a+.01,y+.78,base-.112*s],[c+a-.01,y+.78,base-.112*s],.051);
          }
        }
        const v=u-.264*s;
        stock(m.clear).quad([x-w/2,y+.374,v],[x-w/2,y+3.121,v],[x+w/2,y+3.121,v],[x+w/2,y+.374,v]);
        rod(m.inox,[x-w/2,y+3.343,u-.145*s],[x+w/2,y+3.343,u-.145*s],.186,4,.149);
        if (bright) rod(m.lamp,[x-w/2+.109,y+3.259,u-.259*s],[x+w/2-.109,y+3.259,u-.259*s],.054);
      }
    }
  }
  // Suspended square-bottom light boxes echo the lattice photographed
  // above the seating. Keep the long sight line to the old round window.
  // Leave the diagonally inclined bridge cables clear at +20.65 m.
  for (const [x,w] of [[-33.876,5.51],[-26.899,5.51],[-18.424,4.286],[-11.266,5.232]]) {
    for (let j=0;j<3;j++) {
      const z=-14.365+7.32*j;
      const y=20.649;
      box(m.bronze,x,y,z,w,.356,5.919);
      box(m.opal,x,y-.186,z,w-.242,.061,5.687);
      for (let q=-5; q<=5; q++) {
        const a=q*.555, b=q*(w-.413)/10;
        rod(m.bronze,[x+b,y-.235,z-2.857],[x+b,y-.235,z+2.857],.043);
        rod(m.bronze,[x-w/2+.115,y-.233,z+a],[x+w/2-.115,y-.233,z+a],.047);
      }
      for (const sign of pair) for (const dir of pair) {
        const p=x+sign*(.5*w-.308), v=z+dir*2.606;
        rod(m.silver,[p,y+.138,v],[p,underside(v),v],.046,6);
      }
    }
  }
}

export function gallery(k: Arcade) {
  floor(k);
  escalatorPads(k);
  trays(k);
  terminals(k);
  concourse(k,true);
  concourse(k,false);
  upperGalleries(k);
}
