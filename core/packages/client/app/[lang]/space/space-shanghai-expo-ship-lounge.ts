import type { Vec3 } from './space-state';
import type { Members } from './space-shanghai-tower-members';
import { localFace } from './space-shanghai-block';
import { angle, diagonal as f, gallery as y, signs, type Ship } from './space-shanghai-expo-ship-kit';

// Venue photos show a dark lounge looking through both glass walls, with
// transverse waves in the carpet and pendant lights below the cross-bracing.
// https://www.999hys.cn/cbg/cg.html
export function shipLounge(k: Ship) {
  const { m, stock, round } = k;
  const depth = 10.62, start = 24.8, stop = 113.3;
  const point = (i: number, j: number, crest: boolean): Vec3 => {
    const v = depth*(j/16-.5);
    const wave=.39*Math.sin(v*.753+i*.37)+.17*Math.sin(v*.37-i*.63);
    const edge=crest ? 1.07+.26*Math.cos(v*.62+i*.33) : 0;
    return f(start+i*(stop-start)/32+wave+edge,y+.027,v);
  };
  for (let i=0; i<32; ++i) {
    for (let j=0; j<16; ++j) {
      m.foam.quad(point(i,j,false),point(i,j+1,false),point(i,j+1,true),point(i,j,true));
      m.wave.quad(point(i,j,true),point(i,j+1,true),point(i+1,j+1,false),point(i+1,j,false));
    }
  }
  for (const s of signs) {
    stock(m.bronze,f,69.08,y+.012,5.346*s,90.83,.047,.079);
    stock(m.web,f,67.32,y+.011,8.28*s,112.76,.04,.199);
  }
  // The central aisle is clear all the way to the framed end panel.
  for (let i=0; i<12; ++i) {
    const u=16.91+i*8.721;
    for (const s of signs) {
      const v=s*3.751;
      m.dark.strut(f(u,19.32,v),f(u,21.729,v),.035);
      round(m.bronze,f(u,19.347,v),.111,.254,.367,12);
      round(m.lamp,f(u,19.207,v),.301,.043,.261,12);
      round(m.dark,f(u,21.656,v),.149,.147,.127,8);
    }
  }
  for (const s of signs) {
    for (let i=0; i<7; ++i) {
      const u=31.45+i*12.193+(s<0?3.11:0);
      settee(k,u,s,i%3!==1);
      if (i%2===0) planter(k,u-2.56,s*7.32);
      if (i%2===1 || i===6) {
        sideChair(k,u+2.287,s,1);
        sideChair(k,u-2.287,s,-1);
      }
    }
  }
  endPanel(k);
}

function settee({ m, stock, round }: Ship, u: number, side: number, service: boolean) {
  // Chamfered, softly raked upholstery. Local front always faces the aisle.
  const towards = (v: number) => (6.97+v)*side;
  const pad = (material: Members, a: number, b: number, w: number, d: number, lo: number, hi: number, recline = 0) => {
    const hw=w/2, hd=d/2, radius=Math.min(.087,hw*.56,hd*.6);
    const plan = [[-hw+radius,hd],[hw-radius,hd],[hw,hd-radius],[hw,-hd+radius],
      [hw-radius,-hd],[-hw+radius,-hd],[-hw,-hd+radius],[-hw,hd-radius]];
    const ring = (h: number, scale: number, lean: number) => plan.map(([dx,dz]) =>
      f(u+a+dx*scale,y+h,towards(b+dz*scale+lean)));
    const rows=[ring(lo,.958,0),ring(lo+.029,1,0),ring(hi-.041,1,recline),ring(hi,.931,recline)];
    for (let j=0; j<8; ++j) {
      const k=(j+1)%8;
      for (let n=1; n<rows.length; ++n) {
        const p=rows[n-1],q=rows[n];
        if (side>0) material.quad(p[j],p[k],q[k],q[j]);
        else material.quad(p[k],p[j],q[j],q[k]);
      }
      const r=rows[3];
      const centre=f(u+a,y+hi,towards(b+recline));
      if (side>0) material.triangle(centre,r[j],r[k]);
      else material.triangle(centre,r[k],r[j]);
    }
  };
  stock(m.dark,f,u,y+.113,towards(0),2.89,.228,.836);
  stock(m.bronze,f,u,y+.237,towards(0),3.08,.046,.874);
  for (const s of signs) {
    pad(m.sofa,s*.672,-.119,1.334,.781,.254,.458);
    pad(m.sofa,s*.675,.255,1.341,.217,.392,.981,.139);
    pad(m.sofa,s*1.446,-.024,.212,.978,.251,.701);
    stock(m.bronze,f,u+.604*s,y+.212,towards(-1.379),.048,.406,.519);
  }
  stock(m.parquet,f,u,y+.436,towards(-1.379),1.496,.072,.684);
  stock(m.zinc,f,u,y+.478,towards(-1.379),1.413,.016,.621);
  if (!service) return;
  stock(m.dark,f,u+.096,y+.496,towards(-1.37),.686,.023,.364);
  for (const s of signs) {
    const x=u+.092+.177*s;
    round(m.ivory,f(x,y+.515,towards(-1.378)),.104,.017,.09,10);
    round(m.ivory,f(x,y+.57,towards(-1.378)),.058,.102,.043,10);
    round(m.parquet,f(x,y+.621,towards(-1.378)),.048,.005,.048,10);
    const handle = (du: number, dy: number) => f(x+du*s,y+dy,towards(-1.378));
    m.ivory.chain([handle(.046,.602),handle(.086,.599),handle(.089,.573),handle(.05,.55)],.013);
  }
}

function sideChair({ m, stock }: Ship, u: number, s: number, hand: number) {
  const [x,,z]=f(u,y,s*6.34);
  const chair=localFace(x,z,angle-s*hand*.962);
  stock(m.dark,chair,0,y+.135,0,.871,.27,.786);
  stock(m.bronze,chair,0,y+.267,0,.994,.041,.852);
  stock(m.sofa,chair,0,y+.369,0,.984,.198,.882);
  for (const side of signs) {
    const v=side*.479;
    const a=chair(v,y+.452,.259*s), b=chair(v,y+.96,.452*s);
    m.sofa.strut(a,b,.143,4,.117);
    stock(m.sofa,chair,v,y+.555,0,.152,.301,.875);
    stock(m.bronze,chair,v,y+.707,.002,.095,.016,.806);
  }
  const lower = (d: number) => chair(d,y+.448,.27*s);
  const upper = (d: number) => chair(d,y+.983,.462*s);
  m.sofa.quad(lower(-.482),lower(.482),upper(.482),upper(-.482));
  m.sofa.strut(upper(-.518),upper(.518),.116,4,.085);
}

function planter({ m, round }: Ship, u: number, v: number) {
  round(m.dark,f(u,y+.363,v),.311,.727,.218,12);
  round(m.bronze,f(u,y+.723,v),.325,.044,.322,12);
  round(m.parquet,f(u,y+.747,v),.293,.015,.295,12);
  for (let i=0; i<23; ++i) {
    const a=i*2.4, h=.44+i%5*.161, r=.277+.066*(i%4);
    const p = (x: number, z: number, dy: number) =>
      f(u+Math.cos(a)*x-Math.sin(a)*z,y+.735+dy,v+Math.sin(a)*x+Math.cos(a)*z);
    const stem = p(.036,0,0), mid=p(r*.69,0,h*.87), tip=p(r*1.38,0,h*.823);
    for (const s of signs) {
      const edge=p(r*.748,.073*s,h*.773);
      m.leaf.triangle(stem,mid,edge);
      m.leaf.triangle(mid,tip,edge);
    }
  }
}

function endPanel({ m, stock }: Ship) {
  const u=118.369;
  // A backlit, framed seascape occupies only the middle of the glazed end.
  stock(m.dark,f,u,y+3.74,0,.379,7.485,11.549);
  stock(m.ivory,f,u-.207,y+3.262,0,.118,4.754,11.193);
  stock(m.bronze,f,u-.293,y+3.411,0,.117,3.227,8.164);
  stock(m.blue,f,u-.371,y+3.411,0,.047,3.021,7.951);
  stock(m.lamp,f,u-.304,y+5.581,0,.094,.086,11.135);
  for (let j=0; j<5; ++j) {
    const surface=(i: number, d: number) => {
      const v=(i/23-.5)*7.932;
      return f(u-.416,y+2.248+j*.459+.128*Math.cos(.951*v+j)+.175*Math.cos(1.64*v+j*.78)+d,v);
    };
    for (let i=0; i<23; ++i) {
      const p=j===3 ? m.bronze : j%2 ? m.zinc : m.foam;
      p.quad(surface(i,0),surface(i,.055),surface(i+1,.055),surface(i+1,0));
    }
  }
  for (const s of signs) {
    stock(m.dark,f,u-.071,y+3.741,s*5.744,.534,7.467,.285);
    stock(m.bronze,f,u-.357,y+3.251,s*5.587,.065,4.931,.124);
  }
}
