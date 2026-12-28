import { abutment, level, north, offset, pier, skew, stations, width } from './space-shanghai-bund-post-bridge-grade';
import { cuts, evenly, pair, seq, walk, type Mat, type Works } from './space-shanghai-bund-post-bridge-kit';
import type { Vec3 } from './space-state';

// The kerb and the paving follow the same grade as the asphalt. Run the
// southern footways up to the mapped crossing on the short approach road.
export const southWalk=62.04;
export const outer=9.174;
export const footHeight=(z:number)=>walk(z)+.028*Math.max(0,Math.min(1,
  Math.max((z-58)/4,(north+3-z)/3)));

// The through roads join obliquely. Tilt the two lanes together so a
// car offset normal to the live centreline still touches the wearing
// course on the slopes. Ease back to zero beside the outer kerbs.
const separator=3.79;
function wearing(x:number,z:number) {
  const m=(offset(z+.48)-offset(z-.48))/.96;
  const q=(level(z+.318)-level(z-.318))/.636;
  const a=Math.min(1,Math.max(0,(z-north)/.476));
  const lateral=Math.sign(x)*Math.min(Math.abs(x),separator*(width(z)-Math.abs(x))/(width(z)-separator));
  return level(z)+a*lateral*q*m/(1+m*m);
}

function deck({m,sweep,quad}:Works) {
  sweep(m.road,stations,z=>{
    const w=width(z),y=level(z);
    return [[-w,y-.176,z],[w,y-.176,z],[w,y+.003,z],
      [separator,wearing(separator,z)+.003,z],[-separator,wearing(-separator,z)+.003,z],[-w,y+.003,z]];
  });
  for (const z of [north,stations.at(-1)!]) {
    const w=(z===north?-1:1)*width(z),y=level(z);
    quad(m.road,[-w,y-.176,z],[w,y-.176,z],[w,y+.003,z],[-w,y+.003,z]);
  }
  for(const side of pair) {
    const line=cuts(north,southWalk);
    // Profile the pavement as a single strip. The thin stone edges are
    // individual units with recessed joints, separate from the strip.
    const x=(z:number)=>side*(width(z)+.181);
    const edge=(z:number)=>side*width(z);
    const end=outer*side;
    sweep(m.tiles,line,z=>{
      const y=footHeight(z),lo=level(z)-.198;
      const a=side<0?end:x(z), b=side<0?x(z):end;
      return [[a,lo,z],[b,lo,z],[b,y,z],[a,y,z]];
    },true);
    sweep(m.granite,line,z=>{
      const y=footHeight(z)+.001,lo=level(z)-.151;
      const l=side<0?x(z):edge(z),r=side<0?edge(z):x(z);
      return [[l,lo,z],[r,lo,z],[r,y,z],[l,y,z]];
    },true);
    for (let z=-46;z<62;z++) {
      const near=edge(z),far=x(z),y=footHeight(z);
      const a=Math.min(near,far),b=Math.max(near,far);
      quad(m.gap,[a,y+.003,z-.003],[a,y+.003,z+.003],
        [b,y+.003,z+.003],[b,y+.003,z-.003]);
    }
  }
}

function markings({m,quad,g}:Works) {
  const p=(x:number,z:number,d=.009):Vec3=>[x,wearing(x,z)+d,z];
  const stripe=(a:number,b:number,x:(z:number)=>number,w:number,mat:Mat,d=.009)=>{
    const row=cuts(a,b);
    for(let i=1;i<row.length;++i){
      const z=row[i-1],t=row[i];
      quad(mat,p(x(z)-w/2,z,d),p(x(t)-w/2,t,d),p(x(t)+w/2,t,d),p(x(z)+w/2,z,d));
    }
  };
  // One through lane in each direction, with a separate cycle lane
  // inside each yellow kerb line. Preserve the unobstructed centre.
  stripe(-40.12,58.81,()=>0,.154,m.gold);
  for (const side of pair) {
    stripe(-40.12,58.81,()=>side*separator,.133,m.white);
    stripe(-40.12,58.81,z=>side*(width(z)-.096),.131,m.gold);
    for (const [z,s] of [[-40.39,1],[59.06,-1]]) {
      if(s!==side) continue;
      for (const [a,b] of [[.057,separator],[separator,width(z)-.057]])
        stripe(z-.154,z+.154,()=>side*(a+b)/2,b-a,m.white,.012);
    }
  }
  for (const z of [-43.02,61.95]) {
    for (const x of evenly(-5.07,5.07,12)) stripe(z-1.554,z+1.554,()=>x,.411,m.white);
  }

  for (const side of pair) {
    const direction=-side, z=side===1?-30.9:48.28;
    const at=(u:number,v:number)=>p(side*1.925+u,z+direction*v,.012);
    stripe(z-1.54,z+1.54,()=>side*1.925,.183,m.white,.011);
    for (const k of pair) {
      const arrow=[at(0,2.431),at(.655*k,.875),at(.308*k,.934),at(0,1.593)];
      if (k!==direction) arrow.reverse();
      quad(m.white,arrow[0],arrow[1],arrow[2],arrow[3]);
    }
    // The cycle pictograms are laid flat on the graded wearing course.
    for (const z of [-25.33,27.04]) {
      const mark=(u:number,v:number)=>p(side*5.037+u,z+direction*v,.016);
      const stroke=(u:number,v:number,a:number,b:number,w=.06)=>{
        const d=Math.hypot(u-a,v-b),x=(b-v)*w/(2*d),y=(u-a)*w/(2*d);
        const path=[mark(u+x,v+y),mark(a+x,b+y),mark(a-x,b-y),mark(u-x,v-y)];
        if(direction>0) path.reverse();
        quad(m.white,path[0],path[1],path[2],path[3]);
      };
      for (const v of [-.563,.563]) {
        for (const i of seq(20)) {
          const a=i*Math.PI/10,b=(i+1)*Math.PI/10;
          const rim=(t:number,r:number)=>mark(Math.cos(t)*r,Math.sin(t)*r*1.33+v);
          const path=[rim(a,.283),rim(b,.283),rim(b,.23),rim(a,.23)];
          if(direction>0) path.reverse();
          quad(m.white,path[0],path[1],path[2],path[3]);
        }
      }
      stroke(.018,-.55,.302,-.26);
      stroke(.302,-.26,.014,-.095);
      stroke(.014,-.095,.018,-.55);
      stroke(.302,-.26,.275,.318);
      stroke(.014,-.095,.275,.318);
      stroke(.275,.318,0,.563);
      stroke(.275,.318,.38,.308);
      stroke(.297,-.254,.4,-.316);
      stroke(.397,-.43,.397,-.209);
    }
  }

  // The inspection places the two steel slots at piers 1 and 2. The
  // approach seams are narrower and have no exposed steel lips.
  for(const sign of pair) {
    const slot=sign<0?.041:.037;
    for(const [l,r,y] of [[-6.395,6.395,.019],[-9.116,-6.42,.183],[6.42,9.116,.183]]) {
      const bars=evenly(l,r,Math.ceil(r-l));
      const at=(x:number,d:number,s=pier)=>p(x,sign*s-x*skew+d,y);
      for (let i=1;i<bars.length;++i) {
        const u=bars[i-1],v=bars[i];
        quad(m.gap,at(u,-.015,abutment),at(u,.015,abutment),at(v,.015,abutment),at(v,-.015,abutment));
        for (const [d,w,mat] of [[0,slot,m.gap],[-slot/2-.023,.045,m.steel],
          [slot/2+.023,.045,m.steel]] as const) {
          quad(mat,at(u,d-w/2),at(u,d+w/2),at(v,d+w/2),at(v,d-w/2));
        }
      }
    }
  }

  for(const side of pair) for (const z of [-35,-14,8,31,52]) {
    const x=side*(width(z)-.347);
    // Iron inlet set alongside, rather than on top of, the painted line.
    stripe(z-.366,z+.366,()=>x,.291,m.iron,.012);
    for (const s of evenly(z-.323,z+.323,12)) {
      const a=p(x-.114,s,.018),b=p(x+.114,s,.018);
      g.beam(a,b,.018,m.gap,.029);
    }
  }
}

function supports({sweep,m}:Works) {
  for (const [a,b] of [[north,-abutment],[abutment,southWalk]]) {
    // The retaining cheeks stay clear of the closest water opening.
    sweep(m.soffit,cuts(a,b),s=>{
      const taper=a<0?(s-a)/(b-a):(b-s)/(b-a);
      const l=s+9.127*skew*taper, r=s-9.127*skew*taper;
      return [[-9.127,-.321,l],[9.127,-.321,r],[9.127,level(r)-.115,r],[-9.127,level(l)-.115,l]];
    },true);
  }
}

export function roadway(k:Works) {
  deck(k);
  markings(k);
  supports(k);
}
