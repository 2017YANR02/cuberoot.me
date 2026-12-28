import { block, front, length, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';

// Lane 579, Yaohua Road. The western end of this roof is across the tile
// boundary. Together the two images show four cross roofs on the north.
// https://www.openstreetmap.org/way/862246832
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214321/439053
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214321/439054
// Six storeys, paired loggias and bowed balcony fronts from estate photos
// and double-balcony plans. Window revisions vary from household to household.
// https://m.fang.com/xiaoqu/strategy/sh/1210019583.html
// https://www.taiwu.com/ershoufang/TWS2026092200062.html
const way = 862246832;
const step = 2.84;
const eaves = 6 * step + .36;
const signs = [-1,1] as const;

function palette({g,finish}: ReturnType<typeof block>) {
  return {
    plaster: new Members(g,exteriorFinish(finish('Pale ochre render',0xe0c99e,.018,.82,.035),'dash')),
    cream: new Members(g,finish('Stair piers and surrounds',0xf4ebd8,.04,.72,.039)),
    stone: new Members(g,exteriorFinish(finish('Grey skirting',0x928e83,.036,.74,.025),'ashlar')),
    roof: new Members(g,exteriorFinish(finish('Burnt clay hips',0xac5440,.019,.8,.036),'tile')),
    iron: new Members(g,finish('Dark screen and flashings',0x424944,.38,.44,.017)),
    sash: new Members(g,finish('Powder coated sashes',0xbdc5bf,.47,.38,.048)),
    glass: new Members(g,curtain(finish('Apartment windows',0x385768,.2,.23,.014),'apartment')),
    lit: new Members(g,curtain(finish('Living room lamps',0xad8660,.19,.31,.727),'apartment')),
    lamp: new Members(g,finish('Light under porch',0xffcf89,.03,.36,1.36)),
  };
}
type Finish = ReturnType<typeof palette>;

// The apartment shader uses five panes per dwelling. Carry the same
// grouping into the GLB so neighbouring leaves share a light source.
function room(m: Finish, id: number, floor: number) {
  const flat=Math.floor(id/5);
  return (flat*13+floor*7+flat*floor+7*floor*floor)%23<5 ? m.lit : m.glass;
}

function panel(m: Members, face: Face, x: number, y: number, d: number, w: number, h: number, u=0, v=0) {
  const a=x-w/2, b=x+w/2;
  m.quad(face(b,y,d),face(b,y+h,d),face(a,y+h,d),face(a,y,d),u,v,u+1,v+1);
}

function casement(m: Finish, f: Face, x: number, floor: number, depth: number, w: number,
  id: number, sill=.8, height=1.74) {
  const y=step*floor+sill;
  panel(m.iron,f,x,y-.045,depth+.012,w+.125,height+.1);
  panel(room(m,id,floor),f,x,y,depth+.034,w,height,id,floor);
  panel(m.sash,f,x,y,depth+.057,.057,height);
  panel(m.sash,f,x,y+height-.36,depth+.062,w,.045);
  if (w<1) panel(m.cream,f,x,y-.137,depth+.041,w+.22,.092);
  else solid(m.cream,f,[x,y-.083,depth+.075],[w+.33,.14,.26]);
}

// The convex bay is split into four glazed chords. Keep a real underside
// and side returns where it projects beyond the square living room window.
function bow(m: Finish, south: Face, x: number, id: number) {
  const half=1.785;
  const curve=(u:number) => -.055-.43*(u/half)**2;
  const p: Face = (u,h,d=0)=>south(x+u,h,curve(u)+d);
  const cheek=.19;
  for (const side of signs) {
    const edge: Face=(u,h,d=0) => south(x+side*(half-cheek/2+d),h,-1.115-side*u);
    solid(m.plaster,edge,[0,eaves/2,0],[1.47,eaves,cheek]);
    for (let i=0;i<6;i++) {
      const h=i===5?1.3:1.54;
      panel(room(m,id,i),edge,0,i*step+1,.105,.97,h,id+(side>0?0:3),i);
      panel(m.sash,edge,0,i*step+1,.125,.049,h);
    }
  }
  for (let j=0;j<4;j++) {
    const a=half*(j/2-1), b=a+half/2;
    const surface=(batch:Members,y:number,h:number,d:number,i=0) =>
      batch.quad(p(b,y,d),p(b,y+h,d),p(a,y+h,d),p(a,y,d),id+j+1,i,id+j,i+1);
    for (let i=0;i<6;i++) {
      const floor=step*i, head=i===5?2.35:2.72;
      surface(i===0?m.stone:m.plaster,floor,.99,0);
      surface(m.cream,floor,.142,.04);
      surface(m.cream,floor+.902,.1,.055);
      surface(m.iron,floor+.36,.39,.014);
      for (const u of [a+.15,a+.445,a+.74]) {
        m.cream.quad(p(u+.062,floor+.34,.026),p(u+.062,floor+.77,.026),
          p(u-.062,floor+.77,.026),p(u-.062,floor+.34,.026));
      }
      const open=(i*3+id)%11===0 && i>0;
      const recess=open?-.79:-.055;
      surface(room(m,id,i),floor+.99,head-.99,recess,i);
      m.cream.quad(p(a,1.002+floor,.055),p(b,1.002+floor,.055),p(b,1.002+floor,recess),p(a,1.002+floor,recess));
      if (!open) surface(m.sash,floor+head-.33,.041,-.035);
      surface(m.cream,floor+head,step-head,0);
      m.cream.quad(south(a+x,floor+head,-1.83),south(b+x,floor+head,-1.83),p(b,floor+head,0),p(a,floor+head,0));
    }
    const slot=6*step-.18;
    for (const u of [a+.24,a+.65]) {
      m.stone.quad(p(u+.108,slot,.023),p(u+.108,slot+.215,.023),
        p(u-.108,slot+.215,.023),p(u-.108,slot,.023));
    }
    surface(m.cream,6*step,eaves-6*step,.04);
    m.cream.quad(p(b,eaves,.04),south(b+x,eaves,-1.83),south(a+x,eaves,-1.83),p(a,eaves,.04));
  }
  for (const u of [-half,-half/2,0,half/2,half]) {
    m.sash.strut(p(u,0,-.015),p(u,eaves,-.015),.072);
  }
}

// One north entrance serves each pair of flats. The stair lights sit
// half a level above the kitchens, below the projecting tiled gable.
function stair(m: Finish, north: Face, x: number, id: number) {
  solid(m.cream,north,[x,eaves/2,-.6],[4.9,eaves,1.24]);
  solid(m.iron,north,[x,1.18,.063],[2.12,2.36,.13]);
  for (const s of signs) {
    panel(m.glass,north,x+s*.477,.3,.145,.836,1.83,id+(s+1)/2,0);
    solid(m.sash,north,[x+s*.105,1.23,.196],[.047,.48,.11]);
    solid(m.plaster,north,[x+s*1.8,eaves/2,.102],[1.14,eaves,.24]);
    for (let i=0;i<6;i++) {
      casement(m,north,x+s*1.8,i,.223,.788,id+s*2,1,1.35);
      casement(m,north,x+s*4.19,i,-1.06,2.08,id+s*3,.95,1.54);
      casement(m,north,x+s*6.39,i,-1.06,.79,id+s*4,1.47,.99);
    }
  }
  for (let i=0;i<5;i++) {
    casement(m,north,x,i,.02,1.42,id+5,3.03,2.18);
  }
  for(let i=0;i<3;i++) solid(m.stone,north,[x,-.32+.128*i,.765-.15*i],[2.84,.17,1.54-.3*i]);
  solid(m.cream,north,[x,2.525,.871],[3.49,.214,1.79]);
  solid(m.iron,north,[x,2.67,.855],[3.54,.08,1.86]);
  solid(m.lamp,north,[x,2.4,.975],[1.39,.064,.27]);
}

function tiledRoof(m: Finish, f: Face, width: number, depth: number) {
  const end=width/2+.41, mid=-depth/2, ridge=end-5.4;
  const base=eaves+.115, top=base+2.74;
  for(const side of signs) {
    const face: Face=(u,h,d=0)=>f(side*u,h,mid+d*side);
    const edge=depth/2+.24;
    m.roof.quad(face(end,base,edge),face(ridge,top),face(-ridge,top),face(-end,base,edge));
    m.roof.triangle(face(end,base,-edge),face(ridge,top),face(end,base,edge));
    for (const s of signs) m.roof.strut(face(ridge,top),face(end,base,s*edge),.163,6);
  }
  m.roof.strut(f(-ridge,top,mid),f(ridge,top,mid),.215,6);
  solid(m.cream,f,[0,eaves-.022,mid],[width+.82,.273,depth+.48]);
  solid(m.iron,f,[0,base-.052,mid],[width+.99,.082,depth+.64]);

  for (const i of [-1.5,-.5,.5,1.5]) {
    const x=i*width/4, half=2.75, high=base+1.55;
    const g: Face=(u,h,d=0)=>f(x-u,h,-depth-.35-d);
    solid(m.cream,g,[0,base-.105,-.236],[5.69,.24,.573]);
    m.cream.triangle(g(-half,base),g(half,base),g(0,high));
    m.roof.strut(g(0,high,.17),g(0,high,-4.52),.114);
    for (let j=0;j<3;j++) panel(m.iron,g,0,base+.48+.142*j,.016,.88-.171*j,.072);

    southHood(m,f,x,base);
    for (const side of signs) {
      const a=side<0?-half:0, b=a+half;
      const y=side<0?base:high, z=side<0?high:base;
      m.roof.quad(g(b,z,.17),g(b,z,-5.04),g(a,y,-5.04),g(a,y,.17));
      m.cream.strut(g(0,high,.158),g(side*half,base,.158),.146);
      // Small vent stacks flank the stair heads on the upper north pitch.
      const q=x+side*3.68;
      solid(m.stone,f,[q,top-.81,mid-2.09],[.49,1.03,.56]);
      solid(m.iron,f,[q,top-.28,mid-2.09],[.59,.112,.65]);
    }
  }
}

// Shallower hoods on the south sit between pairs of bow windows.
function southHood(m: Finish, f: Face, x: number, base: number) {
  const lip=base+.58;
  const a=f(x-1.89,base,.405), b=f(x+1.89,base,.405);
  const peak=f(x,lip,.405), back=f(x,lip,-1.45);
  solid(m.cream,f,[x,base-.13,-.32],[3.865,.27,1.55]);
  m.cream.triangle(a,b,peak);
  m.roof.triangle(a,peak,back);
  m.roof.triangle(peak,b,back);
  m.cream.chain([a,peak,b],.155);
}

export const bankW10: ShanghaiSite = {
  key:'bankW10', ways:[way],
  build(lots,material) {
    const site=block('New Century Garden, west of the courtyard',[-2311,8799],lots,material);
    const m=palette(site);
    const [sw,nw,ne,se]=site.outline(way);
    const width=(length(sw,se)+length(nw,ne))/2, depth=(length(sw,nw)+length(se,ne))/2;
    const south=front(se,sw);
    const north: Face=(x,h,d=0)=>south(-x,h,-depth-d);
    const core=-depth/2-.36;
    solid(m.stone,south,[0,-.194,-depth/2],[width+.51,.422,depth+.54]);
    solid(m.plaster,south,[0,(eaves-.11)/2,core],[width,eaves+.11,depth-2.84]);
    solid(m.stone,south,[0,.32,core],[width+.024,.848,depth-2.82]);
    for (const s of signs) {
      const end: Face=(x,h,d=0)=>south(s*(width/2+d),h,core-s*x);
      for (let i=0;i<6;i++) casement(m,end,.35,i,0,1.37,s*7+127);
      for (const y of [5.67,11.35,17]) solid(m.cream,end,[0,y,.058],[depth-2.82,.083,.137]);
      for (const u of [-5.55,5.55]) {
        m.sash.chain([end(u,.22,.26),end(u,.45,.078),end(u,eaves,.078)],.115,6);
      }
    }

    for (let i=0;i<4;i++) {
      const x=(i-1.5)*width/4;
      stair(m,north,-x,150+i*13);
      m.sash.strut(south(x,0,-1.1),south(x,eaves,-1.1),.122,6);
      for (const side of signs) {
        const id=10+20*i+(side>0?10:0);
        bow(m,south,x+side*5.19,id);
        const u=x+side*1.695;
        solid(m.plaster,south,[u,eaves/2,-1.46],[3.28,eaves,.72]);
        for (let k=0;k<6;k++) {
          casement(m,south,u,k,-1.1,2.52,id+4,.695,1.86);
          panel(m.sash,south,u+.67,k*step+.7,-1.035,.05,1.85);
          if ((i+k+side+1)%3===0) {
            const outlet=u+side*.82, low=k*step+.124;
            solid(m.sash,south,[outlet,low+.207,-.94],[.798,.444,.4]);
            panel(m.iron,south,outlet,low+.027,-.729,.555,.355);
            for (let j=0;j<4;j++) panel(m.sash,south,outlet,low+.085+j*.078,-.718,.56,.018);
          }
        }
      }
    }
    tiledRoof(m,south,width,depth);
    for(const member of Object.values(m)) member.flush();
    return site.group();
  },
};
