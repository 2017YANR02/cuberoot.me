import { block, length, localFace, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// The estate map at 579 Yaohua Road places Nos. 4-7 in the row just
// south of the shorter three-stair block. Avoid conflicting phase labels.
// https://m.fang.com/xiaoqu/strategy/sh/1210019583.html
// https://m.fang.com/xiaoqu/photo/sh/1210019583.html
// https://m.fang.com/zf/sh/3_513303059.html
// The aerial shows four cross roofs to the north, red hipped ends and a
// single dark patch on the south pitch, two thirds of the way along.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214321/439055
const way = 862246843;
const pitch = 2.84, ground = .34, eaves = ground + 6*pitch;
const signs = [-1,1] as const;

function palette(site: ReturnType<typeof block>) {
  const {g,finish}=site;
  return {
    render: new Members(g,exteriorFinish(finish('Primrose render',0xe2c9a7,.025,.813,.054),'dash')),
    cream: new Members(g,finish('Pale window trim',0xf0e8d9,.083,.623,.083)),
    stone: new Members(g,finish('Grey dado and paving',0x9e9e94,.057,.77,.037)),
    tile: new Members(g,exteriorFinish(finish('Fired clay pantiles',0xaa5f49,.035,.725,.037),'tile')),
    iron: new Members(g,finish('Metalwork and roof patch',0x494b50,.29,.544,.042)),
    shade: new Members(g,finish('Recesses and shadow gaps',0x6b5f53,.039,.74,.031)),
    pane: new Members(g,curtain(finish('Residential panes',0x475b67,.233,.282,.006),'apartment')),
    warm: new Members(g,finish('Lit blinds and entrance lamps',0xb19a7b,.055,.43,1.02)),
    blue: new Members(g,finish('Cool blinds',0x879bab,.064,.389,.68)),
  };
}
type Finishes = ReturnType<typeof palette>;

// Face coordinates increase to the right when viewed from outside.
// The head, sill and side returns sit in front of the glass line.
function face(m: Members, f: Face, left: number, right: number, low: number, high: number, z: number) {
  m.quad(f(right,low,z),f(right,high,z),f(left,high,z),f(left,low,z));
}
function sash(m: Finishes, f: Face, x: number, y: number, w: number, h: number, depth: number, seed: number) {
  const a=x-w/2,b=x+w/2,t=y+h;
  const light = (seed*29+Math.floor(seed/3)*11+13)%41;
  const glass=light<8 ? m.warm : light<12 ? m.blue : m.pane;
  const u=2*(seed%157),v=Math.floor(y/pitch);
  glass.quad(f(b,y,depth),f(b,t,depth),f(a,t,depth),f(a,y,depth),u,v,u+2,v+1);
  const d=depth+.15;
  for(const s of signs) {
    const edge=x+s*w/2;
    const j=edge+s*.083;
    const from=s<0 ? depth : d,to=s<0 ? d : depth;
    m.shade.quad(f(edge,y,from),f(edge,t,from),f(edge,t,to),f(edge,y,to));
    face(m.cream,f,Math.min(edge,j),Math.max(edge,j),y,t,d);
  }
  m.cream.quad(f(a,y,depth),f(a,y,d),f(b,y,d),f(b,y,depth));
  m.shade.quad(f(b,t,depth),f(b,t,d),f(a,t,d),f(a,t,depth));
  face(m.cream,f,a-.104,b+.104,y-.109,y,d);
  face(m.cream,f,a-.091,b+.091,t,t+.081,d);
  face(m.cream,f,x-.041,x+.041,y,t,depth+.047);
  if (w>1.5) face(m.cream,f,a,b,t-.399,t-.337,depth+.039);
}

// The south-facing enclosed balconies are wider than the bedroom windows.
// A few retain the original open front. The masonry piers continue down
// to the grey plinth under both kinds of balcony.
function balcony(m: Finishes, f: Face, x: number, y: number, seed: number, level: number) {
  const a=x-1.986,b=x+1.986;
  const toe=y-.035, sill=y+.955, top=y+pitch-.132, depth=1.56;
  solid(m.cream,f,[x,y-.054,.811],[4.214,.187,1.689]);
  solid(level ? m.render : m.stone,f,[x,y+.465,.775],[3.982,.947,1.568]);
  face(m.shade,f,x-1.367,x+1.367,toe+.214,sill-.138,depth+.017);
  for(let i=-4;i<=4;i++) {
    const c=x+i*.286;
    face(m.cream,f,c-.058,c+.058,toe+.201,sill-.116,depth+.048);
  }
  const open=seed%11===4 && level>0;
  const light=seed%7;
  const pane=light===0 || light===2 ? m.warm : light===6 ? m.blue : m.pane;
  const z=open ? .104 : depth-.087;
  pane.quad(f(b,sill,z),f(b,top,z),f(a,top,z),f(a,sill,z),seed*3,level,seed*3+4,level+1);
  for(let i=0;i<=5;i++) {
    const u=a+i*(b-a)/5;
    face(m.cream,f,u-.043,u+.043,sill,top,z+.053);
  }
  face(m.cream,f,a-.053,b+.053,sill-.067,sill+.076,depth+.061);
  face(m.cream,f,a,b,top-.094,top+.042,depth);
  for(const s of signs) {
    const u=x+s*1.981;
    const edge=(v:number,d:number)=>f(u,v,d);
    const d0=s<0 ? depth : 0,d1=s<0 ? 0 : depth;
    m.render.quad(edge(sill,d0),edge(top,d0),edge(top,d1),edge(sill,d1));
    face(m.cream,f,u-.061,u+.061,sill,top,depth+.014);
  }
  if(open) {
    m.iron.strut(f(a,sill+.128,depth),f(b,sill+.128,depth),.051);
    for(const c of [a,x,b]) m.iron.strut(f(c,sill,depth),f(c,sill+.135,depth),.047);
  }
}

// Shallow curved lights at the two ends stop one storey below the eaves.
function bow(m: Finishes, f: Face, x: number, y: number, seed: number, level: number) {
  const point=(i:number,h:number,out=0)=>f(x+1.372*(i-2)/2,y+h,.062+.772*(1-(i-2)**2/4)+out);
  const glass=seed%5===2 ? m.warm : seed%9===0 ? m.blue : m.pane;
  const foot=level===0 ? -.28 : .029;
  for(let i=0;i<4;i++) {
    const r=i+1;
    const band=(batch:Members,base:number,top:number,offset:number)=>{
      batch.quad(point(r,base,offset),point(r,top,offset),point(i,top,offset),point(i,base,offset),
        seed+i,level,seed+i+1,level+1);
    };
    band(m.cream,foot,.107,.05);
    band(level ? m.render : m.stone,.105,.935,0);
    band(m.cream,.909,1.021,.046);
    band(glass,.998,pitch-.091,-.047);
    band(m.cream,pitch-.114,pitch+.029,.043);
    for (const h of [.107,.953,pitch+.029]) {
      m.cream.quad(point(i,h,.05),point(r,h,.05),point(r,h,-.135),point(i,h,-.135));
    }
    if (level===4) {
      const a=point(i,pitch+.029,-.135), b=point(r,pitch+.029,-.135);
      m.cream.quad(a,b,f(x+1.372*(r-2)/2,y+pitch+.029,-.12),f(x+1.372*(i-2)/2,y+pitch+.029,-.12));
    }
  }
  for (let i=0;i<=4;i++) m.cream.strut(point(i,.993,-.019),point(i,pitch-.062,-.019),.082);
  for (let i=1;i<8;i++) {
    const offset = i%2 ? -.031 : .014;
    m.shade.strut(point(i/2,.226,offset),point(i/2,.866,offset),.087);
  }
}

function stair(m: Finishes, north: Face, x: number, index: number) {
  const stairFront: Face=(u,y,z=0)=>north(x+u,y,z+1.13);
  solid(m.render,north,[x,eaves/2,.536],[3.17,eaves,1.188]);
  for (let i=0;i<5;i++) sash(m,stairFront,0,ground+2.746+i*pitch,1.338,1.956,.014,index*37+i*5);
  solid(m.stone,stairFront,[0,.133,.51],[3.31,.303,1.24]);
  solid(m.stone,stairFront,[0,.048,1.394],[3.372,.187,.549]);
  solid(m.cream,stairFront,[0,2.849,.727],[3.637,.207,1.78]);
  solid(m.shade,stairFront,[0,2.732,.672],[3.33,.071,1.643]);
  solid(m.warm,stairFront,[0,2.673,.887],[1.03,.065,.273]);
  for(const s of signs) {
    solid(m.stone,stairFront,[s*1.306,1.51,.137],[.39,2.496,.372]);
    solid(m.iron,stairFront,[s*.526,1.478,.056],[1.034,2.422,.087]);
    face(m.pane,stairFront,s*.526-.418,s*.526+.418,.821,2.37,.12);
    solid(m.cream,stairFront,[s*.13,1.41,.145],[.044,.601,.086]);
  }
}

function roof(m: Finishes, f: Face, half: number, depth: number) {
  const x=half+.39,z=depth+1.668,y=eaves+.221,crest=y+2.37;
  const a=f(-x,y,-z), b=f(x,y,-z), c=f(x,y,z), d=f(-x,y,z);
  const west=f(-x+5.48,crest),east=f(x-5.48,crest);
  solid(m.cream,f,[0,eaves+.037,0],[2*x,.368,2*z]);
  m.tile.quad(a,west,east,b);
  // Cut the dark repair into the pitch without a second, coplanar skin.
  const patch=(u:number,v:number):Vec3=>f(u,crest-(crest-y)*v/z,v);
  const xs=[-x+5.48,5.27,12.98,x-5.48], zs=[0,1.036,z-.305,z];
  for (let i=0;i<3;i++) for (let j=0;j<3;j++) {
    const finish=i===1 && j===1 ? m.iron : m.tile;
    finish.quad(patch(xs[i],zs[j]),patch(xs[i],zs[j+1]),
      patch(xs[i+1],zs[j+1]),patch(xs[i+1],zs[j]));
  }
  m.tile.triangle(west,d,patch(xs[0],z));
  m.tile.triangle(east,patch(xs[3],z),c);
  m.tile.triangle(a,d,west);
  m.tile.triangle(b,east,c);
  for (const [p,q] of [[a,west],[d,west],[b,east],[c,east],[west,east]]) {
    m.tile.strut(p,q,.226,7);
  }
  for (let i=0;i<4;i++) {
    const cx=(i-1.5)*half/2;
    const edge=f(cx,crest-.245,-z-.018), valley=f(cx,crest-.245,-z*.104);
    const l=f(cx-2.449,y,-z-.018),r=f(cx+2.449,y,-z-.018);
    m.render.triangle(l,edge,r);
    m.cream.strut(l,r,.14);
    m.tile.triangle(l,valley,edge);
    m.tile.triangle(r,edge,valley);
    m.tile.strut(edge,valley,.164,6);
    for(const p of [l,r]) m.cream.strut(p,edge,.176);
    for (let j=0;j<5;j++) {
      const w=.65-j*.061;
      m.iron.quad(f(cx-w,y+.444+.146*j,-z-.067),f(cx-w,y+.515+.146*j,-z-.067),
        f(cx+w,y+.515+.146*j,-z-.067),f(cx+w,y+.444+.146*j,-z-.067));
    }
    for(const s of signs) {
      const u=cx+s*2.37,h=crest-.409;
      solid(m.shade,f,[u,h,-2.5],[.458,.793,.567]);
      solid(m.cream,f,[u,h+.406,-2.5],[.593,.094,.67]);
    }
  }
}

export const bankW02: ShanghaiSite = {
  key:'bankW02', ways:[way],
  build(lots,material) {
    const site=block('New Century Garden Yaohua 4-7',[-2234.5,8796.3],lots,material);
    const [se,sw,nw,ne]=site.outline(way);
    const half=(length(se,sw)+length(nw,ne))/4-.48;
    const depth=(length(se,ne)+length(sw,nw))/4-1.887;
    const axis=localFace(0,0,Math.atan2(se[1]-sw[1]+ne[1]-nw[1],se[0]-sw[0]+ne[0]-nw[0]));
    const south:Face=(u,y,d=0)=>axis(u,y,depth+d);
    const north:Face=(u,y,d=0)=>axis(-u,y,-depth-d);
    const m=palette(site);
    site.g.group.position.y=-1;
    solid(m.stone,axis,[0,.013,-.381],[2*half+.963,.116,2*depth+4.194]);
    solid(m.stone,axis,[0,.17,0],[2*half+.161,.36,2*depth+.128]);
    solid(m.render,axis,[0,(ground+eaves)/2,0],[2*half,eaves-ground,2*depth]);
    for (let i=0;i<4;i++) {
      const mid=(i-1.5)*half/2;
      stair(m,north,-mid,i);
      for (const s of signs) {
        const flat=2*i+(s>0?1:0);
        const bay=mid+s*2.342;
        solid(m.stone,south,[bay,.169,.812],[4.017,.315,1.64]);
        solid(m.cream,south,[bay,eaves-.069,.812],[4.192,.198,1.682]);
        for(let floor=0;floor<6;floor++) {
          const y=ground+floor*pitch;
          const seed=flat*31+floor*17+5;
          balcony(m,south,bay,y,seed,floor);
          if ((flat===0 || flat===7) && floor<5) bow(m,south,mid+s*6.371,y,seed+9,floor);
          else sash(m,south,mid+s*6.371,y+.822,2.101,1.594,.058,seed+9);
          sash(m,north,-mid+s*3.448,y+1.117,1.673,1.342,.043,seed+8);
          sash(m,north,-mid+s*6.366,y+.856,1.393,1.603,.043,seed+51);
          if((seed+3)%5<2) {
            const u=mid+s*4.871;
            solid(m.cream,south,[u,y+.495,.32],[.824,.537,.69]);
            face(m.shade,south,u-.313,u+.287,y+.292,y+.697,.67);
            for (let j=0;j<3;j++) face(m.cream,south,u-.298,u+.277,y+.335+.118*j,y+.375+.118*j,.682);
          }
        }
      }
    }
    for(const s of signs) {
      const side:Face=(u,y,d=0)=>axis(s*(half+d),y,-s*u);
      for (let floor=0;floor<6;floor++) {
        const y=ground+pitch*floor;
        sash(m,side,-s*1.098,y+.91,1.17,1.579,.051,55+s*3+floor);
        sash(m,side,-s*4.947,y+.932,1.218,1.633,.051,92+s*11+floor);
        solid(m.cream,side,[0,y+.16,.04],[depth*2,.113,.127]);
      }
      for(const u of [-half+.258,.19,half-.258]) {
        const f=s<0 ? north : south;
        m.stone.strut(f(u,.073,.086),f(u,eaves,.086),.116,6);
      }
    }
    roof(m,axis,half,depth);
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  },
};
