import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { guestService } from './space-bund-regent-interiors-service';
import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { detail, fabric } from './space-shanghai-river-wing-room-detail';

// Tapered brush marks on a silk triptych. Branches, buds and five white
// petals are drawn in the same plane system, without an image texture.
function plumScreen(k: Studio) {
  const { m, add, box } = k;
  const { bar, frame } = detail(k);
  bar(m.wenge,0,1.475,.027,2.336,2.365,.054);
  frame(m.plaster,0,1.434,.044,2.417,2.45,.045,.061);
  frame(m.gold,0,1.478,.061,2.329,2.341,.009,.019);
  for (const [x,w] of [[-.882,.504],[0,1.245],[.882,.504]]) {
    box(m.boucle,x,1.969,.059,w,1.26,.032);
    box(m.ochre,x,.853,.083,w-.004,.968,.128,.032);
  }
  const pen = (a: Point, b: Point, size: number, tip: number, sag: number, ink = m.wenge, depth = .077) => {
    const d = Math.hypot(b[0]-a[0], b[1]-a[1]), c=(b[0]-a[0])/d, s=(b[1]-a[1])/d;
    fabric(k,ink,4,1,(u,v)=>{
      const f = ((1-v*2)*(size*(1-u)+tip*u)+sag*Math.sin(u*pi));
      return [a[0]+c*d*u - s*f, a[1]+s*d*u+c*f, depth];
    });
  };
  const dot = (x: number, y: number, z: number, rx: number, ry: number, a: number, ink: THREE.Material) =>
    add(ink,new THREE.CircleGeometry(1,7).scale(rx,ry,1).rotateZ(a),x,y,z);
  let seed = 62;
  const rnd = () => ((seed = 48271*seed%2147483647) / 2147483647);
  function blossom(x: number, y: number, r: number) {
    const a=pi*rnd(), shade=rnd();
    const pigment=shade>.73 ? m.grey : shade>.32 ? m.silk : m.washed;
    for(let i=0;i<5;i++) {
      const angle=a+i*2*pi/5;
      const length = r*(.82+.28*rnd());
      const dx = Math.cos(angle), dy = Math.sin(angle);
      dot(x+dx*length*.56, y+dy*length*.56, .081+i*.00018, length*.54,length*.362,angle,pigment);
    }
    dot(x,y,.0822,r*.29,r*.26,0,m.wenge);
    dot(x-r*.085,y+r*.081,.08255,r*.11,r*.104,0,m.gold);
  }
  function branch(points: Point[], r: number, flowers: number) {
    for(let i=1;i<points.length;++i) {
      const p=points[i-1], q=points[i], t=(i-1)/(points.length-1);
      const w=r*(1-.86*t);
      pen(p,q,w,w*.71,w*.36*(i%2?1:-1));
      dot(q[0],q[1],.0775,w*.77,w*.895,0,m.wenge);
      if (w>.007) pen([p[0],p[1]+w*.43],[q[0],q[1]+w*.29],w*.288,.0007,w*.19,m.walnut,.0781);
      for(let j=0;j<flowers;j++) {
        const f=(j+.29+.51*rnd())/flowers;
        const a: Point=[p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1])];
        const size=.032+.093*rnd(), angle=(.24+rnd()*2.64)*(rnd()>.44?1:-1);
        const b: Point=[a[0]+size*Math.cos(angle),a[1]+size*Math.sin(angle)];
        if (Math.abs(b[0])>1.095 || b[1]<1.388 || b[1]>2.56)continue;
        pen(a,b,.0028,.00092,.006*(rnd()-.5),m.wenge,.0789);
        if(rnd()>.13)blossom(...b,.017+.024*rnd());
        else dot(...b,.0802,.012,.006,angle,m.cabernet);
        const c: Point=[b[0]+.021*Math.cos(angle+1),b[1]+.032*Math.sin(angle+1)];
        if(rnd()>.32) {
          pen(b,c,.0015,.0008,0,m.wenge,.0795);
          dot(...c,.0807,.014,.005,angle+1,m.smoke);
        }
        if(rnd()>.17 && Math.abs(b[0])<1.04 && b[1]>1.424 && b[1]<2.515) {
          const d:Point=[b[0]-.036*Math.sin(angle),b[1]+.037*Math.cos(angle)];
          pen(a,d,.0016,.0008,.003,m.walnut,.0799);
          blossom(...d,.012+.016*rnd());
        }
      }
    }
  }
  branch([[-1.118,1.436],[-.853,1.532],[-.546,1.658],[-.221,1.939],[.113,2.054],[.338,2.056],[.606,2.132],[.872,2.094],[1.08,2.197]],.023,3);
  branch([[-.568,1.355],[-.529,1.622],[-.481,1.846],[-.569,2.01],[-.663,2.215]],.014,3);
  branch([[-.545,1.656],[-.233,1.69],[.036,1.593],[.269,1.545],[.435,1.407]],.009,3);
  branch([[-.212,1.947],[-.039,2.204],[.122,2.303],[.292,2.362],[.387,2.568]],.012,4);
  branch([[-.034,2.208],[-.068,2.328],[.052,2.483],[.056,2.545]],.005,2);
  branch([[-.871,1.536],[-.881,1.753],[-.774,1.941],[-.808,2.137]],.008,3);
  branch([[.228,2.048],[.441,1.89],[.608,1.861],[.84,1.924]],.006,3);
  branch([[.669,2.127],[.88,2.253],[.991,2.398]],.005,3);
  branch([[-.501,1.84],[-.714,1.866],[-.923,1.805],[-1.102,1.937]],.005,2);
  for(const s of both)bar(m.walnut,s*.626,1.969,.086,.005,1.261,.004);
}

function pillow(k: Studio, x: number, y: number, z: number, s: number, top: boolean) {
  const { m, place, tube } = k;
  place(x,y,z,s*(top ? -.028 : .018),()=>{
    // Fill tapers sharply towards a full perimeter seam. Shallow puckers
    // are most visible at the corners and fade before the crown.
    const pt=(u:number,v:number,side:number):Vec3=>{
      const t=Math.max(0,(1-u*u)*(1-v*v));
      const h=.088*t**.294;
      const crinkle=.004*Math.sin(15*u+6*v)*Math.cos(13*v-4*u)*(1-t);
      return [u*.45*(1-.054*v**8),
        (top?-.026:-.012)*v+side*(.0024+h)+crinkle-.009*(u*u+v*v),
        .238*v*(1-.054*u**8)];
    };
    for(const side of both) fabric(k,top?m.duvet:m.silk,16,10,(u,v)=>pt(side*(u*2-1),v*2-1,side));
    const rim:Vec3[]=[];
    for (let j=0;j<4;j++)for(let i=0;i<8;i++) {
      const t=i/4-1;
      rim.push(pt([t,1,-t,-1][j],[-1,t,1,-t][j],0));
    }
    tube(m.silk,rim,.0045,36,true);
  });
}

function bedding(k: Studio) {
  const { m, box } = k;
  const { bar } = detail(k);
  for(const s of both)for(const z of [.412,1.921])bar(m.wenge,s*.79,.064,z,.086,.128,.086);
  bar(m.wenge,0,.131,1.159,1.803,.19,1.867);
  box(m.grey,0,.257,1.142,1.91,.288,1.985,.04);
  box(m.silk,0,.509,1.153,1.923,.278,2.018,.061);
  // Knife-pleated valance panels terminate at a narrow shadow gap.
  for(const s of both) {
    for (let i=0;i<2;++i) fabric(k,m.linen,14,3,(u,v)=>{
      const a = s<0?u:1-u;
      return [s*(.956 + v*.017 + .012*Math.cos(5*pi*a)*v + .017*Math.pow(a,12)),
        .415-.392*v+.004*v*Math.sin(9*a),.161+(.976*i+1.021*a)];
    });
    fabric(k,m.linen,16,4,(u,v)=>[
      s*.48+.965*(u-.5),.416-.393*v+.005*v*Math.cos(8*u),2.151+v*(.031+.013*Math.cos(9*u))]);
  }

  function quilt(x: number, z: number, offset = 0): Vec3 {
    const a=Math.max(0,Math.abs(x)-.935), b=Math.max(0,z-2.111);
    const r=Math.hypot(a,b), bend=Math.hypot(r,.09)-.09;
    const corner= a*b / (.0001 + r*r);
    const roll=(t:number)=>.129*Math.tanh(t*7.75);
    const side=Math.tanh(6*a), end=Math.tanh(6*b);
    const pleat=.013*Math.sin(17*z + 2*x)+.006*Math.sin(33*z-x);
    const piping=.004*Math.cos(13*x + 4*z)*Math.sin(7*z)+.003*Math.cos(14*z-2*x);
    const fold=.018*Math.exp(-((z-.813+.016*Math.cos(7*x))**2)*117) +
      .009*Math.sin(13*z+5*x)*Math.exp(-((z-1.058)**2)*11);
    return [x+Math.sign(x)*(roll(a)-a+side*(pleat+offset+.036*corner)),
      .711+offset*(1-.73*Math.max(side,end))+piping+fold-bend*(1-.39*corner),
      z+roll(b)-b+end*(.014*Math.cos(14*x)+offset+.032*corner)];
  }
  fabric(k,m.duvet,46,36,(u,v)=>quilt((u-.5)*2.824,.23+2.352*v));
  fabric(k,m.duvet,42,8,(u,v)=>{
    const lip=pi*Math.max(0,4*v-3);
    return quilt((u-.5)*2.61,.354+.704*Math.min(.75,v)+.016*Math.sin(5*u)+.024*Math.sin(lip),.02+.016*Math.cos(lip));
  });
  for(const z of [.818,.836]) fabric(k,m.silk,34,1,(u,v)=>quilt(
    (u-.5)*2.61, z+.006*v+.016*Math.sin(5*u),.038));
  for(const s of both) {
    pillow(k,s*.467,.788,.445,s,false);
    pillow(k,s*.475,.916,.429,s,true);
  }
}

function lamp(k: Studio) {
  const { m, turn, disc, ring, ball } = k;
  disc(m.bronze,0,.014,0,.103,.028,.103,1.03,16);
  disc(m.gold,0,.036,0,.094,.016,.094,.9,16);
  turn(m.ochre,0,0,0,[[.072,.038],[.071,.063],[.047,.089],[.053,.14],[.075,.198],
    [.081,.257],[.068,.29],[.039,.31],[.037,.335],[.053,.35]],1,18);
  for(const [y,r] of [[.067,.065],[.323,.038],[.35,.053]]) disc(m.gold,0,y,0,r,.009,r,1,15);
  disc(m.bronze,0,.392,0,.018,.085);
  ball(m.wick,0,.47,0,.041,.071,.041,8);
  turn(m.glow,0,0,0,[[.207,.414],[.111,.653],[.106,.653],[.201,.414]],1,23);
  for(const [y,r] of [[.414,.206],[.653,.11]])ring(m.washed,0,y,0,r,.003,r,false,20);
  disc(m.silk,0,.649,0,.112,.007,.112,1,18);
  disc(m.bronze,0,.586,0,.004,.136);
  ball(m.gold,0,.664,0,.013,.022,.013,7);
}

function nightCabinet(k: Studio, sign: number) {
  const { m, box, place, add } = k;
  const { draw, frame, bar, switchPlate } = detail(k);
  const x=sign*1.484;
  place(x,0,0,0,()=>{
    for(const u of both) for (const f of [.085,.455]) {
      bar(m.wenge,.281*u,.067,f,.054,.134,.049);
      bar(m.gold,.281*u,.017,f,.057,.022,.054);
    }
    box(m.wenge,0,.117,.267,.677,.053,.494,.011);
    for (const u of both)bar(m.wenge,.317*u,.34,.272,.043,.405,.462);
    bar(m.walnut,0,.337,.045,.633,.395,.025);
    bar(m.wenge,0,.464,.266,.61,.167,.458);
    frame(m.gold,0,.465,.498,.567,.123,.005,.005);
    draw(m.gold,0,.478,.503);
    box(m.wenge,0,.564,.269,.702,.052,.524,.009);
    bar(m.piano,0,.594,.268,.674,.012,.497);
    place(sign*.045,.6,.207,0,()=>lamp(k));
    // Keep the telephone and the clock within reach of the window pillow.
    switchPlate(sign*.188,1.002,.012,3,true);
    if(sign<0) {
      place(.071,0,.008,.069,()=>guestService(k).nightstand(0));
      place(-.169,.6,.418,.22,()=>{
        box(m.wenge,0,.014,0,.111,.028,.05,.006);
        add(m.walnut,new THREE.CylinderGeometry(.058,.058,.035,18).rotateX(pi/2),0,.068,0);
        add(m.satin,new THREE.CircleGeometry(.048,18),0,.068,.019);
        k.add(m.gold,new THREE.TorusGeometry(.05,.0033,4,20),0,.068,.019);
        for(let j=0;j<12;++j) {
          const a=pi*j/6;
          k.rod(m.walnut,[.038*Math.sin(a),.068+.038*Math.cos(a),.021],
            [.044*Math.sin(a),.068+.044*Math.cos(a),.021],.0024,.0024,false);
        }
        k.rod(m.smoke,[0,.068,.021],[.029,.086,.021],.0034,.0034,false);
        k.rod(m.smoke,[0,.068,.022],[-.014,.092,.022],.0037,.0037,false);
      });
    } else {
      guestService(k).water(.225,.6,.22,.228);
      bar(m.linen,-.11,.611,.412,.205,.022,.148);
      bar(m.gold,-.11,.625,.383,.136,.007,.009);
    }
  });
}

export function kingBed(k: Studio) {
  k.place(2.11,0,4.783,pi/2,()=>{
    plumScreen(k);
    bedding(k);
    for (const s of both) nightCabinet(k,s);
  });
}
