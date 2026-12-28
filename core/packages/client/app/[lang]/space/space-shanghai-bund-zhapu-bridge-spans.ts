import { ribbon } from './space-shanghai-block';
import { riverFinish } from './space-bund-river-finish';
import type { Vec3 } from './space-state';
import { bearingLine, centre, halfSpan, level } from './space-shanghai-bund-zhapu-bridge-grade';
import { cuts, divisions, edge, sides, type Mat, type Works } from './space-shanghai-bund-zhapu-bridge-kit';

// The apparent arches are the lower curves of the haunched girders.
// The wall piers leave the middle opening approximately 35 m wide.
const pierHalf=.807, mouth=halfSpan-pierHalf, wing=halfSpan+pierHalf;
const seat=35.65, suspended=8.16;
function intrados(z:number) {
  const r=Math.abs(z-centre), middle=r<halfSpan;
  const u=middle?r/mouth:(2*r-seat-wing)/(seat-wing);
  const rise=(middle?2.961:1.437)*Math.max(0,1-u*u)**(middle?.57:.639);
  return Math.min(level(z)-.547,.307+rise);
}

function haunches({g,m,loft,slab}:Works,shade:Mat,tones:Mat[]) {
  const lines=[[-seat,-wing],[-mouth,mouth],[wing,seat]];
  for (const [a,b] of lines) {
    // More stations on the tight radius next to each pier.
    const row=divisions(0,Math.PI,a===-mouth?68:36)
      .map(t=>centre+(a+b-(b-a)*Math.cos(t))/2);
    const solid=(r:number[],x:number,w:number)=>slab(shade,r,x,w,intrados,z=>level(z)-.121);
    for(const side of sides) {
      solid(row,side*7.623,2.686);
      const line=(d:number)=>side*(8.966+d);
      // A softly bevelled outer ring below the recessed spandrel.
      loft(m.stone,row,z=>{
        const h=intrados(z),top=level(z)-.076;
        const p:Vec3[]=[
          [line(-.08),h+.006,z],[line(.052),h+.006,z],[line(.099),h+.061,z],
          [line(.099),h+.364,z],[line(.072),h+.414,z],[line(.022),h+.424,z],
          [line(.022),top,z],[line(-.08),top,z],
        ];
        return side<0?p.reverse():p;
      });
      slab(m.trim,row,line(.093),.081,z=>intrados(z)+.389,z=>intrados(z)+.462);
      slab(m.buff,row,line(.075),.065,z=>intrados(z)+.329,z=>intrados(z)+.354);
    }
    if (a===-mouth) {
      for(const end of sides) {
        const cut=centre+end*suspended;
        const r=row.filter(z=>(z-cut)*end>0);
        if (end<0) r.push(cut); else r.unshift(cut);
        solid(r,0,12.57);
        slab(m.tide,[cut-.158,cut+.158],0,12.547,z=>intrados(z)-.094,z=>level(z)-.137,true);
      }
    } else solid(row,0,12.57);
    // Drip grooves beneath the two overhanging pedestrian strips.
    for(const x of [-8.727,-6.456,6.456,8.727]) {
      slab(m.tide,row,x,.077,z=>intrados(z)-.033,z=>intrados(z)+.021);
      if(Math.abs(x)<8) continue;
      for(let j=1;j<row.length;j++) {
        const pair=[row[j-1],row[j]];
        const mat=tones[Math.floor(((pair[0]+pair[1])/2-centre+36)/9)];
        const lens=(u:number):Vec3[]=>pair.map(t=>[x+u,intrados(t)-.036,t]);
        ribbon(g,lens(-.033),lens(.033),mat);
      }
    }
  }
  // The crown at each approach sits on a solid abutment.
  for (const end of sides) {
    const z=bearingLine(end);
    slab(m.tide,[z-.43,z+.43],0,18.14,()=>-.54,t=>level(t)-.059,true);
    slab(m.buff,[z-.477,z+.477],0,18.177,()=>.254,()=>.375,true);
  }
}

function joists({g,m,slab}:Works,shade:Mat) {
  const row=divisions(centre-suspended,centre+suspended,18);
  const beams=divisions(-5.58,5.58,7);
  for(const x of beams) {
    // Recessed web, flange, bearing pad and stiffeners at each diaphragm.
    slab(m.iron,row,x,.097,z=>level(z)-.752,z=>level(z)-.309);
    slab(m.iron,row,x,.36,z=>level(z)-.833,z=>level(z)-.739);
    slab(shade,row,x,.408,z=>level(z)-.327,z=>level(z)-.124);
    for(const shift of [-7.82,-4.55,0,4.55,7.82]) {
      const z=centre+shift,y=level(z);
      g.box([.313,.437,.052],[x,y-.532,z],m.iron);
      if(Math.abs(shift)>7) g.box([.4,.144,.388],[x,y-.899,z],m.tide);
      for(const sign of sides) {
        g.box([.079,.033,.08],[x+sign*.094,y-.844,z],m.steel);
      }
    }
  }
  for(const shift of [-4.55,0,4.55]) {
    const z=centre+shift,y=level(z);
    for (let i=1;i<beams.length;i++) {
      const a=beams[i-1]+.086,b=beams[i]-.086;
      for (const [h,v] of [[.36,.36],[.698,.698],[.361,.698],[.698,.361]])
        g.beam([a,y-h,z],[b,y-v,z],.053,m.iron,.047);
    }
  }
  // Two unobtrusive conduits and the suspended carrier over the channel.
  for(const side of sides) {
    for(const x of [5.927,6.092])
      slab(shade,row,x*side,.115,t=>level(t)-.678,t=>level(t)-.555);
    for(const z of divisions(row[0]+.52,row.at(-1)!-.52,7)) {
      g.box([.472,.043,.079],[6.009*side,level(z)-.694,z],m.steel);
      g.box([.049,.509,.057],[5.811*side,level(z)-.449,z],m.iron);
    }
  }
}

// Four tapered stone cutwaters. Each has two angled faces, recessed
// horizontal joints and a narrow central arris that breaks the reflection.
function cutwater({m,g,loft,quad}:Works,z:number,side:number) {
  const top=level(z)-.092;
  const point=(v:number,u:number,offset:number):Vec3=>{
    const w=.279+1.43*(1-v)**1.27;
    const depth=(.155+.779*(1-v))*(1-Math.abs(u)*.904);
    return [side*(8.98+depth+offset),.193+(top-.193)*v,z+u*w];
  };
  const strip=(a:number,b:number,offset:number,mat:Mat,rise=0)=>{
    const section=[-1,-.076,.076,1];
    for(let i=1;i<section.length;i++) {
      const l=section[i-1]*side,r=section[i]*side;
      const A=point(a,l,offset),B=point(a,r,offset),C=point(b,l,offset+rise),D=point(b,r,offset+rise);
      // Downward light uses the signed-metre fixture UVs of the granite.
      // Each inclined facet sits under a different small floodlight.
      const middle=z+side*.694*(i-2);
      quad(mat,A,C,D,B,(s,v)=>{
        const p=s>0?(v?D:B):(v?C:A);
        return [256+p[2]-middle,256+p[1]-top];
      });
    }
    for(const dir of sides) {
      const e=side*dir;
      const pa=point(a,e,offset),pb=point(b,e,offset+rise);
      const ca:Vec3=[8.78*side,pa[1],pa[2]],cb:Vec3=[8.78*side,pb[1],pb[2]];
      if(dir>0)quad(mat,pa,pb,cb,ca);else quad(mat,ca,cb,pb,pa);
    }
  };
  for(let i=0;i<6;i++) {
    const a=i/6,b=(i+1)/6;
    strip(a,a+.003,-.018,m.tide,.018);
    strip(a+.003,b-.003,0,i<1?m.tide:m.buff);
    strip(b-.003,b,0,m.tide,-.018);
  }
  // The foot is wider than the visible nose of the pier.
  const base=[-1.756,-.4,.4,1.756];
  loft(m.tide,base,d=>{
    const x=side*(9.374+.686*(1-Math.abs(d)/1.756));
    const inner=side*8.75;
    return [[Math.min(inner,x),-.45,z+d],[Math.max(inner,x),-.45,z+d],
      [Math.max(inner,x),.239,z+d],[Math.min(inner,x),.239,z+d]];
  },true);
  g.box([.249,.097,.62],[side*9.091,top-.027,z],m.trim);
  for(const dz of [-.694,0,.694]) {
    g.box([.216,.118,.191],[side*9.13,top+.037,z+dz],m.iron);
    g.box([.123,.045,.139],[side*9.19,top-.021,z+dz],m.lamp);
  }
}

// The outline of the water polygon is almost straight through the
// abutments. Return the dressed waterline sill into the four curved cheeks.
function revetments({m,loft}:Works) {
  for (const end of sides) for (const side of sides) {
    const distance=end<0?side<0?21.85:19.38:side<0?19.37:18.45;
    const last=end<0?side<0?-37.534:-38.717:side<0?36.204:38.188;
    const base=bearingLine(end);
    const row=divisions(8.863,distance,9);
    const profile=(x:number,y:number,h:number,d:number)=>{
      const t=(x-8.863)/(distance-8.863);
      const slope=end<0?.021:side<0?.118:.253;
      const front=base+(x-8.863)*slope*end-d*end;
      const rear=last*t+(base+3.46*end)*(1-t)+.117*end;
      const line:Vec3[]=[[side*x,y,front],[side*x,h,front],[side*x,h,rear],[side*x,y,rear]];
      return side*end<0?line.reverse():line;
    };
    loft(m.tide,row,x=>profile(x,-.42,.246,.016),true);
    loft(m.buff,row,x=>profile(x,.245,.289,.082),true);
  }
}

function illumination({g,m,finish,slab}:Works) {
  // North to south, the December 2023 Hongkou photograph shows a pink,
  // violet, blue and green wash. Recessed lenses preserve the pale
  // daytime concrete. One stationary colour sequence, no extra lights.
  const tones=[
    0xe53a70,0xd942ae,0x963bee,0x6742ef,0x3662ee,0x24a4df,0x28c6b4,0x53d36f,
  ].map((color,i)=>finish('cove lens '+(i+1),color,.274,.392,1.724));
  for(const side of sides) {
    const x=side*edge;
    const row=cuts(bearingLine(-1),bearingLine(1));
    for(const [y,w,h] of [[-.151,.231,.138],[.162,.191,.084],[.687,.171,.067]]) {
      slab(m.trim,row,x,w,t=>level(t)+y,t=>level(t)+y+h,true);
    }
    slab(m.tide,row,side*9.018,.15,t=>level(t)-.042,t=>level(t)+.161);
    for(const [i,mat] of tones.entries()) {
      const a=centre-36+9*i;
      const r=cuts(a,a+9);
      const strip=(d:number,h:number):Vec3[]=>r.map(z=>[side*d,level(z)+h,z]);
      const band=(x:number,base:number,top:number)=>{
        const lower=strip(x,base),upper=strip(x,top);
        ribbon(g,side>0?lower:upper,side>0?upper:lower,mat);
      };
      band(9.097,.044,.121);
      band(9.068,.763,.804);
      // Only the visible diffuser beneath the cornice, facing down.
      ribbon(g,strip(9.087-.068*side,-.155),strip(9.087+.068*side,-.155),mat);
    }
  }
  return tones;
}

export function spans(k:Works) {
  const {m,finish,slab}=k;
  const shade=riverFinish(finish('shaded soffits',0x8c8882,.021,.824,.073),'granite');
  const tones=illumination(k);
  haunches(k,shade,tones);
  joists(k,shade);
  for(const end of sides) {
    const z=centre+end*halfSpan;
    slab(m.tide,[z-pierHalf-.024,z+pierHalf+.024],0,17.97,()=>-.562,t=>level(t)-.081,true);
    slab(m.tide,[z-.845,z+.845],0,18.042,()=>.194,()=>.374,true);
    for(const side of sides)cutwater(k,z,side);
  }
  revetments(k);
}
