import type { Material } from 'three';
import type { Vec3 } from './space-state';
import { axis, bridges, depth, ends, pi, rect, throat, top, type Marquis } from './space-shanghai-expo-marquis-kit';

export const lobbyFloor = .036;
const cross = 11.31;
const span = 2.94;
const portal = [cross-span/2,cross+span/2];

// Return the pierced plaster to the reveals at every bridge. The two wall
// planes converge towards the same slit as the curved curtain wall. Shallow
// flutes and recessed light gaps follow the folds instead of the world axes.
function lining(k: Marquis, side: number) {
  const {m,quad} = k;
  const start = .26, finish = depth-.18;
  const bands = [0,.73,1.56,2.49,3.78,bridges[0],7.88,bridges[1],13.32,16.99,
    20.85,24.71,28.57,32.43,36.29,40.15,top];
  const face = (mat:Material,a:Vec3,b:Vec3,c:Vec3,d:Vec3) => {
    if(side<0)quad(mat,a,b,c,d);
    else quad(mat,b,a,d,c);
  };
  const at = (x:number,y:number,d:number):Vec3 => [x,y,axis+side*(throat(y)+d)];
  for(let i=1;i<bands.length;i++) {
    const lo=bands[i-1],hi=bands[i],height=hi-lo;
    const hole=lo<3.78 || lo===bridges[0] || lo===bridges[1];
    const lip=lo+.22*height, offset= i<5?.233:i<10?.278:.195;
    for(const [x0,x1] of hole ? [[start,portal[0]],[portal[1],finish]] : [[start,finish]]) {
      const panel = (mat:Material, y0:number,y1:number,d0:number,d1:number) =>
        face(mat,at(x0,y0,d0),at(x1,y0,d0),at(x1,y1,d1),at(x0,y1,d1));
      panel(m.limestone,lo,lip,.04,-offset);
      panel(i<=4?m.limestone:m.plaster,lip,hi-.031,-offset,.034);
      panel(m.glow,hi-.031,hi,.034,.04);
      // The lower perforated panels and the upper GRC panels have
      // different seam spacing and share the same physical crease.
      const count=Math.max(3,Math.round((x1-x0)/(i<9?.836:1.48)));
      for(let j=1;j<count;j++) {
        const x=x0+(x1-x0)*j/count;
        const slit=(x:number,width:number,mat:Material)=>
          face(mat,at(x-width,lip,-offset-.012),at(x+width,lip,-offset-.012),
            at(x+width,hi-.046,.018),at(x-width,hi-.046,.018));
        slit(x,.008,i<5?m.brass:m.fold);
        if(i>4 && i<10) for(const delta of [-.27,-.16,.16,.27]) slit(x+delta,.004,m.fold);
      }
      for(const x of [x0,x1]) {
        if(x!==start && x!==finish) continue;
        const end = x===finish ? depth : 0;
        const edge = (y:number):Vec3=>[end,y,axis+side*throat(y)];
        const point=(h:number,d:number)=>at(x,h,d);
        const seal = (a:Vec3,b:Vec3,c:Vec3,d:Vec3) =>
          x===start?face(m.fold,a,b,c,d):face(m.fold,b,a,d,c);
        seal(edge(lo),point(lo,.04),point(lip,-offset),edge(lip));
        seal(edge(lip),point(lip,-offset),point(hi,.04),edge(hi));
      }
    }
  }
  // The ground-level opening continues to the lift lobby. On the upper
  // landings a recessed pair of doors closes the end of each walkable bay.
  const {box,rod} = k.frame();
  for(const [y,h] of [[lobbyFloor,3.78-lobbyFloor],[bridges[0],2.78],[bridges[1],3.17]]) {
    const end=y===lobbyFloor?16.7:12.99, entry=throat(y)-.205;
    const d=end-entry, mid=axis+side*(entry+end)/2;
    const bank=axis+side*end;
    const topEntry=throat(y+h)-.213;
    box(m.walnut,[cross,y+h+.072,axis+side*(topEntry+end)/2],[span+.22,.16,end-topEntry+.08]);
    box(m.walnut,[cross,y+h/2,bank],[span+.22,h,.17]);
    if(y===lobbyFloor) box(m.black,[cross,y-.102,mid],[span,.204,d+.1]);
    for(const j of ends) {
      const x=cross+j*span/2;
      box(m.walnut,[x,y+h/2,mid],[.143,h,d+.09]);
      const a:Vec3=[x-j*.076,y+.002,axis+side*entry];
      const b:Vec3=[a[0],y+.002,a[2]+side*.172];
      const c:Vec3=[a[0],y+h,b[2]], e:Vec3=[a[0],y+h,axis+side*topEntry];
      if (side===j) quad(m.walnut,a,b,c,e);
      else quad(m.walnut,b,a,e,c);
      rod(m.brass,a,e,.056,.116);
      for(let b=0;b<3;b++) {
        const z=axis+side*(entry+d*(b+.5)/3);
        box(m.glow,[x-j*.086,y+h*.525,z],[.046,h*.778,d*.245]);
        for(const direction of ends) {
          box(m.brass,[x-j*.113,y+h*.525,z+direction*d*.115],[.023,h*.784,.029]);
        }
      }
      box(m.chrome,[cross+j*.485,y+1.199,bank-side*.118],[.94,2.39,.084]);
      box(m.mullion,[cross+j*.98,y+1.199,bank-side*.16],[.062,2.403,.076]);
    }
    box(m.brass,[cross,y+2.456,bank-side*.161],[2.15,.116,.064]);
    box(m.glow,[cross,y+2.459,bank-side*.204],[.246,.048,.024]);
    box(m.brass,[cross+1.168,y+1.235,bank-side*.131],[.131,.365,.082]);
    for(const j of ends) box(m.glow,[cross+1.168,y+1.235+j*.087,bank-side*.176],[.04,.037,.017]);
  }
}

function crossing(k:Marquis, y:number) {
  const {m,quad} = k;
  const {box,rod}=k.frame();
  // Slim folded fascia and an arched soffit meet the flat walking deck.
  const half=span*.5-.074;
  box(m.limestone,[cross,y-.131,axis],[2*half,.262,25.98]);
  const extent=throat(y)+.245;
  const rail=half-.125;
  const curve=(t:number)=>.504+.278*t*t;
  const f=(x:number,h:number,t:number):Vec3=>[x,h,axis+t*extent];
  for(let j=0;j<14;j++) {
    const a=j/7-1,b=(j+1)/7-1;
    const under=(t:number)=>y-curve(t);
    quad(m.plaster,f(cross-half,under(a),a),f(cross+half,under(a),a),
      f(cross+half,under(b),b),f(cross-half,under(b),b));
    for(const side of ends) {
      const x=cross+side*half;
      const s=side>0?b:a,t=side>0?a:b;
      quad(m.plaster,f(x,under(s),s),f(x,under(t),t),f(x,y-.257,t),f(x,y-.257,s));
      const xRail=cross+side*rail;
      const terminal=(u:number,h:number)=>Math.sign(u)*Math.min(Math.abs(u),(throat(y+h)-.017)/extent);
      quad(m.clear,f(xRail,y+.111,terminal(s,.111)),f(xRail,y+.111,terminal(t,.111)),
        f(xRail,y+1.052,terminal(t,1.052)),f(xRail,y+1.052,terminal(s,1.052)));
      if(j>0) rod(m.chrome,f(xRail,y+.039,a),f(xRail,y+1.075,a),.029);
      if(j===2 || j===11) for(const t of [-.24,.24])
        box(m.glow,[x-side*(.43+t),under(a)-.018,axis+a*extent],[.107,.045,.138]);
    }
  }
  for(const side of ends) {
    const x=cross+side*rail;
    for(const [h,w,mat] of [[.073,.115,m.brass],[.137,.027,m.glow],[1.067,.058,m.brass]] as const)
      box(mat,[x,y+h,axis],[w,w,2*(throat(y+h)-.016)]);
    for(const j of ends) {
      const z=axis+j*(throat(y+1.052)-.067);
      rod(m.chrome,[x,y+.09,z],[x,y+1.062,z],.037,.052);
      box(m.mullion,[x,y+.092,z],[.09,.181,.108]);
    }
  }
}

function lantern(k:Marquis) {
  const {m,quad}=k;
  const {box,rod}=k.frame();
  const ridge=top-.069, radius=throat(top)+.121;
  box(m.glow,[depth/2,ridge+.031,axis],[depth,.066,radius*2]);
  for(const side of ends) {
    const p=(t:number,inset:boolean):Vec3=>[depth*t,ridge-.012,
      axis+side*(inset?.247+.54*Math.sin(t*pi):radius)];
    for(let j=0;j<20;j++) {
      const u=j/20,v=(j+1)/20;
      const l=side>0?u:v,r=side>0?v:u;
      quad(m.plaster,p(l,true),p(r,true),p(r,false),p(l,false));
      rod(m.brass,p(u,true),p(v,true),.069,.072);
    }
  }
}

// Both ends of the central axis open. The two curved cheeks and the
// parked bronze leaves keep a pass-through channel within the glass drum.
function doors(k:Marquis, west:boolean) {
  const {m,quad}=k;
  const {box,rod,drum}=k.frame();
  const turn=west?1:-1, x=west?1.77:depth-.092;
  const h=3.05, lintel=3.86*.79;
  const r=1.695;
  drum(m.chrome,[x,h-.172,axis],r+.093,.195,r+.093,28);
  drum(m.glow,[x,h-.28,axis],r-.182,.042,r-.182,24);
  drum(m.black,[x,.039,axis],r+.102,.04,r+.102,32);
  function cheek(side:number) {
    const pt=(t:number,y:number):Vec3=>[x+r*Math.sin(t),y,axis+side*r*Math.cos(t)];
    for(let j=0;j<10;j++) {
      const a=-1.09+j*.218,b=a+.218;
      quad(m.clear,pt(a,.063),pt(b,.063),pt(b,h-.246),pt(a,h-.246));
      for(const y of [.115,2.755]) rod(m.chrome,pt(a,y),pt(b,y),.075);
      if(j%2===0) rod(m.mullion,pt(a,.065),pt(a,h-.208),.042,.074);
    }
    rod(m.mullion,pt(1.09,.065),pt(1.09,h-.208),.042,.074);
    const z=axis+side*.875;
    quad(m.clear,[x-.995,.055,z],[x+.995,.055,z],[x+.995,h-.234,z],[x-.995,h-.234,z]);
    for(const j of ends) {
      box(m.mullion,[x+j*.997,1.424,z],[.052,2.726,.067]);
      box(m.brass,[x+j*.924,1.222,z-side*.055],[.03,.675,.043]);
    }
    box(m.brass,[x,1.026,z-side*.033],[1.98,.052,.048]);
  }
  for(const side of ends) cheek(side);
  for(const side of ends) {
    const start=1.688;
    const wall=(z:number,y:number):Vec3 => {
      const t=Math.min(1,z/throat(y));
      return [west?.39+1.42*(.5+.5*Math.cos(t*pi)):depth-.373,y,axis+side*z];
    };
    for(let j=0;j<7;j++) {
      const z=(i:number,y:number)=>start+(throat(y)-start)*i/7;
      const low=(i:number)=>wall(z(i,0),.012);
      const high=(i:number)=>wall(z(i,lintel),lintel+.01);
      quad(m.clear,low(j),low(j+1),high(j+1),high(j));
      rod(m.chrome,low(j),high(j),j<3?.095:.058,.085);
      rod(m.mullion,low(j),low(j+1),.105,.141);
      rod(m.chrome,high(j),high(j+1),.113,.103);
      if(j===1) {
        const [a,,b]=low(j);
        rod(m.chrome,[a-turn*.13,.85,b],[a-turn*.13,1.87,b],.042);
      }
    }
    const startPanel=wall(start,0), head=wall(start,lintel);
    quad(m.clear,[x,.039,axis+side*r],startPanel,head,[x,h,axis+side*r]);
    rod(m.mullion,[x,h-.07,axis+side*r],head,.079);
  }
  box(m.fold,[x,h-.039,axis],[.387,.134,3.466]);
}

export function atrium(k:Marquis) {
  const {m,solid,quad}=k;
  const {box,rod,drum}=k.frame();
  solid(m.black,rect(-.66,axis-10.59,depth+.019,axis+10.59),-.205,lobbyFloor);
  // The stone field follows the light/dark arcs around the islands shown
  // on the lobby plan. Do not span the central flower table with a step.
  for (const side of ends) {
    lining(k,side);
    const radius=4.122;
    for(const x of [5.62,17.23]) {
      const z=axis+side*6.73;
      drum(m.limestone,[x,.043,z],radius,.015,radius,36,.71);
      for(let j=0;j<28;j++) {
        const p=(a:number,r:number):Vec3=>[x+r*Math.cos(a),.053,z+.71*r*Math.sin(a)];
        const a=j*pi/14,b=(j+1)*pi/14;
        quad(m.brass,p(a,radius-.065),p(b,radius-.065),p(b,radius-.029),p(a,radius-.029));
      }
    }
  }
  for(const h of bridges) crossing(k,h);
  lantern(k);
  doors(k,true);
  doors(k,false);
  solid(m.paving,rect(-7.58,axis-12.82,-.644,axis+12.82),-.21,.016);
  for(let j=0;j<11;j++) {
    const z=axis+2.22*(j-5);
    box(m.fold,[-4.08,.016,z],[6.789,.016,.065]);
  }
  for(const side of ends) {
    for(const x of [-5.9,-2.52]) {
      const z=axis+side*7.35;
      drum(m.fold,[x,.364,z],.601,.72,.462,10);
      k.frame().oval(m.leaves,[x,.91,z],[.696,.532,.696],9);
      rod(m.walnut,[x,.573,z],[x,1.17,z],.117);
    }
    box(m.walnut,[-6.53,.464,axis+side*4.46],[.492,.119,3.08]);
    for(const j of ends) box(m.fold,[-6.53,.217,axis+side*4.46+j*1.223],[.351,.407,.28]);
  }
}
