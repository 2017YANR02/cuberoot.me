import type { Face } from './space-shanghai-block';
import { at, tau, wing, type Cloud } from './space-shanghai-jin-mao-cloud-kit';

// Short faceted profiles keep a crisp seam along each upholstered shell.
// The armrests taper from shoulder height towards the front of the seat.
function chair(k: Cloud, f: Face, tan = false) {
  const { m, turn, beam, wire } = k;
  const leather=tan ? m.brandy : m.leather;
  for (const s of [-1,1]) {
    for (const d of [-1,1]) {
      beam(m.wood,f(s*.223,.006,d*.244),f(s*.189,.362,d*.198),.047,4,.068);
    }
    beam(m.gunmetal,f(s*.188,.331,-.271),f(s*.188,.331,.239),.054,4,.06);
  }
  turn(leather,f,0,0,[[.327,.285,.29],[.396,.34,.319],[.484,.311,.303]],10);
  const n=9;
  const section=(i:number)=>{
    const d=i/n-.5, a=d*3.994;
    const x=Math.sin(a),z=-Math.cos(a),top=.96-.293*(2*d)**2;
    return [f(x*.333,.361,z*.311),f(x*.379,top-.034,z*.352),
      f(x*.342,top,z*.32),f(x*.292,top-.048,z*.269),f(x*.275,.423,z*.245)];
  };
  let row=section(0);
  for (let j=1;j<=n;j++) {
    const q=section(j);
    for(let i=0;i<row.length-1;i++) {
      wire(i===1 ? m.brandy : leather).quad(row[i],row[i+1],q[i+1],q[i]);
    }
    if(j===1||j===n) {
      const v=j===1 ? row.slice().reverse() : q;
      wire(leather).quad(v[0],v[1],v[3],v[4]);
      wire(m.brandy).triangle(v[1],v[2],v[3]);
    }
    row=q;
  }
}

export function candle(k: Cloud, f: Face, y: number) {
  const {m, turn}=k;
  turn(m.trim,f,0,0,[[y,.058],[y+.024,.058]],8,2);
  turn(m.shade,f,0,0,[[y+.021,.047],[y+.108,.05]],8,0);
  turn(m.light,f,0,0,[[y+.081,.041],[y+.129,.017],[y+.149,.006]],7,2);
}

export function stem(k: Cloud, f: Face, x: number, h: number, z: number, red = true) {
  const {m,turn,beam}=k;
  turn(m.crystal,f,x,z,[[h,.033],[h+.008,.031]],7,2);
  beam(m.crystal,f(x,h+.005,z),f(x,h+.102,z),.008,5);
  turn(red?m.claret:m.gold,f,x,z,[[h+.096,.011],[h+.118,.043],[h+.146,.046]],7,2);
  turn(m.glass,f,x,z,[[h+.106,.039],[h+.144,.054],[h+.194,.042]],7,0);
  turn(m.crystal,f,x,z,[[h+.191,.043],[h+.198,.043]],7,0);
}

export function greenTop(k: Cloud, f: Face, h: number, r: number, tall = false) {
  const { m, turn } = k;
  const d=tall ? .288 : .246;
  turn(m.gunmetal,f,0,0,[[0,d],[.042,d-.009],[.084,.094]],12,2);
  turn(m.chrome,f,0,0,[[.072,.081],[h-.116,.068],[h-.063,.149]],10,0);
  turn(m.trim,f,0,0,[[h-.066,.155],[h-.035,.173]],10,2);
  turn(m.glass,f,0,0,[[h-.033,r],[h,r]],16);
  turn(m.rim,f,0,0,[[h-.028,r+.003],[h-.003,r+.003]],16,0);
  candle(k,f,h);
}

function cocktail(k: Cloud, f: Face, two = false) {
  greenTop(k,f,.62,.473);
  if (two) {
    chair(k,at(f,.885,0,1.346),true);
    chair(k,at(f,-.885,0,-1.346),true);
  } else {
    for(let i=0;i<4;i++) {
      const a=(i+.5)*tau/4;
      chair(k,at(f,.946*Math.sin(a),-.946*Math.cos(a),a),i===1);
    }
    stem(k,f,.263,.62,-.129);
    stem(k,f,-.196,.62,.207,false);
  }
}

// Each private booth has three individually stitched banquette sections
// and one loose chair. The opening faces the tall corner glazing.
function booth(k: Cloud, f: Face) {
  const { m, wire, beam } = k;
  const p=(j:number,r:number,y:number)=>{
    const a=(j/12-.5)*3.117;
    return f(Math.sin(a)*r,y,-Math.cos(a)*r);
  };
  for(let i=0;i<12;i++) {
    const j=i+1;
    const r=(a:number,y:number,b:number,h:number,mat:typeof m.wood) =>
      wire(mat).quad(p(i,a,y),p(i,b,h),p(j,b,h),p(j,a,y));
    r(1.283,.012,1.283,1.171,m.wood);
    r(1.283,1.171,1.17,1.199,m.chrome);
    r(1.17,1.199,1.179,1.106,m.trim);
    r(1.179,1.106,1.071,.451,m.leather);
    r(.687,.346,.694,.036,m.gunmetal);
    r(.713,.44,.687,.346,m.brandy);
    r(1.091,.475,.713,.44,m.brandy);
    beam(m.trim,p(i,1.287,.206),p(j,1.287,.206),.035);
    if (i%4===0) {
      beam(m.gunmetal,p(i,.708,.447),p(i,1.083,.477),.021);
      beam(m.brandy,p(i,1.079,.467),p(i,1.173,1.109),.027);
    }
  }
  for(const j of [0,12]) {
    const cap=(a:number,b:number,c:number,d:number,mat:typeof m.wood)=>{
      const outside=p(j,1.283,.012);
      const top=p(j,a,b), inner=p(j,c,d);
      if(j===0)wire(mat).triangle(outside,inner,top);
      else wire(mat).triangle(outside,top,inner);
    };
    cap(1.283,1.171,1.17,1.199,m.wood);
    cap(1.17,1.199,1.071,.451,m.wood);
    cap(1.071,.451,.713,.44,m.brandy);
    cap(.713,.44,.694,.036,m.brandy);
    beam(m.chrome,p(j,1.194,1.154),p(j,1.157,.026),.061,6);
  }
  greenTop(k,f,.673,.506);
  chair(k,at(f,0,.924,Math.PI));
  stem(k,f,-.227,.673,-.214);
}

function dining(k: Cloud, f: Face) {
  const { m, box, turn, beam, wire }=k;
  // Overhang a slightly fluted linen hem over an ivory tabletop. The
  // wave is strongest near the hem and converges to the same round rim.
  turn(m.wood,f,0,0,[[0,.447],[.079,.415],[.191,.115],[.737,.1]],12,2);
  turn(m.cream,f,0,0,[[.72,.703],[.766,.723]],24,2);
  const skirt=(i:number,edge:boolean)=>{
    const a=i*tau/32,w=Math.cos(8*a);
    const r=edge ? .758+.024*w:.731;
    return f(r*Math.sin(a),edge ? .36-.039*w:.773,-r*Math.cos(a));
  };
  for(let i=0;i<32;i++) {
    const l=skirt(i,false),r=skirt(i+1,false);
    wire(m.cloth).quad(skirt(i,true),l,r,skirt(i+1,true));
    wire(m.cloth).triangle(f(0,.773,0),r,l);
  }
  candle(k,f,.774);
  for(let i=0;i<4;i++) {
    const a=(i+.5)*tau/4;
    const seat=at(f,1.103*Math.sin(a),-1.103*Math.cos(a),a);
    chair(k,seat);
    const p=at(seat,0,.553);
    turn(m.trim,p,0,0,[[.775,.122],[.789,.145]],9,2);
    turn(m.cloth,p,0,0,[[.784,.101],[.796,.137]],9,2);
    box(m.felt,p,[0,.801,0],[.065,.011,.157]);
    beam(m.chrome,p(-.18,.782,-.087),p(-.18,.782,.113),.016);
    beam(m.chrome,p(.18,.782,-.087),p(.18,.782,.116),.014);
    stem(k,p,.137,.777,.188,i%2===0);
  }
}

function carpet(k: Cloud, f: Face, x: number, z: number, width: number, depth: number) {
  const {m,box,beam}=k;
  box(m.felt,f,[x,.003,z],[width,.008,depth]);
  for (const side of [-1,1]) {
    for(const [d,w] of [[.087,.032],[.2,.009]]) {
      const a=side*(width/2-d), b=side*(depth/2-d);
      beam(m.trim,f(x+a,.009,z-b),f(x+a,.009,z+b),w,4,.005);
      beam(m.trim,f(x-a,.009,z+b),f(x+a,.009,z+b),w,4,.005);
    }
  }
  // A restrained diagonal line pattern behind the low chairs.
  for(let i=-3;i<=3;i++) {
    const h=z+i*depth/8;
    for (const s of [-1,1])
      beam(m.gunmetal,f(x,.009,h+.251),f(x+s*(width/2-.22),.009,h-.251),.028,4,.005);
  }
}

function floorLamp(k: Cloud, f: Face) {
  const { m, turn,beam }=k;
  turn(m.gunmetal,f,0,0,[[0,.25],[.046,.237],[.076,.069]],10,2);
  beam(m.chrome,f(0,.061),f(0,1.656),.044,8);
  turn(m.shade,f,0,0,[[1.352,.257],[1.746,.185]],12,0);
  turn(m.trim,f,0,0,[[1.343,.26],[1.365,.26]],12,0);
  turn(m.light,f,0,0,[[1.389,.109],[1.547,.071]],8,1);
}

export function seating(k: Cloud) {
  const north=wing(3),south=wing(1),east=wing(0),west=wing(2);
  for(const s of [-1,1]) {
    carpet(k,north,s*3.506,21.181,4.99,9.711);
    for(const z of [17.968,21.204,24.317])
      cocktail(k,at(north,s*3.506,z,s*.077));
    for(const z of [19.533,22.815])
      floorLamp(k,at(north,s*5.458,z));
    booth(k,at(east,s*3.526,18.022,-s*.271));
    booth(k,at(east,s*3.526,21.587,s*.168));
    cocktail(k,at(east,s*3.526,24.951),true);
    dining(k,at(south,s*3.148,18.718,s*.109));
    floorLamp(k,at(south,s*5.772,21.334));
  }
  for(const x of [-4.123,0,4.123]) dining(k,at(south,x,23.384));
  for(const zone of [.5,3.5]) {
    const f=wing(zone);
    for(const s of [-1,1])booth(k,at(f,s*1.709,18.372,-s*.244));
  }
  for(const [x,z] of [[-2.272,23.367],[3.493,23.361],[3.493,18.839]]) {
    carpet(k,west,x,z,3.328,3.186);
    cocktail(k,at(west,x,z));
  }
}
