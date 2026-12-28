import { localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import { aisle, arc, back, branch, crossing, half, indexes, nave, north, pi, piers, rise, signs, south, spring, transom, walls, type Workshop } from './space-shanghai-bund-francis-kit';
import type { Vec3 } from './space-state';

type Surface = (u:number,v:number,d?:number)=>Vec3;
const angle = (t:number) => Math.sin(t*pi/2);
const vaultRise = 2.616;

// Interpolate the actual chords for painted details. Using the true
// ellipse here would sink the outlines into the faceted plaster.
function chord(t:number,n:number) {
  const u=Math.min(1,Math.abs(t)), k=pi/n;
  const a=Math.min(n/2-1,Math.floor(Math.asin(u)/k))*k,b=a+k;
  return Math.cos(a)+(u-Math.sin(a))*(Math.cos(b)-Math.cos(a))/(Math.sin(b)-Math.sin(a));
}

// Four triangular webs of the intersecting barrels. Sampling from the
// spring lines, not a square grid, keeps both diagonal creases continuous.
function groin(k:Workshop,x:number,z:number,w:number,d:number,y:number,h:number) {
  const n=12;
  const point:Surface=(u,v,out=0)=>[x+w*u,y+h*chord(Math.min(Math.abs(u),Math.abs(v)),n)-out,z+d*v];
  for(const s of signs) for(const swap of [false,true]) {
    const line=(i:number,short:boolean) => {
      const t=angle(i*2/n-1),q=short?Math.abs(t):1;
      return swap?point(t,s*q):point(s*q,t);
    };
    for (let i=0;i<n;i++) {
      const a=line(i,false),b=line(i,true),c=line(i+1,true),q=line(i+1,false);
      if(i) k.m.cream.triangle(a,b,c);
      if(i<n-1) k.m.cream.triangle(a,c,q);
    }
  }
  return point;
}

function tunnel(k:Workshop,x:number,z:number,w:number,d:number,y:number,h:number,count:number,turn=false) {
  const { m }=k;
  const point:Surface=(u,v,out=0)=> {
    const a=u*pi/2,q=w*Math.sin(a),b=d*v;
    return [x+(turn?b:q),y+h*chord(Math.sin(a),count)-out,z+(turn?q:b)];
  };
  for(let i=0;i<count;i++) {
    const u=i*2/count-1,v=(i+1)*2/count-1;
    m.cream.quad(point(u,-1),point(v,-1),point(v,1),point(u,1),i,0,i+1,2*d);
  }
  return point;
}

function stars(k:Workshop,p:Surface,side=false) {
  const { m }=k;
  // Three rows of eight-pointed stars, interleaved with two rows of
  // crosses and a small central palm. The pattern follows the actual
  // intrados in each bay; the ornament is never a flat ceiling panel.
  const n=side?3:7, du=side?.557:1.892/n,dv=side?du:.602;
  function mark(i:number,j:number,cross:boolean) {
    const u=(i-(n-1)*.5)*du,v=(j-1)*dv;
    const node=(x:number,y:number,off=0) => p(u+du*x,v+dv*y,(side?.023:.012)+off);
    const polar=(t:number,r:number,h=0)=>node(r*Math.cos(t),r*Math.sin(t),h);
    const colour=cross?m.bronze:m.gold;
    const outline:Plan=cross?[
      [-.081,-.306],[.081,-.306],[.081,-.082],[.3,-.082],[.3,.082],[.081,.082],
      [.081,.303],[-.081,.303],[-.081,.082],[-.301,.082],[-.301,-.082],[-.081,-.082],
    ]:indexes(16).map(i=>{
      const t=pi*i/8,r=i%2?.309:.445;
      return [r*Math.cos(t),r*Math.sin(t)];
    });
    for(let j=0;j<outline.length;j++) {
      const [x,y]=outline[j],[a,b]=outline[(j+1)%outline.length];
      colour.quad(node(x,y),node(a,b),node(a*.813,b*.813,.014),node(x*.813,y*.813,.014));
    }
    if (cross) {
      m.gold.quad(node(-.074,0,.006),node(0,-.079,.006),node(.074,0,.006),node(0,.079,.006));
    } else {
      for (const n of indexes(8)) {
        const a=n*pi/4;
        const leaf=n%2?m.leaves:m.bronze;
        leaf.triangle(polar(a-.37,.13,.024),polar(a,.286,.025),polar(a+.37,.13,.024));
        m.gold.triangle(node(0,0,.035),polar(a,.142,.02),polar(a+pi/4,.141,.02));
      }
    }
  }
  for(const j of indexes(3)) for(const i of indexes(n)) {
    mark(i,j,false);
    if(j<2 && i<n-1) mark(i+.5,j+.5,true);
  }
  for(const s of signs) for(const i of indexes(16)) {
    const a=i/8-1,b=(i+1)/8-1;
    m.gold.quad(p(a,.947*s,.058),p(b,.947*s,.058),p(b,.977*s,.049),p(a,.977*s,.049));
  }
}

function rib(k:Workshop,f:Face,r:number,h:number,y:number,d:number,thick=.147) {
  const { m,band }=k;
  const body=arc(0,y,r+.023,h+.028,20);
  band(m.trim,f,arc(0,y,r-thick,h-thick,20),body,-d/2,d);
  band(m.grey,f,arc(0,y,r-thick-.015,h-thick-.015,20),arc(0,y,r-thick*.62,h-thick*.62,20),d/2-.031,.047);
}

function central(k:Workshop) {
  const { m,panel }=k;
  const start=north+walls,stop=south-.619;
  // The north and south bays meet a groin at the transept. On either
  // side the high barrel runs to the fanlights in the short arms.
  const a=crossing-branch,b=crossing+branch;
  groin(k,0,crossing,nave,branch,spring,rise);
  for(const s of signs) {
    const q=half-walls;
    tunnel(k,s*(nave+q)/2,crossing,branch,(q-nave)/2,spring,rise,24,true);
    rib(k,localFace(s*nave,crossing,s*pi/2),branch,rise,spring,.292);
    rib(k,localFace(0,crossing+s*branch,s<0?0:pi),nave,rise,spring,.318);
  }
  const center=(a+b)/2;
  for(const t of signs) {
    for(const s of signs) {
      const f=localFace(t*(nave+(half-walls-nave)/2),center+s*branch,s>0?pi:0);
      const w=half-walls-nave;
      const cover:Plan=[[-w/2,spring],...arc(0,transom,(half-walls-aisle)/2,vaultRise).map(([x,y]):Point=>[x-t*s*1.13,y]),[w/2,spring]];
      panel(m.trim,f,cover,-.216,.022);
    }
  }
  // The sanctuary carries two bands of painting. The intervening plain
  // nave is crossed by ribs at the two 7.55 m bays and at the choir loft.
  for(const [lo,hi] of [[start,piers[0]],[piers[0],a],[b,stop]]) {
    const p=tunnel(k,0,(lo+hi)/2,nave,(hi-lo)/2,spring,rise,32);
    if (hi<crossing) stars(k,p);
  }
  for (const z of [piers[0],piers[3],piers[4],south-1.01]) rib(k,localFace(0,z,0),nave,rise,spring,.25,.167);
}

function aisles(k:Workshop,s:number) {
  const { m,panel,box }=k;
  const lo=half-walls, w=(lo-aisle)/2, x=s*(lo+aisle)/2;
  for(const [a,b] of [[piers[0],piers[1]],[piers[2],piers[3]],[piers[3],piers[4]],[piers[4],south+.51]]) {
    const point=groin(k,x,(a+b)/2,w,(b-a)/2-1.13,transom,vaultRise);
    if(a===piers[0]) stars(k,point,true);
  }
  for(const z of piers) {
    const f=localFace(x,z,z<crossing?0:pi);
    const first=z===piers[0];
    const near=first?.006:1.13;
    const height=transom+vaultRise;
    tunnel(k,x,z+(1.13-near)/2,w,(1.13+near)/2,transom,vaultRise,16);
    const path:Plan=[[-w,9.129],...arc(0,transom,w,vaultRise,16),[w,9.129]];
    panel(m.cream,f,path,-.161,.22);
    rib(k,f,w,vaultRise,transom,first?.112:.282);
    box(m.trim,s*(lo-.11),2.814,z,.245,4.976,1.337);
    box(m.grey,s*(lo-.173),5.247,z,.39,.191,1.508);
    if(first) {
      const dx=(lo-back+walls)/2;
      box(m.cream,s*(lo-dx),height/2,z+.283,2*dx,height,.568);
    }
  }
  const start=north+walls,end=piers[0],outer=back-walls;
  const r=(outer-aisle)/2;
  groin(k,s*(outer+aisle)/2,(start+end)/2,r,(end-start)/2,transom,2.099);
  panel(m.cream,localFace(s*(outer+aisle)/2,end,0),[[-r,transom+vaultRise+.07],...arc(0,transom,r,2.099),[r,transom+vaultRise+.07]],-.037,.039);
}

export function vaults(k:Workshop) {
  central(k);
  for (const s of signs) aisles(k,s);
}
