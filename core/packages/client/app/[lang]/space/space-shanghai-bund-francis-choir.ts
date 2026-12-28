import type { Vec3 } from './space-state';
import { aisle, choir, floor, half, indexes, nave, pi, pier, piers, signs, south, walls, type Workshop } from './space-shanghai-bund-francis-kit';

// The stair is documented inside one square pier. Its east position and
// handedness are inferred. A 155 mm rise gives 2.48 m per complete turn.
function windingStair(k:Workshop) {
  const { m,box,shaft }=k;
  const x=pier,z=piers[4],h=choir-floor,wall=.141;
  const point=(j:number,r:number,y:number):Vec3=>[x+r*Math.cos(j*pi/8),y,z+r*Math.sin(j*pi/8)];
  const core=.121, edge=.968, rise=h/32;
  for (const i of indexes(32)) {
    const y=floor+(i+1)*rise;
    const a=point(i,core,y),b=point(i,edge,y),c=point(i+1,core,y),d=point(i+1,edge,y);
    const drop=([u,t,v]:Vec3):Vec3=>[u,t-.077,v];
    m.wood.quad(a,c,d,b);
    m.dark.quad(drop(b),drop(d),drop(c),drop(a));
    m.wood.quad(a,b,drop(b),drop(a));
    m.wood.quad(b,d,drop(d),drop(b));
    m.wood.quad(c,a,drop(a),drop(c));
    m.wood.quad(d,c,drop(c),drop(d));
    m.bronze.strut(point(i,.153,y),point(i,.91,y),.023);
    if(i%2===0) {
      const top=point(i,.2,y+.743);
      m.dark.strut(point(i,.2,y-.053),top,.044);
      m.bronze.strut(top,point(i+2,.2,y+.743+rise*2),.058,6);
    }
  }
  shaft(m.dark,x,z,[[.169,floor],[.145,floor+.166],[.139,choir+.944],[.176,choir+1.029],[0,choir+1.099]],12);
  box(m.wood,x+.656,choir-.046,z+.557,.798,.092,1.147);
  box(m.gold,x+.652,choir-.018,z+.012,.786,.047,.034);
  // The loft has a hole through the floor slab and the lower landing
  // has headroom beneath the last treads of the first turn.
  for(const s of signs) {
    box(m.cream,x+s*(1.13-wall/2),(floor+8.227)/2,z,wall,8.227-floor,2.26);
    const y=s>0?choir:floor,v=z+s*(1.13-wall/2);
    box(m.cream,x-.412,(floor+8.222)/2,v,1.214,8.222-floor,wall);
    box(m.cream,x+.988,(floor+8.224)/2,v,.099,8.224-floor,wall);
    if(s>0) box(m.cream,x+.581,(floor+choir)/2,v,.924,h,wall);
    box(m.cream,x+.587,(y+2.129+8.224)/2,v,.884,8.224-y-2.129,wall);
    for(const t of signs) box(m.grey,x+.556+t*.42,y+1.031,v+s*.076,.078,2.224,.079);
    box(m.trim,x+.561,y+2.147,v+s*.092,.934,.092,.095);
  }
  box(m.cream,x,8.114,z,2.171,.194,2.162);
  // A narrow guard at the upper landing and the shaft light.
  box(m.dark,x+.264,choir+.51,z+.531,.053,1.025,1.005);
  box(m.bronze,x+.264,choir+1.039,z+.529,.056,.051,1.017);
  box(m.lamp,x-.065,7.998,z+.489,.358,.054,.16);
}

function rail(k:Workshop,x0:number,x1:number,z:number) {
  const { box,m }=k;
  const x=(x0+x1)/2,d=x1-x0;
  box(m.dark,x,choir+.111,z,d,.222,.237);
  box(m.wood,x,choir+.222,z,d,.074,.254);
  box(m.wood,x,choir+.957,z,d,.111,.146);
  box(m.dark,x,choir+1.034,z,d+.031,.075,.191);
  const n=Math.round(d/.238);
  for(const i of indexes(n+1)) {
    const p=x0+i*d/n;
    if (i%5===0 || i===n) {
      box(m.dark,p,choir+.632,z,.128,.866,.154);
      box(m.bronze,p,choir+.803,z,.155,.057,.181);
    } else {
      m.wood.strut([p,choir+.242,z],[p,choir+.919,z],.065);
      box(m.wood,p,choir+.612,z,.103,.153,.108);
    }
  }
}

export function gallery(k:Workshop) {
  const { box,m,shaft }=k;
  const back=south-.615,z=piers[4],edge=z-1.105;
  const slab=(x:number,w:number,start:number)=>{
    const d=back-start,v=(back+start)/2;
    box(m.dark,x,choir-.154,v,w,.308,d);
    box(m.cream,x,choir-.342,v,w-.021,.072,d-.008);
    box(m.wood,x,choir+.007,v,w-.014,.014,d-.007);
  };
  slab(0,2*nave+.008,edge);
  for(const s of signs) {
    const x=(half-walls+aisle)/2;
    slab(x*s,half-walls-aisle+.118,edge);
    slab(s*pier,2.27,z+1.104);
    rail(k,(s>0?aisle:-half+walls),(s>0?half-walls:-aisle),edge+.034);
    for(const v of [17.974,21.272]) {
      const u=s*2.45;
      shaft(m.trim,u,v,[[.438,floor],[.438,.554],[.383,.595],[.334,.716],[.243,4.456],
        [.337,4.509],[.327,4.624],[.422,4.819],[.454,4.98]],10);
      box(m.cream,u,4.853,v,.917,.238,.903);
      for(const h of [.691,4.491]) shaft(m.grey,u,v,[[.359,h],[.366,h+.078]],10);
    }
    // Short singing benches face north, leaving the stair exit clear.
    for(const v of [19.713,21.16]) {
      box(m.wood,s*2.096,choir+.492,v,3.196,.081,.35);
      box(m.dark,s*2.096,choir+.791,v+.151,3.218,.541,.066);
      for(const d of [-1.376,0,1.376]) box(m.wood,s*2.096+d,choir+.254,v,.087,.489,.347);
    }
    box(m.trim,s*2.22,4.849,20.694,.315,.259,9.611);
  }
  rail(k,-nave,nave,edge+.038);
  box(m.trim,0,choir-.169,edge-.017,half*2-walls*2,.44,.174);
  box(m.cream,0,choir-.079,edge-.107,half*2-walls*2,.113,.081);
  windingStair(k);
}
