import type { Material } from 'three';
import type { RoadKit, XYZ } from './kit';
import { arch, doorBelt, doorFace, doorRows, leading, lid, mix, noseZ, sill, tailZ, trailing } from './u9-shell-profile';
import { between, down, noseCorner, offset, out, rollArch, rollNose, rollShoulder, steps, tooling, up, valanceHeight, type Surface } from './u9-shell-surface';

const radius=.421, wheelY=.364;
const edge=(t:number)=>doorFace(trailing(t),t);
const jamb=(t:number)=>offset(edge(t),0,0,.006);
const rearJoin=(t:number):XYZ=>{
  if (t>=doorBelt) return jamb(t);
  const a=t/doorBelt, [tx,ty,tz]=jamb(doorBelt);
  return [mix(.984,tx,a)+.036*arch(a),mix(.308,ty,a),mix(.889,tz,a)+.061*arch(a)];
};

function wing(k:RoadKit,side:number,front:boolean) {
  const {patch,strip,rail}=tooling(k.part('flanks'),side);
  const sign=front?-1:1, axle=1.45*sign, n=k.ride?20:46;
  const end=front?noseZ:tailZ, bottom=front?noseCorner(k.ride).bottom:.331;
  const trim=lid(front,1,0), post=lid(front,1,1);
  const roofline=(z:number)=>lid(front,1,(z-trim[2])/(post[2]-trim[2]));
  const apron=(z:number)=>front?mix(.18,.227,(z-axle+radius)/(2*radius)):
    mix(.304,.296,(z-axle+radius)/(2*radius));
  // The rolling edge is a circular opening down to hub height. The lip
  // returns vertically from there so it never clips the contact patch.
  const flare=(z:number,y:number):XYZ=>{
    const [top,h]=roofline(z);
    const a=Math.max(0,1-(h-y)/.118);
    const lower=Math.max(0,(wheelY-y)/.193);
    return [1.007-(1.007-top)*a*a-.027*lower*lower,y,z];
  };
  const crown=(t:number,r=0):XYZ=>{
    const a=(t-.5)*Math.PI;
    return flare(axle+(radius+r)*Math.sin(a),wheelY+(radius+r)*Math.cos(a));
  };
  const crownRows=k.ride?[0,.15,.44,.60,.72,.82,.91,1]:
    [0,.025,.083,.15,.25,.37,.45,.53,.60,.66,.75,.82,.89,.925,.95,1];
  const fender=patch(k.paint,out,n,crownRows,(u,t)=>{
    const [,y,z]=crown(u);
    return flare(z,mix(y,roofline(z)[1],t));
  });
  rollArch(fender,flare);
  rollShoulder(fender,front,true);
  // Roll under the edge where the coarser street bonnet meets the arch.
  strip(k.rubber,out,n,t=>offset(lid(front,1,t),-.002),
    t=>offset(lid(front,1,t),-.024,-.025));
  const beadRows=k.ride?[0,1]:[0,.12,.27,.71,.94,1];
  const lip:Surface=(u,t)=>offset(crown(u,.029*t),.004+.003*arch(t));
  patch(k.paint,out,n,beadRows,lip);
  strip(k.paint,out,n,u=>lip(u,1),u=>crown(u,.033));
  const lining:Surface=(u,t)=>{
    const [x,y,z]=crown(u,.008*t);
    return [mix(x+.004,.629,t),y,z];
  };
  patch(k.rubber,[0,-1,0],n,1,lining);
  // The ends clear the steered tyre. Crown the front liner over the inner
  // shoulder for combined brake dive and roll, leaving both seams in place.
  const opening=front?.351:.284, linerRoot=front?.792:.659;
  const liner:Surface=(u,t)=>{
    const [,y,z]=crown(u,mix(.008,opening-radius,t));
    const rise=front?.046*arch(t)*arch(u):0;
    return [mix(linerRoot,.621,t),y+rise,z];
  };
  patch(k.black,out,n,front?[0,.65,1]:1,liner);
  if (!k.ride) rail(k.black,n,u=>offset(lining(u,.038),0,-.0006),.0031);

  for (const atBumper of [true,false]) {
    const endSign=atBumper?sign:-sign;
    const z=axle+radius*endSign, top=roofline(z), base=apron(z);
    const start=(t:number)=>flare(z,mix(base,top[1],t));
    const stop=(t:number):XYZ=>{
      if (!atBumper) return front?doorFace(leading(t),t):rearJoin(t);
      const y=mix(bottom,trim[1],t);
      return [.948,y,end(.948,y)];
    };
    const shoulderEnd=!front&&!atBumper?roofline(stop(1)[2])[1]:stop(1)[1];
    const surface:Surface=(u,t)=>{
      const p=between(start(t),stop(t),u);
      const station=mix(z,stop(1)[2],u);
      const y=p[1]+(roofline(station)[1]-mix(top[1],shoulderEnd,u))*t*t;
      const taper=stop(t)[0]-flare(stop(1)[2],stop(t)[1])[0];
      const x=flare(station,y)[0]+taper*(atBumper?u**3:u*u*(2-u));
      return [x,y,p[2]];
    };
    const columns=k.ride?6:15;
    // Match every row of the arch at u=0. Retain the original door, intake
    // and bumper stations at u=1 so the detachable panels still fit.
    const hub=(wheelY-base)/(top[1]-base);
    const rows=front&&atBumper?noseCorner(k.ride).rows:!front&&!atBumper?doorRows(k.ride):
      [...steps(k.ride?6:16),hub,.686,.94].sort((a,b)=>a-b);
    const lower=steps(rows.length-crownRows.length).slice(0,-1).map(t=>t*hub);
    const seam=[...lower,...crownRows.map(t=>mix(hub,1,t))];
    const panel=patch(k.paint,out,columns,rows.map((_,i)=>i),
      (u,i)=>surface(u,u===1?rows[i]:mix(seam[i],rows[i],u)));
    rollArch(panel,flare,true);
    rollShoulder(panel,front,true);
    if (front&&atBumper) rollNose(panel,'wing');
    strip(k.black,down,columns,u=>surface(u,0),u=>offset(surface(u,0),-.155,-.009));
    const leg:Surface=(u,t)=>offset(flare(z+.029*endSign*t,mix(base,wheelY,u)),.004+.003*arch(t));
    patch(k.paint,out,2,beadRows,leg);
    strip(k.paint,out,2,u=>leg(u,1),u=>flare(z+.033*endSign,mix(base,wheelY,u)));
    strip(k.rubber,[0,0,-endSign],2,t=>leg(t,0),t=>[.629,mix(base,wheelY,t),z+.008*endSign]);
    strip(k.black,out,2,t=>[linerRoot,mix(base,wheelY,t),z+.008*endSign],
      t=>[.621,mix(.155,wheelY,t),axle+opening*endSign]);
    if (atBumper) {
      const blade=(u:number)=>offset(surface(u,0),-.002,-(front?.025:.114-.053*u));
      strip(k.carbon,out,columns,u=>surface(u,0),blade);
      if (front) {
        // Wrap the lower fascia behind the outer splitter vane.
        patch(k.carbon,out,columns,2,(u,v)=>{
          const h=valanceHeight(1)*u*u*(3-2*u)+.001*(1-u);
          return offset(surface(u,h*v/(trim[1]-bottom)),.003*(1-u),0,-.0038*u);
        });
      }
      strip(k.black,down,columns,blade,u=>offset(blade(u),-.179,-.009));
      if (!front) strip(k.black,out,columns,blade,u=>offset(blade(u),-.07,-.082+.018*u));
    }
    // The lower skirt terminates against the inner mudguard. Keep a short
    // return on both sides of each wheel, including behind the diffuser.
    const toe=(u:number):XYZ=>[mix(.986,linerRoot,u),base,z+.007*u*endSign];
    strip(k.rubber,[0,0,-endSign],2,toe,u=>offset(toe(u),0,.119-base));
    if (!atBumper && !front) {
      // Carry the two moving trim edges up onto the fixed haunch. Sample
      // the same rows as the paint, then taper the inlay at the rolled lip.
      const i=rows.indexOf(doorBelt);
      const trim:Surface=(u,v)=>{
        const row=(j:number)=>surface(u,mix(seam[j],rows[j],u));
        const middle=row(i), side=row(i+v);
        const width=mix(.0015,.0085,u);
        return offset(between(middle,side,width/Math.max(width,Math.abs(side[1]-middle[1]))),.002+.0017*u);
      };
      strip(k.carbon,out,columns,u=>trim(u,-1),u=>trim(u,1));
      if (!k.ride) strip(k.alloy,out,columns,u=>offset(trim(u,0),.001,.0008),
        u=>offset(trim(u,0),.001,.0013+.0027*u));
    } else if (!k.ride && !atBumper) {
      rail(k.rubber,16,t=>stop(t),.0028);
      rail(k.black,columns,t=>offset(surface(t,doorBelt),.002),.0024);
    }
  }
}

function scoop(k:RoadKit,side:number) {
  const {patch,strip}=tooling(k.part('flanks'),side);
  const stations=doorRows(k.ride).filter(t=>t>0 && t<doorBelt-.013);
  const first=stations[0], last=stations[stations.length-1];
  const rows=stations.map(t=>(t-first)/(last-first));
  const section:Surface=(u,t)=>{
    const h=mix(first,last,t);
    return between(jamb(h),rearJoin(h),u);
  };
  // Roll the entrance in from the sill, leaving a deep, upright grille
  // under the returning lip. The mouth gets shallower toward both ends.
  const pinch=(t:number)=>(1-t)**6+t**5;
  const depth=(t:number)=>(1-.52*t)*(1-.64*pinch(t));
  const brow=(t:number)=>offset(section(.094+.072*pinch(t),t),.005*depth(t));
  const bend=(t:number)=>offset(section(.556+.103*pinch(t),t),-.126*depth(t));
  const inner=(t:number)=>offset(section(.604+.082*pinch(t),t),-.143*depth(t));
  const outer=(t:number)=>offset(section(.906-.069*pinch(t),t),-.067*depth(t));
  const lip=(t:number)=>offset(section(.96-.046*pinch(t),t),-.009*depth(t));
  const grille:Surface=(u,t)=>offset(between(inner(t),outer(t),u),-.012*arch(u)*depth(t));
  const channel:Surface=(u,t)=>offset(between(brow(t),bend(t),u),
    (.013-.046*u)*arch(u)*depth(t),.018*arch(u)*arch(t)*(1-t));
  // Each strip shares its end section with both returns. No planar floor
  // or separate cover plate faces the sky through the opening.
  const wires=k.ride?2:6;
  const panels:[Material,number,Surface][]=[
    [k.carbon,2,(u,t)=>offset(between(section(0,t),brow(t),u),.004*arch(u)*depth(t))],
    [k.paint,k.ride?4:11,channel],
    [k.carbon,1,(u,t)=>between(bend(t),inner(t),u)],
    [k.black,wires,grille],
    [k.carbon,k.ride?1:4,(u,t)=>offset(between(outer(t),lip(t),u),.01*arch(u)*depth(t))],
    [k.paint,2,(u,t)=>offset(between(lip(t),section(1,t),u),.004*arch(u)*depth(t))],
  ];
  const cap=doorBelt-.013;
  for (const [material,n,surface] of panels) {
    patch(material,out,n,rows,surface);
    for (const t of [0,1]) {
      const h=t?cap:0, a=section(0,t)[2], dz=section(1,t)[2]-a;
      const rim=(u:number)=>between(jamb(h),rearJoin(h),(surface(u,t)[2]-a)/dz);
      strip(k.carbon,out,n,rim,u=>surface(u,t));
    }
  }
  // The two curves meet at a point. Keep only the non-zero triangle.
  const tip=strip(k.carbon,out,[cap,doorBelt],jamb,rearJoin);
  tip.setIndex(Array.from(tip.index!.array.slice(0,3)));
  // Follow the chord of each actual mesh row so even the coarse driving
  // model keeps the ribs seated instead of cutting through the screen.
  const ribs=k.ride?6:16, width=k.ride?.01:.005;
  const face:Surface=(u,t)=>{
    const j=rows.findIndex(h=>h>=t), a=rows[j-1], b=rows[j];
    return between(grille(u,a),grille(u,b),(t-a)/(b-a));
  };
  for (let i=1;i<ribs;i++) {
    const t=i/ribs;
    strip(k.carbon,[1,.4,-1],wires,u=>offset(face(u,t-width),.002),u=>offset(face(u,t+width),.004));
  }
  if (k.ride) return;
  for (const u of [.12,.245,.37,.5,.63,.755,.88]) {
    strip(k.carbon,out,rows,t=>offset(grille(u-.009,t),.002),t=>offset(grille(u+.009,t),.003));
  }
}

function rocker(k:RoadKit,side:number) {
  const {patch,strip,rail}=tooling(k.part('flanks'),side);
  const n=k.ride?12:42;
  const hat=(u:number):XYZ=>{
    const z=mix(-1.45+radius,1.45-radius,u);
    if (z<leading(0)) return between([.993,.227,-1.45+radius],doorFace(leading(0),0),
      (z+1.45-radius)/(leading(0)+1.45-radius));
    if (z<trailing(0)) return doorFace(z,0);
    if (z<jamb(0)[2]) return [edge(0)[0],edge(0)[1],z];
    if (z<.889) return between(jamb(0),rearJoin(0),(z-jamb(0)[2])/(.889-jamb(0)[2]));
    return between(rearJoin(0),[1.004,.304,1.45-radius],(z-.889)/.14);
  };
  const fold=(t:number):XYZ=>{
    const [,h,z]=hat(t);
    return [.977-.033*arch(t),h-.024-.049*arch(t)+.03*Math.sin(2*Math.PI*t),z];
  };
  const base=(t:number):XYZ=>[1.006-.028*arch(t),.122+.026*t+.016*t**8,hat(t)[2]];
  const corners=[trailing(0),jamb(0)[2],.889].map(z=>.5+z/(2*(1.45-radius)));
  const skirt=[...steps(n),...corners].sort((a,b)=>a-b);
  strip(k.carbon,out,skirt,hat,fold);
  strip(k.black,out,n,t=>offset(hat(t),-.035),t=>offset(base(t),-.094));
  patch(k.carbon,out,skirt,k.ride?2:7,(u,v)=>
    offset(between(base(u),fold(u),v),-.037*arch(v)*arch(u)));
  strip(k.black,down,n,base,t=>offset(base(t),-.261,-.004));
  strip(k.accent,out,n,t=>offset(base(t),.001,.006),t=>offset(base(t),0,.012));
  for (const t of [0,1]) {
    strip(k.black,[0,0,t?1:-1],2,u=>between(base(t),hat(t),u),
      u=>offset(between(base(t),hat(t),u),-.224));
  }
  // Cap the sill on the inside. Keep the cut in the body visible when
  // opening the doors, without a second complete skin behind the door.
  const rim=(t:number)=>doorFace(mix(leading(0),trailing(0),t),0);
  strip(k.carbon,up,n,rim,t=>[.711,.286,rim(t)[2]]);
  for (const f of [0,1]) {
    const join=(t:number)=>f===0?doorFace(leading(t),t):edge(t);
    // Sweep the upper jamb clear of the moving door card and glass return.
    const seat=(t:number):XYZ=>[.724,join(t)[1],join(t)[2]+(f===0?-.006:.006+.059*t**3)];
    const rows=f?doorRows(k.ride):n;
    const seal=(t:number)=>offset(edge(t),-.012,-.0015*t**16,-.002-.002*t**16);
    if (f) strip(k.rubber,out,rows,seal,jamb);
    strip(k.black,[0,0,f===0?1:-1],rows,f?seal:join,seat);
    strip(k.rubber,[-1,0,0],rows,seat,t=>offset(seat(t),-.019,-.018,(f?.093:-.08)));
    if (!k.ride) rail(k.rubber,18,t=>[.731,join(t)[1],f?seat(t)[2]:join(t)[2]],.007);
  }
  if (!k.ride) {
    rail(k.rubber,n,fold,.002);
    rail(k.black,18,t=>[.774,sill(rim(t)[2])+.006,rim(t)[2]],.0039);
    strip(k.carbon,out,14,t=>offset(base(.748+.252*t),.002,.015),
      t=>offset(base(.748+.252*t),.002,.022+.137*t));
  }
}

export function quarters(k:RoadKit,side:number) {
  wing(k,side,true);
  wing(k,side,false);
  scoop(k,side);
  rocker(k,side);
}
